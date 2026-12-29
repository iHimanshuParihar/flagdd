import { reddit } from '@devvit/web/server';
import { getUtcDayKey, selectDailyScenarios } from '../../shared/gameLogic';
import { SEED_SCENARIOS } from '../../shared/scenarios';

export const createPost = async () => {
  const dayKey = getUtcDayKey();
  const daily = selectDailyScenarios(SEED_SCENARIOS, dayKey, 5);
  const featured = daily[0];

  return await reddit.submitCustomPost({
    title: featured
      ? `FLAGDD 🚩 ${featured.title} — Red Flag, Green Flag, or Walking Disaster?`
      : 'FLAGDD 🚩 Red Flag, Green Flag, or Walking Disaster?',
    postData: {
      dayKey,
      featuredTitle: featured?.title ?? 'The 47-Day Ex Streak',
      featuredTeaser:
        featured?.description.slice(0, 150) ??
        'Judge today’s 5 relationship scenarios & see who the community thinks is cooked.',
    },
  });
};
