import {
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SVGProps,
} from "react";
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";
import {
  BlockDrawer,
  IconButton,
  Kbd,
  blockRoot,
  focusRing,
  useAnnouncer,
  useAppBlockTheme,
  useElementWidth,
  type AppBlockTheme,
} from "@/components/ui/app-dashboard-shell-utils/app-block-kit";
import { cn } from "@/lib/utils";

/**
 * Integrated & customized from 21st.dev MCP component:
 * Dashboard Shell [id: 43212] by isaiahbjork (@bjork-ui)
 * Adapted for FactoryGPT Milestone 1 with dark navy/slate industrial sidebar,
 * collapsible desktop rail + narrow drawer, breadcrumb header, and search slot.
 */

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  badge?: string;
}

export interface DashboardNavGroup {
  label?: string;
  items: DashboardNavItem[];
}

export interface AppDashboardShellProps {
  workspace: { name: string; subtitle: string };
  nav: DashboardNavGroup[];
  activeId: string;
  onNavigate: (id: string) => void;
  sidebarFooter?: ReactNode;
  headerActions?: ReactNode;
  searchPlaceholder?: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  defaultCollapsed?: boolean;
  theme?: AppBlockTheme;
  className?: string;
  children: ReactNode;
}

const DRAWER_BELOW = 820;

export function AppDashboardShell({
  workspace,
  nav,
  activeId,
  onNavigate,
  sidebarFooter,
  headerActions,
  searchPlaceholder,
  searchQuery,
  onSearchChange,
  defaultCollapsed = false,
  theme = "light",
  className,
  children,
}: AppDashboardShellProps) {
  const { style } = useAppBlockTheme(theme);
  const rootRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(rootRef);
  const narrow = width > 0 && width < DRAWER_BELOW;

  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const { region } = useAnnouncer();

  const activeLabel =
    nav.flatMap((g) => g.items).find((i) => i.id === activeId)?.label ??
    "Dashboard";

  const navigate = (id: string) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  const onRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (
      !onSearchChange ||
      event.key !== "/" ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    ) {
      return;
    }
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable=true]")) {
      return;
    }
    event.preventDefault();
    searchRef.current?.focus();
  };

  const sidebar = (mode: "rail" | "drawer") => (
    <SidebarContent
      mode={mode}
      collapsed={mode === "rail" && collapsed}
      workspace={workspace}
      nav={nav}
      activeId={activeId}
      onNavigate={navigate}
      onToggleCollapsed={() => setCollapsed((v) => !v)}
      onClose={() => setDrawerOpen(false)}
      footer={sidebarFooter}
    />
  );

  return (
    <div
      ref={rootRef}
      className={cn(blockRoot, "h-screen w-full", className)}
      style={style}
      onKeyDown={onRootKeyDown}
    >
      {!narrow && (
        <aside
          aria-label="Primary Navigation"
          className={cn(
            "relative z-20 flex h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out motion-reduce:transition-none",
            collapsed ? "w-17" : "w-63",
          )}
        >
          {sidebar("rail")}
        </aside>
      )}

      <div
        className="flex min-w-0 flex-1 flex-col bg-background"
        inert={narrow && drawerOpen ? true : undefined}
      >
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4 @3xl:px-6">
          {narrow && (
            <IconButton
              label="Open navigation"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
            >
              <Menu />
            </IconButton>
          )}
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <li className="hidden truncate font-medium text-muted-foreground @md:block">
                {workspace.name}
              </li>
              <li
                aria-hidden="true"
                className="hidden text-muted-foreground/50 @md:block"
              >
                /
              </li>
              <li
                aria-current="page"
                className="truncate font-semibold text-foreground"
              >
                {activeLabel}
              </li>
            </ol>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {onSearchChange && (
              <label className="group relative hidden items-center @xl:flex">
                <span className="sr-only">
                  {searchPlaceholder ?? "Search"}
                </span>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 size-3.75 text-muted-foreground"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={searchQuery ?? ""}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && searchQuery) {
                      e.stopPropagation();
                      onSearchChange("");
                    }
                  }}
                  placeholder={searchPlaceholder ?? "Search..."}
                  className="h-8 w-55 rounded-lg border border-border bg-background pl-8 pr-8 text-[13px] text-foreground outline-none transition-[border-color,box-shadow,width] duration-150 placeholder:text-muted-foreground focus:w-65 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
                />
                <Kbd className="pointer-events-none absolute right-2 group-focus-within:opacity-0">
                  /
                </Kbd>
              </label>
            )}
            {headerActions}
          </div>
        </header>

        <main className="@container/main min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 @3xl:px-8 @3xl:py-7">
            {children}
          </div>
        </main>
      </div>

      {narrow && (
        <BlockDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          label="Navigation"
        >
          {sidebar("drawer")}
        </BlockDrawer>
      )}
      {region}
    </div>
  );
}

