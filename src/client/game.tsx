import './index.css';

import type { ReactNode } from 'react';
import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type {
  BootstrapResponse,
  PreferencesResponse,
  VoteResponse,
} from '../shared/api';
import { formatNumber } from '../shared/gameLogic';
import type {
  AchievementDef,
  AnalyticsSnapshot,
  GameScreen,
  HotTake,
  PlayerProfile,
  ProfileThemeId,
  Scenario,
  VoteOption,
  VoteStats,
} from '../shared/types';
import { ConfettiBurst, LoadingSkeleton } from './components/Feedback';
import {
  BrandFlagIcon,
  FlameIcon,
  HomeIcon,
  MoonIcon,
  PlusCircleIcon,
  SunIcon,
  TrophyIcon,
  UserIcon,
} from './components/Icons';
import { apiGet, apiPost, notify } from './lib/api';
import { AchievementsScreen } from './screens/AchievementsScreen';
import { BattleRoomScreen } from './screens/BattleRoomScreen';
import { DailyDramaScreen } from './screens/DailyDramaScreen';
import { DatingScreen } from './screens/DatingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { HotTakeScreen } from './screens/HotTakeScreen';
import { LeaderboardsScreen } from './screens/LeaderboardsScreen';
import { ModQueueScreen } from './screens/ModQueueScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { RulesScreen } from './screens/RulesScreen';
import { SubmitScenarioScreen } from './screens/SubmitScenarioScreen';
import { UnhingedScreen } from './screens/UnhingedScreen';

type XpToast = {
  id: number;
  label: string;
};

const NAV_ITEMS: Array<{
  key: GameScreen;
  label: string;
  renderIcon: (active: boolean) => ReactNode;
}> = [
  { key: 'home', label: 'Play', renderIcon: () => <HomeIcon size={19} /> },
  { key: 'leaderboards', label: 'Ranks', renderIcon: () => <TrophyIcon size={19} /> },
  { key: 'submit', label: 'Submit', renderIcon: () => <PlusCircleIcon size={19} /> },
  { key: 'profile', label: 'Profile', renderIcon: () => <UserIcon size={19} /> },
];

