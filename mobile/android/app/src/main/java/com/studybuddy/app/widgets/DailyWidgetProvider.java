package com.studybuddy.app.widgets;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import com.studybuddy.app.R;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Widget B — Daily Revision.
 * Shows today's status only (subject, topic, answered/ready/locked). It NEVER
 * contains questions, options or answers, and awards no XP — answering happens
 * inside the app through the existing server-graded flow. Tapping Open goes
 * straight to the Daily Revision page. Respects the student's
 * "hide question previews" setting pushed from the web app.
 */
public class DailyWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_REFRESH = "com.studybuddy.app.widgets.DAILY_REFRESH";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] widgetIds) {
        for (int id : widgetIds) updateWidget(ctx, mgr, id);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (intent != null && ACTION_REFRESH.equals(intent.getAction())) {
            WidgetUpdater.updateAll(ctx);
        }
    }

    static void updateWidget(Context ctx, AppWidgetManager mgr, int widgetId) {
        RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_daily);
        boolean loggedIn = WidgetStore.hasUser(ctx);
        boolean hide = WidgetStore.hideQuestions(ctx);

        views.setViewVisibility(R.id.daily_empty, loggedIn ? View.GONE : View.VISIBLE);
        if (!loggedIn) {
            views.setTextViewText(R.id.daily_empty, ctx.getString(R.string.widget_logged_out));
            views.setTextViewText(R.id.daily_progress, "");
            views.setTextViewText(R.id.daily_cm_status, "");
            views.setTextViewText(R.id.daily_ph_status, "");
            views.setTextViewText(R.id.daily_ic_status, "");
            views.setTextViewText(R.id.daily_preview, "");
        } else {
            int answered = WidgetStore.dailyAnswered(ctx);
            int total = WidgetStore.dailyTotal(ctx);
            views.setTextViewText(R.id.daily_progress, total > 0 ? (answered + "/" + total) : "");

            JSONArray slots = WidgetStore.dailySlots(ctx);
            String firstReadySubject = "";
            String firstReadyTopic = "";
            bindSlot(views, slots, "Combined Mathematics", R.id.daily_cm_status, R.id.daily_cm_topic, hide);
            bindSlot(views, slots, "Physics", R.id.daily_ph_status, R.id.daily_ph_topic, hide);
            bindSlot(views, slots, "ICT", R.id.daily_ic_status, R.id.daily_ic_topic, hide);

            for (int i = 0; i < slots.length(); i++) {
                JSONObject s = slots.optJSONObject(i);
                if (s != null && "ready".equals(s.optString("status", ""))) {
                    firstReadySubject = s.optString("subject", "");
                    firstReadyTopic = s.optString("topic", "");
                    break;
                }
            }
            String preview;
            if (total > 0 && answered >= total) {
                preview = "🎉 All done today — well played!";
            } else if (!firstReadySubject.isEmpty()) {
                preview = hide
                        ? "Next up: " + firstReadySubject + " — tap Open to answer"
                        : "Next: " + firstReadySubject + (firstReadyTopic.isEmpty() ? "" : " · " + firstReadyTopic);
            } else {
                preview = "Open Daily Revision in the app";
            }
            views.setTextViewText(R.id.daily_preview, preview);
        }
        views.setTextViewText(R.id.daily_sync, WidgetStore.syncLine(ctx));

        views.setOnClickPendingIntent(R.id.daily_open,
                WidgetUpdater.openAppPendingIntent(ctx, "daily", 2000 + widgetId));

        Intent refresh = new Intent(ctx, DailyWidgetProvider.class);
        refresh.setAction(ACTION_REFRESH);
        PendingIntent refreshPi = PendingIntent.getBroadcast(
                ctx, 2100 + widgetId, refresh,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.daily_refresh, refreshPi);

        mgr.updateAppWidget(widgetId, views);
    }

    private static void bindSlot(RemoteViews views, JSONArray slots, String subject, int statusId, int topicId, boolean hide) {
        JSONObject found = null;
        for (int i = 0; i < slots.length(); i++) {
            JSONObject s = slots.optJSONObject(i);
            if (s != null && subject.equals(s.optString("subject", ""))) { found = s; break; }
        }
        if (found == null) {
            views.setTextViewText(statusId, subject);
            views.setTextViewText(topicId, "");
            return;
        }
        String status = found.optString("status", "ready");
        String label;
        if ("answered".equals(status)) label = "✓ " + subject + " — answered";
        else if ("locked".equals(status)) label = "🔒 " + subject + " — complete a topic to unlock";
        else if ("no-questions".equals(status)) label = subject + " — no questions yet";
        else label = "● " + subject + " — ready";
        views.setTextViewText(statusId, label);

        String topic = found.optString("topic", "");
        if (hide || topic.isEmpty()) {
            views.setTextViewText(topicId, "ready".equals(status) ? "Tap Open to view the question" : "");
        } else {
            views.setTextViewText(topicId, topic);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int widgetId, Bundle newOptions) {
        updateWidget(ctx, mgr, widgetId);
    }
}
