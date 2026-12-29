import { reddit, redis } from '@devvit/web/server';
import type { T1, T3 } from '@devvit/shared-types/tid.js';
import {
  REACTION_META,
  checkContentSafety,
  getOptionEmoji,
  getOptionLabel,
  sanitizeText,
  sortComments,
} from '../../shared/gameLogic';
import { getDatingProfileById, getHotTakeById, getScenarioById } from '../../shared/scenarios';
import type {
  AchievementDef,
  CommentSort,
  DebateComment,
  PlayerProfile,
  ReactionKey,
  ReportedCommentItem,
} from '../../shared/types';
import { keys } from '../storage/keys';
import {
  isRecord,
  readBoolean,
  readNumber,
  readOptionalString,
  readString,
  readStringArray,
  safeJsonParse,
} from '../storage/parse';
import { mutatePlayer } from './playerService';
import { getCommunityScenarios } from './submissionService';

type StoredComment = {
  id: string;
  scenarioId: string;
  authorId: string;
  authorLabel: string;
  authorUsername?: string;
  authorVote: string | null;
  content: string;
  createdAt: number;
  reportCount: number;
  reportReasons: string[];
  redditCommentId?: string;
  redditCommentUrl?: string;
  removed: boolean;
};

const isT1 = (id: string): id is T1 => /^t1_[a-z0-9]+$/i.test(id);
const isT3 = (id: string): id is T3 => /^t3_[a-z0-9]+$/i.test(id);

const parseStoredComment = (raw: string | undefined): StoredComment | null => {
  const parsed = safeJsonParse(raw);
  if (!isRecord(parsed)) return null;
  const id = readString(parsed, 'id');
  const scenarioId = readString(parsed, 'scenarioId');
  const content = readString(parsed, 'content');
  if (!id || !scenarioId || !content) return null;

  const authorUsername = readOptionalString(parsed, 'authorUsername');
  const redditCommentId = readOptionalString(parsed, 'redditCommentId');
  const redditCommentUrl = readOptionalString(parsed, 'redditCommentUrl');

  const stored: StoredComment = {
    id,
    scenarioId,
    authorId: readString(parsed, 'authorId', 'unknown'),
    authorLabel: readString(parsed, 'authorLabel', 'u/unknown'),
    authorVote: readOptionalString(parsed, 'authorVote') ?? null,
    content,
    createdAt: readNumber(parsed, 'createdAt', Date.now()),
    reportCount: readNumber(parsed, 'reportCount', 0),
    reportReasons: readStringArray(parsed, 'reportReasons'),
    removed: readBoolean(parsed, 'removed', false),
  };
  if (authorUsername !== undefined) stored.authorUsername = authorUsername;
  if (redditCommentId !== undefined) stored.redditCommentId = redditCommentId;
  if (redditCommentUrl !== undefined) stored.redditCommentUrl = redditCommentUrl;
  return stored;
};

const hydrateComment = async (
  scope: string,
  stored: StoredComment,
  userId: string
): Promise<DebateComment> => {
  const votesHash = await redis.hGetAll(keys.commentVotes(scope, stored.id));
  let upvotes = 0;
  let downvotes = 0;
  let userDir: -1 | 0 | 1 = 0;
  for (const [uid, dir] of Object.entries(votesHash)) {
    if (dir === '1') upvotes++;
    else if (dir === '-1') downvotes++;
    if (uid === userId) {
      userDir = dir === '1' ? 1 : dir === '-1' ? -1 : 0;
    }
  }

  const rxHashes = await Promise.all(
    REACTION_META.map((m) => redis.hGetAll(keys.commentReactions(scope, stored.id, m.key)))
  );

  const reactions: Record<ReactionKey, number> = {
    cooked: 0,
    valid: 0,
    delulu: 0,
    green: 0,
    help: 0,
  };
  const userReactions: ReactionKey[] = [];

  for (let i = 0; i < REACTION_META.length; i++) {
    const meta = REACTION_META[i];
    const hash = rxHashes[i];
    if (!meta || !hash) continue;
    const count = Object.keys(hash).length;
    reactions[meta.key] = count;
    if (hash[userId]) {
      userReactions.push(meta.key);
    }
  }

  const comment: DebateComment = {
    id: stored.id,
    scenarioId: stored.scenarioId,
    authorLabel: stored.authorLabel,
    authorVote: stored.authorVote,
    content: stored.content,
    createdAt: stored.createdAt,
    upvotes,
    downvotes,
    userDir,
    reactions,
    userReactions,
    reportCount: stored.reportCount,
    removed: stored.removed,
    isOwn: stored.authorId === userId,
  };
  if (stored.authorUsername !== undefined) comment.authorUsername = stored.authorUsername;
  if (stored.redditCommentId !== undefined) comment.redditCommentId = stored.redditCommentId;
  if (stored.redditCommentUrl !== undefined) comment.redditCommentUrl = stored.redditCommentUrl;
  return comment;
};

