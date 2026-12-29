import type {
  AchievementDef,
  AchievementId,
  CommentSort,
  DateOption,
  DebateComment,
  HotTakeOption,
  ModerationStatus,
  PlayerLevel,
  PlayerProfile,
  ProfileThemeId,
  ReactionKey,
  Scenario,
  ScenarioCategory,
  ScenarioTone,
  VoteOption,
} from './types';

export const SCENARIO_CATEGORIES: ScenarioCategory[] = [
  'Dating',
  'Relationships',
  'Texting',
  'First dates',
  'Exes',
  'Friendships',
  'Marriage',
  'Social media',
  'Family',
  'Unhinged situations',
];

export const SCENARIO_TONES: ScenarioTone[] = [
  'Funny',
  'Relatable',
  'Awkward',
  'Unhinged',
  'Serious',
  'Wholesome',
  'Controversial',
];

export const PLAYER_LEVELS: PlayerLevel[] = [
  { level: 1, title: 'Newbie', minXp: 0, maxXp: 150, accent: '#9CA3AF' },
  { level: 2, title: 'Curious Observer', minXp: 150, maxXp: 350, accent: '#38BDF8' },
  { level: 3, title: 'Red Flag Rookie', minXp: 350, maxXp: 650, accent: '#FF4757' },
  { level: 4, title: 'Green Flag Expert', minXp: 650, maxXp: 1100, accent: '#2ED573' },
  { level: 5, title: 'Drama Specialist', minXp: 1100, maxXp: 1700, accent: '#FBBF24' },
  { level: 6, title: 'Relationship Detective', minXp: 1700, maxXp: 2500, accent: '#A78BFA' },
  { level: 7, title: 'Chaos Controller', minXp: 2500, maxXp: 3600, accent: '#8B5CF6' },
  { level: 8, title: 'Certified Legend', minXp: 3600, maxXp: null, accent: '#F472B6' },
];

export const XP_REWARDS = {
  dailyVote: 30,
  dailyCompleteBonus: 75,
  unhingedVote: 20,
  hotTakeVote: 20,
  datingVote: 20,
  roomPlayed: 40,
  roomRoundVote: 15,
  approvedSubmission: 100,
} as const;

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'red_spotter',
    name: 'Professional Red Flag Spotter',
    description: 'Spot 10 walking warning signs.',
    emoji: '🚩',
    xpReward: 50,
    goal: 10,
    metric: 'redVotes',
  },
  {
    id: 'green_detector',
    name: 'Green Flag Detector',
    description: 'Appreciate 10 wholesome green flags.',
    emoji: '💚',
    xpReward: 50,
    goal: 10,
    metric: 'greenVotes',
  },
  {
    id: 'disaster_expert',
    name: 'Walking Disaster Expert',
    description: 'Call out 10 absolute trainwrecks.',
    emoji: '💀',
    xpReward: 60,
    goal: 10,
    metric: 'disasterVotes',
  },
  {
    id: 'certified_delulu',
    name: 'Certified Delulu',
    description: 'Disagree with the community majority 5 times.',
    emoji: '🤡',
    xpReward: 75,
    goal: 5,
    metric: 'contrarianCount',
  },
  {
    id: 'the_contrarian',
    name: 'The Contrarian',
    description: 'Stand alone against the hive mind 15 times.',
    emoji: '🪞',
    xpReward: 120,
    goal: 15,
    metric: 'contrarianCount',
  },
  {
    id: 'unhinged_legend',
    name: 'Unhinged Legend',
    description: 'Survive 10 rounds in Unhinged Mode.',
    emoji: '🌪️',
    xpReward: 80,
    goal: 10,
    metric: 'unhingedPlayed',
  },
  {
    id: 'daily_addict',
    name: 'Daily Drama Addict',
    description: 'Complete all 5 Daily Drama scenarios on 3 days.',
    emoji: '🍿',
    xpReward: 100,
    goal: 3,
    metric: 'dailyCompletedDays',
  },
  {
    id: 'hot_take_menace',
    name: 'Hot Take Menace',
    description: 'Drop your verdict on 10 Hot Takes.',
    emoji: '🔥',
    xpReward: 60,
    goal: 10,
    metric: 'hotTakesVoted',
  },
  {
    id: 'social_butterfly',
    name: 'Group Chat Menace',
    description: 'Play 3 Friend Group Battle rooms.',
    emoji: '🎉',
    xpReward: 90,
    goal: 3,
    metric: 'roomsPlayed',
  },
  {
    id: 'streak_3',
    name: '3-Day Drama Streak',
    description: 'Check in and judge 3 days in a row.',
    emoji: '⚡',
    xpReward: 60,
    goal: 3,
    metric: 'longestStreak',
  },
  {
    id: 'streak_7',
    name: '7-Day Certified Judge',
    description: 'Keep your judging streak alive for a full week.',
    emoji: '👑',
    xpReward: 150,
    goal: 7,
    metric: 'longestStreak',
  },
];

