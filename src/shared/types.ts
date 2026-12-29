export type VoteOption = 'red' | 'green' | 'disaster';

export type HotTakeOption = 'agree' | 'disagree' | 'depends';

export type DateOption = 'date' | 'pass' | 'plot';

export type AnyVoteOption = VoteOption | HotTakeOption | DateOption;

export type ScenarioCategory =
  | 'Dating'
  | 'Relationships'
  | 'Texting'
  | 'First dates'
  | 'Exes'
  | 'Friendships'
  | 'Marriage'
  | 'Social media'
  | 'Family'
  | 'Unhinged situations';

export type ScenarioTone =
  | 'Funny'
  | 'Relatable'
  | 'Awkward'
  | 'Unhinged'
  | 'Serious'
  | 'Wholesome'
  | 'Controversial';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type ModerationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'featured'
  | 'archived';

export type ScenarioMode = 'standard' | 'unhinged' | 'hottake' | 'dating';

export type Scenario = {
  id: string;
  title: string;
  description: string;
  context?: string;
  category: ScenarioCategory;
  tone: ScenarioTone;
  difficulty: Difficulty;
  humour: number;
  controversy: number;
  contentWarning?: string;
  mode: ScenarioMode;
  author?: string;
  authorUsername?: string;
  redditCommentId?: string;
  redditCommentUrl?: string;
  isCommunity?: boolean;
  featured?: boolean;
  createdAt?: string;
  verdictQuips?: {
    red: string;
    green: string;
    disaster: string;
  };
};

export type HotTake = {
  id: string;
  statement: string;
  subtext: string;
  category: ScenarioCategory;
  spice: number;
};

export type DatingTrait = {
  label: string;
  kind: 'green' | 'red' | 'chaos';
};

export type DatingProfile = {
  id: string;
  name: string;
  age: number;
  occupation: string;
  bio: string;
  archetype: string;
  avatarEmoji: string;
  accentColor: string;
  traits: DatingTrait[];
};

export type VoteCounts = {
  red: number;
  green: number;
  disaster: number;
  total: number;
};

export type GenericVoteCounts<K extends string = string> = {
  counts: Record<K, number>;
  total: number;
};

export type VoteStats = {
  scenarioId: string;
  counts: Record<string, number>;
  percentages: Record<string, number>;
  total: number;
  majorityOption: string | null;
  userVote: string | null;
  matchedMajority: boolean | null;
  votedAt?: number;
};

export type ReactionKey = 'cooked' | 'valid' | 'delulu' | 'green' | 'help';

export type CommentSort = 'trending' | 'top' | 'controversial' | 'newest';

export type DebateComment = {
  id: string;
  scenarioId: string;
  authorLabel: string;
  authorUsername?: string;
  authorVote: string | null;
  content: string;
  createdAt: number;
  upvotes: number;
  downvotes: number;
  userDir: -1 | 0 | 1;
  reactions: Record<ReactionKey, number>;
  userReactions: ReactionKey[];
  reportCount: number;
  redditCommentId?: string;
  redditCommentUrl?: string;
  removed?: boolean;
  isOwn?: boolean;
};

export type PlayerLevel = {
  level: number;
  title: string;
  minXp: number;
  maxXp: number | null;
  accent: string;
};

export type AchievementId =
  | 'red_spotter'
  | 'green_detector'
  | 'certified_delulu'
  | 'disaster_expert'
  | 'unhinged_legend'
  | 'the_contrarian'
  | 'daily_addict'
  | 'hot_take_menace'
  | 'social_butterfly'
  | 'streak_3'
  | 'streak_7';

export type AchievementDef = {
  id: AchievementId;
  name: string;
  description: string;
  emoji: string;
  xpReward: number;
  goal: number;
  metric:
    | 'redVotes'
    | 'greenVotes'
    | 'disasterVotes'
    | 'unhingedPlayed'
    | 'contrarianCount'
    | 'dailyCompletedDays'
    | 'hotTakesVoted'
    | 'commentsPosted'
    | 'roomsPlayed'
    | 'longestStreak'
    | 'totalVotes';
};

export type ProfileThemeId = 'obsidian' | 'crimson' | 'emerald' | 'chaos';

export type PlayerProfile = {
  id: string;
  username: string;
  anonHandle: string;
  preferAnon: boolean;
  xp: number;
  level: PlayerLevel;
  totalVotes: number;
  scenariosCompleted: number;
  redVotes: number;
  greenVotes: number;
  disasterVotes: number;
  unhingedPlayed: number;
  hotTakesVoted: number;
  datingVoted: number;
  majorityMatches: number;
  contrarianCount: number;
  commentsPosted: number;
  roomsPlayed: number;
  dailyCompletedDays: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDay: string | null;
  lastDailyCompleteDay: string | null;
  unlockedAchievements: AchievementId[];
  selectedTheme: ProfileThemeId;
  createdAt: number;
};

export type LeaderboardPeriod = 'daily' | 'weekly' | 'monthly' | 'alltime';

export type LeaderboardMetric =
  | 'xp'
  | 'streak'
  | 'accuracy'
  | 'active'
  | 'scenarios';

export type LeaderboardEntry = {
  rank: number;
  playerId: string;
  displayName: string;
  score: number;
  levelTitle: string;
  streak: number;
  isCurrentUser: boolean;
};

export type RoomStatus = 'lobby' | 'voting' | 'reveal' | 'finished';

export type RoomPlayer = {
  id: string;
  name: string;
  score: number;
  hasVoted: boolean;
  isHost: boolean;
  joinedAt: number;
};

export type RoomRoundResult = {
  roundIndex: number;
  scenarioId: string;
  scenarioTitle: string;
  votes: Array<{ playerId: string; playerName: string; option: VoteOption }>;
  counts: Record<VoteOption, number>;
  majority: VoteOption | null;
};

export type BattleRoom = {
  code: string;
  hostId: string;
  status: RoomStatus;
  roundCount: number;
  roundDurationSec: number;
  currentRound: number;
  scenarioIds: string[];
  currentScenario: Scenario | null;
  roundEndsAt: number | null;
  players: RoomPlayer[];
  roundResults: RoomRoundResult[];
  createdAt: number;
  expiresAt: number;
};

export type CommunitySubmission = {
  id: string;
  submittedBy: string;
  authorName: string;
  authorUsername?: string;
  redditCommentId?: string;
  redditCommentUrl?: string;
  title: string;
  description: string;
  context?: string;
  category: ScenarioCategory;
  tone: ScenarioTone;
  contentWarning?: string;
  status: ModerationStatus;
  reviewer?: string;
  reviewNote?: string;
  createdAt: number;
  updatedAt: number;
};

export type ReportedCommentItem = {
  commentId: string;
  scenarioId: string;
  content: string;
  authorLabel: string;
  authorUsername?: string;
  redditCommentUrl?: string;
  reportCount: number;
  reasons: string[];
  createdAt: number;
};

export type AnalyticsSnapshot = {
  totalVotes: number;
  totalComments: number;
  totalRooms: number;
  totalSubmissions: number;
  approvedSubmissions: number;
  dailyActiveCount: number;
};

export type GameScreen =
  | 'home'
  | 'daily'
  | 'unhinged'
  | 'battle'
  | 'hottake'
  | 'dating'
  | 'leaderboards'
  | 'submit'
  | 'profile'
  | 'achievements'
  | 'mod'
  | 'rules';
