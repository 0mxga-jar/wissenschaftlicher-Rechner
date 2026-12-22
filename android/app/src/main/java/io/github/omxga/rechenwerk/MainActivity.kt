package io.github.omxga.rechenwerk

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import java.io.FileNotFoundException

/**
 * Zeigt den Rechner im Vollbild. Oberfläche und Rechenkern sind der Web-Build aus `dist/`, der komplett
 * in der APK steckt; geladen wird ausschließlich von dort.
 */
class MainActivity : Activity() {
    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private val prefs by lazy { getSharedPreferences("app", MODE_PRIVATE) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        root = FrameLayout(this)
        root.setOnApplyWindowInsetsListener { v, insets ->
            if (Build.VERSION.SDK_INT >= 30) {
                val i = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                v.setPadding(i.left, i.top, i.right, i.bottom)
                WindowInsets.CONSUMED
            } else insets
        }
        setContentView(root)
        createWebView()
        applyTheme(prefs.getBoolean("dark", true))
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createWebView() {
        web = WebView(this)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true // Verlauf, Variablen, Einstellungen
            allowFileAccess = false
            allowContentAccess = false
            textZoom = 100 // die Tasten sind fest eingeteilt
        }
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.isVerticalScrollBarEnabled = false
        web.isHapticFeedbackEnabled = false
        web.setOnLongClickListener { true } // kein Textauswahl-Menü auf den Tasten
        web.webViewClient = Assets()
        web.addJavascriptInterface(Bridge(), "RechenwerkAndroid")
        root.addView(web, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        web.loadUrl(ORIGIN + "index.html")
    }

    @Suppress("DEPRECATION")
    private fun applyTheme(dark: Boolean) {
        val color = if (dark) Color.BLACK else Color.WHITE
        window.setBackgroundDrawable(ColorDrawable(color))
        root.setBackgroundColor(color)
        web.setBackgroundColor(color)
        window.statusBarColor = color
        window.navigationBarColor = color
        if (Build.VERSION.SDK_INT >= 30) {
            val light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if (dark) 0 else light, light)
        } else {
            window.decorView.systemUiVisibility = if (dark) 0
            else View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        }
    }

    /** Zurück schließt zuerst einen offenen Dialog, danach die App. */
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("window.rechenwerkBack ? window.rechenwerkBack() : false") { handled ->
            if (handled != "true") moveTaskToBack(true)
        }
    }

    override fun onDestroy() {
        root.removeView(web)
        web.destroy()
        super.onDestroy()
    }

    /** Aufrufe aus der Web-Oberfläche (src/ui/native.ts) */
    private inner class Bridge {
        @JavascriptInterface
        fun setTheme(dark: Boolean) {
            prefs.edit().putBoolean("dark", dark).apply()
            runOnUiThread { applyTheme(dark) }
        }
    }

    /** Beantwortet jede Anfrage aus den mitgelieferten Dateien, nichts geht ins Netz. */
    private inner class Assets : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse {
            val url = request.url
            if (request.url.toString().startsWith(ORIGIN)) {
                val path = url.path.orEmpty().trimStart('/').ifEmpty { "index.html" }
                try {
                    return WebResourceResponse(mime(path), "utf-8", assets.open(path))
                } catch (_: FileNotFoundException) {
                    // unten: 404
                }
            }
            return WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())
        }

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
            !request.url.toString().startsWith(ORIGIN)

        /** Beendet Android den Anzeige-Prozess (z. B. bei wenig Speicher), wird neu geladen statt abzustürzen. */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            root.removeView(view)
            view.destroy()
            createWebView()
            applyTheme(prefs.getBoolean("dark", true))
            return true
        }

        private fun mime(path: String): String = when (path.substringAfterLast('.')) {
            "html" -> "text/html"
            "js" -> "text/javascript"
            "css" -> "text/css"
            "woff2" -> "font/woff2"
            "svg" -> "image/svg+xml"
            "png" -> "image/png"
            "webmanifest" -> "application/manifest+json"
            else -> "application/octet-stream"
        }
    }

    private companion object {
        // von Google für mitgelieferte Dateien reservierte Adresse, wird nie wirklich aufgerufen
        const val ORIGIN = "https://appassets.androidplatform.net/"
    }
}
