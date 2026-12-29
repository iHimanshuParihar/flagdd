import { context, navigateTo } from '@devvit/web/client';
import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import type { SubmissionsResponse, SubmitScenarioResponse } from '../../shared/api';
import { SCENARIO_CATEGORIES, SCENARIO_TONES } from '../../shared/gameLogic';
import type {
  CommunitySubmission,
  ScenarioCategory,
  ScenarioTone,
} from '../../shared/types';
import { PlusCircleIcon, ShieldIcon } from '../components/Icons';
import { apiGet, apiPost, notify } from '../lib/api';

type SubmitScenarioScreenProps = {
  isModerator: boolean;
  pendingModCount: number;
  onOpenModQueue: () => void;
};

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  approved: 'bg-[#2ED573]/15 text-[#5ef09b] border-[#2ED573]/35',
  featured: 'bg-[#8B5CF6]/20 text-[#c4b5fd] border-[#8B5CF6]/45',
  rejected: 'bg-[#FF4757]/15 text-[#ff7c87] border-[#FF4757]/35',
  archived: 'surface-soft text-dim border-hairline',
};

export const SubmitScenarioScreen = ({
  isModerator,
  pendingModCount,
  onOpenModQueue,
}: SubmitScenarioScreenProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contextText, setContextText] = useState('');
  const [contentWarning, setContentWarning] = useState('');
  const [category, setCategory] = useState<ScenarioCategory>('Dating');
  const [tone, setTone] = useState<ScenarioTone>('Funny');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<CommunitySubmission[]>([]);
  const currentUsername =
    context.username && context.username.trim().length > 0 && context.username !== 'anonymous'
      ? context.username.trim().replace(/^u\//i, '')
      : null;

  const loadMine = useCallback(async () => {
    const res = await apiGet<SubmissionsResponse>('/api/submissions/mine');
    if (res.ok) setMine(res.submissions);
  }, []);

  useEffect(() => {
    void loadMine();
  }, [loadMine]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await apiPost<SubmitScenarioResponse>('/api/submissions', {
      title,
      description,
      context: contextText.trim() || undefined,
      contentWarning: contentWarning.trim() || undefined,
      category,
      tone,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setTitle('');
    setDescription('');
    setContextText('');
    setContentWarning('');
    setMine((prev) => [res.submission, ...prev]);
    notify('Submitted to the mod queue! +100 XP if approved 🎉', 'success');
  };

  return (
    <div className="space-y-5 anim-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#2ED573]/18 text-[#5ef09b] flex items-center justify-center">
            <PlusCircleIcon size={18} />
          </div>
          <div>
            <h1 className="text-lg font-black text-main leading-tight">Submit Drama</h1>
            <p className="text-[11px] text-dim">
              Approved scenarios earn +100 XP &amp; enter rotation
            </p>
          </div>
        </div>
        {isModerator ? (
          <button
            type="button"
            onClick={onOpenModQueue}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/45 px-3 py-1.5 text-xs font-black text-[#c4b5fd]"
          >
            <ShieldIcon size={14} />
            Mod Queue {pendingModCount > 0 ? `(${pendingModCount})` : ''}
          </button>
        ) : null}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="surface-card rounded-3xl p-5 space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-sub">Catchy Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value.slice(0, 70))}
            placeholder='e.g. "The Venmo Note Investigator"'
            className="surface-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-semibold"
          />
          <div className="text-right text-[10px] text-dim tabular-nums">{title.length}/70</div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-sub">Scenario Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, 320))}
            rows={4}
            placeholder="Write a fictional, funny, relatable or unhinged dating situation..."
            className="surface-input w-full rounded-2xl px-3.5 py-2.5 text-sm resize-none"
          />
          <div className="text-right text-[10px] text-dim tabular-nums">{description.length}/320</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-sub">Category</label>
            <select
              value={category}
              onChange={(e) => {
                const val = SCENARIO_CATEGORIES.find((c) => c === e.target.value);
                if (val) setCategory(val);
              }}
              className="surface-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-semibold"
            >
              {SCENARIO_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-sub">Vibe / Tone</label>
            <select
              value={tone}
              onChange={(e) => {
                const val = SCENARIO_TONES.find((t) => t === e.target.value);
                if (val) setTone(val);
              }}
              className="surface-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-semibold"
            >
              {SCENARIO_TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-sub">Optional Context</label>
          <input
            value={contextText}
            onChange={(e) => setContextText(e.target.value.slice(0, 180))}
            placeholder="Extra plot twist or timing detail (optional)"
            className="surface-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-sub">Content Warning (optional)</label>
          <input
            value={contentWarning}
            onChange={(e) => setContentWarning(e.target.value.slice(0, 80))}
            placeholder="Leave blank if wholesome or lighthearted"
            className="surface-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
          />
        </div>

        {error ? (
          <div className="rounded-xl bg-[#FF4757]/12 border border-[#FF4757]/35 px-3 py-2 text-xs font-semibold text-[#ff7682]">
            {error}
          </div>
        ) : null}

        <div className="rounded-xl surface-soft px-3.5 py-2.5 text-[11px] text-dim">
          Attribution &amp; Safety: Approved scenarios are attributed to your Reddit account{' '}
          <span className="font-bold text-sub">
            {currentUsername ? `u/${currentUsername}` : '(sign in required)'}
          </span>{' '}
          so community content can be reviewed and reported on Reddit. All submissions enter the moderator queue before publishing. Keep it fictional — no real names, handles, or harassment.
        </div>

        <button
          type="submit"
          disabled={
            submitting ||
            !currentUsername ||
            title.trim().length < 4 ||
            description.trim().length < 20
          }
          className="btn-3d cursor-pointer w-full rounded-2xl bg-gradient-to-r from-[#2ED573] via-emerald-500 to-[#8B5CF6] py-3.5 text-sm font-black uppercase tracking-wider text-white hover:brightness-110 disabled:opacity-45"
        >
          {!currentUsername
            ? 'Sign In With Reddit to Submit'
            : submitting
              ? 'Sending to Mod Queue...'
              : `Submit as u/${currentUsername}`}
        </button>
      </form>

      {/* My Submissions */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-black uppercase tracking-[0.18em] text-dim px-1">
          Your Submissions ({mine.length})
        </h2>
        {mine.length === 0 ? (
          <div className="surface-elevated rounded-2xl p-5 text-center text-xs text-dim">
            No submissions yet. Drop your best fictional relationship plot twist above!
          </div>
        ) : (
          <div className="space-y-2.5">
            {mine.map((sub) => (
              <div key={sub.id} className="surface-card rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-main">{sub.title}</span>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      STATUS_BADGE[sub.status] ?? STATUS_BADGE['pending']!
                    }`}
                  >
                    {sub.status}
                  </span>
                </div>
                <p className="text-xs text-sub line-clamp-2">{sub.description}</p>
                <div className="text-[10px] text-dim">
                  {sub.category} • {sub.tone} •{' '}
                  {sub.authorUsername ? (
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo(`https://www.reddit.com/user/${sub.authorUsername}`)
                      }
                      className="cursor-pointer font-bold text-sub hover:underline"
                    >
                      u/{sub.authorUsername}
                    </button>
                  ) : (
                    <span>{sub.authorName}</span>
                  )}
                  {sub.reviewNote ? ` • Mod note: ${sub.reviewNote}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
