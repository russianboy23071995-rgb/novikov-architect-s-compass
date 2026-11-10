import { CAD_TURQUOISE_RGB } from "./highlight.ts";
import { outlineTriangles } from "./selection-outline.ts";
import type { OutlineEdge } from "./selection-outline.ts";
import { cameraMatrix } from "../../geometry/projections/camera-matrix.ts";
import { createSolidBufferCache, SOLID_VERTEX_FLOATS } from "./solid-buffer.ts";
import type { Vector3 } from "../../geometry/projections/orthographic.ts";
import type { ProjectionState } from "./projection-state.ts";
import type { DisplaySurfaces } from "./layer-display.ts";
import { createSolidEdges } from "./solid-edges.ts";
import type { EdgeGeometry } from "./solid-edges.ts";
export function createMatrixResources(
  canvas: HTMLCanvasElement,
  solid: DisplaySurfaces,
  origin: Vector3,
  selected: ReadonlySet<string>,
) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
  if (!gl)
    throw new Error("WebGL is unavailable. Use the 2D view or enable graphics acceleration.");
  const shader = (type: number, source: string) => {
    const result = gl.createShader(type)!;
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
      gl.deleteShader(result);
      throw new Error("3D shader could not be compiled.");
    }
    return result;
  };
  const vertex = shader(
    gl.VERTEX_SHADER,
    // Higher display priority wins on coincident faces: a depth step far below model
    // precision (1e-5 of the NDC range, about 0.5 mm at 100 m depth) instead of flicker.
    "attribute vec3 position; attribute vec3 color; attribute float priority; attribute float opacity; uniform mat4 camera; varying vec3 vColor; varying float vOpacity; void main(){gl_Position=camera*vec4(position,1.0);gl_Position.z-=priority*1e-5*gl_Position.w;vColor=color;vOpacity=opacity;}",
  );
  const fragment = shader(
    gl.FRAGMENT_SHADER,
    // Two passes (G1): opaque faces first with depth writes, then glass blended over them.
    "precision mediump float; varying vec3 vColor; varying float vOpacity; uniform float glassPass; void main(){if((vOpacity<0.999)!=(glassPass>0.5))discard;gl_FragColor=vec4(vColor,vOpacity);}",
  );
  const program = gl.createProgram()!;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    throw new Error("3D renderer could not be initialized.");
  }
  const buffer = gl.createBuffer(),
    borderBuffer = gl.createBuffer();
  // IFC references (docs/IFC_REFERENZ.md, I2): their own buffer, made with the first reference
  // and uploaded only when they change.
  let referenceBuffer: WebGLBuffer | null = null,
    referenceCount = 0,
    referenceData: Float32Array | null = null;
  const updateReferences = (data: Float32Array | null) => {
    if (data === referenceData) return;
    referenceData = data;
    referenceCount = data ? data.length / SOLID_VERTEX_FLOATS : 0;
    if (!data) return;
    referenceBuffer ??= gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, referenceBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  };
  const position = gl.getAttribLocation(program, "position"),
    color = gl.getAttribLocation(program, "color"),
    priority = gl.getAttribLocation(program, "priority"),
    opacity = gl.getAttribLocation(program, "opacity");
  const glassPass = gl.getUniformLocation(program, "glassPass");
  const stride = SOLID_VERTEX_FLOATS * 4;
  const cameraUniform = gl.getUniformLocation(program, "camera");
  const cache = createSolidBufferCache();
  // Contour over the model (docs/DARSTELLUNG_3D.md, K2); null where the browser lacks it.
  const edges = createSolidEdges(gl, shader);
  let localOrigin: Vector3 = [...origin],
    vertexCount = 0;
  const update = (
    next: DisplaySurfaces,
    nextOrigin: Vector3,
    nextSelected: ReadonlySet<string>,
  ) => {
    const change = cache.update(next, nextOrigin, nextSelected);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (change.full) gl.bufferData(gl.ARRAY_BUFFER, change.full, gl.DYNAMIC_DRAW);
    else
      for (const patch of change.patches)
        gl.bufferSubData(gl.ARRAY_BUFFER, patch.offset, patch.data);
    localOrigin = [...nextOrigin];
    vertexCount = change.vertexCount;
  };
  update(solid, origin, selected);

  const pointers = () => {
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(color);
    gl.vertexAttribPointer(color, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(priority);
    gl.vertexAttribPointer(priority, 1, gl.FLOAT, false, stride, 24);
    gl.enableVertexAttribArray(opacity);
    gl.vertexAttribPointer(opacity, 1, gl.FLOAT, false, stride, 28);
  };
  /** Model, then references, in the current pass. */
  const triangles = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    pointers();
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    if (!referenceCount) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, referenceBuffer);
    pointers();
    gl.drawArrays(gl.TRIANGLES, 0, referenceCount);
  };

  /** Opaque model and references again, for the contour's normal pass. */
  const edgeGeometry = (locations: EdgeGeometry) => {
    const draw = (target: WebGLBuffer | null, count: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, target);
      gl.enableVertexAttribArray(locations.position);
      gl.vertexAttribPointer(locations.position, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(locations.priority);
      gl.vertexAttribPointer(locations.priority, 1, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(locations.opacity);
      gl.vertexAttribPointer(locations.opacity, 1, gl.FLOAT, false, stride, 28);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    };
    draw(buffer, vertexCount);
    if (referenceCount) draw(referenceBuffer, referenceCount);
  };

  return {
    update,
    updateReferences,
    draw(projection: ProjectionState, outline: OutlineEdge[], windowOutline: OutlineEdge[]) {
      const { width, height } = projection.backbuffer;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      const matrix = cameraMatrix(
        projection.frame,
        projection.camera,
        projection.aspect,
        localOrigin,
      );
      gl.uniformMatrix4fv(cameraUniform, false, matrix);
      gl.uniform1f(glassPass, 0);
      triangles();
      // Glass over the opaque model: blended, no depth writes, so panes behind panes show too.
      gl.uniform1f(glassPass, 1);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      triangles();
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.uniform1f(glassPass, 0);
      if (edges && vertexCount) {
        // Depth buffer units per metre: the projection maps 4 depth radii onto 0–1.
        const depthRadius = projection.frame.depthRadius ?? projection.frame.radius;
        edges.draw(width, height, matrix, 1 / (4 * depthRadius), edgeGeometry);
        gl.useProgram(program);
      }
      const border = [
        ...outlineTriangles(outline, projection),
        ...outlineTriangles(windowOutline, projection, 3, [0.72, 0.93, 0.94]),
        ...outlineTriangles(windowOutline, projection, 1.5, CAD_TURQUOISE_RGB),
      ];
      if (border.length) {
        gl.bindBuffer(gl.ARRAY_BUFFER, borderBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(border), gl.DYNAMIC_DRAW);
        // Outline triangles carry no priority: constant 0 instead of the solid buffer.
        gl.disableVertexAttribArray(priority);
        gl.vertexAttrib1f(priority, 0);
        gl.disableVertexAttribArray(opacity);
        gl.vertexAttrib1f(opacity, 1);
        gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 24, 12);
        gl.uniformMatrix4fv(
          cameraUniform,
          false,
          new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
        );
        gl.depthMask(false);
        gl.depthFunc(gl.LEQUAL);
        gl.drawArrays(gl.TRIANGLES, 0, border.length / 6);
        gl.depthMask(true);
        gl.depthFunc(gl.LESS);
      }
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteBuffer(borderBuffer);
      edges?.dispose();
      if (referenceBuffer) gl.deleteBuffer(referenceBuffer);
      gl.deleteProgram(program);
    },
  };
}

