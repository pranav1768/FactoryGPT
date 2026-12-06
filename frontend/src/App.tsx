import { useCallback, useEffect, useMemo, useState } from "react";
import { PanelLeft, Search, X } from "lucide-react";
import {
  AnimatedSidebar,
  AnimatedSidebarClose,
  AnimatedSidebarContent,
  AnimatedSidebarFooter,
  AnimatedSidebarGroup,
  AnimatedSidebarGroupContent,
  AnimatedSidebarGroupLabel,
  AnimatedSidebarHeader,
  AnimatedSidebarInset,
  AnimatedSidebarMenu,
  AnimatedSidebarMenuButton,
  AnimatedSidebarMenuItem,
  AnimatedSidebarProvider,
  AnimatedSidebarRail,
  AnimatedSidebarTrigger,
} from "@/components/ui/animated-sidebar";
import {
  MILESTONE_1_ITEMS,
  SidebarSystemFooter,
  type MilestonePageId,
} from "@/components/Sidebar";
import { DashboardPage } from "@/pages/DashboardPage";
import { DocumentProcessingPage } from "@/pages/DocumentProcessingPage";
import { DocumentsPage } from "@/pages/DocumentsPage";
import { fetchDashboard, fetchDocuments } from "@/services/api";
import { cn } from "@/lib/utils";
import type { DashboardOverview, DocumentRecord } from "@/types/factorygpt";

function parseLocation(): { page: MilestonePageId; docId: string | null } {
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  const queryDocId = params.get("docId");

  if (path.startsWith("/documents")) {
    return { page: "documents", docId: queryDocId };
  }
  if (path.startsWith("/processing")) {
    const parts = path.split("/").filter(Boolean);
    return { page: "processing", docId: parts[1] ?? queryDocId };
  }
  return { page: "dashboard", docId: queryDocId };
}

function FactoryMark() {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-lg bg-linear-to-br from-[#0e6b7e] to-[#094754] text-white shadow-xs ring-1 ring-white/15"
    >
      <svg viewBox="0 0 20 20" className="size-4.5" fill="none">
        <path
          d="M5 15V5h9M5 10h6.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14.5" cy="13.5" r="2.1" fill="#f59e0b" />
      </svg>
    </span>
  );
}

