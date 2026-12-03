package com.planix.app;

import android.net.Uri;
import android.os.Build;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Map;

/**
 * Next.js genera un HTML por ruta (`/alarms/index.html`). El servidor local de
 * Capacitor solo resuelve la ruta raíz, por lo que este cliente sirve el
 * `index.html` correspondiente a cada ruta limpia sin cambiar la URL.
 */
public class DeepLinkWebViewClient extends BridgeWebViewClient {

  private final Bridge bridge;

  public DeepLinkWebViewClient(Bridge bridge) {
    super(bridge);
    this.bridge = bridge;
  }

  @Override
  public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
    Uri url = request.getUrl();
    if (isLocalCleanPath(url)) {
      Uri rewritten = url.buildUpon().encodedPath(rewritePath(url.getEncodedPath())).build();
      return bridge.getLocalServer()
        .shouldInterceptRequest(new RewrittenRequest(request, rewritten));
    }
    return super.shouldInterceptRequest(view, request);
  }

  private boolean isLocalCleanPath(Uri url) {
    if (url == null) return false;
    if (!"https".equalsIgnoreCase(url.getScheme())) return false;
    if (!"localhost".equalsIgnoreCase(url.getHost())) return false;
    String path = url.getPath();
    if (path == null || path.isEmpty() || "/".equals(path)) return false;
    // Las rutas con extensión (/_next/..., .css, .js, .png) ya las sirve Capacitor.
    return !path.contains(".");
  }

  private String rewritePath(String encodedPath) {
    if (encodedPath == null || encodedPath.isEmpty()) return "/index.html";
    if (!encodedPath.endsWith("/")) encodedPath += "/";
    return encodedPath + "index.html";
  }

  /** Delega en la petición original pero cambia la URL al archivo estático. */
  private static class RewrittenRequest implements WebResourceRequest {

    private final WebResourceRequest original;
    private final Uri url;

    RewrittenRequest(WebResourceRequest original, Uri url) {
      this.original = original;
      this.url = url;
    }

    @Override
    public Uri getUrl() {
      return url;
    }

    @Override
    public boolean isForMainFrame() {
      return original.isForMainFrame();
    }

    @Override
    public boolean hasGesture() {
      return original.hasGesture();
    }

    @Override
    public boolean isRedirect() {
      if (Build.VERSION.SDK_INT < 24) return false;
      return original.isRedirect();
    }

    @Override
    public String getMethod() {
      return original.getMethod();
    }

    @Override
    public Map<String, String> getRequestHeaders() {
      return original.getRequestHeaders();
    }
  }
}
