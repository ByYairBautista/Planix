import type { PluginListenerHandle } from "@capacitor/core";
export type AlarmSoundKind = "classic" | "gentle" | "calm" | "beep";
/**
 * Opciones que el frontend envía a Android para programar una alarma.
 * `time` es "HH:mm" y `days` usa 0 = domingo … 6 = sábado (igual que Date#getDay()).
 */
export interface ScheduleAlarmOptions {
    id: string;
    name: string;
    time: string;
    days: number[];
    sound: AlarmSoundKind;
    volume: number;
    vibrate: boolean;
    duration: number;
    repeatCount: number;
    snoozeInterval: 5 | 10 | 15;
    /** Época (ms) de activación exacta. Si se omite, se calcula desde `time` y `days`. */
    triggerAt?: number;
}
/** Estado de una alarma persistida en Android. */
export interface ScheduledAlarm {
    id: string;
    name: string;
    time: string;
    days: number[];
    sound: AlarmSoundKind;
    volume: number;
    vibrate: boolean;
    duration: number;
    repeatCount: number;
    snoozeInterval: 5 | 10 | 15;
    /** Época en milisegundos de la próxima activación. */
    triggerAt: number;
}
export interface AlarmStatus {
    ringing: boolean;
    alarms: ScheduledAlarm[];
}
export interface PermissionStatus {
    /** POST_NOTIFICATIONS concedido (API 33+) o notificaciones habilitadas. */
    notifications: boolean;
    /** USE_FULL_SCREEN_INTENT concededido (API 34+). */
    fullScreenIntent: boolean;
    /** SCHEDULE_EXACT_ALARM concedido (API 31+). No se requiere con setAlarmClock(). */
    exactAlarms: boolean;
}
export interface PlanixAlarmsPlugin {
    /** Programa una alarma recurrente y devuelve la época (ms) en que sonará. */
    scheduleAlarm(options: ScheduleAlarmOptions): Promise<{
        triggerAt: number;
    }>;
    /** Cancela una alarma programada y la elimina del almacenamiento nativo. */
    cancelAlarm(options: {
        id: string;
    }): Promise<void>;
    /** Reprograma una alarma para sonar dentro de `minutes` minutos. */
    snoozeAlarm(options: {
        id: string;
        minutes: number;
    }): Promise<{
        triggerAt: number;
    }>;
    /** Detiene el sonido/notificación/pantalla de la alarma que está sonando. */
    stopAlarm(): Promise<void>;
    /** Devuelve las alarmas programadas y si hay una sonando. */
    getAlarmStatus(): Promise<AlarmStatus>;
    /** Consulta el estado de los permisos necesarios. */
    checkAlarmPermissions(): Promise<PermissionStatus>;
    /** Solicita los permisos en tiempo de ejecución (notificaciones). */
    requestAlarmPermissions(): Promise<PermissionStatus>;
    /** Abre los ajustes de Android correspondientes. */
    openAlarmSettings(): Promise<void>;
    addListener(eventName: "alarmTriggered", listener: (event: {
        id: string;
        name: string;
    }) => void): Promise<PluginListenerHandle>;
    addListener(eventName: "alarmRinging", listener: (event: {
        id: string | null;
        ringing: boolean;
    }) => void): Promise<PluginListenerHandle>;
}
