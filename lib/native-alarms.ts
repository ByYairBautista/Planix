"use client";

import { Capacitor } from "@capacitor/core";
import { PlanixAlarms } from "@planix/alarms";
import type {
  AlarmStatus,
  PermissionStatus,
  ScheduledAlarm,
  ScheduleAlarmOptions,
} from "@planix/alarms";

import type { Alarm } from "@/lib/types";

/**
 * Las alarmas nativas solo existen en Android. En la PWA se mantiene el
 * programador con Web Audio de `AppSchedulers`.
 */
export function isNativeAlarmSupported() {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export function alarmToOptions(alarm: Alarm): ScheduleAlarmOptions {
  return {
    id: alarm.id,
    name: alarm.name || "Alarma",
    time: alarm.time,
    days: [...alarm.days],
    sound: alarm.sound,
    volume: alarm.volume,
    vibrate: alarm.vibrate,
    duration: alarm.duration,
    repeatCount: alarm.repeatCount,
    snoozeInterval: alarm.snoozeInterval,
  };
}

/** Programa una alarma nativa desde el frontend (usado por el botón de prueba). */
export async function scheduleAlarm(options: ScheduleAlarmOptions) {
  if (!isNativeAlarmSupported()) {
    throw new Error("Las alarmas nativas solo están disponibles en Android.");
  }
  return await PlanixAlarms.scheduleAlarm(options);
}

/** Cancela una alarma nativa concreta (usado para limpiar la alarma de prueba). */
export async function cancelNativeAlarm(id: string) {
  if (!isNativeAlarmSupported()) return;
  try {
    await PlanixAlarms.cancelAlarm({ id });
  } catch (error) {
    console.error("No se pudo cancelar la alarma nativa.", error);
  }
}

function sameConfig(a: ScheduleAlarmOptions, b: ScheduledAlarm) {
  const sameDays =
    a.days.length === b.days.length && a.days.every((day, index) => day === b.days[index]);
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.time === b.time &&
    a.sound === b.sound &&
    Math.abs(a.volume - b.volume) < 0.001 &&
    a.vibrate === b.vibrate &&
    a.duration === b.duration &&
    a.repeatCount === b.repeatCount &&
    a.snoozeInterval === b.snoozeInterval &&
    sameDays
  );
}

export interface NativeAlarmSyncResult {
  /** id de alarma -> próxima activación (ISO) según Android, o null si está inactiva. */
  triggers: Record<string, string | null>;
}

/**
 * Sincroniza el estado de las alarmas del frontend con AlarmManager.
 * - Cancela las alarmas inactivas, eliminadas o con configuración cambiada.
 * - Programa las nuevas o modificadas.
 * - Devuelve los `triggerAt` nativos para mantener `nextTrigger` del frontend
 *   alineado (fundamental tras una posposición hecha desde la activity nativa).
 */
export async function syncNativeAlarms(alarms: Alarm[]): Promise<NativeAlarmSyncResult> {
  if (!isNativeAlarmSupported()) return { triggers: {} };

  try {
    const status: AlarmStatus = await PlanixAlarms.getAlarmStatus();
    const nativeById = new Map<string, ScheduledAlarm>(
      status.alarms.map((alarm) => [alarm.id, alarm]),
    );
    const desired = new Map<string, Alarm>();
    for (const alarm of alarms) {
      if (alarm.active) desired.set(alarm.id, alarm);
    }

    for (const native of status.alarms) {
      const alarm = desired.get(native.id);
      if (!alarm || !sameConfig(alarmToOptions(alarm), native)) {
        await PlanixAlarms.cancelAlarm({ id: native.id });
        nativeById.delete(native.id);
      }
    }

    for (const alarm of desired.values()) {
      const native = nativeById.get(alarm.id);
      const options = alarmToOptions(alarm);
      if (native && sameConfig(options, native) && native.triggerAt > Date.now()) continue;
      const result = await PlanixAlarms.scheduleAlarm(options);
      nativeById.set(alarm.id, {
        ...options,
        triggerAt: result.triggerAt,
      });
    }

    const triggers: Record<string, string | null> = {};
    for (const alarm of alarms) {
      if (!alarm.active) {
        triggers[alarm.id] = null;
        continue;
      }
      const native = nativeById.get(alarm.id);
      if (native && native.triggerAt > Date.now()) {
        triggers[alarm.id] = new Date(native.triggerAt).toISOString();
      }
    }
    return { triggers };
  } catch (error) {
    console.error("No se pudieron sincronizar las alarmas nativas.", error);
    return { triggers: {} };
  }
}

export async function checkNativeAlarmPermissions(): Promise<PermissionStatus | null> {
  if (!isNativeAlarmSupported()) return null;
  try {
    return await PlanixAlarms.checkAlarmPermissions();
  } catch (error) {
    console.error("No se pudieron consultar los permisos de alarma.", error);
    return null;
  }
}

export async function requestNativeAlarmPermissions(): Promise<PermissionStatus | null> {
  if (!isNativeAlarmSupported()) return null;
  try {
    return await PlanixAlarms.requestAlarmPermissions();
  } catch (error) {
    console.error("No se pudieron solicitar los permisos de alarma.", error);
    return null;
  }
}

export async function openNativeAlarmSettings() {
  if (!isNativeAlarmSupported()) return;
  try {
    await PlanixAlarms.openAlarmSettings();
  } catch (error) {
    console.error("No se pudieron abrir los ajustes de alarma.", error);
  }
}

/** Detiene el sonido/pantalla de la alarma que está sonando. */
export async function stopNativeAlarm() {
  if (!isNativeAlarmSupported()) return;
  try {
    await PlanixAlarms.stopAlarm();
  } catch (error) {
    console.error("No se pudo detener la alarma nativa.", error);
  }
}
