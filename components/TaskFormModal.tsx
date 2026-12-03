"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/lib/providers";
import { generateId } from "@/lib/storage";
import { nowIso } from "@/lib/date-utils";
import { Dialog, Button, Input, Textarea, Label, Checkbox, Select, Icon, IconButton, PriorityDot } from "@/components/ui";
import type { TaskRepeat } from "@/lib/types";

type Mode = "create" | "edit";

interface TaskFormModalProps {
  open: boolean; onClose: () => void; mode: Mode; taskId?: string; onSuccess: () => void;
}

const PRIORITIES = [
  { label: "Baja", value: "baja" as const },
  { label: "Media", value: "media" as const },
  { label: "Alta", value: "alta" as const },
  { label: "Urgente", value: "urgente" as const },
];

const REPEATS = [
  { label: "Ninguna", value: "none" },
  { label: "Diaria", value: "diaria" },
  { label: "Semanal", value: "semanal" },
  { label: "Mensual", value: "mensual" },
];

function isTaskRepeat(value: string): value is TaskRepeat {
  return REPEATS.some((repeat) => repeat.value === value);
}

export function TaskFormModal({ open, onClose, mode, taskId, onSuccess }: TaskFormModalProps) {
  const { db, user, saveDb } = useApp();
  const [subtasks, setSubtasks] = useState<{ id: string; title: string; completed: boolean }[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [priority, setPriority] = useState<"baja" | "media" | "alta" | "urgente">("media");
  const [categoryId, setCategoryId] = useState("");
  const [tags, setTags] = useState("");
  const [notes, setNotes] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [repeat, setRepeat] = useState<TaskRepeat>("none");

  // Populate the editor from the selected task whenever it opens.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && taskId) {
      const t = db.tasks.find((x) => x.id === taskId);
      if (t) {
        setTitle(t.title); setDescription(t.description); setDueDate(t.dueDate || ""); setDueTime(t.dueTime || "");
        setPriority(t.priority); setCategoryId(t.categoryId || ""); setTags(t.tags.join(", "));
        setNotes(t.notes); setFavorite(t.favorite); setRepeat(t.repeat); setSubtasks([...t.subtasks]);
      }
    } else {
      setTitle(""); setDescription(""); setDueDate(""); setDueTime("");
      setPriority("media"); setCategoryId(""); setTags(""); setNotes(""); setFavorite(false); setRepeat("none"); setSubtasks([]);
    }
  }, [open, mode, taskId, db]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const categories = db.categories.filter((c) => c.userId === user.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (repeat !== "none" && !dueDate) {
      window.alert("Selecciona una fecha para crear una tarea recurrente.");
      return;
    }
    const tagList = tags.split(",").map((t) => t.trim()).filter(Boolean);
    const now = nowIso();
    const resolvedId = mode === "edit" && taskId ? taskId : generateId("task");
    const existing = db.tasks.find((x) => x.id === taskId);
    const task = {
      id: resolvedId, userId: user.id, categoryId: categoryId || null, title, description,
      dueDate: dueDate || null, dueTime: dueTime || null, priority, completed: mode === "edit" ? existing?.completed ?? false : false,
      completedAt: null, favorite, tags: tagList, notes,
      subtasks: subtasks.map((s) => ({ id: s.id || generateId("st"), taskId: resolvedId, title: s.title, completed: s.completed })),
      repeat, repeatConfig: repeat === existing?.repeat ? existing.repeatConfig : null,
      createdAt: mode === "edit" ? existing?.createdAt ?? now : now, updatedAt: now,
    };
    saveDb((d) => {
      const next = { ...d };
      if (mode === "edit" && taskId) next.tasks = next.tasks.map((x) => x.id === taskId ? task : x);
      else next.tasks = [task, ...next.tasks];
      return next;
    });
    onClose(); onSuccess();
  };

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="pr-10">
          <p className="eyebrow mb-2.5">{mode === "edit" ? "Edición" : "Planificación"}</p>
          <h2 className="font-display text-[26px] font-[420] tracking-[-0.02em] leading-tight text-[var(--color-text)]">{mode === "edit" ? "Editar tarea" : "Nueva tarea"}</h2>
        </div>

        <div className="space-y-4">
          <div><Label>Título</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus placeholder="¿Qué necesitas hacer?" className="text-[15px]" /></div>
          <div><Label>Descripción</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Detalles adicionales..." /></div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div><Label>Fecha de vencimiento</Label><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
          <div><Label>Hora</Label><Input type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} /></div>
        </div>

        <div><Label>Prioridad</Label><div className="grid grid-cols-4 gap-2">{PRIORITIES.map((p) => (
          <button key={p.value} type="button" onClick={() => setPriority(p.value)} className="choice" aria-pressed={priority === p.value}>
            <PriorityDot priority={p.value} />{p.label}
          </button>
        ))}</div></div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><Label>Categoría</Label><Select value={categoryId} onChange={setCategoryId} options={[{ label: "Sin categoría", value: "" }, ...categories.map((c) => ({ label: c.name, value: c.id }))]} /></div>
          <div><Label>Repetir</Label><Select value={repeat} onChange={(value) => {
            if (isTaskRepeat(value)) setRepeat(value);
          }} options={REPEATS.map((r) => ({ label: r.label, value: r.value }))} /></div>
        </div>

        <div><Label>Etiquetas (separadas por coma)</Label><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="ej. urgente, trabajo" /></div>

        <div>
          <Label>Subtareas</Label>
          <div className="space-y-2">
            {subtasks.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-[1.5px] border-[var(--color-border-strong)] shrink-0 ml-1" aria-hidden />
                <input type="text" value={s.title} onChange={(e) => { const n = [...subtasks]; n[i] = { ...n[i], title: e.target.value }; setSubtasks(n); }} className="flex-1 input text-sm" placeholder="Subtarea..." />
                <IconButton icon="x" label="Eliminar subtarea" size="sm" variant="danger" onClick={() => setSubtasks(subtasks.filter((_, j) => j !== i))} />
              </div>
            ))}
            <button type="button" onClick={() => setSubtasks([...subtasks, { id: generateId("st"), title: "", completed: false }])} className="btn btn-sm btn-quiet -ml-2">
              <Icon name="plus" size={14} strokeWidth={2} /> Agregar subtarea
            </button>
          </div>
        </div>

        <div><Label>Notas</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Notas internas..." /></div>

        <div className="flex items-center gap-3"><Checkbox checked={favorite} onChange={setFavorite} label="Marcar como favorita" /></div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-5 border-t border-[var(--color-divider)]">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">{mode === "edit" ? "Guardar cambios" : "Crear tarea"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
