import { useCallback, useEffect, useState } from 'react';
import type { ScenariosListResponse, VoteResponse } from '../../shared/api';
import { getOptionEmoji, getOptionLabel } from '../../shared/gameLogic';
import type {
  AchievementDef,
  PlayerProfile,
  Scenario,
  VoteOption,
  VoteStats,
} from '../../shared/types';
import { DebatePanel } from '../components/DebatePanel';
import { LoadingSkeleton } from '../components/Feedback';
import { ArrowLeftIcon, BoltIcon } from '../components/Icons';
import { ScenarioCard } from '../components/ScenarioCard';
import { apiGet, apiPost, notify, shareText } from '../lib/api';

type UnhingedScreenProps = {
  onBack: () => void;
  onPlayerUpdate: (player: PlayerProfile, xpEarned: number, newAchievements: AchievementDef[]) => void;
};

export const UnhingedScreen = ({
  onBack,
  onPlayerUpdate,
}: UnhingedScreenProps) => {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [votes, setVotes] = useState<Record<string, VoteStats>>({});
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [combo, setCombo] = useState(0);
  const [timerSec, setTimerSec] = useState(20);
  const [showDebate, setShowDebate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiGet<ScenariosListResponse>('/api/scenarios?mode=unhinged');
    if (res.ok) {
      // Shuffle lightly so each visit feels fresh
      const shuffled = [...res.scenarios].sort(() => Math.random() - 0.5);
      setScenarios(shuffled);
      setVotes(res.votes);
      setIdx(0);
      setTimerSec(20);
    } else {
      notify(res.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const current = scenarios[idx];
  const stats = current ? (votes[current.id] ?? null) : null;

  useEffect(() => {
    if (!current || stats?.userVote || loading) return;
    setTimerSec(20);
    const interval = window.setInterval(() => {
      setTimerSec((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [current, stats?.userVote, loading]);

  const handleVote = async (option: VoteOption) => {
    if (!current || submitting) return;
    setSubmitting(true);
    const res = await apiPost<VoteResponse>('/api/vote', {
      scenarioId: current.id,
      option,
      kind: 'unhinged',
    });
    setSubmitting(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setVotes((prev) => ({ ...prev, [current.id]: res.stats }));
    if (!res.alreadyVoted) {
      setCombo((c) => c + 1);
      onPlayerUpdate(res.player, res.xpEarned, res.newAchievements);
    }
  };

  const handleNext = () => {
    if (scenarios.length === 0) return;
    setShowDebate(false);
    setIdx((prev) => (prev + 1) % scenarios.length);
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
          <BoltIcon size={16} className="text-fuchsia-400" />
          <span className="text-xs font-black uppercase tracking-[0.16em] text-main">
            Unhinged Blitz
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/35 px-2.5 py-1 text-xs font-black text-fuchsia-300 tabular-nums">
          🔥 {combo}
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={1} />
      ) : !current ? (
        <div className="surface-card rounded-3xl p-8 text-center">
          <p className="text-sm text-sub">No unhinged cards available right now.</p>
        </div>
      ) : (
        <>
          {/* Blitz timer bar */}
          {!stats?.userVote ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-dim">
                  {timerSec === 0 ? 'Clock expired — still judge!' : 'Quick instinct timer'}
                </span>
                <span className={`tabular-nums ${timerSec <= 5 ? 'text-[#FF4757]' : 'text-fuchsia-300'}`}>
                  {timerSec}s
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-1000 linear ${
                    timerSec <= 5 ? 'bg-[#FF4757]' : 'bg-gradient-to-r from-[#8B5CF6] to-fuchsia-400'
                  }`}
                  style={{ width: `${(timerSec / 20) * 100}%` }}
                />
              </div>
            </div>
          ) : null}

          <ScenarioCard
            scenario={current}
            stats={stats}
            submitting={submitting}
            onVote={(opt) => void handleVote(opt)}
            onShare={() => {
              if (!stats?.userVote) return;
              void shareText(
                `Unhinged — ${current.title}`,
                `UNHINGED FLAGDD: "${current.title}"\nMy take: ${getOptionEmoji(stats.userVote)} ${getOptionLabel(stats.userVote)}`
              );
            }}
            indexLabel={`Card ${idx + 1} / ${scenarios.length}`}
          />

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowDebate((v) => !v)}
              className="cursor-pointer rounded-2xl surface-elevated px-4 py-3 text-xs font-black text-main hover:brightness-110"
            >
              {showDebate ? 'Hide Debate' : '💬 Debate'}
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="cursor-pointer flex-1 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-[#8B5CF6] py-3 text-xs font-black uppercase tracking-wider text-white hover:brightness-110 active:scale-[0.98] transition-all"
            >
              Next Unhinged Card →
            </button>
          </div>

          {showDebate ? (
            <DebatePanel
              scenarioId={current.id}
              onPlayerUpdate={onPlayerUpdate}
            />
          ) : null}
        </>
      )}
    </div>
  );
};
