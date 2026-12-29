import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import type { RoomResponse } from '../../shared/api';
import { getOptionEmoji, getOptionLabel } from '../../shared/gameLogic';
import type {
  AchievementDef,
  BattleRoom,
  PlayerProfile,
  VoteOption,
} from '../../shared/types';
import { ArrowLeftIcon, ShareIcon, UsersIcon } from '../components/Icons';
import { VerdictEmblem } from '../components/VerdictEmblems';
import { apiGet, apiPost, notify, shareText } from '../lib/api';

type BattleRoomScreenProps = {
  currentUserId: string;
  onBack: () => void;
  onPlayerUpdate: (player: PlayerProfile, xpEarned: number, newAchievements: AchievementDef[]) => void;
};

export const BattleRoomScreen = ({
  currentUserId,
  onBack,
  onPlayerUpdate,
}: BattleRoomScreenProps) => {
  const [room, setRoom] = useState<BattleRoom | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [roundCount, setRoundCount] = useState(3);
  const [duration, setDuration] = useState(30);
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const pollRoom = useCallback(async (code: string) => {
    const res = await apiGet<RoomResponse>(`/api/rooms/${encodeURIComponent(code)}`);
    if (res.ok) {
      setRoom(res.room);
    }
  }, []);

  useEffect(() => {
    if (!room) return;
    const interval = window.setInterval(() => {
      void pollRoom(room.code);
    }, 2500);
    return () => window.clearInterval(interval);
  }, [room, pollRoom]);

  useEffect(() => {
    if (!room?.roundEndsAt || room.status !== 'voting') {
      setSecondsLeft(0);
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.ceil(((room.roundEndsAt ?? 0) - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    update();
    const t = window.setInterval(update, 500);
    return () => window.clearInterval(t);
  }, [room?.roundEndsAt, room?.status]);

  const handleCreate = async () => {
    setBusy(true);
    const res = await apiPost<RoomResponse>('/api/rooms/create', {
      roundCount,
      roundDurationSec: duration,
    });
    setBusy(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setRoom(res.room);
    notify(`Room ${res.room.code} created!`, 'success');
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      notify('Enter a 6-character room code');
      return;
    }
    setBusy(true);
    const res = await apiPost<RoomResponse>('/api/rooms/join', { code });
    setBusy(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setRoom(res.room);
  };

  const handleStart = async () => {
    if (!room) return;
    setBusy(true);
    const res = await apiPost<RoomResponse>(`/api/rooms/${room.code}/start`, {});
    setBusy(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setRoom(res.room);
  };

  const handleVote = async (option: VoteOption) => {
    if (!room) return;
    setBusy(true);
    const res = await apiPost<RoomResponse>(`/api/rooms/${room.code}/vote`, { option });
    setBusy(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setRoom(res.room);
    if (res.player && (res.xpEarned ?? 0) > 0) {
      onPlayerUpdate(res.player, res.xpEarned ?? 0, res.newAchievements ?? []);
    }
  };

  const handleShareCode = () => {
    if (!room) return;
    void shareText(
      `Join my FLAGDD Battle Room: ${room.code}`,
      `Join my FLAGDD Friend Group Battle! Enter room code ${room.code} inside the game to judge drama together.`
    );
  };

  const meInRoom = room?.players.find((p) => p.id === currentUserId);
  const isHost = room?.hostId === currentUserId;
  const sortedPlayers = room
    ? [...room.players].sort((a, b) => b.score - a.score)
    : [];
  const latestResult =
    room && room.roundResults.length > 0
      ? room.roundResults[room.roundResults.length - 1]
      : null;

  return (
    <div className="space-y-4 anim-fade-up">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (room) setRoom(null);
            else onBack();
          }}
          className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl surface-elevated px-3 py-1.5 text-xs font-bold text-sub hover:text-main"
        >
          <ArrowLeftIcon size={15} />
          {room ? 'Leave View' : 'Home'}
        </button>
        <div className="flex items-center gap-1.5">
          <UsersIcon size={16} className="text-[#2ED573]" />
          <span className="text-xs font-black uppercase tracking-[0.16em] text-main">
            Friend Battle
          </span>
        </div>
        {room ? (
          <button
            type="button"
            onClick={handleShareCode}
            className="cursor-pointer inline-flex items-center gap-1 rounded-xl surface-elevated px-2.5 py-1.5 text-[11px] font-bold text-main"
          >
            <ShareIcon size={13} />
            Invite
          </button>
        ) : (
          <span className="w-12" />
        )}
      </div>

      {!room ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Create Room */}
          <div className="surface-card rounded-3xl p-5 space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#2ED573]">
                Host a Room
              </span>
              <h2 className="text-xl font-black text-main mt-0.5">Start a Battle</h2>
              <p className="text-xs text-sub mt-1">
                Blind simultaneous voting. Reveal everyone&apos;s red-flag radar at once.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-dim block mb-1.5">Rounds</label>
                <div className="grid grid-cols-2 gap-2">
                  {[3, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRoundCount(n)}
                      className={`cursor-pointer rounded-xl py-2 text-xs font-black border transition-all ${
                        roundCount === n
                          ? 'bg-[#2ED573]/18 border-[#2ED573] text-[#5ef09b]'
                          : 'surface-soft border-hairline text-sub'
                      }`}
                    >
                      {n} Rounds
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-dim block mb-1.5">Timer</label>
                <div className="grid grid-cols-3 gap-2">
                  {[20, 30, 45].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDuration(s)}
                      className={`cursor-pointer rounded-xl py-2 text-xs font-black border transition-all ${
                        duration === s
                          ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-[#c4b5fd]'
                          : 'surface-soft border-hairline text-sub'
                      }`}
                    >
                      {s}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCreate()}
              className="cursor-pointer w-full rounded-2xl bg-gradient-to-r from-[#2ED573] to-emerald-500 py-3 text-xs font-black uppercase tracking-wider text-[#051d10] hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
            >
              Create Room Code
            </button>
          </div>

          {/* Join Room */}
          <form onSubmit={(e) => void handleJoin(e)} className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#a78bfa]">
                  Have a Code?
                </span>
                <h2 className="text-xl font-black text-main mt-0.5">Join Friends</h2>
                <p className="text-xs text-sub mt-1">
                  Enter the 6-character code shared in your group chat or thread.
                </p>
              </div>
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="e.g. DRAMA9"
                className="surface-input w-full rounded-2xl px-4 py-3.5 text-center text-xl font-black tracking-[0.26em] uppercase"
              />
            </div>

            <button
              type="submit"
              disabled={busy || joinCode.trim().length < 4}
              className="cursor-pointer w-full rounded-2xl bg-gradient-to-r from-[#FF4757] to-[#8B5CF6] py-3 text-xs font-black uppercase tracking-wider text-white hover:brightness-110 active:scale-[0.98] disabled:opacity-45"
            >
              Join Battle Room
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Room Header */}
          <div className="surface-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.16em] text-dim">
                Room Code • {room.status.toUpperCase()}
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-[0.2em] text-main font-mono">
                {room.code}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-xl surface-soft px-3 py-1.5 text-xs font-black text-sub tabular-nums">
                Round {Math.min(room.currentRound + 1, room.roundCount)}/{room.roundCount}
              </span>
              {room.status === 'voting' ? (
                <span className={`rounded-xl px-3 py-1.5 text-xs font-black tabular-nums ${secondsLeft <= 5 ? 'bg-[#FF4757]/20 text-[#FF4757]' : 'bg-[#8B5CF6]/20 text-[#c4b5fd]'}`}>
                  {secondsLeft}s
                </span>
              ) : null}
            </div>
          </div>

          {/* LOBBY */}
          {room.status === 'lobby' ? (
            <div className="surface-card rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-main">
                  Players ({room.players.length}/12)
                </h3>
                <span className="text-[11px] font-semibold text-[#2ED573] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2ED573] animate-pulse" />
                  Live
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {room.players.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl surface-soft px-3 py-2.5 flex items-center gap-2"
                  >
                    <span className="text-base">{p.isHost ? '👑' : '🎭'}</span>
                    <span className="text-xs font-bold text-main truncate">{p.name}</span>
                  </div>
                ))}
              </div>
              {isHost ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStart()}
                  className="cursor-pointer w-full rounded-2xl bg-gradient-to-r from-[#2ED573] to-emerald-500 py-3.5 text-sm font-black uppercase tracking-wider text-[#051d10] hover:brightness-105"
                >
                  Start Round 1 🚀
                </button>
              ) : (
                <div className="text-center text-xs font-semibold text-sub py-2">
                  Waiting for the host to start Round 1...
                </div>
              )}
            </div>
          ) : null}

          {/* VOTING */}
          {room.status === 'voting' && room.currentScenario ? (
            <div className="surface-card rounded-3xl p-5 space-y-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#FF4757]">
                  Blind Vote • Votes Reveal Together
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-main mt-1">
                  {room.currentScenario.title}
                </h2>
                <p className="text-sm text-sub mt-2">{room.currentScenario.description}</p>
              </div>

              {meInRoom?.hasVoted ? (
                <div className="rounded-2xl bg-[#2ED573]/12 border border-[#2ED573]/35 p-4 text-center">
                  <div className="text-2xl mb-1">🔒</div>
                  <div className="text-sm font-black text-[#5ef09b]">Vote locked in!</div>
                  <div className="text-xs text-sub mt-0.5">
                    Waiting for everyone else or timer to expire...
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['red', 'green', 'disaster'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={busy}
                      onClick={() => void handleVote(opt)}
                      className={`btn-3d cursor-pointer flex sm:flex-col items-center sm:justify-center gap-3 sm:gap-2 rounded-2xl border py-4 px-4 sm:py-5 ${
                        opt === 'red'
                          ? 'bg-gradient-to-b from-[#FF4757]/24 to-[#FF4757]/10 border-[#FF4757]/50 border-b-[4px] border-b-[#cc2938] text-[#ff7582]'
                          : opt === 'green'
                            ? 'bg-gradient-to-b from-[#2ED573]/24 to-[#2ED573]/10 border-[#2ED573]/50 border-b-[4px] border-b-[#199e51] text-[#4ee88f]'
                            : 'bg-gradient-to-b from-[#8B5CF6]/28 to-[#6d28d9]/12 border-[#a78bfa]/55 border-b-[4px] border-b-[#5b21b6] text-[#c4b0ff]'
                      }`}
                    >
                      <VerdictEmblem option={opt} size={30} />
                      <div className="text-xs font-black tracking-wide">{getOptionLabel(opt)}</div>
                    </button>
                  ))}
                </div>
              )}

              {/* Voting status dots */}
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-hairline">
                {room.players.map((p) => (
                  <span
                    key={p.id}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      p.hasVoted
                        ? 'bg-[#2ED573]/18 text-[#5ef09b]'
                        : 'surface-soft text-dim'
                    }`}
                  >
                    {p.hasVoted ? '✓' : '…'} {p.name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {/* REVEAL */}
          {room.status === 'reveal' && latestResult ? (
            <div className="surface-card rounded-3xl p-5 space-y-4 anim-pop">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                  Simultaneous Reveal!
                </span>
                <h3 className="text-lg font-black text-main mt-0.5">
                  {latestResult.scenarioTitle}
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['red', 'green', 'disaster'] as const).map((opt) => (
                  <div
                    key={opt}
                    className={`rounded-2xl p-3 text-center border ${
                      latestResult.majority === opt
                        ? 'border-amber-400/50 bg-amber-400/12'
                        : 'border-hairline surface-soft'
                    }`}
                  >
                    <div className="text-xl">{getOptionEmoji(opt)}</div>
                    <div className="text-lg font-black text-main tabular-nums">
                      {latestResult.counts[opt]}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-dim">
                      {getOptionLabel(opt).split(' ')[0]}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                {latestResult.votes.map((v) => (
                  <div
                    key={v.playerId}
                    className="flex items-center justify-between rounded-xl surface-elevated px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-main">{v.playerName}</span>
                    <span className="font-black text-sub">
                      {getOptionEmoji(v.option)} {getOptionLabel(v.option)}
                    </span>
                  </div>
                ))}
              </div>

              {isHost ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStart()}
                  className="cursor-pointer w-full rounded-2xl bg-gradient-to-r from-[#FF4757] to-[#8B5CF6] py-3 text-xs font-black uppercase tracking-wider text-white"
                >
                  {room.currentRound + 1 >= room.roundCount
                    ? 'Show Final Podium 🏆'
                    : `Start Round ${room.currentRound + 2} →`}
                </button>
              ) : (
                <div className="text-center text-xs text-sub">
                  Waiting for host to continue...
                </div>
              )}
            </div>
          ) : null}

          {/* FINISHED */}
          {room.status === 'finished' ? (
            <div className="surface-card rounded-3xl p-5 space-y-4 anim-pop">
              <div className="text-center">
                <div className="text-4xl mb-1">🏆</div>
                <h2 className="text-xl font-black text-main">Final Room Standings</h2>
                <p className="text-xs text-sub">Winner: {sortedPlayers[0]?.name ?? 'Everyone'}!</p>
              </div>
              <div className="space-y-2">
                {sortedPlayers.map((p, i) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl surface-soft px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-black w-6">
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                      </span>
                      <span className="text-sm font-black text-main">{p.name}</span>
                    </div>
                    <span className="text-sm font-black text-[#2ED573] tabular-nums">
                      {p.score} pts
                    </span>
                  </div>
                ))}
              </div>
              {isHost ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStart()}
                  className="cursor-pointer w-full rounded-2xl bg-gradient-to-r from-[#2ED573] to-[#8B5CF6] py-3 text-xs font-black uppercase tracking-wider text-white"
                >
                  Play Another Match 🔄
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Live Room Scoreboard */}
          {room.status !== 'lobby' && room.status !== 'finished' ? (
            <div className="surface-elevated rounded-2xl p-4 space-y-2">
              <div className="text-[10px] font-black uppercase tracking-[0.16em] text-dim">
                Room Leaderboard
              </div>
              {sortedPlayers.map((p, i) => (
                <div key={p.id} className="flex items-center justify-between text-xs">
                  <span className="font-bold text-sub">
                    {i + 1}. {p.name}
                  </span>
                  <span className="font-black text-main tabular-nums">{p.score} pts</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
