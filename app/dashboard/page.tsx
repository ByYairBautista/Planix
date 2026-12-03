"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/providers";
import { toggleTaskCompletion } from "@/lib/storage";
import { isPastDue, formatRelative, formatTaskTime, datePart, todayStr, LOCALE } from "@/lib/date-utils";
import { Button, Badge, Icon, ICONS, IconButton, Notice, PRIORITY_META, PriorityBadge, CategoryTag, ProgressRing, SectionHeader, StatStrip, TaskCheck } from "@/components/ui";
import FAB from "@/components/FAB";
import EmptyState from "@/components/EmptyState";

function capitalize(s: string) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export default function Dashboard() {
  const { db, user, preferences, theme, setTheme, saveDb } = useApp();
  const router = useRouter();
  const [dateStr, setDateStr] = useState("");
  const [timeStr, setTimeStr] = useState("");
  const [today, setToday] = useState("");
  const [greetingText, setGreetingText] = useState("");
  const [toast, setToast] = useState<{ message: string } | null>(null);

  useEffect(() => {
    const update = () => {
      const d = new Date();
      const h = d.getHours();
      setGreetingText(h < 6 ? "Buenas noches" : h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches");
      setDateStr(capitalize(d.toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long" })));
      setTimeStr(d.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", hour12: preferences.timeFormat === 12 }));
      setToday(todayStr());
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [preferences.timeFormat]);

  const tasks = useMemo(() => db.tasks.filter((t) => t.userId === user.id), [db, user.id]);
  const reminders = useMemo(() => db.reminders.filter((r) => r.userId === user.id), [db, user.id]);
  const alarms = useMemo(() => db.alarms.filter((a) => a.userId === user.id), [db, user.id]);

  const pending = tasks.filter((t) => !t.completed && !isPastDue(t.dueDate, t.dueTime, today));
  const overdue = tasks.filter((t) => !t.completed && isPastDue(t.dueDate, t.dueTime, today));
  const completed = tasks.filter((t) => t.completed);

  const sortedToday = useMemo(() => {
    return tasks
      .filter((t) => datePart(t.dueDate) === today)
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const ta = a.dueTime || "23:59";
        const tb = b.dueTime || "23:59";
        return ta.localeCompare(tb);
      });
  }, [tasks, today]);

  const totalToday = sortedToday.length;
  const doneToday = sortedToday.filter((t) => t.completed).length;
  const progress = totalToday ? Math.round((doneToday / totalToday) * 100) : 0;

  const upcomingReminders = reminders.filter((r) => !r.attended).sort((a, b) => a.datetime.localeCompare(b.datetime)).slice(0, 4);
  const upcomingAlarms = alarms.filter((a) => a.active).slice(0, 4);

  const showToast = useCallback((msg: string) => {
    setToast({ message: msg });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const toggleTask = useCallback((id: string) => {
    const t = db.tasks.find((x) => x.id === id);
    const next = !t?.completed;
    saveDb((d) => toggleTaskCompletion(d, id));
    showToast(next ? "Tarea completada ✓" : "Tarea reabierta");
  }, [db, saveDb, showToast]);

  const deleteTask = useCallback((id: string) => {
    if (!window.confirm("¿Eliminar esta tarea? Esta acción no se puede deshacer.")) return;
    saveDb((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== id) }));
    showToast("Tarea eliminada");
  }, [saveDb, showToast]);

  const handleNewTask = () => router.push("/tasks/nueva");
  const handleEditTask = (id: string) =>
    router.push(`/tasks/editar?id=${encodeURIComponent(id)}`);

  const firstName = user.name.split(" ")[0];
  const statusLine = `Tienes ${pending.length} pendiente${pending.length === 1 ? "" : "s"} y ${overdue.length} atrasada${overdue.length === 1 ? "" : "s"}`;

  return (
    <div className="page-wrap max-w-[1120px] fade-in">
      {/* ——— Encabezado editorial ——— */}
      <section className="card-hero px-6 py-7 sm:px-9 sm:py-9 lg:px-11 lg:py-10 mb-5 sm:mb-6">
        <svg className="absolute -right-24 -top-24 w-[380px] h-[380px] pointer-events-none opacity-[0.18]" viewBox="0 0 200 200" fill="none" aria-hidden="true">
          <circle cx="100" cy="100" r="60" stroke="#D6A078" strokeWidth="0.6" />
          <circle cx="100" cy="100" r="78" stroke="#F0E9DE" strokeWidth="0.4" />
          <circle cx="100" cy="100" r="96" stroke="#F0E9DE" strokeWidth="0.3" />
        </svg>

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[rgba(240,233,222,0.62)]">
              <span className="inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D6A078]" />
                {greetingText}
              </span>
              <span className="hidden sm:inline text-[rgba(240,233,222,0.3)]">/</span>
              <span className="hidden sm:inline normal-case tracking-[0.02em] text-[12.5px] font-medium">{dateStr}</span>
            </div>
            <h1 className="font-display text-[38px] sm:text-[50px] lg:text-[56px] font-[380] leading-[1.02] tracking-[-0.03em] mt-4">
              {greetingText === "Buenas noches" ? "Que descanses" : "Hola"},{" "}
              <em className="italic font-[350] text-[#D6A078]">{firstName}</em>
            </h1>
            <p className="text-[14px] sm:text-[15px] text-[rgba(240,233,222,0.72)] mt-3">
              <span className="sm:hidden">{dateStr} · </span>{statusLine}
            </p>
            <div className="flex flex-wrap gap-2.5 mt-7">
              <button onClick={handleNewTask} className="btn btn-md btn-clay">
                <Icon name="plus" size={16} strokeWidth={2} /> Nueva tarea
              </button>
              <button onClick={() => router.push("/calendar")} className="btn btn-md border border-[rgba(240,233,222,0.2)] text-[#F0E9DE] hover:bg-[rgba(240,233,222,0.07)]">
                <Icon name="calendar" size={16} /> Ver calendario
              </button>
            </div>
          </div>

          <div className="flex items-end justify-between lg:flex-col lg:items-end gap-4 shrink-0 lg:pl-10 lg:border-l border-[rgba(240,233,222,0.12)]">
            <div className="lg:text-right">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[rgba(240,233,222,0.5)]">{preferences.timeFormat === 24 ? "Hora local · 24 h" : "Hora local · 12 h"}</p>
              <p className="font-display tabular text-[48px] sm:text-[60px] leading-none font-[320] tracking-[-0.035em] mt-2">{timeStr}</p>
            </div>
            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="icon-btn border border-[rgba(240,233,222,0.16)] text-[rgba(240,233,222,0.8)] hover:bg-[rgba(240,233,222,0.08)] hover:text-[#F0E9DE]"
              aria-label="Cambiar tema"
            >
              <Icon name={theme === "light" ? "moon" : "sun"} size={17} />
            </button>
          </div>
        </div>
      </section>

      {toast && <Notice tone="success" className="mb-5">{toast.message}</Notice>}

      {/* ——— Indicadores ——— */}
      <StatStrip
        className="mb-5 sm:mb-6"
        items={[
          { label: "Pendientes", value: pending.length, icon: ICONS.tasks, color: "accent" },
          { label: "Completadas", value: completed.length, icon: ICONS.check, color: "success" },
          { label: "Atrasadas", value: overdue.length, icon: ICONS.alert, color: "alert" },
          { label: "Para hoy", value: totalToday, icon: ICONS.calendar, color: "clay" },
        ]}
      />

      {/* ——— Mi día + lateral ——— */}
      <div className="grid lg:grid-cols-3 gap-5 sm:gap-6 items-start">
        <section className="lg:col-span-2 card overflow-hidden">
          <div className="px-5 sm:px-7 pt-6 pb-4">
            <SectionHeader
              title="Mi día"
              subtitle="Tus actividades de hoy, en orden"
              action={<Button variant="ghost" size="sm" onClick={handleNewTask}><Icon name="plus" size={14} strokeWidth={2} />Agregar</Button>}
            />
          </div>

          {sortedToday.length === 0 ? (
            <EmptyState title="Sin actividades hoy" subtitle="Tu día está libre. Agrega una tarea para empezar con energía." icon="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" action={handleNewTask} actionLabel="Crear primera tarea" />
          ) : (
            <ol className="relative pb-3">
              <span className="absolute left-[90px] sm:left-[110px] top-2 bottom-5 w-px bg-[var(--color-divider)]" aria-hidden />
              {sortedToday.map((t) => {
                const cat = db.categories.find((c) => c.id === t.categoryId);
                const overdueT = !t.completed && isPastDue(t.dueDate, t.dueTime, today);
                const timeLabel = formatTaskTime(t.dueDate, t.dueTime, preferences.timeFormat);
                return (
                  <li key={t.id} className="group row-item relative flex items-start gap-3 sm:gap-4 pl-4 pr-3 sm:pl-6 sm:pr-5 py-3.5">
                    <span className={`w-[58px] sm:w-[66px] shrink-0 text-right pt-[3px] font-mono text-[12px] tabular ${overdueT ? "text-[var(--color-alert-ink)]" : "text-[var(--color-text-muted)]"}`}>
                      {timeLabel || "Todo el día"}
                    </span>
                    <span className="relative z-10 mt-[7px] w-[9px] h-[9px] rounded-full ring-[3px] ring-[var(--color-surface)] shrink-0" style={{ backgroundColor: t.completed ? "var(--color-success)" : PRIORITY_META[t.priority]?.color ?? "var(--color-slate)" }} />
                    <TaskCheck checked={t.completed} onToggle={() => toggleTask(t.id)} className="ml-1" />
                    <button onClick={() => handleEditTask(t.id)} className="flex-1 min-w-0 text-left">
                      <span className={`block text-[14px] font-medium leading-snug ${t.completed ? "line-through text-[var(--color-text-muted)]" : "text-[var(--color-text)]"}`}>{t.title}</span>
                      {t.description && <span className="block text-[12.5px] text-[var(--color-text-secondary)] truncate mt-0.5">{t.description}</span>}
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2">
                        <PriorityBadge priority={t.priority} />
                        {overdueT && <Badge variant="alert">Atrasada</Badge>}
                        {cat && <CategoryTag name={cat.name} color={cat.color} />}
                      </span>
                    </button>
                    <IconButton icon="trash" label="Eliminar" size="sm" variant="danger" onClick={() => deleteTask(t.id)} className="reveal-actions text-[var(--color-text-muted)]" />
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Lateral */}
        <aside className="space-y-5 sm:space-y-6">
          <div className="card-muted p-5 sm:p-6">
            <div className="flex items-center gap-5">
              <ProgressRing value={progress} size={76} stroke={5}>
                <span className="stat-value text-[22px]">{progress}<span className="text-[13px] text-[var(--color-text-muted)]">%</span></span>
              </ProgressRing>
              <div className="min-w-0">
                <p className="kicker">Progreso de hoy</p>
                <p className="font-display text-[22px] font-[420] tracking-[-0.015em] mt-1.5 leading-tight">{doneToday} de {totalToday} tareas</p>
                <p className="text-[12.5px] text-[var(--color-text-secondary)] mt-1">
                  {totalToday === 0 ? "Sin tareas para hoy. ¡Aprovecha el día!" : progress === 100 ? "Todo listo por hoy." : `${totalToday - doneToday} por completar`}
                </p>
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 sm:px-6 pt-5 pb-3 flex items-center justify-between">
              <p className="kicker">Próximos recordatorios</p>
              <button onClick={() => router.push("/reminders")} className="text-[12px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)] inline-flex items-center gap-1">Ver todos<Icon name="chevronRight" size={13} /></button>
            </div>
            {upcomingReminders.length === 0 ? (
              <p className="px-5 sm:px-6 pb-5 text-[13px] text-[var(--color-text-muted)]">Sin recordatorios programados.</p>
            ) : (
              <ul className="list-rows pb-2">
                {upcomingReminders.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-5 sm:px-6 py-3">
                    <span className="w-8 h-8 rounded-[9px] bg-[var(--color-clay-light)] text-[var(--color-clay-ink)] flex items-center justify-center shrink-0">
                      <Icon name="bell" size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium truncate">{r.title}</span>
                      <span className="block text-[11.5px] text-[var(--color-text-muted)]">{formatRelative(r.datetime)}</span>
                    </span>
                    <Badge variant="clay" className="shrink-0">Pronto</Badge>
                  </li>
                ))}
              </ul>
            )}

            <div className="hairline mx-5 sm:mx-6" />

            <div className="px-5 sm:px-6 pt-5 pb-3 flex items-center justify-between">
              <p className="kicker">Próximas alarmas</p>
              <button onClick={() => router.push("/alarms")} className="text-[12px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)] inline-flex items-center gap-1">Ver todas<Icon name="chevronRight" size={13} /></button>
            </div>
            {upcomingAlarms.length === 0 ? (
              <p className="px-5 sm:px-6 pb-5 text-[13px] text-[var(--color-text-muted)]">Sin alarmas activas.</p>
            ) : (
              <ul className="list-rows pb-2">
                {upcomingAlarms.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 px-5 sm:px-6 py-3">
                    <span className="font-display tabular text-[22px] font-[400] tracking-[-0.02em] w-[64px] shrink-0">{a.time}</span>
                    <span className="min-w-0 flex-1 text-[13.5px] font-medium truncate">{a.name}</span>
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--color-success-ink)] shrink-0">
                      <span className="live-dot" />Activa
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <div className="flex items-center gap-2 text-[11.5px] text-[var(--color-text-muted)] mt-8">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-clay)]" />
        Planix — Tus datos se guardan automáticamente en este dispositivo.
      </div>

      <FAB onClick={handleNewTask} />
    </div>
  );
}
