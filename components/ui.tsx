"use client";

import * as React from "react";
import Image from "next/image";
import { createPortal } from "react-dom";

const subscribeNoop = () => () => {};
/** true sólo en el cliente ya hidratado (seguro para SSR / export estático). */
function useHydrated() {
  return React.useSyncExternalStore(subscribeNoop, () => true, () => false);
}

/* ==========================================================================
   Iconografía — trazo fino 1.6, cuadrícula 24×24, esquinas redondeadas.
   ========================================================================== */

export const ICONS = {
  home: "M4 10.2 12 4l8 6.2V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z",
  tasks: "M9.5 6.5h10M9.5 12h10M9.5 17.5h10M4 6.5l1.2 1.2L7.5 5.3M4 12l1.2 1.2 2.3-2.4M4.6 17.5h1.8",
  calendar: "M7.5 3.5v3M16.5 3.5v3M4 9.5h16M5.5 5.5h13a1.5 1.5 0 0 1 1.5 1.5v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5z",
  bell: "M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 1.8H5zM10 20.5a2.2 2.2 0 0 0 4 0",
  alarm: "M12 20.5a7.25 7.25 0 1 0 0-14.5 7.25 7.25 0 0 0 0 14.5zM12 9.75v3.6l2.25 1.4M4.25 5.5 7 3.25M19.75 5.5 17 3.25",
  stats: "M5 20v-6M11 20V5M17 20v-9M3.5 20h17",
  user: "M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5zM5 20.25a7 7 0 0 1 14 0",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  plus: "M12 5.5v13M5.5 12h13",
  check: "M5.5 12.5l4 4L18.5 7.5",
  x: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  chevronLeft: "M14.5 18l-6-6 6-6",
  chevronRight: "M9.5 6l6 6-6 6",
  chevronDown: "M6 9.5l6 6 6-6",
  arrowRight: "M5 12h14M13.5 6.5 19 12l-5.5 5.5",
  edit: "M4.5 19.5h3.75L19 8.75 15.25 5 4.5 15.75zM13.5 6.75l3.75 3.75",
  trash: "M4.5 7h15M10 11v6M14 11v6M6.25 7l.85 12.1a1 1 0 0 0 1 .9h7.8a1 1 0 0 0 1-.9L17.75 7M9.25 7V4.75a.75.75 0 0 1 .75-.75h4a.75.75 0 0 1 .75.75V7",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.75v1.5M12 19.75v1.5M5.46 5.46l1.06 1.06M17.48 17.48l1.06 1.06M2.75 12h1.5M19.75 12h1.5M5.46 18.54l1.06-1.06M17.48 6.52l1.06-1.06",
  moon: "M19.5 14.25A7.75 7.75 0 0 1 9.75 4.5a7.75 7.75 0 1 0 9.75 9.75z",
  star: "M12 4l2.45 4.97 5.05.73-3.65 3.56.86 5.03L12 15.92l-4.71 2.37.86-5.03L4.5 9.7l5.05-.73z",
  clock: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5V12l3 2",
  volume: "M4.5 9.5v5h3.5l4.5 3.75V5.75L8 9.5zM16 9.25a3.75 3.75 0 0 1 0 5.5M18.5 6.75a7.25 7.25 0 0 1 0 10.5",
  flag: "M5.5 20.5V4.5M5.5 4.5h11l-2.25 4 2.25 4h-11",
  hourglass: "M7 3.5h10M7 20.5h10M8 3.5c0 4.25 8 4.25 8 8.5s-8 4.25-8 8.5M16 3.5c0 4.25-8 4.25-8 8.5",
  link: "M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1",
  download: "M12 4.5v10.5M7.5 10.5 12 15l4.5-4.5M5 19.5h14",
  refresh: "M19.5 11.5a7.5 7.5 0 1 1-2.2-5.3L19.5 8.5M19.5 4v4.5H15",
  logout: "M14.5 4.5h3.75a1.25 1.25 0 0 1 1.25 1.25v12.5a1.25 1.25 0 0 1-1.25 1.25H14.5M10 16l-4-4 4-4M6 12h9.5",
  device: "M8 3.5h8a1.25 1.25 0 0 1 1.25 1.25v14.5A1.25 1.25 0 0 1 16 20.5H8a1.25 1.25 0 0 1-1.25-1.25V4.75A1.25 1.25 0 0 1 8 3.5zM11 17.5h2",
  info: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 11v5M12 8h.01",
  alert: "M12 4.5 3 19.5h18zM12 10.5v4M12 17.25h.01",
  inbox: "M3.5 13.5h4.75l1.5 2.5h4.5l1.5-2.5h4.75M6 5.5h12l2.5 8V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18v-4.5z",
  repeat: "M4.5 11V9.5A3 3 0 0 1 7.5 6.5h11.5l-3-3M19.5 13v1.5a3 3 0 0 1-3 3H5l3 3",
  vibrate: "M8.5 4.5h7v15h-7zM4.5 8.5v7M19.5 8.5v7",
  sparkle: "M12 3.5l1.6 5.4 5.4 1.6-5.4 1.6L12 17.5l-1.6-5.4L5 10.5l5.4-1.6zM18.5 16.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7z",
  play: "M8 5.5v13l10.5-6.5z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13.5a7.6 7.6 0 0 0 0-3l1.8-1.4-1.8-3.1-2.2.9a7.4 7.4 0 0 0-2.6-1.5L14.2 3h-3.6l-.4 2.4a7.4 7.4 0 0 0-2.6 1.5l-2.2-.9-1.8 3.1 1.8 1.4a7.6 7.6 0 0 0 0 3l-1.8 1.4 1.8 3.1 2.2-.9a7.4 7.4 0 0 0 2.6 1.5l.4 2.4h3.6l.4-2.4a7.4 7.4 0 0 0 2.6-1.5l2.2.9 1.8-3.1z",
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, path, size = 18, strokeWidth = 1.6, className = "", fill = "none", ...rest }: {
  name?: IconName; path?: string; size?: number; strokeWidth?: number; className?: string; fill?: string;
} & Omit<React.SVGProps<SVGSVGElement>, "name" | "path">) {
  const d = path ?? (name ? ICONS[name] : "");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={["shrink-0", className].filter(Boolean).join(" ")} aria-hidden="true" {...rest}>
      <path d={d} />
    </svg>
  );
}

