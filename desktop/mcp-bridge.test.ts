import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createMcpServer, newMcpToken } from "./mcp-server.ts";
import type { McpToolHost } from "./mcp-protocol.ts";
// @ts-expect-error plain JavaScript without types: the bridge runs with Node alone
import { createBridge, settingsFolder } from "../scripts/novikov-mcp-bridge.mjs";

// The bridge for AI programs that start a local tool as a program (docs/MCP.md, part 3).
const TOOL = { name: "novikov_echo", description: "Echo", inputSchema: { type: "object" } };
const host: McpToolHost = {
  list: async () => [TOOL],
  call: async (name, args) => ({ text: JSON.stringify({ name, args }), isError: false }),
};
const SERVER = { name: "novikov-cad", title: "NOVIKOV CAD", version: "0.0.0" };
type Message = {
  id?: unknown;
  result: {
    serverInfo: { version: string };
    protocolVersion: string;
    instructions: string;
    tools: unknown[];
    content: { text: string }[];
    isError: boolean;
  };
  error?: { code: number; message: string };
};

async function setup(enabled = true) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "novikov-bridge-"));
  const token = newMcpToken();
  const server = createMcpServer({ settings: () => ({ token }), host, server: SERVER });
  const port = await server.start(0);
  fs.writeFileSync(path.join(folder, "mcp.json"), JSON.stringify({ enabled, token, port }));
  const written: Message[] = [];
  const bridge = createBridge({ folder, write: (message: Message) => written.push(message) });
  const send = async (message: object) => {
    await bridge.handle(JSON.stringify(message));
    return written.at(-1);
  };
  const end = async () => {
    await server.stop();
    fs.rmSync(folder, { recursive: true, force: true });
  };
  return { folder, token, port, server, written, bridge, send, end };
}
const INIT = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t" } },
};
const CALL = {
  jsonrpc: "2.0",
  id: 3,
  method: "tools/call",
  params: { name: "novikov_echo", arguments: { a: 1 } },
};

test("the bridge passes messages to the running program and its answers back", async () => {
  const s = await setup();
  try {
    assert.equal((await s.send(INIT))!.result.serverInfo.version, "0.0.0");
    // Notifications get no answer.
    const before = s.written.length;
    await s.bridge.handle(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
    assert.equal(s.written.length, before);
    assert.deepEqual((await s.send({ jsonrpc: "2.0", id: 2, method: "tools/list" }))!.result, {
      tools: [TOOL],
    });
    assert.equal(
      (await s.send(CALL))!.result.content[0].text,
      '{"name":"novikov_echo","args":{"a":1}}',
    );
    // The key is read from the program's settings; the tool list is kept for the next start.
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(s.folder, "mcp-tools.json"), "utf8")), [
      TOOL,
    ]);
    // Empty lines are nothing; broken input is answered as a protocol error, never thrown.
    await s.bridge.handle("   ");
    await s.bridge.handle("{kaputt");
    assert.equal(s.written.at(-1)!.error!.code, -32700);
    await s.bridge.handle("[1,2]");
    assert.equal(s.written.at(-1)!.error!.code, -32600);
  } finally {
    await s.end();
  }
});

test("program closed: the AI program still sees the tools and reads why nothing happens", async () => {
  const s = await setup();
  await s.send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  await s.server.stop();
  try {
    const init = (await s.send(INIT))!;
    assert.equal(init.result.protocolVersion, "2025-06-18");
    assert.match(init.result.instructions, /NOVIKOV CAD läuft nicht/);
    assert.deepEqual((await s.send({ jsonrpc: "2.0", id: 4, method: "ping" }))!.result, {});
    assert.deepEqual((await s.send({ jsonrpc: "2.0", id: 5, method: "tools/list" }))!.result, {
      tools: [TOOL],
    });
    const call = (await s.send(CALL))!;
    assert.equal(call.result.isError, true);
    assert.match(call.result.content[0].text, /Programm starten/);
    assert.equal(
      (await s.send({ jsonrpc: "2.0", id: 6, method: "resources/list" }))!.error!.code,
      -32603,
    );
  } finally {
    fs.rmSync(s.folder, { recursive: true, force: true });
  }
});

test("switched off, never started, wrong key: each with its own sentence", async () => {
  const off = await setup(false);
  try {
    assert.match((await off.send(CALL))!.result.content[0].text, /ausgeschaltet/);
    assert.deepEqual((await off.send({ jsonrpc: "2.0", id: 2, method: "tools/list" }))!.result, {
      tools: [],
    });
    // The key in the file no longer fits the running program.
    fs.writeFileSync(
      path.join(off.folder, "mcp.json"),
      JSON.stringify({ enabled: true, token: newMcpToken(), port: off.port }),
    );
    assert.match((await off.send(CALL))!.result.content[0].text, /Zugangsschlüssel abgelehnt/);
  } finally {
    await off.end();
  }
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "novikov-bridge-"));
  try {
    const written: Message[] = [];
    const bridge = createBridge({ folder: empty, write: (m: Message) => written.push(m) });
    await bridge.handle(JSON.stringify(CALL));
    assert.match(written[0]!.result.content[0].text, /noch nicht mit KI-Anschluss gestartet/);
  } finally {
    fs.rmSync(empty, { recursive: true, force: true });
  }
});

test("the settings folder is the program's own, per system", () => {
  assert.equal(
    settingsFolder({ APPDATA: "C:\\Users\\x\\AppData\\Roaming" }, "win32", "C:\\Users\\x"),
    path.join("C:\\Users\\x\\AppData\\Roaming", "NOVIKOV CAD"),
  );
  assert.equal(
    settingsFolder({}, "darwin", "/Users/x"),
    path.join("/Users/x", "Library", "Application Support", "NOVIKOV CAD"),
  );
  assert.equal(
    settingsFolder({}, "linux", "/home/x"),
    path.join("/home/x", ".config", "NOVIKOV CAD"),
  );
  assert.equal(settingsFolder({ NOVIKOV_MCP_FOLDER: "/tmp/n" }, "linux", "/home/x"), "/tmp/n");
});

test("as a program: one message per line in, one answer per line out, nothing else", async () => {
  const s = await setup();
  try {
    const script = fileURLToPath(new URL("../scripts/novikov-mcp-bridge.mjs", import.meta.url));
    const child = spawn(process.execPath, [script], {
      env: { ...process.env, NOVIKOV_MCP_FOLDER: s.folder },
      stdio: ["pipe", "pipe", "pipe"],
    });
    let out = "",
      err = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", (chunk) => (err += chunk));
    child.stdin.write(JSON.stringify(INIT) + "\n");
    child.stdin.write(
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n",
    );
    child.stdin.write(JSON.stringify(CALL) + "\n");
    child.stdin.end();
    const code = await new Promise((resolve) => child.on("close", resolve));
    assert.equal(code, 0);
    assert.equal(err, "");
    const lines = out
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Message);
    assert.deepEqual(lines.map((l) => l.id).sort(), [1, 3]);
    assert.equal(
      lines.find((l) => l.id === 3)!.result.content[0].text,
      '{"name":"novikov_echo","args":{"a":1}}',
    );
  } finally {
    await s.end();
  }
});