export const REACTION_META: Array<{
  key: ReactionKey;
  label: string;
  emoji: string;
}> = [
  { key: 'cooked', label: 'COOKED', emoji: '💀' },
  { key: 'valid', label: 'VALID', emoji: '🗿' },
  { key: 'delulu', label: 'DELULU', emoji: '🤡' },
  { key: 'green', label: 'GREEN FLAG', emoji: '💚' },
  { key: 'help', label: 'SEEK HELP', emoji: '🚩' },
];

export const PROFILE_THEMES: Array<{
  id: ProfileThemeId;
  name: string;
  unlockLevel: number;
  swatch: string;
  ringClass: string;
  badgeText: string;
}> = [
  {
    id: 'obsidian',
    name: 'Obsidian Classic',
    unlockLevel: 1,
    swatch: 'linear-gradient(135deg, #27273a, #111116)',
    ringClass: 'ring-white/20',
    badgeText: 'Free',
  },
  {
    id: 'crimson',
    name: 'Red Flag Aura',
    unlockLevel: 2,
    swatch: 'linear-gradient(135deg, #FF4757, #991B1B)',
    ringClass: 'ring-[#FF4757]',
    badgeText: 'Lv 2',
  },
  {
    id: 'emerald',
    name: 'Green Flag Energy',
    unlockLevel: 4,
    swatch: 'linear-gradient(135deg, #2ED573, #065F46)',
    ringClass: 'ring-[#2ED573]',
    badgeText: 'Lv 4',
  },
  {
    id: 'chaos',
    name: 'Disaster Void',
    unlockLevel: 6,
    swatch: 'linear-gradient(135deg, #8B5CF6, #EC4899)',
    ringClass: 'ring-[#8B5CF6]',
    badgeText: 'Lv 6',
  },
];

export const getLevelForXp = (xp: number): PlayerLevel => {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = PLAYER_LEVELS[0]!;
  for (const level of PLAYER_LEVELS) {
    if (safeXp >= level.minXp) {
      current = level;
    } else {
      break;
    }
  }
  return current;
};

export const getXpProgressPercent = (xp: number): number => {
  const level = getLevelForXp(xp);
  if (level.maxXp === null) return 100;
  const span = level.maxXp - level.minXp;
  if (span <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round(((xp - level.minXp) / span) * 100)));
};

