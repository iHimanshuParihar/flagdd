import { redis } from '@devvit/web/server';
import {
  XP_REWARDS,
  generateRoomCode,
  hashString,
  isVoteOption,
} from '../../shared/gameLogic';
import { SEED_SCENARIOS, getScenarioById } from '../../shared/scenarios';
import type {
  AchievementDef,
  BattleRoom,
  PlayerProfile,
  RoomPlayer,
  RoomRoundResult,
  RoomStatus,
  VoteOption,
} from '../../shared/types';
import { keys } from '../storage/keys';
import {
  isRecord,
  readNumber,
  readOptionalNumber,
  readString,
  readStringArray,
  safeJsonParse,
} from '../storage/parse';
import { getDisplayName, getOrCreatePlayer, mutatePlayer } from './playerService';

type StoredRoomPlayer = {
  id: string;
  name: string;
  score: number;
  joinedAt: number;
};

type StoredRoom = {
  code: string;
  hostId: string;
  status: RoomStatus;
  roundCount: number;
  roundDurationSec: number;
  currentRound: number;
  scenarioIds: string[];
  roundEndsAt: number | null;
  players: StoredRoomPlayer[];
  roundVotes: Record<string, VoteOption>;
  roundResults: RoomRoundResult[];
  createdAt: number;
  expiresAt: number;
};

const ROOM_TTL_SECONDS = 7200;

const isRoomStatus = (v: string): v is RoomStatus =>
  v === 'lobby' || v === 'voting' || v === 'reveal' || v === 'finished';

const parseStoredRoom = (raw: string | undefined): StoredRoom | null => {
  const parsed = safeJsonParse(raw);
  if (!isRecord(parsed)) return null;
  const code = readString(parsed, 'code');
  const hostId = readString(parsed, 'hostId');
  if (!code || !hostId) return null;

  const statusRaw = readString(parsed, 'status', 'lobby');
  const status: RoomStatus = isRoomStatus(statusRaw) ? statusRaw : 'lobby';

  const playersRaw = parsed['players'];
  const players: StoredRoomPlayer[] = [];
  if (Array.isArray(playersRaw)) {
    for (const item of playersRaw) {
      if (!isRecord(item)) continue;
      const pid = readString(item, 'id');
      if (!pid) continue;
      players.push({
        id: pid,
        name: readString(item, 'name', 'Player'),
        score: readNumber(item, 'score', 0),
        joinedAt: readNumber(item, 'joinedAt', Date.now()),
      });
    }
  }

  const votesRaw = parsed['roundVotes'];
  const roundVotes: Record<string, VoteOption> = {};
  if (isRecord(votesRaw)) {
    for (const [k, v] of Object.entries(votesRaw)) {
      if (isVoteOption(v)) roundVotes[k] = v;
    }
  }

  const resultsRaw = parsed['roundResults'];
  const roundResults: RoomRoundResult[] = [];
  if (Array.isArray(resultsRaw)) {
    for (const item of resultsRaw) {
      if (!isRecord(item)) continue;
      const vList: Array<{ playerId: string; playerName: string; option: VoteOption }> = [];
      if (Array.isArray(item['votes'])) {
        for (const vr of item['votes']) {
          if (!isRecord(vr)) continue;
          const opt = vr['option'];
          if (!isVoteOption(opt)) continue;
          vList.push({
            playerId: readString(vr, 'playerId'),
            playerName: readString(vr, 'playerName', 'Player'),
            option: opt,
          });
        }
      }
      const countsObj = isRecord(item['counts']) ? item['counts'] : {};
      const majRaw = item['majority'];
      roundResults.push({
        roundIndex: readNumber(item, 'roundIndex', 0),
        scenarioId: readString(item, 'scenarioId'),
        scenarioTitle: readString(item, 'scenarioTitle'),
        votes: vList,
        counts: {
          red: readNumber(countsObj, 'red', 0),
          green: readNumber(countsObj, 'green', 0),
          disaster: readNumber(countsObj, 'disaster', 0),
        },
        majority: isVoteOption(majRaw) ? majRaw : null,
      });
    }
  }

  const endsAt = readOptionalNumber(parsed, 'roundEndsAt');

  return {
    code,
    hostId,
    status,
    roundCount: readNumber(parsed, 'roundCount', 3),
    roundDurationSec: readNumber(parsed, 'roundDurationSec', 30),
    currentRound: readNumber(parsed, 'currentRound', 0),
    scenarioIds: readStringArray(parsed, 'scenarioIds'),
    roundEndsAt: endsAt ?? null,
    players,
    roundVotes,
    roundResults,
    createdAt: readNumber(parsed, 'createdAt', Date.now()),
    expiresAt: readNumber(parsed, 'expiresAt', Date.now() + ROOM_TTL_SECONDS * 1000),
  };
};

