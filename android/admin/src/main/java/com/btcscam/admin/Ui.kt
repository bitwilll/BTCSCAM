package com.btcscam.admin

import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

// The site's own colours (src/app/globals.css): warm paper, near-black ink, amber accent.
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
fun AppTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) Dark else Light, content = content)
}

/** Order totals are stored in cents. */
fun money(cents: Int): String = String.format(Locale.US, "$%,.2f", cents / 100.0)

private val dateFormat = DateTimeFormatter.ofPattern("d MMM yyyy, HH:mm")

fun shortDate(iso: String?): String =
    runCatching { dateFormat.format(Instant.parse(iso).atZone(ZoneId.systemDefault())) }.getOrDefault("")

fun label(value: String): String =
    value.replace('_', ' ').replace('-', ' ').replaceFirstChar { it.uppercase() }

enum class Tone { Neutral, Good, Warn, Bad }

@Composable
fun Tag(text: String, tone: Tone = Tone.Neutral) {
    val dark = isSystemInDarkTheme()
    val (bg, fg) = when (tone) {
        Tone.Good -> if (dark) Color(0xFF173222) to Color(0xFF8FD4A8) else Color(0xFFDDF0E2) to Color(0xFF1B5E34)
        Tone.Warn -> if (dark) Color(0xFF2F2710) to Color(0xFFE8CA6A) else Color(0xFFF7EFD8) to Color(0xFF7A5B00)
        Tone.Bad -> if (dark) Color(0xFF3A1A17) to Color(0xFFF2B8B5) else Color(0xFFF9DEDC) to Color(0xFF8C1D18)
        Tone.Neutral -> MaterialTheme.colorScheme.surfaceVariant to MaterialTheme.colorScheme.onSurfaceVariant
    }
    Text(
        text.uppercase(),
        color = fg,
        fontSize = 11.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = 0.6.sp,
        maxLines = 1,
        softWrap = false,
        modifier = Modifier.background(bg, RoundedCornerShape(4.dp)).padding(horizontal = 7.dp, vertical = 3.dp),
    )
}

/** The middle of a list screen while it has nothing to show: a spinner, a problem, or "nothing here". */
@Composable
fun Placeholder(loading: Boolean, error: String?, empty: String, onRetry: () -> Unit) {
    Box(Modifier.fillMaxSize().padding(32.dp), contentAlignment = Alignment.Center) {
        when {
            error != null -> Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(error, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.error)
                Button(onClick = onRetry) { Text("Try again") }
            }
            loading -> CircularProgressIndicator()
            else -> Text(empty, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

/** What to show for a failed request, and whether it means the sign-in is no longer good. */
fun problem(e: Exception): String = when (e) {
    is ApiException -> e.message ?: "Something went wrong."
    is java.io.IOException -> "Could not reach the site. Check the connection."
    else -> "Something went wrong."
}