export const getUtcDayKey = (nowMs: number = Date.now()): string => {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const getUtcWeekKey = (nowMs: number = Date.now()): string => {
  const d = new Date(nowMs);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

export const getUtcMonthKey = (nowMs: number = Date.now()): string => {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const getPreviousDayKey = (dayKey: string): string => {
  const parts = dayKey.split('-').map((p) => Number.parseInt(p, 10));
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return getUtcDayKey(dt.getTime());
};

export const computeNextStreak = (
  lastActiveDay: string | null,
  currentStreak: number,
  todayKey: string
): number => {
  if (!lastActiveDay) return 1;
  if (lastActiveDay === todayKey) return Math.max(1, currentStreak);
  const yesterday = getPreviousDayKey(todayKey);
  if (lastActiveDay === yesterday) return Math.max(1, currentStreak) + 1;
  return 1;
};

export const calculatePercentages = <K extends string>(
  options: readonly K[],
  counts: Record<string, number>
): { percentages: Record<string, number>; total: number; majorityOption: K | null } => {
  let total = 0;
  for (const opt of options) {
    const val = counts[opt] ?? 0;
    total += val > 0 ? val : 0;
  }

  const percentages: Record<string, number> = {};
  if (total === 0) {
    for (const opt of options) {
      percentages[opt] = 0;
    }
    return { percentages, total: 0, majorityOption: null };
  }

  // Largest remainder method so percentages always sum cleanly to 100
  const remainders: Array<{ opt: K; rem: number; floorVal: number }> = [];
  let sumFloor = 0;
  for (const opt of options) {
    const raw = ((counts[opt] ?? 0) / total) * 100;
    const floorVal = Math.floor(raw);
    sumFloor += floorVal;
    remainders.push({ opt, rem: raw - floorVal, floorVal });
    percentages[opt] = floorVal;
  }

  let left = 100 - sumFloor;
  remainders.sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remainders.length && left > 0; i++) {
    const item = remainders[i];
    if (item) {
      percentages[item.opt] = (percentages[item.opt] ?? 0) + 1;
      left--;
    }
  }

  let majorityOption: K | null = null;
  let bestCount = -1;
  for (const opt of options) {
    const val = counts[opt] ?? 0;
    if (val > bestCount) {
      bestCount = val;
      majorityOption = opt;
    }
  }

  return { percentages, total, majorityOption: bestCount > 0 ? majorityOption : null };
};

export const hashString = (input: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

export const selectDailyScenarios = (
  pool: readonly Scenario[],
  dayKey: string,
  count: number = 5
): Scenario[] => {
  const candidates = pool.filter((s) => s.mode === 'standard' || s.mode === 'unhinged');
  if (candidates.length <= count) return [...candidates];

  const featured = candidates.filter((s) => s.featured);
  const rest = candidates.filter((s) => !s.featured);

  const ranked = [...rest].sort((a, b) => {
    const ha = hashString(`${dayKey}:${a.id}`);
    const hb = hashString(`${dayKey}:${b.id}`);
    return ha - hb;
  });

  const combined: Scenario[] = [];
  for (const item of featured) {
    if (combined.length < count) combined.push(item);
  }
  for (const item of ranked) {
    if (combined.length >= count) break;
    combined.push(item);
  }
  return combined;
};

export const evaluateNewAchievements = (
  profile: Omit<PlayerProfile, 'level' | 'unlockedAchievements'> & {
    unlockedAchievements: readonly AchievementId[];
  }
): AchievementDef[] => {
  const unlockedSet = new Set(profile.unlockedAchievements);
  const newlyUnlocked: AchievementDef[] = [];

  for (const def of ACHIEVEMENTS) {
    if (unlockedSet.has(def.id)) continue;
    const value = getAchievementProgressValue(profile, def);
    if (value >= def.goal) {
      newlyUnlocked.push(def);
    }
  }

  return newlyUnlocked;
};

export const getAchievementProgressValue = (
  profile: Pick<
    PlayerProfile,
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
    | 'totalVotes'
  >,
  def: AchievementDef
): number => {
  switch (def.metric) {
    case 'redVotes':
      return profile.redVotes;
    case 'greenVotes':
      return profile.greenVotes;
    case 'disasterVotes':
      return profile.disasterVotes;
    case 'unhingedPlayed':
      return profile.unhingedPlayed;
    case 'contrarianCount':
      return profile.contrarianCount;
    case 'dailyCompletedDays':
      return profile.dailyCompletedDays;
    case 'hotTakesVoted':
      return profile.hotTakesVoted;
    case 'commentsPosted':
      return profile.commentsPosted;
    case 'roomsPlayed':
      return profile.roomsPlayed;
    case 'longestStreak':
      return profile.longestStreak;
    case 'totalVotes':
      return profile.totalVotes;
  }
};

const ANON_ADJ = [
  'Cooked',
  'Delulu',
  'Chaotic',
  'Valid',
  'Spicy',
  'Lowkey',
  'Unhinged',
  'Bold',
  'Sharp',
  'Chill',
  'Vibe',
  'Blunt',
];

const ANON_NOUN = [
  'Judge',
  'Detective',
  'Bestie',
  'Owl',
  'Goblin',
  'Icon',
  'Critic',
  'Witness',
  'Jury',
  'Ghost',
  'Fox',
  'Skeptical',
];

export const generateAnonHandle = (seed: string): string => {
  const h = hashString(`flagdd-handle:${seed}`);
  const adj = ANON_ADJ[h % ANON_ADJ.length] ?? 'Spicy';
  const noun = ANON_NOUN[(h >>> 8) % ANON_NOUN.length] ?? 'Judge';
  const num = (h % 900) + 100;
  return `${adj}${noun}#${num}`;
};

const BLOCKED_TERMS = [
  'kys',
  'kill yourself',
  'doxx',
  'slur',
  'rape',
  'nazi',
  'faggot',
  'nigger',
  'retard',
];

export const sanitizeText = (raw: string, maxLen: number): string => {
  return raw
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
};

export const checkContentSafety = (
  text: string
): { ok: true } | { ok: false; reason: string } => {
  const lower = text.toLowerCase();
  for (const term of BLOCKED_TERMS) {
    if (lower.includes(term)) {
      return {
        ok: false,
        reason: 'Please keep debates playful and avoid harmful or abusive language.',
      };
    }
  }
  if (/(.)\1{7,}/.test(text)) {
    return {
      ok: false,
      reason: 'Too many repeated characters — spice it up a little!',
    };
  }
  if (/https?:\/\/\S+/i.test(text)) {
    return {
      ok: false,
      reason: 'Links are disabled in comments to keep the arena spam-free.',
    };
  }
  return { ok: true };
};

export const sortComments = (
  comments: readonly DebateComment[],
  sort: CommentSort
): DebateComment[] => {
  const visible = comments.filter((c) => !c.removed);
  return [...visible].sort((a, b) => {
    const scoreA = a.upvotes - a.downvotes;
    const scoreB = b.upvotes - b.downvotes;
    const reactA =
      a.reactions.cooked +
      a.reactions.valid +
      a.reactions.delulu +
      a.reactions.green +
      a.reactions.help;
    const reactB =
      b.reactions.cooked +
      b.reactions.valid +
      b.reactions.delulu +
      b.reactions.green +
      b.reactions.help;

    if (sort === 'newest') return b.createdAt - a.createdAt;
    if (sort === 'top') return scoreB - scoreA || reactB - reactA;
    if (sort === 'controversial') {
      const totalA = a.upvotes + a.downvotes;
      const totalB = b.upvotes + b.downvotes;
      const balA = totalA > 0 ? Math.min(a.upvotes, a.downvotes) / totalA : 0;
      const balB = totalB > 0 ? Math.min(b.upvotes, b.downvotes) / totalB : 0;
      return balB * totalB - balA * totalA || totalB - totalA;
    }
    // trending: balance score, reactions, and recency
    const ageHoursA = Math.max(0.5, (Date.now() - a.createdAt) / 3600000);
    const ageHoursB = Math.max(0.5, (Date.now() - b.createdAt) / 3600000);
    const hotA = (scoreA + reactA * 0.7 + 1) / Math.pow(ageHoursA + 2, 0.7);
    const hotB = (scoreB + reactB * 0.7 + 1) / Math.pow(ageHoursB + 2, 0.7);
    return hotB - hotA;
  });
};

export const generateRoomCode = (seed?: string): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const source = seed ? hashString(seed) : Math.floor(Math.random() * 1000000000);
  let state = source || 987654321;
  for (let i = 0; i < 6; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const ch = chars[state % chars.length] ?? 'X';
    out += ch;
  }
  return out;
};

export const formatRelativeTime = (timestampMs: number): string => {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return `${Math.floor(diffSec / 86400)}d`;
};

export const formatNumber = (n: number): string => {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 10000) return `${(n / 1000).toFixed(1)}K`;
  return n.toLocaleString();
};

export const isVoteOption = (v: unknown): v is VoteOption =>
  v === 'red' || v === 'green' || v === 'disaster';

export const isHotTakeOption = (v: unknown): v is HotTakeOption =>
  v === 'agree' || v === 'disagree' || v === 'depends';

export const isDateOption = (v: unknown): v is DateOption =>
  v === 'date' || v === 'pass' || v === 'plot';

export const isReactionKey = (v: unknown): v is ReactionKey =>
  v === 'cooked' || v === 'valid' || v === 'delulu' || v === 'green' || v === 'help';

export const isScenarioCategory = (v: unknown): v is ScenarioCategory => {
  if (typeof v !== 'string') return false;
  return SCENARIO_CATEGORIES.some((c) => c === v);
};

export const isScenarioTone = (v: unknown): v is ScenarioTone => {
  if (typeof v !== 'string') return false;
  return SCENARIO_TONES.some((t) => t === v);
};

export const isModerationStatus = (v: unknown): v is ModerationStatus =>
  v === 'pending' ||
  v === 'approved' ||
  v === 'rejected' ||
  v === 'featured' ||
  v === 'archived';

export const isProfileThemeId = (v: unknown): v is ProfileThemeId =>
  v === 'obsidian' || v === 'crimson' || v === 'emerald' || v === 'chaos';

export const getOptionLabel = (option: string): string => {
  switch (option) {
    case 'red':
      return 'RED FLAG';
    case 'green':
      return 'GREEN FLAG';
    case 'disaster':
      return 'WALKING DISASTER';
    case 'agree':
      return 'AGREE';
    case 'disagree':
      return 'DISAGREE';
    case 'depends':
      return 'DEPENDS';
    case 'date':
      return 'DATE THEM';
    case 'pass':
      return 'HARD PASS';
    case 'plot':
      return 'FOR THE PLOT';
    default:
      return option.toUpperCase();
  }
};

export const getOptionEmoji = (option: string): string => {
  switch (option) {
    case 'red':
      return '🚩';
    case 'green':
      return '💚';
    case 'disaster':
      return '💀';
    case 'agree':
      return '🔥';
    case 'disagree':
      return '🧊';
    case 'depends':
      return '⚖️';
    case 'date':
      return '💘';
    case 'pass':
      return '🏃';
    case 'plot':
      return '🎬';
    default:
      return '❓';
  }
};
