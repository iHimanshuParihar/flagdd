import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type {
  ApiErrorResponse,
  BootstrapResponse,
  CommentActionResponse,
  CommentsResponse,
  DatingProfilesResponse,
  HotTakesResponse,
  LeaderboardResponse,
  ModActionResponse,
  ModQueueResponse,
  PreferencesResponse,
  ReportCommentResponse,
  RoomResponse,
  ScenariosListResponse,
  SubmissionsResponse,
  SubmitScenarioResponse,
  VoteResponse,
} from '../../shared/api';
import {
  PROFILE_THEMES,
  getLevelForXp,
  getUtcDayKey,
  hashString,
  isModerationStatus,
  isProfileThemeId,
  isReactionKey,
  isScenarioCategory,
  isScenarioTone,
  isVoteOption,
} from '../../shared/gameLogic';
import { SEED_DATING_PROFILES, SEED_HOT_TAKES } from '../../shared/scenarios';
import type { CommentSort, LeaderboardMetric, LeaderboardPeriod } from '../../shared/types';
import {
  listComments,
  listReportedComments,
  moderateComment,
  postComment,
  reportComment,
  toggleCommentReaction,
  voteOnComment,
} from '../services/debateService';
import {
  getLeaderboard,
  getOrCreatePlayer,
  mutatePlayer,
} from '../services/playerService';
import {
  createRoom,
  getRoomState,
  joinRoom,
  startRoomRound,
  submitRoomVote,
} from '../services/roomService';
import {
  countPendingSubmissions,
  createSubmission,
  getAnalytics,
  listAllSubmissions,
  listUserSubmissions,
  moderateSubmission,
} from '../services/submissionService';
import {
  getAllScenarios,
  getDailyScenariosForScope,
  getVoteStats,
  getVotesMap,
  isValidOptionForKind,
  submitVote,
} from '../services/votingService';
import type { VoteKind } from '../services/votingService';
import { isRecord, readBoolean, readNumber, readOptionalString, readString } from '../storage/parse';

export const api = new Hono();

type Identity = {
  userId: string;
  username: string;
  isAuthenticated: boolean;
  subredditName: string;
  postId: string;
};

