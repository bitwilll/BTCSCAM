package com.btcscam.admin

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** A reply from the site that says no: `status` is the HTTP status, `message` is what to show. */
class ApiException(val status: Int, message: String) : Exception(message)

/** What the app remembers between launches. Kept in the app's private storage. */
object Session {
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("session", Context.MODE_PRIVATE)

    fun token(ctx: Context): String? = prefs(ctx).getString("token", null)

    fun user(ctx: Context): JSONObject? =
        prefs(ctx).getString("user", null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    fun can(ctx: Context, privilege: String): Boolean {
        val list = user(ctx)?.optJSONArray("privileges") ?: return false
        return (0 until list.length()).any { list.optString(it) == privilege }
    }

    fun signIn(ctx: Context, token: String, user: JSONObject) {
        prefs(ctx).edit().putString("token", token).putString("user", user.toString())
            .remove("lastOrder").apply()
    }

    fun saveUser(ctx: Context, user: JSONObject) {
        prefs(ctx).edit().putString("user", user.toString()).apply()
    }

    fun signOut(ctx: Context) {
        prefs(ctx).edit().clear().apply()
    }

    /** The time of the newest order the app has already seen (ISO, as the site sent it). */
    fun lastOrder(ctx: Context): String? = prefs(ctx).getString("lastOrder", null)

    fun setLastOrder(ctx: Context, iso: String) {
        prefs(ctx).edit().putString("lastOrder", iso).apply()
    }
}

object Api {
    val baseUrl: String = BuildConfig.BASE_URL

    fun enc(value: String): String = URLEncoder.encode(value, "UTF-8")

    /** One request to the site. Blocks, so call it through [io]. */
    fun request(ctx: Context, method: String, path: String, body: JSONObject? = null): JSONObject {
        val conn = URL(baseUrl + path).openConnection() as HttpURLConnection
        try {
            conn.requestMethod = method
            conn.connectTimeout = 15_000
            conn.readTimeout = 20_000
            conn.instanceFollowRedirects = false
            conn.setRequestProperty("Accept", "application/json")
            Session.token(ctx)?.let { conn.setRequestProperty("Authorization", "Bearer $it") }
            if (body != null) {
                conn.doOutput = true
                conn.setRequestProperty("Content-Type", "application/json")
                conn.outputStream.use { it.write(body.toString().toByteArray()) }
            }
            val status = conn.responseCode
            val text = (if (status < 400) conn.inputStream else conn.errorStream)
                ?.bufferedReader()?.use { it.readText() } ?: ""
            val json = runCatching { JSONObject(text) }.getOrNull()
            if (status !in 200..299 || json == null) {
                throw ApiException(status, json?.optString("error")?.takeIf { it.isNotBlank() }
                    ?: "The site did not answer as expected ($status).")
            }
            return json
        } finally {
            conn.disconnect()
        }
    }

    fun get(ctx: Context, path: String) = request(ctx, "GET", path)
    fun post(ctx: Context, path: String, body: JSONObject) = request(ctx, "POST", path, body)
}

suspend fun <T> io(block: () -> T): T = withContext(Dispatchers.IO) { block() }

fun JSONArray?.objects(): List<JSONObject> =
    if (this == null) emptyList() else (0 until length()).mapNotNull { optJSONObject(it) }

/** A string field, or null when it is missing, JSON null or blank. */
fun JSONObject.text(key: String): String? =
    if (isNull(key)) null else optString(key).takeIf { it.isNotBlank() }
