// Start screen (docs/INSTALLER.md, LG3): a small frosted glass window with the N while the main
// window loads. Pure helpers here (tested); the window itself lives in main.ts.

/** Windows 11 22H2 (build 22621) and later draw acrylic behind a window (backgroundMaterial). */
export function supportsAcrylic(platform: string, release: string): boolean {
  if (platform !== "win32") return false;
  const build = Number(release.split(".")[2]);
  return Number.isFinite(build) && build >= 22621;
}

/** The start screen as a self-contained page: no script, no request, only the inline logo. */
export function splashHtml(logoSvg: string, glass: boolean): string {
  const svg = logoSvg.replace(/<!--[\s\S]*?-->/g, "").trim();
  if (!svg.startsWith("<svg") || /<script|on\w+=|href=/i.test(svg))
    throw new Error("Das Logo ist keine einfache SVG-Grafik.");
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>NOVIKOV CAD</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;cursor:default;user-select:none}
body{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;
  font-family:"Segoe UI Variable Display","Segoe UI",system-ui,Arial,sans-serif;
  background:${glass ? "rgba(252,253,254,0.86)" : "#ffffff"};border:1px solid rgba(0,0,0,0.08)}
.logo{width:112px;height:112px}.logo svg{width:100%;height:100%;display:block}
.name{margin-top:12px;font-size:15px;font-weight:600;letter-spacing:5px;color:#111;padding-left:5px}
.sub{margin-top:3px;font-size:10px;letter-spacing:5px;color:#555;padding-left:5px}
.bar{margin-top:22px;width:176px;height:3px;border-radius:2px;background:rgba(0,0,0,0.09);overflow:hidden;position:relative}
.bar::after{content:"";position:absolute;top:0;bottom:0;left:0;width:38%;border-radius:2px;background:#111;
  animation:run 1.25s ease-in-out infinite}
@keyframes run{from{transform:translateX(-100%)}to{transform:translateX(265%)}}
@media (prefers-reduced-motion: reduce){.bar::after{animation:none;width:100%;opacity:.35}}
</style></head>
<body><div class="logo">${svg}</div><div class="name">NOVIKOV</div><div class="sub">CAD · BIM</div>
<div class="bar" role="progressbar" aria-label="NOVIKOV CAD wird gestartet"></div></body></html>`;
}
