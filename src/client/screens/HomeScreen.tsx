import {
  formatNumber,
  getOptionEmoji,
  getOptionLabel,
  getXpProgressPercent,
} from '../../shared/gameLogic';
import type {
  AnalyticsSnapshot,
  GameScreen,
  HotTake,
  PlayerProfile,
  Scenario,
  VoteStats,
} from '../../shared/types';
import { BoltIcon, FlameIcon, HeartIcon, HelpIcon, UsersIcon } from '../components/Icons';
import { CategoryEmoji, ProgressRing } from '../components/VerdictEmblems';

type HomeScreenProps = {
  player: PlayerProfile;
  subredditName: string;
  dailyScenarios: Scenario[];
  dailyVotes: Record<string, VoteStats>;
  dailyCompletedCount: number;
  hotTakeOfDay: HotTake;
  hotTakeVote: VoteStats;
  communityCount: number;
  analytics: AnalyticsSnapshot;
  onNavigate: (screen: GameScreen) => void;
  onOpenDailyIndex: (index: number) => void;
};

export const HomeScreen = ({
  player,
  subredditName,
  dailyScenarios,
  dailyVotes,
  dailyCompletedCount,
  hotTakeOfDay,
  hotTakeVote,
  communityCount,
  analytics,
  onNavigate,
  onOpenDailyIndex,
}: HomeScreenProps) => {
  const featured = dailyScenarios[0];
  const featuredVote = featured ? dailyVotes[featured.id] : undefined;
  const totalDaily = dailyScenarios.length || 5;
  const xpPct = getXpProgressPercent(player.xp);
  const nextUnvotedIdx = dailyScenarios.findIndex(
    (s) => !dailyVotes[s.id]?.userVote
  );

  return (
    <div className="space-y-5 anim-fade-up">
      {/* Iridescent Hero Dashboard Card */}
      <section className="gradient-rim">
        <div className="gradient-rim-inner relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -top-20 -right-12 w-56 h-56 rounded-full bg-[#FF4757]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-12 w-56 h-56 rounded-full bg-[#8B5CF6]/24 blur-3xl" />

          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FF4757]/15 border border-[#FF4757]/35 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#ff7c88]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF4757] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF4757]" />
                </span>
                r/{subredditName} • Live Court
              </div>
              <h1 className="text-3xl sm:text-[38px] font-black tracking-[-0.035em] text-main leading-[1.06]">
                Who&apos;s{' '}
                <span className="bg-gradient-to-r from-[#FF4757] via-[#e879f9] to-[#8B5CF6] bg-clip-text text-transparent">
                  cooked
                </span>{' '}
                today?
              </h1>
              <p className="text-sm text-sub max-w-md leading-relaxed">
                Judge 5 fresh dating disasters, spark wild debates, and battle your group chat anonymously.
              </p>
            </div>

            {/* Ring + Streak + Level Cluster */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex flex-col items-center rounded-2xl surface-soft border border-hairline px-3 py-2.5">
                <ProgressRing value={dailyCompletedCount} max={totalDaily} size={54} strokeWidth={5} />
                <span className="text-[9px] font-black uppercase tracking-[0.16em] text-dim mt-1">
                  Daily
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 rounded-2xl bg-amber-400/12 border border-amber-400/30 px-3.5 py-2">
                  <FlameIcon size={16} className="text-[#fbbf24]" />
                  <div className="leading-none">
                    <div className="text-sm font-black text-main tabular-nums">
                      {player.currentStreak}d
                    </div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300/90">
                      Streak
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="cursor-pointer rounded-2xl surface-soft border border-hairline px-3.5 py-2 text-left hover:brightness-110 transition-all"
                >
                  <div className="flex items-baseline justify-between gap-3 leading-none">
                    <span className="text-[11px] font-black text-main">Lv {player.level.level}</span>
                    <span className="text-[10px] font-extrabold text-[#b99efc] tabular-nums">
                      {formatNumber(player.xp)} XP
                    </span>
                  </div>
                  <div className="h-1.5 w-24 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF4757] via-[#8B5CF6] to-[#2ED573] transition-all duration-500"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Daily Step Strip + Glossy CTA */}
          <div className="relative mt-5 pt-4 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-2">
              {dailyScenarios.map((s, idx) => {
                const vote = dailyVotes[s.id]?.userVote;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onOpenDailyIndex(idx)}
                    title={s.title}
                    className={`btn-3d cursor-pointer w-9 h-9 rounded-xl text-xs font-black border flex items-center justify-center ${
                      vote
                        ? 'bg-[#2ED573]/18 border-[#2ED573]/50 border-b-[3px] border-b-[#199e51] text-[#5ef09b]'
                        : 'surface-soft border-hairline border-b-[3px] border-b-black/30 text-dim hover:text-main'
                    }`}
                  >
                    {vote ? getOptionEmoji(vote) : idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onOpenDailyIndex(nextUnvotedIdx >= 0 ? nextUnvotedIdx : 0)}
              className="btn-3d btn-shine cursor-pointer rounded-2xl bg-gradient-to-r from-[#FF4757] via-[#9c4df4] to-[#7c3aed] border-b-[4px] border-b-[#4c1d95] px-6 py-3 text-xs sm:text-sm font-black uppercase tracking-[0.08em] text-white shadow-lg shadow-[#8B5CF6]/30 hover:brightness-110"
            >
              {dailyCompletedCount >= totalDaily
                ? 'Review Daily Results →'
                : 'Play Daily Drama →'}
            </button>
          </div>
        </div>
      </section>

      {/* Editorial Featured Case File */}
      {featured ? (
        <section
          onClick={() => onOpenDailyIndex(0)}
          className="cursor-pointer group surface-card relative overflow-hidden rounded-3xl p-5 sm:p-6 hover:border-[#FF4757]/55 transition-all"
        >
          <div className="pointer-events-none select-none absolute -bottom-6 -right-4 text-[90px] opacity-[0.05] -rotate-12 leading-none">
            <CategoryEmoji category={featured.category} />
          </div>
          <div className="relative">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-[#ff7582]">
                <CategoryEmoji category={featured.category} />
                Featured Case File #01
              </span>
              <span className="text-[11px] font-bold text-dim surface-soft px-2.5 py-0.5 rounded-full tabular-nums">
                {featuredVote?.total
                  ? `${formatNumber(featuredVote.total)} votes`
                  : 'Be first to judge'}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-[-0.025em] text-main group-hover:text-[#ff7582] transition-colors">
              {featured.title}
            </h2>
            <p className="mt-1.5 text-sm text-sub line-clamp-2 max-w-2xl leading-relaxed">
              {featured.description}
            </p>

            {/* Preview Split Bar */}
            {featuredVote?.userVote && featuredVote.total > 0 ? (
              <div className="mt-3.5 h-2 w-full rounded-full overflow-hidden flex gap-0.5 bg-white/5">
                {(['red', 'green', 'disaster'] as const).map((opt) => {
                  const pct = featuredVote.percentages[opt] ?? 0;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={opt}
                      className={`h-full ${
                        opt === 'red'
                          ? 'bg-[#FF4757]'
                          : opt === 'green'
                            ? 'bg-[#2ED573]'
                            : 'bg-[#8B5CF6]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  );
                })}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['red', 'green', 'disaster'] as const).map((opt) => (
                  <span
                    key={opt}
                    className="inline-flex items-center gap-1 rounded-full surface-soft border border-hairline px-2.5 py-1 text-[11px] font-bold text-sub"
                  >
                    {getOptionEmoji(opt)}{' '}
                    {featuredVote?.userVote
                      ? `${featuredVote.percentages[opt] ?? 0}%`
                      : getOptionLabel(opt).split(' ')[0]}
                  </span>
                ))}
              </div>
              <span className="text-xs font-black text-[#b99efc] group-hover:translate-x-1 transition-transform">
                {featuredVote?.userVote ? 'Open Debate →' : 'Judge Now →'}
              </span>
            </div>
          </div>
        </section>
      ) : null}

      {/* Collectible Game Mode Cartridges */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-dim">
            Choose Your Chaos
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('rules')}
            className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-bold text-dim hover:text-main transition-colors"
          >
            <HelpIcon size={14} />
            Rules &amp; XP
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Unhinged Mode */}
          <button
            type="button"
            onClick={() => onNavigate('unhinged')}
            className="btn-3d cursor-pointer group relative overflow-hidden text-left rounded-3xl p-5 border border-[#8B5CF6]/40 border-b-[4px] border-b-[#5b21b6] bg-gradient-to-br from-[#8B5CF6]/22 via-[#191628] to-[#14141d] hover:border-[#a78bfa]"
          >
            <div className="pointer-events-none select-none absolute -bottom-4 -right-2 text-7xl opacity-[0.12] rotate-12 group-hover:rotate-6 group-hover:scale-110 transition-transform">
              🌪️
            </div>
            <div className="relative flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-[#7c3aed] text-white flex items-center justify-center shadow-lg shadow-[#8B5CF6]/35">
                <BoltIcon size={23} />
              </div>
              <span className="text-[9px] font-black uppercase tracking-[0.16em] px-2.5 py-1 rounded-full bg-fuchsia-400/18 text-fuchsia-200 border border-fuchsia-400/35">
                Rapid Fire
              </span>
            </div>
            <h4 className="relative mt-4 text-lg font-black tracking-tight text-white">
              Unhinged Mode
            </h4>
            <p className="relative mt-1 text-xs text-[#cbc6df] max-w-[85%] leading-relaxed">
              Chaotic 20-second blitz scenarios straight from the unhinged vault.
            </p>
          </button>

          {/* Friend Group Battle */}
          <button
            type="button"
            onClick={() => onNavigate('battle')}
            className="btn-3d cursor-pointer group relative overflow-hidden text-left rounded-3xl p-5 border border-[#2ED573]/40 border-b-[4px] border-b-[#15803d] bg-gradient-to-br from-[#2ED573]/20 via-[#12201b] to-[#14141d] hover:border-[#5ef09b]"
          >
            <div className="pointer-events-none select-none absolute -bottom-4 -right-2 text-7xl opacity-[0.12] -rotate-12 group-hover:-rotate-6 group-hover:scale-110 transition-transform">
              🎉
            </div>
            <div className="relative flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2ED573] to-emerald-600 text-[#052312] flex items-center justify-center shadow-lg shadow-[#2ED573]/30">
                <UsersIcon size={23} />
              </div>
              <span className="text-[9px] font-black uppercase tracking-[0.16em] px-2.5 py-1 rounded-full bg-[#2ED573]/18 text-[#78f5ac] border border-[#2ED573]/35">
                Multiplayer
              </span>
            </div>
            <h4 className="relative mt-4 text-lg font-black tracking-tight text-white">
              Friend Battle
            </h4>
            <p className="relative mt-1 text-xs text-[#c2dbd0] max-w-[85%] leading-relaxed">
              Host a 6-letter room, vote blind, and reveal every take at once.
            </p>
          </button>

          {/* Hot Take Battle */}
          <button
            type="button"
            onClick={() => onNavigate('hottake')}
            className="btn-3d cursor-pointer group relative overflow-hidden text-left rounded-3xl p-5 border border-[#FF4757]/40 border-b-[4px] border-b-[#b91c1c] bg-gradient-to-br from-[#FF4757]/22 via-[#23141a] to-[#14141d] hover:border-[#ff7682]"
          >
            <div className="pointer-events-none select-none absolute -bottom-4 -right-2 text-7xl opacity-[0.12] rotate-6 group-hover:scale-110 transition-transform">
              🔥
            </div>
            <div className="relative flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF4757] to-orange-500 text-white flex items-center justify-center shadow-lg shadow-[#FF4757]/35">
                <FlameIcon size={23} />
              </div>
              <span className="text-[9px] font-black uppercase tracking-[0.16em] px-2.5 py-1 rounded-full bg-[#FF4757]/18 text-[#ff96a0] border border-[#FF4757]/35">
                Debate
              </span>
            </div>
            <h4 className="relative mt-4 text-lg font-black tracking-tight text-white">
              Hot Take Battle
            </h4>
            <p className="relative mt-1 text-xs text-[#e0c8cc] line-clamp-2 max-w-[88%] leading-relaxed">
              &ldquo;{hotTakeOfDay.statement}&rdquo;
              {hotTakeVote.total > 0 ? ` (${hotTakeVote.total})` : ''}
            </p>
          </button>

          {/* Would You Date Them? */}
          <button
            type="button"
            onClick={() => onNavigate('dating')}
            className="btn-3d cursor-pointer group relative overflow-hidden text-left rounded-3xl p-5 border border-pink-500/40 border-b-[4px] border-b-[#be185d] bg-gradient-to-br from-pink-500/22 via-[#231523] to-[#14141d] hover:border-pink-400"
          >
            <div className="pointer-events-none select-none absolute -bottom-4 -right-2 text-7xl opacity-[0.12] -rotate-6 group-hover:scale-110 transition-transform">
              💘
            </div>
            <div className="relative flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center shadow-lg shadow-pink-500/35">
                <HeartIcon size={23} />
              </div>
              <span className="text-[9px] font-black uppercase tracking-[0.16em] px-2.5 py-1 rounded-full bg-pink-400/18 text-pink-200 border border-pink-400/35">
                Profiles
              </span>
            </div>
            <h4 className="relative mt-4 text-lg font-black tracking-tight text-white">
              Would You Date?
            </h4>
            <p className="relative mt-1 text-xs text-[#e2c9db] max-w-[85%] leading-relaxed">
              Swipe-worthy fictional matches stuffed with green, red &amp; chaos traits.
            </p>
          </button>
        </div>
      </section>

      {/* Community Pulse Glass Strip */}
      <section className="grid grid-cols-3 gap-3">
        {[
          { label: 'Votes Cast', value: analytics.totalVotes, accent: 'text-[#ff7582]' },
          { label: 'Debate Takes', value: analytics.totalComments, accent: 'text-[#c4b0ff]' },
          { label: 'Scenarios', value: 106 + communityCount, accent: 'text-[#4ee88f]' },
        ].map((stat) => (
          <div key={stat.label} className="surface-card rounded-2xl p-3.5 text-center">
            <div className={`text-lg sm:text-xl font-black tabular-nums ${stat.accent}`}>
              {formatNumber(stat.value)}
            </div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-dim mt-0.5">
              {stat.label}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
