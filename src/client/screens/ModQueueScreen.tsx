import { navigateTo } from '@devvit/web/client';
import { useCallback, useEffect, useState } from 'react';
import type { ModActionResponse, ModQueueResponse } from '../../shared/api';
import type {
  AnalyticsSnapshot,
  CommunitySubmission,
  ModerationStatus,
  ReportedCommentItem,
} from '../../shared/types';
import { LoadingSkeleton } from '../components/Feedback';
import { ArrowLeftIcon, ShieldIcon } from '../components/Icons';
import { apiGet, apiPost, notify } from '../lib/api';

type ModQueueScreenProps = {
  onBack: () => void;
};

export const ModQueueScreen = ({ onBack }: ModQueueScreenProps) => {
  const [tab, setTab] = useState<'submissions' | 'reports'>('submissions');
  const [submissions, setSubmissions] = useState<CommunitySubmission[]>([]);
  const [reports, setReports] = useState<ReportedCommentItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await apiGet<ModQueueResponse>('/api/mod/queue');
    if (!res.ok) {
      setError(res.error);
      setLoading(false);
      return;
    }
    setSubmissions(res.submissions);
    setReports(res.reportedComments);
    setAnalytics(res.analytics);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubAction = async (
    subId: string,
    status: ModerationStatus,
    edits?: { title?: string; description?: string }
  ) => {
    const res = await apiPost<ModActionResponse>(`/api/mod/submissions/${subId}`, {
      status,
      ...edits,
    });
    if (!res.ok) {
      notify(res.error);
      return;
    }
    if (res.submission) {
      setSubmissions((prev) =>
        prev.map((s) => (s.id === subId ? res.submission! : s))
      );
    }
    setEditingId(null);
    notify(`Submission marked ${status}.`, 'success');
  };

  const handleCommentAction = async (commentId: string, action: 'remove' | 'dismiss') => {
    const res = await apiPost<ModActionResponse>(`/api/mod/comments/${commentId}`, { action });
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setReports((prev) => prev.filter((r) => r.commentId !== commentId));
    notify(action === 'remove' ? 'Comment removed.' : 'Report dismissed.', 'success');
  };

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  return (
    <div className="space-y-4 anim-fade-up">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl surface-elevated px-3 py-1.5 text-xs font-bold text-sub hover:text-main"
        >
          <ArrowLeftIcon size={15} />
          Back
        </button>
        <div className="flex items-center gap-1.5">
          <ShieldIcon size={16} className="text-[#a78bfa]" />
          <span className="text-xs font-black uppercase tracking-[0.16em] text-main">
            Mod Queue
          </span>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="cursor-pointer rounded-xl surface-elevated px-2.5 py-1.5 text-[11px] font-bold text-sub hover:text-main"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={2} />
      ) : error ? (
        <div className="surface-card rounded-3xl p-8 text-center space-y-2">
          <div className="text-3xl">🛡️</div>
          <h2 className="text-base font-black text-main">Restricted Area</h2>
          <p className="text-xs text-sub">{error}</p>
        </div>
      ) : (
        <>
          {analytics ? (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[
                { label: 'DAU', val: analytics.dailyActiveCount },
                { label: 'Votes', val: analytics.totalVotes },
                { label: 'Debates', val: analytics.totalComments },
                { label: 'Rooms', val: analytics.totalRooms },
                { label: 'Subs', val: analytics.totalSubmissions },
                { label: 'Approved', val: analytics.approvedSubmissions },
              ].map((stat) => (
                <div key={stat.label} className="surface-elevated rounded-2xl p-2.5 text-center">
                  <div className="text-sm font-black text-main tabular-nums">{stat.val}</div>
                  <div className="text-[9px] font-bold uppercase text-dim">{stat.label}</div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-1.5 surface-soft rounded-2xl p-1">
            <button
              type="button"
              onClick={() => setTab('submissions')}
              className={`cursor-pointer rounded-xl py-2 text-xs font-black ${
                tab === 'submissions' ? 'bg-[#8B5CF6] text-white' : 'text-dim'
              }`}
            >
              Submissions ({pendingCount} pending)
            </button>
            <button
              type="button"
              onClick={() => setTab('reports')}
              className={`cursor-pointer rounded-xl py-2 text-xs font-black ${
                tab === 'reports' ? 'bg-[#FF4757] text-white' : 'text-dim'
              }`}
            >
              Reported Comments ({reports.length})
            </button>
          </div>

          {tab === 'submissions' ? (
            submissions.length === 0 ? (
              <div className="surface-card rounded-3xl p-8 text-center text-xs text-dim">
                Queue is spotless! No community submissions yet.
              </div>
            ) : (
              <div className="space-y-3">
                {submissions.map((sub) => {
                  const isEditing = editingId === sub.id;
                  return (
                    <div key={sub.id} className="surface-card rounded-3xl p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#a78bfa]">
                            {sub.category} • {sub.tone} • by{' '}
                            {sub.authorUsername ? (
                              <button
                                type="button"
                                onClick={() =>
                                  navigateTo(
                                    `https://www.reddit.com/user/${sub.authorUsername}`
                                  )
                                }
                                className="cursor-pointer underline hover:text-white"
                              >
                                u/{sub.authorUsername}
                              </button>
                            ) : (
                              sub.authorName
                            )}
                            {sub.redditCommentUrl ? (
                              <button
                                type="button"
                                onClick={() => navigateTo(sub.redditCommentUrl!)}
                                className="cursor-pointer ml-2 underline text-[#c4b5fd] hover:text-white"
                              >
                                View on Reddit
                              </button>
                            ) : null}
                          </div>
                          <h3 className="text-base font-black text-main mt-0.5">
                            {sub.title}
                          </h3>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full surface-soft text-sub">
                          {sub.status}
                        </span>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value.slice(0, 70))}
                            className="surface-input w-full rounded-xl px-3 py-2 text-xs font-bold"
                          />
                          <textarea
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value.slice(0, 320))}
                            rows={3}
                            className="surface-input w-full rounded-xl px-3 py-2 text-xs resize-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleSubAction(sub.id, 'approved', {
                                  title: editTitle,
                                  description: editDesc,
                                })
                              }
                              className="cursor-pointer rounded-xl bg-[#2ED573] px-3 py-1.5 text-[11px] font-black text-[#061c10]"
                            >
                              Save &amp; Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="cursor-pointer rounded-xl surface-soft px-3 py-1.5 text-[11px] font-bold text-sub"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-xs text-sub leading-relaxed">{sub.description}</p>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleSubAction(sub.id, 'approved')}
                              className="cursor-pointer rounded-xl bg-[#2ED573]/18 border border-[#2ED573]/40 px-3 py-1.5 text-[11px] font-black text-[#5ef09b]"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSubAction(sub.id, 'featured')}
                              className="cursor-pointer rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/45 px-3 py-1.5 text-[11px] font-black text-[#c4b5fd]"
                            >
                              Feature
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(sub.id);
                                setEditTitle(sub.title);
                                setEditDesc(sub.description);
                              }}
                              className="cursor-pointer rounded-xl surface-soft border border-hairline px-3 py-1.5 text-[11px] font-bold text-main"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSubAction(sub.id, 'rejected')}
                              className="cursor-pointer rounded-xl bg-[#FF4757]/16 border border-[#FF4757]/40 px-3 py-1.5 text-[11px] font-black text-[#ff7c87]"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSubAction(sub.id, 'archived')}
                              className="cursor-pointer rounded-xl surface-soft px-3 py-1.5 text-[11px] font-bold text-dim"
                            >
                              Archive
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : reports.length === 0 ? (
            <div className="surface-card rounded-3xl p-8 text-center text-xs text-dim">
              Zero reported comments right now. Clean vibes!
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <div key={rep.commentId} className="surface-card rounded-3xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2">
                      {rep.authorUsername ? (
                        <button
                          type="button"
                          onClick={() =>
                            navigateTo(`https://www.reddit.com/user/${rep.authorUsername}`)
                          }
                          className="cursor-pointer font-black text-main hover:underline"
                        >
                          u/{rep.authorUsername}
                        </button>
                      ) : (
                        <span className="font-black text-main">{rep.authorLabel}</span>
                      )}
                      {rep.redditCommentUrl ? (
                        <button
                          type="button"
                          onClick={() => navigateTo(rep.redditCommentUrl!)}
                          className="cursor-pointer text-[10px] font-bold text-[#a78bfa] hover:underline"
                        >
                          Open on Reddit
                        </button>
                      ) : null}
                    </div>
                    <span className="font-black text-[#FF4757]">
                      {rep.reportCount} {rep.reportCount === 1 ? 'report' : 'reports'}
                    </span>
                  </div>
                  <p className="text-xs text-sub">{rep.content}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCommentAction(rep.commentId, 'remove')}
                      className="cursor-pointer rounded-xl bg-[#FF4757] px-3 py-1.5 text-[11px] font-black text-white"
                    >
                      Remove Comment
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCommentAction(rep.commentId, 'dismiss')}
                      className="cursor-pointer rounded-xl surface-soft px-3 py-1.5 text-[11px] font-bold text-main"
                    >
                      Dismiss Report
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
