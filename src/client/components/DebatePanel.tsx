import { context, navigateTo } from '@devvit/web/client';
import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import type {
  CommentActionResponse,
  CommentsResponse,
  ReportCommentResponse,
} from '../../shared/api';
import {
  REACTION_META,
  formatRelativeTime,
  getOptionEmoji,
  getOptionLabel,
} from '../../shared/gameLogic';
import type {
  AchievementDef,
  CommentSort,
  DebateComment,
  PlayerProfile,
  ReactionKey,
} from '../../shared/types';
import { apiGet, apiPost, notify } from '../lib/api';
import { ChatIcon } from './Icons';

type DebatePanelProps = {
  scenarioId: string;
  onPlayerUpdate?: (player: PlayerProfile, xpEarned: number, newAchievements: AchievementDef[]) => void;
};

const SORT_TABS: Array<{ key: CommentSort; label: string }> = [
  { key: 'trending', label: 'Trending' },
  { key: 'top', label: 'Top' },
  { key: 'controversial', label: 'Spicy' },
  { key: 'newest', label: 'New' },
];

export const DebatePanel = ({
  scenarioId,
  onPlayerUpdate,
}: DebatePanelProps) => {
  const [sort, setSort] = useState<CommentSort>('trending');
  const [comments, setComments] = useState<DebateComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentUsername =
    context.username && context.username.trim().length > 0 && context.username !== 'anonymous'
      ? context.username.trim().replace(/^u\//i, '')
      : null;

  const loadComments = useCallback(async () => {
    setLoading(true);
    const res = await apiGet<CommentsResponse>(
      `/api/comments?scenarioId=${encodeURIComponent(scenarioId)}&sort=${sort}`
    );
    if (res.ok) {
      setComments(res.comments);
    }
    setLoading(false);
  }, [scenarioId, sort]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const handlePost = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setError('Drop at least 3 characters of spice!');
      return;
    }
    setPosting(true);
    setError(null);
    const res = await apiPost<CommentActionResponse>('/api/comments', {
      scenarioId,
      content: trimmed,
    });
    setPosting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setText('');
    setComments((prev) => [res.comment, ...prev]);
    notify('Posted as a Reddit comment!', 'success');
    if (res.player && onPlayerUpdate) {
      onPlayerUpdate(res.player, 0, res.newAchievements ?? []);
    }
  };

  const handleVote = async (commentId: string, dir: -1 | 1) => {
    const res = await apiPost<CommentActionResponse>('/api/comments/vote', {
      commentId,
      dir,
    });
    if (res.ok) {
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.comment : c)));
    }
  };

  const handleReact = async (commentId: string, reaction: ReactionKey) => {
    const res = await apiPost<CommentActionResponse>('/api/comments/react', {
      commentId,
      reaction,
    });
    if (res.ok) {
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.comment : c)));
    }
  };

  const handleReport = async (comment: DebateComment) => {
    if (comment.redditCommentUrl) {
      navigateTo(comment.redditCommentUrl);
      notify('Opened comment on Reddit so you can report or reply there.');
      return;
    }
    const res = await apiPost<ReportCommentResponse>('/api/comments/report', {
      commentId: comment.id,
      reason: 'Reported from debate arena',
    });
    if (res.ok) {
      notify('Reported to subreddit moderators. Thanks!');
    }
  };

  return (
    <section className="surface-card rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#8B5CF6]/18 text-[#a78bfa] flex items-center justify-center">
            <ChatIcon size={16} />
          </div>
          <div>
            <h3 className="text-sm font-black text-main tracking-tight">Debate Arena</h3>
            <p className="text-[11px] text-dim">
              {comments.length} {comments.length === 1 ? 'take' : 'takes'} • Posted as Reddit comments
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 surface-soft rounded-xl p-1">
          {SORT_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setSort(t.key)}
              className={`cursor-pointer px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                sort === t.key
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-dim hover:text-main'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      <form onSubmit={(e) => void handlePost(e)} className="space-y-2">
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value.slice(0, 280));
            if (error) setError(null);
          }}
          rows={2}
          placeholder="Say what everyone is thinking... (e.g. 'WHO VOTED GREEN FLAG?!')"
          className="surface-input w-full rounded-2xl px-3.5 py-2.5 text-sm resize-none placeholder:text-[#71718a]"
        />
        {error ? <p className="text-xs font-semibold text-[#FF4757]">{error}</p> : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sub surface-soft rounded-xl px-2.5 py-1.5">
            <span>👤</span>
            {currentUsername
              ? `Posting on Reddit as u/${currentUsername}`
              : 'Sign in with Reddit to comment'}
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] text-dim tabular-nums">{text.length}/280</span>
            <button
              type="submit"
              disabled={posting || text.trim().length < 3 || !currentUsername}
              className="btn-3d cursor-pointer rounded-xl bg-gradient-to-r from-[#FF4757] to-[#8B5CF6] px-4 py-1.5 text-xs font-black text-white disabled:opacity-45"
            >
              {posting ? 'Posting...' : 'Post Take'}
            </button>
          </div>
        </div>
        <p className="text-[10px] text-dim">
          Your debate take is published as a real Reddit comment on this post so anyone can view or report it under Reddit&apos;s rules. Your private vote remains anonymous unless you share it.
        </p>
      </form>

      {/* Comment list */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2].map((n) => (
            <div key={n} className="h-20 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-2xl surface-soft p-6 text-center">
          <div className="text-2xl mb-1">🍿</div>
          <div className="text-sm font-bold text-main">No takes yet — start the chaos!</div>
          <div className="text-xs text-dim mt-0.5">
            Commenting is completely optional — takes post straight to this Reddit thread.
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c, idx) => {
            const score = c.upvotes - c.downvotes;
            const authorUser = c.authorUsername;
            return (
              <article
                key={c.id}
                className="rounded-2xl surface-elevated p-3.5 space-y-2.5 border border-hairline"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {idx === 0 && sort === 'top' && score > 0 ? (
                      <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                        Top Take
                      </span>
                    ) : null}
                    {authorUser ? (
                      <button
                        type="button"
                        onClick={() => navigateTo(`https://www.reddit.com/user/${authorUser}`)}
                        className="cursor-pointer text-xs font-extrabold text-main hover:text-[#b99efc] transition-colors"
                      >
                        u/{authorUser}
                      </button>
                    ) : (
                      <span className="text-xs font-extrabold text-main">{c.authorLabel}</span>
                    )}
                    {c.authorVote ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full surface-soft text-sub">
                        {getOptionEmoji(c.authorVote)} {getOptionLabel(c.authorVote)}
                      </span>
                    ) : null}
                    <span className="text-[10px] text-dim">{formatRelativeTime(c.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.redditCommentUrl ? (
                      <button
                        type="button"
                        onClick={() => navigateTo(c.redditCommentUrl!)}
                        className="cursor-pointer text-[10px] font-semibold text-[#a78bfa] hover:underline"
                      >
                        View on Reddit
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void handleReport(c)}
                      className="cursor-pointer text-[10px] font-semibold text-dim hover:text-[#FF4757] transition-colors"
                    >
                      {c.redditCommentUrl ? 'Report on Reddit' : 'Report'}
                    </button>
                  </div>
                </div>

                <p className="text-sm text-sub leading-relaxed break-words">{c.content}</p>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Upvote / Downvote */}
                  <div className="flex items-center gap-1 surface-soft rounded-xl p-0.5">
                    <button
                      type="button"
                      onClick={() => void handleVote(c.id, 1)}
                      className={`cursor-pointer px-2 py-1 rounded-lg text-xs font-black transition-colors ${
                        c.userDir === 1 ? 'bg-[#2ED573]/20 text-[#2ED573]' : 'text-dim hover:text-main'
                      }`}
                      aria-label="Upvote"
                    >
                      ▲
                    </button>
                    <span className="text-xs font-black text-main tabular-nums min-w-[20px] text-center">
                      {score}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleVote(c.id, -1)}
                      className={`cursor-pointer px-2 py-1 rounded-lg text-xs font-black transition-colors ${
                        c.userDir === -1 ? 'bg-[#FF4757]/20 text-[#FF4757]' : 'text-dim hover:text-main'
                      }`}
                      aria-label="Downvote"
                    >
                      ▼
                    </button>
                  </div>

                  {/* Reaction chips */}
                  <div className="flex flex-wrap items-center gap-1">
                    {REACTION_META.map((rx) => {
                      const active = c.userReactions.includes(rx.key);
                      const count = c.reactions[rx.key] ?? 0;
                      return (
                        <button
                          key={rx.key}
                          type="button"
                          onClick={() => void handleReact(c.id, rx.key)}
                          className={`cursor-pointer inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold border transition-all active:scale-95 ${
                            active
                              ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/55 text-[#c4b5fd]'
                              : 'border-hairline surface-soft text-dim hover:text-main'
                          }`}
                          title={rx.label}
                        >
                          <span>{rx.emoji}</span>
                          {count > 0 ? <span className="tabular-nums">{count}</span> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
