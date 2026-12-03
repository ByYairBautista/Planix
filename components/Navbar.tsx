"use client";

import { usePathname, useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/ui";

const NAV: { key: string; label: string; icon: IconName }[] = [
  { key: "/dashboard", label: "Inicio", icon: "home" },
  { key: "/tasks", label: "Tareas", icon: "tasks" },
  { key: "/calendar", label: "Agenda", icon: "calendar" },
  { key: "/reminders", label: "Avisos", icon: "bell" },
  { key: "/alarms", label: "Alarmas", icon: "alarm" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 md:hidden tabbar" aria-label="Navegación principal">
      <div className="flex items-stretch px-2">
        {NAV.map((item) => {
          const isActive = pathname === item.key || pathname === `${item.key}/` || (item.key === "/tasks" && pathname.startsWith("/tasks"));
          return (
            <button
              key={item.key}
              onClick={() => router.push(item.key)}
              className="tab-item"
              aria-current={isActive ? "page" : undefined}
            >
              <Icon name={item.icon} size={21} strokeWidth={isActive ? 1.9 : 1.6} />
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
