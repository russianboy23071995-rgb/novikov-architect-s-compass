import { Fragment, useMemo, useState } from "react";
import type { Project } from "@/domain/project/schema";
import { roomSchedule, roomScheduleCsv } from "@/application/rooms/schedule";
import {
  AREA_TABLE_WIDTHS,
  UNNAMED_ROOM,
  areaTableFileName,
  figure,
  partLine,
  roomAreaTable,
  type AreaTable,
  type AreaTableMode,
  type AreaTableRoom,
} from "@/application/area-rules/area-table";
import type { AreaPart } from "@/application/area-rules/area-sheet";
import { writeXlsx } from "@/interop/xlsx/writer";
import { browserBytesDownload, browserTextDownload } from "@/interop/project-file/browser-download";
import {
  NOVIKOV_APP_VERSION,
  roomWoflvExport,
  serializeWoflvExport,
} from "@/application/area-rules/woflv-export";
import {
  nearRightFindings,
  straightenProject,
  straightenRoom,
} from "@/application/area-rules/right-angles";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const m2 = (value: number) =>
  value.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = (share: number) =>
  (share * 100).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " %";
const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** The lines of one block of the Rechenweg, as the Excel sheet states them. */
function PartLines({ parts }: { parts: readonly AreaPart[] }) {
  return (
    <>
      {parts.map((part, i) => (
        <tr key={i}>
          <td className="pr-2 text-muted-foreground">{i + 1}:</td>
          <td className="pr-2">{partLine(part)}</td>
          <td className="pr-2 text-muted-foreground">=</td>
          <td className="text-right">{figure(part.area)}</td>
        </tr>
      ))}
    </>
  );
}

/** Rechenweg of one room (docs/RAUMLISTE.md, R3): what the Excel sheet will state for it. */
function AreaSheetDetail({ room }: { room: AreaTableRoom }) {
  const { sheet } = room;
  const sum = (label: string, value: number, strong = false) => (
    <tr className={strong ? "font-semibold" : "text-muted-foreground"}>
      <td colSpan={3} className="pr-2">
        {label}
      </td>
      <td className="text-right">{figure(value)}</td>
    </tr>
  );
  const head = (label: string) => (
    <tr>
      <th colSpan={4} className="pt-1 text-left font-semibold">
        {label}
      </th>
    </tr>
  );
  return (
    <div className="flex flex-col gap-1 py-1 pl-6">
      {room.problem && (
        <p role="alert" className="text-amber-700 dark:text-amber-400">
          Fehlt in der Excel-Datei: {room.problem}
        </p>
      )}
      <table aria-label={`Rechenweg Raum ${room.number}`} className="w-max border-collapse">
        <tbody>
          {head("Fläche")}
          <PartLines parts={sheet.parts} />
          {sum("Summe:", sheet.sum)}
          {sheet.deductions.map((deduction, i) => (
            <Fragment key={i}>
              {head(`Abzug ${deduction.letter}: ${deduction.label} (${deduction.rule})`)}
              <PartLines parts={deduction.parts} />
              {sum(`Summe (${deduction.percent.toLocaleString("de-DE")}%)`, deduction.sum)}
            </Fragment>
          ))}
          {sum("Rundungskorrektur:", sheet.correction)}
          {sum("Fläche des Raums [m²]", sheet.area, true)}
        </tbody>
      </table>
      {sheet.notes.map((note, i) => (
        <p key={i} className="text-muted-foreground">
          {note}
        </p>
      ))}
    </div>
  );
}

