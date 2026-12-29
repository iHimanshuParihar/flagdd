import { navigateTo } from '@devvit/web/client';
import { formatNumber, getOptionEmoji, getOptionLabel } from '../../shared/gameLogic';
import type { Scenario, VoteOption, VoteStats } from '../../shared/types';
import { MeterDots } from './Feedback';
import { ShareIcon } from './Icons';
import { CategoryEmoji, VerdictEmblem } from './VerdictEmblems';

const OPTION_STYLES: Record<
  VoteOption,
  {
    tile: string;
    bar: string;
    barSolid: string;
    text: string;
    border: string;
    bg: string;
    sub: string;
    glow: string;
  }
> = {
  red: {
    tile: 'bg-gradient-to-b from-[#FF4757]/24 to-[#FF4757]/10 border-[#FF4757]/50 border-b-[4px] border-b-[#cc2938] hover:from-[#FF4757]/32 hover:shadow-[0_12px_28px_-10px_rgba(255,71,87,0.55)]',
    bar: 'bg-gradient-to-r from-[#FF4757] to-[#ff7682]',
    barSolid: 'bg-[#FF4757]',
    text: 'text-[#ff7582]',
    border: 'border-[#FF4757]/50',
    bg: 'bg-[#FF4757]/12',
    sub: 'Seriously wrong',
    glow: 'shadow-[0_0_24px_-8px_rgba(255,71,87,0.55)]',
  },
  green: {
    tile: 'bg-gradient-to-b from-[#2ED573]/24 to-[#2ED573]/10 border-[#2ED573]/50 border-b-[4px] border-b-[#199e51] hover:from-[#2ED573]/32 hover:shadow-[0_12px_28px_-10px_rgba(46,213,115,0.55)]',
    bar: 'bg-gradient-to-r from-[#2ED573] to-[#6ef2a4]',
    barSolid: 'bg-[#2ED573]',
    text: 'text-[#4ee88f]',
    border: 'border-[#2ED573]/50',
    bg: 'bg-[#2ED573]/12',
    sub: 'Actually healthy',
    glow: 'shadow-[0_0_24px_-8px_rgba(46,213,115,0.55)]',
  },
  disaster: {
    tile: 'bg-gradient-to-b from-[#8B5CF6]/28 to-[#6d28d9]/12 border-[#a78bfa]/55 border-b-[4px] border-b-[#5b21b6] hover:from-[#8B5CF6]/38 hover:shadow-[0_12px_28px_-10px_rgba(139,92,246,0.6)]',
    bar: 'bg-gradient-to-r from-[#8B5CF6] to-[#e879f9]',
    barSolid: 'bg-[#8B5CF6]',
    text: 'text-[#c4b0ff]',
    border: 'border-[#8B5CF6]/55',
    bg: 'bg-[#8B5CF6]/14',
    sub: 'Beyond saving',
    glow: 'shadow-[0_0_24px_-8px_rgba(139,92,246,0.6)]',
  },
};

const TONE_BADGE: Record<string, string> = {
  Funny: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  Relatable: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  Awkward: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  Unhinged: 'bg-fuchsia-500/16 text-fuchsia-300 border-fuchsia-500/40',
  Serious: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  Wholesome: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  Controversial: 'bg-violet-500/18 text-violet-300 border-violet-500/40',
};

type ScenarioCardProps = {
  scenario: Scenario;
  stats: VoteStats | null;
  submitting: boolean;
  onVote: (option: VoteOption) => void;
  onShare?: () => void;
  indexLabel?: string;
  compact?: boolean;
};

