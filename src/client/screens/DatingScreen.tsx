import { useCallback, useEffect, useState } from 'react';
import type { DatingProfilesResponse, VoteResponse } from '../../shared/api';
import { formatNumber, getOptionEmoji, getOptionLabel } from '../../shared/gameLogic';
import type {
  AchievementDef,
  DateOption,
  DatingProfile,
  PlayerProfile,
  VoteStats,
} from '../../shared/types';
import { LoadingSkeleton } from '../components/Feedback';
import { ArrowLeftIcon, HeartIcon } from '../components/Icons';
import { apiGet, apiPost, notify } from '../lib/api';

type DatingScreenProps = {
  onBack: () => void;
  onPlayerUpdate: (player: PlayerProfile, xpEarned: number, newAchievements: AchievementDef[]) => void;
};

const TRAIT_STYLE = {
  green: 'bg-[#2ED573]/14 border-[#2ED573]/35 text-[#62eb9b]',
  red: 'bg-[#FF4757]/14 border-[#FF4757]/35 text-[#ff7c87]',
  chaos: 'bg-[#8B5CF6]/16 border-[#8B5CF6]/40 text-[#c4b5fd]',
};

const DATE_OPT_STYLE: Record<DateOption, { bg: string; border: string; text: string; bar: string }> = {
  date: {
    bg: 'bg-[#2ED573]/12',
    border: 'border-[#2ED573]/45',
    text: 'text-[#4ce88e]',
    bar: 'bg-[#2ED573]',
  },
  pass: {
    bg: 'bg-[#FF4757]/12',
    border: 'border-[#FF4757]/45',
    text: 'text-[#ff7682]',
    bar: 'bg-[#FF4757]',
  },
  plot: {
    bg: 'bg-[#8B5CF6]/14',
    border: 'border-[#8B5CF6]/50',
    text: 'text-[#b99efc]',
    bar: 'bg-[#8B5CF6]',
  },
};