function SidebarContent({
  mode,
  collapsed,
  workspace,
  nav,
  activeId,
  onNavigate,
  onToggleCollapsed,
  onClose,
  footer,
}: {
  mode: "rail" | "drawer";
  collapsed: boolean;
  workspace: { name: string; subtitle: string };
  nav: DashboardNavGroup[];
  activeId: string;
  onNavigate: (id: string) => void;
  onToggleCollapsed: () => void;
  onClose: () => void;
  footer?: ReactNode;
}) {
  return (
    <>
      <div
        className={cn(
          "flex h-14 shrink-0 items-center gap-2.5 border-b border-sidebar-border",
          collapsed ? "justify-center px-2" : "px-4",
        )}
      >
        <div
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2.5",
            collapsed && "flex-none",
          )}
          title={collapsed ? workspace.name : undefined}
        >
          <WorkspaceMark />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold tracking-tight text-white">
                {workspace.name}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {workspace.subtitle}
              </div>
            </div>
          )}
        </div>
        {mode === "drawer" && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={onClose}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-sidebar-accent hover:text-white"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <nav
        aria-label="Main"
        className={cn(
          "hide-scrollbar flex-1 overflow-y-auto py-4",
          collapsed ? "px-2" : "px-3",
        )}
      >
        {nav.map((group, gi) => (
          <div key={group.label ?? gi} className={cn(gi > 0 && "mt-5")}>
            {group.label &&
              (collapsed ? (
                <div
                  aria-hidden="true"
                  className="mx-auto mb-2 h-px w-6 bg-sidebar-border"
                />
              ) : (
                <h2 className="mb-2 px-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-slate-400">
                  {group.label}
                </h2>
              ))}
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => {
                const isActive = item.id === activeId;
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg text-[13.5px] transition-colors duration-150",
                        collapsed ? "justify-center px-0" : "px-2.5",
                        isActive
                          ? "bg-slate-800 font-medium text-white shadow-xs ring-1 ring-slate-700"
                          : "text-slate-300 hover:bg-slate-800/70 hover:text-white",
                        focusRing,
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-3 top-2 h-5 w-0.75 rounded-r-full bg-blue-500"
                        />
                      )}
                      <Icon
                        aria-hidden="true"
                        className={cn(
                          "size-4.25 shrink-0",
                          isActive
                            ? "text-blue-400"
                            : "text-slate-400 group-hover:text-slate-200",
                        )}
                      />
                      {collapsed ? (
                        <span className="sr-only">{item.label}</span>
                      ) : (
                        <>
                          <span className="min-w-0 flex-1 truncate text-left">
                            {item.label}
                          </span>
                          {item.badge && (
                            <span className="rounded-md bg-slate-700/80 px-1.5 py-px font-mono text-[11px] tabular-nums text-slate-200">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className={cn(
          "shrink-0 border-t border-sidebar-border p-3",
          collapsed && "px-2",
        )}
      >
        {!collapsed && footer}
        <div
          className={cn(
            "flex items-center",
            collapsed ? "justify-center" : "justify-between pt-2",
          )}
        >
          {!collapsed && (
            <span className="font-mono text-[11px] text-slate-400">
              Milestone 1
            </span>
          )}
          {mode === "rail" && (
            <button
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={onToggleCollapsed}
              aria-expanded={!collapsed}
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function WorkspaceMark() {
  return (
    <span
      aria-hidden="true"
      className="relative grid size-8 shrink-0 place-items-center rounded-lg bg-blue-600 text-white shadow-xs"
    >
      <svg viewBox="0 0 20 20" className="size-4.5" fill="none">
        <path
          d="M5 15V5h9M5 10h6.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14.5" cy="13.5" r="2" fill="currentColor" />
      </svg>
    </span>
  );
}

export default AppDashboardShell;
