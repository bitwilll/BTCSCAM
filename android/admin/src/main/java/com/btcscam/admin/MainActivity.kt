package com.btcscam.admin

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            AppTheme {
                Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    var signedIn by remember { mutableStateOf(Session.token(this) != null) }
                    if (signedIn) {
                        Home(onSignOut = {
                            OrderWatch.stop(this)
                            Session.signOut(this)
                            signedIn = false
                        })
                    } else {
                        Login(onSignedIn = { signedIn = true })
                    }
                }
            }
        }
    }
}

@Composable
private fun Login(onSignedIn: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var identifier by rememberSaveable { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    fun submit() {
        if (busy) return
        busy = true
        error = null
        scope.launch {
            try {
                val reply = io {
                    Api.post(ctx, "/api/mobile/login", JSONObject().put("identifier", identifier.trim()).put("password", password))
                }
                Session.signIn(ctx, reply.getString("token"), reply.getJSONObject("user"))
                onSignedIn()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                error = problem(e)
            }
            busy = false
        }
    }

    Box(Modifier.fillMaxSize().safeDrawingPadding().imePadding(), contentAlignment = Alignment.Center) {
        Column(
            Modifier.widthIn(max = 420.dp).verticalScroll(rememberScrollState()).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text("BTCSCAM", fontFamily = FontFamily.Serif, fontWeight = FontWeight.Black, style = MaterialTheme.typography.displaySmall)
            Text("Staff sign-in", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            OutlinedTextField(
                value = identifier, onValueChange = { identifier = it },
                label = { Text("Email or username") }, singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = password, onValueChange = { password = it },
                label = { Text("Password") }, singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                modifier = Modifier.fillMaxWidth(),
            )
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            Button(
                onClick = { submit() },
                enabled = !busy && identifier.isNotBlank() && password.isNotEmpty(),
                modifier = Modifier.fillMaxWidth(),
            ) { Text(if (busy) "Signing in…" else "Sign in") }
            Text(
                "Connects to ${Api.baseUrl}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

private enum class Tab(val title: String, val icon: ImageVector) {
    Orders("Orders", Icons.Filled.ShoppingCart),
    Users("Users", Icons.Filled.Person),
    Posts("Posts", Icons.Filled.Edit),
    Account("Account", Icons.Filled.AccountCircle),
}

/** A role the site knows, and whether the signed-in person may hand it out. */
data class RoleOption(val value: String, val label: String, val assignable: Boolean)

@Composable
private fun Home(onSignOut: () -> Unit) {
    val ctx = LocalContext.current
    var user by remember { mutableStateOf(Session.user(ctx) ?: JSONObject()) }
    var roles by remember { mutableStateOf(emptyList<RoleOption>()) }
    var statuses by remember { mutableStateOf(emptyList<String>()) }

    fun can(p: String) = Session.can(ctx, p)
    val tabs = remember(user) {
        buildList {
            if (can("order.manage")) add(Tab.Orders)
            if (can("user.manage") || can("user.assign_role")) add(Tab.Users)
            if (can("article.publish")) add(Tab.Posts)
            add(Tab.Account)
        }
    }
    var tab by rememberSaveable { mutableStateOf(tabs.first()) }
    if (tab !in tabs) tab = tabs.first()

    // A request that comes back 401 means the sign-in is no longer good.
    val onProblem: (Exception) -> String = { e ->
        if (e is ApiException && e.status == 401) onSignOut()
        problem(e)
    }

    // Privileges are checked by the site on every request; this refresh only keeps the
    // tabs in step when someone's role has changed since they signed in.
    LaunchedEffect(Unit) {
        try {
            val me = io { Api.get(ctx, "/api/mobile/me") }
            Session.saveUser(ctx, me.getJSONObject("user"))
            user = me.getJSONObject("user")
            roles = me.optJSONArray("roles").objects().map {
                RoleOption(it.optString("value"), it.optString("label"), it.optBoolean("assignable"))
            }
            val list = me.optJSONArray("orderStatuses")
            statuses = if (list == null) emptyList() else (0 until list.length()).map { list.optString(it) }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            // 401: signed out. 403: this account may no longer use the app.
            if (e is ApiException && (e.status == 401 || e.status == 403)) onSignOut()
        }
    }

    val askNotifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
    LaunchedEffect(tabs) {
        if (Tab.Orders in tabs) {
            OrderWatch.start(ctx)
            if (Build.VERSION.SDK_INT >= 33) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    Scaffold(
        bottomBar = {
            NavigationBar {
                tabs.forEach { t ->
                    NavigationBarItem(
                        selected = tab == t,
                        onClick = { tab = t },
                        icon = { Icon(t.icon, contentDescription = null) },
                        label = { Text(t.title) },
                    )
                }
            }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            when (tab) {
                Tab.Orders -> OrdersScreen(statuses, onProblem)
                Tab.Users -> UsersScreen(roles, onProblem)
                Tab.Posts -> PostsScreen(onProblem)
                Tab.Account -> Account(user, onSignOut)
            }
        }
    }
}

@Composable
private fun Account(user: JSONObject, onSignOut: () -> Unit) {
    Column(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Account", style = MaterialTheme.typography.headlineSmall, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold)
        Text(user.optString("displayName"), style = MaterialTheme.typography.titleLarge)
        Text("@${user.optString("username")} · ${user.optString("email")}", color = MaterialTheme.colorScheme.onSurfaceVariant)
        Tag(user.optString("roleLabel"))
        HorizontalDivider(Modifier.padding(vertical = 8.dp))
        Text(
            "New orders are checked every 30 seconds while the Orders tab is open, and about every 15 minutes in the background.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text("Server: ${Api.baseUrl}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        OutlinedButton(onClick = onSignOut, modifier = Modifier.padding(top = 8.dp)) { Text("Sign out") }
    }
}
