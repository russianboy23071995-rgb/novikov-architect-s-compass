import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Box,
  FilePlus2,
  FileText,
  FolderKanban,
  FolderOpen,
  FolderSearch,
  History,
  MoreHorizontal,
  Search,
  Settings,
  Trash2,
  UserRound,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  desktopBridge,
  type DesktopRecentFile,
  type DesktopStartChoice,
} from "@/interop/desktop/bridge";
import { queryRecoveryProjects } from "@/application/project-files/recovery-catalog";
import { browserRecoveryCatalog } from "@/interop/project-file/recovery-storage";
import { BrandMark } from "@/components/cad/BrandMark";
import {
  filterRecent,
  openedAtText,
  projectFolder,
  projectTitle,
  shortFolder,
  stepSelection,
} from "./client-list";

type Section = "projects" | "account" | "settings";

/** The window buttons of the system sit top right over the page; this strip leaves them room. */
const TITLE_BAR = "h-10 shrink-0 [-webkit-app-region:drag]";
const NO_DRAG = "[-webkit-app-region:no-drag]";

/**
 * Client (docs/CLIENT.md, CL2): the start window after the logo. Projects are opened, created or
 * imported here; only then the program window starts. Account and settings have their place for
 * later. In the browser there is no file list; „Neues Projekt“ opens the workspace.
 */
