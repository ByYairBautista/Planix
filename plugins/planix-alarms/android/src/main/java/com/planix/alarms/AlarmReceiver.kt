package com.planix.alarms

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Recibe la alarma programada y la muestra aunque la app esté cerrada. */
class AlarmReceiver : BroadcastReceiver() {

  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != AlarmScheduler.ACTION_FIRE) return
    val id = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID) ?: return
    val record = AlarmStore.find(context, id) ?: return

    // Programa la siguiente ocurrencia recurrente antes de mostrar la alarma.
    val next = AlarmTimes.nextTrigger(record.time, record.days)
    if (next != null) {
      val updated = record.copy(triggerAt = next)
      AlarmStore.put(context, updated)
      AlarmScheduler.schedule(context, updated, next)
    } else {
      AlarmStore.remove(context, id)
      AlarmScheduler.cancel(context, id)
    }

    AlarmService.start(context, record)
    AlarmActivity.start(context, record)
    AlarmPlugin.emitTriggered(id, record.name)
  }
}
