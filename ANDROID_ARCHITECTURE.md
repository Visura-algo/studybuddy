# StudyBuddy — Android Architecture

- **Android project location:** `mobile/android/` (Capacitor), app module
  `mobile/android/app/`
- **Package ID (fixed for all future releases):** `com.studybuddy.app`
- **App name:** StudyBuddy
- **Minimum Android version:** Android 8.0 (API 26) — `minSdkVersion 26`
  (Capacitor template `variables.gradle`)
- **Web bundle:** staged into `mobile/www/` by `mobile/scripts/prepare-www.js`
  (app shell + `js/` + `assets/` ≈ 45 MB incl. offline syllabus/textbook PDFs),
  then `cap sync android` copies it to the APK assets. QA pages, tests,
  backend, docs and `mobile/` itself are excluded by allowlist.
- **Backend:** the existing Supabase project, unchanged. No second database,
  no second auth system, no service-role keys anywhere in the app (the public
  anon key in `js/config.js` is the same one the website ships).

## Why Capacitor (audit decision)

The web app is a static SPA with Supabase sync, a localStorage-first store
and a service worker. Wrapping it with Capacitor reuses **100% of the tested
web code** (login, Hub, libraries/PDF viewer, Daily Revision server grading,
AI Tutor via the existing Edge Function, Pet, Achievements, themes including
Cosmic) with the same accounts and sync. A native rewrite would duplicate
all of that logic and risk data divergence — rejected.

`npx cap add android` scaffolded the project (Capacitor 9.1.1, AGP 9.4.1
template). One template correction was needed: Capacitor 9 rejects
`webDir: ".."`, hence the `prepare-www.js` staging step above.

## Native layer (Java)

Native features are small and were written in **Java** (the template's
language) rather than adding a Kotlin plugin blind — this build machine has
no JDK/Android SDK to verify a Kotlin toolchain against (see
ANDROID_TEST_REPORT.md). The classes are deliberately tiny and
file-by-file portable to Kotlin later (AppWidget/WorkManager APIs are
identical); nothing in the architecture depends on the language choice.

| Class | Role |
|---|---|
| `bridge/SbBridgePlugin.java` | Capacitor plugin `SbBridge`: web↔native snapshot push, cleared-on-logout, one-shot route/toggle consumption, notification-permission request, refresh scheduling |
| `widgets/WidgetStore.java` | Private SharedPreferences snapshot (display data only — never tokens/answers) + pending-toggle queue + sync-state lines |
| `widgets/TasksWidgetProvider.java` + `TasksWidgetService.java` | Widget A (RemoteViews collection list, checkbox→queued toggle, row→open app) |
| `widgets/DailyWidgetProvider.java` | Widget B (status-only display, refresh + open actions) |
| `widgets/ProgressWidgetProvider.java` | Widget C (pct/XP/streak/subjects) |
| `widgets/WidgetUpdater.java` | Re-render all widgets; build whitelisted `sb_route` open-app intents |
| `widgets/WidgetRefreshWorker.java` | WorkManager periodic (~6h) re-render + at-most-once-daily gentle reminder |
| `MainActivity.java` | Registers the plugin; extracts `sb_route` extras and `studybuddy://app/<route>` deep links; Android Back → Dashboard first |

## Data contract (web → native)

`js/store.js#buildWidgetSnapshot(state, opts)` builds the snapshot from the
same state/logic the web UI displays. `js/app.js` pushes it (debounced via
`save()`) through `SbBridge.pushSnapshot()`. Fields: `hasUser`, `syncState`,
`lastSync`, `hideQuestions`, today's `tasks[]` (id/title/subject/done/due,
max 12 shown), `daily[]` (subject/topic/status only — **no question text,
options or answers**), `progress` (pct/completed/total/XP/streak/subjects).

Widget-originated actions flow back once, through existing web logic:

- **Task toggle queued on the widget** → `consumePendingToggles()` applies
  each id through the normal task state on next app open (then cloud sync
  proceeds as usual). XP is never awarded natively.
- **Widget/deep-link tap** → `consumeRoute()` navigates via `showView()`.
- **Logout** → `clearSnapshot()` wipes the native store and re-renders
  widgets in their logged-out state.

## Offline behaviour

The WebView serves the bundled assets (offline shell + PDFs), with the same
service-worker/localStorage behaviour as the PWA. Widgets render from the
last pushed snapshot and label their freshness (“Synced today 14:32” /
“⏳ Pending sync — open StudyBuddy”). Background work never touches the
network and holds no credentials; fresh data only arrives via a real app
open (by design — see ANDROID_WIDGETS.md).

## Known architectural limits (v1)

- Widget task toggles are **flip semantics** applied on next open; if the
  same task changed on another device meanwhile, the widget toggle flips
  from the then-current state. Documented on the download page.
- Daily Revision answering is intentionally **in-app only** (server grading
  + XP integrity); widgets deep-link to the Daily page.
- No Play billing, no Play listing, no AAB — direct-APK distribution only
  (see ANDROID_BUILD_GUIDE.md).

## Cosmic Universe 2.0 in Android (commit `a6cdeb9`)

The APK ships the **identical** `js/cosmic.js` as the website (staged by
`prepare-www.js`; SHA-256 verified equal web vs APK assets). Integration is
lifecycle-only — the universe logic (600s active-time black-hole cycle,
20s events, adaptive quality, reduced-motion static frame) is untouched:

- **Singleton:** the controller registers itself as
  `window.__SB_COSMIC_INSTANCE__`; any duplicate inclusion returns the live
  instance. SPA navigation and Android Back/deep links never reload the
  page, so exactly one controller/loop exists per app session.
- **Background suspend:** `MainActivity.onPause` →
  `SB_Cosmic.setNativeSuspended(true)` (loop cancelled, countdown paused);
  `onResume` → `setNativeSuspended(false)` (fresh timestamp, no catch-up).
  This complements the WebView's own onPause rendering pause and the
  controller's `visibilitychange` handling.
- **Layering/touch:** the canvas is the same fixed, `z-index:0`,
  `pointer-events:none` layer as on the web — behind all app content,
  never intercepting touches in the WebView either.
- **Theme/reduced-motion:** identical settings state and media-query
  handling as the web build; WebView storage persists the theme across
  restarts.

Measured behaviour and the on-device measurement protocol live in
`ANDROID_COSMIC_PERFORMANCE_REPORT.md`. No physical-device numbers exist
yet (no JDK/SDK/device on the build machine) — see that report's checklist.
