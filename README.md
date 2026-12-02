# ⚡ Habit Pulse

A full-stack, gamified habit-tracking Progressive Web App (PWA) built with **React (TypeScript)** and **Convex**. Styled with a custom tactile **Neumorphic design system** and multi-theme support, Habit Pulse combines daily consistency tracking with companion pet evolution, tiered mystery chests, social squad challenges, and AI-powered progress reports.

---

## Live Link
[Habit Pulse](https://habit-pulse-d18.netlify.app)

## 🚀 Core Features

### 1. Daily Habit Matrix & Consistency Analytics

- **Monthly Matrix Grid:** Interactive day-by-day habit tracker with 0ms optimistic UI updates, one-way daily lock-ins, custom habit icons, and timezone-aware daily reminders.
- **Consistency Insights:** Visual consistency charts tracking completion trends across active habits.
- **Streak Freeze Shields:** Protect missed days using Streak Freeze Shields (up to 3 in inventory) without breaking active streak chains.

### 2. Streak Challenges Arena (Solo, Duo & Clan)

- **Flexible Challenge Modes:** Create **Solo** sprints, **Duo** buddy pacts, or **Clan** challenges (up to 5 members) across `7`, `14`, `21`, or `30`-day durations.
- **Invite Links & Teammate Nudges:** Shareable 6-character invite codes with 24-hour TTL and rate-limited teammate nudges to keep everyone accountable.
- **Jackpot & Chest Rewards:** Completing a challenge awards bonus coin jackpots and tiered Mystery Chests to all participants.

### 3. 12-Tier Streak Achievements & Shareable Cards

- **12 Milestone Checkpoints:** Track permanent progress from `1d` (*First Spark*) to `1000d` (*Immortal*).
- **Shareable Medallion Cards:** Generate and share custom milestone achievement cards for any unlocked streak badge.
- **Account-Wide Theme Unlocks:** Reaching new streak milestones permanently unlocks exclusive Neumorphic UI themes.

### 4. Companion Pets (12-Stage Milestone Evolution)

- **Adopt & Bond (1-to-1):** Adopt 2.5D claymorphic companion pets (*Tide Shell*, *Kitsune Spark*, *Storm Feather*, *Solis Cub*, *Ignis Drake*) from the Shop or Mystery Chests and bond them to specific habits.
- **12-Stage Visual Evolution:** Pets permanently evolve across all 12 habit milestones (`Lv.0` Hatchling to `Lv.12` Immortal Ascension), gaining cumulative visual traits—inner core glow, horns/crests, elemental tails, rune collars, wings, signature attacks, magic circles, and celestial crowns.
- **Live Daily Moods:** Pets react dynamically (`Happy`, `Neutral`, `Sad`) based on your daily habit check-ins.

### 5. Tiered Mystery Chests Vault & Rewards Shop

- **5 Chest Tiers (`Bronze` → `Platinum`):** Automatically earned by unlocking habit milestones and completing challenges.
- **Card-Flip Unboxing:** Interactive shake-to-open chest animation with sequential collectible reward reveals (Coins + Bonus Companion Pets).
- **Rewards Shop & Wallet:** Spend earned coins on **Streak Freeze Shields**, **Companion Pets**, and **20+ Collectible Avatars**, or top up coins via Razorpay coin packs with an immutable coin audit ledger (`coinTransactions`).

### 6. Leaderboard, AI Reports & Notifications

- **Top-10 Leaderboard:** Compete globally based on cumulative XP and habit consistency.
- **AI Weekly & Monthly Reports:** Automated AI-generated performance summaries highlighting strengths, streak patterns, and actionable recommendations.
- **Profile, Email & Web Push Alerts:** Custom avatar uploads (via Convex File Storage) or equipped shop avatars, alongside granular toggles for email and Web Push reminders.

---

## 🏗️ Engineering & Convex Architecture

- **Real-Time WebSocket Sync (`useQuery`):** Instant state propagation across tabs and devices without manual polling.
- **Optimistic Concurrency Control (OCC):** Atomic document versioning (`version` field) preventing stale concurrent edits.
- **Compound Indexing & Deduplication:** Indexed uniqueness checks (`by_user_title`, `by_user_source`, `by_invite_code`) ensuring clean data integrity and idempotent reward grants.
- **Sliding-Window Rate Limiting:** Database-backed rolling timestamp limiter (`rateLimits` table) protecting auth endpoints, mutations, and challenge nudges.
- **Background Schedulers & Cron Jobs:** Timezone-adjusted reminder scheduling (`ctx.scheduler.runAt`) and automated daily challenge/streak audits (`crons.ts`).
- **Convex File Storage:** One-time signed upload URLs (`generateUploadUrl`) and CDN-backed image serving for profile pictures and custom habit icons.

---

## 🛠️ Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Canvas Confetti
- **Backend & Database:** Convex (`convex/server`, `convex/values`, Scheduled Actions, Crons, File Storage)
- **Payments & Notifications:** Razorpay Checkout Integration, Web Push API & Email Notifications
- **Architecture:** Progressive Web App (PWA) with custom multi-theme Neumorphic UI kit

---

## 📁 Project Structure

```text
habit-pulse/
├── convex/
│   ├── achievements/      # Streak calculation & 12-milestone unlock logic
│   ├── auth/              # Session management, OAuth/credentials & profile mutations
│   ├── challenges/        # Solo/Duo/Clan challenges, jackpots & teammate nudges
│   ├── chests/            # Mystery Chests vault, loot tables & card-flip unboxing
│   ├── common/            # Auth guards, OCC helpers & sliding-window rate limiter
│   ├── habits/            # Habit CRUD, matrix logs, streak freeze & pet evolution hooks
│   ├── jobs/              # Scheduled reminders, AI reports & background audit crons
│   ├── pets/              # Companion pet adoption & 1-to-1 habit bonding
│   ├── shop/              # Wallet, power-ups, avatars, Razorpay orders & coin ledger
│   ├── storage/           # Signed upload URLs & image retrieval
│   ├── crons.ts           # Recurring background audit jobs
│   └── schema.ts          # Typed database schema & compound indexes
├── src/
│   ├── components/
│   │   ├── achievements/  # Milestone tracks, badge artwork & shareable cards
│   │   ├── challenges/    # Challenge arena cards, creation & nudge UI
│   │   ├── chests/        # 2.5D Chest artwork, Vault & Card-Flip Unboxing modal
│   │   ├── habit/         # HabitMatrix grid, CreateHabitCard & ConsistencyGraphCard
│   │   ├── layout/        # AppHeader, AppSidebar, WalletBadge & ProtectedShell
│   │   ├── pets/          # 12-stage CompanionPetRenderer, Bond & Evolution modals
│   │   ├── profile/       # ProfileView, Avatar picker & notification preferences
│   │   ├── shop/          # CoinPacksSection & Shop cards
│   │   └── ui/            # Reusable Neumorphic kit (NeuCard, NeuButton, NeuModal, etc.)
│   ├── context/           # ToastContext & Theme management
│   ├── lib/               # Pet evolution engine, chest loot config, themes & soundFX
│   ├── pages/             # Dashboard, Challenges, Achievements, Shop, Leaderboard, Legal
│   └── App.tsx            # Routing, auth guards & layout shell
```

---

## ⚙️ Getting Started

### Prerequisites

- **Node.js:** >= 20.19.0 (Recommended: v22.x)
- **npm:** >= 10.x

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Dharmesh-18/habit-pulse
cd habit-pulse
npm install
```

### 2. Start Convex Backend

Initialize your Convex deployment and generate typed API bindings (`.env.local` and `convex/_generated/`):

```bash
npx convex dev
```

### 3. Start Frontend Development Server

In a separate terminal window, launch the Vite dev server:

```bash
npm run dev
```

### 4. Production Deployment

```bash
npx convex deploy
npm run build
```