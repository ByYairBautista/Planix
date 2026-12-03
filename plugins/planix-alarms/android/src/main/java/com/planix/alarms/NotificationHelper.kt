package com.planix.alarms

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/** Notificación de alta prioridad con Full-Screen Intent y acciones. */
object NotificationHelper {

  const val CHANNEL_ID = "planix_alarms"
  const val NOTIFICATION_ID = 1001

  fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Alarmas",
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "Alarmas de Planix"
      enableVibration(true)
      setBypassDnd(true)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    manager.createNotificationChannel(channel)
  }

  fun canUseFullScreenIntent(context: Context): Boolean {
    return if (Build.VERSION.SDK_INT >= 34) {
      NotificationManagerCompat.from(context).canUseFullScreenIntent()
    } else {
      true
    }
  }

  fun buildNotification(context: Context, record: AlarmRecord): Notification {
    ensureChannel(context)

    val activityIntent = Intent(context, AlarmActivity::class.java).apply {
      putExtra(AlarmScheduler.EXTRA_ALARM_ID, record.id)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or
        Intent.FLAG_ACTIVITY_CLEAR_TOP or
        Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    val contentPending = PendingIntent.getActivity(
      context,
      AlarmScheduler.requestCode(record.id) + 2,
      activityIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val snoozeIntent = Intent(context, AlarmActionReceiver::class.java).apply {
      action = AlarmActionReceiver.ACTION_SNOOZE
      putExtra(AlarmScheduler.EXTRA_ALARM_ID, record.id)
    }
    val snoozePending = PendingIntent.getBroadcast(
      context,
      AlarmScheduler.requestCode(record.id) + 3,
      snoozeIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val dismissIntent = Intent(context, AlarmActionReceiver::class.java).apply {
      action = AlarmActionReceiver.ACTION_DISMISS
      putExtra(AlarmScheduler.EXTRA_ALARM_ID, record.id)
    }
    val dismissPending = PendingIntent.getBroadcast(
      context,
      AlarmScheduler.requestCode(record.id) + 4,
      dismissIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    return NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(record.name)
      .setContentText("Suena la alarma")
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setFullScreenIntent(contentPending, true)
      .setContentIntent(contentPending)
      .setDeleteIntent(dismissPending)
      .addAction(
        android.R.drawable.ic_menu_revert,
        "Posponer ${record.snoozeInterval} min",
        snoozePending,
      )
      .addAction(
        android.R.drawable.ic_menu_close_clear_cancel,
        "Detener",
        dismissPending,
      )
      .build()
  }
}
