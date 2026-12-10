package com.studybuddy.app.widgets;

import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import com.studybuddy.app.R;

import org.json.JSONArray;
import org.json.JSONObject;

/** RemoteViews factory backing the Study Tasks widget list. */
public class TasksWidgetService extends RemoteViewsService {

    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        return new TasksFactory(getApplicationContext());
    }

    static class TasksFactory implements RemoteViewsFactory {
        private final Context ctx;
        private JSONArray items = new JSONArray();

        TasksFactory(Context ctx) {
            this.ctx = ctx.getApplicationContext();
        }

        @Override
        public void onCreate() {
            reload();
        }

        @Override
        public void onDataSetChanged() {
            reload();
        }

        private void reload() {
            items = WidgetStore.hasUser(ctx) ? WidgetStore.tasks(ctx) : new JSONArray();
        }

        @Override
        public void onDestroy() {
            // No resources held.
        }

        @Override
        public int getCount() {
            return items.length();
        }

        @Override
        public RemoteViews getViewAt(int position) {
            JSONObject t = items.optJSONObject(position);
            RemoteViews row = new RemoteViews(ctx.getPackageName(), R.layout.widget_task_item);
            if (t == null) return row;
            String id = t.optString("id", "");
            String title = t.optString("title", "Task");
            String subject = t.optString("subject", "");
            boolean done = t.optBoolean("done", false);

            row.setTextViewText(R.id.task_title, title);
            row.setTextViewText(R.id.task_subject, subject);
            row.setBoolean(R.id.task_check, "setChecked", done);
            row.setBoolean(R.id.task_check, "setEnabled", true);

            // Checkbox tap → queue toggle (applied + synced by the web app).
            Intent toggleFill = new Intent();
            toggleFill.setAction(TasksWidgetProvider.ACTION_ITEM_CLICK);
            toggleFill.putExtra(TasksWidgetProvider.EXTRA_MODE, "toggle");
            toggleFill.putExtra(TasksWidgetProvider.EXTRA_TASK_ID, id);
            row.setOnClickFillInIntent(R.id.task_check, toggleFill);

            // Row tap → open the app at Tasks.
            Intent openFill = new Intent();
            openFill.setAction(TasksWidgetProvider.ACTION_ITEM_CLICK);
            openFill.putExtra(TasksWidgetProvider.EXTRA_MODE, "open");
            openFill.putExtra(TasksWidgetProvider.EXTRA_TASK_ID, id);
            row.setOnClickFillInIntent(R.id.task_title, openFill);
            row.setOnClickFillInIntent(R.id.task_subject, openFill);

            return row;
        }

        @Override
        public RemoteViews getLoadingView() {
            return null;
        }

        @Override
        public int getViewTypeCount() {
            return 1;
        }

        @Override
        public long getItemId(int position) {
            return position;
        }

        @Override
        public boolean hasStableIds() {
            return false;
        }
    }
}
