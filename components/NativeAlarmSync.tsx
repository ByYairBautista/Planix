"use client";

import { useEffect, useRef } from "react";
import { App } from "@capacitor/app";

import { useApp } from "@/lib/providers";
import { isNativeAlarmSupported, syncNativeAlarms } from "@/lib/native-alarms";
import { nowIso } from "@/lib/date-utils";

/**
 * Mantiene las alarmas de Android sincronizadas con el estado de Next.js.
 * Se ejecuta al montar, cuando cambia la configuración de una alarma y cuando
 * la app vuelve a primer plano (para recoger posposiciones hechas en nativo).
 */
export default function NativeAlarmSync() {
  const { db, saveDb, ready } = useApp();
  const alarmsRef = useRef(db.alarms);
  const inFlight = useRef(false);

  useEffect(() => {
    alarmsRef.current = db.alarms;
  }, [db.alarms]);

  const alarmsKey = JSON.stringify(
    db.alarms.map((alarm) => ({
      id: alarm.id,
      active: alarm.active,
      name: alarm.name,
      time: alarm.time,
      days: alarm.days,
      sound: alarm.sound,
      volume: alarm.volume,
      vibrate: alarm.vibrate,
      duration: alarm.duration,
      repeatCount: alarm.repeatCount,
      snoozeInterval: alarm.snoozeInterval,
    })),
  );

  useEffect(() => {
    // Espera a que los datos locales estén cargados para no cancelar alarmas
    // nativas con el estado vacío de la primera renderización.
    if (!ready || !isNativeAlarmSupported()) return undefined;

    let cancelled = false;

    const run = async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const { triggers } = await syncNativeAlarms(alarmsRef.current);
        if (cancelled || Object.keys(triggers).length === 0) return;

        saveDb((current) => {
          let changed = false;
          const alarms = current.alarms.map((alarm) => {
            const trigger = triggers[alarm.id];
            if (trigger === undefined) return alarm;
            const nextTrigger =
              trigger && new Date(trigger).getTime() > Date.now() ? trigger : null;
            if (alarm.nextTrigger === nextTrigger) return alarm;
            changed = true;
            return {
              ...alarm,
              nextTrigger,
              updatedAt: nextTrigger ? nowIso() : alarm.updatedAt,
            };
          });
          return changed ? { ...current, alarms } : current;
        });
      } finally {
        inFlight.current = false;
      }
    };

    void run();

    const stateSubscription = App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) void run();
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible") void run();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      void stateSubscription.then((subscription) => subscription.remove());
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // `alarmsKey` evita sincronizar en cada render; `saveDb` es estable.
  }, [ready, alarmsKey, saveDb]);

  return null;
}
