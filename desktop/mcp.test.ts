import test from "node:test";
import assert from "node:assert/strict";
import { handleMcpMessage, MCP_VERSIONS, type McpToolHost } from "./mcp-protocol.ts";
import {
  createMcpServer,
  MCP_DEFAULT_PORT,
  mcpUrl,
  newMcpToken,
  parseMcpSettings,
  refuseMcpRequest,
} from "./mcp-server.ts";

// MCP connection (docs/MCP.md): protocol messages, the checks before a request counts, and the
// real local HTTP end.
const SERVER = { name: "novikov-cad", title: "NOVIKOV CAD", version: "0.0.0" };
const TOOL = { name: "novikov_echo", description: "Echo", inputSchema: { type: "object" } };
const host: McpToolHost = {
  list: async () => [TOOL],
  call: async (name, args) => ({ text: JSON.stringify({ name, args }), isError: false }),
};
const ask = (message: unknown, with_ = host) => handleMcpMessage(message, with_, SERVER);
type Body = {
  id: unknown;
  result: { protocolVersion: string; capabilities: unknown; serverInfo: unknown };
  error: { code: number; message: string };
};
const body = (reply: Awaited<ReturnType<typeof ask>>) =>
  "body" in reply ? (reply.body as Body) : null;

test("protocol: initialize names a version both sides speak, tools and the server", async () => {
  const reply = await ask({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "t" } },
  });
  assert.equal(reply.status, 200);
  assert.equal(body(reply)!["id"], 1);
  assert.equal(body(reply)!["result"].protocolVersion, "2025-03-26");
  assert.deepEqual(body(reply)!["result"].capabilities, { tools: { listChanged: false } });
  assert.deepEqual(body(reply)!["result"].serverInfo, SERVER);
  // An unknown version is answered with the newest the program speaks.
  const other = await ask({
    jsonrpc: "2.0",
    id: "a",
    method: "initialize",
    params: { protocolVersion: "1999-01-01" },
  });
  assert.equal(body(other)!["result"].protocolVersion, MCP_VERSIONS[0]);
});

test("protocol: tools are listed and called; notifications get no answer", async () => {
  const list = await ask({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.deepEqual(body(list)!["result"], { tools: [TOOL] });
  const call = await ask({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "novikov_echo", arguments: { a: 1 } },
  });
  assert.deepEqual(body(call)!["result"], {
    content: [{ type: "text", text: '{"name":"novikov_echo","args":{"a":1}}' }],
    isError: false,
  });
  assert.deepEqual(await ask({ jsonrpc: "2.0", method: "notifications/initialized" }), {
    status: 202,
  });
  assert.deepEqual(await ask({ jsonrpc: "2.0", id: 9, result: {} }), { status: 202 });
  assert.deepEqual(body(await ask({ jsonrpc: "2.0", id: 4, method: "ping" }))!["result"], {});
});

test("protocol: errors carry JSON-RPC codes and never throw", async () => {
  const code = async (message: unknown, with_ = host) =>
    body(await ask(message, with_))!["error"].code;
  assert.equal(await code({ jsonrpc: "2.0", id: 1, method: "resources/list" }), -32601);
  assert.equal(await code({ jsonrpc: "2.0", id: 1, method: "tools/call", params: {} }), -32602);
  assert.equal(
    await code({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "nix" } }),
    -32602,
  );
  assert.equal((await ask("hallo")).status, 400);
  assert.equal((await ask([{ jsonrpc: "2.0", id: 1, method: "ping" }])).status, 400);
  assert.equal((await ask({ jsonrpc: "1.0", id: 1, method: "ping" })).status, 400);
  // The app does not answer (no window): an internal error with its German reason.
  const closed: McpToolHost = {
    list: async () => {
      throw new Error("In NOVIKOV CAD ist kein Projektfenster offen.");
    },
    call: host.call,
  };
  const failed = body(await ask({ jsonrpc: "2.0", id: 5, method: "tools/list" }, closed))!;
  assert.equal(failed["error"].code, -32603);
  assert.match(failed["error"].message, /kein Projektfenster/);
});

