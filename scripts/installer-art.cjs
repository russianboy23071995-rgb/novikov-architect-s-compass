/*
 * Program icon, favicon, installer pictures and the start screen logo (docs/INSTALLER.md): drawn as SVG,
 * rasterised by Electron (hidden window, no new dependency) and written as PNG, ICO and 24-bit
 * BMP into desktop/build/.
 *
 *   node_modules/electron/dist/electron.exe scripts/installer-art.cjs
 *
 * The mark is the user's logo (desktop/build/logo.svg): a black N on white with a scale bar on
 * its left. The installer is a frosted glass panel; while it installs it shows an architecture
 * drawing (drawn here, no picture from outside) and the N next to the progress bar.
 */
const { app, BrowserWindow, nativeImage } = require("electron");
const fs = require("fs");
const path = require("path");

const out = path.join(__dirname, "..", "desktop", "build");

/** Glass tone of the installer pages; installer.nsh uses the same colour (MUI_BGCOLOR). */
const GLASS = "#f3f5f7";
const INK = "#111111";

const logoFile = fs.readFileSync(path.join(out, "logo.svg"), "utf8");
const LOGO_VIEW = /viewBox="([^"]+)"/.exec(logoFile)[1];
const LOGO_BODY = logoFile.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const N_PATH = /<path id="n"[^>]*\/>/.exec(logoFile)[0];

/** The logo in a box; `bar: false` leaves out the scale bar (too fine below about 48 px). */
function logo(x, y, size, { bar = true } = {}) {
  const view = bar ? LOGO_VIEW : "228 167.5 300 300";
  const body = bar ? LOGO_BODY : N_PATH;
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${view}">${body}</svg>`;
}

function icon(size) {
  const small = size <= 48;
  const inset = small ? 1 : Math.round(size * 0.04);
  const radius = Math.round(size * 0.18);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect x="${inset + 0.5}" y="${inset + 0.5}" width="${size - 2 * inset - 1}" height="${size - 2 * inset - 1}" rx="${radius}" fill="#ffffff" stroke="#d4d4d4" stroke-width="1"/>
    ${small ? logo(size * 0.12, size * 0.12, size * 0.76, { bar: false }) : logo(size * 0.06, size * 0.06, size * 0.88)}
  </svg>`;
}

// ---- Architecture drawing: an isometric house with a cantilever, in plan-drawing style ----------

const U = 20;
const C30 = Math.cos(Math.PI / 6);
const P = (x, y, z) => [(x - y) * C30 * U, (x + y) * 0.5 * U - z * U];
const pts = (list) =>
  list
    .map((p) =>
      P(...p)
        .map((v) => v.toFixed(2))
        .join(","),
    )
    .join(" ");
const poly = (list, attrs) => `<polygon points="${pts(list)}" ${attrs}/>`;
const line = (a, b, attrs) => {
  const [x1, y1] = P(...a),
    [x2, y2] = P(...b);
  return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" ${attrs}/>`;
};
const EDGE = `stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"`;
const THIN = `stroke="#3a3a3a" stroke-width="0.55"`;

function box(x0, y0, z0, dx, dy, dz) {
  const x1 = x0 + dx,
    y1 = y0 + dy,
    z1 = z0 + dz;
  return [
    poly(
      [
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x1, y0, z1],
      ],
      `fill="#e2e4e6" ${EDGE}`,
    ),
    poly(
      [
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      `fill="#f8f8f8" ${EDGE}`,
    ),
    poly(
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      `fill="#ffffff" ${EDGE}`,
    ),
  ].join("");
}

/** Glazing on the face x = const (from a to b along y) or y = const (along x), with mullions. */
function glazing(face, at, a, b, z0, z1, step) {
  const q = (u, z) => (face === "x" ? [at, u, z] : [u, at, z]);
  let s = poly([q(a, z0), q(b, z0), q(b, z1), q(a, z1)], `fill="#c9d3d9" ${THIN}`);
  // Reflections: two light diagonal bands.
  const span = b - a;
  for (const f of [0.18, 0.58])
    s += poly(
      [
        q(a + span * f, z0),
        q(a + span * (f + 0.1), z0),
        q(a + span * (f + 0.22), z1),
        q(a + span * (f + 0.12), z1),
      ],
      `fill="rgba(255,255,255,0.45)"`,
    );
  for (let u = a + step; u < b - 0.01; u += step) s += line(q(u, z0), q(u, z1), THIN);
  s += line(q(a, (z0 + z1) / 2 + 0.6), q(b, (z0 + z1) / 2 + 0.6), THIN);
  return s;
}

