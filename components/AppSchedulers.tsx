"use client";

import { useEffect, useRef, useState } from "react";
import { PlanixAlarms } from "@planix/alarms";
import { useApp } from "@/lib/providers";
import { nextReminderOccurrence, nowIso } from "@/lib/date-utils";
import { playAlarmSound, stopAllSounds } from "@/lib/sounds";
import { isNativeAlarmSupported } from "@/lib/native-alarms";
import { notifyToast } from "@/components/Toast";
import type { Alarm, Reminder } from "@/lib/types";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const REMINDER_NOTICE_KEY = "planix_notified_reminders";

function nextAlarmTrigger(alarm: Alarm, after: number) {
  const [hours, minutes] = alarm.time.split(":").map(Number);
  for (let offset = 0; offset < 8; offset += 1) {
    const date = new Date(after);
    date.setDate(date.getDate() + offset);
    date.setHours(hours, minutes, 0, 0);
    if (alarm.days.includes(date.getDay()) && date.getTime() > after) {
      return date.toISOString();
    }
  }
  return null;
}

function occurrenceKey(reminder: Reminder, kind: "anticipation" | "due") {
  return `${reminder.id}:${reminder.datetime}:${kind}`;
}

function readNotifiedOccurrences() {
  try {
    const saved = localStorage.getItem(REMINDER_NOTICE_KEY);
    return new Set<string>(saved ? JSON.parse(saved) as string[] : []);
  } catch (error) {
    console.error("No se pudieron leer los avisos ya enviados.", error);
    return new Set<string>();
  }
}

function sendReminderNotice(title: string, body: string, notificationsEnabled: boolean) {
  if (!notificationsEnabled) return;
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: `${basePath}/icons/icon-192.png` });
      return;
    } catch (error) {
      console.error("No se pudo mostrar la notificación del navegador.", error);
    }
  }
  notifyToast(`${title}: ${body}`, "info");
}

function advanceReminder(
  datetime: string,
  repeat: Exclude<Reminder["repeat"], "none">,
  now: number,
  monthlyDay?: number,
): string {
  for (let count = 0; count < 1200 && new Date(datetime).getTime() <= now; count += 1) {
    datetime = nextReminderOccurrence(datetime, repeat, monthlyDay);
  }
  return datetime;
}

