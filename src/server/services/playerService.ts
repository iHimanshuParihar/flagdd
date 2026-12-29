import { redis } from '@devvit/web/server';
import {
  ACHIEVEMENTS,
  computeNextStreak,
  evaluateNewAchievements,
  generateAnonHandle,
  getLevelForXp,
  getUtcDayKey,
  getUtcMonthKey,
  getUtcWeekKey,
  isProfileThemeId,
} from '../../shared/gameLogic';
import type {
  AchievementDef,
  AchievementId,
  LeaderboardEntry,
  LeaderboardMetric,
  LeaderboardPeriod,
  PlayerProfile,
  ProfileThemeId,
} from '../../shared/types';
import { keys } from '../storage/keys';
import {
  isRecord,
  readBoolean,
  readNumber,
  readOptionalString,
  readString,
  readStringArray,
  safeJsonParse,
} from '../storage/parse';

type StoredPlayer = Omit<PlayerProfile, 'level'>;

const VALID_ACHIEVEMENT_IDS = new Set<string>(ACHIEVEMENTS.map((a) => a.id));

const isAchievementId = (v: string): v is AchievementId => {
  return VALID_ACHIEVEMENT_IDS.has(v);
};

const toPublicProfile = (stored: StoredPlayer): PlayerProfile => {
  return {
    ...stored,
    level: getLevelForXp(stored.xp),
  };
};

const parseStoredPlayer = (raw: string | undefined): StoredPlayer | null => {
  const parsed = safeJsonParse(raw);
  if (!isRecord(parsed)) return null;
  const id = readString(parsed, 'id');
  if (!id) return null;

  const unlockedRaw = readStringArray(parsed, 'unlockedAchievements');
  const unlockedAchievements: AchievementId[] = [];
  for (const item of unlockedRaw) {
    if (isAchievementId(item)) unlockedAchievements.push(item);
  }

  const themeRaw = readString(parsed, 'selectedTheme', 'obsidian');
  const selectedTheme: ProfileThemeId = isProfileThemeId(themeRaw)
    ? themeRaw
    : 'obsidian';

  return {
    id,
    username: readString(parsed, 'username', 'anon'),
    anonHandle: readString(parsed, 'anonHandle', generateAnonHandle(id)),
    preferAnon: readBoolean(parsed, 'preferAnon', false),
    xp: readNumber(parsed, 'xp', 0),
    totalVotes: readNumber(parsed, 'totalVotes', 0),
    scenariosCompleted: readNumber(parsed, 'scenariosCompleted', 0),
    redVotes: readNumber(parsed, 'redVotes', 0),
    greenVotes: readNumber(parsed, 'greenVotes', 0),
    disasterVotes: readNumber(parsed, 'disasterVotes', 0),
    unhingedPlayed: readNumber(parsed, 'unhingedPlayed', 0),
    hotTakesVoted: readNumber(parsed, 'hotTakesVoted', 0),
    datingVoted: readNumber(parsed, 'datingVoted', 0),
    majorityMatches: readNumber(parsed, 'majorityMatches', 0),
    contrarianCount: readNumber(parsed, 'contrarianCount', 0),
    commentsPosted: readNumber(parsed, 'commentsPosted', 0),
    roomsPlayed: readNumber(parsed, 'roomsPlayed', 0),
    dailyCompletedDays: readNumber(parsed, 'dailyCompletedDays', 0),
    currentStreak: readNumber(parsed, 'currentStreak', 0),
    longestStreak: readNumber(parsed, 'longestStreak', 0),
    lastActiveDay: readOptionalString(parsed, 'lastActiveDay') ?? null,
    lastDailyCompleteDay: readOptionalString(parsed, 'lastDailyCompleteDay') ?? null,
    unlockedAchievements,
    selectedTheme,
    createdAt: readNumber(parsed, 'createdAt', Date.now()),
  };
};

