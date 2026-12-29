import { reddit, redis } from '@devvit/web/server';
import type { T1, T3 } from '@devvit/shared-types/tid.js';
import {
  XP_REWARDS,
  checkContentSafety,
  getUtcDayKey,
  isModerationStatus,
  isScenarioCategory,
  isScenarioTone,
  sanitizeText,
} from '../../shared/gameLogic';
import type {
  AnalyticsSnapshot,
  CommunitySubmission,
  ModerationStatus,
  Scenario,
  ScenarioCategory,
  ScenarioTone,
} from '../../shared/types';
import { keys } from '../storage/keys';
import {
  isRecord,
  readNumber,
  readOptionalString,
  readString,
  safeJsonParse,
} from '../storage/parse';
import { mutatePlayer } from './playerService';

const isT1 = (id: string): id is T1 => /^t1_[a-z0-9]+$/i.test(id);
const isT3 = (id: string): id is T3 => /^t3_[a-z0-9]+$/i.test(id);

const parseSubmission = (raw: string | undefined): CommunitySubmission | null => {
  const parsed = safeJsonParse(raw);
  if (!isRecord(parsed)) return null;
  const id = readString(parsed, 'id');
  const title = readString(parsed, 'title');
  const description = readString(parsed, 'description');
  if (!id || !title || !description) return null;

  const catRaw = readString(parsed, 'category', 'Dating');
  const toneRaw = readString(parsed, 'tone', 'Funny');
  const statusRaw = readString(parsed, 'status', 'pending');

  const category: ScenarioCategory = isScenarioCategory(catRaw) ? catRaw : 'Dating';
  const tone: ScenarioTone = isScenarioTone(toneRaw) ? toneRaw : 'Funny';
  const status: ModerationStatus = isModerationStatus(statusRaw) ? statusRaw : 'pending';

  const context = readOptionalString(parsed, 'context');
  const contentWarning = readOptionalString(parsed, 'contentWarning');
  const reviewer = readOptionalString(parsed, 'reviewer');
  const reviewNote = readOptionalString(parsed, 'reviewNote');
  const authorUsername = readOptionalString(parsed, 'authorUsername');
  const redditCommentId = readOptionalString(parsed, 'redditCommentId');
  const redditCommentUrl = readOptionalString(parsed, 'redditCommentUrl');

  const base: CommunitySubmission = {
    id,
    submittedBy: readString(parsed, 'submittedBy', 'unknown'),
    authorName: readString(parsed, 'authorName', 'u/unknown'),
    title,
    description,
    category,
    tone,
    status,
    createdAt: readNumber(parsed, 'createdAt', Date.now()),
    updatedAt: readNumber(parsed, 'updatedAt', Date.now()),
  };
  if (authorUsername !== undefined) base.authorUsername = authorUsername;
  if (redditCommentId !== undefined) base.redditCommentId = redditCommentId;
  if (redditCommentUrl !== undefined) base.redditCommentUrl = redditCommentUrl;
  if (context !== undefined) base.context = context;
  if (contentWarning !== undefined) base.contentWarning = contentWarning;
  if (reviewer !== undefined) base.reviewer = reviewer;
  if (reviewNote !== undefined) base.reviewNote = reviewNote;
  return base;
};

const parseScenario = (raw: string | undefined): Scenario | null => {
  const parsed = safeJsonParse(raw);
  if (!isRecord(parsed)) return null;
  const id = readString(parsed, 'id');
  const title = readString(parsed, 'title');
  const description = readString(parsed, 'description');
  if (!id || !title || !description) return null;
  const catRaw = readString(parsed, 'category', 'Dating');
  const toneRaw = readString(parsed, 'tone', 'Funny');
  const diffRaw = readString(parsed, 'difficulty', 'medium');
  const modeRaw = readString(parsed, 'mode', 'standard');

  const base: Scenario = {
    id,
    title,
    description,
    category: isScenarioCategory(catRaw) ? catRaw : 'Dating',
    tone: isScenarioTone(toneRaw) ? toneRaw : 'Funny',
    difficulty: diffRaw === 'easy' || diffRaw === 'hard' ? diffRaw : 'medium',
    humour: readNumber(parsed, 'humour', 4),
    controversy: readNumber(parsed, 'controversy', 3),
    mode: modeRaw === 'unhinged' ? 'unhinged' : 'standard',
    isCommunity: true,
    featured: parsed['featured'] === true,
  };
  const ctx = readOptionalString(parsed, 'context');
  const cw = readOptionalString(parsed, 'contentWarning');
  const author = readOptionalString(parsed, 'author');
  const authorUsername = readOptionalString(parsed, 'authorUsername');
  const redditCommentId = readOptionalString(parsed, 'redditCommentId');
  const redditCommentUrl = readOptionalString(parsed, 'redditCommentUrl');
  const createdAt = readOptionalString(parsed, 'createdAt');
  if (ctx !== undefined) base.context = ctx;
  if (cw !== undefined) base.contentWarning = cw;
  if (author !== undefined) base.author = author;
  if (authorUsername !== undefined) base.authorUsername = authorUsername;
  if (redditCommentId !== undefined) base.redditCommentId = redditCommentId;
  if (redditCommentUrl !== undefined) base.redditCommentUrl = redditCommentUrl;
  if (createdAt !== undefined) base.createdAt = createdAt;
  return base;
};