const pickRoomScenarios = (seed: string, count: number): string[] => {
  const ranked = [...SEED_SCENARIOS].sort((a, b) => {
    const ha = hashString(`${seed}:${a.id}`);
    const hb = hashString(`${seed}:${b.id}`);
    return ha - hb;
  });
  return ranked.slice(0, count).map((s) => s.id);
};

const finalizeRoundIfNeeded = (room: StoredRoom): StoredRoom => {
  if (room.status !== 'voting') return room;
  const allVoted =
    room.players.length > 0 &&
    room.players.every((p) => room.roundVotes[p.id] !== undefined);
  const expired = room.roundEndsAt !== null && Date.now() >= room.roundEndsAt;

  if (!allVoted && !expired) return room;

  const scenarioId = room.scenarioIds[room.currentRound] ?? '';
  const scenario = getScenarioById(scenarioId);

  const counts: Record<VoteOption, number> = { red: 0, green: 0, disaster: 0 };
  const votes: Array<{ playerId: string; playerName: string; option: VoteOption }> = [];

  for (const player of room.players) {
    const opt = room.roundVotes[player.id];
    if (!opt) continue;
    counts[opt] += 1;
    votes.push({ playerId: player.id, playerName: player.name, option: opt });
  }

  let majority: VoteOption | null = null;
  let best = 0;
  for (const opt of ['red', 'green', 'disaster'] as const) {
    if (counts[opt] > best) {
      best = counts[opt];
      majority = opt;
    }
  }

  // Reward voting + bonus for matching the group majority
  const updatedPlayers = room.players.map((player) => {
    const opt = room.roundVotes[player.id];
    if (!opt) return player;
    const bonus = majority !== null && opt === majority ? 10 : 0;
    return { ...player, score: player.score + 10 + bonus };
  });

  const roundResult: RoomRoundResult = {
    roundIndex: room.currentRound,
    scenarioId,
    scenarioTitle: scenario?.title ?? 'Scenario',
    votes,
    counts,
    majority,
  };

  return {
    ...room,
    status: 'reveal',
    roundEndsAt: null,
    players: updatedPlayers,
    roundResults: [...room.roundResults, roundResult],
  };
};

const toPublicRoom = (room: StoredRoom): BattleRoom => {
  const scenarioId = room.scenarioIds[room.currentRound];
  const currentScenario = scenarioId ? (getScenarioById(scenarioId) ?? null) : null;
  const players: RoomPlayer[] = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    score: p.score,
    hasVoted: room.roundVotes[p.id] !== undefined,
    isHost: p.id === room.hostId,
    joinedAt: p.joinedAt,
  }));
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    roundCount: room.roundCount,
    roundDurationSec: room.roundDurationSec,
    currentRound: room.currentRound,
    scenarioIds: room.scenarioIds,
    currentScenario,
    roundEndsAt: room.roundEndsAt,
    players,
    roundResults: room.roundResults,
    createdAt: room.createdAt,
    expiresAt: room.expiresAt,
  };
};

const saveRoom = async (scope: string, room: StoredRoom): Promise<void> => {
  const key = keys.room(scope, room.code);
  await redis.set(key, JSON.stringify(room));
  await redis.expire(key, ROOM_TTL_SECONDS);
};

export const createRoom = async (
  scope: string,
  userId: string,
  username: string,
  roundCount: number,
  roundDurationSec: number
): Promise<BattleRoom> => {
  const player = await getOrCreatePlayer(scope, userId, username);
  const clampedRounds = roundCount === 5 ? 5 : 3;
  const clampedDuration =
    roundDurationSec === 20 || roundDurationSec === 45 ? roundDurationSec : 30;

  let code = generateRoomCode();
  for (let i = 0; i < 5; i++) {
    const existing = await redis.get(keys.room(scope, code));
    if (!existing) break;
    code = generateRoomCode(`${Date.now()}-${i}-${userId}`);
  }

  const now = Date.now();
  const room: StoredRoom = {
    code,
    hostId: userId,
    status: 'lobby',
    roundCount: clampedRounds,
    roundDurationSec: clampedDuration,
    currentRound: 0,
    scenarioIds: pickRoomScenarios(`${code}-${now}`, clampedRounds),
    roundEndsAt: null,
    players: [
      {
        id: userId,
        name: getDisplayName(player),
        score: 0,
        joinedAt: now,
      },
    ],
    roundVotes: {},
    roundResults: [],
    createdAt: now,
    expiresAt: now + ROOM_TTL_SECONDS * 1000,
  };

  await Promise.all([
    saveRoom(scope, room),
    redis.hIncrBy(keys.analytics(scope), 'totalRooms', 1),
  ]);

  return toPublicRoom(room);
};

