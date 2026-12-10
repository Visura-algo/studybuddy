# StudyBuddy — Android Widgets

Three **real** `AppWidgetProvider`s (addable from the Android widget picker),
backed by one private on-device snapshot pushed by the web app. No simulated
widgets inside the app.

| Widget | Provider | Layout | Picker sizes |
|---|---|---|---|
| A — Study Tasks | `widgets/TasksWidgetProvider` (+ `TasksWidgetService` collection factory) | `res/layout/widget_tasks.xml` + `widget_task_item.xml` | min 180×110dp, targets 4×3, resizable both ways |
| B — Daily Revision | `widgets/DailyWidgetProvider` | `res/layout/widget_daily.xml` | min 180×110dp (resize min height 160dp), targets 4×3 |
| C — Cosmic Progress | `widgets/ProgressWidgetProvider` | `res/layout/widget_progress.xml` | min 180×110dp, targets 4×3, resizable both ways |

All declare `updatePeriodMillis=1800000` (30 min — Android's minimum) and are
**additionally** refreshed immediately on snapshot pushes, widget actions and
WorkManager runs. Android may defer periodic updates under battery saver;
that is an OS guarantee we do not override.

## Widget A — Study Tasks

Shows: StudyBuddy branding, today's date, today's tasks (the web app's own
deadline logic: due today + overdue, incomplete first — no parallel task
system), subject label per task, ✓ done count (`✓ x of y done today`), and a
last-sync line.

Interactions:

- **Checkbox** → queues the toggle natively (`WidgetStore.togglePendingTask`:
  optimistic local flip + `sync_state=pending` + “⏳ Pending sync — open
  StudyBuddy”). On next app open the web app consumes the queue through its
  normal task logic + cloud sync. Offline changes are never discarded, and
  the pending state is visible on the widget.
- **Row tap** → opens the app at My Tasks.
- **Open app ›** → opens the app at Tasks; branding tap → Dashboard.

Collection uses a `RemoteViewsService` factory (per-widget unique service
intent), `FLAG_MUTABLE` fill-in template (required for collection clicks),
48dp rows.

## Widget B — Daily Revision

Shows for Combined Mathematics / Physics / ICT: topic title and one of
`✓ answered`, `● ready`, `🔒 complete a topic to unlock`, `… no questions
yet`; overall `answered/total`; a next-up preview line; last-sync line.

Privacy/integrity rules enforced by construction:

- The snapshot contains **status + topic only** — never question text,
  options or answers, so there is nothing to leak on a lock screen.
- The student's “Hide previews on widgets” setting (default **on**, Settings
  → Home-screen widgets) further hides topic titles behind “Tap Open to view
  the question”.
- **No XP, no answering from the widget.** Open/refresh only:
  Open → Daily Revision page (server-graded flow); ↻ → re-render from the
  local snapshot.

## Widget C — Cosmic Progress

Shows: overall % (big), cosmic gradient progress bar, XP balance, streak
(or a start-today prompt), completed/tracked counts, up to 4 subject lines
(name · % · done/total), last-sync line. Values come verbatim from the web
snapshot (same `subjectProgressSummary` headline logic as the Hub/dashboard)
— nothing is invented natively. Open → Dashboard.

## Identity, isolation & lifecycle

- **One account at a time:** the snapshot holds display data for the
  currently logged-in student only (no email, no tokens). Web logout calls
  `SbBridge.clearSnapshot()`, wiping the store and flipping all widgets to
  “Open StudyBuddy and log in…” — verified in code path review; device test
  pending (see ANDROID_TEST_REPORT.md).
- **Expired sessions:** widgets do not refresh credentials; they keep showing
  the last snapshot labelled with its sync time until the student opens the
  app and re-authenticates (then a fresh snapshot replaces it).
- **Account switching:** sign-in as another student pushes that student's
  snapshot over the old one atomically (`saveFromJson` clears first).
- **Refresh scheduling:** `WidgetRefreshWorker` (WorkManager, unique periodic
  work, ~6h, `KEEP` policy) re-renders widgets and may post **one** gentle
  daily reminder per day if Daily Revision is unfinished (permission-gated,
  deduped per calendar day, informational copy only). It performs no network
  calls.
- **Exported components:** all three receivers and the RemoteViews service
  are `android:exported="false"` (system widget host + app PendingIntents
  only); the service additionally requires `BIND_REMOTEVIEWS`.