export function ClientWindow() {
  const [bridge] = useState(desktopBridge);
  const navigate = useNavigate();
  const [section, setSection] = useState<Section>("projects");
  const [recent, setRecent] = useState<DesktopRecentFile[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [recoveryCount, setRecoveryCount] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const desktop = !!bridge?.client;

  // In the program the page lies on the window's frosted glass (no white page behind it).
  useEffect(() => {
    if (!desktop) return;
    document.documentElement.classList.add("client-window");
    return () => document.documentElement.classList.remove("client-window");
  }, [desktop]);

  const refresh = useCallback(async () => {
    const result = await bridge?.files.recent();
    if (result?.ok) setRecent(result.value);
  }, [bridge]);
  useEffect(() => {
    void refresh();
    let active = true;
    void queryRecoveryProjects(browserRecoveryCatalog).then(
      (result) => active && setRecoveryCount(result.projects.length),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [refresh]);

  const shown = useMemo(() => filterRecent(recent, query), [recent, query]);
  const selectedIndex = shown.findIndex((f) => f.path === selected);

  const choose = async (choice: DesktopStartChoice, label: string) => {
    if (busy) return;
    if (!bridge?.client) {
      if (choice.kind === "new") void navigate({ to: "/" });
      return;
    }
    setError("");
    setBusy(label);
    const result = await bridge.client.choose(choice);
    // On success the program window takes over and this window closes.
    if (!result.ok) {
      setError(result.error);
      setBusy(null);
    }
  };
  const openFile = (file: DesktopRecentFile) => {
    if (file.exists === false) {
      setError(`„${projectTitle(file)}“ wurde nicht gefunden. Sie wurde verschoben oder gelöscht.`);
      return;
    }
    void choose({ kind: "file", path: file.path }, `„${projectTitle(file)}“ wird geöffnet …`);
  };
  const pickFile = async () => {
    if (!bridge?.client || busy) return;
    setError("");
    const result = await bridge.client.pick();
    if (!result.ok) setError(result.error);
    else if (result.value)
      void choose({ kind: "file", path: result.value }, "Projekt wird geöffnet …");
  };
  const forget = async (file: DesktopRecentFile) => {
    await bridge?.client?.forget(file.path);
    if (selected === file.path) setSelected(null);
    void refresh();
  };

  const onListKey = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = stepSelection(selectedIndex, shown.length, event.key === "ArrowDown" ? 1 : -1);
      setSelected(shown[next]?.path ?? null);
    } else if (event.key === "Enter" && shown[selectedIndex]) {
      event.preventDefault();
      openFile(shown[selectedIndex]);
    }
  };

  return (
    <div className="client-backdrop flex h-screen w-screen select-none overflow-hidden text-foreground">
      {/* Navigation */}
      <aside className="flex w-[216px] shrink-0 flex-col p-3 pr-0">
        <div className="glass-panel-strong flex min-h-0 flex-1 flex-col rounded-2xl">
          <div className={cn(TITLE_BAR, "h-auto px-4 pb-5 pt-5")}>
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl border border-[rgb(14_40_60/9%)] bg-white shadow-sm">
                <BrandMark size={20} />
              </span>
              <span className="leading-tight">
                <span className="block text-[13px] font-semibold tracking-[0.06em]">NOVIKOV</span>
                <span className="block text-[10px] tracking-[0.18em] text-muted-foreground">
                  CAD · BIM
                </span>
              </span>
            </div>
          </div>
          <nav aria-label="Client" className="flex flex-col gap-0.5 px-2">
            <NavItem
              icon={<FolderKanban />}
              label="Projekte"
              active={section === "projects"}
              onClick={() => setSection("projects")}
            />
            <NavItem
              icon={<UserRound />}
              label="Konto"
              active={section === "account"}
              onClick={() => setSection("account")}
            />
            <NavItem
              icon={<Settings />}
              label="Einstellungen"
              active={section === "settings"}
              onClick={() => setSection("settings")}
            />
          </nav>
          <p className="mt-auto px-4 pb-4 text-[10.5px] leading-snug text-muted-foreground/80">
            Lokal · ohne Anmeldung
            <br />
            Projekte bleiben auf diesem Rechner.
          </p>
        </div>
      </aside>

      {/* Content */}
      <main className="flex min-w-0 flex-1 flex-col">
        <div className={TITLE_BAR} />
        {section === "projects" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-4 px-6 pb-5">
            <header>
              <h1 className="text-[20px] font-semibold tracking-[-0.01em]">Projekte</h1>
              <p className="text-[12px] text-muted-foreground">
                Neu beginnen oder ein zuletzt verwendetes Projekt öffnen.
              </p>
            </header>

            <div
              className="grid gap-2.5"
              style={{
                gridTemplateColumns: `repeat(${recoveryCount > 0 ? 4 : 3}, minmax(0, 1fr))`,
              }}
            >
              <ActionTile
                icon={<FilePlus2 />}
                title="Neues Projekt"
                hint="Leeres Modell mit deiner Bemaßungsvorlage"
                primary
                disabled={!!busy}
                onClick={() => void choose({ kind: "new" }, "Neues Projekt wird angelegt …")}
              />
              <ActionTile
                icon={<FolderOpen />}
                title="Öffnen …"
                hint="Projektdatei (.json) wählen"
                disabled={!desktop || !!busy}
                onClick={() => void pickFile()}
              />
              <ActionTile
                icon={<Box />}
                title="IFC importieren …"
                hint="Modell aus einer IFC-Datei übernehmen"
                disabled={!desktop || !!busy}
                onClick={() => void choose({ kind: "ifc" }, "IFC-Import wird vorbereitet …")}
              />
              {recoveryCount > 0 && (
                <ActionTile
                  icon={<History />}
                  title="Wiederherstellen …"
                  hint={`${recoveryCount} lokale${recoveryCount === 1 ? "r" : ""} Sicherungsstand${recoveryCount === 1 ? "" : "e"}`}
                  disabled={!desktop || !!busy}
                  onClick={() =>
                    void choose({ kind: "recovery" }, "Wiederherstellung wird geöffnet …")
                  }
                />
              )}
            </div>

            <section
              aria-label="Zuletzt verwendet"
              className="glass-panel-strong flex min-h-0 flex-1 flex-col rounded-2xl"
            >
              <div className="flex items-center gap-3 border-b border-[rgb(14_40_60/7%)] px-4 py-2.5">
                <h2 className="text-[12.5px] font-semibold">Zuletzt verwendet</h2>
                <span className="text-[11px] text-muted-foreground">{shown.length}</span>
                <label className="ml-auto flex h-7 w-56 items-center gap-1.5 rounded-lg border border-[rgb(14_40_60/10%)] bg-white/70 px-2 text-muted-foreground focus-within:border-[var(--pikto-aktiv)]">
                  <Search className="size-3.5" aria-hidden="true" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Suchen"
                    aria-label="Projekte suchen"
                    className="min-w-0 flex-1 bg-transparent text-[12px] text-foreground outline-none placeholder:text-muted-foreground/70"
                  />
                </label>
              </div>
              <div
                role="listbox"
                aria-label="Zuletzt verwendete Projekte"
                tabIndex={0}
                onKeyDown={onListKey}
                className="min-h-0 flex-1 overflow-y-auto p-1.5 outline-none"
              >
                {shown.map((file) => (
                  <RecentRow
                    key={file.path}
                    file={file}
                    selected={file.path === selected}
                    onSelect={() => setSelected(file.path)}
                    onOpen={() => openFile(file)}
                    onShow={() => void bridge?.client?.showFile(file.path)}
                    onForget={() => void forget(file)}
                  />
                ))}
                {!shown.length && (
                  <p className="px-3 py-8 text-center text-[12px] text-muted-foreground">
                    {!desktop
                      ? "Die Liste der zuletzt verwendeten Projekte gibt es im Desktop-Programm."
                      : recent.length
                        ? "Kein Projekt passt zur Suche."
                        : "Noch keine Projekte geöffnet. Lege ein neues Projekt an oder öffne eine Projektdatei."}
                  </p>
                )}
              </div>
              <footer className="flex items-center gap-3 border-t border-[rgb(14_40_60/7%)] px-4 py-2.5">
                <span
                  role={error ? "alert" : "status"}
                  className={cn(
                    "min-w-0 flex-1 truncate text-[11px]",
                    error ? "text-red-700" : "text-muted-foreground",
                  )}
                >
                  {error || busy || "Doppelklick oder Enter öffnet das Projekt."}
                </span>
                <button
                  type="button"
                  disabled={selectedIndex < 0 || !!busy}
                  onClick={() => shown[selectedIndex] && openFile(shown[selectedIndex])}
                  className="h-8 rounded-lg bg-primary px-4 text-[12px] font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-35"
                >
                  Projekt öffnen
                </button>
              </footer>
            </section>
          </div>
        ) : (
          <Later section={section} />
        )}
      </main>
    </div>
  );
}

