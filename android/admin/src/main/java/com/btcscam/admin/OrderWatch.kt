package com.btcscam.admin

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Notices new store orders and posts a notification for each.
 *
 * While the app is open the Orders screen checks every 30 seconds. In the background
 * Android runs [OrderWorker] about every 15 minutes, which is the shortest interval it
 * allows for scheduled work, so a notification can arrive up to that long after the order.
 */
object OrderWatch {
    private const val CHANNEL = "orders"
    private const val WORK = "order-watch"

    /** Asks the site for orders newer than the last one seen. Returns how many were new. */
    fun check(ctx: Context): Int {
        if (Session.token(ctx) == null || !Session.can(ctx, "order.manage")) return 0
        val last = Session.lastOrder(ctx)
        val reply = Api.get(ctx, "/api/mobile/orders" + if (last != null) "?after=${Api.enc(last)}" else "")
        val orders = reply.optJSONArray("orders").objects()
        // Newest first. With none at all, the site's own clock marks the starting point.
        val newest = orders.firstOrNull()?.text("createdAt") ?: last ?: reply.text("serverTime")
        if (newest != null) Session.setLastOrder(ctx, newest)
        // The first check after signing in only sets the starting point.
        if (last == null) return 0
        orders.reversed().forEach { notify(ctx, it) }
        return orders.size
    }

    private fun notify(ctx: Context, order: org.json.JSONObject) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) return
        val manager = ctx.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, "New orders", NotificationManager.IMPORTANCE_HIGH)
        )
        val number = order.optString("orderNumber")
        val items = order.optJSONArray("items").objects().sumOf { it.optInt("quantity") }
        val who = order.text("customer") ?: order.optString("email")
        val open = PendingIntent.getActivity(
            ctx, 0,
            Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val note = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_alert)
            .setContentTitle("New order $number")
            .setContentText("${money(order.optInt("totalUsd"))} · $items item${if (items == 1) "" else "s"} · $who")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(open)
            .build()
        NotificationManagerCompat.from(ctx).notify(number.hashCode(), note)
    }

    fun start(ctx: Context) {
        val work = PeriodicWorkRequestBuilder<OrderWorker>(15, TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build()
        WorkManager.getInstance(ctx)
            .enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, work)
    }

    fun stop(ctx: Context) {
        WorkManager.getInstance(ctx).cancelUniqueWork(WORK)
    }
}

class OrderWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = try {
        io { OrderWatch.check(applicationContext) }
        Result.success()
    } catch (e: ApiException) {
        // Signed out or no longer allowed: stop asking. Anything else is tried again later.
        if (e.status == 401 || e.status == 403) Result.failure() else Result.retry()
    } catch (e: java.io.IOException) {
        Result.retry()
    }
}
