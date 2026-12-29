import type {
  AchievementDef,
  AnalyticsSnapshot,
  BattleRoom,
  CommunitySubmission,
  DatingProfile,
  DebateComment,
  HotTake,
  LeaderboardEntry,
  LeaderboardMetric,
  LeaderboardPeriod,
  PlayerProfile,
  ProfileThemeId,
  ReportedCommentItem,
  Scenario,
  VoteStats,
} from './types';

export type ApiErrorResponse = {
  ok: false;
  error: string;
};

export type BootstrapResponse = {
  ok: true;
  subredditName: string;
  postId: string;
  dayKey: string;
  isModerator: boolean;
  player: PlayerProfile;
  dailyScenarios: Scenario[];
  dailyVotes: Record<string, VoteStats>;
  dailyCompletedCount: number;
  dailyBonusClaimed: boolean;
  hotTakeOfDay: HotTake;
  hotTakeVote: VoteStats;
  communityCount: number;
  pendingModCount: number;
  analytics: AnalyticsSnapshot;
};

export type VoteResponse = {
  ok: true;
  stats: VoteStats;
  xpEarned: number;
  bonusXp: number;
  dailyCompletedNow: boolean;
  player: PlayerProfile;
  newAchievements: AchievementDef[];
  alreadyVoted: boolean;
};

export type ScenariosListResponse = {
  ok: true;
  scenarios: Scenario[];
  votes: Record<string, VoteStats>;
};

export type HotTakesResponse = {
  ok: true;
  hotTakes: HotTake[];
  votes: Record<string, VoteStats>;
};

export type DatingProfilesResponse = {
  ok: true;
  profiles: DatingProfile[];
  votes: Record<string, VoteStats>;
};

export type CommentsResponse = {
  ok: true;
  scenarioId: string;
  comments: DebateComment[];
  total: number;
};

export type CommentActionResponse = {
  ok: true;
  comment: DebateComment;
  xpEarned?: number;
  player?: PlayerProfile;
  newAchievements?: AchievementDef[];
};

export type ReportCommentResponse = {
  ok: true;
  reported: boolean;
};

export type LeaderboardResponse = {
  ok: true;
  period: LeaderboardPeriod;
  metric: LeaderboardMetric;
  subredditName: string;
  entries: LeaderboardEntry[];
  currentUserRank: number | null;
  currentUserScore: number;
};

export type RoomResponse = {
  ok: true;
  room: BattleRoom;
  player?: PlayerProfile;
  xpEarned?: number;
  newAchievements?: AchievementDef[];
};

export type SubmissionsResponse = {
  ok: true;
  submissions: CommunitySubmission[];
};

export type SubmitScenarioResponse = {
  ok: true;
  submission: CommunitySubmission;
};

export type ModQueueResponse = {
  ok: true;
  submissions: CommunitySubmission[];
  reportedComments: ReportedCommentItem[];
  analytics: AnalyticsSnapshot;
};

export type ModActionResponse = {
  ok: true;
  submission?: CommunitySubmission;
  removedCommentId?: string;
  dismissedCommentId?: string;
};

export type PreferencesResponse = {
  ok: true;
  player: PlayerProfile;
  selectedTheme?: ProfileThemeId;
};