export const ScenarioCard = ({
  scenario,
  stats,
  submitting,
  onVote,
  onShare,
  indexLabel,
  compact = false,
}: ScenarioCardProps) => {
  const hasVoted = stats?.userVote !== null && stats?.userVote !== undefined;
  const userVote = stats?.userVote ?? null;
  const toneClass = TONE_BADGE[scenario.tone] ?? TONE_BADGE['Funny']!;
  const majority =
    stats?.majorityOption &&
    (stats.majorityOption === 'red' ||
      stats.majorityOption === 'green' ||
      stats.majorityOption === 'disaster')
      ? stats.majorityOption
      : null;

  return (
    <div className="gradient-rim anim-fade-up">
      <div className="gradient-rim-inner relative overflow-hidden">
        {/* Watermark category icon */}
        <div className="pointer-events-none select-none absolute -top-5 -right-3 text-[96px] opacity-[0.055] rotate-12 leading-none">
          <CategoryEmoji category={scenario.category} />
        </div>

        <div className={compact ? 'relative p-4 sm:p-5' : 'relative p-5 sm:p-7'}>
          {/* Meta row */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {indexLabel ? (
                <span className="text-[10px] font-black uppercase tracking-[0.16em] px-2.5 py-1 rounded-full bg-white/10 text-main border border-hairline">
                  {indexLabel}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full surface-soft text-sub">
                <CategoryEmoji category={scenario.category} />
                {scenario.category}
              </span>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${toneClass}`}>
                {scenario.tone}
              </span>
              {scenario.isCommunity ? (
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/35">
                  Community
                </span>
              ) : null}
            </div>
            <MeterDots label="Spice" value={scenario.controversy} color="#8B5CF6" />
          </div>

          {scenario.contentWarning ? (
            <div className="mb-3.5 rounded-2xl bg-amber-500/12 border border-amber-500/35 px-3.5 py-2 text-xs font-semibold text-amber-300">
              ⚠️ Heads up: {scenario.contentWarning}
            </div>
          ) : null}

          {/* Editorial Title & Quote Box */}
          <h2 className="text-2xl sm:text-[30px] font-black tracking-[-0.03em] text-main leading-[1.12]">
            {scenario.title}
          </h2>
          <div className="mt-3.5 rounded-2xl surface-soft border border-hairline px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-[15px] sm:text-[17px] leading-relaxed text-main/90 font-medium">
              {scenario.description}
            </p>
            {scenario.context ? (
              <p className="mt-2 text-xs italic text-dim">
                Extra context: {scenario.context}
              </p>
            ) : null}
          </div>
          {scenario.author ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-dim">
              <span>
                Submitted by{' '}
                {scenario.authorUsername ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(`https://www.reddit.com/user/${scenario.authorUsername}`)
                    }
                    className="cursor-pointer text-sub font-bold hover:text-[#b99efc] hover:underline"
                  >
                    u/{scenario.authorUsername}
                  </button>
                ) : (
                  <span className="text-sub font-bold">{scenario.author}</span>
                )}
              </span>
              {scenario.redditCommentUrl ? (
                <button
                  type="button"
                  onClick={() => navigateTo(scenario.redditCommentUrl!)}
                  className="cursor-pointer text-[10px] font-semibold text-[#a78bfa] hover:text-[#FF4757]"
                >
                  • Report on Reddit
                </button>
              ) : scenario.authorUsername ? (
                <button
                  type="button"
                  onClick={() =>
                    navigateTo(
                      `https://www.reddit.com/user/${scenario.authorUsername}`
                    )
                  }
                  className="cursor-pointer text-[10px] font-semibold text-dim hover:text-[#FF4757]"
                >
                  • Report author on Reddit
                </button>
              ) : null}
            </div>
          ) : null}

          {/* 3D Voting Tiles OR Revealed Broadcast Graphic */}
          {!hasVoted ? (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-dim">
                  Call the verdict
                </span>
                <span className="text-[11px] font-semibold text-dim">
                  Anonymous • Locked after vote
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['red', 'green', 'disaster'] as const).map((opt) => {
                  const st = OPTION_STYLES[opt];
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitting}
                      onClick={() => onVote(opt)}
                      className={`btn-3d group cursor-pointer relative flex sm:flex-col items-center sm:justify-center gap-3.5 sm:gap-2 rounded-2xl border px-4 py-4 sm:py-6 disabled:opacity-55 ${st.tile}`}
                    >
                      <VerdictEmblem
                        option={opt}
                        size={34}
                        className="transition-transform duration-200 group-hover:scale-115 group-hover:-rotate-6 drop-shadow-lg"
                      />
                      <div className="text-left sm:text-center">
                        <div className={`text-sm font-black tracking-wide ${st.text}`}>
                          {getOptionLabel(opt)}
                        </div>
                        <div className="text-[11px] text-sub/80 font-medium mt-0.5">
                          {st.sub}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-4 anim-pop">
              {/* Stamp Verdict Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl surface-soft border border-hairline px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/8 flex items-center justify-center text-xl">
                    {stats.total <= 1 ? '🔥' : stats.matchedMajority ? '🧠' : '🤡'}
                  </div>
                  <div>
                    <div className="text-xs font-black uppercase tracking-[0.12em] text-main">
                      {stats.total <= 1
                        ? 'First Judge on Scene!'
                        : stats.matchedMajority
                          ? 'Hive Mind Match'
                          : 'Certified Contrarian'}
                    </div>
                    <div className="text-[11px] text-dim tabular-nums">
                      {formatNumber(stats.total)} {stats.total === 1 ? 'vote' : 'votes'} cast
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {majority ? (
                    <span
                      className={`anim-stamp inline-flex items-center gap-1 rounded-lg border-2 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${OPTION_STYLES[majority].border} ${OPTION_STYLES[majority].text} bg-black/25`}
                    >
                      {getOptionEmoji(majority)} {getOptionLabel(majority).split(' ')[0]}
                    </span>
                  ) : null}
                  {onShare ? (
                    <button
                      type="button"
                      onClick={onShare}
                      className="btn-3d cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-hairline px-3 py-1.5 text-xs font-bold text-main"
                    >
                      <ShareIcon size={14} />
                      Share
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Stacked Tug-of-War Bar */}
              {stats.total > 0 ? (
                <div className="h-3.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-white/5 p-0.5">
                  {(['red', 'green', 'disaster'] as const).map((opt) => {
                    const pct = stats.percentages[opt] ?? 0;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={opt}
                        className={`h-full first:rounded-l-full last:rounded-r-full transition-all duration-700 ease-out ${OPTION_STYLES[opt].barSolid}`}
                        style={{ width: `${pct}%` }}
                        title={`${getOptionLabel(opt)}: ${pct}%`}
                      />
                    );
                  })}
                </div>
              ) : null}

              {/* Detailed Breakdown Rows */}
              <div className="space-y-2.5">
                {(['red', 'green', 'disaster'] as const).map((opt) => {
                  const st = OPTION_STYLES[opt];
                  const pct = stats.percentages[opt] ?? 0;
                  const count = stats.counts[opt] ?? 0;
                  const isMine = userVote === opt;
                  const isWinner = stats.majorityOption === opt && stats.total > 0;

                  return (
                    <div
                      key={opt}
                      className={`relative overflow-hidden rounded-2xl border p-3.5 transition-all ${
                        isMine
                          ? `${st.border} ${st.bg} ${st.glow}`
                          : 'border-hairline surface-elevated'
                      }`}
                    >
                      <div
                        className={`absolute inset-y-0 left-0 opacity-24 transition-all duration-700 ease-out ${st.bar}`}
                        style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <VerdictEmblem option={opt} size={24} />
                          <span
                            className={`text-xs sm:text-sm font-black tracking-wide truncate ${
                              isMine ? st.text : 'text-main'
                            }`}
                          >
                            {getOptionLabel(opt)}
                          </span>
                          {isMine ? (
                            <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-white/18 text-main">
                              You
                            </span>
                          ) : null}
                          {isWinner ? (
                            <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/35">
                              Winner
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-baseline gap-2 tabular-nums shrink-0">
                          <span className="text-xs font-semibold text-dim">
                            {formatNumber(count)}
                          </span>
                          <span className="text-base font-black text-main w-11 text-right">
                            {pct}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {scenario.verdictQuips &&
              userVote &&
              (userVote === 'red' || userVote === 'green' || userVote === 'disaster') ? (
                <div className="text-xs font-semibold text-sub italic text-center pt-0.5">
                  &ldquo;{scenario.verdictQuips[userVote]}&rdquo;
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