export const getRoomState = async (
  scope: string,
  code: string
): Promise<{ ok: true; room: BattleRoom } | { ok: false; error: string }> => {
  const raw = await redis.get(keys.room(scope, code));
  const room = parseStoredRoom(raw);
  if (!room) return { ok: false, error: 'Room not found or expired.' };
  const updated = finalizeRoundIfNeeded(room);
  if (updated !== room) {
    await saveRoom(scope, updated);
  }
  return { ok: true, room: toPublicRoom(updated) };
};

export const joinRoom = async (
  scope: string,
  code: string,
  userId: string,
  username: string
): Promise<{ ok: true; room: BattleRoom } | { ok: false; error: string }> => {
  const raw = await redis.get(keys.room(scope, code));
  const room = parseStoredRoom(raw);
  if (!room) return { ok: false, error: 'Room code not found. Double-check the 6 characters!' };
  if (room.players.length >= 12 && !room.players.some((p) => p.id === userId)) {
    return { ok: false, error: 'This battle room is full (max 12 players).' };
  }

  const player = await getOrCreatePlayer(scope, userId, username);
  const exists = room.players.some((p) => p.id === userId);
  const updated: StoredRoom = exists
    ? room
    : {
        ...room,
        players: [
          ...room.players,
          {
            id: userId,
            name: getDisplayName(player),
            score: 0,
            joinedAt: Date.now(),
          },
        ],
      };

  await saveRoom(scope, updated);
  return { ok: true, room: toPublicRoom(updated) };
};

export const startRoomRound = async (
  scope: string,
  code: string,
  userId: string
): Promise<{ ok: true; room: BattleRoom } | { ok: false; error: string }> => {
  const raw = await redis.get(keys.room(scope, code));
  const room = parseStoredRoom(raw);
  if (!room) return { ok: false, error: 'Room not found.' };
  if (room.hostId !== userId) {
    return { ok: false, error: 'Only the room host can start the round.' };
  }

  let nextRound = room.currentRound;
  let scenarioIds = room.scenarioIds;
  let roundResults = room.roundResults;
  let players = room.players;

  if (room.status === 'reveal') {
    nextRound = room.currentRound + 1;
    if (nextRound >= room.roundCount) {
      const finished: StoredRoom = { ...room, status: 'finished', roundEndsAt: null };
      await saveRoom(scope, finished);
      return { ok: true, room: toPublicRoom(finished) };
    }
  } else if (room.status === 'finished') {
    nextRound = 0;
    scenarioIds = pickRoomScenarios(`${room.code}-${Date.now()}`, room.roundCount);
    roundResults = [];
    players = room.players.map((p) => ({ ...p, score: 0 }));
  }

  const updated: StoredRoom = {
    ...room,
    status: 'voting',
    currentRound: nextRound,
    scenarioIds,
    roundVotes: {},
    roundResults,
    players,
    roundEndsAt: Date.now() + room.roundDurationSec * 1000,
  };

  await saveRoom(scope, updated);
  return { ok: true, room: toPublicRoom(updated) };
};

export const submitRoomVote = async (
  scope: string,
  code: string,
  userId: string,
  username: string,
  option: VoteOption
): Promise<
  | {
      ok: true;
      room: BattleRoom;
      player: PlayerProfile;
      xpEarned: number;
      newAchievements: AchievementDef[];
    }
  | { ok: false; error: string }
> => {
  const raw = await redis.get(keys.room(scope, code));
  const room = parseStoredRoom(raw);
  if (!room) return { ok: false, error: 'Room not found.' };
  if (room.status !== 'voting') {
    return { ok: false, error: 'Voting is not open right now.' };
  }
  if (!room.players.some((p) => p.id === userId)) {
    return { ok: false, error: 'Join the room first to submit a vote.' };
  }

  const alreadyVoted = room.roundVotes[userId] !== undefined;
  const withVote: StoredRoom = {
    ...room,
    roundVotes: { ...room.roundVotes, [userId]: option },
  };
  const finalRoom = finalizeRoundIfNeeded(withVote);
  await saveRoom(scope, finalRoom);

  const isFirstRoundVote = room.currentRound === 0 && !alreadyVoted;
  const xpEarned = alreadyVoted
    ? 0
    : XP_REWARDS.roomRoundVote + (isFirstRoundVote ? XP_REWARDS.roomPlayed : 0);

  const { player, newAchievements } = await mutatePlayer(scope, userId, username, (p) => ({
    next: {
      ...p,
      xp: p.xp + xpEarned,
      roomsPlayed: p.roomsPlayed + (isFirstRoundVote ? 1 : 0),
    },
    xpDelta: xpEarned,
    touchActive: xpEarned > 0,
  }));

  return {
    ok: true,
    room: toPublicRoom(finalRoom),
    player,
    xpEarned,
    newAchievements,
  };
};
