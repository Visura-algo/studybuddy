package com.studybuddy.app.bridge;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.ActivityCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import com.studybuddy.app.widgets.WidgetRefreshWorker;
import com.studybuddy.app.widgets.WidgetStore;
import com.studybuddy.app.widgets.WidgetUpdater;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Local Capacitor plugin bridging the web app and the native widgets.
 *
 * Privacy contract: the web app only ever sends DISPLAY data in a snapshot
 * (today's task titles/subjects, daily-revision STATUS (never questions,
 * options or answers), progress counts, XP, streak, last-sync time). No
 * access tokens, refresh tokens, passwords or API keys ever cross this
 * bridge. Logout clears the snapshot (clearSnapshot) so no previous student's
 * data can appear in widgets for the next account on the same device.
 */
@CapacitorPlugin(name = "SbBridge")
public class SbBridgePlugin extends Plugin {

    /** Web → native: store a fresh display snapshot and refresh all widgets. */
    @PluginMethod
    public void pushSnapshot(PluginCall call) {
        JSONObject data = call.getData();
        WidgetStore.saveFromJson(getContext(), data);
        String route = data.optString("route", "");
        if (WidgetUpdater.isKnownRoute(route)) WidgetStore.setCurrentView(getContext(), route);
        WidgetUpdater.updateAll(getContext());
        WidgetRefreshWorker.enqueuePeriodic(getContext());
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    /** Web → native (logout): wipe every widget-visible trace of the account. */
    @PluginMethod
    public void clearSnapshot(PluginCall call) {
        WidgetStore.clear(getContext());
        WidgetUpdater.updateAll(getContext());
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    /** Web ← native: route requested by a widget/deep link, consumed once. */
    @PluginMethod
    public void consumeRoute(PluginCall call) {
        String route = WidgetStore.consumePendingRoute(getContext());
        JSObject ret = new JSObject();
        ret.put("route", route);
        call.resolve(ret);
    }

    /** Web ← native: task ids toggled on the home-screen widget, consumed once. */
    @PluginMethod
    public void consumePendingToggles(PluginCall call) {
        JSONArray pending = WidgetStore.consumePendingToggles(getContext());
        JSArray ids = new JSArray();
        for (int i = 0; i < pending.length(); i++) ids.put(pending.optString(i, ""));
        JSObject ret = new JSObject();
        ret.put("taskIds", ids);
        call.resolve(ret);
    }

    /** Ask for notification permission (Android 13+); resolves current state. */
    @PluginMethod
    public void requestNotifications(PluginCall call) {
        boolean granted = true;
        if (Build.VERSION.SDK_INT >= 33) {
            granted = ActivityCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
            if (!granted && getActivity() != null) {
                ActivityCompat.requestPermissions(getActivity(),
                        new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7707);
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    /** Schedule a one-off widget refresh (e.g. after sync from the web app). */
    @PluginMethod
    public void scheduleRefresh(PluginCall call) {
        WidgetRefreshWorker.enqueueOneTime(getContext());
        WidgetUpdater.updateAll(getContext());
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }
}
