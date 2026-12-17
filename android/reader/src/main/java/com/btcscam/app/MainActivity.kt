package com.btcscam.app

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Card
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import coil.compose.AsyncImage
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

class MainActivity : ComponentActivity() {
    private val tab = mutableIntStateOf(TAB_NEWS)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        tab.intValue = intent.getIntExtra(EXTRA_TAB, TAB_NEWS)
        setContent {
            AppTheme {
                Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    Reader(tab.intValue) { tab.intValue = it }
                }
            }
        }
    }

    // A widget was tapped while the app was already open.
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.hasExtra(EXTRA_TAB)) tab.intValue = intent.getIntExtra(EXTRA_TAB, TAB_NEWS)
    }

    companion object {
        const val EXTRA_TAB = "tab"
        const val TAB_NEWS = 0
        const val TAB_ALERTS = 1
        const val TAB_SCAMCAST = 2
        const val TAB_BITCOIN = 3
    }
}

// The site's own colours (src/app/globals.css).
private val Light = lightColorScheme(
    primary = Color(0xFF101010), onPrimary = Color(0xFFFCFBF9),
    secondary = Color(0xFF9C5A06), onSecondary = Color.White,
    secondaryContainer = Color(0xFFF1EDE2), onSecondaryContainer = Color(0xFF101010),
    background = Color(0xFFFCFBF9), onBackground = Color(0xFF101010),
    surface = Color(0xFFFCFBF9), onSurface = Color(0xFF101010),
    surfaceVariant = Color(0xFFF1EDE2), onSurfaceVariant = Color(0xFF5C5850),
    surfaceContainer = Color(0xFFF6F3EC), surfaceContainerHigh = Color(0xFFF1EDE2),
    surfaceContainerLow = Color(0xFFF6F3EC), surfaceContainerHighest = Color(0xFFE9E5DA),
    outline = Color(0xFFB9B4A8), outlineVariant = Color(0xFFE4E1DB),
    error = Color(0xFFB3261E),
)
private val Dark = darkColorScheme(
    primary = Color(0xFFEFEBE3), onPrimary = Color(0xFF131210),
    secondary = Color(0xFFE9A857), onSecondary = Color(0xFF131210),
    secondaryContainer = Color(0xFF282621), onSecondaryContainer = Color(0xFFEFEBE3),
    background = Color(0xFF131210), onBackground = Color(0xFFEFEBE3),
    surface = Color(0xFF131210), onSurface = Color(0xFFEFEBE3),
    surfaceVariant = Color(0xFF282621), onSurfaceVariant = Color(0xFFB0AA9D),
    surfaceContainer = Color(0xFF1A1916), surfaceContainerHigh = Color(0xFF282621),
    surfaceContainerLow = Color(0xFF1A1916), surfaceContainerHighest = Color(0xFF33312B),
    outline = Color(0xFF6B675E), outlineVariant = Color(0xFF33312B),
    error = Color(0xFFF2B8B5),
)

@Composable
private fun AppTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) Dark else Light, content = content)
}

private val dayFormat = DateTimeFormatter.ofPattern("d MMM yyyy")

private fun day(iso: String?): String =
    runCatching { dayFormat.format(Instant.parse(iso).atZone(ZoneId.systemDefault())) }.getOrDefault("")

private fun absolute(url: String): String = if (url.startsWith("/")) BASE_URL + url else url

private val TABS: List<Pair<String, ImageVector>> = listOf(
    "News" to Icons.Filled.Home,
    "Alerts" to Icons.Filled.Warning,
    "ScamCast" to Icons.Filled.PlayArrow,
    "Bitcoin" to Icons.Filled.Star,
)

