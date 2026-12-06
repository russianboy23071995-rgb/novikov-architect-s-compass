/**
 * Pictograms of the on-demand menu (docs/OBERFLAECHE_MILCHGLAS.md, OD1): one stroke path per
 * command on the 24 px grid, the line style of the tool pictograms. The command's name stays as
 * tooltip and accessible name; the menu shows only the symbol.
 */
export const DEMAND_ICONS = {
  move: "M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3",
  axis: "M4 16h16v3H4zM6 9h12M6 9l3-3M6 9l3 3M18 9l-3-3M18 9l-3 3",
  wallAxis: "M3 15h18M3 19h18M9 15h6v4H9zM6 9h12M6 9l3-3M6 9l3 3M18 9l-3-3M18 9l-3 3",
  x: "M3 15h18M18 12l3 3-3 3M6 12l-3 3 3 3M10 4l4 5M14 4l-4 5",
  y: "M9 3v18M6 6l3-3 3 3M6 18l3 3 3-3M15 5l2.5 3L20 5M17.5 8v4",
  point:
    "M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M12 3v4M12 17v4M3 12h4M17 12h4M12 3l-2 2M12 3l2 2M21 12l-2-2M21 12l-2 2",
  stretch: "M4 20l6-6M14 10l6-6M16 4h4v4M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  kink: "M3 18l8-7 10 4M11 11a1.6 1.6 0 1 0 0 .01M17 3v6M14 6h6",
  /** RK2: a corner turned into a step. */
  corner: "M4 20V4h16M4 20h8v-8h8V4M12 12a1.6 1.6 0 1 0 0 .01",
  edge: "M3 6h11v12H3zM14 6v12M17 12h4M19 10l2 2-2 2",
  offset: "M7 7h10v10H7zM3 3h18v18H3z",
  references: "M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
  delete: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  chainAdd: "M3 15h18M3 12v6M21 12v6M12 12v6M12 3v6M9 6h6",
  chainRemove: "M3 15h18M3 12v6M21 12v6M9 6h6",
  chainLine: "M3 9h18M3 6v6M21 6v6M12 14v7M9 18l3 3 3-3",
  chainMove: "M3 8h18M3 5v6M21 5v6M12 5v6M12 14v7M8 17.5h8M12 14l-2 2M12 14l2 2",
} as const;
