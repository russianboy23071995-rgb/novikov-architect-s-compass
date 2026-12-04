/*
 * Program icon and installer pictures (docs/INSTALLER.md): drawn as SVG, rasterised by Electron
 * (hidden window, no new dependency) and written as PNG, ICO and 24-bit BMP into desktop/build/.
 *
 *   node_modules/electron/dist/electron.exe scripts/installer-art.cjs
 *
 * The motif is the favicon's: an „N“ drawn with construction lines, here light on a dark
 * blueprint tile, with a small golden star (the star of the status bar, docs/EASTER_EGG.md).
 */
const { app, BrowserWindow, nativeImage } = require("electron");
const fs = require("fs");
const path = require("path");

const out = path.join(__dirname, "..", "desktop", "build");

const INK_TOP = "#18294a";
const INK_BOTTOM = "#0a1226";
const LINE = "#eef3ff";
const CONSTRUCTION = "rgba(160, 195, 255, 0.55)";
const GOLD = "#f5c451";

/** Four-pointed star centred at (x, y) with radius r. */
const star = (x, y, r, fill) => {
  const k = r * 0.28;
  return `<path d="M ${x} ${y - r} L ${x + k} ${y - k} L ${x + r} ${y} L ${x + k} ${y + k} L ${x} ${y + r} L ${x - k} ${y + k} L ${x - r} ${y} L ${x - k} ${y - k} Z" fill="${fill}"/>`;
};

/** The N in a 256 box: strokes, construction lines overshooting the ends. */
function mark({ stroke = 15, construction = 2.5, overshoot = 20, colour = LINE } = {}) {
  const l = 80,
    r = 176,
    t = 68,
    b = 188;
  const o = overshoot;
  const dx = r - l,
    dy = b - t,
    len = Math.hypot(dx, dy);
  // Stems as rectangles, the diagonal as a parallelogram from the top of the left stem to the
  // foot of the right one, a little wider so that it looks as strong as the stems.
  const h = stroke / 2,
    d = stroke * 1.4;
  const ox = (dx / len) * o,
    oy = (dy / len) * o;
  return `
    <g stroke="${CONSTRUCTION}" stroke-width="${construction}" stroke-linecap="round">
      <line x1="${l}" y1="${t - o}" x2="${l}" y2="${b + o}"/>
      <line x1="${r}" y1="${t - o}" x2="${r}" y2="${b + o}"/>
      <line x1="${l - ox}" y1="${t - oy}" x2="${r + ox}" y2="${b + oy}"/>
    </g>
    <g fill="${colour}">
      <rect x="${l - h}" y="${t}" width="${stroke}" height="${b - t}"/>
      <rect x="${r - h}" y="${t}" width="${stroke}" height="${b - t}"/>
      <polygon points="${l - h},${t} ${l - h + d},${t} ${r + h},${b} ${r + h - d},${b}"/>
    </g>`;
}

function grid(width, height, step, colour) {
  let d = "";
  for (let x = step; x < width; x += step) d += `M ${x} 0 V ${height} `;
  for (let y = step; y < height; y += step) d += `M 0 ${y} H ${width} `;
  return `<path d="${d}" stroke="${colour}" stroke-width="1" fill="none"/>`;
}