function tree(x, y, h, r) {
  const [cx, cy] = P(x, y, h);
  const [bx, by] = P(x, y, 0);
  return `<ellipse cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" rx="${(r * U * 0.9).toFixed(1)}" ry="${(r * U * 0.45).toFixed(1)}" fill="rgba(0,0,0,0.06)"/>
    <line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(cy + r * U * 0.6).toFixed(1)}" ${EDGE}/>
    <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * U).toFixed(1)}" fill="rgba(255,255,255,0.9)" ${EDGE}/>
    <circle cx="${(cx - r * U * 0.25).toFixed(1)}" cy="${(cy - r * U * 0.2).toFixed(1)}" r="${(r * U * 0.55).toFixed(1)}" fill="none" ${THIN}/>`;
}

/** Dimension line between two world points with ticks and a label along it. */
function dimension(a, b, label, offsetText = -5) {
  const [x1, y1] = P(...a),
    [x2, y2] = P(...b);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const tick = (x, y) =>
    `<line x1="${(x - 7).toFixed(1)}" y1="${(y + 7).toFixed(1)}" x2="${(x + 7).toFixed(1)}" y2="${(y - 7).toFixed(1)}" stroke="${INK}" stroke-width="0.9"/>`;
  const mx = (x1 + x2) / 2,
    my = (y1 + y2) / 2;
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#555" stroke-width="0.6"/>
    ${tick(x1, y1)}${tick(x2, y2)}
    <text transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${angle.toFixed(2)})" y="${offsetText}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="22" fill="#444">${label}</text>`;
}

function architectureScene() {
  let ground = "";
  for (let x = -6; x <= 26; x += 2)
    ground += line([x, -6, 0], [x, 18, 0], `stroke="#e3e5e8" stroke-width="0.6"`);
  for (let y = -6; y <= 18; y += 2)
    ground += line([-6, y, 0], [26, y, 0], `stroke="#e3e5e8" stroke-width="0.6"`);
  // Shadow of the cantilever on the terrace: hatched.
  let hatch = "";
  for (let x = 11.4; x < 17; x += 0.4)
    hatch += line([x, 1.5, 0.26], [x, 7, 0.26], `stroke="#9aa0a6" stroke-width="0.5"`);
  const B = { x: 5, y: 1.5, z: 3.45, dx: 12, dy: 5.5, dz: 3 };
  return [
    ground,
    tree(-2.5, 9.5, 4.2, 1.5),
    box(0, 0, 0, 18, 11, 0.25),
    // Deck boards on the terrace in front of the house.
    ...Array.from({ length: 9 }, (_, k) =>
      line(
        [0.4, 8.4 + k * 0.3, 0.25],
        [17.6, 8.4 + k * 0.3, 0.25],
        `stroke="#c4c7cb" stroke-width="0.5"`,
      ),
    ),
    poly(
      [
        [11, 1.5, 0.26],
        [17, 1.5, 0.26],
        [17, 7, 0.26],
        [11, 7, 0.26],
      ],
      `fill="rgba(0,0,0,0.07)"`,
    ),
    hatch,
    box(1, 1, 0.25, 10, 7, 3.2),
    glazing("y", 8, 2, 10, 0.55, 3.0, 1.6),
    glazing("x", 11, 2, 7, 0.55, 3.0, 1.25),
    box(1, 1, 3.45, 3, 3, 1.7),
    glazing("y", 4, 1.6, 3.4, 3.75, 4.85, 0.9),
    box(16.4, 6.4, 0.25, 0.3, 0.3, 3.2),
    box(B.x, B.y, B.z, B.dx, B.dy, B.dz),
    poly(
      [
        [B.x + 0.3, B.y + 0.3, B.z + B.dz],
        [B.x + B.dx - 0.3, B.y + 0.3, B.z + B.dz],
        [B.x + B.dx - 0.3, B.y + B.dy - 0.3, B.z + B.dz],
        [B.x + 0.3, B.y + B.dy - 0.3, B.z + B.dz],
      ],
      `fill="none" ${THIN}`,
    ),
    glazing("y", 7, 5.6, 16.4, 4.05, 5.95, 1.2),
    glazing("x", 17, 2.1, 6.4, 4.05, 5.95, 1.07),
    tree(24, 1.5, 4.6, 1.6),
    tree(21.5, 11.5, 3.4, 1.1),
    line([0, 11, 0], [0, 12.6, 0], `stroke="#555" stroke-width="0.6"`),
    line([18, 11, 0], [18, 12.6, 0], `stroke="#555" stroke-width="0.6"`),
    dimension([0, 12.2, 0], [18, 12.2, 0], "18,00", 24),
    line([17, 1.5, 6.45], [19.4, 1.5, 6.45], `stroke="#555" stroke-width="0.6"`),
    line([18, 1.5, 0], [19.4, 1.5, 0], `stroke="#555" stroke-width="0.6"`),
    dimension([19, 1.5, 0], [19, 1.5, 6.45], "6,45", -8),
  ].join("");
}

/** Scene bounds in drawing units (the projection of the ground grid, a little cropped). */
const SCENE = { x: -235, y: -95, width: 580, height: 425 };

/** The architecture drawing in width × height: whole house (meet) or filling the box (slice). */
function architecture(width, height, { blur = 0, fit = "meet" } = {}) {
  const view = `${SCENE.x} ${SCENE.y} ${SCENE.width} ${SCENE.height}`;
  const filter = blur
    ? `<filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${blur}"/></filter>`
    : "";
  return `${filter}<rect width="${width}" height="${height}" fill="#fbfbfa"/>
    <svg width="${width}" height="${height}" viewBox="${view}" preserveAspectRatio="xMidYMid ${fit}"${blur ? ' filter="url(#b)"' : ""}>${blur ? "" : "<style>line,polygon,circle{vector-effect:non-scaling-stroke}</style>"}${architectureScene()}</svg>`;
}

