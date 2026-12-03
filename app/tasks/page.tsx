"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useApp } from "@/lib/providers";
import { toggleTaskCompletion } from "@/lib/storage";
import { todayStr, isPastDue, formatTaskTime, datePart } from "@/lib/date-utils";
import { Button, Badge, Label, Select, Icon, IconButton, Notice, PageHeader, PRIORITY_META, PriorityBadge, CategoryTag, SearchInput, Segmented, TaskCheck } from "@/components/ui";
import { TaskFormModal } from "@/components/TaskFormModal";
import EmptyState from "@/components/EmptyState";
import FAB from "@/components/FAB";

type View = "todas" | "hoy" | "proximamente" | "completadas" | "atrasadas" | "favoritas";

const VIEWS: { key: View; label: string }[] = [
  { key: "todas", label: "Todas" },
  { key: "hoy", label: "Hoy" },
  { key: "proximamente", label: "Próximamente" },
  { key: "completadas", label: "Completadas" },
  { key: "atrasadas", label: "Atrasadas" },
  { key: "favoritas", label: "Favoritas" },
];

export default function TasksPage() {
  const { db, user, saveDb } = useApp();
  const [view, setView] = useState<View>("todas");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [today, setToday] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const openEdit = useCallback((id: string) => { setEditId(id); setOpen(true); }, []);
  const closeModal = useCallback(() => { setOpen(false); setEditId(null); }, []);

  // Load the local date after hydration to avoid a server/client date mismatch.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { setToday(todayStr()); }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const tasks = useMemo(() => db.tasks.filter((t) => t.userId === user.id), [db, user.id]);
  const categories = db.categories.filter((c) => c.userId === user.id);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (search && !(t.title || "").toLowerCase().includes(search.toLowerCase()) && !(t.description || "").toLowerCase().includes(search.toLowerCase())) return false;
      if (categoryFilter && t.categoryId !== categoryFilter) return false;
      if (priorityFilter && t.priority !== priorityFilter) return false;
      switch (view) {
        case "hoy": return datePart(t.dueDate) === today && !t.completed;
        case "completadas": return t.completed;
        case "atrasadas": return !t.completed && isPastDue(t.dueDate, t.dueTime, today);
        case "proximamente": return !t.completed && datePart(t.dueDate) && datePart(t.dueDate)! > today;
        case "favoritas": return t.favorite;
        default: return true;
      }
    });
  }, [tasks, search, categoryFilter, priorityFilter, view, today]);

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ message: msg, type }); setTimeout(() => setToast(null), 4000);
  }, []);

  const toggleTask = useCallback((id: string) => {
    const t = db.tasks.find((x) => x.id === id);
    const completed = !t?.completed;
    saveDb((d) => toggleTaskCompletion(d, id));
    showToast(completed ? "Tarea completada" : "Tarea reabierta", "success");
  }, [db, saveDb, showToast]);

  const deleteTask = useCallback((id: string) => {
    if (!window.confirm("¿Eliminar esta tarea? Esta acción no se puede deshacer.")) return;
    saveDb((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== id) }));
    showToast("Tarea eliminada", "success");
  }, [saveDb, showToast]);

  return (
    <div className="page-wrap max-w-[960px] fade-in">
      <PageHeader
        eyebrow="Organización"
        title="Tareas"
        subtitle="Gestiona tus pendientes y organiza tu tiempo."
        actions={<Button onClick={() => setOpen(true)}><Icon name="plus" size={16} strokeWidth={2} />Nueva tarea</Button>}
      />

      {toast && (<Notice tone={toast.type} className="mb-5">{toast.message}</Notice>)}

      {/* Vistas + filtros */}
      <div className="flex flex-col gap-4 mb-6">
        <Segmented value={view} onChange={setView} options={VIEWS.map((v) => ({ label: v.label, value: v.key }))} className="self-start" />
        <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_210px_170px] gap-2.5">
          <div className="col-span-2 sm:col-span-1"><Label className="sr-only">Buscar tareas</Label><SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nombre o descripción" aria-label="Buscar tareas" /></div>
          <div><Label className="sr-only">Categoría</Label><Select value={categoryFilter} onChange={setCategoryFilter} options={[{ label: "Categorías", value: "" }, ...categories.map((c) => ({ label: c.name, value: c.id }))]} /></div>
          <div><Label className="sr-only">Prioridad</Label><Select value={priorityFilter} onChange={setPriorityFilter} options={[{ label: "Prioridades", value: "" }, { label: "Baja", value: "baja" }, { label: "Media", value: "media" }, { label: "Alta", value: "alta" }, { label: "Urgente", value: "urgente" }]} /></div>
        </div>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState title="Sin tareas" subtitle={view === "completadas" ? "Aún no has completado tareas." : "No hay tareas que coincidan con tus filtros."} icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" action={() => setOpen(true)} actionLabel="Crear tarea" />
        </div>
      ) : (
        <>
          <p className="kicker mb-3 px-1">{filtered.length} tarea{filtered.length === 1 ? "" : "s"}</p>
          <ul className="card list-rows overflow-hidden">
            {filtered.map((t) => {
              const cat = db.categories.find((c) => c.id === t.categoryId);
              const overdue = !t.completed && isPastDue(t.dueDate, t.dueTime, today);
              const dueToday = datePart(t.dueDate) === today;
              const doneSubtasks = t.subtasks.filter((s) => s.completed).length;
              return (
                <li key={t.id} className="group row-item cursor-pointer" onClick={() => openEdit(t.id)}>
                  <span className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full" style={{ backgroundColor: t.completed ? "transparent" : PRIORITY_META[t.priority]?.color }} aria-hidden />
                  <div className="flex items-start gap-3.5 px-4 sm:px-5 py-4">
                    <TaskCheck checked={t.completed} onToggle={() => toggleTask(t.id)} className="mt-[1px]" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className={["text-[14.5px] font-medium truncate", t.completed ? "text-[var(--color-text-muted)] line-through" : "text-[var(--color-text)]"].filter(Boolean).join(" ")}>{t.title}</p>
                        {t.favorite && <Icon name="star" size={14} fill="var(--color-clay)" strokeWidth={1.4} className="text-[var(--color-clay)]" aria-label="Favorita" />}
                      </div>
                      {t.description && (<p className={["text-[12.5px] truncate mt-0.5", t.completed ? "text-[var(--color-text-muted)]" : "text-[var(--color-text-secondary)]"].filter(Boolean).join(" ")}>{t.description}</p>)}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2.5">
                        {t.dueDate && (
                          <span className={["inline-flex items-center gap-1.5 text-[12px] font-medium tabular", overdue ? "text-[var(--color-alert-ink)]" : "text-[var(--color-text-secondary)]"].join(" ")}>
                            <Icon name="clock" size={13} />{formatTaskTime(t.dueDate, t.dueTime, 24) || "Sin hora"}
                          </span>
                        )}
                        {overdue && <Badge variant="alert">Atrasada</Badge>}
                        {dueToday && !t.completed && <Badge variant="clay">Hoy</Badge>}
                        <PriorityBadge priority={t.priority} />
                        {cat && <CategoryTag name={cat.name} color={cat.color} />}
                        {t.subtasks.length > 0 && <span className="text-[11.5px] text-[var(--color-text-muted)] tabular">{doneSubtasks}/{t.subtasks.length} subtareas</span>}
                      </div>
                      {t.subtasks.length > 0 && (
                        <div className="mt-3 pl-3 border-l border-[var(--color-divider)] space-y-1.5" onClick={(e) => e.stopPropagation()}>
                          {t.subtasks.map((s) => (
                            <label key={s.id} className="flex items-center gap-2.5 text-[12.5px] cursor-pointer w-fit max-w-full">
                              <input type="checkbox" checked={s.completed} onChange={() => { saveDb((d) => ({ ...d, tasks: d.tasks.map((x) => x.id === t.id ? { ...x, subtasks: x.subtasks.map((u) => u.id === s.id ? { ...u, completed: !u.completed } : u) } : x) })); }} className="w-3.5 h-3.5 rounded accent-[var(--color-success)] cursor-pointer" />
                              <span className={["truncate", s.completed ? "line-through text-[var(--color-text-muted)]" : "text-[var(--color-text-secondary)]"].filter(Boolean).join(" ")}>{s.title}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="reveal-actions flex items-center gap-0.5 -mr-1">
                      <IconButton icon="edit" label="Editar" size="sm" onClick={(e) => { e.stopPropagation(); openEdit(t.id); }} />
                      <IconButton icon="trash" label="Eliminar" size="sm" variant="danger" onClick={(e) => { e.stopPropagation(); deleteTask(t.id); }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <TaskFormModal open={open} onClose={closeModal} mode={editId ? "edit" : "create"} taskId={editId || undefined} onSuccess={() => { const wasEdit = !!editId; closeModal(); showToast(wasEdit ? "Tarea actualizada" : "Tarea creada", "success"); }} />

      <FAB onClick={() => setOpen(true)} />
    </div>
  );
}
