package com.studybuddy.app.widgets;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Single source of truth for home-screen widget data.
 *
 * Data flow: the web app (running in the Capacitor WebView) pushes a sanitized
 * snapshot through SbBridgePlugin.pushSnapshot(). This class persists ONLY the
 * display fields the widgets need (today's tasks, daily-revision status,
 * progress/XP/streak, last-sync time). It NEVER stores auth tokens, passwords,
 * question answers or correct options — there is nothing sensitive here to leak,
 * and clearing the snapshot on logout removes every trace.
 */
public class WidgetStore {

    public static final String PREFS = "sb_widget_snapshot";
    public static final String BRIDGE_PREFS = "sb_bridge";

    private static final String K_HAS_USER = "has_user";
    private static final String K_SYNC_STATE = "sync_state"; // synced | pending | loggedout
    private static final String K_LAST_SYNC = "last_sync";
    private static final String K_HIDE_QUESTIONS = "hide_questions";
    private static final String K_TASKS_JSON = "tasks_json";
    private static final String K_TASKS_TOTAL = "tasks_total";
    private static final String K_TASKS_DONE = "tasks_done";
    private static final String K_DAILY_JSON = "daily_json";
    private static final String K_DAILY_ANSWERED = "daily_answered";
    private static final String K_DAILY_TOTAL = "daily_total";
    private static final String K_PCT = "pct";
    private static final String K_COMPLETED = "completed";
    private static final String K_TOTAL = "total";
    private static final String K_XP = "xp";
    private static final String K_STREAK = "streak";
    private static final String K_SUBJECTS_JSON = "subjects_json";
    private static final String K_PENDING_TOGGLES = "pending_task_ids";
    private static final String K_PENDING_ROUTE = "pending_route";
    private static final String K_CURRENT_VIEW = "current_view";

    private WidgetStore() {}

