import { ACHIEVEMENTS, getAchievementProgressValue } from '../../shared/gameLogic';
import type { PlayerProfile } from '../../shared/types';
import { ArrowLeftIcon } from '../components/Icons';

type AchievementsScreenProps = {
  player: PlayerProfile;
  onBack: () => void;
};

export const AchievementsScreen = ({ player, onBack }: AchievementsScreenProps) => {
  const unlockedSet = new Set(player.unlockedAchievements);

  return (
    <div className="space-y-4 anim-fade-up">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl surface-elevated px-3 py-1.5 text-xs font-bold text-sub hover:text-main"
        >
          <ArrowLeftIcon size={15} />
          Profile
        </button>
        <div className="text-xs font-black uppercase tracking-[0.16em] text-main">
          Achievements
        </div>
        <span className="text-xs font-black text-[#2ED573] tabular-nums">
          {player.unlockedAchievements.length}/{ACHIEVEMENTS.length}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ACHIEVEMENTS.map((def) => {
          const unlocked = unlockedSet.has(def.id);
          const current = getAchievementProgressValue(player, def);
          const pct = Math.min(100, Math.round((current / def.goal) * 100));

          return (
            <div
              key={def.id}
              className={`surface-card rounded-3xl p-4 space-y-2.5 border transition-all ${
                unlocked
                  ? 'border-[#2ED573]/45 bg-[#2ED573]/6'
                  : 'border-hairline opacity-90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${
                      unlocked ? 'bg-[#2ED573]/20' : 'surface-soft grayscale'
                    }`}
                  >
                    {def.emoji}
                  </div>
                  <div>
                    <div className="text-xs font-black text-main leading-tight">
                      {def.name}
                    </div>
                    <div className="text-[11px] text-dim mt-0.5">{def.description}</div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                    unlocked
                      ? 'bg-[#2ED573]/20 text-[#5ef09b]'
                      : 'surface-soft text-dim'
                  }`}
                >
                  +{def.xpReward} XP
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-bold tabular-nums text-dim">
                  <span>{unlocked ? 'Unlocked!' : 'Progress'}</span>
                  <span>
                    {Math.min(current, def.goal)}/{def.goal}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      unlocked
                        ? 'bg-[#2ED573]'
                        : 'bg-gradient-to-r from-[#FF4757] to-[#8B5CF6]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
