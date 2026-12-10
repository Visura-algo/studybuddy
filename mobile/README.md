# StudyBuddy Android app

The Android app is a **Capacitor** wrap of the root web app (same code, same
Supabase accounts/sync — no second database or login system) plus three
native home-screen widgets. Full details:

- Architecture & bridge contract: `../ANDROID_ARCHITECTURE.md`
- Widgets: `../ANDROID_WIDGETS.md`
- Build/sign/release steps: `../ANDROID_BUILD_GUIDE.md`
- Security review: `../ANDROID_SECURITY_AUDIT.md`
- Test status: `../ANDROID_TEST_REPORT.md` · Release status: `../ANDROID_RELEASE_REPORT.md`

## Quick start (needs JDK 17 + Android SDK — not present on every machine)

```powershell
npm.cmd install
npm.cmd run sync        # stages ../ into www/ (allowlist) + cap sync android
cd android
.\gradlew.bat assembleDebug
```

Package ID is fixed: `com.studybuddy.app` (min Android 8.0 / API 26).
Release signing is env-driven (`SB_KEYSTORE_PATH`, `SB_KEYSTORE_PASSWORD`,
`SB_KEY_ALIAS`, `SB_KEY_PASSWORD`) — keys never live in this repo.

The website remains installable as a PWA too (manifest + service worker),
but the APK + widgets are the official Android experience once released via
https://visura-algo.github.io/studybuddy/download/ (direct download only —
no Play Store).
