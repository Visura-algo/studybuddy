# StudyBuddy — Android Security Audit

Scope: the Android project in `mobile/android/` as committed in `fcc6db1`.
This is a **design/code review**; on-device verification is pending a build
machine with the Android SDK (see ANDROID_TEST_REPORT.md §Android). Items
marked “verify on device” must be re-checked after the first build.

## Authentication & tokens

- Login/session handling is **unchanged web code** (Supabase Auth in the
  WebView, same as the website). Session tokens live in the WebView's
  standard storage for the app — never copied into native preferences,
  intents, logs or the widget snapshot.
- `android:allowBackup="false"` (changed from the template default): session
  and snapshot data cannot be extracted via ADB backup / cloud backup.
- The widget snapshot (`sb_widget_snapshot` prefs) contains only display
  fields: task titles/subjects, daily **statuses** (no questions/options/
  answers), progress counts, XP, streak, timestamps. No email, no tokens.
  A unit test in `tests/core.test.js` asserts the snapshot JSON contains no
  `answer`/`options`/question text/token material.
- Supabase **service-role keys never appear** in the app. The only key shipped
  is the public anon key already used by the website (`js/config.js`), with
  RLS protecting data. The Groq key remains server-side in the Edge Function.

## Account isolation

- Widgets read exactly one snapshot. Sign-in pushes a fresh snapshot
  (`saveFromJson` clears prior keys first — no field-level leftovers).
- **Logout** (`SbBridge.clearSnapshot`) clears both the snapshot and bridge
  prefs and re-renders widgets to the logged-out prompt.
- Expired sessions: widgets never refresh credentials; they display the last
  snapshot with its “Synced …” timestamp until the student opens the app.
  (Verify on device: tamper/expire session → widgets show stale-labelled
  data, never another account's.)

## Exported components & deep links

- `MainActivity` is `exported=true` only for LAUNCHER + the `studybuddy://app/…`
  VIEW filter. Route extraction **whitelists** known view names
  (`WidgetUpdater.isKnownRoute`); unknown routes are ignored. No intent extra
  is ever reflected into the WebView without going through that whitelist and
  the web app's own `showView` route check.
- All widget receivers: `android:exported="false"` (system host + own
  PendingIntents). `TasksWidgetService`: `exported=false` +
  `BIND_REMOTEVIEWS` permission.
- Widget “open app” PendingIntents use explicit `MainActivity` intents +
  `FLAG_IMMUTABLE` (collection template uses `FLAG_MUTABLE` as required by
  RemoteViews fill-in mechanics; fill-in data is limited to a route mode and
  a task id, both re-validated on receipt).
  (Verify on device with `adb shell dumpsys package` + a forged broadcast.)

## Data exposure surfaces

- **Home screen:** daily previews show topic titles only when the student
  explicitly disables “hide previews” (default hidden). No answers, ever.
- **Notifications:** channel importance LOW, content is counts only
  (“1 question left today”), no question content. Permission is requested
  only from the in-app Settings button, never at first launch.
- **Logs:** no Log.d of snapshot contents, tokens or URLs with credentials in
  native code; web `console` unchanged from the website build.

## Network & update integrity

- HTTPS everywhere: Supabase + Edge Function over TLS; the bundled app talks
  to `https://dvzo*.supabase.co` exactly like the website. No cleartext
  traffic config added (Android default denies cleartext for targetSdk ≥28).
- APKs distributed only from the official download page → GitHub Release,
  with a published **SHA-256** for student verification, and a **fixed
  signing identity** (env-configured, keys outside the repo) so Android
  itself rejects tampered updates. Sideload permission prompts are never
  bypassed.
- `uses-sdk`/permissions audit: `INTERNET`, `POST_NOTIFICATIONS` (optional,
  runtime-gated). Nothing else — no location/contacts/camera/storage.

## Residual risks / verify-on-device list

1. WebView storage extraction on a rooted device (accepted platform risk;
   mitigated by no-backup + no tokens outside WebView storage).
2. PendingIntent mutability quirks on specific OEM launchers (test widget
   taps on a physical Samsung/Xiaomi device if possible).
3. WorkManager + OEM battery savers may delay refreshes — graceful by design
   (timestamps shown), confirm no worse than “stale-labelled”.
4. First signed build: confirm `apksigner verify` output, upgrade path
   release→release, and that R8 didn't strip Capacitor bridge classes
   (exercise login + widget push on the release APK specifically).
