import { useCallback, useEffect, useState } from 'react';
import type { HotTakesResponse, VoteResponse } from '../../shared/api';
import { formatNumber, getOptionEmoji, getOptionLabel } from '../../shared/gameLogic';
import type {
  AchievementDef,
  HotTake,
  HotTakeOption,
  PlayerProfile,
  VoteStats,
} from '../../shared/types';
import { DebatePanel } from '../components/DebatePanel';
import { LoadingSkeleton, MeterDots } from '../components/Feedback';
import { ArrowLeftIcon, FlameIcon } from '../components/Icons';
import { apiGet, apiPost, notify } from '../lib/api';

type HotTakeScreenProps = {
  onBack: () => void;
  onPlayerUpdate: (player: PlayerProfile, xpEarned: number, newAchievements: AchievementDef[]) => void;
};

const HOT_STYLES: Record<HotTakeOption, { bg: string; border: string; text: string; bar: string }> = {
  agree: {
    bg: 'bg-[#FF4757]/12',
    border: 'border-[#FF4757]/45',
    text: 'text-[#ff6b78]',
    bar: 'bg-gradient-to-r from-[#FF4757] to-orange-400',
  },
  disagree: {
    bg: 'bg-[#38BDF8]/12',
    border: 'border-[#38BDF8]/45',
    text: 'text-[#5ccbff]',
    bar: 'bg-gradient-to-r from-[#38BDF8] to-indigo-400',
  },
  depends: {
    bg: 'bg-[#8B5CF6]/14',
    border: 'border-[#8B5CF6]/45',
    text: 'text-[#b79bfb]',
    bar: 'bg-gradient-to-r from-[#8B5CF6] to-fuchsia-400',
  },
};

