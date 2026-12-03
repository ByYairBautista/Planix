package com.planix.alarms

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Reprograma todas las alarmas guardadas después de un reinicio. */
class BootReceiver : BroadcastReceiver() {

  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    if (action != Intent.ACTION_BOOT_COMPLETED &&
      action != "android.intent.action.QUICKBOOT_POWERON" &&
      action != "com.htc.intent.action.QUICKBOOT_POWERON"
    ) {
      return
    }

    val now = System.currentTimeMillis()
    for (record in AlarmStore.list(context)) {
      val next = AlarmTimes.nextTrigger(record.time, record.days, now) ?: continue
      val updated = record.copy(triggerAt = next)
      AlarmStore.put(context, updated)
      AlarmScheduler.schedule(context, updated, next)
    }
  }
}
