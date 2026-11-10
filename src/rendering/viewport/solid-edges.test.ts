import test from "node:test";
import assert from "node:assert/strict";
import { createSolidEdges, EDGE_STEP_METRES } from "./solid-edges.ts";

/** A WebGL stand-in that records calls; extensions only when asked for. */
function recordingGl(extensions: boolean) {
  const calls: { name: string; args: unknown[] }[] = [];
  let serial = 0;
  const constants: Record<string, number> = { FRAMEBUFFER_COMPLETE: 36053 };
  const methods: Record<string, (...args: unknown[]) => unknown> = {
    getExtension: () => (extensions ? {} : null),
    createProgram: () => ({ id: serial++ }),
    createShader: () => ({ id: serial++ }),
    createBuffer: () => ({ id: serial++ }),
    createTexture: () => ({ id: serial++ }),
    createFramebuffer: () => ({ id: serial++ }),
    getProgramParameter: () => true,
    getShaderParameter: () => true,
    getAttribLocation: (_program, name) =>
      ({ position: 0, priority: 2, opacity: 3, corner: 0 })[name as string],
    getUniformLocation: (_program, name) => ({ name }),
    checkFramebufferStatus: () => 36053,
  };
  const gl = new Proxy(
    {},
    {
      get: (_target, key: string) =>
        key in constants
          ? constants[key]
          : (...args: unknown[]) => {
              calls.push({ name: key, args });
              return methods[key]?.(...args);
            },
    },
  ) as unknown as WebGLRenderingContext;
  const shader = (type: number) => gl.createShader(type)!;
  return { gl, calls, shader };
}

test("without the WebGL extensions the model is drawn without contour", () => {
  const { gl, shader } = recordingGl(false);
  assert.equal(createSolidEdges(gl, shader), null);
});

test("contour: normal pass into its own target, one screen triangle over the model", () => {
  const { gl, calls, shader } = recordingGl(true);
  const edges = createSolidEdges(gl, shader)!;
  assert.ok(edges);
  let geometry = 0;
  edges.draw(800, 600, new Float32Array(16), 1 / 200, (locations) => {
    geometry++;
    assert.deepEqual(locations, { position: 0, priority: 2, opacity: 3 });
  });
  assert.equal(geometry, 1);
  const binds = calls.filter((c) => c.name === "bindFramebuffer").map((c) => c.args[1]);
  // Resize binds once to attach, then the normal pass renders into it and returns to screen.
  assert.equal(binds.at(-1), null);
  assert.ok(binds.slice(0, -1).some((target) => target !== null));
  const screen = calls.filter((c) => c.name === "drawArrays");
  assert.deepEqual(screen.at(-1)!.args.slice(1), [0, 3]);
  // Metres to depth units, never below the display priority step.
  const limit = calls.find(
    (c) => c.name === "uniform1f" && (c.args[0] as { name: string }).name === "stepLimit",
  )!;
  assert.equal(limit.args[1], EDGE_STEP_METRES / 200);
  edges.draw(800, 600, new Float32Array(16), 1e-6, () => {});
  const second = calls.filter(
    (c) => c.name === "uniform1f" && (c.args[0] as { name: string }).name === "stepLimit",
  );
  assert.equal(second.at(-1)!.args[1], 2e-5);
  // The textures are sized once per canvas size.
  assert.equal(calls.filter((c) => c.name === "texImage2D").length, 2);
  edges.draw(1024, 600, new Float32Array(16), 1 / 200, () => {});
  assert.equal(calls.filter((c) => c.name === "texImage2D").length, 4);
  edges.dispose();
  assert.equal(calls.filter((c) => c.name === "deleteProgram").length, 2);
  assert.equal(calls.filter((c) => c.name === "deleteFramebuffer").length, 1);
});