export const getCommunityScenarios = async (scope: string): Promise<Scenario[]> => {
  const all = await redis.hGetAll(keys.communityScenarios(scope));
  const out: Scenario[] = [];
  for (const val of Object.values(all)) {
    const parsed = parseScenario(val);
    if (parsed) out.push(parsed);
  }
  return out;
};

export const createSubmission = async (
  scope: string,
  userId: string,
  redditUsername: string,
  input: {
    title: string;
    description: string;
    context?: string;
    category: ScenarioCategory;
    tone: ScenarioTone;
    contentWarning?: string;
  }
): Promise<{ ok: true; submission: CommunitySubmission } | { ok: false; error: string }> => {
  const cleanUsername = redditUsername.trim().replace(/^u\//i, '');
  if (!cleanUsername || cleanUsername === 'anonymous') {
    return {
      ok: false,
      error: 'Please sign in with your Reddit account to submit a community scenario.',
    };
  }
  const authorName = `u/${cleanUsername}`;

  const title = sanitizeText(input.title, 70);
  const description = sanitizeText(input.description, 320);
  const context = input.context ? sanitizeText(input.context, 180) : undefined;
  const contentWarning = input.contentWarning
    ? sanitizeText(input.contentWarning, 80)
    : undefined;

  if (title.length < 4) {
    return { ok: false, error: 'Give your scenario a punchy title (at least 4 characters).' };
  }
  if (description.length < 20) {
    return { ok: false, error: 'Describe the situation in at least 20 characters.' };
  }

  const safety = checkContentSafety(`${title} ${description} ${context ?? ''}`);
  if (!safety.ok) {
    return { ok: false, error: safety.reason };
  }

  const id = `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const now = Date.now();
  const submission: CommunitySubmission = {
    id,
    submittedBy: userId,
    authorName,
    authorUsername: cleanUsername,
    title,
    description,
    category: input.category,
    tone: input.tone,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  if (context) submission.context = context;
  if (contentWarning) submission.contentWarning = contentWarning;

  await Promise.all([
    redis.set(keys.submission(scope, id), JSON.stringify(submission)),
    redis.zAdd(keys.submissionsIndex(scope), { member: id, score: now }),
    redis.zAdd(keys.userSubmissions(scope, userId), { member: id, score: now }),
    redis.hIncrBy(keys.analytics(scope), 'totalSubmissions', 1),
  ]);

  return { ok: true, submission };
};

export const listUserSubmissions = async (
  scope: string,
  userId: string
): Promise<CommunitySubmission[]> => {
  const rows = await redis.zRange(keys.userSubmissions(scope, userId), 0, 29, {
    by: 'rank',
    reverse: true,
  });
  if (rows.length === 0) return [];
  const raws = await redis.mGet(rows.map((r) => keys.submission(scope, r.member)));
  const out: CommunitySubmission[] = [];
  for (const raw of raws) {
    const parsed = parseSubmission(raw ?? undefined);
    if (parsed) out.push(parsed);
  }
  return out;
};

export const listAllSubmissions = async (
  scope: string
): Promise<CommunitySubmission[]> => {
  const rows = await redis.zRange(keys.submissionsIndex(scope), 0, 99, {
    by: 'rank',
    reverse: true,
  });
  if (rows.length === 0) return [];
  const raws = await redis.mGet(rows.map((r) => keys.submission(scope, r.member)));
  const out: CommunitySubmission[] = [];
  for (const raw of raws) {
    const parsed = parseSubmission(raw ?? undefined);
    if (parsed) out.push(parsed);
  }
  return out;
};

export const countPendingSubmissions = async (scope: string): Promise<number> => {
  const all = await listAllSubmissions(scope);
  return all.filter((s) => s.status === 'pending').length;
};

export const moderateSubmission = async (
  scope: string,
  postId: string,
  subId: string,
  reviewer: string,
  action: ModerationStatus,
  edits?: { title?: string; description?: string; reviewNote?: string }
): Promise<{ ok: true; submission: CommunitySubmission } | { ok: false; error: string }> => {
  const raw = await redis.get(keys.submission(scope, subId));
  const current = parseSubmission(raw);
  if (!current) return { ok: false, error: 'Submission not found.' };

  const wasApproved = current.status === 'approved' || current.status === 'featured';
  const nextTitle = edits?.title ? sanitizeText(edits.title, 70) : current.title;
  const nextDescription = edits?.description
    ? sanitizeText(edits.description, 320)
    : current.description;

  const updated: CommunitySubmission = {
    ...current,
    title: nextTitle,
    description: nextDescription,
    status: action,
    reviewer,
    updatedAt: Date.now(),
  };
  if (edits?.reviewNote !== undefined) {
    updated.reviewNote = sanitizeText(edits.reviewNote, 160);
  }

  const pubKey = keys.communityScenarios(scope);
  if (action === 'approved' || action === 'featured') {
    // Publish a reportable Reddit comment for the approved community scenario
    // attributed to the author's Reddit account so users can report it on Reddit.
    if (!updated.redditCommentId && isT3(postId)) {
      const credit = updated.authorUsername
        ? `u/${updated.authorUsername}`
        : updated.authorName;
      const contextLine = updated.context ? `\n\n*Context: ${updated.context}*` : '';
      const reviewerCredit = reviewer.replace(/^u\//i, '');
      const commentBody = `**[FLAGDD Community Scenario — ${updated.title}]**\n\n${updated.description}${contextLine}\n\n*Approved by r/${scope} mod u/${reviewerCredit} • Original scenario submitted by ${credit} • Category: ${updated.category}*`;
      try {
        const posted = await reddit.submitComment({
          id: postId,
          text: commentBody,
          runAs: 'APP',
        });
        updated.redditCommentId = posted.id;
        updated.redditCommentUrl = posted.url
          ? posted.url
          : posted.permalink
            ? `https://www.reddit.com${posted.permalink}`
            : `https://www.reddit.com/r/${scope}/comments/${postId.replace(/^t3_/, '')}`;
      } catch (err) {
        console.error('Failed to publish Reddit comment for approved scenario:', err);
      }
    }

    await redis.set(keys.submission(scope, subId), JSON.stringify(updated));

    const scenario: Scenario = {
      id: `comm-${updated.id}`,
      title: updated.title,
      description: updated.description,
      category: updated.category,
      tone: updated.tone,
      difficulty: 'medium',
      humour: updated.tone === 'Funny' || updated.tone === 'Unhinged' ? 5 : 3,
      controversy: updated.tone === 'Controversial' ? 5 : 3,
      mode: updated.tone === 'Unhinged' ? 'unhinged' : 'standard',
      isCommunity: true,
      featured: action === 'featured',
      author: updated.authorName,
      ...(updated.authorUsername !== undefined
        ? { authorUsername: updated.authorUsername }
        : {}),
      ...(updated.redditCommentId !== undefined
        ? { redditCommentId: updated.redditCommentId }
        : {}),
      ...(updated.redditCommentUrl !== undefined
        ? { redditCommentUrl: updated.redditCommentUrl }
        : {}),
      createdAt: new Date(updated.createdAt).toISOString(),
    };
    if (updated.context) scenario.context = updated.context;
    if (updated.contentWarning) scenario.contentWarning = updated.contentWarning;

    await redis.hSet(pubKey, { [scenario.id]: JSON.stringify(scenario) });

    if (!wasApproved) {
      await redis.hIncrBy(keys.analytics(scope), 'approvedSubmissions', 1);
      await mutatePlayer(scope, updated.submittedBy, updated.authorUsername ?? updated.authorName, (p) => ({
        next: { ...p, xp: p.xp + XP_REWARDS.approvedSubmission },
        xpDelta: XP_REWARDS.approvedSubmission,
        touchActive: false,
      }));
    }
  } else {
    if (updated.redditCommentId && isT1(updated.redditCommentId)) {
      try {
        const redditComment = await reddit.getCommentById(updated.redditCommentId);
        await redditComment.remove();
      } catch (err) {
        console.error('Failed to remove Reddit comment for rejected/archived scenario:', err);
      }
    }
    await redis.set(keys.submission(scope, subId), JSON.stringify(updated));
    await redis.hDel(pubKey, [`comm-${updated.id}`]);
  }

  return { ok: true, submission: updated };
};

export const getAnalytics = async (scope: string): Promise<AnalyticsSnapshot> => {
  const [rawHash, dau] = await Promise.all([
    redis.hGetAll(keys.analytics(scope)),
    redis.zCard(keys.dailyActive(scope, getUtcDayKey())),
  ]);
  const toInt = (k: string): number => {
    const v = rawHash[k];
    const parsed = v ? Number.parseInt(v, 10) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  };
  return {
    totalVotes: toInt('totalVotes'),
    totalComments: toInt('totalComments'),
    totalRooms: toInt('totalRooms'),
    totalSubmissions: toInt('totalSubmissions'),
    approvedSubmissions: toInt('approvedSubmissions'),
    dailyActiveCount: dau,
  };
};