/** Canvas owns context events; one program and two buffers survive displayed snapshots. */
export function createSolidRenderer(canvas: HTMLCanvasElement) {
  if (!canvas.getContext("webgl", { antialias: true, alpha: true }))
    throw new Error("WebGL is unavailable. Use the 2D view or enable graphics acceleration.");
  let resource: ReturnType<typeof createMatrixResources> | null = null;
  let previous: DisplaySurfaces | null = null,
    origin: Vector3 = [0, 0, 0],
    selected = new Set<string>(),
    disposed = false;
  return {
    draw(
      solid: DisplaySurfaces,
      projection: ProjectionState,
      nextSelected: ReadonlySet<string>,
      outline: OutlineEdge[],
      windows: OutlineEdge[],
      /** IFC reference vertices relative to the frame centre (ifcReferenceVertices). */
      references: Float32Array | null = null,
    ) {
      if (disposed) throw Error("Disposed renderer");
      const nextOrigin = projection.frame.center;
      if (
        previous !== solid ||
        !origin.every((v, i) => v === nextOrigin[i]) ||
        selected.size !== nextSelected.size ||
        ![...selected].every((id) => nextSelected.has(id))
      ) {
        if (resource) resource.update(solid, nextOrigin, nextSelected);
        else resource = createMatrixResources(canvas, solid, nextOrigin, nextSelected);
        previous = solid;
        origin = [...nextOrigin];
        selected = new Set(nextSelected);
      }
      resource!.updateReferences(references);
      resource!.draw(projection, outline, windows);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      resource?.dispose();
      resource = null;
      previous = null;
    },
  };
}
