"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Button, Icon } from "@/components/ui";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type PWAInstallContextValue = {
  installPrompt: InstallPromptEvent | null;
  installed: boolean;
  isIos: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
};

const PWAInstallContext = createContext<PWAInstallContextValue | null>(null);

export function PWAInstallProvider({ children }: { children: React.ReactNode }) {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIos] = useState(
    () => typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent),
  );

  useEffect(() => {
    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const updateInstalled = () => {
      const isStandalone =
        standaloneQuery.matches ||
        ("standalone" in navigator &&
          (navigator as Navigator & { standalone?: boolean }).standalone === true);
      setInstalled(isStandalone);
    };
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    updateInstalled();
    standaloneQuery.addEventListener("change", updateInstalled);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      standaloneQuery.removeEventListener("change", updateInstalled);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const promptInstall = async () => {
    if (!installPrompt) return "unavailable";
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (outcome === "accepted") setInstalled(true);
    return outcome;
  };

  return (
    <PWAInstallContext.Provider
      value={{ installPrompt, installed, isIos, promptInstall }}
    >
      {children}
    </PWAInstallContext.Provider>
  );
}

export default function InstallAppPrompt() {
  const pwaInstall = useContext(PWAInstallContext);
  if (!pwaInstall) {
    throw new Error("InstallAppPrompt must be rendered inside PWAInstallProvider");
  }

  const { installed, isIos, promptInstall } = pwaInstall;
  const [showInstructions, setShowInstructions] = useState(false);
  const [error, setError] = useState("");

  const handleInstall = async () => {
    setError("");
    try {
      const outcome = await promptInstall();
      if (outcome !== "accepted") setShowInstructions(true);
    } catch {
      setError("No se pudo abrir la instalación. Intenta desde el menú del navegador.");
      setShowInstructions(true);
    }
  };

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="brand-mark w-11 h-11 rounded-[12px] text-[22px]">P</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold text-[var(--color-text)]">
            Instalar aplicación
          </h2>
          <p className="text-[13px] text-[var(--color-text-secondary)] mt-0.5">
            Añade Planix a tu dispositivo para abrirla como una aplicación.
          </p>
        </div>
      </div>
      <Button onClick={handleInstall} variant={installed ? "ghost" : "primary"} className="w-full mt-5">
        <Icon name={installed ? "check" : "device"} size={16} />
        {installed ? "Planix ya está instalada" : "Instalar Planix"}
      </Button>
      {error && (
        <p role="status" className="mt-3 text-sm text-[var(--color-alert-ink)]">
          {error}
        </p>
      )}
      {!installed && showInstructions && (
        <p role="status" className="mt-3 text-[13px] text-[var(--color-text-secondary)] rounded-[10px] bg-[var(--color-surface-muted)] px-3.5 py-3">
          {isIos
            ? 'En Safari, toca Compartir y luego "Añadir a pantalla de inicio".'
            : 'Abre el menú del navegador y selecciona "Instalar aplicación" o "Añadir a pantalla principal".'}
        </p>
      )}
    </div>
  );
}
