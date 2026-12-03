"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/lib/providers";
import { isPastDue, todayStr } from "@/lib/date-utils";
import { ICONS, PageHeader, ProgressRing, StatStrip, categoryTone } from "@/components/ui";

export default function StatsPage() {
  const { db, user } = useApp();
  const tasks = db.tasks.filter((t) => t.userId === user.id);
  const [today, setToday] = useState("");

  // Load date-derived values after hydration to avoid server/client date mismatches.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { setToday(todayStr()); }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const completed = tasks.filter((t) => t.completed);
  const pending = tasks.filter((t) => !t.completed);
  const overdue = pending.filter((t) => isPastDue(t.dueDate, t.dueTime, today));
  const total = tasks.length;
  const productivity = total ? Math.round((completed.length / total) * 100) : 0;

  const catCounts: Record<string, number> = {};
  tasks.forEach((t) => { const key = t.categoryId || "sin"; catCounts[key] = (catCounts[key] || 0) + 1; });
  const categories = db.categories.filter((c) => c.userId === user.id);
  const catActivity = categories.map((c) => ({ name: c.name, color: c.color, count: catCounts[c.id] || 0 })).filter((c) => c.count > 0).sort((a, b) => b.count - a.count).slice(0, 5);

  const [last7, setLast7] = useState<string[]>([]);
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const arr: string[] = [];
    const pad = (n: number) => String(n).padStart(2, "0");
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      arr.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    }
    setLast7(arr);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const streakDays = last7.filter((ds) =>
    completed.some((t) => t.completedAt && t.completedAt.slice(0, 10) === ds)
  ).length;

  const maxBar = Math.max(...catActivity.map((c) => c.count), 1);

  const weekdayShort = (ds: string) => {
    const [y, mo, d] = ds.split("-").map(Number);
    return new Date(y, mo - 1, d).toLocaleDateString("es", { weekday: "narrow" });
  };
  const completedOn = (ds: string) => completed.filter((t) => t.completedAt && t.completedAt.slice(0, 10) === ds).length;
  const maxDay = Math.max(1, ...last7.map(completedOn));

  return (
    <div className="page-wrap max-w-[960px] fade-in">
      <PageHeader eyebrow="Análisis" title="Estadísticas" subtitle="Tu productividad a simple vista." />

      <StatStrip
        className="mb-6"
        items={[
          { label: "Completadas", value: completed.length, icon: ICONS.check, color: "success" },
          { label: "Pendientes", value: pending.length, icon: ICONS.tasks, color: "accent" },
          { label: "Porcentaje", value: productivity + "%", icon: ICONS.stats, color: "clay" },
          { label: "Atrasadas", value: overdue.length, icon: ICONS.alert, color: "alert" },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 sm:gap-6">
        <section className="card lg:col-span-3 p-6 sm:p-7">
          <p className="kicker mb-5">Rendimiento general</p>
          <div className="flex items-center gap-7">
            <ProgressRing value={productivity} size={136} stroke={8}>
              <span className="text-center">
                <span className="stat-value text-[40px] block">{productivity}<span className="text-[18px] text-[var(--color-text-muted)]">%</span></span>
              </span>
            </ProgressRing>
            <div className="min-w-0">
              <p className="font-display text-[22px] font-[420] leading-snug tracking-[-0.015em]">de tus tareas están completadas</p>
              <p className="text-[13px] text-[var(--color-text-secondary)] mt-2">{completed.length} de {total} tareas</p>
              <div className="flex gap-4 mt-4 text-[12px] text-[var(--color-text-muted)]">
                <span className="inline-flex items-center gap-1.5"><span className="dot" style={{ background: "var(--color-success)" }} />Completadas</span>
                <span className="inline-flex items-center gap-1.5"><span className="dot" style={{ background: "var(--color-divider)" }} />Restantes</span>
              </div>
            </div>
          </div>
        </section>

        <section className="card-muted lg:col-span-2 p-6 sm:p-7 flex flex-col">
          <p className="kicker">Racha actual</p>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="stat-value text-[52px]">{streakDays}</span>
            <span className="text-[13px] text-[var(--color-text-secondary)]">días</span>
          </div>
          <div className="flex items-end gap-2 h-[72px] mt-auto pt-6">
            {last7.map((ds) => {
              const n = completedOn(ds);
              const done = n > 0;
              return (
                <div key={ds} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <div className="w-full rounded-[5px] transition-all duration-700" style={{ height: done ? `${30 + (n / maxDay) * 70}%` : "12%", backgroundColor: done ? "var(--color-clay)" : "var(--color-border)" }} />
                  <span className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{weekdayShort(ds)}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[12px] text-[var(--color-text-muted)] mt-3">Últimos 7 días</p>
        </section>
      </div>

      <section className="card mt-5 sm:mt-6 p-6 sm:p-7">
        <p className="kicker mb-5">Actividad por categoría</p>
        <div className="space-y-4">
          {catActivity.length === 0 ? (<p className="text-[13px] text-[var(--color-text-muted)]">Sin actividad registrada.</p>) : (
            catActivity.map((c) => {
              const barWidth = ((c.count / maxBar) * 100) + '%';
              return (
                <div key={c.name} className="grid grid-cols-[120px_minmax(0,1fr)_32px] sm:grid-cols-[160px_minmax(0,1fr)_40px] items-center gap-4">
                  <span className="inline-flex items-center gap-2 text-[13.5px] text-[var(--color-text)] truncate"><span className="dot" style={{ backgroundColor: categoryTone(c.color) }} />{c.name}</span>
                  <div className="progress-track">
                    <div className="progress-bar" style={{ width: barWidth, backgroundColor: categoryTone(c.color) }}></div>
                  </div>
                  <span className="text-right text-[13px] font-medium tabular text-[var(--color-text-secondary)]">{c.count}</span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
