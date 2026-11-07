import test from "node:test";
import assert from "node:assert/strict";
import { aciColor, parseDxf, plainMtext } from "./parse.ts";

// docs/DXF_IMPORT.md, D0: an ASCII DXF read into paths and texts.
type Group = [number, string | number];
const dxf = (...sections: Group[][]) =>
  [...sections.flat(), [0, "EOF"] as Group].map(([c, v]) => `${c}\n${v}`).join("\r\n") + "\r\n";
const section = (name: string, ...entities: Group[][]): Group[] => [
  [0, "SECTION"],
  [2, name],
  ...entities.flat(),
  [0, "ENDSEC"],
];
const header = (units: number) =>
  section("HEADER", [
    [9, "$INSUNITS"],
    [70, units],
  ]);
const tables = section(
  "TABLES",
  [
    [0, "TABLE"],
    [2, "LAYER"],
  ],
  [
    [0, "LAYER"],
    [2, "Wände"],
    [70, 0],
    [62, 1],
    [6, "CONTINUOUS"],
    [370, 50],
  ],
  [
    [0, "LAYER"],
    [2, "Achsen"],
    [70, 0],
    [62, 5],
    [6, "DASHDOT"],
  ],
  [
    [0, "LAYER"],
    [2, "Aus"],
    [70, 0],
    [62, -3],
  ],
  [[0, "ENDTAB"]],
);
const line = (layer: string, x0: number, y0: number, x1: number, y1: number, extra: Group[] = []) =>
  [[0, "LINE"], [8, layer], ...extra, [10, x0], [20, y0], [11, x1], [21, y1]] as Group[];
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

test("dxf: units, layers, colours and pen widths", () => {
  const content = parseDxf(
    dxf(
      header(4),
      tables,
      section(
        "ENTITIES",
        line("Wände", 0, 0, 1000, 0),
        line("Achsen", 0, 0, 0, 1000, [[62, 3]]),
        line("Aus", 0, 0, 5, 5),
        line("0", 0, 0, 1, 1, [[420, 0x123456]]),
      ),
    ),
  );
  assert.equal(content.unitMetres, 0.001);
  assert.equal(content.paths.length, 3);
  const [wall, axis, own] = content.paths;
  assert.deepEqual(wall!.points, [
    { x: 0, y: 0 },
    { x: 1000, y: 0 },
  ]);
  assert.equal(wall!.color, "#ff0000");
  assert.equal(wall!.penWidth, 0.5);
  assert.equal(axis!.color, "#00ff00");
  assert.equal(axis!.dashed, true);
  assert.equal(own!.color, "#123456");
  assert.equal(content.skipped["ausgeblendete Ebene"], 1);
  assert.deepEqual(content.layers.sort(), ["0", "Achsen", "Wände"]);
  assert.equal(parseDxf(dxf(header(0), section("ENTITIES"))).unitMetres, null);
});

test("dxf: arcs, bulges, circles, ellipses and splines become polylines", () => {
  const content = parseDxf(
    dxf(
      section(
        "ENTITIES",
        [
          [0, "ARC"],
          [8, "0"],
          [10, 0],
          [20, 0],
          [40, 500],
          [50, 0],
          [51, 90],
        ],
        // A square whose first edge bulges outwards as a half circle.
        [
          [0, "LWPOLYLINE"],
          [8, "0"],
          [90, 4],
          [70, 1],
          [10, 0],
          [20, 0],
          [42, 1],
          [10, 10],
          [20, 0],
          [10, 10],
          [20, 10],
          [10, 0],
          [20, 10],
        ],
        [
          [0, "CIRCLE"],
          [8, "0"],
          [10, 100],
          [20, 0],
          [40, 10],
          [230, -1],
        ],
        [
          [0, "ELLIPSE"],
          [8, "0"],
          [10, 0],
          [20, 0],
          [11, 20],
          [21, 0],
          [40, 0.5],
          [41, 0],
          [42, 6.283185307179586],
        ],
        [
          [0, "SPLINE"],
          [8, "0"],
          [71, 2],
          [72, 6],
          [73, 3],
          [40, 0],
          [40, 0],
          [40, 0],
          [40, 1],
          [40, 1],
          [40, 1],
          [10, 0],
          [20, 0],
          [10, 1],
          [20, 2],
          [10, 2],
          [20, 0],
        ],
      ),
    ),
  );
  const [arc, square, circle, ellipse, spline] = content.paths;
  assert.ok(near(arc!.points[0]!.x, 500) && near(arc!.points.at(-1)!.y, 500));
  assert.ok(arc!.points.every((p) => near(Math.hypot(p.x, p.y), 500)));
  assert.equal(square!.closed, true);
  // Bulge 1 is a half circle counterclockwise from (0,0) to (10,0): it dips to y = -5.
  assert.ok(near(Math.min(...square!.points.map((p) => p.y)), -5, 0.05));
  // Extrusion (0, 0, -1) mirrors x: the circle centred at 100 lies at -100.
  const cx = circle!.points.reduce((s, p) => s + p.x, 0) / circle!.points.length;
  assert.ok(near(cx, -100, 1e-6) && circle!.closed);
  assert.ok(near(Math.max(...ellipse!.points.map((p) => p.y)), 10, 0.05));
  assert.ok(near(Math.max(...ellipse!.points.map((p) => p.x)), 20, 1e-9));
  // Quadratic Bézier (0,0) (1,2) (2,0): its middle is (1, 1).
  const mid = spline!.points[Math.floor(spline!.points.length / 2)]!;
  assert.ok(near(mid.x, 1, 1e-9) && near(mid.y, 1, 1e-9));
});

