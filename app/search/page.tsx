"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/providers";
import { Icon, Input, PageHeader, type IconName } from "@/components/ui";
import EmptyState from "@/components/EmptyState";

export default function SearchPage() {
  const { db, user } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const tasks = db.tasks.filter((t) => t.userId === user.id);
  const reminders = db.reminders.filter((r) => r.userId === user.id);
  const alarms = db.alarms.filter((a) => a.userId === user.id);
  const categories = db.categories.filter((c) => c.userId === user.id);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const r: Array<{ type: string; title: string; subtitle: string; id: string; onClick: () => void }> = [];
    tasks.forEach((t) => {
      if ((t.title || "").toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q) || (Array.isArray(t.tags) ? t.tags : []).some((tag) => (tag || "").toLowerCase().includes(q))) {
        r.push({ type: "tarea", title: t.title, subtitle: t.description || "Sin descripción", id: t.id, onClick: () => router.push(`/tasks/editar?id=${encodeURIComponent(t.id)}`) });
      }
    });
    reminders.forEach((r_) => {
      if ((r_.title || "").toLowerCase().includes(q) || (r_.description || "").toLowerCase().includes(q)) {
        r.push({ type: "recordatorio", title: r_.title, subtitle: r_.description || "Sin descripción", id: r_.id, onClick: () => router.push("/reminders") });
      }
    });
    alarms.forEach((a) => {
      if ((a.name || "").toLowerCase().includes(q)) {
        r.push({ type: "alarma", title: a.name, subtitle: a.time, id: a.id, onClick: () => router.push("/alarms") });
      }
    });
    categories.forEach((c) => {
      if ((c.name || "").toLowerCase().includes(q)) {
        r.push({ type: "categoría", title: c.name, subtitle: c.icon, id: c.id, onClick: () => router.push("/tasks") });
      }
    });
    return r;
  }, [query, tasks, reminders, alarms, categories, router]);

  const TYPE_META: Record<string, { icon: IconName; tone: string }> = {
    tarea: { icon: "tasks", tone: "bg-[var(--color-slate-light)] text-[var(--color-slate)]" },
    recordatorio: { icon: "bell", tone: "bg-[var(--color-clay-light)] text-[var(--color-clay-ink)]" },
    alarma: { icon: "alarm", tone: "bg-[var(--color-success-light)] text-[var(--color-success-ink)]" },
    "categoría": { icon: "flag", tone: "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]" },
  };

  return (
    <div className="page-wrap max-w-[800px] fade-in">
      <PageHeader eyebrow="Explorar" title="Buscar" subtitle="Encuentra tareas, recordatorios, alarmas y categorías." />

      <div className="input-icon mb-8">
        <Icon name="search" size={20} className="!left-4" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar en Planix..."
          autoFocus
          className="!pl-12 min-h-[56px] text-[17px] rounded-[14px] shadow-[var(--color-shadow)]"
        />
      </div>

      {!query.trim() ? (
        <EmptyState
          title="Busca algo"
          subtitle="Escribe una palabra clave para encontrar tareas, recordatorios, alarmas o categorías."
          icon="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      ) : (
        <div>
          <p className="kicker mb-3 px-1">
            {results.length} resultado{results.length !== 1 ? "s" : ""}
          </p>
          {results.length === 0 ? (
            <div className="card">
              <EmptyState
                title="Sin resultados"
                subtitle="No se encontró nada que coincida con tu búsqueda."
                icon="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </div>
          ) : (
            <ul className="card list-rows overflow-hidden">
              {results.map((item) => {
                const meta = TYPE_META[item.type] ?? TYPE_META["categoría"];
                return (
                  <li key={item.id}>
                    <button type="button" className="group row-item w-full flex items-center gap-4 px-4 sm:px-5 py-4 text-left" onClick={item.onClick}>
                      <span className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${meta.tone}`}><Icon name={meta.icon} size={16} /></span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-muted)]">{item.type}</span>
                        <span className="block text-[14.5px] font-medium text-[var(--color-text)] truncate mt-0.5">{item.title}</span>
                        <span className="block text-[12.5px] text-[var(--color-text-secondary)] truncate">{item.subtitle}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-text-muted)] group-hover:text-[var(--color-text)] transition-colors">Abrir<Icon name="arrowRight" size={14} /></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