const getIdentity = async (): Promise<Identity> => {
  const subredditName = context.subredditName ?? 'flagdd';
  const postId = context.postId ?? 'local';
  let username = context.username;
  if (!username) {
    try {
      username = await reddit.getCurrentUsername();
    } catch {
      username = undefined;
    }
  }
  const hasRealUsername = Boolean(username && username.trim().length > 0 && username.trim() !== 'anonymous');
  const cleanName = hasRealUsername && username ? username.trim().replace(/^u\//i, '') : 'anonymous';
  const isAuthenticated = Boolean(context.userId && hasRealUsername);
  const userId = context.userId ?? `anon_${cleanName.toLowerCase()}`;
  return { userId, username: cleanName, isAuthenticated, subredditName, postId };
};

const checkIsModerator = async (subredditName: string): Promise<boolean> => {
  try {
    const user = await reddit.getCurrentUser();
    if (!user) return false;
    const perms = await user.getModPermissionsForSubreddit(subredditName);
    return perms.length > 0;
  } catch {
    return false;
  }
};

const readJsonObject = async (c: { req: { json: () => Promise<unknown> } }): Promise<Record<string, unknown>> => {
  try {
    const body = await c.req.json();
    return isRecord(body) ? body : {};
  } catch {
    return {};
  }
};

const parseVoteKind = (val: string): VoteKind => {
  if (val === 'daily' || val === 'unhinged' || val === 'hottake' || val === 'dating') {
    return val;
  }
  return 'standard';
};

const parseCommentSort = (val: string | undefined): CommentSort => {
  if (val === 'top' || val === 'controversial' || val === 'newest') return val;
  return 'trending';
};

const parsePeriod = (val: string | undefined): LeaderboardPeriod => {
  if (val === 'daily' || val === 'weekly' || val === 'monthly') return val;
  return 'alltime';
};

const parseMetric = (val: string | undefined): LeaderboardMetric => {
  if (val === 'streak' || val === 'accuracy' || val === 'active' || val === 'scenarios') {
    return val;
  }
  return 'xp';
};

api.get('/bootstrap', async (c) => {
  try {
    const id = await getIdentity();
    const dayKey = getUtcDayKey();

    const [player, dailyBundle, isModerator, pendingModCount, analytics] = await Promise.all([
      getOrCreatePlayer(id.subredditName, id.userId, id.username),
      getDailyScenariosForScope(id.subredditName, dayKey),
      checkIsModerator(id.subredditName),
      countPendingSubmissions(id.subredditName),
      getAnalytics(id.subredditName),
    ]);

    const dailyVotes = await getVotesMap(
      id.subredditName,
      dailyBundle.scenarios.map((s) => s.id),
      id.userId,
      'daily'
    );

    const dailyCompletedCount = Object.values(dailyVotes).filter(
      (v) => v.userVote !== null
    ).length;

    const hotTakeIdx = hashString(`ht:${dayKey}`) % SEED_HOT_TAKES.length;
    const hotTakeOfDay = SEED_HOT_TAKES[hotTakeIdx] ?? SEED_HOT_TAKES[0]!;
    const hotTakeVote = await getVoteStats(
      id.subredditName,
      hotTakeOfDay.id,
      id.userId,
      'hottake'
    );

    return c.json<BootstrapResponse>({
      ok: true,
      subredditName: id.subredditName,
      postId: id.postId,
      dayKey,
      isModerator,
      player,
      dailyScenarios: dailyBundle.scenarios,
      dailyVotes,
      dailyCompletedCount,
      dailyBonusClaimed: player.lastDailyCompleteDay === dayKey,
      hotTakeOfDay,
      hotTakeVote,
      communityCount: dailyBundle.communityCount,
      pendingModCount: isModerator ? pendingModCount : 0,
      analytics,
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Failed to load FLAGDD data.' }, 500);
  }
});

api.post('/vote', async (c) => {
  try {
    const id = await getIdentity();
    const body = await readJsonObject(c);
    const scenarioId = readString(body, 'scenarioId');
    const option = readString(body, 'option');
    const kind = parseVoteKind(readString(body, 'kind', 'standard'));

    if (!scenarioId || !isValidOptionForKind(kind, option)) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Invalid vote payload.' }, 400);
    }

    const result = await submitVote(
      id.subredditName,
      id.userId,
      id.username,
      scenarioId,
      option,
      kind
    );

    return c.json<VoteResponse>({ ok: true, ...result });
  } catch (err) {
    console.error('Vote error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not record vote.' }, 500);
  }
});

api.get('/scenarios', async (c) => {
  try {
    const id = await getIdentity();
    const mode = c.req.query('mode');
    const all = await getAllScenarios(id.subredditName);
    const filtered =
      mode === 'unhinged'
        ? all.filter((s) => s.mode === 'unhinged' || s.tone === 'Unhinged')
        : all;

    const votes = await getVotesMap(
      id.subredditName,
      filtered.map((s) => s.id),
      id.userId,
      mode === 'unhinged' ? 'unhinged' : 'standard'
    );

    return c.json<ScenariosListResponse>({ ok: true, scenarios: filtered, votes });
  } catch (err) {
    console.error('Scenarios error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Failed to load scenarios.' }, 500);
  }
});

api.get('/hottakes', async (c) => {
  try {
    const id = await getIdentity();
    const votes = await getVotesMap(
      id.subredditName,
      SEED_HOT_TAKES.map((h) => h.id),
      id.userId,
      'hottake'
    );
    return c.json<HotTakesResponse>({ ok: true, hotTakes: SEED_HOT_TAKES, votes });
  } catch (err) {
    console.error('Hot takes error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Failed to load hot takes.' }, 500);
  }
});

api.get('/dating', async (c) => {
  try {
    const id = await getIdentity();
    const votes = await getVotesMap(
      id.subredditName,
      SEED_DATING_PROFILES.map((p) => p.id),
      id.userId,
      'dating'
    );
    return c.json<DatingProfilesResponse>({
      ok: true,
      profiles: SEED_DATING_PROFILES,
      votes,
    });
  } catch (err) {
    console.error('Dating profiles error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Failed to load dating profiles.' }, 500);
  }
});

