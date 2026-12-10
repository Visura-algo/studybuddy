# StudyBuddy — Android Release Report

## Status: NOT RELEASED YET (by design)

No APK has been published. The download page is live with a **disabled**
button, per the rule: *never show a working download until a signed APK
exists and has been tested.* This report records the exact state so the
first release is a checklist, not a reinvention.

## Release identity (fixed from first public release)

| Field | Value |
|---|---|
| Package ID | `com.studybuddy.app` |
| App name | StudyBuddy |
| Current `versionCode` / `versionName` in Gradle | `1` / `1.0.0` |
| Minimum Android | 8.0 (API 26) |
| Target/compile SDK (template) | 37 (`mobile/android/variables.gradle`) |
| Signing | Env-configured (`SB_KEYSTORE_PATH` etc.); **key not yet created** — create once on the build machine, store outside the repo (ANDROID_BUILD_GUIDE.md §1) |
| Distribution | Direct APK via GitHub Releases only. **No Play Store listing/AAB/billing.** |
| Web deployment of this change | GitHub Pages commit `fcc6db1` (+ this docs commit) |

## Download page

- URL: https://visura-algo.github.io/studybuddy/download/
- Live and verified 11 Dec 2026: title/metadata correct, Cosmic styling,
  install/update/permissions/privacy/limitations sections present.
- Button: **disabled** (“📱 Download APK — coming soon”) with an explanatory
  note. Version/size/date/SHA-256 fields intentionally show “—” until the
  first signed release publishes real values alongside the GitHub Release.
- Activation is a one-line change in `download/index.html` (see the
  ACTIVATION RULE comment in the file) — do it only after §Release steps
  in ANDROID_BUILD_GUIDE.md are complete and the exact APK was
  install-tested.

## APK artifacts

| Artifact | Location | Status |
|---|---|---|
| Debug APK | `mobile/android/app/build/outputs/apk/debug/app-debug.apk` (after `assembleDebug`) | Not built — no JDK/SDK on the scaffolding machine |
| Signed release APK | GitHub Release on `Visura-algo/studybuddy` (after env-signed `assembleRelease`) | Not built/published yet |
| SHA-256 | Published on the download page with the release | Pending first build |

Do **not** commit APK files into this repository (repo hygiene + the
`.gitignore` already ignores `*.apk`).

## Widget implementation status (summary)

All three widgets (Study Tasks collection widget with queued toggles, Daily
Revision status widget, Cosmic Progress widget) are code-complete against
the existing Supabase-backed web state — see ANDROID_WIDGETS.md for the
per-widget contract and ANDROID_ARCHITECTURE.md for the bridge. None has
been compiled or run on a device yet (see ANDROID_TEST_REPORT.md).

## Exact next steps to first release

1. On a machine with JDK 17 + Android Studio/SDK: `cd mobile && npm.cmd install && npm.cmd run sync`.
2. `gradlew assembleDebug`; install on emulator + a physical phone; run the
   §Android checklist in ANDROID_TEST_REPORT.md (login with an existing
   account, widgets add/resize/interact, logout clears, offline launch,
   account switch).
3. Create the release keystore **outside** the repo; build the env-signed
   `assembleRelease`; `apksigner verify`; install-test fresh + upgrade.
4. Publish the APK + SHA-256 as a GitHub Release; activate the download
   button on `/download/` with real version/size/date/checksum; commit,
   deploy to Pages, re-verify live; update this report and
   ANDROID_TEST_REPORT.md with the device results.

## Website note

GitHub Pages (`fcc6db1`) is the canonical host for the site and the download
page. Netlify still serves the pre-Cosmic build while its monthly deploy
credits are exhausted (expected to resume with the next cycle) — no billing
action was taken. When Netlify catches up, `/download/` will serve from the
same commit with no changes needed (all paths are relative).
