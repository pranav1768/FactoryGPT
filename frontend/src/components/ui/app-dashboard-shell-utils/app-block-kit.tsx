import {
  useCallback,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { cn } from "@/lib/utils";

export type AppBlockTheme = "auto" | "light" | "dark";

export const blockRoot =
  "@container relative flex w-full overflow-hidden bg-[var(--bjork-bg)] text-[var(--bjork-text)]";

export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--bjork-accent)] focus-visible:ring-offset-1";

export function useAppBlockTheme(theme: AppBlockTheme = "light"): {
  style: CSSProperties;
} {
  const style: CSSProperties =
    theme === "dark"
      ? { colorScheme: "dark" }
      : { colorScheme: "light" };
  return { style };
}

export function useBlockReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(1200);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setWidth(entry.contentRect.width);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

export function useAnnouncer() {
  const [message, setMessage] = useState("");
  const announce = useCallback((msg: string) => {
    setMessage(msg);
  }, []);
  const region = (
    <span className="sr-only" aria-live="polite" aria-atomic="true">
      {message}
    </span>
  );
  return { announce, region };
}

export interface BlockButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
}

export function BlockButton({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: BlockButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[9px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-[12.5px]" : "h-9 px-3.5 text-[13px]",
        variant === "primary" &&
          "bg-[var(--bjork-accent)] text-white hover:opacity-95",
        variant === "secondary" &&
          "border border-[color:var(--bjork-border)] bg-[var(--bjork-surface)] text-[color:var(--bjork-text)] shadow-[var(--bjork-shadow-soft)] hover:bg-[var(--bjork-surface-hover)]",
        variant === "ghost" &&
          "text-[color:var(--bjork-text-medium)] hover:bg-[var(--bjork-surface-hover)]",
        focusRing,
        className,
      )}
      {...props}
    />
  );
}

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: "sm" | "md";
  pressed?: boolean;
}

export function IconButton({
  label,
  size = "md",
  pressed,
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center rounded-[9px] text-[color:var(--bjork-text-muted)] transition-colors hover:bg-[var(--bjork-surface-hover)] hover:text-[color:var(--bjork-text)] disabled:cursor-not-allowed disabled:opacity-40 [&>svg]:size-4",
        size === "sm" ? "size-7" : "size-8",
        focusRing,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function InitialsAvatar({
  name,
  size = 28,
}: {
  name: string;
  size?: number;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--bjork-accent-soft)] text-[11px] font-semibold text-[color:var(--blk-accent-ink)]"
    >
      {initials || "FG"}
    </span>
  );
}

export function Kbd({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border border-[color:var(--bjork-border)] bg-[var(--bjork-panel)] px-1 font-mono text-[10.5px] text-[color:var(--bjork-text-soft)]",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function BlockDrawer({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="relative z-10 flex h-full w-65 flex-col bg-sidebar text-sidebar-foreground shadow-xl"
      >
        {children}
      </div>
    </div>
  );
}
