package com.planix.alarms

import org.json.JSONArray
import org.json.JSONObject

/**
 * Alarma tal como se persiste en SharedPreferences. Se guarda la configuración
 * completa para poder reprogramar la siguiente ocurrencia tras sonar y después
 * de un reinicio del dispositivo.
 */
data class AlarmRecord(
  val id: String,
  val name: String,
  val time: String,
  val days: List<Int>,
  val sound: String,
  val volume: Double,
  val vibrate: Boolean,
  val duration: Int,
  val repeatCount: Int,
  val snoozeInterval: Int,
  var triggerAt: Long,
) {

  fun toJson(): JSONObject {
    val json = JSONObject()
    json.put("id", id)
    json.put("name", name)
    json.put("time", time)
    json.put("days", JSONArray(days))
    json.put("sound", sound)
    json.put("volume", volume)
    json.put("vibrate", vibrate)
    json.put("duration", duration)
    json.put("repeatCount", repeatCount)
    json.put("snoozeInterval", snoozeInterval)
    json.put("triggerAt", triggerAt)
    return json
  }

  companion object {
    fun fromJson(json: JSONObject): AlarmRecord {
      val daysArray = json.optJSONArray("days") ?: JSONArray()
      val days = (0 until daysArray.length()).map { daysArray.optInt(it) }
      return AlarmRecord(
        id = json.optString("id"),
        name = json.optString("name", "Alarma"),
        time = json.optString("time", "07:00"),
        days = days,
        sound = json.optString("sound", "classic"),
        volume = json.optDouble("volume", 0.8),
        vibrate = json.optBoolean("vibrate", true),
        duration = json.optInt("duration", 60),
        repeatCount = json.optInt("repeatCount", 3),
        snoozeInterval = json.optInt("snoozeInterval", 5),
        triggerAt = json.optLong("triggerAt", 0L),
      )
    }
  }
}
