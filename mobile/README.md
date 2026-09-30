# GitHub Analyzer — React Native (Expo SDK 57)

Converted from the original React + Vite web app. The `backend/` Express API
is untouched — deploy it exactly as before (same as your other projects, on
your VPS) and this app just calls it over HTTPS.

## 1. Before you run it — set your API URL

Open `src/api.js` and change this line to wherever you deploy the existing
`backend/` folder:

```js
const BASE_URL = 'https://api.prahladsingh.in/github-analyzer';
```

The web app got away with a relative `/api` path because Vite proxied it in
dev and both sides were on the same domain in prod. A mobile app has no
"same origin" to lean on — this MUST be a real, public HTTPS URL.

## 2. Install and run

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (SDK 57) on your phone, same as your other two
apps.

## What converted directly (no behavior change)
ProfileCard, BadgeList, AISummary, RecentSearches (now uses AsyncStorage
instead of localStorage), CareerTimeline, TechEvolutionTimeline, RepoInsights.

## What was rebuilt (same data, different rendering)
- **ScoreCard, LanguageChart, PersonalityRadar** — Chart.js doesn't run on
  native, so these are hand-drawn with `react-native-svg` instead (a real SVG
  ring, doughnut, and radar chart — no external chart library dependency).
- **CommitHeatmap, CommitActivityChart** — simple `View`-based grids/bars
  instead of Canvas/Chart.js. Same data, same colors.
- **CompareView** — full feature parity (table, avatars, winner/loser
  labels, AI verdict), but the original's staggered row-by-row reveal
  animation was simplified to render at once. Re-adding that animation is a
  Reanimated job if you want it back.

## What has no native equivalent — replaced, not ported
- **ThreeBackground** (Three.js particle scene) → a static gradient
  (`GradientBackground.js`) using `expo-linear-gradient`. A live particle
  system is heavy and fragile on phone GPUs; not worth porting 1:1. If you
  want real motion later, that file is the place to add a Reanimated or
  Skia-driven effect.
- **ExportImageButton / ExportPDFButton** (html2canvas + jsPDF) →
  `ShareExport.js`, which screenshots the report with
  `react-native-view-shot` and hands it to the native Share sheet
  (`expo-sharing`). This is more reliable on mobile than assembling a real
  PDF, and gets the same result: the user can save or send the report.
- **ShareSummary**'s clipboard-copy buttons → also folded into
  `ShareExport.js`, routed through the native Share sheet instead of
  `navigator.clipboard` (which doesn't exist on native).
- **PWAStatus** → removed entirely. "Install as PWA" has no meaning in a
  real native app.
- **URL-based deep linking** (`/profile/<username>` in the browser address
  bar) → removed. If you want shareable deep links into a specific profile
  later, that's an `expo-router` + Universal Links / App Links project on
  its own — a reasonable next step once the app is stable, not something to
  bolt on now.

## Known follow-ups, if you want them later
- Add your own app icon/splash at `assets/icon.png` (currently just a solid
  background color, same navy as the theme).
- `app.json` package name is a placeholder (`com.githubanalyzer.app`) —
  change it if you want something else before your first EAS build, since
  (like your other apps) it can't change after publishing.
- No `eas.json` yet — copy the pattern from GathaLok/FoldD's when you're
  ready to build a production `.aab`.
