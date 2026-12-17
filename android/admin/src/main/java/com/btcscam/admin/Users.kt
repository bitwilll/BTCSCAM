package com.btcscam.admin

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
fun UsersScreen(roles: List<RoleOption>, onProblem: (Exception) -> String) {
    val ctx = LocalContext.current
    var query by rememberSaveable { mutableStateOf("") }
    var role by rememberSaveable { mutableStateOf("") }
    var users by remember { mutableStateOf(emptyList<JSONObject>()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var reload by remember { mutableIntStateOf(0) }
    var openId by remember { mutableStateOf<String?>(null) }
    var roleMenu by remember { mutableStateOf(false) }

    LaunchedEffect(query, role, reload) {
        loading = true
        delay(300) // wait for typing to pause
        try {
            val reply = io { Api.get(ctx, "/api/mobile/users?q=${Api.enc(query.trim())}&role=${Api.enc(role)}") }
            users = reply.optJSONArray("users").objects()
            error = null
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = onProblem(e)
        }
        loading = false
    }

    Column(Modifier.fillMaxSize()) {
        Text(
            "Users",
            style = MaterialTheme.typography.headlineSmall, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(start = 16.dp, top = 16.dp, end = 16.dp),
        )
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            OutlinedTextField(
                value = query, onValueChange = { query = it },
                label = { Text("Search name or email") }, singleLine = true,
                modifier = Modifier.weight(1f),
            )
            Box {
                AssistChip(
                    onClick = { roleMenu = true },
                    label = { Text(roles.firstOrNull { it.value == role }?.label ?: "All roles") },
                )
                DropdownMenu(expanded = roleMenu, onDismissRequest = { roleMenu = false }) {
                    DropdownMenuItem(text = { Text("All roles") }, onClick = { role = ""; roleMenu = false })
                    roles.forEach { r ->
                        DropdownMenuItem(text = { Text(r.label) }, onClick = { role = r.value; roleMenu = false })
                    }
                }
            }
        }
        if (users.isEmpty() || error != null) {
            Placeholder(loading, error, "Nobody matches.") { reload++ }
        } else {
            LazyColumn(contentPadding = PaddingValues(bottom = 16.dp)) {
                items(users, key = { it.optString("id") }) { u ->
                    Column(Modifier.fillMaxWidth().clickable { openId = u.optString("id") }.padding(horizontal = 16.dp, vertical = 12.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(u.optString("displayName"), fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                if (u.optBoolean("isBanned")) Tag("Suspended", Tone.Bad)
                                if (!u.optBoolean("isActive", true)) Tag("Inactive", Tone.Warn)
                                Tag(u.optString("roleLabel"), if (u.optString("role") == "member") Tone.Neutral else Tone.Good)
                            }
                        }
                        Text(
                            "@${u.optString("username")} · ${u.optString("email")}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    HorizontalDivider()
                }
            }
        }
    }

    val open = users.firstOrNull { it.optString("id") == openId }
    if (open != null) {
        UserDialog(open, roles, onProblem, onChanged = { reload++ }, onClose = { openId = null })
    }
}

@Composable
private fun UserDialog(
    user: JSONObject,
    roles: List<RoleOption>,
    onProblem: (Exception) -> String,
    onChanged: () -> Unit,
    onClose: () -> Unit,
) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val id = user.optString("id")
    val manageable = user.optBoolean("manageable")
    val banned = user.optBoolean("isBanned")
    val active = user.optBoolean("isActive", true)
    var picked by remember(id, user.optString("role")) { mutableStateOf(user.optString("role")) }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }

    fun send(body: JSONObject) {
        busy = true
        message = null
        scope.launch {
            try {
                val reply = io { Api.post(ctx, "/api/mobile/users/$id", body) }
                message = reply.text("message") ?: "Saved."
                onChanged()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                message = onProblem(e)
            }
            busy = false
        }
    }

    AlertDialog(
        onDismissRequest = onClose,
        confirmButton = { TextButton(onClick = onClose) { Text("Close") } },
        title = { Text(user.optString("displayName")) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("@${user.optString("username")} · ${user.optString("email")}", style = MaterialTheme.typography.bodySmall)
                if (!manageable) {
                    Text(
                        "You cannot change this account: it is your own, or its rank is at or above yours.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                } else {
                    if (Session.can(ctx, "user.assign_role")) {
                        Text("Role", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
                        roles.filter { it.assignable || it.value == user.optString("role") }.forEach { r ->
                            Row(
                                Modifier.fillMaxWidth().clickable(enabled = r.assignable && !busy) { picked = r.value },
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                RadioButton(selected = picked == r.value, onClick = { picked = r.value }, enabled = r.assignable && !busy)
                                Text(r.label)
                            }
                        }
                        Button(
                            onClick = { send(JSONObject().put("role", picked)) },
                            enabled = !busy && picked != user.optString("role"),
                        ) { Text("Save role") }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                        if (Session.can(ctx, "user.ban")) {
                            OutlinedButton(onClick = { send(JSONObject().put("banned", !banned)) }, enabled = !busy) {
                                Text(if (banned) "Reinstate" else "Suspend")
                            }
                        }
                        if (Session.can(ctx, "user.manage")) {
                            OutlinedButton(onClick = { send(JSONObject().put("active", !active)) }, enabled = !busy) {
                                Text(if (active) "Deactivate" else "Activate")
                            }
                        }
                    }
                }
                message?.let { Text(it, color = MaterialTheme.colorScheme.secondary) }
            }
        },
    )
}
