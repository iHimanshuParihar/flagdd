# FLAGDD — Red Flag or Green Flag?

> *"Everyone has an opinion. Everyone thinks they're right. The community decides who's cooked."*

**FLAGDD** is a daily multiplayer social judgment game built natively for Reddit using **Devvit Web** (React 19, Tailwind CSS 4, TypeScript, Hono, and Redis).

Players anonymously judge funny, awkward, relatable, wholesome, and controversial dating or relationship scenarios with one of three verdicts:

- **RED FLAG** — Something is seriously wrong.
- **GREEN FLAG** — Actually wholesome and healthy.
- **WALKING DISASTER** — Hilariously beyond saving.

After voting, players see live community voting breakdowns, compare their take against the majority, jump into structured debates, earn XP and badges, climb subreddit leaderboards, and battle friends in private rooms.

---

## Game Modes

- **Daily Drama (Primary Mode)** — 5 deterministic scenarios rotated every UTC day, with step navigation, keyboard shortcuts (`1`/`2`/`3` on desktop), live percentage bars, tug-of-war split bar, verdict quips, completion bonus (`+75 XP`), and shareable result cards.
- **Unhinged Mode** — Shuffled rapid-fire blitz deck with an optional 20-second instinct timer, combo counter, and debate access.
- **Hot Take Battle** — Controversial relationship statements voted as *Agree*, *Disagree*, or *Depends*, paired with an inline debate arena.
- **Would You Date Them?** — Fictional dating profile cards featuring green, red, and chaos traits voted as *Date Them*, *Hard Pass*, or *For the Plot*.
- **Friend Group Battle** — Private multiplayer rooms using a 6-character code (2-hour TTL), configurable rounds (`3` or `5`) and timers (`20s` / `30s` / `45s`), blind simultaneous voting, auto-reveal, and final podium standings.

## Social, Progression & Leaderboards

- **Debate Arena** — Debate takes are submitted as real Reddit comments created by the user (`reddit.submitComment` with `runAs: 'USER'` via Devvit User Actions `SUBMIT_COMMENT`) under their Reddit username, so all user-generated comments can be viewed, moderated, and reported directly on Reddit. Includes *Trending*, *Top*, *Spicy (Controversial)*, and *New* sorting, upvote/downvote toggles, and 5 reaction tags (*COOKED*, *VALID*, *DELULU*, *GREEN FLAG*, *SEEK HELP*).
- **XP, Levels & Streaks** — 8 levels (*Newbie* to *Certified Legend*), daily streaks (`3d` / `7d` / `14d` / `30d` milestones), and XP awarded for participation and contributions (never solely for agreeing with the majority).
- **11 Achievement Badges** — Tracked with live progress bars and bonus XP rewards (none require commenting).
- **Cosmetic Profile Frames** — Level-unlocked visual frames and light/dark theme toggle (strictly cosmetic, no pay-to-win).
- **Subreddit Leaderboards** — Scoped per subreddit across *XP* (Daily, Weekly, Monthly, All-Time), *Streak*, *Accuracy*, *Active*, and *Scenarios Played*.

## Content Library & Community Submissions

- **Seed Library** — 106 original scenarios across 10 categories (*Dating*, *Relationships*, *Texting*, *First dates*, *Exes*, *Friendships*, *Marriage*, *Social media*, *Family*, *Unhinged situations*), plus 18 Hot Takes and 14 Dating Profile templates.
- **Community Submissions** — Signed-in Reddit users can submit fictional scenarios directly from the **Submit** tab. Every submission is attributed to the author's Reddit account (`u/<username>`), enters a **pending** moderation queue, and is never auto-published.
- **Moderator Queue** — Subreddit moderators (verified server-side via `getModPermissionsForSubreddit`) can review analytics, edit/approve/feature/reject/archive submissions (`+100 XP` awarded to authors upon approval), and dismiss or remove reported comments.

---

## Setup & Moderator Usage