function NavItem(props: { icon: ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-current={props.active ? "page" : undefined}
      onClick={props.onClick}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-xl px-3 text-[12.5px] transition-colors [&_svg]:size-4",
        props.active
          ? "bg-white font-medium text-foreground shadow-sm [&_svg]:text-[var(--pikto-aktiv)]"
          : "text-muted-foreground hover:bg-white/60 hover:text-foreground",
      )}
    >
      {props.icon}
      {props.label}
    </button>
  );
}

function ActionTile(props: {
  icon: ReactNode;
  title: string;
  hint: string;
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      onClick={props.onClick}
      className={cn(
        "glass-panel group flex min-h-[92px] flex-col items-start gap-2 rounded-2xl p-3.5 text-left transition-all",
        "hover:-translate-y-px hover:bg-white/90 hover:shadow-md disabled:pointer-events-none disabled:opacity-45",
      )}
    >
      <span
        className={cn(
          "grid size-8 place-items-center rounded-lg [&_svg]:size-[18px]",
          props.primary
            ? "bg-primary text-primary-foreground"
            : "border border-[rgb(14_40_60/9%)] bg-white text-foreground group-hover:text-[var(--pikto-aktiv)]",
        )}
      >
        {props.icon}
      </span>
      <span>
        <span className="block text-[12.5px] font-semibold">{props.title}</span>
        <span className="block text-[11px] leading-snug text-muted-foreground">{props.hint}</span>
      </span>
    </button>
  );
}

function RecentRow(props: {
  file: DesktopRecentFile;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
  onShow: () => void;
  onForget: () => void;
}) {
  const { file } = props;
  const missing = file.exists === false;
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (props.selected) row.current?.scrollIntoView({ block: "nearest" });
  }, [props.selected]);
  return (
    <div
      ref={row}
      role="option"
      aria-selected={props.selected}
      title={file.path}
      onClick={props.onSelect}
      onDoubleClick={props.onOpen}
      className={cn(
        "group flex h-12 cursor-default items-center gap-3 rounded-xl px-3 transition-colors",
        props.selected ? "bg-white shadow-sm ring-1 ring-[rgb(14_40_60/8%)]" : "hover:bg-white/55",
      )}
    >
      <FileText
        aria-hidden="true"
        className={cn(
          "size-[18px] shrink-0",
          props.selected ? "text-[var(--pikto-aktiv)]" : "text-muted-foreground",
          missing && "opacity-40",
        )}
      />
      <span className={cn("min-w-0 flex-1", missing && "opacity-50")}>
        <span className="flex items-center gap-2">
          <span className="truncate text-[12.5px] font-medium">{projectTitle(file)}</span>
          {missing && (
            <span className="shrink-0 rounded-md bg-amber-100 px-1.5 text-[10px] text-amber-900">
              nicht gefunden
            </span>
          )}
        </span>
        <span className="block truncate text-[11px] text-muted-foreground">
          {shortFolder(projectFolder(file.path))}
        </span>
      </span>
      <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
        {openedAtText(file.openedAt)}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Weitere Aktionen für ${projectTitle(file)}`}
            onClick={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            className={cn(
              NO_DRAG,
              "grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground opacity-0 transition-opacity hover:bg-[rgb(14_40_60/6%)] group-hover:opacity-100 data-[state=open]:opacity-100",
              props.selected && "opacity-100",
            )}
          >
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={missing} onSelect={props.onShow}>
            <FolderSearch /> Im Ordner zeigen
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={props.onForget}>
            <Trash2 /> Aus Liste entfernen
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function Later({ section }: { section: Exclude<Section, "projects"> }) {
  const account = section === "account";
  return (
    <div className="flex flex-1 items-center justify-center px-6 pb-10">
      <div className="glass-panel-strong flex max-w-sm flex-col items-center gap-3 rounded-2xl px-8 py-8 text-center">
        <span className="grid size-11 place-items-center rounded-xl border border-[rgb(14_40_60/9%)] bg-white text-[var(--pikto-aktiv)] [&_svg]:size-5">
          {account ? <UserRound /> : <Settings />}
        </span>
        <h1 className="text-[15px] font-semibold">{account ? "Konto" : "Einstellungen"}</h1>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          {account
            ? "Hier meldest du dich später mit deinem NOVIKOV-Konto an. Bis dahin arbeitet das Programm lokal, ohne Anmeldung."
            : "Hier verwaltest du später die Programmeinstellungen. Bis dahin findest du sie im Programm unter „Ansicht“ und „Werkzeuge“."}
        </p>
        <span className="rounded-full bg-[rgb(14_40_60/6%)] px-2.5 py-0.5 text-[10.5px] text-muted-foreground">
          Kommt in einer späteren Version
        </span>
      </div>
    </div>
  );
}
