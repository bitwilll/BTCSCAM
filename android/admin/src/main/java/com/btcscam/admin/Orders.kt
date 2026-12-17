package com.btcscam.admin

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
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

private fun statusTone(status: String) = when (status) {
    "paid", "processing" -> Tone.Warn
    "shipped", "delivered" -> Tone.Good
    "cancelled" -> Tone.Bad
    else -> Tone.Neutral
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrdersScreen(statuses: List<String>, onProblem: (Exception) -> String) {
    val ctx = LocalContext.current
    var filter by rememberSaveable { mutableStateOf("") }
    var orders by remember { mutableStateOf(emptyList<JSONObject>()) }
    var counts by remember { mutableStateOf(JSONObject()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var reload by remember { mutableIntStateOf(0) }
    var openId by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(filter, reload) {
        loading = true
        try {
            val reply = io { Api.get(ctx, "/api/mobile/orders" + if (filter.isNotEmpty()) "?status=$filter" else "") }
            orders = reply.optJSONArray("orders").objects()
            counts = reply.optJSONObject("counts") ?: JSONObject()
            error = null
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = onProblem(e)
        }
        loading = false
    }

    // While this screen is open, look for new orders every 30 seconds.
    LaunchedEffect(Unit) {
        while (true) {
            try {
                if (io { OrderWatch.check(ctx) } > 0) reload++
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                // Shown by the list's own load; nothing more to do here.
            }
            delay(30_000)
        }
    }

    Column(Modifier.fillMaxSize()) {
        Text(
            "Orders",
            style = MaterialTheme.typography.headlineSmall, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(start = 16.dp, top = 16.dp, end = 16.dp),
        )
        Row(
            Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            FilterChip(selected = filter.isEmpty(), onClick = { filter = "" }, label = { Text("All") })
            statuses.forEach { s ->
                FilterChip(
                    selected = filter == s,
                    onClick = { filter = s },
                    label = { Text("${label(s)} ${counts.optInt(s)}") },
                )
            }
        }
        if (orders.isEmpty() || (error != null)) {
            Placeholder(loading, error, "No orders here yet.") { reload++ }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(orders, key = { it.optString("id") }) { o ->
                    Card(Modifier.fillMaxWidth().clickable { openId = o.optString("id") }) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Text(o.optString("orderNumber"), fontFamily = FontFamily.Monospace, fontWeight = FontWeight.SemiBold, maxLines = 1, modifier = Modifier.weight(1f))
                                Tag(label(o.optString("status")), statusTone(o.optString("status")))
                            }
                            Text(money(o.optInt("totalUsd")), style = MaterialTheme.typography.titleLarge)
                            Text(
                                "${o.text("customer") ?: o.optString("email")} · ${shortDate(o.text("createdAt"))}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }
        }
    }

    val open = orders.firstOrNull { it.optString("id") == openId }
    if (open != null) {
        ModalBottomSheet(
            onDismissRequest = { openId = null },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        ) {
            OrderDetail(open, statuses, onProblem, onChanged = { reload++ })
        }
    }
}

@Composable
private fun OrderDetail(
    order: JSONObject,
    statuses: List<String>,
    onProblem: (Exception) -> String,
    onChanged: () -> Unit,
) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val id = order.optString("id")
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    var note by remember(id) { mutableStateOf("") }
    var carrier by remember(id) { mutableStateOf(order.text("trackingCarrier") ?: "") }
    var number by remember(id) { mutableStateOf(order.text("trackingNumber") ?: "") }
    var menu by remember { mutableStateOf(false) }

    fun send(body: JSONObject, done: String) {
        busy = true
        message = null
        scope.launch {
            try {
                io { Api.post(ctx, "/api/mobile/orders/$id", body) }
                message = done
                onChanged()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                message = onProblem(e)
            }
            busy = false
        }
    }

    Column(
        Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).imePadding()
            .padding(start = 20.dp, end = 20.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text(order.optString("orderNumber"), style = MaterialTheme.typography.titleLarge, fontFamily = FontFamily.Monospace, modifier = Modifier.weight(1f))
            Tag(label(order.optString("status")), statusTone(order.optString("status")))
        }
        Text("Placed ${shortDate(order.text("createdAt"))}", color = MaterialTheme.colorScheme.onSurfaceVariant)

        HorizontalDivider()
        order.optJSONArray("items").objects().forEach { item ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("${item.optInt("quantity")} × ${item.optString("name")}", Modifier.weight(1f))
                Text(money(item.optInt("priceUsd") * item.optInt("quantity")))
            }
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Total", fontWeight = FontWeight.Bold)
            Text(money(order.optInt("totalUsd")), fontWeight = FontWeight.Bold)
        }

        HorizontalDivider()
        val ship = order.optJSONObject("shipping") ?: JSONObject()
        Text("Ship to", style = MaterialTheme.typography.labelLarge)
        Text(
            listOfNotNull(
                ship.text("name"), ship.text("address"),
                listOfNotNull(ship.text("city"), ship.text("zip")).joinToString(" ").takeIf { it.isNotBlank() },
                ship.text("country"), order.text("email"),
            ).joinToString("\n")
        )
        Text("Payment", style = MaterialTheme.typography.labelLarge)
        Text(
            listOfNotNull(order.text("cryptoMethod"), order.text("cryptoNetwork")).joinToString(" · ").ifBlank { "Not set" } +
                "\n" + (order.text("txHash")?.let { "Transaction: $it" } ?: "No transaction hash sent yet"),
            fontFamily = FontFamily.Monospace,
            style = MaterialTheme.typography.bodySmall,
        )

        HorizontalDivider()
        Text("Change status", style = MaterialTheme.typography.labelLarge)
        OutlinedTextField(
            value = note, onValueChange = { note = it.take(300) },
            label = { Text("Note for the timeline (optional)") },
            modifier = Modifier.fillMaxWidth(),
        )
        Box {
            Button(onClick = { menu = true }, enabled = !busy) { Text("Set status…") }
            DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                statuses.filter { it != order.optString("status") }.forEach { s ->
                    DropdownMenuItem(
                        text = { Text(label(s)) },
                        onClick = {
                            menu = false
                            send(JSONObject().put("status", s).put("note", note), "Status set to ${label(s).lowercase()}.")
                            note = ""
                        },
                    )
                }
            }
        }

        Text("Tracking", style = MaterialTheme.typography.labelLarge)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(carrier, { carrier = it }, label = { Text("Carrier") }, singleLine = true, modifier = Modifier.weight(1f))
            OutlinedTextField(number, { number = it }, label = { Text("Number") }, singleLine = true, modifier = Modifier.weight(1.4f))
        }
        OutlinedButton(
            onClick = { send(JSONObject().put("carrier", carrier).put("number", number), "Tracking saved.") },
            enabled = !busy && carrier.isNotBlank() && number.isNotBlank(),
        ) { Text("Save tracking") }

        message?.let { Text(it, color = MaterialTheme.colorScheme.secondary) }
    }
}
