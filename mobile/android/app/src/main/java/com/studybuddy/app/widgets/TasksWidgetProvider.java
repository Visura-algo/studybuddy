package com.studybuddy.app.widgets;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.RemoteViews;

import com.studybuddy.app.R;

/**
 * Widget A — Study Tasks.
 * Shows today's tasks (from the web-pushed snapshot, which itself uses the
 * web app's existing date logic — no second task system). Tapping a checkbox
 * queues the toggle natively; the web app applies it through its normal
 * logic + cloud sync next time it opens (see WidgetStore.togglePendingTask).
 * Tapping a row opens the app at the Tasks page.
 */
public class TasksWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_ITEM_CLICK = "com.studybuddy.app.widgets.TASK_ITEM_CLICK";
    public static final String EXTRA_TASK_ID = "task_id";
    public static final String EXTRA_MODE = "mode"; // "toggle" | "open"

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] widgetIds) {
        for (int id : widgetIds) updateWidget(ctx, mgr, id);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (intent == null || !ACTION_ITEM_CLICK.equals(intent.getAction())) return;
        String mode = intent.getStringExtra(EXTRA_MODE);
        if ("toggle".equals(mode)) {
            WidgetStore.togglePendingTask(ctx, intent.getStringExtra(EXTRA_TASK_ID));
        } else {
            ctx.startActivity(WidgetUpdater.openAppIntent(ctx, "tasks"));
        }
        WidgetUpdater.updateAll(ctx);
    }

    static void updateWidget(Context ctx, AppWidgetManager mgr, int widgetId) {
        RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_tasks);
        views.setTextViewText(R.id.widget_date, WidgetStore.todayLine());

        boolean loggedIn = WidgetStore.hasUser(ctx);
        if (!loggedIn) {
            views.setTextViewText(R.id.tasks_progress, "StudyBuddy");
            views.setTextViewText(R.id.tasks_empty, ctx.getString(R.string.widget_logged_out));
            views.setViewVisibility(R.id.tasks_empty, android.view.View.VISIBLE);
            views.setViewVisibility(R.id.tasks_list, android.view.View.GONE);
        } else {
            int total = WidgetStore.tasksTotal(ctx);
            int done = WidgetStore.tasksDone(ctx);
            views.setTextViewText(R.id.tasks_progress, "✓ " + done + " of " + total + " done today");
            views.setViewVisibility(R.id.tasks_list, android.view.View.VISIBLE);
            views.setViewVisibility(R.id.tasks_empty, total == 0 ? android.view.View.VISIBLE : android.view.View.GONE);
            if (total == 0) {
                views.setTextViewText(R.id.tasks_empty, "No tasks due today 🎉");
            }
        }
        views.setTextViewText(R.id.tasks_sync, WidgetStore.syncLine(ctx));

        // Collection adapter (per-widget unique service intent).
        Intent svc = new Intent(ctx, TasksWidgetService.class);
        svc.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
        svc.setData(Uri.parse("sb://tasks/" + widgetId));
        views.setRemoteAdapter(R.id.tasks_list, svc);
        views.setEmptyView(R.id.tasks_list, R.id.tasks_empty);

        // Item clicks: checkbox = toggle (queued), row = open app at Tasks.
        Intent click = new Intent(ctx, TasksWidgetProvider.class);
        click.setAction(ACTION_ITEM_CLICK);
        PendingIntent template = PendingIntent.getBroadcast(
                ctx, widgetId, click,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
        views.setPendingIntentTemplate(R.id.tasks_list, template);

        views.setOnClickPendingIntent(R.id.widget_brand, WidgetUpdater.openAppPendingIntent(ctx, "dashboard", 1000 + widgetId));
        views.setOnClickPendingIntent(R.id.tasks_open, WidgetUpdater.openAppPendingIntent(ctx, "tasks", 1100 + widgetId));

        mgr.updateAppWidget(widgetId, views);
    }

    /** Keeps the list fresh when the widget is resized/placed (options changed). */
    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int widgetId, Bundle newOptions) {
        updateWidget(ctx, mgr, widgetId);
    }
}
