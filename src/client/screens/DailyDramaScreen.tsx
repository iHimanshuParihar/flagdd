import { useEffect } from 'react';
import { getOptionEmoji, getOptionLabel } from '../../shared/gameLogic';
import type {
  AchievementDef,
  PlayerProfile,
  Scenario,
  VoteOption,
  VoteStats,
} from '../../shared/types';
import { DebatePanel } from '../components/DebatePanel';
import { ArrowLeftIcon, ShareIcon } from '../components/Icons';
import { ScenarioCard } from '../components/ScenarioCard';
import { shareText } from '../lib/api';

type DailyDramaScreenProps = {
  scenarios: Scenario[];
  votes: Record<string, VoteStats>;
  currentIndex: number;
  setCurrentIndex: (idx: number) => void;
  dayKey: string;
  submitting: boolean;
  onVote: (scenarioId: string, option: VoteOption) => void;
  onBack: () => void;
  onPlayerUpdate: (player: PlayerProfile, xpEarned: number, newAchievements: AchievementDef[]) => void;
};

export const DailyDramaScreen = ({
  scenarios,
  votes,
  currentIndex,
  setCurrentIndex,
  dayKey,
  submitting,
  onVote,
  onBack,
  onPlayerUpdate,
}: DailyDramaScreenProps) => {
  const safeIdx = Math.max(0, Math.min(scenarios.length - 1, currentIndex));
  const scenario = scenarios[safeIdx];
  const stats = scenario ? (votes[scenario.id] ?? null) : null;
  const completedCount = scenarios.filter((s) => Boolean(votes[s.id]?.userVote)).length;
  const allDone = completedCount === scenarios.length && scenarios.length > 0;
  const matchCount = scenarios.filter((s) => votes[s.id]?.matchedMajority === true).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!scenario || stats?.userVote || submitting) return;
      const tag = (e.target instanceof HTMLElement ? e.target.tagName : '').toLowerCase();
      if (tag === 'textarea' || tag === 'input') return;
      if (e.key === '1') onVote(scenario.id, 'red');
      else if (e.key === '2') onVote(scenario.id, 'green');
      else if (e.key === '3') onVote(scenario.id, 'disaster');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [scenario, stats, submitting, onVote]);

  const handleShareSummary = () => {
    const squares = scenarios
      .map((s) => {
        const v = votes[s.id]?.userVote;
        return v ? getOptionEmoji(v) : '⬜';
      })
      .join(' ');
    const text = `FLAGDD Daily Drama (${dayKey})\n${squares}\nMatched majority: ${matchCount}/${scenarios.length}\nWho's cooked today?`;
    void shareText('FLAGDD Daily Drama Result', text);
  };

  const handleShareSingle = () => {
    if (!scenario || !stats?.userVote) return;
    const text = `FLAGDD 🚩 "${scenario.title}"\nMy verdict: ${getOptionEmoji(stats.userVote)} ${getOptionLabel(stats.userVote)}\nCommunity: 🚩${stats.percentages['red'] ?? 0}% | 💚${stats.percentages['green'] ?? 0}% | 💀${stats.percentages['disaster'] ?? 0}%`;
    void shareText(`FLAGDD — ${scenario.title}`, text);
  };

  if (!scenario) {
    return (
      <div className="surface-card rounded-3xl p-8 text-center">
        <div className="text-3xl mb-2">😅</div>
        <h2 className="text-lg font-black text-main">No daily scenarios loaded</h2>
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer mt-4 rounded-xl bg-[#8B5CF6] px-4 py-2 text-xs font-black text-white"
        >
          Back Home
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 anim-fade-up">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl surface-elevated px-3 py-1.5 text-xs font-bold text-sub hover:text-main"
        >
          <ArrowLeftIcon size={15} />
          Home
        </button>
        <div className="text-center">
          <div className="text-xs font-black uppercase tracking-[0.16em] text-main">
            Daily Drama
          </div>
          <div className="text-[10px] text-dim tabular-nums">{dayKey}</div>
        </div>
        <button
          type="button"
          onClick={handleShareSummary}
          className="cursor-pointer inline-flex items-center gap-1 rounded-xl surface-elevated px-3 py-1.5 text-xs font-bold text-sub hover:text-main"
        >
          <ShareIcon size={14} />
          Share
        </button>
      </div>

      {/* Step dots */}
      <div className="grid grid-cols-5 gap-2">
        {scenarios.map((s, idx) => {
          const v = votes[s.id]?.userVote;
          const active = idx === safeIdx;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`cursor-pointer rounded-2xl py-2 px-1 text-center border transition-all active:scale-95 ${
                active
                  ? 'border-[#8B5CF6] bg-[#8B5CF6]/18 text-main shadow-md shadow-[#8B5CF6]/15'
                  : v
                    ? 'border-[#2ED573]/35 bg-[#2ED573]/10 text-[#5ef09b]'
                    : 'border-hairline surface-elevated text-dim hover:text-main'
              }`}
            >
              <div className="text-[11px] font-black">
                {v ? getOptionEmoji(v) : `#${idx + 1}`}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider truncate mt-0.5">
                {v ? 'Done' : 'Open'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Completion celebration banner */}
      {allDone ? (
        <div className="rounded-3xl bg-gradient-to-r from-[#2ED573]/16 via-[#8B5CF6]/16 to-[#FF4757]/16 border border-[#2ED573]/40 p-4 flex flex-wrap items-center justify-between gap-3 anim-pop">
          <div>
            <div className="text-sm font-black text-main">
              Daily Drama Complete! +75 Bonus XP Claimed 🎉
            </div>
            <div className="text-xs text-sub mt-0.5">
              Matched majority on <span className="font-black text-main">{matchCount}/{scenarios.length}</span> scenarios. Come back tomorrow for 5 fresh drops.
            </div>
          </div>
          <button
            type="button"
            onClick={handleShareSummary}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-[#2ED573] px-3.5 py-2 text-xs font-black text-[#061c10] hover:brightness-105"
          >
            <ShareIcon size={14} />
            Share Card
          </button>
        </div>
      ) : null}

      {/* Main Scenario Card */}
      <ScenarioCard
        scenario={scenario}
        stats={stats}
        submitting={submitting}
        onVote={(opt) => onVote(scenario.id, opt)}
        onShare={handleShareSingle}
        indexLabel={`Case ${safeIdx + 1} of ${scenarios.length}`}
      />

      {/* Keyboard hint on desktop when unvoted */}
      {!stats?.userVote ? (
        <p className="hidden sm:block text-center text-[11px] text-dim">
          Pro tip: press <kbd className="surface-soft px-1.5 py-0.5 rounded font-mono">1</kbd> Red Flag,{' '}
          <kbd className="surface-soft px-1.5 py-0.5 rounded font-mono">2</kbd> Green Flag,{' '}
          <kbd className="surface-soft px-1.5 py-0.5 rounded font-mono">3</kbd> Disaster
        </p>
      ) : null}

      {/* Prev / Next Navigation */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={safeIdx === 0}
          onClick={() => setCurrentIndex(Math.max(0, safeIdx - 1))}
          className="cursor-pointer flex-1 rounded-2xl surface-elevated py-3 text-xs font-black text-main disabled:opacity-35 hover:brightness-110 transition-all"
        >
          ← Previous
        </button>
        <button
          type="button"
          disabled={safeIdx >= scenarios.length - 1}
          onClick={() => setCurrentIndex(Math.min(scenarios.length - 1, safeIdx + 1))}
          className="cursor-pointer flex-1 rounded-2xl bg-gradient-to-r from-[#FF4757] to-[#8B5CF6] py-3 text-xs font-black text-white disabled:opacity-35 hover:brightness-110 transition-all"
        >
          Next Scenario →
        </button>
      </div>

      {/* Debate Arena */}
      <DebatePanel
        scenarioId={scenario.id}
        onPlayerUpdate={onPlayerUpdate}
      />
    </div>
  );
};
