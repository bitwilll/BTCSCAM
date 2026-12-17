package com.btcscam.admin

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONObject

@Composable
fun PostsScreen(onProblem: (Exception) -> String) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var query by rememberSaveable { mutableStateOf("") }
    var show by rememberSaveable { mutableStateOf("") }
    var posts by remember { mutableStateOf(emptyList<JSONObject>()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var notice by remember { mutableStateOf<String?>(null) }
    var reload by remember { mutableIntStateOf(0) }
    var busyId by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(query, show, reload) {
        loading = true
        delay(300)
        try {
            val reply = io { Api.get(ctx, "/api/mobile/articles?show=$show&q=${Api.enc(query.trim())}") }
            posts = reply.optJSONArray("articles").objects()
            error = null
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = onProblem(e)
        }
        loading = false
    }

    fun setHidden(post: JSONObject, hidden: Boolean) {
        val id = post.optString("id")
        busyId = id
        notice = null
        scope.launch {
            try {
                io { Api.post(ctx, "/api/mobile/articles/$id", JSONObject().put("hidden", hidden)) }
                notice = if (hidden) "Hidden from the site." else "Back on the site."
                reload++
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                notice = onProblem(e)
            }
            busyId = null
        }
    }

    Column(Modifier.fillMaxSize()) {
        Text(
            "Posts",
            style = MaterialTheme.typography.headlineSmall, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(start = 16.dp, top = 16.dp, end = 16.dp),
        )
        OutlinedTextField(
            value = query, onValueChange = { query = it },
            label = { Text("Search titles") }, singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
        )
        Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("" to "All", "visible" to "On the site", "hidden" to "Hidden").forEach { (value, title) ->
                FilterChip(selected = show == value, onClick = { show = value }, label = { Text(title) })
            }
        }
        notice?.let {
            Text(it, color = MaterialTheme.colorScheme.secondary, modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp))
        }
        if (posts.isEmpty() || error != null) {
            Placeholder(loading, error, "No posts here.") { reload++ }
        } else {
            LazyColumn(contentPadding = PaddingValues(bottom = 16.dp)) {
                items(posts, key = { it.optString("id") }) { p ->
                    val hidden = p.optBoolean("hidden")
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(p.optString("title"), fontWeight = FontWeight.SemiBold)
                            Text(
                                listOfNotNull(
                                    p.text("author")?.let { a -> p.text("authorRole")?.let { "$a ($it)" } ?: a } ?: "No author",
                                    label(p.optString("category")),
                                    shortDate(p.text("publishedAt")).takeIf { it.isNotBlank() },
                                ).joinToString(" · "),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            if (hidden) Tag("Hidden", Tone.Bad)
                            else if (p.optString("status") == "archived") Tag("Archived")
                        }
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Switch(
                                checked = !hidden,
                                enabled = busyId == null,
                                onCheckedChange = { visible -> setHidden(p, !visible) },
                            )
                            Text(if (hidden) "Hidden" else "Visible", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                    HorizontalDivider()
                }
            }
        }
    }
}