const createDefaultStored = (userId: string, username: string): StoredPlayer => ({
  id: userId,
  username,
  anonHandle: generateAnonHandle(userId),
  preferAnon: false,
  xp: 0,
  totalVotes: 0,
  scenariosCompleted: 0,
  redVotes: 0,
  greenVotes: 0,
  disasterVotes: 0,
  unhingedPlayed: 0,
  hotTakesVoted: 0,
  datingVoted: 0,
  majorityMatches: 0,
  contrarianCount: 0,
  commentsPosted: 0,
  roomsPlayed: 0,
  dailyCompletedDays: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDay: null,
  lastDailyCompleteDay: null,
  unlockedAchievements: [],
  selectedTheme: 'obsidian',
  createdAt: Date.now(),
});

export const getOrCreatePlayer = async (
  scope: string,
  userId: string,
  username: string
): Promise<PlayerProfile> => {
  const key = keys.player(scope, userId);
  const raw = await redis.get(key);
  let stored = parseStoredPlayer(raw);
  if (!stored) {
    stored = createDefaultStored(userId, username);
    await redis.set(key, JSON.stringify(stored));
  } else if (username && username !== 'anonymous' && stored.username !== username) {
    stored = { ...stored, username };
    await redis.set(key, JSON.stringify(stored));
  }
  return toPublicProfile(stored);
};

export const savePlayerAndSyncLeaderboards = async (
  scope: string,
  stored: StoredPlayer,
  xpDelta: number,
  touchActive: boolean
): Promise<{ player: PlayerProfile; newAchievements: AchievementDef[] }> => {
  const dayKey = getUtcDayKey();
  let updated = stored;

  if (touchActive) {
    const nextStreak = computeNextStreak(stored.lastActiveDay, stored.currentStreak, dayKey);
    const longestStreak = Math.max(stored.longestStreak, nextStreak);
    updated = {
      ...updated,
      currentStreak: nextStreak,
      longestStreak,
      lastActiveDay: dayKey,
    };
    await redis.zAdd(keys.dailyActive(scope, dayKey), {
      member: stored.id,
      score: Date.now(),
    });
  }

  const newAchievements = evaluateNewAchievements(updated);
  let achievementXp = 0;
  if (newAchievements.length > 0) {
    const unlockedIds = [...updated.unlockedAchievements];
    for (const ach of newAchievements) {
      unlockedIds.push(ach.id);
      achievementXp += ach.xpReward;
    }
    updated = {
      ...updated,
      xp: updated.xp + achievementXp,
      unlockedAchievements: unlockedIds,
    };
  }

  await redis.set(keys.player(scope, updated.id), JSON.stringify(updated));

  const totalXpDelta = xpDelta + achievementXp;
  const weekKey = getUtcWeekKey();
  const monthKey = getUtcMonthKey();

  const tasks: Promise<unknown>[] = [
    redis.zAdd(keys.lbXp(scope, 'alltime'), { member: updated.id, score: updated.xp }),
    redis.zAdd(keys.lbStreak(scope), { member: updated.id, score: updated.longestStreak }),
    redis.zAdd(keys.lbScenarios(scope), {
      member: updated.id,
      score: updated.scenariosCompleted,
    }),
    redis.zAdd(keys.lbActive(scope), {
      member: updated.id,
      score: updated.totalVotes + updated.roomsPlayed,
    }),
  ];

  if (totalXpDelta > 0) {
    tasks.push(redis.zIncrBy(keys.lbXp(scope, `d:${dayKey}`), updated.id, totalXpDelta));
    tasks.push(redis.zIncrBy(keys.lbXp(scope, `w:${weekKey}`), updated.id, totalXpDelta));
    tasks.push(redis.zIncrBy(keys.lbXp(scope, `m:${monthKey}`), updated.id, totalXpDelta));
  }

  const decided = updated.majorityMatches + updated.contrarianCount;
  if (decided >= 3) {
    const pct = Math.round((updated.majorityMatches / decided) * 100);
    tasks.push(redis.zAdd(keys.lbAccuracy(scope), { member: updated.id, score: pct }));
  }

  await Promise.all(tasks);

  return {
    player: toPublicProfile(updated),
    newAchievements,
  };
};

