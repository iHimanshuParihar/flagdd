import { redis } from '@devvit/web/server';
import {
  XP_REWARDS,
  calculatePercentages,
  getUtcDayKey,
  isDateOption,
  isHotTakeOption,
  isVoteOption,
  selectDailyScenarios,
} from '../../shared/gameLogic';
import { SEED_SCENARIOS } from '../../shared/scenarios';
import type { AchievementDef, PlayerProfile, Scenario, VoteStats } from '../../shared/types';
import { keys } from '../storage/keys';
import { mutatePlayer } from './playerService';
import { getCommunityScenarios } from './submissionService';

const STANDARD_OPTIONS = ['red', 'green', 'disaster'] as const;
const HOTTAKE_OPTIONS = ['agree', 'disagree', 'depends'] as const;
const DATING_OPTIONS = ['date', 'pass', 'plot'] as const;

export type VoteKind = 'daily' | 'standard' | 'unhinged' | 'hottake' | 'dating';

export const getOptionsForKind = (kind: VoteKind): readonly string[] => {
  if (kind === 'hottake') return HOTTAKE_OPTIONS;
  if (kind === 'dating') return DATING_OPTIONS;
  return STANDARD_OPTIONS;
};

export const isValidOptionForKind = (kind: VoteKind, option: string): boolean => {
  if (kind === 'hottake') return isHotTakeOption(option);
  if (kind === 'dating') return isDateOption(option);
  return isVoteOption(option);
};

export const getAllScenarios = async (scope: string): Promise<Scenario[]> => {
  const community = await getCommunityScenarios(scope);
  return [...community, ...SEED_SCENARIOS];
};

export const getDailyScenariosForScope = async (
  scope: string,
  dayKey: string = getUtcDayKey()
): Promise<{ scenarios: Scenario[]; communityCount: number }> => {
  const community = await getCommunityScenarios(scope);
  const pool = [...community, ...SEED_SCENARIOS];
  return {
    scenarios: selectDailyScenarios(pool, dayKey, 5),
    communityCount: community.length,
  };
};

