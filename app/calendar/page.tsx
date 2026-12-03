"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useApp } from "@/lib/providers";
import { generateId } from "@/lib/storage";
import { nowIso, todayStr, getMonthDates, getWeekDates, formatDate, datePart, formatTaskTime } from "@/lib/date-utils";
import { Button, Input, Badge, Label, Select, Icon, IconButton, Notice, PageHeader, PriorityBadge, Segmented } from "@/components/ui";
import { Dialog } from "@/components/ui";
import EmptyState from "@/components/EmptyState";
import FAB from "@/components/FAB";
import type { Task, Reminder, Alarm, Priority } from "@/lib/types";

const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const WEEKDAYS_MON = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const WEEKDAYS_SUN = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function localDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isPriority(value: string): value is Priority {
  return value === "baja" || value === "media" || value === "alta" || value === "urgente";
}

export default function CalendarPage() {
  const { db, user, saveDb, preferences } = useApp();
  const [open, setOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState<Date | null>(null);
  const [todayIso, setTodayIso] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [view, setView] = useState<"mes" | "semana" | "dia">("mes");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Initialize the date-dependent calendar only after hydration.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { const d = new Date(); setCalendarDate(d); setTodayIso(todayStr()); setSelectedDate(todayStr()); }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const tasks = db.tasks.filter((t) => t.userId === user.id);
  const reminders = db.reminders.filter((r) => r.userId === user.id);
  const alarms = db.alarms.filter((a) => a.userId === user.id);

  const year = calendarDate ? calendarDate.getFullYear() : 0;
  const month = calendarDate ? calendarDate.getMonth() : 0;

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ message: msg, type }); setTimeout(() => setToast(null), 4000);
  }, []);

  const weekdays = preferences.firstDayOfWeek === 1 ? WEEKDAYS_MON : WEEKDAYS_SUN;
  const monthDays = useMemo(() => calendarDate ? getMonthDates(year, month, preferences.firstDayOfWeek) : [], [calendarDate, year, month, preferences.firstDayOfWeek]);
  const weekDays = useMemo(() => calendarDate ? getWeekDates(calendarDate, preferences.firstDayOfWeek) : [], [calendarDate, preferences.firstDayOfWeek]);

  const activitiesFor = useCallback((d: Date) => {
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const t = tasks.filter((x) => datePart(x.dueDate) === ds);
    const r = reminders.filter((x) => datePart(x.datetime) === ds);
    const a = alarms.filter((x) => x.days.includes(d.getDay()));
    return { tasks: t, reminders: r, alarms: a };
  }, [tasks, reminders, alarms]);

  const prevMonth = () => { if (!calendarDate) return; setCalendarDate(new Date(year, month - 1, 1)); };
  const nextMonth = () => { if (!calendarDate) return; setCalendarDate(new Date(year, month + 1, 1)); };
  const shiftDays = (n: number) => { if (!calendarDate) return; const d = new Date(calendarDate); d.setDate(d.getDate() + n); setCalendarDate(d); setSelectedDate(localDay(d)); };

  const handleSaveActivity = useCallback((data: { title: string; description: string; date: string; time: string; type: "task" | "reminder"; priority: Priority; }) => {
    if (data.type === "task") {
      const task: Task = { id: generateId("task"), userId: user.id, categoryId: null, title: data.title, description: data.description, dueDate: data.date, dueTime: data.time || null, priority: data.priority, completed: false, completedAt: null, favorite: false, tags: [], notes: "", subtasks: [], repeat: "none", repeatConfig: null, createdAt: nowIso(), updatedAt: nowIso() };
      saveDb((d) => ({ ...d, tasks: [task, ...d.tasks] }));
      showToast("Tarea creada desde el calendario", "success");
    } else {
      const rem: Reminder = { id: generateId("rem"), userId: user.id, taskId: null, title: data.title, description: data.description, datetime: `${data.date}T${data.time || "09:00"}:00`, anticipation: 10, repeat: "none", attended: false, attendedAt: null, createdAt: nowIso() };
      saveDb((d) => ({ ...d, reminders: [rem, ...d.reminders] }));
      showToast("Recordatorio creado desde el calendario", "success");
    }
    setOpen(false);
  }, [user.id, saveDb, showToast]);

  if (!calendarDate) {
    return (<div className="page-wrap max-w-[1120px]"><div className="flex items-center justify-center py-20 text-[var(--color-text-muted)]">Cargando…</div></div>);
  }

  const goToday = () => { const d = new Date(); setCalendarDate(d); setSelectedDate(todayStr()); };

  const navBar = (title: React.ReactNode, onPrev: () => void, onNext: () => void, prevLabel: string, nextLabel: string) => (
    <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-5 pb-4">
      <h2 className="font-display text-[22px] sm:text-[24px] font-[420] tracking-[-0.02em] first-letter:uppercase truncate">{title}</h2>
      <div className="flex items-center gap-1 shrink-0">
        <IconButton icon="chevronLeft" label={prevLabel} variant="outline" size="sm" onClick={onPrev} />
        <Button variant="ghost" size="sm" onClick={goToday}>Hoy</Button>
        <IconButton icon="chevronRight" label={nextLabel} variant="outline" size="sm" onClick={onNext} />
      </div>
    </div>
  );

  const legend = (
    <div className="flex items-center gap-4 px-4 sm:px-6 py-3.5 border-t border-[var(--color-divider)] text-[11.5px] text-[var(--color-text-muted)]">
      <span className="inline-flex items-center gap-1.5"><span className="dot" style={{ background: "var(--color-slate)", width: 6, height: 6 }} />Tareas</span>
      <span className="inline-flex items-center gap-1.5"><span className="dot" style={{ background: "var(--color-clay)", width: 6, height: 6 }} />Recordatorios</span>
      <span className="inline-flex items-center gap-1.5"><span className="dot" style={{ background: "var(--color-success)", width: 6, height: 6 }} />Alarmas</span>
    </div>
  );

  return (
    <div className="page-wrap max-w-[1120px] fade-in">
      <PageHeader
        eyebrow="Agenda"
        title="Calendario"
        subtitle="Tus tareas, recordatorios y alarmas por día."
        actions={<>
          <Segmented value={view} onChange={setView} options={[{ label: "Mes", value: "mes" }, { label: "Semana", value: "semana" }, { label: "Día", value: "dia" }]} />
          <Button onClick={() => setOpen(true)} className="hidden sm:inline-flex"><Icon name="plus" size={16} strokeWidth={2} />Nueva actividad</Button>
        </>}
      />

      {toast && (<Notice tone={toast.type} className="mb-5">{toast.message}</Notice>)}

      {view === "mes" ? (<div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 sm:gap-6 items-start">
        <div className="card overflow-hidden">
          {navBar(<>{MONTHS[month]} <span className="text-[var(--color-text-muted)] font-[350]">{year}</span></>, prevMonth, nextMonth, "Mes anterior", "Mes siguiente")}
          <div className="grid grid-cols-7 px-2 sm:px-4 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-muted)]">{weekdays.map((d) => (<div key={d} className="text-center py-1">{d}</div>))}</div>
          <div className="grid grid-cols-7 gap-px px-2 sm:px-4 pb-4">
            {monthDays.map((d) => {
              const isCurrentMonth = d.getMonth() === month;
              const ds = localDay(d);
              const isToday = ds === todayIso;
              const isSelected = ds === selectedDate;
              const { tasks: t, reminders: r, alarms: a } = activitiesFor(d);
              const count = t.length + r.length + a.length;
              const dots = [...t.slice(0, 2).map(() => "var(--color-slate)"), ...r.slice(0, 2).map(() => "var(--color-clay)")].slice(0, 3);
              return (<div key={ds} className={[
                "aspect-square sm:aspect-[1/0.86] flex flex-col items-center justify-center gap-1.5 rounded-[10px] border transition-colors cursor-pointer select-none",
                isSelected ? "border-[var(--color-accent)] bg-[var(--color-surface-hover)]" : "border-transparent hover:bg-[var(--color-surface-hover)]",
              ].filter(Boolean).join(" ")} onClick={() => setSelectedDate(ds)} role="button" aria-pressed={isSelected} aria-label={formatDate(ds + "T12:00:00", { weekday: "long", day: "numeric", month: "long" })}>
                <span className={[
                  "w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[13px] tabular",
                  isToday ? "bg-[var(--color-accent)] text-[var(--color-on-accent)] font-semibold" : !isCurrentMonth ? "text-[var(--color-text-muted)] opacity-60" : "text-[var(--color-text)] font-medium",
                ].filter(Boolean).join(" ")}>{d.getDate()}</span>
                <span className="h-1.5 flex items-center gap-[3px]">
                  {count > 0 && dots.map((c, i) => (<span key={i} className="w-[5px] h-[5px] rounded-full" style={{ backgroundColor: c }} />))}
                  {count > 0 && dots.length === 0 && <span className="w-[5px] h-[5px] rounded-full" style={{ backgroundColor: "var(--color-success)" }} />}
                  {count > 3 && (<span className="text-[9px] leading-none text-[var(--color-text-muted)] tabular">+{count - 3}</span>)}
                </span>
              </div>);
            })}
          </div>
          {legend}
        </div>
        <DayPanel selectedDate={selectedDate} tasks={tasks} reminders={reminders} alarms={alarms} onNew={() => setOpen(true)} />
      </div>) : view === "semana" ? (<div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 sm:gap-6 items-start">
        <div className="card overflow-hidden">
          {navBar(<>Semana del {weekDays[0] ? formatDate(weekDays[0].toISOString(), { day: "numeric", month: "short" }) : ""}</>, () => shiftDays(-7), () => shiftDays(7), "Semana anterior", "Semana siguiente")}
          <div className="overflow-x-auto scrollbar-hide px-2 sm:px-4 pb-4">
            <div className="grid grid-cols-7 gap-1.5 min-w-[640px]">
              {weekDays.map((d, i) => {
                const ds = localDay(d);
                const { tasks: t, reminders: r, alarms: a } = activitiesFor(d);
                const isToday = ds === todayIso;
                const isSelected = ds === selectedDate;
                return (
                  <button key={ds} onClick={() => setSelectedDate(ds)} className={[
                    "min-h-[190px] rounded-[12px] border p-2.5 text-left transition-colors flex flex-col gap-2",
                    isSelected ? "border-[var(--color-accent)] bg-[var(--color-surface-hover)]" : "border-[var(--color-divider)] hover:bg-[var(--color-surface-hover)]",
                  ].filter(Boolean).join(" ")} aria-pressed={isSelected}>
                    <span className="flex items-baseline justify-between">
                      <span className={["text-[10.5px] font-semibold uppercase tracking-[0.1em]", isToday ? "text-[var(--color-clay-ink)]" : "text-[var(--color-text-muted)]"].filter(Boolean).join(" ")}>{weekdays[i]}</span>
                      <span className={["font-display text-[22px] leading-none tabular", isToday ? "text-[var(--color-clay-ink)]" : "text-[var(--color-text)]"].filter(Boolean).join(" ")}>{d.getDate()}</span>
                    </span>
                    <span className="space-y-1">
                      {[...t.map((x) => ({ label: x.title, time: x.dueTime, kind: "t" })), ...r.map((x) => ({ label: x.title, time: x.datetime.slice(11, 16), kind: "r" }))].slice(0, 3).map((x, j) => (
                        <span key={j} className={["block text-[10.5px] leading-tight truncate rounded-[6px] px-1.5 py-1 border-l-2", x.kind === "t" ? "bg-[var(--color-slate-light)] border-[var(--color-slate)] text-[var(--color-text)]" : "bg-[var(--color-clay-light)] border-[var(--color-clay)] text-[var(--color-text)]"].join(" ")}>{x.time ? <span className="tabular text-[var(--color-text-muted)]">{x.time} </span> : ""}{x.label}</span>
                      ))}
                      {a.slice(0, 1).map((x) => (<span key={x.id} className="flex items-center gap-1 text-[10.5px] leading-tight truncate rounded-[6px] px-1.5 py-1 bg-[var(--color-success-light)] text-[var(--color-success-ink)]"><Icon name="alarm" size={11} />{x.time} {x.name}</span>))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {legend}
        </div>
        <DayPanel selectedDate={selectedDate} tasks={tasks} reminders={reminders} alarms={alarms} onNew={() => setOpen(true)} />
      </div>) : (<div className="max-w-[760px]">
        <div className="card overflow-hidden mb-5">
          {navBar(formatDate(selectedDate + "T12:00:00", { weekday: "long", day: "numeric", month: "long" }), () => shiftDays(-1), () => shiftDays(1), "Día anterior", "Día siguiente")}
        </div>
        <DayPanel selectedDate={selectedDate} tasks={tasks} reminders={reminders} alarms={alarms} onNew={() => setOpen(true)} wide />
      </div>)}

      <ActivityFormModal open={open} onClose={() => setOpen(false)} onSave={handleSaveActivity} initialDate={selectedDate} />
      <FAB onClick={() => setOpen(true)} />
    </div>
  );
}

function DayPanel({ selectedDate, tasks, reminders, alarms, onNew, wide = false }: { selectedDate: string; tasks: Task[]; reminders: Reminder[]; alarms: Alarm[]; onNew: () => void; wide?: boolean }) {
  const [y, m, d] = selectedDate.split("-").map(Number);
  const dateObj = new Date(y, (m || 1) - 1, d || 1);
  const dayTasks = tasks.filter((t) => datePart(t.dueDate) === selectedDate).sort((a, b) => (a.dueTime || "23:59").localeCompare(b.dueTime || "23:59"));
  const dayReminders = reminders.filter((r) => datePart(r.datetime) === selectedDate).sort((a, b) => a.datetime.localeCompare(b.datetime));
  const dayAlarms = alarms.filter((a) => a.days.includes(dateObj.getDay()));
  const total = dayTasks.length + dayReminders.length + dayAlarms.length;

  const rowCls = "flex items-center gap-3 px-5 sm:px-6 py-3";
  return (
    <div className="w-full">
      <div className={["card overflow-hidden", wide ? "" : "lg:sticky lg:top-6"].filter(Boolean).join(" ")}>
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-[var(--color-divider)]">
          <div className="min-w-0">
            <p className="kicker">Actividades · {total}</p>
            <p className="font-display text-[20px] font-[420] tracking-[-0.015em] mt-1.5 first-letter:uppercase">{formatDate(selectedDate + "T12:00:00", { weekday: "long", day: "numeric", month: "long" })}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onNew}><Icon name="plus" size={14} strokeWidth={2} />Nueva</Button>
        </div>
        {total === 0 ? (
          <EmptyState title="Sin actividades este día" subtitle="No hay tareas, recordatorios ni alarmas para esta fecha." icon="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2" action={onNew} actionLabel="Crear actividad" />
        ) : (
          <div className="pb-2">
            {dayTasks.length > 0 && (
              <div>
                <p className="kicker px-5 sm:px-6 pt-4 pb-1">Tareas ({dayTasks.length})</p>
                <ul className="list-rows">
                  {dayTasks.map((t) => (
                    <li key={t.id} className={rowCls}>
                      <span className={["w-[18px] h-[18px] rounded-full border-[1.5px] shrink-0 flex items-center justify-center", t.completed ? "bg-[var(--color-success)] border-[var(--color-success)] text-[var(--color-surface)]" : "border-[var(--color-border-strong)]"].join(" ")}>{t.completed && <Icon name="check" size={11} strokeWidth={2.8} />}</span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-[13.5px] font-medium truncate ${t.completed ? "line-through text-[var(--color-text-muted)]" : ""}`}>{t.title}</span>
                        {t.dueTime && <span className="block text-[11.5px] tabular text-[var(--color-text-muted)]">{formatTaskTime(t.dueDate, t.dueTime, 24)}</span>}
                      </span>
                      <PriorityBadge priority={t.priority} className="shrink-0" />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {dayReminders.length > 0 && (
              <div>
                <p className="kicker px-5 sm:px-6 pt-4 pb-1">Recordatorios ({dayReminders.length})</p>
                <ul className="list-rows">
                  {dayReminders.map((r) => (
                    <li key={r.id} className={rowCls}>
                      <span className="w-7 h-7 rounded-[8px] bg-[var(--color-clay-light)] text-[var(--color-clay-ink)] flex items-center justify-center shrink-0"><Icon name="bell" size={14} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-medium truncate">{r.title}</span>
                        <span className="block text-[11.5px] tabular text-[var(--color-text-muted)]">{r.datetime.slice(11, 16)}</span>
                      </span>
                      {r.attended && <Badge variant="success" className="shrink-0">Atendido</Badge>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {dayAlarms.length > 0 && (
              <div>
                <p className="kicker px-5 sm:px-6 pt-4 pb-1">Alarmas ({dayAlarms.length})</p>
                <ul className="list-rows">
                  {dayAlarms.map((a) => (
                    <li key={a.id} className={rowCls}>
                      <span className="w-7 h-7 rounded-[8px] bg-[var(--color-success-light)] text-[var(--color-success-ink)] flex items-center justify-center shrink-0"><Icon name="alarm" size={14} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-medium truncate">{a.name}</span>
                        <span className="block text-[11.5px] tabular text-[var(--color-text-muted)]">{a.time}</span>
                      </span>
                      <Badge variant={a.active ? "success" : "neutral"} className="shrink-0">{a.active ? "Activa" : "Inactiva"}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ActivityFormModal({ open, onClose, onSave, initialDate }: { open: boolean; onClose: () => void; onSave: (data: { title: string; description: string; date: string; time: string; type: "task" | "reminder"; priority: Priority; }) => void; initialDate: string }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [type, setType] = useState<"task" | "reminder">("task");
  const [priority, setPriority] = useState<Priority>("media");

  // Reset the form each time the create dialog is opened.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open) {
      setTitle(""); setDescription(""); setDate(initialDate || todayStr()); setTime("09:00"); setType("task"); setPriority("media");
    }
  }, [open, initialDate]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (!title) return; onSave({ title, description, date, time, type, priority }); };

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} className="sm:max-w-md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="pr-10">
          <p className="eyebrow mb-2.5">Calendario</p>
          <h2 className="font-display text-[26px] font-[420] tracking-[-0.02em] leading-tight text-[var(--color-text)]">Nueva actividad</h2>
        </div>
        <div><Label>Tipo</Label><Segmented fill value={type} onChange={setType} options={[{ label: <span className="inline-flex items-center gap-1.5"><Icon name="tasks" size={14} />Tarea</span>, value: "task" }, { label: <span className="inline-flex items-center gap-1.5"><Icon name="bell" size={14} />Recordatorio</span>, value: "reminder" }]} /></div>
        <div><Label>Título</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus /></div>
        <div><Label>Descripción</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Opcional" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Fecha</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
          <div><Label>Hora</Label><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} required /></div>
        </div>
        {type === "task" && (<div><Label>Prioridad</Label><Select value={priority} onChange={(value) => {
          if (isPriority(value)) setPriority(value);
        }} options={[{ label: "Baja", value: "baja" }, { label: "Media", value: "media" }, { label: "Alta", value: "alta" }, { label: "Urgente", value: "urgente" }]} /></div>)}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-5 border-t border-[var(--color-divider)]">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">Crear {type === "task" ? "tarea" : "recordatorio"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