const resolveTopicTitle = async (scope: string, scenarioId: string): Promise<string> => {
  const community = await getCommunityScenarios(scope);
  const scenario = getScenarioById(scenarioId, community);
  if (scenario) return scenario.title;
  const hotTake = getHotTakeById(scenarioId);
  if (hotTake) return hotTake.statement;
  const profile = getDatingProfileById(scenarioId);
  if (profile) return `Would You Date ${profile.name}?`;
  return 'FLAGDD Debate';
};

export const listComments = async (
  scope: string,
  scenarioId: string,
  userId: string,
  sort: CommentSort
): Promise<{ comments: DebateComment[]; total: number }> => {
  const rows = await redis.zRange(keys.commentsList(scope, scenarioId), 0, 59, {
    by: 'rank',
    reverse: true,
  });
  if (rows.length === 0) return { comments: [], total: 0 };

  const raws = await redis.mGet(rows.map((r) => keys.commentData(scope, r.member)));
  const storedList: StoredComment[] = [];
  for (const raw of raws) {
    const parsed = parseStoredComment(raw ?? undefined);
    if (parsed && !parsed.removed) storedList.push(parsed);
  }

  const hydrated = await Promise.all(storedList.map((c) => hydrateComment(scope, c, userId)));
  const sorted = sortComments(hydrated, sort);
  return { comments: sorted, total: sorted.length };
};

export const postComment = async (
  scope: string,
  postId: string,
  scenarioId: string,
  userId: string,
  username: string,
  rawContent: string,
  isAuthenticated: boolean
): Promise<
  | {
      ok: true;
      comment: DebateComment;
      xpEarned: number;
      player: PlayerProfile;
      newAchievements: AchievementDef[];
    }
  | { ok: false; error: string }