function icon(size, small) {
  // Small sizes: thicker strokes, no construction lines, no grid.
  const body = small
    ? mark({ stroke: 26, construction: 0, overshoot: 0 })
    : mark({ stroke: 15, construction: 2.5, overshoot: 20 });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${INK_TOP}"/><stop offset="1" stop-color="${INK_BOTTOM}"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.78" cy="0.2" r="0.45">
        <stop offset="0" stop-color="rgba(124, 92, 255, 0.35)"/><stop offset="1" stop-color="rgba(124, 92, 255, 0)"/>
      </radialGradient>
    </defs>
    <rect x="${small ? 8 : 12}" y="${small ? 8 : 12}" width="${small ? 240 : 232}" height="${small ? 240 : 232}" rx="${small ? 44 : 52}" fill="url(#g)"/>
    <rect x="12" y="12" width="232" height="232" rx="52" fill="url(#glow)"/>
    ${small ? "" : `<clipPath id="c"><rect x="12" y="12" width="232" height="232" rx="52"/></clipPath><g clip-path="url(#c)">${grid(256, 256, 32, "rgba(140, 180, 255, 0.07)")}</g>`}
    ${body}
    ${small ? star(206, 50, 30, GOLD) : star(204, 54, 22, GOLD)}
  </svg>`;
}

function sidebar() {
  // 164 × 314, left of the welcome and finish pages.
  let stars = "";
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 70; k++) {
    const x = rnd() * 164,
      y = 200 + rnd() * 114;
    const r = rnd() < 0.1 ? 1.3 : 0.4 + rnd() * 0.6;
    stars += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="rgba(235, 240, 255, ${(0.5 + rnd() * 0.5).toFixed(2)})"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="164" height="314" viewBox="0 0 164 314">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${INK_TOP}"/><stop offset="0.6" stop-color="#0d1838"/><stop offset="1" stop-color="#060a18"/>
      </linearGradient>
      <radialGradient id="n1" cx="0.25" cy="0.82" r="0.5"><stop offset="0" stop-color="rgba(124, 92, 255, 0.45)"/><stop offset="1" stop-color="rgba(124, 92, 255, 0)"/></radialGradient>
      <radialGradient id="n2" cx="0.85" cy="0.95" r="0.45"><stop offset="0" stop-color="rgba(56, 132, 255, 0.4)"/><stop offset="1" stop-color="rgba(56, 132, 255, 0)"/></radialGradient>
      <linearGradient id="mw" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="rgba(200, 210, 255, 0)"/><stop offset="0.5" stop-color="rgba(255, 236, 255, 0.22)"/><stop offset="1" stop-color="rgba(200, 210, 255, 0)"/>
      </linearGradient>
    </defs>
    <rect width="164" height="314" fill="url(#g)"/>
    ${grid(164, 200, 16, "rgba(140, 180, 255, 0.06)")}
    <rect width="164" height="314" fill="url(#n1)"/>
    <rect width="164" height="314" fill="url(#n2)"/>
    <rect x="-60" y="246" width="300" height="34" fill="url(#mw)" transform="rotate(-24 82 263)"/>
    ${stars}
    <g transform="translate(26 22) scale(0.43)">${mark({ stroke: 13, construction: 2.5, overshoot: 26 })}</g>
    ${star(127, 34, 9, GOLD)}
    <text x="82" y="160" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="600" letter-spacing="4.5" fill="${LINE}">NOVIKOV</text>
    <text x="82" y="180" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" letter-spacing="5" fill="rgba(200, 215, 255, 0.75)">CAD · BIM</text>
  </svg>`;
}

function header() {
  // 150 × 57, top right of the inner pages (white header band).
  return `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="57" viewBox="0 0 150 57">
    <rect width="150" height="57" fill="#ffffff"/>
    <g transform="translate(97 4.5) scale(0.19)">${icon(256, false)
      .replace(/^<svg[^>]*>/, "")
      .replace(/<\/svg>\s*$/, "")}</g>
    <text x="90" y="27" text-anchor="end" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="600" letter-spacing="1.6" fill="${INK_TOP}">NOVIKOV</text>
    <text x="90" y="40" text-anchor="end" font-family="Segoe UI, Arial, sans-serif" font-size="8.5" letter-spacing="2" fill="#5a6782">CAD · BIM</text>
  </svg>`;
}

// One window for all pictures: without a graphics card a second window fails to load.
let shared = null;
async function renderOn(svg, width, height, background) {
  const window = (shared ??= new BrowserWindow({
    width: 640,
    height: 640,
    show: false,
    frame: false,
    useContentSize: true,
    webPreferences: { backgroundThrottling: false },
  }));
  const html = `<!doctype html><html><head><style>html,body{margin:0;background:${background};overflow:hidden}svg{display:block}</style></head><body>${svg}</body></html>`;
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
      pngs.push({ size, png: (await render(icon(size, size <= 32), size, size)).toPNG() });
    fs.writeFileSync(path.join(out, "icon.ico"), ico(pngs));
    fs.writeFileSync(
      path.join(out, "icon.png"),
      (await render(icon(512, false), 512, 512)).toPNG(),
    );
    const side = await render(sidebar(), 164, 314);
    fs.writeFileSync(path.join(out, "installerSidebar.bmp"), bmp(side));
    fs.writeFileSync(path.join(out, "installerSidebar.png"), side.toPNG());
    const top = await render(header(), 150, 57);
    fs.writeFileSync(path.join(out, "installerHeader.bmp"), bmp(top));
    fs.writeFileSync(path.join(out, "installerHeader.png"), top.toPNG());
    console.log("installer-art ok: " + fs.readdirSync(out).join(", "));
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
  app.quit();
});