export function App() {
  const initial = useMemo(() => parseLocation(), []);
  const [activePage, setActivePage] = useState<MilestonePageId>(initial.page);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(
    initial.docId,
  );
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [docSearchQuery, setDocSearchQuery] = useState("");

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, docs] = await Promise.all([
        fetchDashboard(),
        fetchDocuments(),
      ]);
      setOverview(ov);
      setDocuments(docs);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to communicate with FactoryGPT backend API.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseLocation();
      setActivePage(next.page);
      if (next.docId) setSelectedDocId(next.docId);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTo = useCallback(
    (page: MilestonePageId, docId?: string | null) => {
      setActivePage(page);
      if (docId !== undefined) {
        setSelectedDocId(docId);
      }
      const targetUrl =
        page === "dashboard"
          ? "/"
          : page === "documents"
            ? "/documents"
            : docId
              ? `/processing/${encodeURIComponent(docId)}`
              : "/processing";

      if (window.location.pathname !== targetUrl) {
        window.history.pushState({}, "", targetUrl);
      }
    },
    [],
  );

  const handleOpenProcessing = useCallback(
    (doc: DocumentRecord) => {
      navigateTo("processing", doc.id);
    },
    [navigateTo],
  );

  const activeLabel =
    MILESTONE_1_ITEMS.find((item) => item.id === activePage)?.label ??
    "Dashboard";

  const cfg = overview?.health.config;
  const backendReady = overview?.health.status === "ok";

  return (
    <AnimatedSidebarProvider className="h-screen min-h-0 w-full overflow-hidden bg-background text-foreground">
      <AnimatedSidebar
        ariaLabel="FactoryGPT navigation"
        collapsible="icon"
        className="fg-sidebar-surface min-h-0"
        panelClassName="fg-sidebar-surface h-full border-sidebar-border"
      >
        <AnimatedSidebarHeader className="border-b border-sidebar-border p-3 pb-2.5">
          <div className="flex min-h-10 items-center gap-2.5 overflow-hidden px-1">
            <FactoryMark />
            <div className="min-w-0 flex-1 group-data-[state=collapsed]/sidebar:hidden">
              <div className="truncate text-[14px] font-semibold tracking-tight text-white">
                FactoryGPT
              </div>
              <div className="truncate text-[11px] text-[#8b949e]">
                Industrial Knowledge Assistant
              </div>
            </div>
            <AnimatedSidebarClose className="ml-auto size-8 text-[#8b949e] hover:bg-[#20262f] hover:text-white md:hidden">
              <X aria-hidden="true" className="size-4" />
            </AnimatedSidebarClose>
          </div>
        </AnimatedSidebarHeader>

        <AnimatedSidebarContent className="px-2 pt-2">
          <AnimatedSidebarGroup>
            <AnimatedSidebarGroupLabel>Navigation</AnimatedSidebarGroupLabel>
            <AnimatedSidebarGroupContent>
              <AnimatedSidebarMenu>
                {MILESTONE_1_ITEMS.map(({ id, label, icon: Icon }) => {
                  const isActive = activePage === id;
                  const badge =
                    id === "documents" && documents.length > 0 ? (
                      <span className="rounded-md bg-[#262d37] px-1.5 py-px font-mono text-[11px] tabular-nums text-[#dce2e8]">
                        {documents.length}
                      </span>
                    ) : undefined;

                  return (
                    <AnimatedSidebarMenuItem key={id}>
                      <AnimatedSidebarMenuButton
                        isActive={isActive}
                        badge={badge}
                        icon={
                          <Icon
                            className={cn(
                              "size-4 transition-colors",
                              isActive ? "text-teal-400" : "text-[#8b949e]",
                            )}
                          />
                        }
                        onSelect={() => navigateTo(id)}
                      >
                        {label}
                      </AnimatedSidebarMenuButton>
                    </AnimatedSidebarMenuItem>
                  );
                })}
              </AnimatedSidebarMenu>
            </AnimatedSidebarGroupContent>
          </AnimatedSidebarGroup>
        </AnimatedSidebarContent>

        <AnimatedSidebarFooter className="gap-2 border-sidebar-border p-3">
          <div className="group-data-[state=collapsed]/sidebar:hidden">
            <SidebarSystemFooter
              health={overview?.health ?? null}
              healthError={error}
            />
          </div>

          <div className="flex items-center justify-between gap-2 px-1">
            <span className="font-mono text-[11px] text-[#8b949e] group-data-[state=collapsed]/sidebar:hidden">
              Milestone 1
            </span>
            <span
              title={
                backendReady
                  ? "Ingestion Backend Connected"
                  : "Checking / Degraded"
              }
              className="mx-auto hidden items-center justify-center group-data-[state=collapsed]/sidebar:flex"
            >
              <span
                className={cn(
                  "size-2 rounded-full",
                  error
                    ? "bg-red-400"
                    : backendReady
                      ? "bg-emerald-400"
                      : "bg-amber-400",
                )}
              />
            </span>
          </div>
        </AnimatedSidebarFooter>

        <AnimatedSidebarRail />
      </AnimatedSidebar>

      <AnimatedSidebarInset className="h-screen min-h-0 overflow-hidden bg-background">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4 md:px-6">
          <AnimatedSidebarTrigger className="size-8 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <PanelLeft aria-hidden="true" className="size-4" />
          </AnimatedSidebarTrigger>
          <div className="h-4 w-px bg-border" />
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <li className="hidden truncate font-medium text-muted-foreground sm:block">
                FactoryGPT
              </li>
              <li
                aria-hidden="true"
                className="hidden text-muted-foreground/50 sm:block"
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
            {activePage === "documents" && (
              <label className="group relative hidden items-center sm:flex">
                <span className="sr-only">Search documents</span>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 size-3.75 text-muted-foreground"
                />
                <input
                  type="search"
                  value={docSearchQuery}
                  onChange={(e) => setDocSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && docSearchQuery) {
                      e.stopPropagation();
                      setDocSearchQuery("");
                    }
                  }}
                  placeholder="Search documents..."
                  className="h-8 w-55 rounded-lg border border-border bg-background pl-8 pr-3 text-[13px] text-foreground outline-none transition-[border-color,box-shadow,width] duration-150 placeholder:text-muted-foreground focus:w-65 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
                />
              </label>
            )}
          </div>
        </header>

        <div className="@container/main min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-7">
            {activePage === "dashboard" && (
              <DashboardPage
                overview={overview}
                loading={loading}
                error={error}
                onRefresh={() => void refreshData()}
                onNavigate={(page) => navigateTo(page)}
                onOpenProcessing={handleOpenProcessing}
              />
            )}

            {activePage === "documents" && (
              <DocumentsPage
                documents={documents}
                maxSizeMB={cfg?.max_file_size_mb ?? 50}
                loading={loading}
                error={error}
                searchQuery={docSearchQuery}
                onRefresh={() => void refreshData()}
                onDocumentUploaded={(doc) => {
                  setSelectedDocId(doc.id);
                  void refreshData();
                }}
                onOpenProcessing={handleOpenProcessing}
              />
            )}

            {activePage === "processing" && (
              <DocumentProcessingPage
                documents={documents}
                selectedDocId={selectedDocId}
                defaultChunkSize={cfg?.default_chunk_size ?? 500}
                defaultChunkOverlap={cfg?.default_chunk_overlap ?? 50}
                onSelectDocId={(id) => {
                  setSelectedDocId(id);
                  const target = `/processing/${encodeURIComponent(id)}`;
                  if (window.location.pathname !== target) {
                    window.history.replaceState({}, "", target);
                  }
                }}
                onBackToDashboard={() => navigateTo("dashboard")}
                onBackToDocuments={() => navigateTo("documents")}
                onPipelineMutated={() => void refreshData()}
              />
            )}
          </div>
        </div>
      </AnimatedSidebarInset>
    </AnimatedSidebarProvider>
  );
}

export default App;