> => {
  if (!isAuthenticated || !username || username === 'anonymous') {
    return {
      ok: false,
      error: 'Please sign in with your Reddit account to post in the Debate Arena.',
    };
  }

  if (!isT3(postId)) {
    return {
      ok: false,
      error: 'Comments can only be posted from an active Reddit FLAGDD post.',
    };
  }

  const content = sanitizeText(rawContent, 280);
  if (content.length < 3) {
    return { ok: false, error: 'Write at least a few words for the debate!' };
  }

  const safety = checkContentSafety(content);
  if (!safety.ok) {
    return { ok: false, error: safety.reason };
  }

  const rateKey = keys.commentRate(scope, userId);
  const lastPostRaw = await redis.get(rateKey);
  if (lastPostRaw) {
    const lastMs = Number.parseInt(lastPostRaw, 10);
    if (Number.isFinite(lastMs) && Date.now() - lastMs < 8000) {
      return { ok: false, error: 'Slow down speedster — wait a few seconds before posting again.' };
    }
  }

  const userVote = (await redis.hGet(keys.voteUsers(scope, scenarioId), userId)) ?? null;
  const topicTitle = await resolveTopicTitle(scope, scenarioId);
  const verdictLine = userVote
    ? ` — ${getOptionEmoji(userVote)} ${getOptionLabel(userVote)}`
    : '';
  const redditCommentBody = `**[FLAGDD: ${topicTitle}${verdictLine}]**\n\n${content}`;

  // Submit directly as a real Reddit comment created by the user (User Actions).
  // Never store unlinked free-form text solely in Redis if Reddit submission fails.
  let submittedComment;
  try {
    submittedComment = await reddit.submitComment({
      id: postId,
      text: redditCommentBody,
      runAs: 'USER',
    });
  } catch (err) {
    console.error('Reddit submitComment (runAs: USER) failed:', err);
    return {
      ok: false,
      error: 'Could not post your Reddit comment right now. Please try again in a moment.',
    };
  }

  const redditCommentUrl = submittedComment.url
    ? submittedComment.url
    : submittedComment.permalink
      ? `https://www.reddit.com${submittedComment.permalink}`
      : `https://www.reddit.com/r/${scope}/comments/${postId.replace(/^t3_/, '')}`;

  const cleanUsername = username.replace(/^u\//i, '');
  const authorLabel = `u/${cleanUsername}`;
  const now = Date.now();
  const id = `c-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const stored: StoredComment = {
    id,
    scenarioId,
    authorId: userId,
    authorLabel,
    authorUsername: cleanUsername,
    authorVote: userVote,
    content,
    createdAt: now,
    reportCount: 0,
    reportReasons: [],
    redditCommentId: submittedComment.id,
    redditCommentUrl,
    removed: false,
  };

  await Promise.all([
    redis.set(keys.commentData(scope, id), JSON.stringify(stored)),
    redis.zAdd(keys.commentsList(scope, scenarioId), { member: id, score: now }),
    redis.set(rateKey, String(now)),
    redis.expire(rateKey, 30),
    redis.hIncrBy(keys.analytics(scope), 'totalComments', 1),
  ]);

  const { player, newAchievements } = await mutatePlayer(scope, userId, cleanUsername, (p) => ({
    next: {
      ...p,
      commentsPosted: p.commentsPosted + 1,
    },
    xpDelta: 0,
    touchActive: false,
  }));

  const hydrated = await hydrateComment(scope, stored, userId);
  return {
    ok: true,
    comment: hydrated,
    xpEarned: 0,
    player,
    newAchievements,
  };
};

export const voteOnComment = async (
  scope: string,
  commentId: string,
  userId: string,
  dir: -1 | 0 | 1
): Promise<{ ok: true; comment: DebateComment } | { ok: false; error: string }> => {
  const raw = await redis.get(keys.commentData(scope, commentId));
  const stored = parseStoredComment(raw);
  if (!stored || stored.removed) {
    return { ok: false, error: 'Comment not found.' };
  }

  const votesKey = keys.commentVotes(scope, commentId);
  const current = await redis.hGet(votesKey, userId);
  const desired = String(dir);

  if (dir === 0 || current === desired) {
    await redis.hDel(votesKey, [userId]);
  } else {
    await redis.hSet(votesKey, { [userId]: desired });
  }

  const hydrated = await hydrateComment(scope, stored, userId);
  return { ok: true, comment: hydrated };
};

export const toggleCommentReaction = async (
  scope: string,
  commentId: string,
  userId: string,
  reaction: ReactionKey
): Promise<{ ok: true; comment: DebateComment } | { ok: false; error: string }> => {
  const raw = await redis.get(keys.commentData(scope, commentId));
  const stored = parseStoredComment(raw);
  if (!stored || stored.removed) {
    return { ok: false, error: 'Comment not found.' };
  }

  const rxKey = keys.commentReactions(scope, commentId, reaction);
  const existing = await redis.hGet(rxKey, userId);
  if (existing) {
    await redis.hDel(rxKey, [userId]);
  } else {
    await redis.hSet(rxKey, { [userId]: '1' });
  }

  const hydrated = await hydrateComment(scope, stored, userId);
  return { ok: true, comment: hydrated };
};

export const reportComment = async (
  scope: string,
  commentId: string,
  reason: string
): Promise<boolean> => {
  const raw = await redis.get(keys.commentData(scope, commentId));
  const stored = parseStoredComment(raw);
  if (!stored) return false;

  const cleanReason = sanitizeText(reason, 80) || 'Inappropriate or spam';
  const nextReasons = stored.reportReasons.includes(cleanReason)
    ? stored.reportReasons
    : [...stored.reportReasons.slice(0, 4), cleanReason];

  const updated: StoredComment = {
    ...stored,
    reportCount: stored.reportCount + 1,
    reportReasons: nextReasons,
  };

  await Promise.all([
    redis.set(keys.commentData(scope, commentId), JSON.stringify(updated)),
    redis.zAdd(keys.reportedComments(scope), {
      member: commentId,
      score: updated.reportCount,
    }),
  ]);
  return true;
};

export const listReportedComments = async (
  scope: string
): Promise<ReportedCommentItem[]> => {
  const rows = await redis.zRange(keys.reportedComments(scope), 0, 49, {
    by: 'rank',
    reverse: true,
  });
  if (rows.length === 0) return [];
  const raws = await redis.mGet(rows.map((r) => keys.commentData(scope, r.member)));
  const out: ReportedCommentItem[] = [];
  for (const raw of raws) {
    const parsed = parseStoredComment(raw ?? undefined);
    if (!parsed || parsed.removed || parsed.reportCount <= 0) continue;
    const item: ReportedCommentItem = {
      commentId: parsed.id,
      scenarioId: parsed.scenarioId,
      content: parsed.content,
      authorLabel: parsed.authorLabel,
      reportCount: parsed.reportCount,
      reasons: parsed.reportReasons,
      createdAt: parsed.createdAt,
    };
    if (parsed.authorUsername !== undefined) item.authorUsername = parsed.authorUsername;
    if (parsed.redditCommentUrl !== undefined) item.redditCommentUrl = parsed.redditCommentUrl;
    out.push(item);
  }
  return out;
};

export const moderateComment = async (
  scope: string,
  commentId: string,
  action: 'remove' | 'dismiss'
): Promise<boolean> => {
  const raw = await redis.get(keys.commentData(scope, commentId));
  const stored = parseStoredComment(raw);
  if (!stored) return false;

  if (action === 'remove') {
    if (stored.redditCommentId && isT1(stored.redditCommentId)) {
      try {
        const redditComment = await reddit.getCommentById(stored.redditCommentId);
        await redditComment.remove();
      } catch (err) {
        console.error('Failed to remove Reddit comment during mod action:', err);
      }
    }
    await Promise.all([
      redis.set(keys.commentData(scope, commentId), JSON.stringify({ ...stored, removed: true })),
      redis.zRem(keys.reportedComments(scope), [commentId]),
    ]);
  } else {
    await Promise.all([
      redis.set(
        keys.commentData(scope, commentId),
        JSON.stringify({ ...stored, reportCount: 0, reportReasons: [] })
      ),
      redis.zRem(keys.reportedComments(scope), [commentId]),
    ]);
  }
  return true;
};
