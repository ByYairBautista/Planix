"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useApp } from "@/lib/providers";
import { generateId } from "@/lib/storage";
import { nowIso, formatRelative, formatTime, nextReminderOccurrence } from "@/lib/date-utils";
import { Button, Input, Badge, Label, Select, Icon, ICONS, IconButton, Notice, PageHeader, SearchInput } from "@/components/ui";
import { Dialog } from "@/components/ui";
import EmptyState from "@/components/EmptyState";
import FAB from "@/components/FAB";
import type { ReminderRepeat } from "@/lib/types";

const REPEATS: { label: string; value: ReminderRepeat }[] = [
  { label: "Ninguna", value: "none" },
  { label: "Diario", value: "diaria" },
  { label: "Semanal", value: "semanal" },
  { label: "Mensual", value: "mensual" },
];

export default function RemindersPage() {
  const { db, user, saveDb } = useApp();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const reminders = useMemo(() => db.reminders.filter((r) => r.userId === user.id), [db, user.id]);
  const tasks = db.tasks.filter((t) => t.userId === user.id);

  const filtered = useMemo(() => {
    return reminders.filter((r) => {
      if (search && !r.title.toLowerCase().includes(search.toLowerCase()) && !r.description.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    }).sort((a, b) => a.datetime.localeCompare(b.datetime));
  }, [reminders, search]);

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ message: msg, type }); setTimeout(() => setToast(null), 4000);
  }, []);

  const openEdit = useCallback((id: string) => { setEditId(id); setOpen(true); }, []);
  const closeModal = useCallback(() => { setOpen(false); setEditId(null); }, []);

  const markAttended = useCallback((id: string) => {
    saveDb((d) => ({
      ...d,
      reminders: d.reminders.map((r) => {
        if (r.id !== id) return r;
        if (r.repeat !== "none") {
          return {
            ...r,
            datetime: nextReminderOccurrence(r.datetime, r.repeat, r.repeatConfig?.dayOfMonth),
            attended: false,
            attendedAt: nowIso(),
          };
        }
        return { ...r, attended: true, attendedAt: nowIso() };
      }),
    }));
    showToast("Recordatorio marcado como atendido", "success");
  }, [saveDb, showToast]);

  const deleteReminder = useCallback((id: string) => {
    if (!window.confirm("¿Eliminar este recordatorio?")) return;
    saveDb((d) => ({ ...d, reminders: d.reminders.filter((r) => r.id !== id) }));
    showToast("Recordatorio eliminado", "success");
  }, [saveDb, showToast]);

  const postpone = useCallback((id: string, minutes: number) => {
    saveDb((d) => ({ ...d, reminders: d.reminders.map((r) => {
      if (r.id !== id) return r;
      const d2 = new Date(r.datetime); d2.setMinutes(d2.getMinutes() + minutes);
      return { ...r, datetime: d2.toISOString(), attended: false, attendedAt: null };
    }) }));
    showToast(`Pospuesto ${minutes} min`, "success");
  }, [saveDb, showToast]);

  const handleSave = useCallback((data: { title: string; description: string; datetime: string; anticipation: number; repeat: ReminderRepeat; taskId: string | null; }) => {
    const existing = editId ? db.reminders.find((r) => r.id === editId) : undefined;
    const reminderDate = new Date(data.datetime);
    const reminder = {
      id: editId || generateId("rem"),
      userId: user.id,
      taskId: data.taskId,
      title: data.title,
      description: data.description,
      datetime: reminderDate.toISOString(),
      anticipation: data.anticipation,
      repeat: data.repeat,
      repeatConfig: data.repeat !== "mensual"
        ? null
        : existing?.repeat === "mensual" && existing.repeatConfig
          ? existing.repeatConfig
          : { dayOfMonth: reminderDate.getDate() },
      attended: false,
      attendedAt: null,
      createdAt: existing?.createdAt ?? nowIso(),
    };
    saveDb((d) => { const next = { ...d }; if (editId) next.reminders = next.reminders.map((r) => r.id === editId ? reminder : r); else next.reminders = [reminder, ...next.reminders]; return next; });
    setOpen(false); setEditId(null); showToast(editId ? "Recordatorio actualizado" : "Recordatorio creado", "success");
  }, [editId, user.id, db, saveDb, showToast]);

  const pendingCount = reminders.filter((r) => !r.attended).length;

  return (
    <div className="page-wrap max-w-[880px] fade-in">
      <PageHeader
        eyebrow="Tiempo"
        title="Recordatorios"
        subtitle="Recibe avisos para no olvidar nada importante."
        actions={<Button onClick={() => setOpen(true)}><Icon name="plus" size={16} strokeWidth={2} />Nuevo recordatorio</Button>}
      />

      {toast && (<Notice tone={toast.type} className="mb-5">{toast.message}</Notice>)}

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        <div className="flex-1"><Label className="sr-only">Buscar recordatorios</Label><SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por título..." aria-label="Buscar recordatorios" /></div>
        <p className="text-[12.5px] text-[var(--color-text-muted)] sm:pl-2 shrink-0"><span className="text-[var(--color-text)] font-semibold tabular">{pendingCount}</span> pendiente{pendingCount === 1 ? "" : "s"}</p>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState title="Sin recordatorios" subtitle="Crea un recordatorio para recibir un aviso en la fecha y hora que elijas." icon={ICONS.bell} action={() => setOpen(true)} actionLabel="Crear recordatorio" />
        </div>
      ) : (
        <ul className="card list-rows overflow-hidden">
          {filtered.map((r) => {
            const task = tasks.find((t) => t.id === r.taskId);
            const passed = new Date(r.datetime).getTime() < now && !r.attended;
            const when = new Date(r.datetime);
            const validDate = !isNaN(when.getTime());
            return (
              <li key={r.id} className={["group row-item flex items-start gap-4 px-4 sm:px-6 py-5", r.attended ? "opacity-70" : ""].filter(Boolean).join(" ")}>
                <div className={["w-[54px] shrink-0 rounded-[12px] text-center py-2 border", passed ? "border-[var(--color-alert-light)] bg-[var(--color-alert-light)] text-[var(--color-alert-ink)]" : r.attended ? "border-[var(--color-border)] text-[var(--color-text-muted)]" : "border-transparent bg-[var(--color-clay-light)] text-[var(--color-clay-ink)]"].join(" ")}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] leading-none">{validDate ? when.toLocaleDateString("es", { month: "short" }).replace(".", "") : "—"}</p>
                  <p className="font-display text-[24px] leading-none mt-1.5 tabular">{validDate ? when.getDate() : "·"}</p>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={["text-[15px] font-medium", r.attended ? "text-[var(--color-text-muted)] line-through" : passed ? "text-[var(--color-alert-ink)]" : "text-[var(--color-text)]"].filter(Boolean).join(" ")}>{r.title}</p>
                    {r.attended && <Badge variant="success">Atendido</Badge>}
                    {passed && !r.attended && <Badge variant="alert">Vencido</Badge>}
                    {r.repeat !== "none" && <Badge variant="outline"><Icon name="repeat" size={11} strokeWidth={2} />{REPEATS.find((x) => x.value === r.repeat)?.label}</Badge>}
                  </div>
                  {r.description && (<p className="text-[12.5px] text-[var(--color-text-secondary)] mt-1">{r.description}</p>)}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[var(--color-text-secondary)] mt-2.5">
                    <span className="inline-flex items-center gap-1.5"><Icon name="calendar" size={13} />{formatRelative(r.datetime)}</span>
                    <span className="inline-flex items-center gap-1.5 tabular"><Icon name="clock" size={13} />{formatTime(r.datetime, 24)}</span>
                    {r.anticipation > 0 && <span className="inline-flex items-center gap-1.5"><Icon name="hourglass" size={13} />{r.anticipation} min antes</span>}
                    {task && <span className="inline-flex items-center gap-1.5 min-w-0"><Icon name="link" size={13} /><span className="truncate max-w-[180px]">{task.title}</span></span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    {!r.attended && (<Button variant="ghost" size="sm" onClick={() => markAttended(r.id)}><Icon name="check" size={14} strokeWidth={2} />Marcar atendido</Button>)}
                    <div className="inline-flex items-center rounded-[8px] border border-[var(--color-border)] overflow-hidden" role="group" aria-label="Posponer">
                      <span className="px-2.5 text-[11px] font-medium text-[var(--color-text-muted)] border-r border-[var(--color-border)] h-8 inline-flex items-center gap-1"><Icon name="clock" size={12} />Posponer</span>
                      {[5, 10, 15].map((m) => (
                        <button key={m} onClick={(e) => { e.stopPropagation(); postpone(r.id, m); }} className="h-8 px-2.5 text-[11.5px] font-medium tabular text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] transition-colors [&+&]:border-l [&+&]:border-[var(--color-border)]" title={`Posponer ${m} min`}>+{m}</button>
                      ))}
                    </div>
                    <div className="reveal-actions flex items-center gap-0.5 ml-auto">
                      <IconButton icon="edit" label="Editar" size="sm" onClick={(e) => { e.stopPropagation(); openEdit(r.id); }} />
                      <IconButton icon="trash" label="Eliminar" size="sm" variant="danger" onClick={(e) => { e.stopPropagation(); deleteReminder(r.id); }} />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ReminderFormModal open={open} onClose={closeModal} editId={editId} onSave={handleSave} />

      <FAB onClick={() => setOpen(true)} />
    </div>
  );
}

function toLocalInput(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function ReminderFormModal({ open, onClose, editId, onSave }: { open: boolean; onClose: () => void; editId: string | null; onSave: (data: { title: string; description: string; datetime: string; anticipation: number; repeat: ReminderRepeat; taskId: string | null; }) => void; }) {
  const { db, user } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [datetime, setDatetime] = useState("");
  const [anticipation, setAnticipation] = useState(10);
  const [repeat, setRepeat] = useState<ReminderRepeat>("none");
  const [taskId, setTaskId] = useState<string | null>(null);

  // Populate the editor from the selected reminder whenever it opens.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!open) return;
    if (editId) {
      const r = db.reminders.find((x) => x.id === editId);
      if (r) { setTitle(r.title); setDescription(r.description); setDatetime(toLocalInput(r.datetime)); setAnticipation(r.anticipation); setRepeat(r.repeat); setTaskId(r.taskId); }
    } else {
      setTitle(""); setDescription(""); setDatetime(""); setAnticipation(10); setRepeat("none"); setTaskId(null);
    }
  }, [open, editId, db]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const ANTICIPATIONS = [0, 5, 10, 15, 30, 60, 120];
  const tasks = db.tasks.filter((t) => t.userId === user.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !datetime) return;
    onSave({ title, description, datetime, anticipation, repeat, taskId });
  };

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} className="sm:max-w-md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="pr-10">
          <p className="eyebrow mb-2.5">Recordatorio</p>
          <h2 className="font-display text-[26px] font-[420] tracking-[-0.02em] leading-tight text-[var(--color-text)]">{editId ? "Editar recordatorio" : "Nuevo recordatorio"}</h2>
        </div>

        <div><Label>Título</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus /></div>
        <div><Label>Descripción</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Opcional" /></div>
        <div><Label>Fecha y hora</Label><Input type="datetime-local" value={datetime} onChange={(e) => setDatetime(e.target.value)} required /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Anticipación</Label><Select value={anticipation.toString()} onChange={(v) => setAnticipation(Number(v))} options={ANTICIPATIONS.map((a) => ({ label: a === 0 ? "Al momento" : `${a} min antes`, value: a.toString() }))} /></div>
          <div><Label>Repetición</Label><Select value={repeat} onChange={(value) => {
            const option = REPEATS.find((item) => item.value === value);
            if (option) setRepeat(option.value);
          }} options={REPEATS} /></div>
        </div>
        <div><Label>Asociar a una tarea (opcional)</Label><Select value={taskId || ""} onChange={(v) => setTaskId(v || null)} options={[{ label: "Ninguna", value: "" }, ...tasks.map((t) => ({ label: t.title, value: t.id }))]} /></div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-5 border-t border-[var(--color-divider)]">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">{editId ? "Guardar" : "Crear recordatorio"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