/* ==========================================================================
   Prioridades y categorías
   ========================================================================== */

export const PRIORITY_META: Record<string, { label: string; color: string; badge: string }> = {
  baja: { label: "Baja", color: "var(--color-text-muted)", badge: "badge-neutral" },
  media: { label: "Media", color: "var(--color-slate)", badge: "badge-accent" },
  alta: { label: "Alta", color: "var(--color-alert)", badge: "badge-alert" },
  urgente: { label: "Urgente", color: "var(--color-alert)", badge: "badge-alert-solid" },
};

export function PriorityDot({ priority, className = "" }: { priority: string; className?: string }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.baja;
  return (
    <span
      className={["dot", className].filter(Boolean).join(" ")}
      style={{ backgroundColor: meta.color, boxShadow: priority === "urgente" ? "0 0 0 3px var(--color-alert-light)" : undefined }}
      aria-hidden="true"
    />
  );
}

export function PriorityBadge({ priority, className = "" }: { priority: string; className?: string }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.baja;
  return (
    <span className={["badge", meta.badge, className].filter(Boolean).join(" ")}>
      <Icon name="flag" size={11} strokeWidth={2} />
      {meta.label}
    </span>
  );
}

/** Suaviza los colores saturados de las categorías predeterminadas para la paleta cálida. */
const CATEGORY_TONES: Record<string, string> = {
  "#2e3a59": "#243746",
  "#2563eb": "#496675",
  "#0ea5e9": "#6b8f99",
  "#10b981": "#7d9b85",
  "#f59e0b": "#d6a078",
  "#ec4899": "#b9867f",
  "#8b5cf6": "#8a7f98",
  "#ef4444": "#c76d52",
};
export function categoryTone(color?: string | null) {
  if (!color) return "var(--color-text-muted)";
  return CATEGORY_TONES[color.toLowerCase()] ?? color;
}

export function CategoryTag({ name, color, className = "" }: { name: string; color?: string | null; className?: string }) {
  return (
    <span className={["inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--color-text-secondary)]", className].filter(Boolean).join(" ")}>
      <span className="dot" style={{ backgroundColor: categoryTone(color), width: 6, height: 6 }} />
      {name}
    </span>
  );
}

/* ==========================================================================
   Primitivas
   ========================================================================== */

