package com.planix.alarms

import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationManagerCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray

/**
 * Puente entre JavaScript (Next.js) y el sistema de alarmas Android.
 * El frontend solo envía la configuración; la programación, persistencia y
 * presentación son 100% nativas.
 */
@CapacitorPlugin(name = "PlanixAlarms")
class AlarmPlugin : Plugin() {

  override fun load() {
    instance = this
  }

  @PluginMethod
  fun scheduleAlarm(call: PluginCall) {
    try {
      val id = call.getString("id")
      if (id.isNullOrBlank()) {
        call.reject("El identificador de la alarma es obligatorio.")
        return
      }
      val time = call.getString("time") ?: "07:00"
      val days = mutableListOf<Int>()
      val daysArray = call.getArray("days")
      if (daysArray != null) {
        for (index in 0 until daysArray.length()) {
          days.add(daysArray.getInt(index) ?: 0)
        }
      }
      if (days.isEmpty()) {
        call.reject("Selecciona al menos un día de repetición.")
        return
      }

      val name = call.getString("name") ?: "Alarma"
      val sound = call.getString("sound") ?: "classic"
      val volume = call.getDouble("volume") ?: 0.8
      val vibrate = call.getBoolean("vibrate", true) ?: true
      val duration = call.getInt("duration", 60) ?: 60
      val repeatCount = call.getInt("repeatCount", 3) ?: 3
      val snoozeInterval = call.getInt("snoozeInterval", 5) ?: 5

      // `triggerAt` explícito permite pruebas y activaciones puntuales sin
      // depender de la resolución de un minuto de `time`.
      val triggerAt = call.getDouble("triggerAt")?.toLong()
        ?: AlarmTimes.nextTrigger(time, days)
        ?: run {
          call.reject("No se pudo calcular la próxima activación.")
          return
        }
      if (triggerAt <= System.currentTimeMillis()) {
        call.reject("La fecha de activación debe estar en el futuro.")
        return
      }

      val record = AlarmRecord(
        id = id,
        name = name,
        time = time,
        days = days,
        sound = sound,
        volume = volume,
        vibrate = vibrate,
        duration = duration,
        repeatCount = repeatCount,
        snoozeInterval = snoozeInterval,
        triggerAt = triggerAt,
      )
      AlarmStore.put(context, record)
      val scheduled = AlarmScheduler.schedule(context, record, triggerAt)
      if (scheduled == null) {
        call.reject("No se pudo programar la alarma.")
        return
      }

      val result = JSObject()
      result.put("triggerAt", scheduled.toDouble())
      call.resolve(result)
    } catch (error: Exception) {
      call.reject("No se pudo programar la alarma.", error)
    }
  }

  @PluginMethod
  fun cancelAlarm(call: PluginCall) {
    val id = call.getString("id")
    if (id.isNullOrBlank()) {
      call.reject("El identificador de la alarma es obligatorio.")
      return
    }
    AlarmScheduler.cancel(context, id)
    AlarmStore.remove(context, id)
    call.resolve()
  }

  @PluginMethod
  fun snoozeAlarm(call: PluginCall) {
    val id = call.getString("id")
    if (id.isNullOrBlank()) {
      call.reject("El identificador de la alarma es obligatorio.")
      return
    }
    val minutes = call.getInt("minutes", 5) ?: 5
    val triggerAt = AlarmScheduler.snooze(context, id, minutes)
    if (triggerAt == null) {
      call.reject("La alarma no existe.")
      return
    }
    AlarmService.stop(context)
    val result = JSObject()
    result.put("triggerAt", triggerAt.toDouble())
    call.resolve(result)
  }

  @PluginMethod
  fun stopAlarm(call: PluginCall) {
    AlarmService.stop(context)
    call.resolve()
  }

  @PluginMethod
  fun getAlarmStatus(call: PluginCall) {
    val alarms = JSONArray()
    AlarmStore.list(context).forEach { alarms.put(it.toJson()) }
    val result = JSObject()
    result.put("ringing", AlarmService.isRinging)
    result.put("alarms", alarms)
    call.resolve(result)
  }

  @PluginMethod
  fun checkAlarmPermissions(call: PluginCall) {
    call.resolve(permissionStatus())
  }

  @PluginMethod
  fun requestAlarmPermissions(call: PluginCall) {
    val activity = activity
    if (activity != null && Build.VERSION.SDK_INT >= 33 &&
      !NotificationManagerCompat.from(context).areNotificationsEnabled()
    ) {
      ActivityCompat.requestPermissions(
        activity,
        arrayOf(android.Manifest.permission.POST_NOTIFICATIONS),
        1001,
      )
    }
    // Se resuelve con el estado actual; el frontend reconsulta al volver a primer plano.
    call.resolve(permissionStatus())
  }

  @PluginMethod
  fun openAlarmSettings(call: PluginCall) {
    val intent = if (Build.VERSION.SDK_INT >= 31 && !canScheduleExactAlarms()) {
      Intent(
        Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
        Uri.fromParts("package", context.packageName, null),
      )
    } else {
      Intent(
        Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
        Uri.fromParts("package", context.packageName, null),
      )
    }.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    try {
      activity?.startActivity(intent) ?: context.startActivity(intent)
      call.resolve()
    } catch (error: Exception) {
      call.reject("No se pudieron abrir los ajustes.", error)
    }
  }

  private fun permissionStatus(): JSObject {
    val notifications = NotificationManagerCompat.from(context).areNotificationsEnabled()
    val fullScreenIntent = NotificationHelper.canUseFullScreenIntent(context)
    val exactAlarms = canScheduleExactAlarms()
    return JSObject().apply {
      put("notifications", notifications)
      put("fullScreenIntent", fullScreenIntent)
      put("exactAlarms", exactAlarms)
    }
  }

  private fun canScheduleExactAlarms(): Boolean {
    if (Build.VERSION.SDK_INT < 31) return true
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    return manager.canScheduleExactAlarms()
  }

  companion object {
    @Volatile
    private var instance: AlarmPlugin? = null

    fun emitTriggered(id: String, name: String) {
      val data = JSObject()
      data.put("id", id)
      data.put("name", name)
      instance?.notifyListeners("alarmTriggered", data)
    }

    fun emitRinging(id: String?, ringing: Boolean) {
      val data = JSObject()
      data.put("id", id)
      data.put("ringing", ringing)
      instance?.notifyListeners("alarmRinging", data)
    }
  }
}
