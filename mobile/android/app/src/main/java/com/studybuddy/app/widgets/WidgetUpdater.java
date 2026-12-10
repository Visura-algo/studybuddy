package com.studybuddy.app.widgets;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;

import com.studybuddy.app.MainActivity;
import com.studybuddy.app.R;

/** Shared helpers: refresh every widget + build "open the app at a route" intents. */
public final class WidgetUpdater {

    private WidgetUpdater() {}

    /** Deep-link routes the web app understands (showView keys). Whitelisted natively too. */
    public static boolean isKnownRoute(String route) {
        if (route == null) return false;
        switch (route) {
            case "dashboard": case "tasks": case "syllabus": case "curriculum":
            case "daily": case "tutor": case "pet": case "achievements":
            case "textbooks": case "syllabusLibrary": case "settings":
            case "focus": case "revision": case "notes": case "exams":
            case "mistakes": case "analytics":
                return true;
            default:
                return false;
        }
    }

    /** Intent that opens MainActivity and asks the web app to show `route`. */
    public static Intent openAppIntent(Context ctx, String route) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.putExtra("sb_route", isKnownRoute(route) ? route : "dashboard");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return i;
    }

    public static PendingIntent openAppPendingIntent(Context ctx, String route, int requestCode) {
        return PendingIntent.getActivity(
                ctx, requestCode, openAppIntent(ctx, route),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Re-render all three widgets from the current snapshot. */
    public static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        if (mgr == null) return;
        updateOne(ctx, mgr, TasksWidgetProvider.class);
        updateOne(ctx, mgr, DailyWidgetProvider.class);
        updateOne(ctx, mgr, ProgressWidgetProvider.class);
        int[] taskIds = mgr.getAppWidgetIds(new ComponentName(ctx, TasksWidgetProvider.class));
        if (taskIds != null && taskIds.length > 0) {
            mgr.notifyAppWidgetViewDataChanged(taskIds, R.id.tasks_list);
        }
    }

    private static void updateOne(Context ctx, AppWidgetManager mgr, Class<?> providerClass) {
        ComponentName cn = new ComponentName(ctx, providerClass);
        int[] ids = mgr.getAppWidgetIds(cn);
        if (ids == null || ids.length == 0) return;
        try {
            android.appwidget.AppWidgetProvider provider =
                    (android.appwidget.AppWidgetProvider) providerClass.getDeclaredConstructor().newInstance();
            provider.onUpdate(ctx, mgr, ids);
        } catch (Exception ignored) {
            // A single broken widget must never break the others or the app.
        }
    }
}
