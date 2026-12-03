package com.planix.alarms

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.util.Log

/**
 * Programación con AlarmManager. Se usa setAlarmClock(), que es exacto, funciona
 * en Doze y no exige el permiso de alarmas exactas; además muestra el icono de
 * alarma en la barra de estado, como el reloj nativo.
 */
object AlarmScheduler {

  const val ACTION_FIRE = "com.planix.alarms.action.FIRE_ALARM"
  const val EXTRA_ALARM_ID = "com.planix.alarms.extra.ALARM_ID"
  private const val TAG = "PlanixAlarms"

  /** Programación principal. `triggerAt` opcional (posposición). */
  fun schedule(context: Context, record: AlarmRecord, triggerAt: Long? = null): Long? {
    val at = triggerAt ?: AlarmTimes.nextTrigger(record.time, record.days) ?: return null

    val fireIntent = Intent(context, AlarmReceiver::class.java).apply {
      action = ACTION_FIRE
      putExtra(EXTRA_ALARM_ID, record.id)
    }
    val firePending = PendingIntent.getBroadcast(
      context,
      requestCode(record.id),
      fireIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    // Intent que abre la pantalla de alarma si el usuario toca el icono del sistema.
    val showIntent = Intent(context, AlarmActivity::class.java).apply {
      putExtra(EXTRA_ALARM_ID, record.id)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or
        Intent.FLAG_ACTIVITY_CLEAR_TOP or
        Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    val showPending = PendingIntent.getActivity(
      context,
      requestCode(record.id) + 1,
      showIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    manager.setAlarmClock(AlarmManager.AlarmClockInfo(at, showPending), firePending)
    return at
  }

  fun cancel(context: Context, id: String) {
    val fireIntent = Intent(context, AlarmReceiver::class.java).apply { action = ACTION_FIRE }
    val pending = PendingIntent.getBroadcast(
      context,
      requestCode(id),
      fireIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    try {
      manager.cancel(pending)
      pending.cancel()
    } catch (error: Exception) {
      Log.w(TAG, "No se pudo cancelar la alarma $id", error)
    }
  }

  /** Reprograma una alarma para dentro de `minutes` minutos. */
  fun snooze(context: Context, id: String, minutes: Int): Long? {
    val record = AlarmStore.find(context, id) ?: return null
    val at = System.currentTimeMillis() + minutes * 60_000L
    val updated = record.copy(triggerAt = at)
    AlarmStore.put(context, updated)
    return schedule(context, updated, at)
  }

  /** Código de PendingIntent estable por alarma. */
  fun requestCode(id: String): Int = id.hashCode() and 0x7fffffff
}
