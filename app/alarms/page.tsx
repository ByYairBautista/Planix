"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useApp } from "@/lib/providers";
import { generateId } from "@/lib/storage";
import { nowIso, parseHHmm } from "@/lib/date-utils";
import { requestAudio } from "@/lib/sounds";
import {
  cancelNativeAlarm,
  checkNativeAlarmPermissions,
  isNativeAlarmSupported,
  openNativeAlarmSettings,
  requestNativeAlarmPermissions,
  scheduleAlarm,
  stopNativeAlarm,
} from "@/lib/native-alarms";
import { Button, Input, Badge, Label, Select, Switch, Icon, ICONS, IconButton, Notice, PageHeader, Segmented } from "@/components/ui";
import { Dialog } from "@/components/ui";
import EmptyState from "@/components/EmptyState";
import FAB from "@/components/FAB";
import type { Alarm, AlarmSound } from "@/lib/types";

const DAYS = [
  { n: 0, label: "Dom" }, { n: 1, label: "Lun" }, { n: 2, label: "Mar" },
  { n: 3, label: "Mié" }, { n: 4, label: "Jue" }, { n: 5, label: "Vie" }, { n: 6, label: "Sáb" },
];
const SOUNDS: { value: AlarmSound; label: string }[] = [
  { value: "classic", label: "Clásica" }, { value: "gentle", label: "Suave" },
  { value: "calm", label: "Calma" }, { value: "beep", label: "Bip" },
];
const SNOOZE_MINUTES = [5, 10, 15] as const;

function nextTrigger(time: string, days: number[]): string | null {
  if (!days.length) return null;
  const { h, m } = parseHHmm(time);
  const now = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    d.setHours(h, m, 0, 0);
    if (days.includes(d.getDay()) && d.getTime() > now.getTime()) return d.toISOString();
  }
  return null;
}

