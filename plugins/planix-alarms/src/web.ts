import { WebPlugin } from "@capacitor/core";

import type {
  AlarmStatus,
  PermissionStatus,
  PlanixAlarmsPlugin,
  ScheduledAlarm,
} from "./definitions";

const unavailable = "PlanixAlarms solo está disponible en Android nativo.";

/**
 * Implementación web del plugin. La PWA sigue usando el programador con
 * Web Audio de `AppSchedulers`; este stub únicamente evita errores si se
 * llama al plugin desde el navegador.
 */
export class PlanixAlarmsWeb extends WebPlugin implements PlanixAlarmsPlugin {
  async scheduleAlarm(): Promise<{ triggerAt: number }> {
    throw this.unimplemented(unavailable);
  }

  async cancelAlarm(): Promise<void> {
    throw this.unimplemented(unavailable);
  }

  async snoozeAlarm(): Promise<{ triggerAt: number }> {
    throw this.unimplemented(unavailable);
  }

  async stopAlarm(): Promise<void> {
    throw this.unimplemented(unavailable);
  }

  async getAlarmStatus(): Promise<AlarmStatus> {
    return { ringing: false, alarms: [] as ScheduledAlarm[] };
  }

  async checkAlarmPermissions(): Promise<PermissionStatus> {
    return { notifications: false, fullScreenIntent: false, exactAlarms: false };
  }

  async requestAlarmPermissions(): Promise<PermissionStatus> {
    return this.checkAlarmPermissions();
  }

  async openAlarmSettings(): Promise<void> {
    // No hay ajustes nativos en la web.
  }

  async addListener() {
    return { remove: () => Promise.resolve() };
  }
}