export function Button({
  children, className = "", variant = "primary", size = "md",
  disabled, onClick, type = "button", ...rest
}: {
  children?: React.ReactNode; className?: string;
  variant?: "primary" | "ghost" | "danger" | "quiet" | "clay"; size?: "sm" | "md" | "lg";
  disabled?: boolean; onClick?: () => void; type?: "button" | "submit" | "reset";
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const base = "btn disabled:opacity-45 disabled:pointer-events-none";
  const variants: Record<string, string> = { primary: "btn-primary", ghost: "btn-ghost", danger: "btn-danger", quiet: "btn-quiet", clay: "btn-clay" };
  const sizes: Record<string, string> = { sm: "btn-sm", md: "btn-md", lg: "btn-lg" };
  return (
    <button type={type} className={[base, variants[variant], sizes[size], className].filter(Boolean).join(" ")} disabled={disabled} onClick={onClick} {...rest}>
      {children}
    </button>
  );
}

export function IconButton({ icon, label, className = "", variant = "plain", size = "md", ...rest }: {
  icon: IconName; label: string; className?: string; variant?: "plain" | "outline" | "danger"; size?: "sm" | "md";
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={["icon-btn", size === "sm" ? "icon-btn-sm" : "", variant === "outline" ? "icon-btn-outline" : "", variant === "danger" ? "icon-btn-danger" : "", className].filter(Boolean).join(" ")}
      {...rest}
    >
      <Icon name={icon} size={size === "sm" ? 15 : 17} />
    </button>
  );
}

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={["input", className].filter(Boolean).join(" ")} {...props} />;
}

export function SearchInput({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={["input-icon", className].filter(Boolean).join(" ")}>
      <Icon name="search" size={16} />
      <input type="search" className="input" {...props} />
    </div>
  );
}

