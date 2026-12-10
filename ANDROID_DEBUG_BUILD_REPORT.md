# Android Debug Build Report (Atlas Phase Twelve — environment audit)

**Result: NOT BUILT this round — environment blockers identified, download
of the portable JDK completed, SDK/emulator pending.** No APK was produced,
installed or tested; no physical-device claim is made anywhere in this
report (Atlas rules 15/17).

## Environment audit (VERIFIED this round)

| Requirement | State |
|---|---|
| JDK (17+) | Not on PATH, none in standard locations (Program Files\Java, Adoptium, Microsoft, Android Studio absent). **Portable Temurin 17 zip downloaded** to `C:\Users\visur\AndroidBuild\jdk.zip` (182 MB) during the previous session but not yet extracted/verified |
| Android SDK | Not present (no `%LOCALAPPDATA%\Android\Sdk` or other standard paths). Cmdline-tools zip was still downloading (0 MB at last check) via the backgrounded task |
| Android Studio | Not installed |
| Emulator / AVD | Not installed (no SDK) |
| Physical device / adb | No adb; no device connected |
| Node/npm + Capacitor deps | ✅ Present; `cap sync` verified working (assets staged, cosmic.js SHA-256 identical web↔APK) |
| Gradle wrapper | Present in `mobile/android/gradlew*` (template) |

## What this blocks (exactly)

1. `gradlew assembleDebug` — needs JDK + SDK platform/build-tools installed
   via `sdkmanager` (licenses accepted), `local.properties` or
   `ANDROID_HOME` pointing at the SDK.
2. Emulator boot (`emulator` package + a system image + AVD) — additionally
   needs WHPX/virtualisation support at runtime.
3. Any widget/device validation (install, picker add, resize, toggle-sync,
   logout cleanup) and Cosmic on-device performance numbers.

## Widget validation status (code-complete, device-pending)

All three providers are genuine `AppWidgetProvider`s registered in
`AndroidManifest.xml` (exported=false; collection service with
`BIND_REMOTEVIEWS`), fed by the `SbBridge` snapshot that the web side
unit-tests (no answers/tokens — core suite). Pending first-build checks:
picker visibility, add/resize, checkbox queue → web apply, logout wipe,
account switch, offline labels, WorkManager refresh, 48dp touch targets.
See ANDROID_WIDGETS.md for contracts and ANDROID_TEST_REPORT.md for the
checklist. **None of these has been executed on Android yet.**

## Cosmic on Android (this round)

- Atlas default-theme + mobile-switcher changes are in the shared web
  bundle, so the next `cap sync` carries them into the APK automatically.
- Lifecycle integration from `a6cdeb9` (native suspend/resume + singleton)
  unchanged by Atlas; SHA-256 identity re-verifiable after sync.
- Performance: see ANDROID_COSMIC_PERFORMANCE_REPORT.md (measured web
  behaviour + on-device protocol; no device numbers claimed).

## Next steps to a debug APK (in order)

1. Extract `jdk.zip` → set `JAVA_HOME`; download cmdline-tools zip →
   `sdk\cmdline-tools\latest`; `sdkmanager --licenses`;
   `sdkmanager "platform-tools" "platforms;android-37" "build-tools;37.0.0"`
   (adjust to the closest available platform if 37 isn't published).
2. `cd mobile && npm run sync` → `cd android && gradlew assembleDebug`.
3. Install on emulator (labelled emulator-only results) and/or a physical
   phone; run the widget + Cosmic + theme checklists; record frame/mem/
   battery numbers into ANDROID_COSMIC_PERFORMANCE_REPORT.md.
4. Only then: signing key creation (outside repo) + signed release +
   GitHub Release + download-page activation (ANDROID_BUILD_GUIDE.md).
