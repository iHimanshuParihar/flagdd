import {
  ACHIEVEMENTS,
  PROFILE_THEMES,
  formatNumber,
  getXpProgressPercent,
} from '../../shared/gameLogic';
import type { GameScreen, PlayerProfile, ProfileThemeId } from '../../shared/types';
import { FlameIcon, HelpIcon, MoonIcon, ShieldIcon, SunIcon } from '../components/Icons';

type ProfileScreenProps = {
  player: PlayerProfile;
  isModerator: boolean;
  pendingModCount: number;
  uiMode: 'dark' | 'light';
  onToggleUiMode: () => void;
  onSelectTheme: (theme: ProfileThemeId) => void;
  onToggleAnon: () => void;
  onNavigate: (screen: GameScreen) => void;
};

export const ProfileScreen = ({
  player,
  isModerator,
  pendingModCount,
  uiMode,
  onToggleUiMode,
  onSelectTheme,
  onToggleAnon,
  onNavigate,
}: ProfileScreenProps) => {
  const xpPct = getXpProgressPercent(player.xp);
  const decided = player.majorityMatches + player.contrarianCount;
  const accuracy = decided > 0 ? Math.round((player.majorityMatches / decided) * 100) : 0;
  const activeTheme =
    PROFILE_THEMES.find((t) => t.id === player.selectedTheme) ?? PROFILE_THEMES[0]!;
  const unlockedCount = player.unlockedAchievements.length;

  return (
    <div className="space-y-4 anim-fade-up">
      {/* Holographic Membership Pass Hero Card */}
      <section className="gradient-rim">
        <div className="gradient-rim-inner holo-foil p-5 sm:p-6 relative overflow-hidden">
          <div className="relative flex items-center justify-between gap-2 mb-4">
            <span className="text-[10px] font-black uppercase tracking-[0.22em] text-dim">
              Official Judge Pass
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 border border-hairline text-main">
              {activeTheme.name}
            </span>
          </div>

          <div className="relative flex items-center gap-4">
            <div
              className={`w-18 h-18 rounded-2xl flex items-center justify-center text-3xl ring-2 shadow-xl shrink-0 ${activeTheme.ringClass}`}
              style={{ background: activeTheme.swatch }}
            >
              {player.level.level >= 7 ? '👑' : player.level.level >= 4 ? '🔥' : '🎭'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-black uppercase tracking-[0.14em] text-[#b99efc]">
                Level {player.level.level} • {player.level.title}
              </div>
              <h1 className="text-2xl font-black tracking-[-0.025em] text-main truncate">
                {player.preferAnon ? player.anonHandle : player.username}
              </h1>
              <div className="text-[11px] text-dim mt-0.5">
                u/{player.username} • {player.preferAnon ? 'Leaderboard Alias ON' : 'Public Handle'}
              </div>
            </div>
          </div>

          {/* XP progress bar */}
          <div className="relative mt-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-main tabular-nums">{formatNumber(player.xp)} XP</span>
              <span className="text-dim tabular-nums">
                {player.level.maxXp !== null
                  ? `${formatNumber(player.level.maxXp - player.xp)} XP to Lv ${player.level.level + 1}`
                  : 'MAX LEVEL'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF4757] via-[#8B5CF6] to-[#2ED573] transition-all duration-500"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Streak Milestones */}
      <section className="surface-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FlameIcon size={18} className="text-[#fbbf24]" />
            <h2 className="text-sm font-black text-main">Streak Tracker</h2>
          </div>
          <span className="text-xs font-black text-[#fbbf24] tabular-nums">
            {player.currentStreak} day current • {player.longestStreak} best
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[3, 7, 14, 30].map((goal) => {
            const hit = player.longestStreak >= goal;
            return (
              <div
                key={goal}
                className={`rounded-2xl p-2.5 text-center border ${
                  hit
                    ? 'bg-amber-400/14 border-amber-400/45 text-amber-300'
                    : 'surface-soft border-hairline text-dim'
                }`}
              >
                <div className="text-base">{hit ? '🔥' : '🔒'}</div>
                <div className="text-xs font-black tabular-nums">{goal}d</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="surface-elevated rounded-2xl p-3.5 text-center">
          <div className="text-lg font-black text-main tabular-nums">{player.totalVotes}</div>
          <div className="text-[10px] font-bold uppercase text-dim">Total Votes</div>
        </div>
        <div className="surface-elevated rounded-2xl p-3.5 text-center">
          <div className="text-lg font-black text-[#2ED573] tabular-nums">{accuracy}%</div>
          <div className="text-[10px] font-bold uppercase text-dim">Hive Accuracy</div>
        </div>
        <div className="surface-elevated rounded-2xl p-3.5 text-center">
          <div className="text-lg font-black text-[#a78bfa] tabular-nums">{player.commentsPosted}</div>
          <div className="text-[10px] font-bold uppercase text-dim">Debates</div>
        </div>
        <div className="surface-elevated rounded-2xl p-3.5 text-center">
          <div className="text-lg font-black text-[#FF4757] tabular-nums">{player.roomsPlayed}</div>
          <div className="text-[10px] font-bold uppercase text-dim">Battles</div>
        </div>
      </section>

      {/* Cosmetic Frames (Monetization-ready pure cosmetic slots) */}
      <section className="surface-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-main">Profile Frame Style</h2>
          <span className="text-[10px] font-bold uppercase tracking-wider text-dim">
            Cosmetic Only
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PROFILE_THEMES.map((t) => {
            const unlocked = player.level.level >= t.unlockLevel;
            const selected = player.selectedTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectTheme(t.id)}
                className={`cursor-pointer rounded-2xl p-3 border text-left transition-all disabled:opacity-45 ${
                  selected
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/14'
                    : 'border-hairline surface-soft hover:brightness-110'
                }`}
              >
                <div className="w-full h-7 rounded-lg mb-2" style={{ background: t.swatch }} />
                <div className="text-[11px] font-black text-main truncate">{t.name}</div>
                <div className="text-[10px] text-dim">
                  {selected ? 'Active' : unlocked ? 'Tap to equip' : `Unlock ${t.badgeText}`}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Actions & Preferences */}
      <section className="surface-card rounded-3xl divide-y divide-[var(--border-subtle)] overflow-hidden">
        <button
          type="button"
          onClick={() => onNavigate('achievements')}
          className="cursor-pointer w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors text-left"
        >
          <div>
            <div className="text-sm font-black text-main">🏆 Achievements</div>
            <div className="text-[11px] text-dim">
              {unlockedCount}/{ACHIEVEMENTS.length} badges unlocked
            </div>
          </div>
          <span className="text-xs font-black text-[#a78bfa]">View →</span>
        </button>

        <button
          type="button"
          onClick={onToggleAnon}
          className="cursor-pointer w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors text-left"
        >
          <div>
            <div className="text-sm font-black text-main">🎭 Anonymous Leaderboard Alias</div>
            <div className="text-[11px] text-dim">
              {player.preferAnon
                ? `Leaderboard shows ${player.anonHandle} (debate comments & scenario submissions always show u/${player.username})`
                : `Leaderboard shows u/${player.username} (votes always remain private)`}
            </div>
          </div>
          <span
            className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
              player.preferAnon
                ? 'bg-[#2ED573]/18 text-[#5ef09b]'
                : 'surface-soft text-dim'
            }`}
          >
            {player.preferAnon ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleUiMode}
          className="cursor-pointer w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors text-left"
        >
          <div className="flex items-center gap-2.5">
            {uiMode === 'dark' ? <MoonIcon size={17} /> : <SunIcon size={17} />}
            <div>
              <div className="text-sm font-black text-main">Appearance</div>
              <div className="text-[11px] text-dim">
                {uiMode === 'dark' ? 'Obsidian Dark Mode' : 'Clean Light Mode'}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-sub">Switch</span>
        </button>

        {isModerator ? (
          <button
            type="button"
            onClick={() => onNavigate('mod')}
            className="cursor-pointer w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <ShieldIcon size={17} className="text-[#a78bfa]" />
              <div>
                <div className="text-sm font-black text-main">Moderator Queue</div>
                <div className="text-[11px] text-dim">
                  {pendingModCount} pending submissions
                </div>
              </div>
            </div>
            <span className="text-xs font-black text-[#a78bfa]">Open →</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => onNavigate('rules')}
          className="cursor-pointer w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors text-left"
        >
          <div className="flex items-center gap-2.5">
            <HelpIcon size={17} className="text-sub" />
            <div>
              <div className="text-sm font-black text-main">Rules, XP &amp; Safety</div>
              <div className="text-[11px] text-dim">How levels, voting &amp; moderation work</div>
            </div>
          </div>
          <span className="text-xs font-bold text-sub">Read →</span>
        </button>
      </section>
    </div>
  );
};