export function Textarea({ className = "", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={["input resize-none leading-relaxed", className].filter(Boolean).join(" ")} {...props} />;
}

export function Badge({ children, className = "", variant = "neutral" }: { children?: React.ReactNode; className?: string; variant?: "success" | "alert" | "accent" | "neutral" | "clay" | "outline" | "baja" | "media" | "alta" | "urgente" }) {
  const map: Record<string, string> = {
    success: "badge-success", alert: "badge-alert", accent: "badge-accent", neutral: "badge-neutral", clay: "badge-clay", outline: "badge-outline",
    baja: "badge-neutral", media: "badge-accent", alta: "badge-alert", urgente: "badge-alert-solid",
  };
  return <span className={["badge capitalize", map[variant] || map.neutral, className].filter(Boolean).join(" ")}>{children}</span>;
}

export function Card({ children, className = "", padding = "p-5", ...props }: React.HTMLAttributes<HTMLDivElement> & { padding?: string }) {
  return <div className={["card", padding, className].filter(Boolean).join(" ")} {...props}>{children}</div>;
}

export function Label({ children, className = "", ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={["label", className].filter(Boolean).join(" ")} {...props}>{children}</label>;
}

export function Checkbox({ checked, onChange, className = "", label }: { checked: boolean; onChange: (b: boolean) => void; className?: string; label?: string }) {
  return (
    <label className={["flex items-center gap-2.5 cursor-pointer select-none", className].filter(Boolean).join(" ")}>
      <span className="relative inline-flex">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer appearance-none w-[18px] h-[18px] rounded-[5px] border-[1.5px] border-[var(--color-border-strong)] bg-[var(--color-surface)] checked:bg-[var(--color-accent)] checked:border-[var(--color-accent)] transition-colors shrink-0 cursor-pointer" />
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="var(--color-on-accent)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-[3px] top-[3px] opacity-0 peer-checked:opacity-100 transition-opacity"><path d={ICONS.check} /></svg>
      </span>
      {label && <span className="text-sm text-[var(--color-text)]">{label}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, className = "" }: { checked: boolean; onChange: (b: boolean) => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={["relative inline-block shrink-0 cursor-pointer select-none rounded-full border transition-colors duration-300", checked ? "bg-[var(--color-success)] border-[var(--color-success)]" : "bg-[var(--color-surface-muted)] border-[var(--color-border)]", className].filter(Boolean).join(" ")}
      aria-checked={checked} role="switch" style={{ width: 42, height: 24 }}
    >
      <span
        className={["absolute top-[2px] left-[2px] rounded-full bg-[#fffefb] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]", checked ? "translate-x-[18px]" : "translate-x-0"].filter(Boolean).join(" ")}
        style={{ width: 18, height: 18, boxShadow: "0 1px 2px rgba(36,55,70,.18), 0 2px 6px rgba(36,55,70,.08)" }}
      />
    </button>
  );
}

export function Select({ value, onChange, options, className = "" }: { value: string; onChange: (v: string) => void; options: { label: string; value: string }[]; className?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={["input appearance-none cursor-pointer", className].filter(Boolean).join(" ")}>
      {options.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className = "", fill = false, size }: {
  value: T; onChange: (v: T) => void; options: { label: React.ReactNode; value: T }[]; className?: string; fill?: boolean; size?: "sm";
}) {
  return (
    <div className={["segmented", fill ? "segmented-fill" : "", className].filter(Boolean).join(" ")} role="group">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} className={["segmented-item", size === "sm" ? "text-[12px] px-2.5 py-1" : ""].filter(Boolean).join(" ")} aria-pressed={value === o.value}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ==========================================================================
   Composición
   ========================================================================== */

export function PageHeader({ eyebrow, title, subtitle, actions, className = "" }: {
  eyebrow?: string; title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; className?: string;
}) {
  return (
    <header className={["flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6 mb-7 sm:mb-9", className].filter(Boolean).join(" ")}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle mt-2.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </header>
  );
}

export function SectionHeader({ title, subtitle, action, className = "" }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={["flex items-start justify-between gap-3", className].filter(Boolean).join(" ")}>
      <div className="min-w-0">
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="section-subtitle mt-1">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Notice({ children, tone = "success", className = "", action }: { children: React.ReactNode; tone?: "success" | "error" | "info" | "warning"; className?: string; action?: React.ReactNode }) {
  const icon: Record<string, IconName> = { success: "check", error: "alert", info: "info", warning: "info" };
  return (
    <div className={["notice fade-in", `notice-${tone}`, className].filter(Boolean).join(" ")} role="status">
      <span className="notice-icon"><Icon name={icon[tone]} size={14} strokeWidth={2} /></span>
      <div className="flex-1 min-w-0 pt-[3px] leading-snug">{children}</div>
      {action && <div className="shrink-0 flex gap-2">{action}</div>}
    </div>
  );
}

export function TaskCheck({ checked, onToggle, className = "" }: { checked: boolean; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
      className={["task-check", className].filter(Boolean).join(" ")}
      aria-label={checked ? "Marcar como pendiente" : "Marcar como completada"}
    >
      <Icon name="check" size={13} strokeWidth={2.6} />
    </button>
  );
}

export function ProgressRing({ value, size = 64, stroke = 5, color = "var(--color-success)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-divider)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={c} strokeDashoffset={c - (c * Math.max(0, Math.min(100, value))) / 100} strokeLinecap="round" style={{ transition: "stroke-dashoffset .9s cubic-bezier(.22,1,.36,1)" }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </div>
  );
}

export function Dialog({ open, onClose, children, className = "" }: { open: boolean; onClose: () => void; children: React.ReactNode; className?: string }) {
  const hydrated = useHydrated();
  if (!open) return null;
  const content = (
    <>
      <div className="fixed inset-0 z-[60] dialog-backdrop fade-in" onClick={onClose} />
      <div
        className={[
          "fixed z-[70] dialog-panel overflow-y-auto overscroll-contain",
          "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[22px] sheet-up",
          "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[calc(100%-2rem)] sm:max-w-lg sm:max-h-[90dvh] sm:rounded-[20px]",
          className,
        ].filter(Boolean).join(" ")}
        role="dialog" aria-modal="true"
      >
        <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-[var(--color-border-strong)]" aria-hidden="true" />
        <button onClick={onClose} className="icon-btn icon-btn-sm sticky top-3 float-right mr-3 mt-3 sm:mt-4 sm:mr-4 z-10 bg-[var(--color-surface-elev)]" aria-label="Cerrar">
          <Icon name="x" size={16} />
        </button>
        <div className="px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-8">{children}</div>
      </div>
    </>
  );
  // Se monta en <body> para quedar siempre por encima de la navegación y de cualquier contenedor animado.
  return hydrated ? createPortal(content, document.body) : content;
}

export function Toast({ message, type = "success", onClose }: { message: string; type?: "success" | "error" | "info"; onClose: () => void }) {
  const icon: Record<string, IconName> = { success: "check", error: "alert", info: "info" };
  return (
    <div className={["notice slide-up shadow-[var(--color-shadow-lg)] min-w-[260px] max-w-[360px]", `notice-${type}`].join(" ")}>
      <span className="notice-icon"><Icon name={icon[type]} size={14} strokeWidth={2} /></span>
      <p className="text-[13.5px] font-medium leading-snug flex-1 pt-[3px]">{message}</p>
      <button onClick={onClose} className="icon-btn icon-btn-sm -mr-1 -mt-0.5" aria-label="Cerrar aviso"><Icon name="x" size={14} /></button>
    </div>
  );
}

export function EmptyState({ title, subtitle, icon, action, actionLabel }: { title: string; subtitle: string; icon: string; action?: () => void; actionLabel?: string }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="empty-illustration"><Icon path={icon} size={24} strokeWidth={1.5} /></div>
      <h3 className="font-display text-[19px] font-[450] tracking-[-0.01em] text-[var(--color-text)]">{title}</h3>
      <p className="text-[var(--color-text-secondary)] mt-1.5 max-w-xs leading-relaxed text-[13px]">{subtitle}</p>
      {action && actionLabel && (<Button onClick={action} className="mt-6"><Icon name="plus" size={16} />{actionLabel}</Button>)}
    </div>
  );
}

export function Avatar({ src, size = "w-8 h-8", fallback, className = "" }: { src?: string; size?: string; fallback?: string; className?: string }) {
  return (
    <div className={["relative shrink-0", className].filter(Boolean).join(" ")}>
      {src ? (
        <Image src={src} alt="" width={40} height={40} unoptimized className={`${size} rounded-full object-cover ring-1 ring-[var(--color-border)]`} />
      ) : (
        <div className={`${size} rounded-full bg-[var(--color-clay-light)] text-[var(--color-clay-ink)] flex items-center justify-center font-display font-medium ring-1 ring-[var(--color-border)]`}>{fallback || "?"}</div>
      )}
    </div>
  );
}

function toneFor(color: string): { wrap: string; icon: string } {
  if (color.includes("accent")) return { wrap: "bg-[var(--color-slate-light)]", icon: "text-[var(--color-slate)]" };
  if (color.includes("success")) return { wrap: "bg-[var(--color-success-light)]", icon: "text-[var(--color-success-ink)]" };
  if (color.includes("alert")) return { wrap: "bg-[var(--color-alert-light)]", icon: "text-[var(--color-alert-ink)]" };
  if (color.includes("warning") || color.includes("clay")) return { wrap: "bg-[var(--color-clay-light)]", icon: "text-[var(--color-clay-ink)]" };
  return { wrap: "bg-[var(--color-surface-muted)]", icon: "text-[var(--color-text-secondary)]" };
}

/** Indicador individual: etiqueta, cifra editorial e icono en tono funcional. */
export function StatBadge({ label, value, icon, color, hint, bare = false }: { label: string; value: string | number; icon: string; color: string; hint?: string; bare?: boolean }) {
  const tone = toneFor(color);
  return (
    <div className={[bare ? "" : "card p-5", "flex flex-col gap-4 min-w-0"].filter(Boolean).join(" ")}>
      <div className="flex items-center justify-between gap-2">
        <p className="kicker truncate">{label}</p>
        <span className={`w-7 h-7 rounded-lg ${tone.wrap} ${tone.icon} flex items-center justify-center shrink-0`}>
          <Icon path={icon} size={14} strokeWidth={2} />
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <p className="stat-value text-[34px] sm:text-[40px] text-[var(--color-text)]">{value}</p>
        {hint && <span className="text-[12px] text-[var(--color-text-muted)] truncate">{hint}</span>}
      </div>
    </div>
  );
}

/** Varios indicadores en una sola superficie, separados por líneas finas. */
export function StatStrip({ items, className = "" }: { items: { label: string; value: string | number; icon: string; color: string; hint?: string }[]; className?: string }) {
  return (
    <div className={["card stat-strip overflow-hidden", className].filter(Boolean).join(" ")}>
      {items.map((it) => (<StatBadge key={it.label} {...it} bare />))}
    </div>
  );
}
