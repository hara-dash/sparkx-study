package com.studyspark.app;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.RelativeLayout;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import java.io.File;

public class MainActivity extends AppCompatActivity {

    public static final String TARGET_URL = "https://sparkx-study.lovable.app";
    public static final String OFFLINE_URL = "file:///android_asset/offline.html";
    public static final int FILE_CHOOSER_REQUEST_CODE = 1001;

    private WebView webView;
    private SwipeRefreshLayout swipeRefreshLayout;
    private ProgressBar topProgressBar;
    private FrameLayout fullscreenContainer;
    private RelativeLayout splashOverlay;
    private View errorView;
    private Button btnRetry;

    private ValueCallback<Uri[]> filePathCallback;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;

    private boolean splashHidden = false;
    private boolean isOfflinePageLoaded = false;
    private long backPressedTime = 0;
    private ConnectivityManager connectivityManager;
    private ConnectivityManager.NetworkCallback networkCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // System status bar and navigation bar styling
        Window window = getWindow();
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(ContextCompat.getColor(this, R.color.backgroundColor));
        window.setNavigationBarColor(ContextCompat.getColor(this, R.color.backgroundColor));

        WindowInsetsControllerCompat insetsController = new WindowInsetsControllerCompat(window, window.getDecorView());
        insetsController.setAppearanceLightStatusBars(false); // Bright white status icons
        insetsController.setAppearanceLightNavigationBars(false);

        setContentView(R.layout.activity_main);

        // 1. Bind Views
        webView = findViewById(R.id.webView);
        swipeRefreshLayout = findViewById(R.id.swipeRefreshLayout);
        topProgressBar = findViewById(R.id.topProgressBar);
        fullscreenContainer = findViewById(R.id.fullscreenContainer);
        splashOverlay = findViewById(R.id.splashOverlay);
        errorView = findViewById(R.id.errorView);
        btnRetry = findViewById(R.id.btnRetry);

        // 2. Configure SwipeRefreshLayout (Pull-To-Refresh)
        swipeRefreshLayout.setColorSchemeColors(Color.parseColor("#FFB703"), Color.parseColor("#FFC43D"));
        swipeRefreshLayout.setProgressBackgroundColorSchemeColor(Color.parseColor("#070E26"));
        swipeRefreshLayout.setOnRefreshListener(() -> {
            if (isNetworkAvailable()) {
                if (isOfflinePageLoaded) {
                    loadLiveApp();
                } else {
                    webView.reload();
                }
            } else {
                swipeRefreshLayout.setRefreshing(false);
                Toast.makeText(this, "Offline - Pull down when reconnected", Toast.LENGTH_SHORT).show();
            }
        });

        // Ensure swipe-to-refresh only triggers when scrolled to top
        webView.getViewTreeObserver().addOnScrollChangedListener(() -> {
            swipeRefreshLayout.setEnabled(webView.getScrollY() == 0 && customView == null);
        });

        btnRetry.setOnClickListener(v -> {
            errorView.setVisibility(View.GONE);
            loadLiveApp();
        });