/** Frosted glass: the drawing blurred behind a milky veil with a fine grain and a soft light. */
function glass(width, height) {
  return `<defs>
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/>
        <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.07 0"/>
      </filter>
      <linearGradient id="light" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="rgba(255,255,255,0.55)"/><stop offset="0.5" stop-color="rgba(255,255,255,0.1)"/><stop offset="1" stop-color="rgba(255,255,255,0.35)"/>
      </linearGradient>
    </defs>
    ${architecture(width, height, { blur: 5, fit: "slice" })}
    <rect width="${width}" height="${height}" fill="rgba(243,245,247,0.5)"/>
    <rect width="${width}" height="${height}" fill="url(#light)"/>
    <rect width="${width}" height="${height}" filter="url(#grain)"/>`;
}

function sidebar() {
  // 164 × 314, left of the welcome and finish pages; the right edge fades into the page colour.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="164" height="314" viewBox="0 0 164 314">
    ${glass(164, 314)}
    <defs><linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0.75" stop-color="${GLASS}" stop-opacity="0"/><stop offset="1" stop-color="${GLASS}" stop-opacity="0.9"/></linearGradient></defs>
    <rect width="164" height="314" fill="url(#edge)"/>
    <line x1="0.5" y1="0" x2="0.5" y2="314" stroke="rgba(255,255,255,0.9)"/>
    ${logo(22, 40, 120)}
    <text x="82" y="190" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="600" letter-spacing="4" fill="${INK}">NOVIKOV</text>
    <text x="82" y="208" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="9.5" letter-spacing="4.5" fill="#555">CAD · BIM</text>
  </svg>`;
}

function header() {
  // 150 × 57, top right of the inner pages; fades into the page colour on the left.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="57" viewBox="0 0 150 57">
    ${glass(150, 57)}
    <defs><linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${GLASS}" stop-opacity="1"/><stop offset="0.45" stop-color="${GLASS}" stop-opacity="0"/></linearGradient></defs>
    <rect width="150" height="57" fill="url(#fade)"/>
    ${logo(98, 13, 31)}
    <text x="94" y="27" text-anchor="end" font-family="Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="600" letter-spacing="1.6" fill="${INK}">NOVIKOV</text>
    <text x="94" y="40" text-anchor="end" font-family="Segoe UI, Arial, sans-serif" font-size="8" letter-spacing="2" fill="#555">CAD · BIM</text>
  </svg>`;
}

