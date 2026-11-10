// Desktop shell (docs/DESKTOP.md): serves the built app from the program folder under its own
// secure address instead of file://, so module workers, WebAssembly and storage behave as in the
// browser. Pure functions; main.ts wires them to Electron.
import path from "node:path";

export const APP_SCHEME = "novikov";
export const APP_HOST = "app";
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
/** Static app shell written by the desktop build (TanStack Start SPA mode). */
export const SHELL = "_shell.html";

/**
 * Only the program's own files run code. Google Fonts stay allowed until the fonts are bundled
 * (docs/DESKTOP.md, open points); without network the system fonts are used.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
};

export function contentType(file: string): string {
  return TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
}

/**
 * Maps a request to a file inside `root`, or null to refuse it. Route paths without a file
 * extension get the app shell; anything leaving `root` is refused.
 */
export function rendererFile(root: string, requestUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(requestUrl);
  } catch {
    return null;
  }
  if (url.protocol !== `${APP_SCHEME}:` || url.host !== APP_HOST) return null;
  let pathname: string;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  // Backslashes, drive colons and NUL never occur in built file names; refusing them keeps the
  // check the same on Windows and macOS.
  if (/[\\:\0]/.test(pathname)) return null;
  const relative = pathname.replace(/^\/+/, "");
  const base = path.resolve(root);
  if (relative === "" || !path.extname(relative)) return path.join(base, SHELL);
  const file = path.resolve(base, relative);
  return file.startsWith(base + path.sep) ? file : null;
}

/** Navigation may stay inside the app (or the dev server); everything else leaves the window. */
export function isInsideApp(url: string, devOrigin: string | null): boolean {
  try {
    const target = new URL(url);
    if (devOrigin) return target.origin === devOrigin;
    return target.protocol === `${APP_SCHEME}:` && target.host === APP_HOST;
  } catch {
    return false;
  }
}

/** Links that may open in the system browser; other schemes are dropped. */
export function isExternalLink(url: string): boolean {
  try {
    return ["https:", "mailto:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}
