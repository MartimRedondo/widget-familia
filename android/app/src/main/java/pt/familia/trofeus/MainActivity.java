package pt.familia.trofeus;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Mostra a página do evento. Só a própria página fica dentro da app. */
public class MainActivity extends Activity {
    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF17352B);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.addJavascriptInterface(new Bridge(), "TrofeusApp");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (r.getUrl().toString().startsWith(BuildConfig.PAGE_URL)) return false;
                if ("https".equals(r.getUrl().getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                    } catch (android.content.ActivityNotFoundException ignored) { }
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                v.loadDataWithBaseURL(null,
                    "<meta name=viewport content='width=device-width'><body style='background:#17352B;color:#F5F3EA;font:18px sans-serif;padding:80px 24px'>"
                        + "<p>Sem ligação à internet.</p><p><a style='color:#F0D28A' href='" + page() + "'>Tentar outra vez</a></p>",
                    "text/html", "utf-8", null);
            }
        });
        setContentView(web);
        web.loadUrl(page());
    }

    String page() {
        return BuildConfig.PAGE_URL;
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onStop() {
        super.onStop();
        TrophyWidget.refresh(this);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        @JavascriptInterface
        public void refreshWidget() {
            TrophyWidget.refresh(MainActivity.this);
        }

        /** Os widgets que estão no ecrã: [{key, size, choice}]. */
        @JavascriptInterface
        public String widgets() {
            JSONArray out = new JSONArray();
            for (int id : TrophyWidget.ids(MainActivity.this)) {
                float[] r = TrophyWidget.room(MainActivity.this, id);
                try {
                    out.put(new JSONObject().put("key", String.valueOf(id)).put("size", Art.size(r[0], r[1]))
                        .put("choice", new JSONObject(Trophies.prefs(MainActivity.this).getString("c" + id, "{}"))));
                } catch (JSONException ignored) { }
            }
            return out.toString();
        }

        @JavascriptInterface
        public void saveWidget(String key, String choice) {
            Trophies.prefs(MainActivity.this).edit().putString("c" + key, choice).commit();
            TrophyWidget.refresh(MainActivity.this);
        }

        @JavascriptInterface
        public void done() {
            runOnUiThread(() -> { if (MainActivity.this instanceof ConfigActivity) finish(); });
        }

        @JavascriptInterface
        public void pinWidget() {
            runOnUiThread(() -> {
                AppWidgetManager m = getSystemService(AppWidgetManager.class);
                if (m == null || !m.isRequestPinAppWidgetSupported()
                        || !m.requestPinAppWidget(new ComponentName(MainActivity.this, TrophyWidget.class), null, null)) {
                    Toast.makeText(MainActivity.this, R.string.pin_help, Toast.LENGTH_LONG).show();
                }
            });
        }
    }
}