/** The drawing shown while installing; installer.nsh scales it to the page (1×, 1.5× and 2×). */
const PROGRESS_PICTURE = { width: 450, height: 170 };
function progressPicture(scale) {
  const w = Math.round(PROGRESS_PICTURE.width * scale),
    h = Math.round(PROGRESS_PICTURE.height * scale);
  return {
    w,
    h,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${architecture(w, h)}
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="#d6d9dd"/>
    </svg>`,
  };
}

/** The N next to the progress bar, on the page colour. */
function progressLogo(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${GLASS}"/>
    ${logo(0, 0, size, { bar: false })}
  </svg>`;
}

// One window for all pictures: without a graphics card a second window fails to load.
let shared = null;
async function renderOn(svg, width, height, background) {
  const window = (shared ??= new BrowserWindow({
    width: 1000,
    height: 700,
    show: false,
    frame: false,
    useContentSize: true,
    webPreferences: { backgroundThrottling: false },
  }));
  const html = `<!doctype html><html><head><style>html,body{margin:0;background:${background};overflow:hidden}svg{display:block}text{opacity:0.99}</style></head><body>${svg}</body></html>`;
  await window.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
  await new Promise((r) => setTimeout(r, 150));
  const image = await window.webContents.capturePage({ x: 0, y: 0, width, height });
  if (image.getSize().width !== width || image.getSize().height !== height)
    throw new Error(`Bildgröße ${JSON.stringify(image.getSize())} statt ${width} × ${height}`);
  return image.toBitmap();
}

/**
 * A transparent window needs a graphics card. So the picture is drawn once on black and once on
 * white; the difference gives the transparency of each pixel.
 */
async function render(svg, width, height) {
  const black = await renderOn(svg, width, height, "#000");
  const white = await renderOn(svg, width, height, "#fff");
  const bgra = Buffer.alloc(black.length);
  for (let i = 0; i < black.length; i += 4) {
    const alpha = Math.max(
      0,
      Math.min(
        255,
        255 -
          Math.max(white[i] - black[i], white[i + 1] - black[i + 1], white[i + 2] - black[i + 2]),
      ),
    );
    for (let c = 0; c < 3; c++)
      bgra[i + c] = alpha ? Math.min(255, Math.round((black[i + c] * 255) / alpha)) : 0;
    bgra[i + 3] = alpha;
  }
  return nativeImage.createFromBitmap(bgra, { width, height });
}

/** 24-bit BMP (bottom-up), as NSIS wants it; alpha is composed onto white. */
function bmp(image) {
  const { width, height } = image.getSize();
  const bgra = image.toBitmap();
  const row = Math.ceil((width * 3) / 4) * 4;
  const data = Buffer.alloc(row * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const a = bgra[i + 3] / 255;
      const o = (height - 1 - y) * row + x * 3;
      for (let c = 0; c < 3; c++) data[o + c] = Math.round(bgra[i + c] * a + 255 * (1 - a));
    }
  const head = Buffer.alloc(54);
  head.write("BM", 0);
  head.writeUInt32LE(54 + data.length, 2);
  head.writeUInt32LE(54, 10);
  head.writeUInt32LE(40, 14);
  head.writeInt32LE(width, 18);
  head.writeInt32LE(height, 22);
  head.writeUInt16LE(1, 26);
  head.writeUInt16LE(24, 28);
  head.writeUInt32LE(data.length, 34);
  head.writeInt32LE(2835, 38);
  head.writeInt32LE(2835, 42);
  return Buffer.concat([head, data]);
}

/** ICO with PNG images (Windows Vista and later). */
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, png }, k) => {
    const e = 6 + 16 * k;
    head.writeUInt8(size >= 256 ? 0 : size, e);
    head.writeUInt8(size >= 256 ? 0 : size, e + 1);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.png)]);
}

// Software drawing at scale 1: works without a graphics card and gives exact pixel sizes.
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("force-device-scale-factor", "1");
app.whenReady().then(async () => {
  try {
    fs.mkdirSync(out, { recursive: true });
    const sizes = [16, 24, 32, 48, 64, 128, 256];
    const pngs = [];
    for (const size of sizes)
      pngs.push({ size, png: (await render(icon(size), size, size)).toPNG() });
    fs.writeFileSync(path.join(out, "icon.ico"), ico(pngs));
    fs.writeFileSync(path.join(out, "icon.png"), (await render(icon(512), 512, 512)).toPNG());
    // Favicon of the program surface (docs/INSTALLER.md, LO1): the same tile as the icon.
    const pub = path.join(__dirname, "..", "public");
    fs.writeFileSync(path.join(pub, "favicon.svg"), icon(32).replace(/>\s+</g, "><").trim() + "\n");
    fs.writeFileSync(path.join(pub, "favicon.png"), (await render(icon(32), 32, 32)).toPNG());
    const side = await render(sidebar(), 164, 314);
    fs.writeFileSync(path.join(out, "installerSidebar.bmp"), bmp(side));
    fs.writeFileSync(path.join(out, "installerSidebar.png"), side.toPNG());
    const top = await render(header(), 150, 57);
    fs.writeFileSync(path.join(out, "installerHeader.bmp"), bmp(top));
    fs.writeFileSync(path.join(out, "installerHeader.png"), top.toPNG());
    for (const [scale, suffix] of [
      [1, ""],
      [1.5, "@1.5x"],
      [2, "@2x"],
    ]) {
      const picture = progressPicture(scale);
      const image = await render(picture.svg, picture.w, picture.h);
      fs.writeFileSync(path.join(out, `installerArchitecture${suffix}.bmp`), bmp(image));
      if (scale === 1) fs.writeFileSync(path.join(out, "installerArchitecture.png"), image.toPNG());
      const size = Math.round(36 * scale);
      fs.writeFileSync(
        path.join(out, `installerLogo${suffix}.bmp`),
        bmp(await render(progressLogo(size), size, size)),
      );
    }
    console.log("installer-art ok: " + fs.readdirSync(out).join(", "));
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
  app.quit();
});
