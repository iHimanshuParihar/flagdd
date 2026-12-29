const cleanScope = (subredditName: string): string => {
  const trimmed = subredditName.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed.replace(/[^a-z0-9_]/g, '_') : 'global';
};

export const keys = {
  player: (scope: string, userId: string) => `flagdd:${cleanScope(scope)}:player:${userId}`,
  dailyActive: (scope: string, dayKey: string) => `flagdd:${cleanScope(scope)}:dau:${dayKey}`,
  analytics: (scope: string) => `flagdd:${cleanScope(scope)}:analytics`,

  // Votes
  voteCounts: (scope: string, scenarioId: string) =>
    `flagdd:${cleanScope(scope)}:votes:${scenarioId}:counts`,
  voteUsers: (scope: string, scenarioId: string) =>
    `flagdd:${cleanScope(scope)}:votes:${scenarioId}:users`,

  // Debates
  commentsList: (scope: string, scenarioId: string) =>
    `flagdd:${cleanScope(scope)}:comments:${scenarioId}:index`,
  commentData: (scope: string, commentId: string) =>
    `flagdd:${cleanScope(scope)}:comment:${commentId}:data`,
  commentVotes: (scope: string, commentId: string) =>
    `flagdd:${cleanScope(scope)}:comment:${commentId}:votes`,
  commentReactions: (scope: string, commentId: string, key: string) =>
    `flagdd:${cleanScope(scope)}:comment:${commentId}:rx:${key}`,
  commentRate: (scope: string, userId: string) =>
    `flagdd:${cleanScope(scope)}:rate:comment:${userId}`,
  reportedComments: (scope: string) =>
    `flagdd:${cleanScope(scope)}:mod:reported_comments`,

  // Leaderboards
  lbXp: (scope: string, periodKey: string) =>
    `flagdd:${cleanScope(scope)}:lb:xp:${periodKey}`,
  lbStreak: (scope: string) => `flagdd:${cleanScope(scope)}:lb:streak`,
  lbAccuracy: (scope: string) => `flagdd:${cleanScope(scope)}:lb:accuracy`,
  lbActive: (scope: string) => `flagdd:${cleanScope(scope)}:lb:active`,
  lbScenarios: (scope: string) => `flagdd:${cleanScope(scope)}:lb:scenarios`,

  // Rooms
  room: (scope: string, code: string) =>
    `flagdd:${cleanScope(scope)}:room:${code.toUpperCase()}`,

  // Submissions & Community Scenarios
  submission: (scope: string, subId: string) =>
    `flagdd:${cleanScope(scope)}:sub:${subId}`,
  submissionsIndex: (scope: string) => `flagdd:${cleanScope(scope)}:subs:index`,
  userSubmissions: (scope: string, userId: string) =>
    `flagdd:${cleanScope(scope)}:subs:user:${userId}`,
  communityScenarios: (scope: string) =>
    `flagdd:${cleanScope(scope)}:scenarios:community`,
};