api.get('/comments', async (c) => {
  try {
    const id = await getIdentity();
    const scenarioId = c.req.query('scenarioId') ?? '';
    const sort = parseCommentSort(c.req.query('sort'));
    if (!scenarioId) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Missing scenarioId.' }, 400);
    }
    const { comments, total } = await listComments(
      id.subredditName,
      scenarioId,
      id.userId,
      sort
    );
    return c.json<CommentsResponse>({ ok: true, scenarioId, comments, total });
  } catch (err) {
    console.error('Comments list error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Failed to load debate.' }, 500);
  }
});

api.post('/comments', async (c) => {
  try {
    const id = await getIdentity();
    const body = await readJsonObject(c);
    const scenarioId = readString(body, 'scenarioId');
    const content = readString(body, 'content');

    if (!scenarioId) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Missing scenarioId.' }, 400);
    }

    const res = await postComment(
      id.subredditName,
      id.postId,
      scenarioId,
      id.userId,
      id.username,
      content,
      id.isAuthenticated
    );
    if (!res.ok) {
      return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 400);
    }
    return c.json<CommentActionResponse>({
      ok: true,
      comment: res.comment,
      xpEarned: res.xpEarned,
      player: res.player,
      newAchievements: res.newAchievements,
    });
  } catch (err) {
    console.error('Post comment error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Failed to post comment.' }, 500);
  }
});

api.post('/comments/vote', async (c) => {
  try {
    const id = await getIdentity();
    const body = await readJsonObject(c);
    const commentId = readString(body, 'commentId');
    const dirNum = readNumber(body, 'dir', 0);
    const dir: -1 | 0 | 1 = dirNum > 0 ? 1 : dirNum < 0 ? -1 : 0;
    if (!commentId) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Missing commentId.' }, 400);
    }
    const res = await voteOnComment(id.subredditName, commentId, id.userId, dir);
    if (!res.ok) return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 404);
    return c.json<CommentActionResponse>({ ok: true, comment: res.comment });
  } catch (err) {
    console.error('Comment vote error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not vote on comment.' }, 500);
  }
});

api.post('/comments/react', async (c) => {
  try {
    const id = await getIdentity();
    const body = await readJsonObject(c);
    const commentId = readString(body, 'commentId');
    const reaction = readString(body, 'reaction');
    if (!commentId || !isReactionKey(reaction)) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Invalid reaction.' }, 400);
    }
    const res = await toggleCommentReaction(id.subredditName, commentId, id.userId, reaction);
    if (!res.ok) return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 404);
    return c.json<CommentActionResponse>({ ok: true, comment: res.comment });
  } catch (err) {
    console.error('Comment react error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not toggle reaction.' }, 500);
  }
});

api.post('/comments/report', async (c) => {
  try {
    const id = await getIdentity();
    const body = await readJsonObject(c);
    const commentId = readString(body, 'commentId');
    const reason = readString(body, 'reason', 'Spam or harassment');
    if (!commentId) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Missing commentId.' }, 400);
    }
    const reported = await reportComment(id.subredditName, commentId, reason);
    return c.json<ReportCommentResponse>({ ok: true, reported });
  } catch (err) {
    console.error('Comment report error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not report comment.' }, 500);
  }
});

api.get('/leaderboards', async (c) => {
  try {
    const id = await getIdentity();
    const period = parsePeriod(c.req.query('period'));
    const metric = parseMetric(c.req.query('metric'));
    const data = await getLeaderboard(id.subredditName, period, metric, id.userId);
    return c.json<LeaderboardResponse>({
      ok: true,
      period,
      metric,
      subredditName: id.subredditName,
      ...data,
    });
  } catch (err) {
    console.error('Leaderboard error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Failed to load leaderboards.' }, 500);
  }
});