test("settings: off by default, a stored key is kept, anything unreadable is the safe default", () => {
  const fresh = parseMcpSettings(null);
  assert.equal(fresh.enabled, false);
  assert.equal(fresh.port, MCP_DEFAULT_PORT);
  assert.match(fresh.token, /^[0-9a-f]{64}$/);
  assert.notEqual(parseMcpSettings(null).token, fresh.token);
  const token = newMcpToken();
  assert.deepEqual(parseMcpSettings(JSON.stringify({ enabled: true, token, port: 50000 })), {
    enabled: true,
    token,
    port: 50000,
  });
  for (const text of [
    "{",
    "null",
    '"x"',
    JSON.stringify({ enabled: "ja", token: "kurz", port: 80 }),
  ]) {
    const safe = parseMcpSettings(text);
    assert.equal(safe.enabled, false);
    assert.equal(safe.port, MCP_DEFAULT_PORT);
    assert.match(safe.token, /^[0-9a-f]{64}$/);
  }
  assert.equal(mcpUrl(47821), "http://127.0.0.1:47821/mcp");
});

test("requests: only this computer, only with the key, only POST with JSON", () => {
  const token = newMcpToken();
  const good = {
    method: "POST",
    url: "/mcp",
    headers: {
      host: "127.0.0.1:47821",
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
  };
  const status = (change: object, headers: object = {}) =>
    refuseMcpRequest(
      { ...good, ...change, headers: { ...good.headers, ...headers } },
      { token },
      47821,
    )?.status ?? null;
  assert.equal(status({}), null);
  assert.equal(status({}, { host: "localhost:47821" }), null);
  assert.equal(status({}, { "mcp-protocol-version": "2025-06-18" }), null);
  assert.equal(status({}, { origin: "http://localhost:3000" }), null);
  assert.equal(status({ url: "/" }), 404);
  // DNS rebinding and web pages: a foreign host name or origin is refused before the key.
  assert.equal(status({}, { host: "evil.example:47821" }), 403);
  assert.equal(status({}, { host: "127.0.0.1:1" }), 403);
  assert.equal(status({}, { origin: "https://evil.example" }), 403);
  assert.equal(status({}, { origin: "null" }), 403);
  assert.equal(status({}, { authorization: undefined }), 401);
  assert.equal(status({}, { authorization: `Bearer ${newMcpToken()}` }), 401);
  assert.equal(status({}, { authorization: token }), 401);
  assert.equal(status({ method: "GET" }), 405);
  assert.equal(status({ method: "DELETE" }), 405);
  assert.equal(status({}, { "content-type": "text/plain" }), 415);
  assert.equal(status({}, { "mcp-protocol-version": "1999-01-01" }), 400);
});

test("the local HTTP end answers a client and refuses a wrong key", async () => {
  const token = newMcpToken();
  const methods: string[] = [];
  const server = createMcpServer({
    settings: () => ({ token }),
    host,
    server: SERVER,
    onMessage: (method) => methods.push(method),
  });
  const port = await server.start(0);
  try {
    const post = (message: unknown, key = token) =>
      fetch(mcpUrl(port), {
        method: "POST",
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: typeof message === "string" ? message : JSON.stringify(message),
      });
    const started = await post({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t" } },
    });
    assert.equal(started.status, 200);
    assert.match(started.headers.get("content-type") ?? "", /^application\/json/);
    assert.equal((await started.json()).result.serverInfo.name, "novikov-cad");
    const noted = await post({ jsonrpc: "2.0", method: "notifications/initialized" });
    assert.equal(noted.status, 202);
    assert.equal(await noted.text(), "");
    const called = await post({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "novikov_echo", arguments: { x: 2 } },
    });
    assert.equal(
      (await called.json()).result.content[0].text,
      '{"name":"novikov_echo","args":{"x":2}}',
    );
    assert.deepEqual(methods, ["initialize", "notifications/initialized", "tools/call"]);
    assert.equal(
      (await post({ jsonrpc: "2.0", id: 3, method: "ping" }, newMcpToken())).status,
      401,
    );
    const broken = await post("{nicht json");
    assert.equal(broken.status, 400);
    assert.equal((await broken.json()).error.code, -32700);
    assert.equal(
      (await fetch(mcpUrl(port), { headers: { authorization: `Bearer ${token}` } })).status,
      405,
    );
    assert.equal((await post("x".repeat(1024 * 1024 + 10))).status, 413);
  } finally {
    await server.stop();
  }
  assert.equal(server.port, null);
  await assert.rejects(fetch(mcpUrl(port), { method: "POST" }));
});
