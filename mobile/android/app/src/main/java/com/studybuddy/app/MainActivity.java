package com.studybuddy.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;

import com.studybuddy.app.bridge.SbBridgePlugin;
import com.studybuddy.app.widgets.WidgetStore;
import com.studybuddy.app.widgets.WidgetUpdater;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SbBridgePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        extractRoute(getIntent());
        // Android Back: in-app page → Dashboard first; on Dashboard → exit.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                String current = WidgetStore.currentView(MainActivity.this);
                boolean wentDashboard = false;
                if (current != null && !current.isEmpty() && !"dashboard".equals(current)) {
                    try {
                        if (getBridge() != null && getBridge().getWebView() != null) {
                            final android.webkit.WebView wv = getBridge().getWebView();
                            wv.post(() -> wv.evaluateJavascript("(window.__sbShowView && window.__sbShowView('dashboard')) || false", null));
                            wentDashboard = true;
                        }
                    } catch (Exception ignored) {
                        wentDashboard = false;
                    }
                }
                if (wentDashboard) {
                    WidgetStore.setCurrentView(MainActivity.this, "dashboard");
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        extractRoute(intent);
    }

    /**
     * Widget taps and studybuddy:// deep links arrive either as an "sb_route"
     * extra or as a VIEW intent (studybuddy://app/daily). The route is stored
     * once and consumed by the web app via SbBridge.consumeRoute().
     */
    private void extractRoute(Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra("sb_route");
        if ((route == null || route.isEmpty()) && Intent.ACTION_VIEW.equals(intent.getAction())) {
            Uri data = intent.getData();
            if (data != null) {
                String path = data.getPath();
                if (path != null && path.length() > 1) {
                    route = path.substring(path.lastIndexOf('/') + 1);
                }
            }
        }
        if (WidgetUpdater.isKnownRoute(route)) {
            WidgetStore.setPendingRoute(this, route);
        }
    }
}
