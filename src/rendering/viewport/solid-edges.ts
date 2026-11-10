/**
 * Contour of the 3D model (docs/DARSTELLUNG_3D.md, K2): a thin dark line where the visible
 * surface folds or steps, none where faces of neighbouring elements lie in one plane, so the
 * line dissolves at flush wall joints (L, T, a slab flush with the wall). Found in the image,
 * not in the geometry: one pass draws the opaque model's flat world normals (from screen
 * derivatives) and its depth into textures, a second pass darkens pixels whose neighbours
 * differ in normal, leave the plane in depth, or border the empty background. The cost does not
 * depend on the model's joints, and moving elements need no extra work (K3).
 *
 * Needs OES_standard_derivatives and WEBGL_depth_texture (WebGL 1, common on every desktop
 * browser); without them the model is drawn as before, without contour.
 */

/** Attribute locations of the shared solid buffer the normal pass reads. */
export type EdgeGeometry = { position: number; priority: number; opacity: number };

const NORMAL_VERTEX =
  "attribute vec3 position; attribute float priority; attribute float opacity; uniform mat4 camera; varying vec3 vWorld; varying float vOpacity; void main(){gl_Position=camera*vec4(position,1.0);gl_Position.z-=priority*1e-5*gl_Position.w;vWorld=position;vOpacity=opacity;}";
// Glass stays out: the contour follows frames and walls, not the panes.
const NORMAL_FRAGMENT =
  "#extension GL_OES_standard_derivatives : enable\nprecision highp float; varying vec3 vWorld; varying float vOpacity; void main(){if(vOpacity<0.999)discard;vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));gl_FragColor=vec4(n*0.5+0.5,1.0);}";
const SCREEN_VERTEX =
  "attribute vec2 corner; varying vec2 vUv; void main(){vUv=corner*0.5+0.5;gl_Position=vec4(corner,0.0,1.0);}";
/** Fold above about 20 degrees; a depth step against the plane of more than stepLimit. */
const SCREEN_FRAGMENT = `precision highp float;
varying vec2 vUv;
uniform sampler2D normals;
uniform sampler2D depths;
uniform vec2 texel;
uniform float stepLimit;
uniform vec3 ink;
vec3 n(vec2 at){return texture2D(normals,at).xyz*2.0-1.0;}
float d(vec2 at){return texture2D(depths,at).x;}
void main(){
  vec2 dx=vec2(texel.x,0.0), dy=vec2(0.0,texel.y);
  float c=d(vUv), l=d(vUv-dx), r=d(vUv+dx), b=d(vUv-dy), t=d(vUv+dy);
  float sky=step(0.999999,c)+step(0.999999,l)+step(0.999999,r)+step(0.999999,b)+step(0.999999,t);
  if(sky>4.5)discard;
  float silhouette=step(0.5,sky);
  float bend=max(abs(l+r-2.0*c),abs(b+t-2.0*c));
  vec3 m=n(vUv);
  float fold=1.0-min(min(dot(m,n(vUv-dx)),dot(m,n(vUv+dx))),min(dot(m,n(vUv-dy)),dot(m,n(vUv+dy))));
  if(max(silhouette,max(step(0.06,fold),step(stepLimit,bend)))<0.5)discard;
  gl_FragColor=vec4(ink,1.0);
}`;
/** Smallest depth step drawn as a line, in metres. */
export const EDGE_STEP_METRES = 0.03;
/** Line colour, the drawing ink of the plan (--zeichnung-ink). */
export const EDGE_INK: [number, number, number] = [0.1, 0.1, 0.11];

export function createSolidEdges(
  gl: WebGLRenderingContext,
  shader: (type: number, source: string) => WebGLShader,
) {
  if (!gl.getExtension("OES_standard_derivatives") || !gl.getExtension("WEBGL_depth_texture"))
    return null;
  const link = (vertexSource: string, fragmentSource: string) => {
    const program = gl.createProgram()!;
    const vertex = shader(gl.VERTEX_SHADER, vertexSource),
      fragment = shader(gl.FRAGMENT_SHADER, fragmentSource);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    return program;
  };
  const normalProgram = link(NORMAL_VERTEX, NORMAL_FRAGMENT);
  const screenProgram = link(SCREEN_VERTEX, SCREEN_FRAGMENT);
  if (!normalProgram || !screenProgram) {
    if (normalProgram) gl.deleteProgram(normalProgram);
    if (screenProgram) gl.deleteProgram(screenProgram);
    return null;
  }
  const geometry: EdgeGeometry = {
    position: gl.getAttribLocation(normalProgram, "position"),
    priority: gl.getAttribLocation(normalProgram, "priority"),
    opacity: gl.getAttribLocation(normalProgram, "opacity"),
  };
  const camera = gl.getUniformLocation(normalProgram, "camera");
  const corner = gl.getAttribLocation(screenProgram, "corner");
  const uniform = (name: string) => gl.getUniformLocation(screenProgram, name);
  const normalsUniform = uniform("normals"),
    depthsUniform = uniform("depths"),
    texelUniform = uniform("texel"),
    stepUniform = uniform("stepLimit"),
    inkUniform = uniform("ink");
  // One triangle over the whole screen.
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const texture = () => {
    const result = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, result);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return result;
  };
  const normals = texture(),
    depths = texture();
  const framebuffer = gl.createFramebuffer();
  let size = [0, 0],
    usable = true;
  const resize = (width: number, height: number) => {
    if (size[0] === width && size[1] === height) return;
    size = [width, height];
    gl.bindTexture(gl.TEXTURE_2D, normals);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindTexture(gl.TEXTURE_2D, depths);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.DEPTH_COMPONENT,
      width,
      height,
      0,
      gl.DEPTH_COMPONENT,
      gl.UNSIGNED_INT,
      null,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, normals, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depths, 0);
    usable = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  return {
    /**
     * Draw the contour over the finished model. `geometry` draws the opaque triangles with the
     * given attribute locations; `depthPerMetre` converts metres to the depth buffer's range.
     */
    draw(
      width: number,
      height: number,
      cameraMatrix: Float32Array,
      depthPerMetre: number,
      drawGeometry: (locations: EdgeGeometry) => void,
    ) {
      resize(width, height);
      if (!usable) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0.5, 0.5, 1, 1);
      gl.clearDepth(1);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(normalProgram);
      gl.uniformMatrix4fv(camera, false, cameraMatrix);
      drawGeometry(geometry);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);

      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(screenProgram);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, normals);
      gl.uniform1i(normalsUniform, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, depths);
      gl.uniform1i(depthsUniform, 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(texelUniform, 1 / width, 1 / height);
      // Never below the display priority step of coincident faces (2 × 0.5e-5 in depth).
      gl.uniform1f(stepUniform, Math.max(EDGE_STEP_METRES * depthPerMetre, 2e-5));
      gl.uniform3f(inkUniform, ...EDGE_INK);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 8, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // The depth texture is unbound before the next frame renders into it.
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.enable(gl.DEPTH_TEST);
    },
    dispose() {
      gl.deleteProgram(normalProgram);
      gl.deleteProgram(screenProgram);
      gl.deleteBuffer(quad);
      gl.deleteTexture(normals);
      gl.deleteTexture(depths);
      gl.deleteFramebuffer(framebuffer);
    },
  };
}
