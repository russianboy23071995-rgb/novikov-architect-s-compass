/**
 * Line pictograms of the Milchglas design (docs/OBERFLAECHE_MILCHGLAS.md, P1/P2): one stroke
 * path per pictogram on the 24 px grid, drawn with stroke 1.6, round caps and joins, no fill.
 * Same names as the package in assets/piktogramme, so Pictogram.tsx can show either; the
 * display settings choose (style "linie" or "paket"). Names without a package file (storey
 * kinds, layout sheets) fall back to a package pictogram when the package style is chosen.
 */
export const LINE_PICTOGRAMS: Readonly<Record<string, string>> = {
  // Tools
  "werkzeuge/auswahl": "M5 3l13 8-6 1.5L9 19z",
  "werkzeuge/wand": "M3 9h18v6H3z",
  "werkzeuge/stuetze": "M8 3h8v18H8z",
  "werkzeuge/treppe": "M4 20h4v-4h4v-4h4V8h4",
  "werkzeuge/fenster": "M4 6h16v12H4zM12 6v12M4 12h16",
  "werkzeuge/tuer": "M3 20h4M17 20h4M7 20V6M7 6a14 14 0 0 1 14 14",
  "werkzeuge/decke": "M3 14l9-5 9 5-9 5z",
  "werkzeuge/deckendurchbruch": "M3 14l9-5 9 5-9 5zM9.5 14l2.5-1.4 2.5 1.4-2.5 1.4z",
  "werkzeuge/dach": "M3 14l9-8 9 8M6 11.5V19h12v-7.5",
  "werkzeuge/raum": "M4 4h16v16H4zM4 12h7v8",
  "werkzeuge/linie": "M4 20L20 4",
  "werkzeuge/schraffur": "M4 4h16v16H4zM4 12l8-8M4 20L20 4M12 20l8-8",
  "werkzeuge/bemassung": "M4 12h16M4 8v8M20 8v8",
  "werkzeuge/text": "M5 6V4h14v2M12 4v16M9 20h6",
  "werkzeuge/schnitt": "M4 12h4M10 12h4M16 12h4M4 7v10M20 7v10",
  "werkzeuge/ansicht":
    "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  "werkzeuge/technische-zeichnung": "M5 3h14v18H5zM8 8h8M8 12h8M8 16h5",
  "werkzeuge/bildunterlage":
    "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3",
  "werkzeuge/dachflaechenfenster": "M3 18L21 8M8.5 14.9l5.2-2.9 1.9 3.4-5.2 2.9z",
  "werkzeuge/bibliothek": "M7 11V5h10v6M5 11h14v4H5zM7 15v5M17 15v5",
  "werkzeuge/gelaender": "M3 8h18M5 8v12M10 8v12M14 8v12M19 8v12M3 20h18",
  "werkzeuge/gelaende": "M3 17c3-4 5-6 8-6s4 3 6 3 3-2 4-3M3 21h18",
  "werkzeuge/kreis": "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16",
  "werkzeuge/polygon": "M12 3l8 6-3 10H7L4 9z",
  "werkzeuge/rechteck": "M4 6h16v12H4z",
  // Navigator
  "navigator/gesamtuebersicht": "M4 21V9l8-6 8 6v12zM4 15h16M4 9h16",
  "navigator/grundriss": "M4 8h16v11H4zM4 13h16",
  "navigator/dach": "M3 12l9-7 9 7M6 10v9h12v-9",
  "navigator/erdgeschoss": "M4 8h16v11H4zM2 19h20",
  "navigator/untergeschoss": "M4 5h16v10H4zM2 5h20M7 19h10",
  "navigator/schnitt": "M4 12h4M10 12h4M16 12h4M4 7v10M20 7v10",
  "navigator/ansicht":
    "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  "navigator/auswertung": "M4 20V10M10 20V4M16 20v-8M3 20h18",
  "navigator/layout": "M5 3h14v18H5zM5 16h14M13 16v5",
  "navigator/masterlayout": "M5 3h14v18H5zM8 7h8M8 11h8M8 15h5",
  "navigator/plankopf": "M3 14h18v7H3zM12 14v7M3 17.5h9",
};

/** Package pictogram shown for line-only names when the package style is chosen. */
export const PACKAGE_FALLBACK: Readonly<Record<string, string>> = {
  "navigator/dach": "grundriss",
  "navigator/erdgeschoss": "grundriss",
  "navigator/untergeschoss": "grundriss",
  "navigator/layout": "auswertung",
  "navigator/masterlayout": "auswertung",
  "navigator/plankopf": "auswertung",
};