        // 3. Configure Cookies & Storage
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            cookieManager.setAcceptThirdPartyCookies(webView, true);
        }

        // 4. Configure WebSettings
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);

        // Configure disk cache
        try {
            File cacheDir = new File(getCacheDir(), "webview_cache");
            if (!cacheDir.exists()) {
                cacheDir.mkdirs();
            }
        } catch (Exception ignored) {}

        applyOptimalCacheMode();

        // Custom User-Agent identifying native app
        String defaultUa = settings.getUserAgentString();
        settings.setUserAgentString(defaultUa + " StudySparkNative/1.2.0 (Android Native; SparkEngine)");

        webView.setBackgroundColor(ContextCompat.getColor(this, R.color.backgroundColor));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        // 5. Initialize ServiceWorker for PWA offline capabilities
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            try {
                ServiceWorkerController swController = ServiceWorkerController.getInstance();
                swController.getServiceWorkerWebSettings().setAllowContentAccess(true);
                swController.getServiceWorkerWebSettings().setAllowFileAccess(true);
                swController.getServiceWorkerWebSettings().setBlockNetworkLoads(false);
                swController.getServiceWorkerWebSettings().setCacheMode(
                        isNetworkAvailable() ? WebSettings.LOAD_DEFAULT : WebSettings.LOAD_CACHE_ELSE_NETWORK
                );
            } catch (Exception ignored) {}
        }

        // 6. Navigation handling
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                // Stay inside the native app for Study Spark and OAuth URLs
                if (url.contains("sparkx-study.lovable.app") ||
                    url.contains("study-x-sparks.lovable.app") ||
                    url.contains("supabase.co") ||
                    url.startsWith("https://accounts.google.com") ||
                    url.startsWith("file:///android_asset/")) {
                    return false;
                }
                // External links (whatsapp, mailto, etc) open in external apps
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(intent);
                    return true;
                } catch (Exception e) {
                    return false;
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                swipeRefreshLayout.setRefreshing(false);
                hideSplashWithAnimation();
                isOfflinePageLoaded = url.startsWith("file:///android_asset/");
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame()) {
                    swipeRefreshLayout.setRefreshing(false);
                    hideSplashWithAnimation();
                    // Load the rich offline study station instead of ugly 404/ERR screens
                    loadOfflineStation();
                }
            }
        });

        // 7. WebChromeClient for Progress, Fullscreen Video, and File Picker
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (newProgress < 100) {
                    topProgressBar.setVisibility(View.VISIBLE);
                    topProgressBar.setProgress(newProgress);
                } else {
                    topProgressBar.setProgress(100);
                    topProgressBar.animate()
                            .alpha(0.0f)
                            .setDuration(250)
                            .setListener(new AnimatorListenerAdapter() {
                                @Override
                                public void onAnimationEnd(Animator animation) {
                                    topProgressBar.setVisibility(View.GONE);
                                    topProgressBar.setAlpha(1.0f);
                                }
                            });
                }
            }

            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) {
                    onHideCustomView();
                    return;
                }
                customView = view;
                customViewCallback = callback;
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
                fullscreenContainer.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                fullscreenContainer.setVisibility(View.VISIBLE);
                swipeRefreshLayout.setVisibility(View.GONE);
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
                fullscreenContainer.removeView(customView);
                fullscreenContainer.setVisibility(View.GONE);
                swipeRefreshLayout.setVisibility(View.VISIBLE);
                if (customViewCallback != null) {
                    customViewCallback.onCustomViewHidden();
                    customViewCallback = null;
                }
                customView = null;
            }

            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (MainActivity.this.filePathCallback != null) {
                    MainActivity.this.filePathCallback.onReceiveValue(null);
                }
                MainActivity.this.filePathCallback = filePathCallback;

                Intent intent = fileChooserParams.createIntent();
                try {
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST_CODE);
                } catch (Exception e) {
                    MainActivity.this.filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        // 8. Hardware Back Button Handling
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (customView != null) {
                    // Close fullscreen video
                    webView.getWebChromeClient().onHideCustomView();
                } else if (isOfflinePageLoaded) {
                    // If on offline station, attempt to resume live app or exit
                    if (isNetworkAvailable()) {
                        loadLiveApp();
                    } else {
                        checkExitPrompt();
                    }
                } else if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    checkExitPrompt();
                }
            }
        });

        // 9. Network Monitoring for Automatic Reconnection
        setupNetworkMonitoring();

        // 10. Initial Page Load
        if (isNetworkAvailable()) {
            loadLiveApp();
        } else {
            loadOfflineStation();
        }
    }

    private void applyOptimalCacheMode() {
        if (isNetworkAvailable()) {
            webView.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);
        } else {
            webView.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
        }
    }

    private void loadLiveApp() {
        isOfflinePageLoaded = false;
        applyOptimalCacheMode();
        webView.loadUrl(TARGET_URL);
    }

    private void loadOfflineStation() {
        isOfflinePageLoaded = true;
        webView.loadUrl(OFFLINE_URL);
    }

    private boolean isNetworkAvailable() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network network = cm.getActiveNetwork();
                if (network == null) return false;
                NetworkCapabilities caps = cm.getNetworkCapabilities(network);
                return caps != null && (
                        caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                        caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ||
                        caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                );
            } else {
                android.net.NetworkInfo info = cm.getActiveNetworkInfo();
                return info != null && info.isConnected();
            }
        } catch (Exception e) {
            return false;
        }
    }

    private void setupNetworkMonitoring() {
        try {
            connectivityManager = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (connectivityManager == null) return;

            networkCallback = new ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(@NonNull Network network) {
                    runOnUiThread(() -> {
                        // When network restores and user is on offline page or error view, auto-reload live app!
                        if (isOfflinePageLoaded || errorView.getVisibility() == View.VISIBLE) {
                            Toast.makeText(MainActivity.this, "Back online! Resuming Study Spark...", Toast.LENGTH_SHORT).show();
                            errorView.setVisibility(View.GONE);
                            loadLiveApp();
                        }
                    });
                }
            };

            NetworkRequest request = new NetworkRequest.Builder()
                    .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    .build();
            connectivityManager.registerNetworkCallback(request, networkCallback);
        } catch (Exception ignored) {}
    }

    private void checkExitPrompt() {
        if (System.currentTimeMillis() - backPressedTime < 2000) {
            finish();
        } else {
            backPressedTime = System.currentTimeMillis();
            Toast.makeText(MainActivity.this, "Press back again to exit", Toast.LENGTH_SHORT).show();
        }
    }

    private void hideSplashWithAnimation() {
        if (splashHidden) return;
        splashHidden = true;
        splashOverlay.animate()
                .alpha(0.0f)
                .setDuration(350)
                .setListener(new AnimatorListenerAdapter() {
                    @Override
                    public void onAnimationEnd(Animator animation) {
                        splashOverlay.setVisibility(View.GONE);
                    }
                });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST_CODE) {
            if (filePathCallback != null) {
                Uri[] results = null;
                if (resultCode == RESULT_OK && data != null) {
                    if (data.getData() != null) {
                        results = new Uri[]{data.getData()};
                    } else if (data.getClipData() != null) {
                        int count = data.getClipData().getItemCount();
                        results = new Uri[count];
                        for (int i = 0; i < count; i++) {
                            results[i] = data.getClipData().getItemAt(i).getUri();
                        }
                    }
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            }
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (connectivityManager != null && networkCallback != null) {
            try {
                connectivityManager.unregisterNetworkCallback(networkCallback);
            } catch (Exception ignored) {}
        }
    }
}
