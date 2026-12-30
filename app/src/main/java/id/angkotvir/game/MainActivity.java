package id.angkotvir.game;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Locale;

/** Layar tunggal: menampilkan game (assets/www) dalam WebView layar penuh. */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";

    private WebView web;
    private float insetLeft;
    private float insetRight;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        createWeb();
    }

    @SuppressWarnings("SetJavaScriptEnabled")
    private void createWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(17, 23, 26));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " AngkotApp");

        web.setWebViewClient(new LocalClient());
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 28) {
                DisplayCutout c = insets.getDisplayCutout();
                float d = getResources().getDisplayMetrics().density;
                insetLeft = c == null ? 0 : c.getSafeInsetLeft() / d;
                insetRight = c == null ? 0 : c.getSafeInsetRight() / d;
                sendInsets();
            }
            return insets;
        });
        setContentView(web);
        hideBars();
        web.loadUrl(START);
    }

    /** Supaya tombol tidak tertutup poni/lubang kamera. */
    private void sendInsets() {
        if (web == null) return;
        web.evaluateJavascript(String.format(Locale.US,
                "(function(s){s.setProperty('--s','%.1fpx');s.setProperty('--e','%.1fpx')})(document.documentElement.style)",
                insetLeft, insetRight), null);
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** Tombol kembali: jeda dulu, baru keluar dari menu utama. */
    private void goBack() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("window.onBackKey?window.onBackKey():0", r -> {
            if (!"1".equals(r)) finish();
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        goBack();
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        hideBars();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Menyajikan berkas dari assets/www seolah-olah dari https, tanpa internet. */
    private class LocalClient extends WebViewClient {

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            if (!HOST.equals(req.getUrl().getHost())) return empty();
            String path = req.getUrl().getPath();
            if (path == null || path.equals("/")) path = "/index.html";
            if (path.contains("..")) return empty();
            try {
                return new WebResourceResponse(mime(path), isText(path) ? "utf-8" : null,
                        getAssets().open("www" + path, AssetManager.ACCESS_STREAMING));
            } catch (IOException e) {
                return empty();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return !HOST.equals(req.getUrl().getHost());
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            sendInsets();
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // Memori habis di HP lawas: muat ulang game, jangan force close.
            view.destroy();
            web = null;
            createWeb();
            return true;
        }

        private WebResourceResponse empty() {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }

        private boolean isText(String p) {
            return p.endsWith(".html") || p.endsWith(".js") || p.endsWith(".css");
        }

        private String mime(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".jpg")) return "image/jpeg";
            if (p.endsWith(".webp")) return "image/webp";
            if (p.endsWith(".woff")) return "font/woff";
            return "application/octet-stream";
        }
    }
}