export const DatingScreen = ({ onBack, onPlayerUpdate }: DatingScreenProps) => {
  const [profiles, setProfiles] = useState<DatingProfile[]>([]);
  const [votes, setVotes] = useState<Record<string, VoteStats>>({});
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiGet<DatingProfilesResponse>('/api/dating');
    if (res.ok) {
      setProfiles(res.profiles);
      setVotes(res.votes);
    } else {
      notify(res.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const profile = profiles[idx];
  const stats = profile ? (votes[profile.id] ?? null) : null;

  const handleVote = async (option: DateOption) => {
    if (!profile || submitting) return;
    setSubmitting(true);
    const res = await apiPost<VoteResponse>('/api/vote', {
      scenarioId: profile.id,
      option,
      kind: 'dating',
    });
    setSubmitting(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setVotes((prev) => ({ ...prev, [profile.id]: res.stats }));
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
          <HeartIcon size={16} className="text-pink-400" />
          <span className="text-xs font-black uppercase tracking-[0.16em] text-main">
            Would You Date?
          </span>
        </div>
        <span className="text-[11px] font-bold text-dim tabular-nums">
          {profiles.length > 0 ? `${idx + 1}/${profiles.length}` : ''}
        </span>
      </div>

      {loading ? (
        <LoadingSkeleton rows={1} />
      ) : !profile ? (
        <div className="surface-card rounded-3xl p-8 text-center text-sm text-sub">
          No profiles loaded.
        </div>
      ) : (
        <>
      {/* Stacked Card-Deck Dating Card */}
          <div className="relative pt-1">
            <div className="pointer-events-none absolute inset-x-4 top-0 bottom-4 rounded-[30px] surface-elevated -rotate-2 opacity-60" />
            <div className="pointer-events-none absolute inset-x-3 top-0.5 bottom-2 rounded-[30px] surface-elevated rotate-1.5 opacity-75" />
            <div className="relative gradient-rim anim-pop">
              <div className="gradient-rim-inner overflow-hidden">
                <div
                  className="relative p-6 pb-5 flex items-center gap-4 overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at 18% 40%, ${profile.accentColor}45, transparent 62%), linear-gradient(135deg, ${profile.accentColor}20, transparent 70%)`,
                  }}
                >
                  <div
                    className="w-22 h-22 rounded-[26px] flex items-center justify-center text-5xl shadow-2xl border-2 border-white/20 shrink-0 anim-float"
                    style={{ backgroundColor: `${profile.accentColor}30` }}
                  >
                    {profile.avatarEmoji}
                  </div>
                  <div className="min-w-0">
                    <span
                      className="inline-block text-[10px] font-black uppercase tracking-[0.16em] px-2.5 py-0.5 rounded-full mb-1.5 border border-white/15 bg-black/25 text-white/90"
                    >
                      {profile.archetype}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-main leading-tight">
                      {profile.name}, <span className="text-sub font-bold">{profile.age}</span>
                    </h2>
                    <p className="text-xs font-bold text-sub mt-0.5">{profile.occupation}</p>
                  </div>
                </div>

                <div className="p-5 sm:p-6 pt-3 space-y-4">
                  <div className="rounded-2xl surface-soft border border-hairline px-4 py-3">
                    <p className="text-sm sm:text-base text-main leading-relaxed italic font-medium">
                      &ldquo;{profile.bio}&rdquo;
                    </p>
                  </div>

                  {/* Trait Chips */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-black uppercase tracking-[0.18em] text-dim">
                      Quick Vibe Check
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {profile.traits.map((t, i) => (
                        <span
                          key={i}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${TRAIT_STYLE[t.kind]}`}
                        >
                          <span>{t.kind === 'green' ? '💚' : t.kind === 'red' ? '🚩' : '💀'}</span>
                          {t.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* 3D Voting / Results */}
                  {!stats?.userVote ? (
                    <div className="grid grid-cols-3 gap-2.5 pt-2">
                      {(['date', 'pass', 'plot'] as const).map((opt) => {
                        const st = DATE_OPT_STYLE[opt];
                        const lip =
                          opt === 'date'
                            ? 'border-b-[4px] border-b-[#199e51]'
                            : opt === 'pass'
                              ? 'border-b-[4px] border-b-[#cc2938]'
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
                            <div className={`text-[11px] font-black tracking-wide ${st.text}`}>
                              {getOptionLabel(opt)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2.5 pt-2 anim-pop">
                      <div className="text-[11px] font-bold text-dim">
                        {formatNumber(stats.total)} votes cast
                      </div>
                      <div className="h-3 w-full rounded-full overflow-hidden flex gap-0.5 bg-white/5 p-0.5">
                        {(['date', 'pass', 'plot'] as const).map((opt) => {
                          const pct = stats.percentages[opt] ?? 0;
                          if (pct <= 0) return null;
                          return (
                            <div
                              key={opt}
                              className={`h-full first:rounded-l-full last:rounded-r-full ${DATE_OPT_STYLE[opt].bar}`}
                              style={{ width: `${pct}%` }}
                            />
                          );
                        })}
                      </div>
                      {(['date', 'pass', 'plot'] as const).map((opt) => {
                        const st = DATE_OPT_STYLE[opt];
                        const pct = stats.percentages[opt] ?? 0;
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
                              style={{ width: `${Math.max(pct, 4)}%` }}
                            />
                            <div className="relative flex items-center justify-between">
                              <span className="text-xs font-black text-main">
                                {getOptionEmoji(opt)} {getOptionLabel(opt)}{' '}
                                {isMine ? '• You' : ''}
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
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              className="cursor-pointer flex-1 rounded-2xl surface-elevated py-3 text-xs font-black text-main disabled:opacity-35"
            >
              ← Prev Profile
            </button>
            <button
              type="button"
              onClick={() => setIdx((i) => (i + 1) % profiles.length)}
              className="cursor-pointer flex-1 rounded-2xl bg-gradient-to-r from-pink-500 to-[#8B5CF6] py-3 text-xs font-black text-white"
            >
              Next Match →
            </button>
          </div>
        </>
      )}
    </div>
  );
};
