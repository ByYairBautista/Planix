package com.planix.alarms

import android.content.Context
import org.json.JSONArray

/** Persistencia local de las alarmas programadas, independiente del proceso. */
object AlarmStore {

  private const val PREFS = "planix_alarm_store"
  private const val KEY = "alarms"

  private fun prefs(context: Context) =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun list(context: Context): List<AlarmRecord> {
    val raw = prefs(context).getString(KEY, null) ?: return emptyList()
    return try {
      val array = JSONArray(raw)
      (0 until array.length()).map { AlarmRecord.fromJson(array.getJSONObject(it)) }
    } catch (_: Exception) {
      emptyList()
    }
  }

  fun find(context: Context, id: String): AlarmRecord? =
    list(context).firstOrNull { it.id == id }

  fun put(context: Context, record: AlarmRecord) {
    val all = list(context).toMutableList()
    val index = all.indexOfFirst { it.id == record.id }
    if (index >= 0) all[index] = record else all.add(record)
    save(context, all)
  }

  fun remove(context: Context, id: String) {
    save(context, list(context).filterNot { it.id == id })
  }

  fun clear(context: Context) {
    prefs(context).edit().remove(KEY).apply()
  }

  private fun save(context: Context, alarms: List<AlarmRecord>) {
    val array = JSONArray()
    alarms.forEach { array.put(it.toJson()) }
    prefs(context).edit().putString(KEY, array.toString()).apply()
  }
}