export const HotTakeScreen = ({
  onBack,
  onPlayerUpdate,
}: HotTakeScreenProps) => {
  const [takes, setTakes] = useState<HotTake[]>([]);
  const [votes, setVotes] = useState<Record<string, VoteStats>>({});
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiGet<HotTakesResponse>('/api/hottakes');
    if (res.ok) {
      setTakes(res.hotTakes);
      setVotes(res.votes);
    } else {
      notify(res.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const current = takes[idx];
  const stats = current ? (votes[current.id] ?? null) : null;

  const handleVote = async (option: HotTakeOption) => {
    if (!current || submitting) return;
    setSubmitting(true);
    const res = await apiPost<VoteResponse>('/api/vote', {
      scenarioId: current.id,
      option,
      kind: 'hottake',
    });
    setSubmitting(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setVotes((prev) => ({ ...prev, [current.id]: res.stats }));
    if (!res.alreadyVoted) {
      onPlayerUpdate(res.player, res.xpEarned, res.newAchievements);
    }
  };

  return (
    <div className="space-y-4 anim-fade-up">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl surface-elevated px-3 py-1.5 text-xs font-bold text-sub hover:text-main"
        >
          <ArrowLeftIcon size={15} />
          Home
        </button>
        <div className="flex items-center gap-1.5">
          <FlameIcon size={16} className="text-[#FF4757]" />
          <span className="text-xs font-black uppercase tracking-[0.16em] text-main">
            Hot Take Battle
          </span>
        </div>
        <span className="text-[11px] font-bold text-dim tabular-nums">
          {takes.length > 0 ? `${idx + 1}/${takes.length}` : ''}
        </span>
      </div>

      {loading ? (
        <LoadingSkeleton rows={2} />
      ) : !current ? (
        <div className="surface-card rounded-3xl p-8 text-center text-sm text-sub">
          No hot takes loaded yet.
        </div>
      ) : (
        <>
          <div className="gradient-rim">
            <div className="gradient-rim-inner relative overflow-hidden">
              <div className="pointer-events-none absolute -top-14 -left-12 w-48 h-48 rounded-full bg-[#FF4757]/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-14 -right-12 w-48 h-48 rounded-full bg-[#38BDF8]/20 blur-3xl" />

              <div className="relative p-5 sm:p-7">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-[10px] font-black uppercase tracking-[0.16em] px-2.5 py-1 rounded-full bg-[#FF4757]/15 border border-[#FF4757]/35 text-[#ff8b95]">
                    {current.category}
                  </span>
                  <MeterDots label="Heat" value={current.spice} color="#FF4757" />
                </div>

                <h2 className="text-2xl sm:text-[28px] font-black tracking-[-0.03em] text-main leading-[1.16] text-center py-2">
                  &ldquo;{current.statement}&rdquo;
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-sub text-center font-medium">
                  {current.subtext}
                </p>

                {!stats?.userVote ? (
                  <div className="grid grid-cols-3 gap-2.5 mt-6">
                    {(['agree', 'disagree', 'depends'] as const).map((opt) => {
                      const st = HOT_STYLES[opt];
                      const lip =
                        opt === 'agree'
                          ? 'border-b-[4px] border-b-[#cc2938]'
                          : opt === 'disagree'
                            ? 'border-b-[4px] border-b-[#0284c7]'
                            : 'border-b-[4px] border-b-[#5b21b6]';
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleVote(opt)}
                          className={`btn-3d cursor-pointer rounded-2xl border py-4 px-2 text-center hover:brightness-110 ${st.bg} ${st.border} ${lip}`}
                        >
                          <div className="text-2xl mb-1">{getOptionEmoji(opt)}</div>
                          <div className={`text-xs font-black tracking-wider ${st.text}`}>
                            {getOptionLabel(opt)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-6 space-y-3 anim-pop">
                    <div className="text-[11px] font-bold text-dim text-center">
                      {formatNumber(stats.total)} votes • Majority:{' '}
                      <span className="text-main font-black">
                        {stats.majorityOption ? getOptionLabel(stats.majorityOption) : 'Tie'}
                      </span>
                    </div>
                    {stats.total > 0 ? (
                      <div className="h-3 w-full rounded-full overflow-hidden flex gap-0.5 bg-white/5 p-0.5">
                        {(['agree', 'disagree', 'depends'] as const).map((opt) => {
                          const pct = stats.percentages[opt] ?? 0;
                          if (pct <= 0) return null;
                          return (
                            <div
                              key={opt}
                              className={`h-full first:rounded-l-full last:rounded-r-full ${
                                opt === 'agree'
                                  ? 'bg-[#FF4757]'
                                  : opt === 'disagree'
                                    ? 'bg-[#38BDF8]'
                                    : 'bg-[#8B5CF6]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          );
                        })}
                      </div>
                    ) : null}
                    {(['agree', 'disagree', 'depends'] as const).map((opt) => {
                      const st = HOT_STYLES[opt];
                      const pct = stats.percentages[opt] ?? 0;
                      const count = stats.counts[opt] ?? 0;
                      const isMine = stats.userVote === opt;
                      return (
                        <div
                          key={opt}
                          className={`relative overflow-hidden rounded-2xl border p-3 ${
                            isMine ? `${st.border} ${st.bg}` : 'border-hairline surface-elevated'
                          }`}
                        >
                          <div
                            className={`absolute inset-y-0 left-0 opacity-24 transition-all duration-700 ${st.bar}`}
                            style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}
                          />
                          <div className="relative flex items-center justify-between">
                            <span className="text-xs sm:text-sm font-black text-main flex items-center gap-2">
                              {getOptionEmoji(opt)} {getOptionLabel(opt)}
                              {isMine ? (
                                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded-md bg-white/18">
                                  You
                                </span>
                              ) : null}
                            </span>
                            <span className="text-sm font-black text-main tabular-nums">
                              {pct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              className="cursor-pointer flex-1 rounded-2xl surface-elevated py-2.5 text-xs font-black text-main disabled:opacity-35"
            >
              ← Prev Take
            </button>
            <button
              type="button"
              onClick={() => setIdx((i) => (i + 1) % takes.length)}
              className="cursor-pointer flex-1 rounded-2xl bg-gradient-to-r from-[#FF4757] to-[#8B5CF6] py-2.5 text-xs font-black text-white"
            >
              Next Hot Take →
            </button>
          </div>

          <DebatePanel
            scenarioId={current.id}
            onPlayerUpdate={onPlayerUpdate}
          />
        </>
      )}
    </div>
  );
};
