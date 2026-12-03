import { WebPlugin } from "@capacitor/core";
import type { AlarmStatus, PermissionStatus, PlanixAlarmsPlugin } from "./definitions";
/**
 * Implementación web del plugin. La PWA sigue usando el programador con
 * Web Audio de `AppSchedulers`; este stub únicamente evita errores si se
 * llama al plugin desde el navegador.
 */
export declare class PlanixAlarmsWeb extends WebPlugin implements PlanixAlarmsPlugin {
    scheduleAlarm(): Promise<{
        triggerAt: number;
    }>;
    cancelAlarm(): Promise<void>;
    snoozeAlarm(): Promise<{
        triggerAt: number;
    }>;
    stopAlarm(): Promise<void>;
    getAlarmStatus(): Promise<AlarmStatus>;
    checkAlarmPermissions(): Promise<PermissionStatus>;
    requestAlarmPermissions(): Promise<PermissionStatus>;
    openAlarmSettings(): Promise<void>;
    addListener(): Promise<{
        remove: () => Promise<void>;
    }>;
}
