"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlanixAlarmsWeb = void 0;
const core_1 = require("@capacitor/core");
const unavailable = "PlanixAlarms solo está disponible en Android nativo.";
/**
 * Implementación web del plugin. La PWA sigue usando el programador con
 * Web Audio de `AppSchedulers`; este stub únicamente evita errores si se
 * llama al plugin desde el navegador.
 */
class PlanixAlarmsWeb extends core_1.WebPlugin {
    async scheduleAlarm() {
        throw this.unimplemented(unavailable);
    }
    async cancelAlarm() {
        throw this.unimplemented(unavailable);
    }
    async snoozeAlarm() {
        throw this.unimplemented(unavailable);
    }
    async stopAlarm() {
        throw this.unimplemented(unavailable);
    }
    async getAlarmStatus() {
        return { ringing: false, alarms: [] };
    }
    async checkAlarmPermissions() {
        return { notifications: false, fullScreenIntent: false, exactAlarms: false };
    }
    async requestAlarmPermissions() {
        return this.checkAlarmPermissions();
    }
    async openAlarmSettings() {
        // No hay ajustes nativos en la web.
    }
    async addListener() {
        return { remove: () => Promise.resolve() };
    }
}
exports.PlanixAlarmsWeb = PlanixAlarmsWeb;