export default function AppSchedulers() {
  const { db, saveDb, preferences } = useApp();
  const [activeAlarm, setActiveAlarm] = useState<Alarm | null>(null);
  const [currentTime, setCurrentTime] = useState("--:--:--");
  const activeAlarmRef = useRef<Alarm | null>(null);
  const notifiedRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setCurrentTime(new Date(now).toLocaleTimeString("es", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }));

      // En Android las alarmas las dispara AlarmManager y se muestran en la
      // activity nativa a pantalla completa; no usar el overlay de HTML.
      if (isNativeAlarmSupported()) return;
      if (activeAlarmRef.current) return;
      for (const alarm of db.alarms) {
        if (!alarm.active) continue;
        if (!alarm.nextTrigger) {
          const nextTrigger = nextAlarmTrigger(alarm, now);
          if (nextTrigger) {
            saveDb((current) => ({
              ...current,
              alarms: current.alarms.map((item) =>
                item.id === alarm.id ? { ...item, nextTrigger, updatedAt: nowIso() } : item,
              ),
            }));
            break;
          }
          continue;
        }
        if (new Date(alarm.nextTrigger).getTime() > now) continue;

        const nextTrigger = nextAlarmTrigger(alarm, now);
        const triggeredAlarm = { ...alarm, nextTrigger };
        activeAlarmRef.current = triggeredAlarm;
        setActiveAlarm(triggeredAlarm);
        saveDb((current) => ({
          ...current,
          alarms: current.alarms.map((item) =>
            item.id === alarm.id
              ? { ...item, nextTrigger, updatedAt: nowIso() }
              : item,
          ),
        }));
        try {
          playAlarmSound(alarm.sound, alarm.volume, alarm.duration, alarm.repeatCount);
        } catch (error) {
          console.error("No se pudo reproducir el sonido de la alarma.", error);
          notifyToast("No se pudo reproducir el sonido de la alarma.", "error");
        }
        if (alarm.vibrate && "vibrate" in navigator) {
          navigator.vibrate([500, 250, 500]);
        }
        break;
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [db.alarms, saveDb]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (notifiedRef.current === null) notifiedRef.current = readNotifiedOccurrences();
      const notified = notifiedRef.current;
      const now = Date.now();
      let updatedReminders: Reminder[] | null = null;

      for (const reminder of db.reminders) {
        if (reminder.attended) continue;
        const reminderTime = new Date(reminder.datetime).getTime();
        if (!Number.isFinite(reminderTime)) continue;

        const due = reminderTime <= now;
        const anticipationTime = reminderTime - reminder.anticipation * 60_000;
        const anticipationKey = occurrenceKey(reminder, "anticipation");
        const dueKey = occurrenceKey(reminder, "due");

        if (reminder.anticipation > 0 && anticipationTime <= now && !notified.has(anticipationKey)) {
          sendReminderNotice(
            "Recordatorio próximo",
            `${reminder.title} (${reminder.anticipation} min antes)`,
            preferences.notifications,
          );
          notified.add(anticipationKey);
        }

        if (due && !notified.has(dueKey)) {
          sendReminderNotice("Recordatorio", reminder.title, preferences.notifications);
          notified.add(dueKey);
        }

        if (due && reminder.repeat !== "none") {
          const nextDatetime = advanceReminder(
            reminder.datetime,
            reminder.repeat,
            now,
            reminder.repeatConfig?.dayOfMonth,
          );
          const nextReminder = { ...reminder, datetime: nextDatetime, attended: false, attendedAt: null };
          if (!updatedReminders) updatedReminders = db.reminders.slice();
          const index = updatedReminders.findIndex((item) => item.id === reminder.id);
          updatedReminders[index] = nextReminder;
        }
      }

      try {
        localStorage.setItem(REMINDER_NOTICE_KEY, JSON.stringify([...notified].slice(-500)));
      } catch (error) {
        console.error("No se pudieron guardar los avisos enviados.", error);
      }
      if (updatedReminders) {
        saveDb((current) => ({
          ...current,
          reminders: current.reminders.map((reminder) =>
            updatedReminders?.find((item) => item.id === reminder.id) ?? reminder,
          ),
        }));
      }
    }, 10_000);
    return () => window.clearInterval(interval);
  }, [db.reminders, preferences.notifications, saveDb]);

  useEffect(() => {
    if (!activeAlarm?.vibrate || !("vibrate" in navigator)) return;
    const interval = window.setInterval(() => navigator.vibrate([500, 250, 500]), 1800);
    return () => window.clearInterval(interval);
  }, [activeAlarm]);

  // Si una alarma nativa empieza a sonar, detener cualquier sonido del overlay web.
  useEffect(() => {
    if (!isNativeAlarmSupported()) return;
    const subscription = PlanixAlarms.addListener("alarmTriggered", () => {
      stopAllSounds();
      if ("vibrate" in navigator) navigator.vibrate(0);
    });
    return () => {
      void subscription.then((listener) => listener.remove());
    };
  }, []);

  const dismissAlarm = () => {
    stopAllSounds();
    if ("vibrate" in navigator) navigator.vibrate(0);
    activeAlarmRef.current = null;
    setActiveAlarm(null);
  };

  const snoozeAlarm = () => {
    if (!activeAlarm) return;
    const nextTrigger = new Date(Date.now() + activeAlarm.snoozeInterval * 60_000).toISOString();
    saveDb((current) => ({
      ...current,
      alarms: current.alarms.map((alarm) =>
        alarm.id === activeAlarm.id
          ? { ...alarm, nextTrigger, active: true, updatedAt: nowIso() }
          : alarm,
      ),
    }));
    dismissAlarm();
  };

  return activeAlarm ? (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 fade-in" style={{ background: "#1a2a36", color: "#F0E9DE" }} role="alertdialog" aria-label="Alarma activada">
      <div className="max-w-md w-full text-center">
        <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-[rgba(240,233,222,0.14)]">
          <span className="pulse-dot" style={{ background: "#D6A078", width: 7, height: 7 }} />
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[rgba(240,233,222,0.7)]">Alarma activada</span>
        </div>
        <div className="font-display tabular text-[88px] sm:text-[112px] leading-none font-[350] tracking-[-0.04em] mt-10">{currentTime}</div>
        <h2 className="font-display italic text-[28px] sm:text-[32px] font-[400] mt-6" style={{ color: "#D6A078" }}>{activeAlarm.name}</h2>
        <p className="text-[rgba(240,233,222,0.62)] mt-3 mb-12">Es hora de atender tu compromiso.</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <button type="button" onClick={dismissAlarm} className="btn btn-lg flex-1" style={{ background: "#F0E9DE", color: "#243746" }}>
            Detener
          </button>
          <button type="button" onClick={snoozeAlarm} className="btn btn-lg flex-1 border" style={{ borderColor: "rgba(240,233,222,0.22)", color: "#F0E9DE" }}>
            Posponer {activeAlarm.snoozeInterval} min
          </button>
        </div>
      </div>
    </div>
  ) : null;
}
