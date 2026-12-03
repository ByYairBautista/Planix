package com.planix.alarms

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Acciones de la notificación: posponer o detener. */
class AlarmActionReceiver : BroadcastReceiver() {

  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID) ?: return
    when (intent.action) {
      ACTION_SNOOZE -> {
        AlarmScheduler.snooze(context, id, intent.getIntExtra(EXTRA_MINUTES, 5))
        AlarmService.stop(context)
      }
      ACTION_DISMISS -> AlarmService.stop(context)
    }
  }

  companion object {
    const val ACTION_SNOOZE = "com.planix.alarms.action.SNOOZE_ALARM"
    const val ACTION_DISMISS = "com.planix.alarms.action.DISMISS_ALARM"
    const val EXTRA_MINUTES = "com.planix.alarms.extra.MINUTES"
  }
}