    public static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static SharedPreferences bridgePrefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(BRIDGE_PREFS, Context.MODE_PRIVATE);
    }

    /** Persist a snapshot pushed from the web app. Unknown/absent fields keep it safe. */
    public static void saveFromJson(Context ctx, JSONObject o) {
        if (o == null) return;
        SharedPreferences.Editor e = prefs(ctx).edit().clear();
        e.putBoolean(K_HAS_USER, o.optBoolean("hasUser", false));
        e.putString(K_SYNC_STATE, o.optString("syncState", "synced"));
        e.putLong(K_LAST_SYNC, o.optLong("lastSync", 0L));
        e.putBoolean(K_HIDE_QUESTIONS, o.optBoolean("hideQuestions", true));
        e.putString(K_TASKS_JSON, o.optJSONArray("tasks") == null ? "[]" : o.optJSONArray("tasks").toString());
        e.putInt(K_TASKS_TOTAL, o.optInt("tasksTotal", 0));
        e.putInt(K_TASKS_DONE, o.optInt("tasksDone", 0));
        e.putString(K_DAILY_JSON, o.optJSONArray("daily") == null ? "[]" : o.optJSONArray("daily").toString());
        e.putInt(K_DAILY_ANSWERED, o.optInt("dailyAnswered", 0));
        e.putInt(K_DAILY_TOTAL, o.optInt("dailyTotal", 0));
        JSONObject p = o.optJSONObject("progress");
        e.putInt(K_PCT, p == null ? 0 : p.optInt("pct", 0));
        e.putInt(K_COMPLETED, p == null ? 0 : p.optInt("completed", 0));
        e.putInt(K_TOTAL, p == null ? 0 : p.optInt("total", 0));
        e.putInt(K_XP, p == null ? 0 : p.optInt("xp", 0));
        e.putInt(K_STREAK, p == null ? 0 : p.optInt("streak", 0));
        e.putString(K_SUBJECTS_JSON, p == null || p.optJSONArray("subjects") == null
                ? "[]" : p.optJSONArray("subjects").toString());
        // NOTE: pending toggles queued from the widget survive snapshot pushes only
        // until the web app consumes them; a fresh push means the web state is newer.
        e.apply();
    }

    public static void clear(Context ctx) {
        prefs(ctx).edit().clear().apply();
        bridgePrefs(ctx).edit().clear().apply();
    }

    public static boolean hasUser(Context ctx) {
        return prefs(ctx).getBoolean(K_HAS_USER, false);
    }

    public static String syncState(Context ctx) {
        return prefs(ctx).getString(K_SYNC_STATE, "loggedout");
    }

    public static long lastSync(Context ctx) {
        return prefs(ctx).getLong(K_LAST_SYNC, 0L);
    }

    public static boolean hideQuestions(Context ctx) {
        return prefs(ctx).getBoolean(K_HIDE_QUESTIONS, true);
    }

    public static JSONArray tasks(Context ctx) {
        return parseArray(prefs(ctx).getString(K_TASKS_JSON, "[]"));
    }

    public static int tasksTotal(Context ctx) { return prefs(ctx).getInt(K_TASKS_TOTAL, 0); }
    public static int tasksDone(Context ctx) { return prefs(ctx).getInt(K_TASKS_DONE, 0); }

    public static JSONArray dailySlots(Context ctx) {
        return parseArray(prefs(ctx).getString(K_DAILY_JSON, "[]"));
    }

    public static int dailyAnswered(Context ctx) { return prefs(ctx).getInt(K_DAILY_ANSWERED, 0); }
    public static int dailyTotal(Context ctx) { return prefs(ctx).getInt(K_DAILY_TOTAL, 0); }

    public static int pct(Context ctx) { return prefs(ctx).getInt(K_PCT, 0); }
    public static int completed(Context ctx) { return prefs(ctx).getInt(K_COMPLETED, 0); }
    public static int total(Context ctx) { return prefs(ctx).getInt(K_TOTAL, 0); }
    public static int xp(Context ctx) { return prefs(ctx).getInt(K_XP, 0); }
    public static int streak(Context ctx) { return prefs(ctx).getInt(K_STREAK, 0); }

    public static JSONArray subjects(Context ctx) {
        return parseArray(prefs(ctx).getString(K_SUBJECTS_JSON, "[]"));
    }

    /**
     * Toggle a task from the widget: flips it optimistically in the snapshot and
     * queues its id. The web app applies queued ids through its normal task
     * logic (and cloud sync) the next time it opens, then pushes a fresh
     * snapshot. Until then widgets show the "pending sync" state — offline
     * changes are never silently dropped, and XP is never awarded natively.
     */
    public static void togglePendingTask(Context ctx, String taskId) {
        if (taskId == null || taskId.isEmpty()) return;
        SharedPreferences p = prefs(ctx);
        JSONArray pending = parseArray(p.getString(K_PENDING_TOGGLES, "[]"));
        JSONArray nextPending = new JSONArray();
        boolean found = false;
        for (int i = 0; i < pending.length(); i++) {
            String id = pending.optString(i, "");
            if (id.equals(taskId)) { found = true; continue; }
            nextPending.put(id);
        }
        if (!found) nextPending.put(taskId);
        JSONArray tasks = tasks(ctx);
        int total = 0, done = 0;
        for (int i = 0; i < tasks.length(); i++) {
            JSONObject t = tasks.optJSONObject(i);
            if (t == null) continue;
            if (taskId.equals(t.optString("id", ""))) {
                t.put("done", !t.optBoolean("done", false));
                tasks.put(i, t);
            }
            total++;
            if (t.optBoolean("done", false)) done++;
        }
        p.edit()
                .putString(K_PENDING_TOGGLES, nextPending.toString())
                .putString(K_TASKS_JSON, tasks.toString())
                .putInt(K_TASKS_TOTAL, total)
                .putInt(K_TASKS_DONE, done)
                .putString(K_SYNC_STATE, nextPending.length() > 0 ? "pending" : "synced")
                .apply();
    }

    /** Return queued task-toggle ids and clear the queue (web app applies them). */
    public static JSONArray consumePendingToggles(Context ctx) {
        SharedPreferences p = prefs(ctx);
        JSONArray pending = parseArray(p.getString(K_PENDING_TOGGLES, "[]"));
        p.edit().remove(K_PENDING_TOGGLES).apply();
        return pending;
    }

    public static void setPendingRoute(Context ctx, String route) {
        if (route == null || route.isEmpty()) return;
        bridgePrefs(ctx).edit().putString(K_PENDING_ROUTE, route).apply();
    }

    /** Web app's current page (pushed with snapshots) — drives Android Back behaviour. */
    public static void setCurrentView(Context ctx, String view) {
        if (view == null || view.isEmpty()) return;
        bridgePrefs(ctx).edit().putString(K_CURRENT_VIEW, view).apply();
    }

    public static String currentView(Context ctx) {
        String v = bridgePrefs(ctx).getString(K_CURRENT_VIEW, "");
        return v == null ? "" : v;
    }

    public static String consumePendingRoute(Context ctx) {
        SharedPreferences p = bridgePrefs(ctx);
        String route = p.getString(K_PENDING_ROUTE, "");
        if (!route.isEmpty()) p.edit().remove(K_PENDING_ROUTE).apply();
        return route == null ? "" : route;
    }

    /** "Last synced today 14:32" / "Pending sync — open StudyBuddy" / "Log in to sync". */
    public static String syncLine(Context ctx) {
        if (!hasUser(ctx)) return "Log in to StudyBuddy to sync";
        if ("pending".equals(syncState(ctx))) return "⏳ Pending sync — open StudyBuddy";
        long t = lastSync(ctx);
        if (t <= 0) return "Not synced yet — open StudyBuddy";
        SimpleDateFormat day = new SimpleDateFormat("d MMM", Locale.UK);
        SimpleDateFormat time = new SimpleDateFormat("HH:mm", Locale.UK);
        Date d = new Date(t);
        String today = day.format(new Date());
        String when = day.format(d);
        return "Synced " + (today.equals(when) ? "today" : when) + " " + time.format(d);
    }

    public static String todayLine() {
        return new SimpleDateFormat("EEE d MMM", Locale.UK).format(new Date());
    }

    private static JSONArray parseArray(String s) {
        try {
            return s == null ? new JSONArray() : new JSONArray(s);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }
}
