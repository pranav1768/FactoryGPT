import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  sublabel?: string;
  badge?: ReactNode;
  icon?: ReactNode;
  searchText?: string;
  disabled?: boolean;
}

export interface SelectDropdownProps<T extends string = string> {
  id?: string;
  ariaLabel?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  leadingIcon?: ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  labelClassName?: string;
  className?: string;
  menuClassName?: string;
}

export function SelectDropdown<T extends string = string>({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  placeholder = "Select an option",
  leadingIcon,
  searchable,
  searchPlaceholder = "Filter options...",
  disabled = false,
  size = "md",
  labelClassName,
  className,
  menuClassName,
}: SelectDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    placeAbove: boolean;
  }>({ top: 0, left: 0, width: 240, maxHeight: 280, placeAbove: false });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion() ?? false;

  const showSearch = searchable ?? options.length > 6;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const haystack = `${opt.label} ${opt.sublabel ?? ""} ${opt.searchText ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [options, query]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const placeAbove = spaceBelow < 220 && spaceAbove > spaceBelow;
    const availableHeight = placeAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(160, Math.min(320, availableHeight - 8));

    setCoords({
      top: placeAbove ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 220) - 8)),
      width: rect.width,
      maxHeight,
      placeAbove,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const selectedIdx = filteredOptions.findIndex((o) => o.value === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);

    const frame = requestAnimationFrame(() => {
      if (showSearch) {
        searchRef.current?.focus();
      }
    });

    const handleReposition = () => updatePosition();
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open, updatePosition, showSearch, filteredOptions, value]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const selectValue = (next: T) => {
    onChange(next);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: ReactKeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length === 0 ? -1 : (prev + 1) % filteredOptions.length,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length === 0
          ? -1
          : (prev - 1 + filteredOptions.length) % filteredOptions.length,
      );
      return;
    }

    if (event.key === "Enter" && activeIndex >= 0) {
      const target = filteredOptions[activeIndex];
      if (target && !target.disabled) {
        event.preventDefault();
        selectValue(target.value);
      }
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        className={cn(
          "group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-border bg-card text-left transition-all outline-none",
          "shadow-[0_1px_2px_rgba(20,24,29,0.04)] hover:border-[#b9c2ca] hover:bg-muted/35",
          "focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15",
          open && "border-primary ring-3 ring-primary/15",
          disabled && "cursor-not-allowed opacity-60",
          size === "sm" ? "h-9 px-3 text-xs" : "min-h-10 px-3.5 py-2 text-[13px]",
          className,
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          {(selectedOption?.icon ?? leadingIcon) && (
            <span className="shrink-0 text-primary">
              {selectedOption?.icon ?? leadingIcon}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate font-normal text-foreground", labelClassName)}>
              {selectedOption ? selectedOption.label : placeholder}
            </span>
            {selectedOption?.sublabel && (
              <span className="block truncate font-mono text-[11px] font-normal text-muted-foreground">
                {selectedOption.sublabel}
              </span>
            )}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {selectedOption?.badge}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-150 group-hover:text-foreground",
              open && "rotate-180 text-primary",
            )}
          />
        </span>
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                role="listbox"
                aria-label={ariaLabel || placeholder}
                onKeyDown={handleKeyDown}
                initial={
                  reduce
                    ? { opacity: 0 }
                    : { opacity: 0, y: coords.placeAbove ? 4 : -4, scale: 0.985 }
                }
                animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduce
                    ? { opacity: 0 }
                    : { opacity: 0, y: coords.placeAbove ? 4 : -4, scale: 0.985 }
                }
                transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
                style={{
                  position: "fixed",
                  top: coords.placeAbove ? undefined : coords.top,
                  bottom: coords.placeAbove
                    ? window.innerHeight - coords.top
                    : undefined,
                  left: coords.left,
                  minWidth: Math.max(coords.width, 220),
                  maxWidth: "min(92vw, 640px)",
                  zIndex: 70,
                }}
                className={cn(
                  "overflow-hidden rounded-2xl border border-border bg-card/98 p-1.5 shadow-xl ring-1 ring-[#14181d]/5 backdrop-blur-sm",
                  menuClassName,
                )}
              >
                {showSearch && (
                  <div className="mb-1.5 border-b border-border/80 px-1 pb-1.5">
                    <label className="relative flex items-center">
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
                      />
                      <input
                        ref={searchRef}
                        type="text"
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setActiveIndex(0);
                        }}
                        placeholder={searchPlaceholder}
                        className="h-8 w-full rounded-xl border border-border bg-muted/40 pr-3 pl-8 text-xs font-normal text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:bg-card"
                      />
                    </label>
                  </div>
                )}

                <div
                  style={{ maxHeight: coords.maxHeight }}
                  className="space-y-0.5 overflow-y-auto pr-0.5"
                >
                  {filteredOptions.length === 0 ? (
                    <div className="px-3 py-5 text-center text-xs text-muted-foreground">
                      No matching options
                    </div>
                  ) : (
                    filteredOptions.map((opt, idx) => {
                      const isSelected = opt.value === value;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={opt.disabled}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => !opt.disabled && selectValue(opt.value)}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors outline-none",
                            isSelected
                              ? "bg-accent text-foreground ring-1 ring-primary/25"
                              : isActive
                                ? "bg-muted/75 text-foreground"
                                : "text-foreground hover:bg-muted/60",
                            opt.disabled && "cursor-not-allowed opacity-45",
                          )}
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-2.5">
                            {opt.icon && (
                              <span
                                className={cn(
                                  "shrink-0",
                                  isSelected
                                    ? "text-primary"
                                    : "text-muted-foreground",
                                )}
                              >
                                {opt.icon}
                              </span>
                            )}
                            <span className="min-w-0 flex-1">
                              <span className={cn("block truncate text-[13px] font-normal", labelClassName)}>
                                {opt.label}
                              </span>
                              {opt.sublabel && (
                                <span className="block truncate font-mono text-[11px] font-normal text-muted-foreground">
                                  {opt.sublabel}
                                </span>
                              )}
                            </span>
                          </span>

                          <span className="flex shrink-0 items-center gap-2">
                            {opt.badge}
                            <span className="flex size-4 items-center justify-center">
                              {isSelected && (
                                <Check
                                  aria-hidden="true"
                                  className="size-3.5 text-primary"
                                />
                              )}
                            </span>
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
