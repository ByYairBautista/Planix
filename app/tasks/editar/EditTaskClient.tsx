"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TaskFormModal } from "@/components/TaskFormModal";

export default function EditTaskClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const taskId = searchParams.get("id");
  const [open, setOpen] = useState(true);

  const goBack = () => {
    setOpen(false);
    router.push("/tasks");
  };

  if (!taskId) {
    return (
      <div className="page-wrap max-w-md text-center py-16">
        <p className="font-display text-[22px] mb-2">Tarea no encontrada</p>
        <p className="text-[var(--color-text-secondary)] mb-6">No se especificó la tarea que quieres editar.</p>
        <button type="button" onClick={goBack} className="btn btn-md btn-ghost">
          Volver a tareas
        </button>
      </div>
    );
  }

  return (
    <TaskFormModal
      open={open}
      onClose={goBack}
      mode="edit"
      taskId={taskId}
      onSuccess={goBack}
    />
  );
}
