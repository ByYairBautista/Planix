package com.planix.alarms

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.WindowManager
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Pantalla de alarma a pantalla completa. Se muestra sobre la pantalla de
 * bloqueo y ofrece las acciones de posponer y detener.
 */
class AlarmActivity : AppCompatActivity() {

  private val handler = Handler(Looper.getMainLooper())
  private val timeFormat = SimpleDateFormat("HH:mm:ss", Locale.getDefault())
  private val dateFormat = SimpleDateFormat("EEEE, d 'de' MMMM", Locale.getDefault())

  private var alarmId: String? = null
  private var record: AlarmRecord? = null

  private lateinit var timeView: TextView
  private lateinit var dateView: TextView
  private lateinit var nameView: TextView
  private lateinit var snoozeButton: Button

  private val tick = object : Runnable {
    override fun run() {
      val now = Date()
      timeView.text = timeFormat.format(now)
      dateView.text = dateFormat.format(now)
      handler.postDelayed(this, 1000)
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    keepScreenOnAndShowWhenLocked()
    setContentView(R.layout.activity_alarm)

    timeView = findViewById(R.id.alarm_time)
    dateView = findViewById(R.id.alarm_date)
    nameView = findViewById(R.id.alarm_name)
    snoozeButton = findViewById(R.id.alarm_snooze)
    val dismissButton = findViewById<Button>(R.id.alarm_dismiss)

    bindIntent(intent)

    snoozeButton.setOnClickListener {
      val id = alarmId ?: return@setOnClickListener
      val minutes = record?.snoozeInterval ?: 5
      AlarmScheduler.snooze(this, id, minutes)
      AlarmService.stop(this)
      finish()
    }
    dismissButton.setOnClickListener {
      AlarmService.stop(this)
      finish()
    }

    hideSystemBars()
    handler.post(tick)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    bindIntent(intent)
  }

  override fun onResume() {
    super.onResume()
    current = this
  }

  override fun onPause() {
    super.onPause()
    if (current === this) current = null
  }

  override fun onDestroy() {
    handler.removeCallbacks(tick)
    super.onDestroy()
  }

  private fun bindIntent(intent: Intent?) {
    alarmId = intent?.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID)
    record = alarmId?.let { AlarmStore.find(this, it) }
    nameView.text = record?.name ?: getString(R.string.planix_alarm_default_name)
    snoozeButton.text = getString(R.string.planix_alarm_snooze, record?.snoozeInterval ?: 5)
  }

  private fun keepScreenOnAndShowWhenLocked() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
          WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON,
      )
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
  }

  private fun hideSystemBars() {
    WindowCompat.setDecorFitsSystemWindows(window, false)
    val controller = WindowInsetsControllerCompat(window, window.decorView)
    controller.hide(WindowInsetsCompat.Type.systemBars())
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
  }

  companion object {
    @Volatile
    private var current: AlarmActivity? = null

    fun start(context: Context, record: AlarmRecord) {
      val intent = Intent(context, AlarmActivity::class.java).apply {
        putExtra(AlarmScheduler.EXTRA_ALARM_ID, record.id)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or
          Intent.FLAG_ACTIVITY_CLEAR_TOP or
          Intent.FLAG_ACTIVITY_SINGLE_TOP or
          Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS
      }
      try {
        context.startActivity(intent)
      } catch (error: Exception) {
        Log.w("PlanixAlarms", "No se pudo abrir la pantalla de alarma", error)
      }
    }

    fun finishIfShowing() {
      val activity = current
      current = null
      activity?.runOnUiThread { activity.finish() }
    }
  }
}
