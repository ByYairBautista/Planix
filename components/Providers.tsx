"use client";

import { Suspense } from "react";
import { AppProvider, useApp } from "@/lib/providers";
import { ToastContainer } from "@/components/Toast";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { Avatar, Icon } from "@/components/ui";
import { useRouter } from "next/navigation";
import { PWAInstallProvider } from "@/components/InstallAppPrompt";
import AppSchedulers from "@/components/AppSchedulers";
import NativeAlarmSync from "@/components/NativeAlarmSync";

function MobileHeader() {
  const { user, theme, setTheme } = useApp();
  const router = useRouter();
  return (
    <header className="sticky top-0 z-30 md:hidden topbar pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between gap-3 px-4 h-14">
        <button onClick={() => router.push("/dashboard")} className="flex items-center gap-2.5 min-w-0" aria-label="Ir al inicio">
          <span className="brand-mark w-8 h-8 rounded-[9px] text-[17px]">P</span>
          <span className="font-display text-[19px] font-[500] tracking-[-0.02em] truncate">Planix</span>
        </button>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => router.push("/search")} className="icon-btn" aria-label="Buscar">
            <Icon name="search" size={19} />
          </button>
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="icon-btn"
            aria-label={theme === "light" ? "Activar modo oscuro" : "Activar modo claro"}
          >
            <Icon name={theme === "light" ? "moon" : "sun"} size={19} />
          </button>
          <button onClick={() => router.push("/settings")} className="ml-1 rounded-full" aria-label="Perfil y configuración">
            <Avatar src={user.avatar || undefined} size="w-8 h-8 text-[14px]" fallback={user.name.charAt(0).toUpperCase()} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <PWAInstallProvider>
        <div className="min-h-dvh w-full">
          <Suspense fallback={null}>
            <Sidebar />
          </Suspense>
          <div className="md:pl-[264px] min-h-dvh flex flex-col min-w-0">
            <MobileHeader />
            <main className="app-main flex-1 w-full min-w-0">{children}</main>
          </div>
          <Suspense fallback={null}>
            <Navbar />
          </Suspense>
        </div>
        <ToastContainer />
        <NativeAlarmSync />
        <AppSchedulers />
      </PWAInstallProvider>
    </AppProvider>
  );
}