1. Install **FLAGDD** on your subreddit. On installation, the `onAppInstall` trigger automatically creates an initial Daily Drama custom post.
2. To create a new game post anytime, open the subreddit menu and select **"Create FLAGDD Daily Drama post"**.
3. Players tap the lightweight inline splash card (`splash.html`) to open the full interactive game (`game.html`).
4. Moderators can open the **Mod Queue** via **Submit → Mod Queue** or **Profile → Moderator Queue**.

---

## Safety, Privacy & Fair Play

- **Anonymous Voting & Duplicate Prevention** — Votes are keyed per Reddit user ID in Redis hashes (1 vote per scenario per user). Individual voting histories are never exposed publicly (except blind-round reveals inside an active Friend Group Battle room).
- **Server-Side Authority** — All vote counts, percentages, XP, streaks, achievements, and leaderboard scores are calculated exclusively on the server.
- **Debate Comments & User Actions** — Every debate take is posted as a real Reddit comment on the game post using `runAs: 'USER'` (`permissions.reddit.asUser: ["SUBMIT_COMMENT"]` in `devvit.json`). Commenting is completely optional and awards **no XP, achievements, streaks, or leaderboard points** — keeping progression strictly separate from posting Reddit comments. Every comment enforces length limits, an 8-second cooldown rate limit, link/spam blocking, and basic harmful-language filtering, links directly to its Reddit thread for native reporting and moderation, and removing a reported comment in the Mod Queue also removes the underlying Reddit comment.
- **Scenario Attribution** — Submitted scenarios always record and display the author's real Reddit account (`u/<username>`) with a profile link. Upon moderator approval, the app publishes a reportable Reddit comment on the post (`runAs: 'APP'`) because Devvit's `runAs: 'USER'` cannot act on behalf of the original offline submitter; it clearly credits both the approving moderator and the submitting author.
- **No External Data Exposure** — All data stays inside Devvit Redis scoped by subreddit. No external databases, third-party trackers, or personal contact collection.
- **No Pay-to-Win or Real-Money Mechanics** — All gameplay is completely free; profile frames are cosmetic only.

---

## Architecture

```text
src/
├── client/                  # React 19 + Tailwind CSS 4 (Vite)
│   ├── splash.html/.tsx     # Lightweight inline feed card
│   ├── game.html/.tsx       # Expanded interactive game shell
│   ├── index.css            # Design system (dark & light themes)
│   ├── lib/api.ts           # Typed fetch, share sheet, toast helpers
│   ├── components/          # ScenarioCard, DebatePanel, VerdictEmblems, Feedback, Icons
│   └── screens/             # Home, DailyDrama, Unhinged, HotTake, Dating, BattleRoom,
│                            # Leaderboards, SubmitScenario, Profile, Achievements, ModQueue, Rules
├── server/                  # Hono serverless API on Devvit
│   ├── index.ts             # Hono app entry point
│   ├── core/post.ts         # Custom post creation with teaser postData
│   ├── routes/              # api.ts, menu.ts, triggers.ts, forms.ts
│   ├── storage/             # Scoped Redis key builder & safe JSON parsers
│   └── services/            # player, voting, debate, room, submission services
└── shared/                  # Shared types, pure game logic, seed library, unit tests
```

---

## Commands

| Command | Description |
| --- | --- |
| `npm run login` | Authenticate the Devvit CLI with Reddit |
| `npm run dev` | Start live playtest on your dev subreddit (`r/flagdd_dev`) |
| `npm run test:types` | TypeScript build verification (`tsc --build`) |
| `npm run lint` | Run ESLint across `src/` |
| `npm run test:unit` | Run pure game logic & library unit tests |
| `npm run build` | Build client and server bundles with Vite |
| `npm run deploy` | Type-check, lint, and upload a new version (`devvit upload`) |
| `npx devvit publish` | Submit the app for Reddit review (default patch bump) |

### Publishing & Version Options

```bash
# Default patch bump
npx devvit publish

# Explicit bump type (major | minor | patch)
npx devvit publish --bump minor

# Specific stable version (cannot be combined with --bump)
npx devvit publish --version 1.0.0
```