test("dxf: blocks, inserts and dimensions are expanded", () => {
  const content = parseDxf(
    dxf(
      section(
        "BLOCKS",
        [
          [0, "BLOCK"],
          [8, "0"],
          [2, "TÜR"],
          [70, 0],
          [10, 0],
          [20, 0],
        ],
        line("0", 0, 0, 100, 0),
        [[0, "ENDBLK"]],
        [
          [0, "BLOCK"],
          [8, "0"],
          [2, "*D1"],
          [70, 1],
          [10, 0],
          [20, 0],
        ],
        line("0", 0, -50, 1000, -50),
        [
          [0, "MTEXT"],
          [8, "0"],
          [10, 500],
          [20, -40],
          [40, 25],
          [71, 8],
          [1, "1000"],
        ],
        [[0, "ENDBLK"]],
      ),
      section(
        "ENTITIES",
        [
          [0, "INSERT"],
          [8, "Türen"],
          [2, "TÜR"],
          [10, 2000],
          [20, 0],
          [41, 2],
          [42, 2],
          [50, 90],
        ],
        [
          [0, "DIMENSION"],
          [8, "Maße"],
          [2, "*D1"],
          [10, 0],
          [20, 0],
        ],
        [
          [0, "HATCH"],
          [8, "0"],
        ],
        [
          [0, "INSERT"],
          [8, "0"],
          [2, "FEHLT"],
          [10, 0],
          [20, 0],
        ],
      ),
    ),
  );
  const [door, dim] = content.paths;
  assert.equal(door!.layer, "Türen");
  assert.ok(near(door!.points[0]!.x, 2000) && near(door!.points[1]!.x, 2000));
  assert.ok(near(door!.points[1]!.y, 200));
  assert.equal(dim!.layer, "Maße");
  assert.equal(content.texts.length, 1);
  assert.equal(content.texts[0]!.content, "1000");
  assert.equal(content.texts[0]!.anchor, "bottom");
  assert.equal(content.texts[0]!.align, "center");
  assert.equal(content.skipped["HATCH"], 1);
  assert.equal(content.skipped["fehlender Block"], 1);
});

test("dxf: texts with codes, alignment and rotation", () => {
  const content = parseDxf(
    dxf(
      section(
        "ENTITIES",
        [
          [0, "TEXT"],
          [8, "0"],
          [10, 1],
          [20, 2],
          [40, 3],
          [50, 30],
          [1, "%%c 100 %%p5"],
        ],
        [
          [0, "TEXT"],
          [8, "0"],
          [10, 0],
          [20, 0],
          [11, 50],
          [21, 60],
          [40, 3],
          [72, 2],
          [73, 3],
          [1, "rechts oben"],
        ],
        [
          [0, "MTEXT"],
          [8, "0"],
          [10, 0],
          [20, 0],
          [40, 2.5],
          [71, 5],
          [3, "{\\fArial|b1;Raum}\\P"],
          [1, "12,5 m\\U+00B2"],
        ],
      ),
    ),
  );
  const [a, b, c] = content.texts;
  assert.equal(a!.content, "Ø 100 ±5");
  assert.equal(a!.rotation, 30);
  assert.deepEqual(b!.position, { x: 50, y: 60 });
  assert.equal(b!.align, "right");
  assert.equal(b!.anchor, "top");
  assert.equal(c!.content, "Raum\n12,5 m²");
  assert.equal(c!.align, "center");
  assert.equal(c!.anchor, "middle");
  assert.equal(plainMtext("\\A1;\\H2.5x;Text\\~mit"), "Text mit");
});

test("dxf: colour index table and refusals", () => {
  assert.equal(aciColor(7), "#000000");
  assert.equal(aciColor(10), "#ff0000");
  assert.equal(aciColor(30), "#ff7f00".replace("7f", "80"));
  assert.match(aciColor(253), /^#([0-9a-f]{2})\1\1$/);
  assert.throws(() => parseDxf("AutoCAD Binary DXF\r\n"), /Binäre/);
  assert.throws(() => parseDxf(dxf(header(4))), /ENTITIES/);
  assert.throws(() => parseDxf("x\nLINE\n"), /ungültig/);
});
