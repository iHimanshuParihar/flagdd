import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SCENARIO_CATEGORIES,
  calculatePercentages,
  checkContentSafety,
  computeNextStreak,
  evaluateNewAchievements,
  getLevelForXp,
  getXpProgressPercent,
  selectDailyScenarios,
} from './gameLogic.ts';
import { SEED_DATING_PROFILES, SEED_HOT_TAKES, SEED_SCENARIOS } from './scenarios.ts';

test('seed library contains 100+ unique scenarios covering all categories', () => {
  assert.ok(
    SEED_SCENARIOS.length >= 100,
    `Expected >= 100 scenarios, got ${SEED_SCENARIOS.length}`
  );
  const ids = new Set(SEED_SCENARIOS.map((s) => s.id));
  assert.equal(ids.size, SEED_SCENARIOS.length, 'Scenario IDs must be unique');

  const categories = new Set(SEED_SCENARIOS.map((s) => s.category));
  for (const cat of SCENARIO_CATEGORIES) {
    assert.ok(categories.has(cat), `Missing category: ${cat}`);
  }
  assert.ok(SEED_HOT_TAKES.length >= 15);
  assert.ok(SEED_DATING_PROFILES.length >= 12);
});

test('calculatePercentages always sums to 100 when votes exist', () => {
  const res = calculatePercentages(['red', 'green', 'disaster'] as const, {
    red: 1,
    green: 1,
    disaster: 1,
  });
  const sum =
    (res.percentages['red'] ?? 0) +
    (res.percentages['green'] ?? 0) +
    (res.percentages['disaster'] ?? 0);
  assert.equal(sum, 100);
  assert.equal(res.total, 3);

  const empty = calculatePercentages(['red', 'green', 'disaster'] as const, {});
  assert.equal(empty.total, 0);
  assert.equal(empty.majorityOption, null);
});

test('computeNextStreak handles same day, consecutive day, and missed day', () => {
  assert.equal(computeNextStreak(null, 0, '2026-12-25'), 1);
  assert.equal(computeNextStreak('2026-12-25', 4, '2026-12-25'), 4);
  assert.equal(computeNextStreak('2026-12-24', 4, '2026-12-25'), 5);
  assert.equal(computeNextStreak('2026-12-22', 9, '2026-12-25'), 1);
});

test('getLevelForXp and progress percent behave accurately', () => {
  assert.equal(getLevelForXp(0).level, 1);
  assert.equal(getLevelForXp(149).level, 1);
  assert.equal(getLevelForXp(150).level, 2);
  assert.equal(getLevelForXp(9999).level, 8);
  assert.equal(getXpProgressPercent(9999), 100);
});

test('selectDailyScenarios is deterministic per day and favors featured scenarios', () => {
  const a = selectDailyScenarios(SEED_SCENARIOS, '2026-12-25', 5);
  const b = selectDailyScenarios(SEED_SCENARIOS, '2026-12-25', 5);
  const c = selectDailyScenarios(SEED_SCENARIOS, '2026-12-26', 5);
  assert.equal(a.length, 5);
  assert.deepEqual(
    a.map((s) => s.id),
    b.map((s) => s.id)
  );
  assert.notDeepEqual(
    a.map((s) => s.id),
    c.map((s) => s.id)
  );
});

test('evaluateNewAchievements detects newly met goals without duplicates', () => {
  const unlocked = evaluateNewAchievements({
    id: 'u1',
    username: 'tester',
    anonHandle: 'SpicyJudge#101',
    preferAnon: true,
    xp: 200,
    totalVotes: 15,
    scenariosCompleted: 15,
    redVotes: 10,
    greenVotes: 2,
    disasterVotes: 3,
    unhingedPlayed: 1,
    hotTakesVoted: 0,
    datingVoted: 0,
    majorityMatches: 10,
    contrarianCount: 5,
    commentsPosted: 0,
    roomsPlayed: 0,
    dailyCompletedDays: 0,
    currentStreak: 3,
    longestStreak: 3,
    lastActiveDay: '2026-12-25',
    lastDailyCompleteDay: null,
    unlockedAchievements: ['red_spotter'],
    selectedTheme: 'obsidian',
    createdAt: 0,
  });
  const ids = unlocked.map((u) => u.id);
  assert.ok(!ids.includes('red_spotter'));
  assert.ok(ids.includes('certified_delulu'));
  assert.ok(ids.includes('streak_3'));
});

test('checkContentSafety blocks links and spammy repeats', () => {
  assert.equal(checkContentSafety('This is a hilarious red flag tbh').ok, true);
  assert.equal(checkContentSafety('check out https://spam.example').ok, false);
  assert.equal(checkContentSafety('NOOOOOOOOOOO way').ok, false);
});