api.post('/rooms/create', async (c) => {
  try {
    const id = await getIdentity();
    const body = await readJsonObject(c);
    const roundCount = readNumber(body, 'roundCount', 3);
    const roundDurationSec = readNumber(body, 'roundDurationSec', 30);
    const room = await createRoom(
      id.subredditName,
      id.userId,
      id.username,
      roundCount,
      roundDurationSec
    );
    return c.json<RoomResponse>({ ok: true, room });
  } catch (err) {
    console.error('Create room error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not create battle room.' }, 500);
  }
});

api.post('/rooms/join', async (c) => {
  try {
    const id = await getIdentity();
    const body = await readJsonObject(c);
    const code = readString(body, 'code').trim().toUpperCase();
    if (code.length < 4) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Enter a valid 6-character room code.' }, 400);
    }
    const res = await joinRoom(id.subredditName, code, id.userId, id.username);
    if (!res.ok) return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 404);
    return c.json<RoomResponse>({ ok: true, room: res.room });
  } catch (err) {
    console.error('Join room error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not join room.' }, 500);
  }
});

api.get('/rooms/:code', async (c) => {
  try {
    const id = await getIdentity();
    const code = c.req.param('code').trim().toUpperCase();
    const res = await getRoomState(id.subredditName, code);
    if (!res.ok) return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 404);
    return c.json<RoomResponse>({ ok: true, room: res.room });
  } catch (err) {
    console.error('Room state error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not load room.' }, 500);
  }
});

api.post('/rooms/:code/start', async (c) => {
  try {
    const id = await getIdentity();
    const code = c.req.param('code').trim().toUpperCase();
    const res = await startRoomRound(id.subredditName, code, id.userId);
    if (!res.ok) return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 400);
    return c.json<RoomResponse>({ ok: true, room: res.room });
  } catch (err) {
    console.error('Room start error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not start round.' }, 500);
  }
});

api.post('/rooms/:code/vote', async (c) => {
  try {
    const id = await getIdentity();
    const code = c.req.param('code').trim().toUpperCase();
    const body = await readJsonObject(c);
    const option = readString(body, 'option');
    if (!isVoteOption(option)) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Invalid option.' }, 400);
    }
    const res = await submitRoomVote(id.subredditName, code, id.userId, id.username, option);
    if (!res.ok) return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 400);
    return c.json<RoomResponse>({
      ok: true,
      room: res.room,
      player: res.player,
      xpEarned: res.xpEarned,
      newAchievements: res.newAchievements,
    });
  } catch (err) {
    console.error('Room vote error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not submit room vote.' }, 500);
  }
});

api.get('/submissions/mine', async (c) => {
  try {
    const id = await getIdentity();
    const submissions = await listUserSubmissions(id.subredditName, id.userId);
    return c.json<SubmissionsResponse>({ ok: true, submissions });
  } catch (err) {
    console.error('My submissions error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not load submissions.' }, 500);
  }
});

api.post('/submissions', async (c) => {
  try {
    const id = await getIdentity();
    if (!id.isAuthenticated) {
      return c.json<ApiErrorResponse>(
        { ok: false, error: 'Please sign in with your Reddit account to submit a scenario.' },
        401
      );
    }
    const body = await readJsonObject(c);
    const categoryRaw = readString(body, 'category', 'Dating');
    const toneRaw = readString(body, 'tone', 'Funny');
    const contextText = readOptionalString(body, 'context');
    const contentWarning = readOptionalString(body, 'contentWarning');

    const res = await createSubmission(id.subredditName, id.userId, id.username, {
      title: readString(body, 'title'),
      description: readString(body, 'description'),
      ...(contextText !== undefined ? { context: contextText } : {}),
      category: isScenarioCategory(categoryRaw) ? categoryRaw : 'Dating',
      tone: isScenarioTone(toneRaw) ? toneRaw : 'Funny',
      ...(contentWarning !== undefined ? { contentWarning } : {}),
    });

    if (!res.ok) return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 400);
    return c.json<SubmitScenarioResponse>({ ok: true, submission: res.submission });
  } catch (err) {
    console.error('Submit scenario error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not submit scenario.' }, 500);
  }
});

