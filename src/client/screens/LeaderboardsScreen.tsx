import { useCallback, useEffect, useState } from 'react';
import type { LeaderboardResponse } from '../../shared/api';
import { formatNumber } from '../../shared/gameLogic';
import type {
  LeaderboardEntry,
  LeaderboardMetric,
  LeaderboardPeriod,
} from '../../shared/types';
import { LoadingSkeleton } from '../components/Feedback';
import { TrophyIcon } from '../components/Icons';
import { apiGet, notify } from '../lib/api';

type LeaderboardsScreenProps = {
  subredditName: string;
};

const PERIODS: Array<{ key: LeaderboardPeriod; label: string }> = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'alltime', label: 'All-Time' },
];

const METRICS: Array<{ key: LeaderboardMetric; label: string; suffix: string }> = [
  { key: 'xp', label: 'XP', suffix: 'XP' },
  { key: 'streak', label: 'Streak', suffix: 'd' },
  { key: 'accuracy', label: 'Accuracy', suffix: '%' },
  { key: 'active', label: 'Active', suffix: 'pts' },
  { key: 'scenarios', label: 'Played', suffix: '' },
];

export const LeaderboardsScreen = ({ subredditName }: LeaderboardsScreenProps) => {
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly');
  const [metric, setMetric] = useState<LeaderboardMetric>('xp');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [myScore, setMyScore] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiGet<LeaderboardResponse>(
      `/api/leaderboards?period=${period}&metric=${metric}`
    );
    if (res.ok) {
      setEntries(res.entries);
      setMyRank(res.currentUserRank);
      setMyScore(res.currentUserScore);
    } else {
      notify(res.error);
    }
    setLoading(false);
  }, [period, metric]);

  useEffect(() => {
    void load();
  }, [load]);

  const metricMeta = METRICS.find((m) => m.key === metric) ?? METRICS[0]!;
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="space-y-4 anim-fade-up">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-amber-500/18 text-amber-400 flex items-center justify-center">
            <TrophyIcon size={18} />
          </div>
          <div>
            <h1 className="text-lg font-black text-main leading-tight">Leaderboards</h1>
            <p className="text-[11px] text-dim">r/{subredditName} Hall of Judges</p>
          </div>
        </div>
        {myRank ? (
          <div className="rounded-xl bg-[#8B5CF6]/18 border border-[#8B5CF6]/40 px-3 py-1.5 text-right">
            <div className="text-[10px] font-bold uppercase text-[#c4b5fd]">Your Rank</div>
            <div className="text-sm font-black text-main tabular-nums">
              #{myRank} • {formatNumber(myScore)}
              {metricMeta.suffix ? ` ${metricMeta.suffix}` : ''}
            </div>
          </div>
        ) : null}
      </div>

      {/* Metric Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMetric(m.key)}
            className={`cursor-pointer shrink-0 rounded-xl px-3.5 py-2 text-xs font-black border transition-all ${
              metric === m.key
                ? 'bg-gradient-to-r from-[#FF4757] to-[#8B5CF6] border-transparent text-white'
                : 'surface-elevated border-hairline text-sub hover:text-main'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Period selector only applies to XP */}
      {metric === 'xp' ? (
        <div className="grid grid-cols-4 gap-1 surface-soft rounded-2xl p-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriod(p.key)}
              className={`cursor-pointer rounded-xl py-1.5 text-[11px] font-extrabold transition-colors ${
                period === p.key ? 'bg-white/12 text-main shadow-sm' : 'text-dim hover:text-main'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      ) : null}

      {loading ? (
        <LoadingSkeleton rows={2} />
      ) : entries.length === 0 ? (
        <div className="surface-card rounded-3xl p-8 text-center">
          <div className="text-3xl mb-2">🏁</div>
          <h2 className="text-base font-black text-main">Board is wide open!</h2>
          <p className="text-xs text-sub mt-1">
            Cast a vote on today&apos;s Daily Drama to claim the #1 throne in r/{subredditName}.
          </p>
        </div>
      ) : (
        <>
          {/* Elevated Olympic Podium (2nd - 1st - 3rd) */}
          <div className="grid grid-cols-3 gap-2.5 items-end pt-3">
            {[top3[1], top3[0], top3[2]].map((entry, slot) => {
              const rankNum = slot === 1 ? 1 : slot === 0 ? 2 : 3;
              if (!entry) {
                return <div key={`empty-${slot}`} />;
              }
              const isFirst = rankNum === 1;
              return (
                <div
                  key={entry.playerId}
                  className={`relative surface-card rounded-3xl p-3 sm:p-4 text-center flex flex-col items-center justify-end border ${
                    isFirst
                      ? 'min-h-[168px] border-amber-400/60 bg-gradient-to-b from-amber-400/18 to-amber-500/4 shadow-[0_14px_38px_-12px_rgba(251,191,36,0.45)]'
                      : rankNum === 2
                        ? 'min-h-[140px] border-slate-300/35 bg-gradient-to-b from-slate-300/10 to-transparent'
                        : 'min-h-[126px] border-orange-400/35 bg-gradient-to-b from-orange-400/10 to-transparent'
                  }`}
                >
                  {isFirst ? (
                    <div className="absolute -top-4 text-2xl drop-shadow anim-float">👑</div>
                  ) : null}
                  <div className="text-2xl mb-1">
                    {rankNum === 1 ? '🥇' : rankNum === 2 ? '🥈' : '🥉'}
                  </div>
                  <div className="text-xs font-black text-main truncate w-full">
                    {entry.displayName}
                  </div>
                  <div className="text-[10px] text-dim truncate w-full">{entry.levelTitle}</div>
                  <div
                    className={`mt-2 text-sm sm:text-base font-black tabular-nums ${
                      isFirst ? 'text-amber-300' : 'text-[#4ee88f]'
                    }`}
                  >
                    {formatNumber(entry.score)}
                    {metricMeta.suffix ? ` ${metricMeta.suffix}` : ''}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Remaining rows */}
          {rest.length > 0 ? (
            <div className="surface-card rounded-3xl overflow-hidden divide-y divide-[var(--border-subtle)]">
              {rest.map((entry) => (
                <div
                  key={entry.playerId}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${
                    entry.isCurrentUser ? 'bg-[#8B5CF6]/14' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-black text-dim tabular-nums w-6">
                      #{entry.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-main truncate flex items-center gap-1.5">
                        {entry.displayName}
                        {entry.isCurrentUser ? (
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-[#8B5CF6]/25 text-[#c4b5fd]">
                            You
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[10px] text-dim truncate">
                        {entry.levelTitle} • {entry.streak}d streak
                      </div>
                    </div>
                  </div>
                  <div className="text-sm font-black text-main tabular-nums shrink-0">
                    {formatNumber(entry.score)}
                    {metricMeta.suffix ? ` ${metricMeta.suffix}` : ''}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};