export const mutatePlayer = async (
  scope: string,
  userId: string,
  username: string,
  updater: (current: StoredPlayer) => { next: StoredPlayer; xpDelta: number; touchActive: boolean }
): Promise<{ player: PlayerProfile; newAchievements: AchievementDef[] }> => {
  const key = keys.player(scope, userId);
  const raw = await redis.get(key);
  const base = parseStoredPlayer(raw) ?? createDefaultStored(userId, username);
  const { next, xpDelta, touchActive } = updater(base);
  return savePlayerAndSyncLeaderboards(scope, next, xpDelta, touchActive);
};

export const getStoredPlayer = async (
  scope: string,
  userId: string,
  username: string
): Promise<StoredPlayer> => {
  const key = keys.player(scope, userId);
  const raw = await redis.get(key);
  const parsed = parseStoredPlayer(raw);
  if (parsed) return parsed;
  const fresh = createDefaultStored(userId, username);
  await redis.set(key, JSON.stringify(fresh));
  return fresh;
};

export const getLeaderboard = async (
  scope: string,
  period: LeaderboardPeriod,
  metric: LeaderboardMetric,
  currentUserId: string
): Promise<{
  entries: LeaderboardEntry[];
  currentUserRank: number | null;
  currentUserScore: number;
}> => {
  let zKey = keys.lbXp(scope, 'alltime');
  if (metric === 'xp') {
    if (period === 'daily') zKey = keys.lbXp(scope, `d:${getUtcDayKey()}`);
    else if (period === 'weekly') zKey = keys.lbXp(scope, `w:${getUtcWeekKey()}`);
    else if (period === 'monthly') zKey = keys.lbXp(scope, `m:${getUtcMonthKey()}`);
    else zKey = keys.lbXp(scope, 'alltime');
  } else if (metric === 'streak') {
    zKey = keys.lbStreak(scope);
  } else if (metric === 'accuracy') {
    zKey = keys.lbAccuracy(scope);
  } else if (metric === 'active') {
    zKey = keys.lbActive(scope);
  } else if (metric === 'scenarios') {
    zKey = keys.lbScenarios(scope);
  }

  const rawRows = await redis.zRange(zKey, 0, 24, { by: 'rank', reverse: true });
  const totalCount = await redis.zCard(zKey);
  const userRankAsc = await redis.zRank(zKey, currentUserId);
  const userScore = (await redis.zScore(zKey, currentUserId)) ?? 0;

  const entries: LeaderboardEntry[] = [];
  if (rawRows.length > 0) {
    const playerKeys = rawRows.map((r) => keys.player(scope, r.member));
    const playerRaws = await redis.mGet(playerKeys);

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      if (!row) continue;
      const pRaw = playerRaws[i];
      const stored = parseStoredPlayer(pRaw ?? undefined);
      const displayName = stored
        ? stored.preferAnon
          ? stored.anonHandle
          : stored.username
        : generateAnonHandle(row.member);
      const level = getLevelForXp(stored?.xp ?? 0);
      entries.push({
        rank: i + 1,
        playerId: row.member,
        displayName,
        score: Math.round(row.score),
        levelTitle: level.title,
        streak: stored?.currentStreak ?? 0,
        isCurrentUser: row.member === currentUserId,
      });
    }
  }

  const currentUserRank =
    userRankAsc !== undefined ? Math.max(1, totalCount - userRankAsc) : null;

  return {
    entries,
    currentUserRank,
    currentUserScore: Math.round(userScore),
  };
};

export const getDisplayName = (player: Pick<PlayerProfile, 'preferAnon' | 'anonHandle' | 'username'>): string =>
  player.preferAnon ? player.anonHandle : player.username;