api.get('/mod/queue', async (c) => {
  try {
    const id = await getIdentity();
    const isMod = await checkIsModerator(id.subredditName);
    if (!isMod) {
      return c.json<ApiErrorResponse>(
        { ok: false, error: 'Moderator permissions required to open the review queue.' },
        403
      );
    }

    const [submissions, reportedComments, analytics] = await Promise.all([
      listAllSubmissions(id.subredditName),
      listReportedComments(id.subredditName),
      getAnalytics(id.subredditName),
    ]);

    return c.json<ModQueueResponse>({
      ok: true,
      submissions,
      reportedComments,
      analytics,
    });
  } catch (err) {
    console.error('Mod queue error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Failed to load mod queue.' }, 500);
  }
});

api.post('/mod/submissions/:id', async (c) => {
  try {
    const id = await getIdentity();
    const isMod = await checkIsModerator(id.subredditName);
    if (!isMod) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Moderator permissions required.' }, 403);
    }
    const subId = c.req.param('id');
    const body = await readJsonObject(c);
    const statusRaw = readString(body, 'status', 'approved');
    if (!isModerationStatus(statusRaw)) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Invalid status.' }, 400);
    }

    const title = readOptionalString(body, 'title');
    const description = readOptionalString(body, 'description');
    const reviewNote = readOptionalString(body, 'reviewNote');

    const res = await moderateSubmission(
      id.subredditName,
      id.postId,
      subId,
      id.username,
      statusRaw,
      {
        ...(title !== undefined ? { title } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(reviewNote !== undefined ? { reviewNote } : {}),
      }
    );
    if (!res.ok) return c.json<ApiErrorResponse>({ ok: false, error: res.error }, 404);
    return c.json<ModActionResponse>({ ok: true, submission: res.submission });
  } catch (err) {
    console.error('Mod submission action error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Action failed.' }, 500);
  }
});

api.post('/mod/comments/:id', async (c) => {
  try {
    const id = await getIdentity();
    const isMod = await checkIsModerator(id.subredditName);
    if (!isMod) {
      return c.json<ApiErrorResponse>({ ok: false, error: 'Moderator permissions required.' }, 403);
    }
    const commentId = c.req.param('id');
    const body = await readJsonObject(c);
    const action = readString(body, 'action') === 'remove' ? 'remove' : 'dismiss';
    const ok = await moderateComment(id.subredditName, commentId, action);
    if (!ok) return c.json<ApiErrorResponse>({ ok: false, error: 'Comment not found.' }, 404);
    return c.json<ModActionResponse>(
      action === 'remove'
        ? { ok: true, removedCommentId: commentId }
        : { ok: true, dismissedCommentId: commentId }
    );
  } catch (err) {
    console.error('Mod comment action error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Action failed.' }, 500);
  }
});

api.post('/player/preferences', async (c) => {
  try {
    const id = await getIdentity();
    const body = await readJsonObject(c);
    const themeRaw = readOptionalString(body, 'selectedTheme');
    const preferAnonRaw = body['preferAnon'];

    const { player } = await mutatePlayer(id.subredditName, id.userId, id.username, (curr) => {
      let nextTheme = curr.selectedTheme;
      if (themeRaw && isProfileThemeId(themeRaw)) {
        const themeDef = PROFILE_THEMES.find((t) => t.id === themeRaw);
        const currentLevel = getLevelForXp(curr.xp).level;
        if (themeDef && currentLevel >= themeDef.unlockLevel) {
          nextTheme = themeRaw;
        }
      }
      const nextAnon = typeof preferAnonRaw === 'boolean' ? preferAnonRaw : readBoolean({ v: curr.preferAnon }, 'v', false);
      return {
        next: {
          ...curr,
          preferAnon: nextAnon,
          selectedTheme: nextTheme,
        },
        xpDelta: 0,
        touchActive: false,
      };
    });

    return c.json<PreferencesResponse>({
      ok: true,
      player,
      selectedTheme: player.selectedTheme,
    });
  } catch (err) {
    console.error('Preferences error:', err);
    return c.json<ApiErrorResponse>({ ok: false, error: 'Could not save preferences.' }, 500);
  }
});
