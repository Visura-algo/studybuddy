package com.studybuddy.app.widgets;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import com.studybuddy.app.R;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/**
 * Background refresh for the widgets (WorkManager — respects Doze/battery;
 * Android does not guarantee exact timing, and we don't promise it).
 *
 * The worker only re-renders widgets from the local snapshot and, at most
 * once per day, posts one gentle Daily Revision reminder if today's questions
 * are unfinished. It performs NO network calls and holds no tokens: fresh
 * data arrives when the student opens the app (the web app pushes a new
 * snapshot). Notification copy is informational, never guilt-based.
 */
public class WidgetRefreshWorker extends Worker {

    private static final String CHANNEL_ID = "studybuddy_reminders";
    private static final String UNIQUE_PERIODIC = "sb_widget_refresh_periodic";
    private static final String UNIQUE_ONETIME = "sb_widget_refresh_once";
    private static final int NOTIF_ID = 4201;

    public WidgetRefreshWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context ctx = getApplicationContext();
        try {
            WidgetUpdater.updateAll(ctx);
            maybeNotifyDailyReminder(ctx);
        } catch (Exception ignored) {
            // Widgets are best-effort; never crash the worker scheduler.
        }
        return Result.success();
    }

    private void maybeNotifyDailyReminder(Context ctx) {
        if (!WidgetStore.hasUser(ctx)) return;
        int total = WidgetStore.dailyTotal(ctx);
        int answered = WidgetStore.dailyAnswered(ctx);
        if (total <= 0 || answered >= total) return;

        String dayKey = "notif_daily_" + new SimpleDateFormat("yyyy-MM-dd", Locale.UK).format(new Date());
        if (WidgetStore.prefs(ctx).getBoolean(dayKey, false)) return;

        if (Build.VERSION.SDK_INT >= 33
                && ActivityCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            return;
        }

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID, "Study reminders", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Gentle reminders for Daily Revision");
            nm.createNotificationChannel(ch);
        }

        int left = total - answered;
        String text = left == 1 ? "1 question left today — whenever you're ready."
                : left + " questions left today — whenever you're ready.";
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("Daily Revision is ready ⚡")
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setAutoCancel(true)
                .setContentIntent(WidgetUpdater.openAppPendingIntent(ctx, "daily", 4000));
        try {
            NotificationManagerCompat.from(ctx).notify(NOTIF_ID, b.build());
            WidgetStore.prefs(ctx).edit().putBoolean(dayKey, true).apply();
        } catch (SecurityException ignored) {
            // Permission revoked between check and notify — stay silent.
        }
    }

    /** Periodic refresh (~6h; Android may defer further under battery saver). */
    public static void enqueuePeriodic(Context ctx) {
        PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(WidgetRefreshWorker.class, 6, TimeUnit.HOURS)
                .setConstraints(new Constraints.Builder()
                        .setRequiredNetworkType(NetworkType.NOT_REQUIRED)
                        .build())
                .build();
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(
                UNIQUE_PERIODIC, ExistingPeriodicWorkPolicy.KEEP, req);
    }

    /** One-off refresh (e.g. right after the app pushes a snapshot). */
    public static void enqueueOneTime(Context ctx) {
        OneTimeWorkRequest req = new OneTimeWorkRequest.Builder(WidgetRefreshWorker.class).build();
        WorkManager.getInstance(ctx).enqueueUniqueWork(UNIQUE_ONETIME, ExistingWorkPolicy.REPLACE, req);
    }
}
