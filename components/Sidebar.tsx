"use client";

import { useMemo, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/lib/providers";
import { Avatar, Icon, type IconName } from "@/components/ui";

const subscribeNoop = () => () => {};

type NavEntry = { key: string; label: string; icon: IconName; count?: "tasks" | "reminders" };

const NAV_MAIN: NavEntry[] = [
  { key: "/dashboard", label: "Inicio", icon: "home" },
  { key: "/tasks", label: "Tareas", icon: "tasks", count: "tasks" },
  { key: "/calendar", label: "Calendario", icon: "calendar" },
];
const NAV_TIME: NavEntry[] = [
  { key: "/reminders", label: "Recordatorios", icon: "bell", count: "reminders" },
  { key: "/alarms", label: "Alarmas", icon: "alarm" },
];
const NAV_MORE: NavEntry[] = [
  { key: "/stats", label: "Estadísticas", icon: "stats" },
  { key: "/search", label: "Buscar", icon: "search" },
];

export default function Sidebar({ className = "" }: { className?: string }) {
  const { db, user, theme, setTheme, ready } = useApp();
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const pathname = usePathname();
  const router = useRouter();

  // Los contadores se muestran tras cargar los datos locales para evitar diferencias de hidratación.
  const showCounts = hydrated && ready;
  const counts = useMemo(() => ({
    tasks: showCounts ? db.tasks.filter((t) => t.userId === user.id && !t.completed).length : 0,
    reminders: showCounts ? db.reminders.filter((r) => r.userId === user.id && !r.attended).length : 0,
  }), [db, user.id, showCounts]);

  const isActive = (key: string) => pathname === key || pathname === `${key}/` || (key === "/tasks" && pathname.startsWith("/tasks"));

  const renderGroup = (title: string, items: NavEntry[]) => (
    <div className="mb-6">
      <p className="px-3 mb-2 text-[10.5px] font-semibold tracking-[0.14em] uppercase text-[var(--color-text-muted)]">{title}</p>
      <div className="space-y-0.5">
        {items.map((item) => {
          const active = isActive(item.key);
          const count = item.count ? counts[item.count] : 0;
          return (
            <button
              key={item.key}
              onClick={() => router.push(item.key)}
              className="nav-item"
              aria-current={active ? "page" : undefined}
            >
              <Icon name={item.icon} size={18} className={active ? "text-[var(--color-text)]" : ""} />
              {item.label}
              {count > 0 && <span className="nav-count">{count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <aside
      className={[
        "fixed inset-y-0 left-0 z-40 hidden w-[264px] md:flex flex-col bg-[var(--color-sidebar)] border-r border-[var(--color-border)]",
        className,
      ].filter(Boolean).join(" ")}
      aria-label="Barra lateral"
    >
      <div className="flex items-center gap-3 px-6 pt-7 pb-8">
        <span className="brand-mark w-9 h-9 rounded-[10px] text-[19px]">P</span>
        <div className="leading-tight min-w-0">
          <p className="font-display text-[20px] font-[500] tracking-[-0.02em]">Planix</p>
          <p className="text-[11px] text-[var(--color-text-muted)] tracking-[0.02em]">Tu vida, en orden</p>
        </div>
      </div>

      <nav className="flex-1 px-3 overflow-y-auto scrollbar-hide" aria-label="Navegación principal">
        <div className="px-0 mb-6">
          <button
            onClick={() => router.push("/tasks/nueva")}
            className="btn btn-primary w-full justify-start px-3.5"
          >
            <Icon name="plus" size={16} strokeWidth={2} /> Nueva tarea
          </button>
        </div>
        {renderGroup("Organizar", NAV_MAIN)}
        {renderGroup("Tiempo", NAV_TIME)}
        {renderGroup("Más", NAV_MORE)}
      </nav>

      <div className="px-3 pb-4 pt-3 border-t border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/settings")}
            className={["flex-1 min-w-0 flex items-center gap-3 p-2 rounded-xl transition-colors text-left", isActive("/settings") ? "bg-[var(--color-surface)] border border-[var(--color-border)]" : "hover:bg-[rgba(36,55,70,0.04)] border border-transparent"].join(" ")}
            aria-current={isActive("/settings") ? "page" : undefined}
          >
            <Avatar src={user.avatar || undefined} size="w-9 h-9 text-[15px]" fallback={user.name.charAt(0).toUpperCase()} />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold truncate">{user.name}</span>
              <span className="block text-[11px] text-[var(--color-text-muted)] truncate">{user.email || "planix.app"}</span>
            </span>
          </button>
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="icon-btn"
            aria-label={theme === "light" ? "Activar modo oscuro" : "Activar modo claro"}
            title={theme === "light" ? "Modo oscuro" : "Modo claro"}
          >
            <Icon name={theme === "light" ? "moon" : "sun"} size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
