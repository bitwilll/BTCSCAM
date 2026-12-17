package com.btcscam.app

import android.content.Context
import android.content.Intent
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.LocalContext
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider

// The three home-screen widgets. Each draws from what Store last saved; RefreshWorker
// refreshes that about every half hour and tells them to redraw. Tapping one opens the
// app on the matching tab. They use the site's dark palette whatever the phone's theme,
// so they read the same on any wallpaper.

private val Paper = ColorProvider(Color(0xFF131210))
private val Ink = ColorProvider(Color(0xFFEFEBE3))
private val Muted = ColorProvider(Color(0xFFB0AA9D))
private val Amber = ColorProvider(Color(0xFFE9A857))
private val Up = ColorProvider(Color(0xFF8FD4A8))
private val Down = ColorProvider(Color(0xFFF2B8B5))

private val kicker = TextStyle(color = Amber, fontSize = 11.sp, fontWeight = FontWeight.Bold)

private fun open(ctx: Context, tab: Int) =
    actionStartActivity(
        Intent(ctx, MainActivity::class.java)
            .putExtra(MainActivity.EXTRA_TAB, tab)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    )

@Composable
private fun Frame(tab: Int, content: @Composable () -> Unit) {
    val ctx = LocalContext.current
    Column(
        modifier = GlanceModifier.fillMaxSize().background(Paper).cornerRadius(20.dp)
            .padding(horizontal = 14.dp, vertical = 6.dp).clickable(open(ctx, tab)),
        verticalAlignment = Alignment.CenterVertically,
    ) { content() }
}

class PriceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            val v by Store.version.collectAsState()
            val code = Store.currency(context).also { v }
            val price = Store.price(context)
            Frame(MainActivity.TAB_BITCOIN) {
                // One home-screen row is only about 60dp tall, so this stays at two lines.
                val change = price?.optDouble("changePct24h") ?: Double.NaN
                Row {
                    Text("BTC · $code", style = kicker, maxLines = 1)
                    if (!change.isNaN()) {
                        Text(
                            "  " + formatChange(change),
                            style = TextStyle(color = if (change >= 0) Up else Down, fontSize = 11.sp, fontWeight = FontWeight.Bold),
                            maxLines = 1,
                        )
                    }
                }
                if (price == null) {
                    Text("Waiting for a price…", style = TextStyle(color = Muted, fontSize = 13.sp))
                } else {
                    Text(
                        formatPrice(price.optDouble("price"), code),
                        style = TextStyle(color = Ink, fontSize = 20.sp, fontWeight = FontWeight.Bold),
                        maxLines = 1,
                    )
                }
            }
        }
    }
}

class AlertsWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            val v by Store.version.collectAsState()
            val alerts = Store.feed(context).also { v }?.optJSONArray("alerts").objects().take(3)
            Frame(MainActivity.TAB_ALERTS) {
                Text("SCAM ALERTS", style = kicker, maxLines = 1)
                if (alerts.isEmpty()) {
                    Text("No alerts loaded yet.", style = TextStyle(color = Muted, fontSize = 13.sp))
                }
                alerts.forEach { alert ->
                    Spacer(GlanceModifier.height(6.dp))
                    Row(GlanceModifier.fillMaxWidth()) {
                        Text(
                            when (alert.optString("severity")) { "critical" -> "‼ "; "high" -> "! "; else -> "• " },
                            style = TextStyle(color = if (alert.optString("severity") == "elevated") Amber else Down, fontSize = 13.sp, fontWeight = FontWeight.Bold),
                        )
                        Text(alert.optString("title"), style = TextStyle(color = Ink, fontSize = 13.sp), maxLines = 2)
                    }
                }
            }
        }
    }
}

class ScamCastWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            val v by Store.version.collectAsState()
            val episode = Store.feed(context).also { v }?.optJSONArray("scamcast").objects().firstOrNull()
            Frame(MainActivity.TAB_SCAMCAST) {
                Text(
                    listOfNotNull("SCAMCAST", episode?.text("duration")?.uppercase()).joinToString(" · "),
                    style = kicker, maxLines = 1,
                )
                if (episode == null) {
                    Text("No episodes loaded yet.", style = TextStyle(color = Muted, fontSize = 13.sp))
                } else {
                    Text(
                        "▶ " + episode.optString("title"),
                        style = TextStyle(color = Ink, fontSize = 14.sp, fontWeight = FontWeight.Bold),
                        maxLines = 1,
                    )
                }
            }
        }
    }
}

/** Fetches fresh data the moment the first widget of a kind is put on the home screen. */
abstract class RefreshingReceiver : GlanceAppWidgetReceiver() {
    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        RefreshWorker.now(context)
    }
}

class PriceWidgetReceiver : RefreshingReceiver() {
    override val glanceAppWidget: GlanceAppWidget = PriceWidget()
}

class AlertsWidgetReceiver : RefreshingReceiver() {
    override val glanceAppWidget: GlanceAppWidget = AlertsWidget()
}

class ScamCastWidgetReceiver : RefreshingReceiver() {
    override val glanceAppWidget: GlanceAppWidget = ScamCastWidget()
}
