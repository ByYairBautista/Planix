"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";

export default function FAB({ onClick }: { onClick?: () => void }) {
  const router = useRouter();
  return (
    <button
      onClick={onClick || (() => router.push("/tasks/nueva"))}
      className="md:hidden fixed right-4 z-50 w-14 h-14 rounded-[18px] flex items-center justify-center bg-[var(--color-accent)] text-[var(--color-on-accent)] shadow-[var(--color-shadow-lg)] transition-transform duration-200 active:scale-95"
      style={{ bottom: "calc(var(--nav-h) + 16px + env(safe-area-inset-bottom))" }}
      aria-label="Crear nuevo"
    >
      <Icon name="plus" size={24} strokeWidth={1.9} />
    </button>
  );
}