@Composable
private fun Reader(tab: Int, onTab: (Int) -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val version by Store.version.collectAsState()
    val feed = remember(version) { Store.feed(ctx) }
    var refreshing by remember { mutableStateOf(false) }
    var offline by remember { mutableStateOf(false) }
    var page by remember { mutableStateOf<String?>(null) } // a site page open over the tabs

    fun refresh() {
        if (refreshing) return
        refreshing = true
        scope.launch {
            offline = !Store.refresh(ctx)
            refreshing = false
        }
    }
    LaunchedEffect(Unit) { refresh() }

    page?.let { url ->
        SitePage(url, onClose = { page = null })
        return
    }

    Scaffold(
        topBar = {
            Column(Modifier.statusBarsPadding()) {
                Row(
                    Modifier.fillMaxWidth().padding(start = 16.dp, end = 4.dp, top = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text("BTCSCAM", fontFamily = FontFamily.Serif, fontWeight = FontWeight.Black, fontSize = 26.sp)
                    IconButton(onClick = { refresh() }) { Icon(Icons.Filled.Refresh, contentDescription = "Refresh") }
                }
                if (refreshing) LinearProgressIndicator(Modifier.fillMaxWidth()) else HorizontalDivider()
                if (offline) {
                    Text(
                        if (feed == null) "Could not reach BTCSCAM. Check the connection and refresh."
                        else "Offline: showing what was loaded last time.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp),
                    )
                }
            }
        },
        bottomBar = {
            NavigationBar {
                TABS.forEachIndexed { i, (title, icon) ->
                    NavigationBarItem(
                        selected = tab == i,
                        onClick = { onTab(i) },
                        icon = { Icon(icon, contentDescription = null) },
                        label = { Text(title) },
                    )
                }
            }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            when (tab) {
                MainActivity.TAB_ALERTS -> Alerts(feed?.optJSONArray("alerts").objects())
                MainActivity.TAB_SCAMCAST -> ScamCast(feed?.optJSONArray("scamcast").objects()) { page = it }
                MainActivity.TAB_BITCOIN -> Bitcoin(version, onChanged = { refresh() })
                else -> News(feed?.optJSONArray("articles").objects()) { page = it }
            }
        }
    }
}

@Composable
private fun Empty(text: String) {
    Box(Modifier.fillMaxSize().padding(32.dp), contentAlignment = Alignment.Center) {
        Text(text, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun Kicker(text: String, color: Color = MaterialTheme.colorScheme.secondary) {
    Text(text.uppercase(), color = color, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.8.sp)
}

@Composable
private fun News(articles: List<JSONObject>, open: (String) -> Unit) {
    if (articles.isEmpty()) return Empty("No stories loaded yet.")
    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
        items(articles, key = { it.optString("slug") }) { a ->
            val lead = a === articles.first()
            Column(
                Modifier.fillMaxWidth().clickable { open("$BASE_URL/article/${a.optString("slug")}") },
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                val cover = a.text("coverImageUrl")
                if (lead && cover != null) {
                    AsyncImage(
                        model = absolute(cover), contentDescription = null, contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(10.dp))
                            .background(MaterialTheme.colorScheme.surfaceVariant),
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Kicker(a.text("kicker") ?: a.optString("category").replace('-', ' '))
                        Text(
                            a.optString("title"),
                            fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold,
                            fontSize = if (lead) 24.sp else 18.sp, lineHeight = if (lead) 29.sp else 23.sp,
                        )
                        if (lead) a.text("dek")?.let {
                            Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 3, overflow = TextOverflow.Ellipsis)
                        }
                        Text(
                            listOfNotNull(a.text("author"), day(a.text("publishedAt")).takeIf { it.isNotBlank() }, "${a.optInt("readMinutes")} min read")
                                .joinToString(" · "),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    if (!lead && cover != null) {
                        AsyncImage(
                            model = absolute(cover), contentDescription = null, contentScale = ContentScale.Crop,
                            modifier = Modifier.size(84.dp).clip(RoundedCornerShape(8.dp))
                                .background(MaterialTheme.colorScheme.surfaceVariant),
                        )
                    }
                }
                HorizontalDivider(Modifier.padding(top = 10.dp))
            }
        }
    }
}

@Composable
private fun Alerts(alerts: List<JSONObject>) {
    if (alerts.isEmpty()) return Empty("No scam alerts right now.")
    var openId by remember { mutableStateOf<String?>(null) }
    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items(alerts, key = { it.optString("id") }) { a ->
            val id = a.optString("id")
            val severity = a.optString("severity")
            Card(Modifier.fillMaxWidth().clickable { openId = if (openId == id) null else id }) {
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Kicker(
                        listOfNotNull(severity, a.text("chain"), day(a.text("createdAt"))).joinToString(" · "),
                        if (severity == "elevated") MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.error,
                    )
                    Text(a.optString("title"), fontWeight = FontWeight.SemiBold)
                    a.text("body")?.let {
                        Text(
                            it, color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = if (openId == id) Int.MAX_VALUE else 2, overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ScamCast(episodes: List<JSONObject>, open: (String) -> Unit) {
    if (episodes.isEmpty()) return Empty("No episodes loaded yet.")
    val ctx = LocalContext.current
    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items(episodes, key = { it.optString("slug") }) { e ->
            // An episode hosted elsewhere opens in the browser or its own app; the rest open the site's desk.
            Card(Modifier.fillMaxWidth().clickable {
                val media = e.text("mediaUrl")
                if (media == null) open("$BASE_URL/scamcast")
                else runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(absolute(media)))) }
            }) {
                Row(Modifier.padding(14.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.PlayArrow, contentDescription = null, tint = MaterialTheme.colorScheme.secondary, modifier = Modifier.size(32.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Kicker(listOfNotNull(e.optString("kind"), e.text("duration"), day(e.text("publishedAt"))).joinToString(" · "))
                        Text(e.optString("title"), fontWeight = FontWeight.SemiBold)
                        Text(e.optString("description"), color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    }
                }
            }
        }
    }
}

@Composable
private fun Bitcoin(version: Int, onChanged: () -> Unit) {
    val ctx = LocalContext.current
    val code = remember(version) { Store.currency(ctx) }
    val price = remember(version) { Store.price(ctx) }
    var menu by remember { mutableStateOf(false) }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Kicker("Bitcoin price")
        if (price == null) {
            Text("Loading the price in $code…", color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else {
            Text(formatPrice(price.optDouble("price"), code), fontFamily = FontFamily.Serif, fontWeight = FontWeight.Black, fontSize = 44.sp)
            val change = price.optDouble("changePct24h")
            if (!change.isNaN()) {
                Text(
                    "${formatChange(change)} in the last 24 hours",
                    color = if (change >= 0) Color(0xFF2E8B57) else MaterialTheme.colorScheme.error,
                    fontWeight = FontWeight.SemiBold,
                )
            }
        }
        Box(Modifier.padding(top = 12.dp)) {
            OutlinedButton(onClick = { menu = true }) { Text("Currency: $code") }
            DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                CURRENCIES.forEach { c ->
                    DropdownMenuItem(
                        text = { Text(c) },
                        onClick = {
                            menu = false
                            Store.setCurrency(ctx, c)
                            onChanged()
                        },
                    )
                }
            }
        }
        Text(
            "This is also the currency the home-screen price widget uses. To add a widget, press and hold an empty part of your home screen, choose Widgets, then BTCSCAM.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 12.dp),
        )
    }
}

/** A page of the site (a story, the ScamCast desk) shown inside the app. */
@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun SitePage(url: String, onClose: () -> Unit) {
    BackHandler(onBack = onClose)
    val siteHost = remember { Uri.parse(BASE_URL).host }
    Column(Modifier.fillMaxSize().safeDrawingPadding()) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onClose) { Icon(Icons.Filled.Close, contentDescription = "Close") }
            Text("BTCSCAM", fontFamily = FontFamily.Serif, fontWeight = FontWeight.Black)
        }
        HorizontalDivider()
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { context ->
                WebView(context).apply {
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true
                    webViewClient = object : WebViewClient() {
                        // Pages of the site stay in the app; any other link opens in the browser.
                        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                            if (request.url.host == siteHost) return false
                            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                            return true
                        }
                    }
                    loadUrl(url)
                }
            },
        )
    }
}