export const App = () => {
  const [screen, setScreen] = useState<GameScreen>('home');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uiMode, setUiMode] = useState<'dark' | 'light'>('dark');

  const [subredditName, setSubredditName] = useState('flagdd');
  const [dayKey, setDayKey] = useState('');
  const [isModerator, setIsModerator] = useState(false);
  const [pendingModCount, setPendingModCount] = useState(0);
  const [communityCount, setCommunityCount] = useState(0);
  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [dailyScenarios, setDailyScenarios] = useState<Scenario[]>([]);
  const [dailyVotes, setDailyVotes] = useState<Record<string, VoteStats>>({});
  const [dailyIndex, setDailyIndex] = useState(0);
  const [hotTakeOfDay, setHotTakeOfDay] = useState<HotTake | null>(null);
  const [hotTakeVote, setHotTakeVote] = useState<VoteStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot>({
    totalVotes: 0,
    totalComments: 0,
    totalRooms: 0,
    totalSubmissions: 0,
    approvedSubmissions: 0,
    dailyActiveCount: 0,
  });

  const [submittingVote, setSubmittingVote] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [xpToast, setXpToast] = useState<XpToast | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', uiMode);
  }, [uiMode]);

  const showXpFeedback = useCallback(
    (xpEarned: number, newAchievements: AchievementDef[], celebrate: boolean) => {
      if (xpEarned > 0) {
        const id = Date.now();
        setXpToast({ id, label: `+${xpEarned} XP` });
        window.setTimeout(() => {
          setXpToast((curr) => (curr?.id === id ? null : curr));
        }, 1900);
      }
      if (newAchievements.length > 0) {
        const first = newAchievements[0];
        if (first) {
          notify(`Badge Unlocked: ${first.emoji} ${first.name} (+${first.xpReward} XP)!`, 'success');
        }
        setConfettiKey((k) => k + 1);
      } else if (celebrate) {
        setConfettiKey((k) => k + 1);
      }
    },
    []
  );

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const res = await apiGet<BootstrapResponse>('/api/bootstrap');
    if (!res.ok) {
      setLoadError(res.error);
      setLoading(false);
      return;
    }
    setSubredditName(res.subredditName);
    setDayKey(res.dayKey);
    setIsModerator(res.isModerator);
    setPendingModCount(res.pendingModCount);
    setCommunityCount(res.communityCount);
    setPlayer(res.player);
    setDailyScenarios(res.dailyScenarios);
    setDailyVotes(res.dailyVotes);
    setHotTakeOfDay(res.hotTakeOfDay);
    setHotTakeVote(res.hotTakeVote);
    setAnalytics(res.analytics);
    setLoading(false);
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const handlePlayerUpdate = useCallback(
    (updated: PlayerProfile, xpEarned: number, newAchievements: AchievementDef[]) => {
      setPlayer(updated);
      showXpFeedback(xpEarned, newAchievements, newAchievements.length > 0);
    },
    [showXpFeedback]
  );

  const handleDailyVote = useCallback(
    async (scenarioId: string, option: VoteOption) => {
      if (submittingVote) return;
      setSubmittingVote(true);
      const res = await apiPost<VoteResponse>('/api/vote', {
        scenarioId,
        option,
        kind: 'daily',
      });
      setSubmittingVote(false);
      if (!res.ok) {
        notify(res.error);
        return;
      }
      setDailyVotes((prev) => ({ ...prev, [scenarioId]: res.stats }));
      setPlayer(res.player);
      if (!res.alreadyVoted) {
        setAnalytics((a) => ({ ...a, totalVotes: a.totalVotes + 1 }));
        const totalGain = res.xpEarned + res.bonusXp;
        showXpFeedback(totalGain, res.newAchievements, res.dailyCompletedNow);
        if (res.dailyCompletedNow) {
          notify('All 5 Daily Drama scenarios done! +75 Bonus XP 🎉', 'success');
        }
      }
    },
    [submittingVote, showXpFeedback]
  );

  const handleSelectTheme = async (theme: ProfileThemeId) => {
    const res = await apiPost<PreferencesResponse>('/api/player/preferences', {
      selectedTheme: theme,
    });
    if (res.ok) {
      setPlayer(res.player);
      notify('Frame equipped!', 'success');
    }
  };

  const handleToggleAnon = async () => {
    if (!player) return;
    const res = await apiPost<PreferencesResponse>('/api/player/preferences', {
      preferAnon: !player.preferAnon,
    });
    if (res.ok) {
      setPlayer(res.player);
      notify(
        res.player.preferAnon
          ? `Leaderboard alias ON (${res.player.anonHandle})`
          : `Leaderboard showing u/${res.player.username}`
      );
    }
  };

  const dailyCompletedCount = dailyScenarios.filter(
    (s) => Boolean(dailyVotes[s.id]?.userVote)
  ).length;

  const activeNavTab: GameScreen =
    screen === 'daily' ||
    screen === 'unhinged' ||
    screen === 'battle' ||
    screen === 'hottake' ||
    screen === 'dating' ||
    screen === 'rules'
      ? 'home'
      : screen === 'achievements' || screen === 'mod'
        ? 'profile'
        : screen;

  return (
    <div className="min-h-screen w-full app-ambient text-main flex flex-col">
      <ConfettiBurst triggerKey={confettiKey} />

      {/* Floating XP Pill */}
      {xpToast ? (
        <div
          key={xpToast.id}
          className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-full bg-gradient-to-r from-[#FF4757] via-[#8B5CF6] to-[#2ED573] px-4 py-1.5 text-xs font-black text-white shadow-xl anim-pop"
        >
          {xpToast.label}
        </div>
      ) : null}

      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 glass-nav border-b">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setScreen('home')}
            className="cursor-pointer flex items-center gap-2 shrink-0"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FF4757] via-[#8B5CF6] to-[#2ED573] flex items-center justify-center text-white shadow-md shadow-[#8B5CF6]/25">
              <BrandFlagIcon size={17} />
            </div>
            <div className="text-left">
              <div className="text-base font-black tracking-tight leading-none">
                FLAG<span className="text-[#FF4757]">D</span>
                <span className="text-[#2ED573]">D</span>
              </div>
              <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-dim leading-tight">
                Red or Green?
              </div>
            </div>
          </button>

          {/* Desktop Inline Nav */}
          <nav className="hidden sm:flex items-center gap-1 surface-soft rounded-xl p-1">
            {NAV_ITEMS.map((item) => {
              const active = activeNavTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setScreen(item.key)}
                  className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                    active ? 'bg-[#8B5CF6] text-white' : 'text-sub hover:text-main'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right compact stats + theme toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            {player ? (
              <>
                <div className="hidden sm:inline-flex items-center gap-1 rounded-xl surface-soft px-2.5 py-1 text-[11px] font-black text-[#fbbf24] tabular-nums">
                  <FlameIcon size={13} />
                  {player.currentStreak}
                </div>
                <button
                  type="button"
                  onClick={() => setScreen('profile')}
                  className="cursor-pointer rounded-xl surface-soft px-2.5 py-1 text-[11px] font-black text-[#a78bfa] tabular-nums hover:brightness-110"
                >
                  {formatNumber(player.xp)} XP
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => setUiMode((m) => (m === 'dark' ? 'light' : 'dark'))}
              className="cursor-pointer w-8 h-8 rounded-xl surface-soft flex items-center justify-center text-sub hover:text-main transition-colors"
              aria-label="Toggle dark or light theme"
            >
              {uiMode === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-5 pb-28 sm:pb-12">
        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : loadError || !player || !hotTakeOfDay || !hotTakeVote ? (
          <div className="surface-card rounded-3xl p-8 text-center space-y-3">
            <div className="text-3xl">⚠️</div>
            <h2 className="text-lg font-black text-main">Could not load FLAGDD</h2>
            <p className="text-xs text-sub">{loadError ?? 'Please try again.'}</p>
            <button
              type="button"
              onClick={() => void bootstrap()}
              className="cursor-pointer rounded-xl bg-[#8B5CF6] px-5 py-2.5 text-xs font-black text-white"
            >
              Retry
            </button>
          </div>
        ) : screen === 'home' ? (
          <HomeScreen
            player={player}
            subredditName={subredditName}
            dailyScenarios={dailyScenarios}
            dailyVotes={dailyVotes}
            dailyCompletedCount={dailyCompletedCount}
            hotTakeOfDay={hotTakeOfDay}
            hotTakeVote={hotTakeVote}
            communityCount={communityCount}
            analytics={analytics}
            onNavigate={setScreen}
            onOpenDailyIndex={(idx) => {
              setDailyIndex(idx);
              setScreen('daily');
            }}
          />
        ) : screen === 'daily' ? (
          <DailyDramaScreen
            scenarios={dailyScenarios}
            votes={dailyVotes}
            currentIndex={dailyIndex}
            setCurrentIndex={setDailyIndex}
            dayKey={dayKey}
            submitting={submittingVote}
            onVote={(sid, opt) => void handleDailyVote(sid, opt)}
            onBack={() => setScreen('home')}
            onPlayerUpdate={handlePlayerUpdate}
          />
        ) : screen === 'unhinged' ? (
          <UnhingedScreen
            onBack={() => setScreen('home')}
            onPlayerUpdate={handlePlayerUpdate}
          />
        ) : screen === 'hottake' ? (
          <HotTakeScreen
            onBack={() => setScreen('home')}
            onPlayerUpdate={handlePlayerUpdate}
          />
        ) : screen === 'dating' ? (
          <DatingScreen
            onBack={() => setScreen('home')}
            onPlayerUpdate={handlePlayerUpdate}
          />
        ) : screen === 'battle' ? (
          <BattleRoomScreen
            currentUserId={player.id}
            onBack={() => setScreen('home')}
            onPlayerUpdate={handlePlayerUpdate}
          />
        ) : screen === 'leaderboards' ? (
          <LeaderboardsScreen subredditName={subredditName} />
        ) : screen === 'submit' ? (
          <SubmitScenarioScreen
            isModerator={isModerator}
            pendingModCount={pendingModCount}
            onOpenModQueue={() => setScreen('mod')}
          />
        ) : screen === 'profile' ? (
          <ProfileScreen
            player={player}
            isModerator={isModerator}
            pendingModCount={pendingModCount}
            uiMode={uiMode}
            onToggleUiMode={() => setUiMode((m) => (m === 'dark' ? 'light' : 'dark'))}
            onSelectTheme={(t) => void handleSelectTheme(t)}
            onToggleAnon={() => void handleToggleAnon()}
            onNavigate={setScreen}
          />
        ) : screen === 'achievements' ? (
          <AchievementsScreen player={player} onBack={() => setScreen('profile')} />
        ) : screen === 'mod' ? (
          <ModQueueScreen onBack={() => setScreen('profile')} />
        ) : (
          <RulesScreen onBack={() => setScreen('home')} />
        )}
      </main>

      {/* Floating Glass Pill Dock (Mobile) */}
      <nav className="sm:hidden fixed bottom-3 inset-x-4 z-40 pb-[env(safe-area-inset-bottom)]">
        <div className="floating-dock rounded-full h-[62px] max-w-sm mx-auto px-2 grid grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const active = activeNavTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setScreen(item.key)}
                className={`cursor-pointer relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all active:scale-90 ${
                  active
                    ? 'bg-gradient-to-r from-[#FF4757] to-[#8B5CF6] text-white shadow-md shadow-[#8B5CF6]/35'
                    : 'text-dim hover:text-main'
                }`}
              >
                {item.renderIcon(active)}
                <span className="text-[10px] font-black tracking-wide leading-none mt-0.5">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