/** The simplified list (R6): number, name, plan area, what hatches take off, area. */
function SimpleRoomTable({
  table,
  expanded,
  onToggle,
  onSelectRoom,
}: {
  table: AreaTable;
  expanded: ReadonlySet<string>;
  onToggle: (roomId: string) => void;
  onSelectRoom: (roomId: string) => void;
}) {
  const off = (room: AreaTableRoom) => room.sheet.deductions.reduce((sum, d) => sum + d.sum, 0);
  const listed = table.rooms.filter((room) => room.problem === null);
  const storeys = [...new Set(table.rooms.map((room) => room.storeyId))];
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full border-collapse" aria-label="Raumliste">
        <thead className="sticky top-0 bg-background text-left text-muted-foreground">
          <tr>
            <th className="w-5 px-1 font-normal" aria-label="Rechenweg" />
            <th className="px-1 font-normal">Nr.</th>
            <th className="px-1 font-normal">Name</th>
            <th className="px-1 text-right font-normal">Grundfläche</th>
            <th className="px-1 text-right font-normal">Abzug Schraffuren</th>
            <th className="px-1 text-right font-normal">Fläche Excel</th>
          </tr>
        </thead>
        {storeys.map((storeyId) => {
          const rooms = table.rooms.filter((room) => room.storeyId === storeyId);
          return (
            <tbody key={storeyId}>
              <tr>
                <th colSpan={6} className="border-b px-1 pt-2 text-left font-semibold">
                  {rooms[0]!.storeyName}
                </th>
              </tr>
              {rooms.map((room) => {
                const isOpen = expanded.has(room.roomId);
                return (
                  <Fragment key={room.roomId}>
                    <tr
                      aria-label={`Raum ${room.number}`}
                      tabIndex={0}
                      onClick={() => onSelectRoom(room.roomId)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && e.target === e.currentTarget)
                          onSelectRoom(room.roomId);
                      }}
                      className="cursor-pointer hover:bg-muted focus:bg-muted focus:outline-none"
                    >
                      <td className="px-1">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-label={`Rechenweg Raum ${room.number} ${isOpen ? "zuklappen" : "aufklappen"}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggle(room.roomId);
                          }}
                          className="w-4 rounded hover:bg-background"
                        >
                          {isOpen ? "▾" : "▸"}
                        </button>
                      </td>
                      <td className="px-1">
                        {room.number}
                        {room.problem && (
                          <span
                            title={`Fehlt in der Excel-Datei: ${room.problem}`}
                            aria-label="Fehlt in der Excel-Datei"
                            className="ml-1 text-amber-600"
                          >
                            ⚠
                          </span>
                        )}
                      </td>
                      <td className="px-1">
                        {room.name || (
                          <span className="italic text-muted-foreground">({UNNAMED_ROOM})</span>
                        )}
                      </td>
                      <td className="px-1 text-right">{figure(room.sheet.gross)}</td>
                      <td className="px-1 text-right">{off(room) ? figure(off(room)) : "–"}</td>
                      <td className="px-1 text-right">
                        <span className={room.problem ? "line-through opacity-60" : ""}>
                          {figure(room.sheet.area)}
                        </span>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="border-b bg-muted/40">
                        <td colSpan={6}>
                          <AreaSheetDetail room={room} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          );
        })}
        <tfoot>
          <tr className="border-t font-semibold">
            <td className="px-1" colSpan={3}>
              Summe Projekt
            </td>
            <td className="px-1 text-right">
              {figure(listed.reduce((sum, room) => sum + room.sheet.gross, 0))}
            </td>
            <td className="px-1 text-right">
              {figure(listed.reduce((sum, room) => sum + off(room), 0))}
            </td>
            <td className="px-1 text-right">{figure(table.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/**
 * Room list of the whole project (docs/ROOM_ELEMENT.md, R4): grouped by storey with sums, one
 * column per height line that occurs. A row click selects the room (switching to its storey);
 * the list itself never changes the model. Each room opens its Rechenweg, and the list is
 * exported as the Excel sheet of docs/RAUMLISTE.md (R3). It fills the layout book's tab (R4).
 */
export function RoomList({
  mode,
  project,
  onSelectRoom,
  onRenumber,
  onStraighten,
}: {
  /** „simple“: deductions only from hatches marked „Abziehen von Raumfläche“ (R6). */
  mode: AreaTableMode;
  project: Project;
  /** Numbers every room anew without gaps (R5). */
  onRenumber: () => void;
  onSelectRoom: (roomId: string) => void;
  /** W2: the project with almost right angles straightened, as one undoable step. */
  onStraighten: (next: Project, message: string) => void;
}) {
  const schedule = useMemo(() => roomSchedule(project), [project]);
  const table = useMemo(() => roomAreaTable(project, mode), [project, mode]);
  const simple = mode === "simple";
  const title = simple ? "Raumliste (vereinfacht)" : "Raumliste (WoFlV)";
  const sheets = useMemo(
    () => new Map(table?.rooms.map((room) => [room.roomId, room]) ?? []),
    [table],
  );
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const problems = table?.rooms.filter((room) => room.problem !== null) ?? [];
  const unnamed = table?.rooms.filter((room) => room.problem === null && !room.name) ?? [];
  const listed = (table?.rooms.length ?? 0) - problems.length;
  const allOpen = !!table?.rooms.length && table.rooms.every((room) => expanded.has(room.roomId));
  const toggle = (roomId: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(roomId)) next.add(roomId);
      return next;
    });
  const columns = 8 + schedule.columns.length;
  // W2: almost right angles are listed before the WoFlV file is saved.
  const [angleCheck, setAngleCheck] = useState(false);
  const findings = useMemo(() => nearRightFindings(project), [project]);
  const saveWoflv = () =>
    browserTextDownload(
      serializeWoflvExport(
        roomWoflvExport(project, mode, {
          exportedAt: new Date().toISOString(),
          appVersion: NOVIKOV_APP_VERSION,
        }),
      ),
      areaTableFileName(project, { mode, extension: ".woflv.json" }),
      "application/json;charset=utf-8",
    );
  return (
    <section aria-label={title} className="flex h-full min-h-0 flex-col gap-2 p-4 text-xs">
      <h2 className="text-sm font-semibold">{title}</h2>
      <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground">
            {simple
              ? "Grundflächen der Räume. Abgezogen wird nur, was Schraffuren mit „Abziehen von Raumfläche“ im Raum überdecken, zum eingestellten Faktor. Höhen und Raumart zählen hier nicht."
              : "Grundflächen ohne WoFlV-Regeln; Höhen aus Decken und Dächern des eigenen Geschosses. „Fläche Excel“ ist die Fläche nach dem Rechenweg, wie sie in der Excel-Datei steht."}
          </p>
          <button
            type="button"
            disabled={!table?.rooms.length}
            onClick={() =>
              setExpanded(allOpen ? new Set() : new Set(table?.rooms.map((room) => room.roomId)))
            }
            className="shrink-0 rounded border px-2 py-1 hover:bg-muted disabled:opacity-50"
          >
            {allOpen ? "Rechenwege zuklappen" : "Rechenwege aufklappen"}
          </button>
          <button
            type="button"
            disabled={!table?.rooms.length}
            title="Lückenlos von R-001 an, Geschoss für Geschoss von unten nach oben"
            onClick={onRenumber}
            className="shrink-0 rounded border px-2 py-1 hover:bg-muted disabled:opacity-50"
          >
            Räume neu nummerieren
          </button>
          {!simple && (
            <button
              type="button"
              disabled={!schedule?.storeys.length}
              onClick={() =>
                schedule &&
                browserTextDownload(
                  roomScheduleCsv(schedule),
                  "novikov-raumliste.csv",
                  "text/csv;charset=utf-8",
                )
              }
              className="shrink-0 rounded border px-2 py-1 hover:bg-muted disabled:opacity-50"
            >
              Als CSV speichern
            </button>
          )}
          <button
            type="button"
            disabled={!listed}
            title={
              listed
                ? `Speichert „${areaTableFileName(project, { mode })}“`
                : "Es gibt keinen Raum, der in die Excel-Datei kann."
            }
            onClick={() =>
              table &&
              browserBytesDownload(
                writeXlsx({ name: "WoFlV", rows: table.rows, widths: AREA_TABLE_WIDTHS }),
                areaTableFileName(project, { mode }),
                XLSX_TYPE,
              )
            }
            className="shrink-0 rounded border border-primary px-2 py-1 font-semibold hover:bg-muted disabled:opacity-50"
          >
            Excel für WoFlV exportieren
          </button>
          {/* The rooms with their shapes for the sketches of the WoFlV program (WS6). */}
          <button
            type="button"
            disabled={!listed}
            title={
              listed
                ? `Speichert „${areaTableFileName(project, { mode, extension: ".woflv.json" })}“`
                : "Es gibt keinen Raum, der in die Datei kann."
            }
            onClick={() => (findings.length ? setAngleCheck(true) : saveWoflv())}
            className="shrink-0 rounded border border-primary px-2 py-1 font-semibold hover:bg-muted disabled:opacity-50"
          >
            Für WoFlV exportieren (.json)
          </button>
        </div>
        <Dialog open={angleCheck} onOpenChange={setAngleCheck}>
          <DialogContent className="max-w-lg" aria-label="Fast rechte Winkel">
            <DialogHeader>
              <DialogTitle>Fast rechte Winkel</DialogTitle>
              <DialogDescription>
                {findings.length
                  ? "Diese Wände weichen höchstens 0,5° vom rechten Winkel ab. Begradigen verschiebt einen Punkt des Raums, die anschließende Wand behält ihre Richtung. Ohne Begradigen steht der Winkel in der Datei als Hinweis; kleine Abweichungen begradigt die Datei selbst."
                  : "Alle Winkel sind jetzt exakt."}
              </DialogDescription>
            </DialogHeader>
            {findings.length > 0 && (
              <ul
                className="max-h-72 space-y-1 overflow-auto text-sm"
                aria-label="Fast rechte Winkel"
              >
                {findings.map((finding) => (
                  <li
                    key={`${finding.roomId}:${finding.edge.edge}`}
                    className="flex items-center justify-between gap-3 rounded border px-2 py-1"
                  >
                    <span>
                      <span className="font-semibold">{finding.room}:</span> {finding.text}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onStraighten(
                          straightenRoom(project, finding.roomId, finding.edge.edge),
                          `${finding.room}: Winkel begradigt.`,
                        )
                      }
                    >
                      Begradigen
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <DialogFooter className="flex-wrap gap-2 sm:justify-between">
              {findings.length > 0 ? (
                <Button
                  variant="outline"
                  onClick={() =>
                    onStraighten(
                      straightenProject(project),
                      findings.length === 1
                        ? "1 Winkel begradigt."
                        : `${findings.length} Winkel begradigt.`,
                    )
                  }
                >
                  Alle begradigen
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setAngleCheck(false)}>
                  Abbrechen
                </Button>
                <Button
                  onClick={() => {
                    setAngleCheck(false);
                    saveWoflv();
                  }}
                >
                  {findings.length ? "Ohne Begradigen exportieren" : "Exportieren"}
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {problems.length > 0 && (
          <div
            role="alert"
            className="rounded border border-amber-500 bg-amber-50 px-2 py-1 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
          >
            <p className="font-semibold">
              {problems.length === 1
                ? "1 Raum fehlt in der Excel-Datei und zählt in der .json-Datei nicht mit, weil das WoFlV-Programm ihn nicht lesen könnte:"
                : `${problems.length} Räume fehlen in der Excel-Datei und zählen in der .json-Datei nicht mit, weil das WoFlV-Programm sie nicht lesen könnte:`}
            </p>
            <ul>
              {problems.map((room) => (
                <li key={room.roomId}>
                  <button
                    type="button"
                    className="underline"
                    onClick={() => onSelectRoom(room.roomId)}
                  >
                    {room.storeyName}, Raum „{room.number || "ohne Nummer"}“
                    {room.name ? ` ${room.name}` : ""}
                  </button>
                  : {room.problem}
                </li>
              ))}
            </ul>
          </div>
        )}
        {unnamed.length > 0 && (
          <p role="status" className="rounded border px-2 py-1 text-muted-foreground">
            {unnamed.length === 1 ? "1 Raum hat" : `${unnamed.length} Räume haben`} keinen Namen und{" "}
            {unnamed.length === 1 ? "steht" : "stehen"} als „{UNNAMED_ROOM}“ in der Excel-Datei:{" "}
            {unnamed.map((room, i) => (
              <Fragment key={room.roomId}>
                {i > 0 && ", "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => onSelectRoom(room.roomId)}
                >
                  {room.number}
                </button>
              </Fragment>
            ))}
          </p>
        )}
        {schedule && schedule.storeys.length === 0 && (
          <p className="text-muted-foreground">Im Projekt gibt es noch keine Räume.</p>
        )}
        {simple && table.rooms.length > 0 && (
          <SimpleRoomTable
            table={table}
            expanded={expanded}
            onToggle={toggle}
            onSelectRoom={onSelectRoom}
          />
        )}
        {!simple && schedule.storeys.length > 0 && (
          <div className="min-h-0 flex-1 overflow-auto">
            <table className="w-full border-collapse" aria-label="Raumliste">
              <thead className="sticky top-0 bg-background text-left text-muted-foreground">
                <tr>
                  <th className="w-5 px-1 font-normal" aria-label="Rechenweg" />
                  <th className="px-1 font-normal">Nr.</th>
                  <th className="px-1 font-normal">Name</th>
                  <th className="px-1 text-right font-normal">Grundfläche</th>
                  <th className="px-1 text-right font-normal">Fläche Excel</th>
                  <th className="px-1 text-right font-normal">Aufbau</th>
                  <th className="px-1 text-right font-normal">lichte Höhe</th>
                  {schedule.columns.map((c) => (
                    <th key={c.key} className="px-1 text-right font-normal">
                      {c.label}
                    </th>
                  ))}
                  <th className="px-1 text-right font-normal">Höhe offen</th>
                </tr>
              </thead>
              {schedule.storeys.map((storey) => (
                <tbody key={storey.storeyId}>
                  <tr>
                    <th colSpan={columns} className="border-b px-1 pt-2 text-left font-semibold">
                      {storey.name}
                    </th>
                  </tr>
                  {storey.rooms.map((room) => {
                    const sheet = sheets.get(room.roomId);
                    const isOpen = expanded.has(room.roomId);
                    return (
                      <Fragment key={room.roomId}>
                        <tr
                          aria-label={`Raum ${room.number}`}
                          tabIndex={0}
                          onClick={() => onSelectRoom(room.roomId)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && e.target === e.currentTarget)
                              onSelectRoom(room.roomId);
                          }}
                          className="cursor-pointer hover:bg-muted focus:bg-muted focus:outline-none"
                        >
                          <td className="px-1">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-label={`Rechenweg Raum ${room.number} ${isOpen ? "zuklappen" : "aufklappen"}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggle(room.roomId);
                              }}
                              className="w-4 rounded hover:bg-background"
                            >
                              {isOpen ? "▾" : "▸"}
                            </button>
                          </td>
                          <td className="px-1">
                            {room.number}
                            {sheet?.problem && (
                              <span
                                title={`Fehlt in der Excel-Datei: ${sheet.problem}`}
                                aria-label="Fehlt in der Excel-Datei"
                                className="ml-1 text-amber-600"
                              >
                                ⚠
                              </span>
                            )}
                          </td>
                          <td className="px-1">
                            {room.name || (
                              <span className="italic text-muted-foreground">({UNNAMED_ROOM})</span>
                            )}
                          </td>
                          <td className="px-1 text-right">{m2(room.area)} m²</td>
                          <td className="px-1 text-right">
                            {sheet ? (
                              <span className={sheet.problem ? "line-through opacity-60" : ""}>
                                {figure(sheet.sheet.area)}
                              </span>
                            ) : (
                              "–"
                            )}
                          </td>
                          <td className="px-1 text-right">
                            {room.floorBuildUp === undefined ? "–" : `${m2(room.floorBuildUp)} m`}
                          </td>
                          <td className="px-1 text-right">
                            {room.clearMin === null
                              ? "offen"
                              : `${m2(room.clearMin)}–${m2(room.clearMax!)} m`}
                          </td>
                          {schedule.columns.map((c) => {
                            const line = room.lines[c.key];
                            return (
                              <td key={c.key} className="px-1 text-right">
                                {line ? `${m2(line.area)} m² (${percent(line.share)})` : ""}
                              </td>
                            );
                          })}
                          <td className="px-1 text-right">
                            {room.openArea > 1e-6 ? `${m2(room.openArea)} m²` : "–"}
                          </td>
                        </tr>
                        {isOpen && sheet && (
                          <tr className="border-b bg-muted/40">
                            <td colSpan={columns}>
                              <AreaSheetDetail room={sheet} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                  <tr className="text-muted-foreground">
                    <td className="px-1" colSpan={3}>
                      Summe {storey.name}
                    </td>
                    <td className="px-1 text-right">{m2(storey.area)} m²</td>
                    <td />
                    <td />
                    <td />
                    {schedule.columns.map((c) => (
                      <td key={c.key} className="px-1 text-right">
                        {storey.lines[c.key] === undefined ? "" : `${m2(storey.lines[c.key]!)} m²`}
                      </td>
                    ))}
                    <td className="px-1 text-right">{m2(storey.openArea)} m²</td>
                  </tr>
                </tbody>
              ))}
              <tfoot>
                <tr className="border-t font-semibold">
                  <td className="px-1" colSpan={3}>
                    Summe Projekt
                  </td>
                  <td className="px-1 text-right">{m2(schedule.area)} m²</td>
                  <td className="px-1 text-right">{table ? figure(table.total) : ""}</td>
                  <td />
                  <td />
                  {schedule.columns.map((c) => (
                    <td key={c.key} className="px-1 text-right">
                      {schedule.lines[c.key] === undefined
                        ? ""
                        : `${m2(schedule.lines[c.key]!)} m²`}
                    </td>
                  ))}
                  <td className="px-1 text-right">{m2(schedule.openArea)} m²</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </>
    </section>
  );
}
