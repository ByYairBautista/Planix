"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/providers";
import type { Preference } from "@/lib/types";
import { Avatar, Button, Icon, Input, Label, Notice, PageHeader, Switch, Select, type IconName } from "@/components/ui";
import InstallAppPrompt from "@/components/InstallAppPrompt";

function Row({ icon, title, hint, children }: { icon: IconName; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4">
      <div className="flex items-center gap-3.5 min-w-0">
        <span className="w-8 h-8 rounded-[9px] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] flex items-center justify-center shrink-0"><Icon name={icon} size={16} /></span>
        <span className="min-w-0">
          <span className="block text-[14px] font-medium text-[var(--color-text)]">{title}</span>
          {hint && <span className="block text-[12px] text-[var(--color-text-muted)] truncate">{hint}</span>}
        </span>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { db, user, preferences, theme, setTheme, setUser, setPreferences, saveDb, ready } = useApp();
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [toast, setToast] = useState<{ message: string } | null>(null);

  // Sincroniza el formulario cuando la BD real termina de cargar
  // The profile form is initialized after local storage has loaded.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (ready) { setName(user.name); setEmail(user.email); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const showToast = useCallback((msg: string) => {
    setToast({ message: msg }); setTimeout(() => setToast(null), 3000);
  }, []);

  const handleSaveProfile = useCallback((e: React.FormEvent) => {
    e.preventDefault(); setUser({ name, email }); showToast("Perfil actualizado");
  }, [name, email, setUser, showToast]);

  const handleExport = useCallback(() => {
    const data = JSON.stringify(db, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "planix-respaldo.json"; a.click();
    URL.revokeObjectURL(url); showToast("Datos exportados");
  }, [db, showToast]);

  const handleReset = useCallback(() => {
    if (!window.confirm("¿Restablecer tareas, recordatorios y alarmas? Esta acción no se puede deshacer.")) return;
    saveDb((d) => ({ ...d, tasks: [], reminders: [], alarms: [] }));
    showToast("Datos restablecidos");
  }, [saveDb, showToast]);

  const handleNotificationPreference = useCallback(async (enabled: boolean) => {
    if (enabled && "Notification" in window && Notification.permission === "default") {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          showToast("Los avisos aparecerán dentro de Planix mientras esté abierta.");
        }
      } catch {
        showToast("Los avisos aparecerán dentro de Planix mientras esté abierta.");
      }
    }
    setPreferences({ notifications: enabled });
  }, [setPreferences, showToast]);

  const setTimeFormat = (value: string) => {
    if (value === "12" || value === "24") {
      setPreferences({ timeFormat: Number(value) as Preference["timeFormat"] });
    }
  };

  const setWeekStart = (value: string) => {
    if (value === "0" || value === "1") {
      setPreferences({ firstDayOfWeek: Number(value) as Preference["firstDayOfWeek"] });
    }
  };

  return (
    <div className="page-wrap max-w-[720px] fade-in">
      <PageHeader eyebrow="Cuenta" title="Configuración" subtitle="Ajusta Planix a tu gusto." />

      <form onSubmit={handleSaveProfile} className="space-y-8">
        <section>
          <p className="kicker mb-3 px-1">Perfil</p>
          <div className="card p-5 sm:p-6">
            <div className="flex items-center gap-4 mb-6">
              <Avatar src={user.avatar || undefined} size="w-14 h-14 text-[22px]" fallback={user.name.charAt(0).toUpperCase()} />
              <div className="min-w-0">
                <p className="font-display text-[22px] font-[420] tracking-[-0.015em] truncate">{user.name}</p>
                <p className="text-[13px] text-[var(--color-text-muted)] truncate">{user.email || "planix.app"}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><Label>Nombre</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
              <div><Label>Correo electrónico</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            </div>
            <div className="flex justify-end mt-5">
              <Button type="submit" variant="primary">Guardar perfil</Button>
            </div>
          </div>
        </section>

        <section>
          <p className="kicker mb-3 px-1">Apariencia y preferencias</p>
          <div className="card list-rows">
            <Row icon={theme === "dark" ? "moon" : "sun"} title="Modo oscuro" hint="Tonos cálidos de noche"><Switch checked={theme === "dark"} onChange={(v) => setTheme(v ? "dark" : "light")} /></Row>
            <Row icon="bell" title="Notificaciones" hint="Avisos de recordatorios y alarmas"><Switch checked={preferences.notifications} onChange={handleNotificationPreference} /></Row>
            <Row icon="volume" title="Sonidos"><Switch checked={preferences.sounds} onChange={(v) => setPreferences({ sounds: v })} /></Row>
            <Row icon="clock" title="Formato de hora"><Select value={String(preferences.timeFormat)} onChange={setTimeFormat} options={[{ label: "24 horas", value: "24" }, { label: "12 horas", value: "12" }]} className="w-[140px] min-h-[36px] py-1.5 text-[13px]" /></Row>
            <Row icon="calendar" title="Primer día de la semana"><Select value={String(preferences.firstDayOfWeek)} onChange={setWeekStart} options={[{ label: "Lunes", value: "1" }, { label: "Domingo", value: "0" }]} className="w-[140px] min-h-[36px] py-1.5 text-[13px]" /></Row>
            <div className="px-5 sm:px-6 py-4">
              <Label>Zona horaria</Label>
              <Input value={preferences.timezone} onChange={(e) => setPreferences({ timezone: e.target.value })} />
            </div>
          </div>
        </section>

        <section>
          <p className="kicker mb-3 px-1">Aplicación</p>
          <InstallAppPrompt />
        </section>

        <section>
          <p className="kicker mb-3 px-1">Datos y cuenta</p>
          <div className="card list-rows overflow-hidden">
            <button type="button" onClick={handleExport} className="row-item w-full flex items-center gap-3.5 px-5 sm:px-6 py-4 text-left">
              <span className="w-8 h-8 rounded-[9px] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] flex items-center justify-center shrink-0"><Icon name="download" size={16} /></span>
              <span className="flex-1 text-[14px] font-medium">Exportar datos (JSON)</span>
              <Icon name="chevronRight" size={16} className="text-[var(--color-text-muted)]" />
            </button>
            <button type="button" onClick={handleReset} className="row-item w-full flex items-center gap-3.5 px-5 sm:px-6 py-4 text-left">
              <span className="w-8 h-8 rounded-[9px] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] flex items-center justify-center shrink-0"><Icon name="refresh" size={16} /></span>
              <span className="flex-1 text-[14px] font-medium">Restablecer datos</span>
              <Icon name="chevronRight" size={16} className="text-[var(--color-text-muted)]" />
            </button>
            <button type="button" onClick={() => { localStorage.removeItem("planix_session"); router.push("/dashboard"); }} className="row-item w-full flex items-center gap-3.5 px-5 sm:px-6 py-4 text-left text-[var(--color-alert-ink)]">
              <span className="w-8 h-8 rounded-[9px] bg-[var(--color-alert-light)] flex items-center justify-center shrink-0"><Icon name="logout" size={16} /></span>
              <span className="flex-1 text-[14px] font-medium">Cerrar sesión</span>
            </button>
          </div>
        </section>
      </form>

      {toast && (<Notice tone="success" className="mt-6">{toast.message}</Notice>)}
    </div>
  );
}