export const getVoteStats = async (
  scope: string,
  scenarioId: string,
  userId: string,
  kind: VoteKind
): Promise<VoteStats> => {
  const options = getOptionsForKind(kind);
  const [rawCounts, userVote] = await Promise.all([
    redis.hGetAll(keys.voteCounts(scope, scenarioId)),
    redis.hGet(keys.voteUsers(scope, scenarioId), userId),
  ]);

  const counts: Record<string, number> = {};
  for (const opt of options) {
    const val = rawCounts[opt];
    const parsed = val ? Number.parseInt(val, 10) : 0;
    counts[opt] = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  const { percentages, total, majorityOption } = calculatePercentages(options, counts);
  const voted = userVote ?? null;
  const matchedMajority =
    voted !== null && majorityOption !== null ? voted === majorityOption : null;

  return {
    scenarioId,
    counts,
    percentages,
    total,
    majorityOption,
    userVote: voted,
    matchedMajority,
  };
};

export const getVotesMap = async (
  scope: string,
  scenarioIds: readonly string[],
  userId: string,
  kind: VoteKind
): Promise<Record<string, VoteStats>> => {
  const results = await Promise.all(
    scenarioIds.map((id) => getVoteStats(scope, id, userId, kind))
  );
  const map: Record<string, VoteStats> = {};
  for (const stat of results) {
    map[stat.scenarioId] = stat;
  }
  return map;
};

export const submitVote = async (
  scope: string,
  userId: string,
  username: string,
  scenarioId: string,
  option: string,
  kind: VoteKind
): Promise<{
  stats: VoteStats;
  xpEarned: number;
  bonusXp: number;
  dailyCompletedNow: boolean;
  player: PlayerProfile;
  newAchievements: AchievementDef[];
  alreadyVoted: boolean;
}> => {
  const userKey = keys.voteUsers(scope, scenarioId);
  const countsKey = keys.voteCounts(scope, scenarioId);
  const existingVote = await redis.hGet(userKey, userId);

  if (existingVote) {
    const stats = await getVoteStats(scope, scenarioId, userId, kind);
    const { player, newAchievements } = await mutatePlayer(scope, userId, username, (p) => ({
      next: p,
      xpDelta: 0,
      touchActive: false,
    }));
    return {
      stats,
      xpEarned: 0,
      bonusXp: 0,
      dailyCompletedNow: false,
      player,
      newAchievements,
      alreadyVoted: true,
    };
  }

  // Record vote atomically before reading stats
  await Promise.all([
    redis.hSet(userKey, { [userId]: option }),
    redis.hIncrBy(countsKey, option, 1),
    redis.hIncrBy(keys.analytics(scope), 'totalVotes', 1),
  ]);

  const stats = await getVoteStats(scope, scenarioId, userId, kind);

  const dayKey = getUtcDayKey();
  let dailyCompletedNow = false;
  let bonusXp = 0;

  if (kind === 'daily') {
    const { scenarios } = await getDailyScenariosForScope(scope, dayKey);
    const votesMap = await getVotesMap(
      scope,
      scenarios.map((s) => s.id),
      userId,
      'daily'
    );
    const completedCount = Object.values(votesMap).filter((v) => v.userVote !== null).length;
    if (completedCount >= scenarios.length) {
      dailyCompletedNow = true;
    }
  }

  const baseXp =
    kind === 'daily'
      ? XP_REWARDS.dailyVote
      : kind === 'unhinged'
        ? XP_REWARDS.unhingedVote
        : kind === 'hottake'
          ? XP_REWARDS.hotTakeVote
          : kind === 'dating'
            ? XP_REWARDS.datingVote
            : XP_REWARDS.dailyVote;

  // Only count majority/contrarian once at least 2 total votes exist
  const hasComparison = stats.total >= 2 && stats.majorityOption !== null;
  const matched = hasComparison && option === stats.majorityOption;
  const contrarian = hasComparison && option !== stats.majorityOption;

  const { player, newAchievements } = await mutatePlayer(scope, userId, username, (p) => {
    const claimDailyBonus = dailyCompletedNow && p.lastDailyCompleteDay !== dayKey;
    if (claimDailyBonus) {
      bonusXp = XP_REWARDS.dailyCompleteBonus;
    } else {
      dailyCompletedNow = false;
    }

    const totalGain = baseXp + bonusXp;
    const next = {
      ...p,
      xp: p.xp + totalGain,
      totalVotes: p.totalVotes + 1,
      scenariosCompleted: p.scenariosCompleted + 1,
      redVotes: p.redVotes + (option === 'red' ? 1 : 0),
      greenVotes: p.greenVotes + (option === 'green' ? 1 : 0),
      disasterVotes: p.disasterVotes + (option === 'disaster' ? 1 : 0),
      unhingedPlayed: p.unhingedPlayed + (kind === 'unhinged' ? 1 : 0),
      hotTakesVoted: p.hotTakesVoted + (kind === 'hottake' ? 1 : 0),
      datingVoted: p.datingVoted + (kind === 'dating' ? 1 : 0),
      majorityMatches: p.majorityMatches + (matched ? 1 : 0),
      contrarianCount: p.contrarianCount + (contrarian ? 1 : 0),
      dailyCompletedDays: p.dailyCompletedDays + (claimDailyBonus ? 1 : 0),
      lastDailyCompleteDay: claimDailyBonus ? dayKey : p.lastDailyCompleteDay,
    };

    return { next, xpDelta: totalGain, touchActive: true };
  });

  return {
    stats: { ...stats, votedAt: Date.now() },
    xpEarned: baseXp,
    bonusXp,
    dailyCompletedNow,
    player,
    newAchievements,
    alreadyVoted: false,
  };
};
