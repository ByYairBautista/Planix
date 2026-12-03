package com.planix.alarms

import android.app.Notification
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import androidx.core.app.NotificationManagerCompat

/**
 * Servicio en primer plano que mantiene el sonido y la vibración de la alarma
 * aunque el usuario cambie de aplicación o la pantalla se apague.
 */
class AlarmService : Service() {

  private var player: AlarmTonePlayer? = null
  private var vibrator: Vibrator? = null
  private val handler = Handler(Looper.getMainLooper())
  private var record: AlarmRecord? = null

  override fun onCreate() {
    super.onCreate()
    NotificationHelper.ensureChannel(this)
    instance = this
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val id = intent?.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID)
    val current = id?.let { AlarmStore.find(this, it) } ?: record
    if (current == null) {
      stopSelf()
      return START_NOT_STICKY
    }
    record = current

    startForegroundWithType(NotificationHelper.buildNotification(this, current))
    startSound(current)
    if (current.vibrate) startVibration()
    AlarmPlugin.emitRinging(current.id, true)
    return START_STICKY
  }

  private fun startForegroundWithType(notification: Notification) {
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(
        NotificationHelper.NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK,
      )
    } else {
      startForeground(NotificationHelper.NOTIFICATION_ID, notification)
    }
  }

  private fun startSound(current: AlarmRecord) {
    player?.stop()
    player = AlarmTonePlayer(
      sound = current.sound,
      volume = current.volume.toFloat(),
      durationSeconds = current.duration,
      repeatCount = current.repeatCount,
    ).also { it.start() }
  }

  private fun startVibration() {
    val manager = if (Build.VERSION.SDK_INT >= 31) {
      getSystemService(VibratorManager::class.java)
    } else {
      null
    }
    val vibrator = manager?.defaultVibrator ?: getSystemService(VIBRATOR_SERVICE) as? Vibrator
    this.vibrator = vibrator
    if (vibrator == null) return
    val pattern = longArrayOf(0, 500, 250, 500)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0))
      } else {
        @Suppress("DEPRECATION")
        vibrator.vibrate(pattern, 0)
      }
    } catch (_: Exception) {
      // Dispositivo sin vibrador.
    }
  }

  private fun stopRinging() {
    player?.stop()
    player = null
    try {
      vibrator?.cancel()
    } catch (_: Exception) {
      // Ignorado.
    }
    vibrator = null
    stopForeground(true)
    stopSelf()
  }

  override fun onDestroy() {
    player?.stop()
    player = null
    try {
      vibrator?.cancel()
    } catch (_: Exception) {
      // Ignorado.
    }
    vibrator = null
    if (instance === this) instance = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  companion object {
    @Volatile
    var instance: AlarmService? = null
      private set

    val isRinging: Boolean
      get() = instance != null

    fun start(context: Context, record: AlarmRecord) {
      val intent = Intent(context, AlarmService::class.java)
        .putExtra(AlarmScheduler.EXTRA_ALARM_ID, record.id)
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      } catch (error: Exception) {
        // En Android 14+ el inicio de un servicio en primer plano puede estar
        // restringido; la notificación de alta prioridad sigue sonando.
        Log.w("PlanixAlarms", "No se pudo iniciar el servicio de alarma", error)
        try {
          NotificationHelper.ensureChannel(context)
          val manager = context.getSystemService(NotificationManager::class.java)
          manager?.notify(
            NotificationHelper.NOTIFICATION_ID,
            NotificationHelper.buildNotification(context, record),
          )
        } catch (_: Exception) {
          // Sin notificaciones disponibles.
        }
      }
    }

    fun stop(context: Context) {
      instance?.stopRinging()
      try {
        context.stopService(Intent(context, AlarmService::class.java))
      } catch (_: Exception) {
        // El servicio ya no estaba activo.
      }
      try {
        NotificationManagerCompat.from(context).cancel(NotificationHelper.NOTIFICATION_ID)
      } catch (_: Exception) {
        // Ignorado.
      }
      AlarmPlugin.emitRinging(null, false)
      AlarmActivity.finishIfShowing()
    }
  }
}