function timeUntil(iso: string | null) {
  if (!iso) return "--:--:--";
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "00:00:00";
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function AlarmsPage() {
  const { db, user, saveDb } = useApp();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [alarmsWithNext, setAlarmsWithNext] = useState<Array<Alarm & { nextTrigger: string | null }>>([]);
  const [soonest, setSoonest] = useState<Alarm & { nextTrigger: string | null } | null>(null);
  const [soonestTimeLeft, setSoonestTimeLeft] = useState("--:--:--");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [testAlarm, setTestAlarm] = useState<{ id: string; triggerAt: string } | null>(null);
  const [permissionWarning, setPermissionWarning] = useState<string | null>(null);

  const alarms = useMemo(() => db.alarms.filter((a) => a.userId === user.id), [db, user.id]);

  const openEdit = useCallback((id: string) => { setEditId(id); setOpen(true); }, []);
  const closeModal = useCallback(() => { setOpen(false); setEditId(null); }, []);

  useEffect(() => {
    const update = () => {
      const list = alarms.map((a) => {
        const regular = nextTrigger(a.time, a.days);
        const stored = a.nextTrigger;
        const trigger = stored && regular && new Date(stored).getTime() < new Date(regular).getTime() ? stored : (stored && !regular ? stored : regular);
        return { ...a, nextTrigger: trigger };
      });
      setAlarmsWithNext(list);
      const active = list.filter((a) => a.active && a.nextTrigger);
      let next: Alarm & { nextTrigger: string | null } | null = null;
      if (active.length) {
        next = active.reduce((prev, cur) => new Date(cur.nextTrigger!).getTime() < new Date(prev.nextTrigger!).getTime() ? cur : prev);
      }
      setSoonest(next);
      setSoonestTimeLeft(next ? timeUntil(next.nextTrigger) : "--:--:--");
    };
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [alarms]);

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ message: msg, type }); setTimeout(() => setToast(null), 4000);
  }, []);

  const saveDbRef = useRef(saveDb);
  useEffect(() => { saveDbRef.current = saveDb; }, [saveDb]);

  const stopTestAlarm = useCallback(() => {
    const id = testAlarm?.id;
    void stopNativeAlarm();
    if (id) {
      void cancelNativeAlarm(id);
      saveDbRef.current((d) => ({ ...d, alarms: d.alarms.filter((a) => a.id !== id) }));
    }
    setTestAlarm(null);
  }, [testAlarm]);

  // La alarma de prueba no debe quedar programada para siempre: se cancela y
  // se elimina de la base local un minuto después de crearse.
  useEffect(() => {
    if (!testAlarm) return;
    const id = testAlarm.id;
    const timeout = setTimeout(() => {
      void stopNativeAlarm();
      void cancelNativeAlarm(id);
      saveDbRef.current((d) => ({ ...d, alarms: d.alarms.filter((a) => a.id !== id) }));
      setTestAlarm(null);
    }, 60_000);
    return () => clearTimeout(timeout);
  }, [testAlarm]);

  // En Android nativo, avisa si faltan permisos para la pantalla completa.
  useEffect(() => {
    if (!isNativeAlarmSupported()) return;
    let cancelled = false;
    void (async () => {
      const status = await checkNativeAlarmPermissions();
      if (!cancelled && status && (!status.notifications || !status.fullScreenIntent)) {
        setPermissionWarning(
          "Para que las alarmas interrumpan a pantalla completa, concede notificaciones y pantalla completa.",
        );
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const toggleAlarm = useCallback((id: string) => {
    void requestAudio();
    void requestNativeAlarmPermissions();
    const a = db.alarms.find((x) => x.id === id);
    const active = !a?.active;
    saveDb((d) => ({
      ...d,
      alarms: d.alarms.map((x) => x.id === id ? {
        ...x,
        active,
        nextTrigger: active ? nextTrigger(x.time, x.days) : null,
        updatedAt: nowIso(),
      } : x),
    }));
    showToast(active ? "Alarma activada" : "Alarma desactivada", "success");
  }, [db, saveDb, showToast]);

  const testNativeAlarm = useCallback(async () => {
    if (!isNativeAlarmSupported()) {
      showToast("Las alarmas nativas solo están disponibles en Android.", "error");
      return;
    }
    try {
      await requestNativeAlarmPermissions();
      const now = new Date();
      const trigger = new Date(now.getTime() + 30 * 1000); // 30 segundos
      const hh = String(trigger.getHours()).padStart(2, "0");
      const mm = String(trigger.getMinutes()).padStart(2, "0");
      const time = `${hh}:${mm}`;
      const day = trigger.getDay(); // 0 = domingo … 6 = sábado
      const id = `test_${Date.now()}`;
      const result = await scheduleAlarm({
        id,
        name: "Prueba de alarma",
        time,
        days: [day],
        sound: "classic",
        volume: 0.8,
        vibrate: true,
        duration: 30,
        repeatCount: 1,
        snoozeInterval: 5,
        triggerAt: trigger.getTime(),
      });
      // Guardar también en db para que aparezca en la lista de alarmas
      saveDb((d) => ({
        ...d,
        alarms: [
          {
            id,
            userId: user.id,
            time,
            days: [day],
            active: true,
            name: "Prueba de alarma",
            sound: "classic",
            volume: 0.8,
            vibrate: true,
            duration: 30,
            repeatCount: 1,
            snoozeInterval: 5,
            nextTrigger: new Date(result.triggerAt).toISOString(),
            createdAt: nowIso(),
            updatedAt: nowIso(),
          },
          ...d.alarms,
        ],
      }));
      setTestAlarm({ id, triggerAt: new Date(result.triggerAt).toISOString() });
      showToast("Alarma de prueba programada en 30 segundos.", "success");
    } catch (error) {
      console.error("No se pudo programar la alarma de prueba.", error);
      showToast("No se pudo programar la alarma de prueba.", "error");
    }
  }, [showToast, saveDb, user.id]);

  const handleSave = useCallback((data: {
    name: string; time: string; days: number[]; active: boolean; sound: AlarmSound;
    volume: number; vibrate: boolean; duration: number; repeatCount: number; snoozeInterval: 5 | 10 | 15;
  }) => {
    void requestAudio();
    void requestNativeAlarmPermissions();
    const alarm: Alarm = {
      id: editId || generateId("alarm"), userId: user.id, time: data.time, days: data.days, active: data.active,
      name: data.name || "Alarma", sound: data.sound, volume: data.volume, vibrate: data.vibrate,
      duration: data.duration, repeatCount: data.repeatCount, snoozeInterval: data.snoozeInterval,
      nextTrigger: data.active ? nextTrigger(data.time, data.days) : null,
      createdAt: editId ? db.alarms.find((a) => a.id === editId)?.createdAt ?? nowIso() : nowIso(),
      updatedAt: nowIso(),
    };
    saveDb((d) => {
      const next = { ...d };
      if (editId) next.alarms = next.alarms.map((a) => a.id === editId ? alarm : a);
      else next.alarms = [alarm, ...next.alarms];
      return next;
    });
    setOpen(false); setEditId(null);
    showToast(editId ? "Alarma actualizada" : "Alarma creada", "success");
  }, [editId, user.id, db.alarms, saveDb, showToast]);

  const deleteAlarm = useCallback((id: string) => {
    if (!window.confirm("¿Eliminar esta alarma?")) return;
    saveDb((d) => ({ ...d, alarms: d.alarms.filter((a) => a.id !== id) }));
    showToast("Alarma eliminada", "success");
  }, [saveDb, showToast]);

  const dayLabels = (days: number[]) => days.map((d) => DAYS.find((x) => x.n === d)!.label).join(", ");
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

  return (
    <div className="page-wrap max-w-[880px] fade-in">
      <PageHeader
        eyebrow="Tiempo"
        title="Alarmas"
        subtitle="Despierta a tiempo con tus alarmas personalizadas."
        actions={<>
          {isNativeAlarmSupported() && (
            <Button
              variant="ghost"
              onClick={testNativeAlarm}
              disabled={!!testAlarm}
            >
              <Icon name="play" size={14} />
              {testAlarm ? "Prueba programada" : "Probar alarma nativa (30s)"}
            </Button>
          )}
          <Button onClick={() => setOpen(true)}><Icon name="plus" size={16} strokeWidth={2} />Nueva alarma</Button>
        </>}
      />

      <div className="space-y-3 mb-5 empty:hidden">
        {toast && (<Notice tone={toast.type}>{toast.message}</Notice>)}

        {permissionWarning && (
          <Notice
            tone="error"
            action={<>
              <Button variant="ghost" size="sm" onClick={() => void openNativeAlarmSettings()}>Abrir ajustes</Button>
              <Button variant="quiet" size="sm" onClick={() => setPermissionWarning(null)}>Cerrar</Button>
            </>}
          >
            {permissionWarning}
          </Notice>
        )}

        {testAlarm && isNativeAlarmSupported() && (
          <Notice
            tone="info"
            action={<Button variant="ghost" size="sm" onClick={stopTestAlarm}>Detener prueba</Button>}
          >
            Alarma de prueba programada{" "}
            <span className="tabular text-[var(--color-text-muted)]">{new Date(testAlarm.triggerAt).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
          </Notice>
        )}
      </div>

      {/* Próxima alarma */}
      {soonest && (
        <section className="card-hero px-6 py-7 sm:px-9 sm:py-8 mb-6">
          <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[rgba(240,233,222,0.6)] inline-flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#D6A078]" />Próxima alarma</p>
              <p className="font-display text-[56px] sm:text-[68px] leading-none font-[320] tracking-[-0.035em] tabular mt-4">{soonest.time}</p>
              <p className="text-[15px] mt-3"><span className="font-medium">{soonest.name}</span> <span className="text-[rgba(240,233,222,0.6)]">· {dayLabels(soonest.days)}</span></p>
            </div>
            <div className="sm:text-right sm:pl-8 sm:border-l border-[rgba(240,233,222,0.12)]">
              <p className="font-mono tabular text-[28px] sm:text-[32px] leading-none text-[#D6A078]">{soonestTimeLeft}</p>
              <p className="text-[12px] text-[rgba(240,233,222,0.6)] mt-2">falta para sonar</p>
            </div>
          </div>
        </section>
      )}

      {alarms.length === 0 ? (
        <div className="card">
          <EmptyState title="Sin alarmas" subtitle="Crea tu primera alarma para empezar el día a tiempo." icon={ICONS.alarm} action={() => setOpen(true)} actionLabel="Crear alarma" />
        </div>
      ) : (
        <ul className="card list-rows overflow-hidden">
          {alarmsWithNext.map((a) => (
            <li key={a.id} className="group row-item flex items-center gap-4 sm:gap-6 px-4 sm:px-6 py-5">
              <div className={["flex-1 min-w-0 transition-opacity", a.active ? "" : "opacity-50"].join(" ")}>
                <div className="flex items-baseline gap-3 sm:gap-4 flex-wrap">
                  <p className="font-display text-[38px] sm:text-[44px] leading-none font-[350] tracking-[-0.03em] tabular text-[var(--color-text)]">{a.time}</p>
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-medium text-[var(--color-text)] truncate">{a.name}</p>
                    <p className="text-[12px] text-[var(--color-text-muted)] inline-flex items-center gap-1.5"><Icon name="volume" size={12} />{SOUNDS.find((s) => s.value === a.sound)?.label || a.sound}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3.5">
                  <div className="flex gap-1" aria-label={`Días: ${dayLabels(a.days)}`}>
                    {WEEK_ORDER.map((n) => {
                      const on = a.days.includes(n);
                      return (
                        <span key={n} className={["w-[26px] h-[22px] rounded-[6px] text-[10.5px] font-semibold inline-flex items-center justify-center", on ? "bg-[var(--color-accent)] text-[var(--color-on-accent)]" : "bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]"].join(" ")}>
                          {DAYS.find((x) => x.n === n)!.label.charAt(0)}
                        </span>
                      );
                    })}
                  </div>
                  {a.active && a.nextTrigger && (<span className="text-[12px] text-[var(--color-text-secondary)] inline-flex items-center gap-1.5 tabular"><Icon name="clock" size={12} />Siguiente en {timeUntil(a.nextTrigger)}</span>)}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 sm:gap-3 shrink-0">
                <Badge variant={a.active ? "success" : "neutral"} className="hidden sm:inline-flex">{a.active ? "Activa" : "Inactiva"}</Badge>
                <Switch checked={a.active} onChange={() => toggleAlarm(a.id)} />
                <div className="reveal-actions flex gap-0.5">
                  <IconButton icon="edit" label="Editar" size="sm" onClick={(e) => { e.stopPropagation(); openEdit(a.id); }} />
                  <IconButton icon="trash" label="Eliminar" size="sm" variant="danger" onClick={(e) => { e.stopPropagation(); deleteAlarm(a.id); }} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlarmFormModal open={open} onClose={closeModal} editId={editId} onSave={handleSave} />

      <FAB onClick={() => setOpen(true)} />
    </div>
  );
}

function AlarmFormModal({ open, onClose, editId, onSave }: { open: boolean; onClose: () => void; editId: string | null; onSave: (data: { name: string; time: string; days: number[]; active: boolean; sound: AlarmSound; volume: number; vibrate: boolean; duration: number; repeatCount: number; snoozeInterval: 5 | 10 | 15; }) => void; }) {
  const { db } = useApp();
  const [name, setName] = useState("Alarma");
  const [time, setTime] = useState("07:00");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [active, setActive] = useState(true);
  const [sound, setSound] = useState<AlarmSound>("classic");
  const [volume, setVolume] = useState(0.8);
  const [vibrate, setVibrate] = useState(true);
  const [duration, setDuration] = useState(60);
  const [repeatCount, setRepeatCount] = useState(3);
  const [snoozeInterval, setSnoozeInterval] = useState<5 | 10 | 15>(5);

  // The dialog form intentionally loads values from the selected alarm.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!open) return;
    if (editId) {
      const a = db.alarms.find((x) => x.id === editId);
      if (a) { setName(a.name); setTime(a.time); setDays([...a.days]); setActive(a.active); setSound(a.sound); setVolume(a.volume); setVibrate(a.vibrate); setDuration(a.duration); setRepeatCount(a.repeatCount); setSnoozeInterval(a.snoozeInterval); }
    } else {
      setName("Alarma"); setTime("07:00"); setDays([1, 2, 3, 4, 5]); setActive(true); setSound("classic"); setVolume(0.8); setVibrate(true); setDuration(60); setRepeatCount(3); setSnoozeInterval(5);
    }
  }, [open, editId, db]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const toggleDay = (n: number) => { setDays((prev) => prev.includes(n) ? prev.filter((d) => d !== n) : [...prev, n].sort((a, b) => a - b)); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!days.length) { alert("Selecciona al menos un día"); return; }
    onSave({ name, time, days, active, sound, volume: Number(volume.toFixed(1)), vibrate, duration, repeatCount, snoozeInterval });
  };

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="pr-10">
          <p className="eyebrow mb-2.5">Alarma</p>
          <h2 className="font-display text-[26px] font-[420] tracking-[-0.02em] leading-tight text-[var(--color-text)]">{editId ? "Editar alarma" : "Nueva alarma"}</h2>
        </div>

        <div className="card-muted p-5 flex flex-col items-center gap-2">
          <Label className="mb-0">Hora</Label>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required aria-label="Hora" className="bg-transparent text-center font-display text-[44px] sm:text-[52px] leading-none font-[350] tracking-[-0.03em] tabular text-[var(--color-text)] outline-none rounded-[10px] focus:bg-[var(--color-surface)] px-2" />
        </div>

        <div><Label>Nombre de la alarma</Label><Input value={name} onChange={(e) => setName(e.target.value)} required autoFocus /></div>

        <div><Label>Días de repetición</Label><div className="grid grid-cols-7 gap-1.5">{DAYS.map((d) => {
          const sel = days.includes(d.n);
          return (<button key={d.n} type="button" onClick={() => toggleDay(d.n)} className="day-toggle" aria-pressed={sel}>{d.label}</button>);
        })}</div></div>

        <div className="rounded-[12px] border border-[var(--color-border)] list-rows">
          <div className="flex items-center justify-between gap-4 px-4 py-3"><span className="text-[13.5px] font-medium text-[var(--color-text)] inline-flex items-center gap-2.5"><Icon name="alarm" size={16} className="text-[var(--color-text-muted)]" />Alarma activada</span><Switch checked={active} onChange={setActive} /></div>
          <div className="flex items-center justify-between gap-4 px-4 py-3"><span className="text-[13.5px] font-medium text-[var(--color-text)] inline-flex items-center gap-2.5"><Icon name="vibrate" size={16} className="text-[var(--color-text-muted)]" />Vibración</span><Switch checked={vibrate} onChange={setVibrate} /></div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Sonido</Label><Select value={sound} onChange={(value) => {
            const option = SOUNDS.find((item) => item.value === value);
            if (option) setSound(option.value);
          }} options={SOUNDS} /></div>
          <div>
            <div className="flex items-center justify-between"><Label>Volumen</Label><span className="text-[11.5px] font-medium tabular text-[var(--color-text-secondary)] mb-2">{Math.round(volume * 100)}%</span></div>
            <div className="h-[42px] flex items-center gap-3"><Icon name="volume" size={16} className="text-[var(--color-text-muted)]" /><input type="range" min="0" max="1" step="0.1" value={volume} onChange={(e) => setVolume(parseFloat(e.target.value))} className="range" style={{ background: `linear-gradient(to right, var(--color-accent) ${volume * 100}%, var(--color-border) ${volume * 100}%)` }} aria-label="Volumen" /></div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div><Label>Duración (seg)</Label><Input type="number" value={String(duration)} onChange={(e) => setDuration(Number(e.target.value) || 30)} /></div>
          <div><Label>Veces a repetir</Label><Input type="number" value={String(repeatCount)} onChange={(e) => setRepeatCount(Number(e.target.value) || 1)} /></div>
        </div>

        <div><Label>Intervalo de posposición</Label>
          <Segmented fill value={String(snoozeInterval)} onChange={(v) => { const m = SNOOZE_MINUTES.find((x) => String(x) === v); if (m) setSnoozeInterval(m); }} options={SNOOZE_MINUTES.map((m) => ({ label: `${m} min`, value: String(m) }))} />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-5 border-t border-[var(--color-divider)]">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">{editId ? "Guardar alarma" : "Crear alarma"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
