package com.planix.alarms

import java.util.Calendar

/** Cálculo de la siguiente activación, equivalente a la lógica del frontend. */
object AlarmTimes {

  /**
   * Devuelve la época (ms) de la próxima ocurrencia de `time` en `days`,
   * buscando hasta 14 días hacia adelante. `days` usa 0 = domingo.
   */
  fun nextTrigger(time: String, days: List<Int>, afterMs: Long = System.currentTimeMillis()): Long? {
    if (days.isEmpty()) return null
    val parts = time.split(":")
    if (parts.size < 2) return null
    val hour = parts[0].toIntOrNull() ?: return null
    val minute = parts[1].toIntOrNull() ?: return null

    val base = Calendar.getInstance()
    base.timeInMillis = afterMs

    for (offset in 0..13) {
      val candidate = base.clone() as Calendar
      candidate.add(Calendar.DAY_OF_YEAR, offset)
      candidate.set(Calendar.HOUR_OF_DAY, hour)
      candidate.set(Calendar.MINUTE, minute)
      candidate.set(Calendar.SECOND, 0)
      candidate.set(Calendar.MILLISECOND, 0)
      // Calendar.DAY_OF_WEEK: 1 = domingo … 7 = sábado. Date#getDay(): 0 = domingo.
      val jsDay = candidate.get(Calendar.DAY_OF_WEEK) - 1
      if (days.contains(jsDay) && candidate.timeInMillis > afterMs) {
        return candidate.timeInMillis
      }
    }
    return null
  }
}
