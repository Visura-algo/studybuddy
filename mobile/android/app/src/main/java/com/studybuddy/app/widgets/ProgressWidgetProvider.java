package com.studybuddy.app.widgets;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import com.studybuddy.app.R;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Widget C — Cosmic Progress.
 * Overall completion, XP, streak and top subjects from the web-pushed
 * snapshot (same numbers the dashboard shows — nothing is invented natively).
 */
public class ProgressWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] widgetIds) {
        for (int id : widgetIds) updateWidget(ctx, mgr, id);
    }

    static void updateWidget(Context ctx, AppWidgetManager mgr, int widgetId) {
        RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_progress);
        boolean loggedIn = WidgetStore.hasUser(ctx);

        views.setViewVisibility(R.id.progress_empty, loggedIn ? View.GONE : View.VISIBLE);
        if (!loggedIn) {
            views.setTextViewText(R.id.progress_empty, ctx.getString(R.string.widget_logged_out));
            views.setTextViewText(R.id.progress_pct, "—");
            views.setTextViewText(R.id.progress_xp, "");
            views.setTextViewText(R.id.progress_streak, "");
            views.setTextViewText(R.id.progress_completed, "");
            views.setTextViewText(R.id.progress_subjects, "");
            views.setProgressBar(R.id.progress_bar, 100, 0, false);
        } else {
            int pct = WidgetStore.pct(ctx);
            views.setTextViewText(R.id.progress_pct, pct + "%");
            views.setProgressBar(R.id.progress_bar, 100, Math.max(0, Math.min(100, pct)), false);
            views.setTextViewText(R.id.progress_xp, "⭐ " + WidgetStore.xp(ctx) + " XP");
            int streak = WidgetStore.streak(ctx);
            views.setTextViewText(R.id.progress_streak,
                    streak > 0 ? ("🔥 " + streak + "-day streak") : "Start a focus session today");
            views.setTextViewText(R.id.progress_completed,
                    "✓ " + WidgetStore.completed(ctx) + " completed · " + WidgetStore.total(ctx) + " tracked");

            JSONArray subjects = WidgetStore.subjects(ctx);
            StringBuilder sb = new StringBuilder();
            int shown = 0;
            for (int i = 0; i < subjects.length() && shown < 4; i++) {
                JSONObject s = subjects.optJSONObject(i);
                if (s == null) continue;
                if (sb.length() > 0) sb.append("\n");
                sb.append("🪐 ").append(s.optString("name", "Subject"))
                        .append(" · ").append(s.optInt("pct", 0)).append("%")
                        .append(" (").append(s.optInt("completed", 0)).append("/").append(s.optInt("total", 0)).append(")");
                shown++;
            }
            views.setTextViewText(R.id.progress_subjects, sb.toString());
        }
        views.setTextViewText(R.id.progress_sync, WidgetStore.syncLine(ctx));
        views.setOnClickPendingIntent(R.id.progress_open,
                WidgetUpdater.openAppPendingIntent(ctx, "dashboard", 3000 + widgetId));

        mgr.updateAppWidget(widgetId, views);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int widgetId, Bundle newOptions) {
        updateWidget(ctx, mgr, widgetId);
    }
}
