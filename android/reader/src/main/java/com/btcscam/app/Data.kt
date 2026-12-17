package com.btcscam.app

import android.app.Application
import android.content.Context
import androidx.glance.appwidget.updateAll
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.decode.SvgDecoder
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.text.NumberFormat
import java.util.Currency
import java.util.Locale
import java.util.concurrent.TimeUnit

const val BASE_URL: String = BuildConfig.BASE_URL

/** The currencies the site can quote Bitcoin in (see /api/app/price). */
val CURRENCIES = listOf(
    "USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "CNY", "BRL", "MXN", "NGN",
    "ZAR", "AED", "SAR", "SGD", "HKD", "KRW", "TRY", "RUB", "IDR", "PHP", "THB", "VND",
    "PKR", "BDT", "PLN", "SEK", "NOK", "DKK", "NZD", "ARS", "UAH", "ILS", "MYR",
)

/**
 * The last feed and price the app fetched, kept on the phone so the screens and the
 * home-screen widgets have something to show at once, and offline.
 */
object Store {
    /** Goes up every time new data is saved; screens and widgets redraw when it does. */
    val version = MutableStateFlow(0)

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("cache", Context.MODE_PRIVATE)

    /** The reader's currency: the one they picked, else their region's, else US dollars. */
    fun currency(ctx: Context): String =
        prefs(ctx).getString("currency", null)
            ?: runCatching { Currency.getInstance(Locale.getDefault()).currencyCode }.getOrNull()
                ?.takeIf { it in CURRENCIES }
            ?: "USD"

    fun setCurrency(ctx: Context, code: String) {
        prefs(ctx).edit().putString("currency", code).remove("price").apply()
        version.value++
    }

    fun feed(ctx: Context): JSONObject? = json(ctx, "feed")

    /** The saved price, but only if it is for the currency now chosen. */
    fun price(ctx: Context): JSONObject? =
        json(ctx, "price")?.takeIf { it.optString("currency") == currency(ctx) }

    private fun json(ctx: Context, key: String): JSONObject? =
        prefs(ctx).getString(key, null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    private fun fetch(path: String): JSONObject {
        val conn = URL(BASE_URL + path).openConnection() as HttpURLConnection
        try {
            conn.connectTimeout = 15_000
            conn.readTimeout = 20_000
            if (conn.responseCode != 200) throw java.io.IOException("HTTP ${conn.responseCode}")
            return JSONObject(conn.inputStream.bufferedReader().use { it.readText() })
        } finally {
            conn.disconnect()
        }
    }

    /** Fetches the feed and the price, saves what arrived, and redraws the widgets. */
    suspend fun refresh(ctx: Context): Boolean {
        val app = ctx.applicationContext
        val (feed, price) = withContext(Dispatchers.IO) {
            val code = currency(app)
            runCatching { fetch("/api/app/feed") }.getOrNull() to
                runCatching { fetch("/api/app/price?currency=$code") }.getOrNull()
                    ?.takeIf { it.has("price") }
                    ?.put("fetchedAt", System.currentTimeMillis())
        }
        val edit = prefs(app).edit()
        feed?.let { edit.putString("feed", it.toString()) }
        price?.let { edit.putString("price", it.toString()) }
        edit.apply()
        version.value++
        PriceWidget().updateAll(app)
        AlertsWidget().updateAll(app)
        ScamCastWidget().updateAll(app)
        return feed != null
    }
}

fun JSONArray?.objects(): List<JSONObject> =
    if (this == null) emptyList() else (0 until length()).mapNotNull { optJSONObject(it) }

fun JSONObject.text(key: String): String? =
    if (isNull(key)) null else optString(key).takeIf { it.isNotBlank() }

fun formatPrice(price: Double, code: String): String {
    val format = NumberFormat.getCurrencyInstance(Locale.getDefault())
    runCatching { format.currency = Currency.getInstance(code) }
    format.maximumFractionDigits = if (price >= 1000) 0 else 2
    return format.format(price)
}

fun formatChange(pct: Double): String = String.format(Locale.US, "%+.2f%%", pct)

/** Keeps the cache, and so the widgets, fresh about every 30 minutes while there is a connection. */
class RefreshWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        Store.refresh(applicationContext)
        return Result.success()
    }

    companion object {
        private val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

        fun schedule(ctx: Context) {
            WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(
                "refresh",
                ExistingPeriodicWorkPolicy.KEEP,
                PeriodicWorkRequestBuilder<RefreshWorker>(30, TimeUnit.MINUTES).setConstraints(online).build(),
            )
        }

        fun now(ctx: Context) {
            WorkManager.getInstance(ctx).enqueueUniqueWork(
                "refresh-now",
                ExistingWorkPolicy.KEEP,
                OneTimeWorkRequestBuilder<RefreshWorker>().setConstraints(online).build(),
            )
        }
    }
}

class App : Application(), ImageLoaderFactory {
    override fun onCreate() {
        super.onCreate()
        RefreshWorker.schedule(this)
    }

    // Some of the site's cover pictures are SVG drawings, which need their own decoder.
    override fun newImageLoader(): ImageLoader =
        ImageLoader.Builder(this).components { add(SvgDecoder.Factory()) }.crossfade(true).build()
}
