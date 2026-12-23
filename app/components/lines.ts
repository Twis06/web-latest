/*
  Draws moving machines as line drawings, in WebGL and without a library. A frame has three passes:
  each part's number, facing and depth; the pixels where those change; and those pixels softened into
  a line over a flat fill. The ground stays clear, so the page shows through.
*/

const PARTS_VERTEX = `#version 300 es
layout(location = 0) in vec3 at;
layout(location = 1) in vec3 facing;
uniform highp float px;
uniform mat3 turn, view;
uniform vec3 move, scale, base, eye;
uniform vec4 frame;
out vec3 normal;
out float depth;
void main() {
  vec3 p = view * (turn * (at * scale + base) + move - eye);
  normal = view * turn * facing;
  depth = p.z;
  gl_Position = vec4(p.xy * frame.xy + frame.zw, -p.z * px / 4096., 1);
}`;

const PARTS_FRAGMENT = `#version 300 es
precision highp float;
in vec3 normal;
in float depth;
uniform vec4 part; // number, creased, red, weight
uniform highp float px;
layout(location = 0) out vec4 a;
layout(location = 1) out vec4 b;
void main() {
  vec3 n = normalize(normal);
  if (n.z < 0.) n = -n;
  a = vec4(part.x, n.xy * .5 + .5, part.y);
  vec2 d = fract(clamp(depth * px / 4096. + .5, 0., .99999) * vec2(1., 255.));
  d.x -= d.y / 255.;
  b = vec4(d, part.zw);
}`;

const FULL_VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1);
}`;

const EDGE_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D A, B;
out vec4 o;
float depth(vec4 b) { return (b.x + b.y / 255.) * 4096.; }
vec3 facing(vec4 a) {
  vec2 n = a.yz * 2. - 1.;
  return vec3(n, sqrt(max(0., 1. - dot(n, n))));
}
float edge(ivec2 p, ivec2 s) {
  vec4 a = texelFetch(A, p, 0), b = texelFetch(B, p, 0), c = texelFetch(A, p + s, 0), d = texelFetch(B, p + s, 0);
  if (abs(a.x - c.x) > .002) return max(b.w, d.w);
  if (a.x == 0.) return 0.;
  // A step in depth beyond what the slope of either face explains.
  vec3 m = facing(a), n = facing(c);
  float jump = depth(d) - depth(b);
  float ma = -dot(m.xy, vec2(s)) / max(m.z, .02), na = -dot(n.xy, vec2(s)) / max(n.z, .02);
  if (abs(jump - ma) > 2.2 + .35 * abs(ma) && abs(jump - na) > 2.2 + .35 * abs(na)) return b.w;
  return a.w > .5 && dot(m, n) < .8 ? b.w : 0.;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  o = vec4(max(edge(p, ivec2(1, 0)), edge(p, ivec2(0, 1))), 0, 0, 1);
}`;

const INK_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D A, B, E;
uniform vec3 ink, paper, red;
uniform float fine, wide;
out vec4 o;
float line(ivec2 p) {
  int r = min(int(ceil(wide * 2.8)), 6);
  float sum = 0.;
  for (int y = -r; y <= r; y++) for (int x = -r; x <= r; x++)
    sum += exp(-float(x * x + y * y) / (2. * wide * wide)) * texelFetch(E, p + ivec2(x, y), 0).r;
  return smoothstep(.28, .72, sum / (wide * 2.5066));
}
vec4 fill(ivec2 p) {
  vec4 a = texelFetch(A, p, 0), b = texelFetch(B, p, 0);
  if (a.x == 0.) return vec4(0);
  vec2 n = a.yz * 2. - 1.;
  float lit = dot(vec3(n, sqrt(max(0., 1. - dot(n, n)))), normalize(vec3(-.45, .8, .55)));
  float shade = (b.z > .5 ? .114 : .06) * (1. - smoothstep(-.1, .75, lit));
  return vec4(mix(paper, red, b.z) * (1. - shade), 1) * b.w;
}
void main() {
  // On coarse screens every pixel is the mean of four finer ones.
  int q = int(fine);
  ivec2 c = ivec2(gl_FragCoord.xy) * q;
  o = vec4(0);
  for (int y = 0; y < q; y++) for (int x = 0; x < q; x++) {
    ivec2 p = c + ivec2(x, y);
    o += mix(fill(p), vec4(ink, 1), line(p));
  }
  o /= fine * fine;
}`;

type Part = {
  id: number;
  body: number;
  first: number;
  count: number;
  scale: number[];
  base: number[];
  tint: number;
  crease: number;
  /** A slat of the ground: its middle across and along the belt. */
  slat?: [number, number];
};

/** What a machine's file says about itself; lengths are in its own units, angles in degrees. */
type Head = {
  name: string;
  parts: Part[];
  bodies: number;
  frames: number;
  fps: number;
  reach: number;
  verts: [number, number];
  index: [number, number];
  pose: [number, number];
  eye: number[];
  az: number;
  el: number;
  /** Pixels per unit in a column 236 pixels wide. */
  zoom: number;
  /** From the middle of the column's ground line to the eye, in those pixels. */
  place: [number, number];
  /** The second the still shows, where the motion starts. */
  start: number;
  /** Ground that rolls past underneath: the body that carries it, its length, and half the piece shown. */
  belt?: { body: number; loop: number; half: [number, number] };
};

export type Drawing = { head: Head; mesh: WebGLVertexArrayObject; pose: Int16Array };
export type Placed = { drawing: Drawing; seconds: number; turn: number; zoom: number; x: number; y: number };
export type Inks = { ink: number[]; paper: number[]; red: number[] };
export type Sheet = { width: number; height: number; density: number; fine: number; line: number };

const POSE = 9;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error("The line drawings' shaders did not link");
  const at: Record<string, WebGLUniformLocation | null> = {};
  for (let i = 0; i < gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(made, i)!;
    at[name] = gl.getUniformLocation(made, name);
  }
  return { made, at };
}

/** The renderer on one canvas, or null where the browser has no WebGL 2 or would draw it without a GPU. */
export function createLines(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const parts = program(gl, PARTS_VERTEX, PARTS_FRAGMENT);
  const edges = program(gl, FULL_VERTEX, EDGE_FRAGMENT);
  const inked = program(gl, FULL_VERTEX, INK_FRAGMENT);
  const nothing = gl.createVertexArray();

  let width = 0;
  let height = 0;
  let layers: WebGLTexture[] = [];
  let partsTarget: WebGLFramebuffer | null = null;
  let edgeTarget: WebGLFramebuffer | null = null;

  const layer = (inner: number, format: number, type: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, width, height, 0, format, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return texture;
  };

  const resize = (w: number, h: number) => {
    if (w === width && h === height) return;
    width = w;
    height = h;
    layers.forEach((texture) => gl.deleteTexture(texture));
    gl.deleteFramebuffer(partsTarget);
    gl.deleteFramebuffer(edgeTarget);
    const a = layer(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    const b = layer(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    const e = layer(gl.R8, gl.RED, gl.UNSIGNED_BYTE);
    const depth = layer(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
    layers = [a, b, e, depth];
    partsTarget = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, partsTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    edgeTarget = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, edgeTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, e, 0);
  };

  /** Reads the file of machines: each one's length, then a header, its meshes and its motion. */
  const load = (file: ArrayBuffer): Drawing[] => {
    const found: Drawing[] = [];
    const view = new DataView(file);
    for (let at = 0; at < file.byteLength; ) {
      const end = at + 4 + view.getUint32(at, true);
      const text = view.getUint32(at + 4, true);
      const head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, at + 8, text)));
      const data = at + 8 + text;

      const mesh = gl.createVertexArray();
      gl.bindVertexArray(mesh);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(file, data + head.verts[0], head.verts[1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(file, data + head.index[0], head.index[1]), gl.STATIC_DRAW);

      found.push({ head, mesh, pose: new Int16Array(file, data + head.pose[0], head.pose[1] / 2) });
      at = end;
    }
    gl.bindVertexArray(null);
    return found;
  };

  const turned = new Float32Array(9);
  /** A turn (w, x, y, z) and a size as a matrix. */
  const matrix = (q: number[], size: number) => {
    const n = 1 / Math.hypot(q[0], q[1], q[2], q[3]);
    const [w, x, y, z] = [q[0] * n, q[1] * n, q[2] * n, q[3] * n];
    turned[0] = (1 - 2 * (y * y + z * z)) * size;
    turned[1] = 2 * (x * y + w * z) * size;
    turned[2] = 2 * (x * z - w * y) * size;
    turned[3] = 2 * (x * y - w * z) * size;
    turned[4] = (1 - 2 * (x * x + z * z)) * size;
    turned[5] = 2 * (y * z + w * x) * size;
    turned[6] = 2 * (x * z + w * y) * size;
    turned[7] = 2 * (y * z - w * x) * size;
    turned[8] = (1 - 2 * (x * x + y * y)) * size;
    return turned;
  };

  const now = new Array<number>(POSE);
  /** A body's place, turn, weight and size between two frames. */
  const between = (pose: Int16Array, a: number, b: number, f: number) => {
    // A body that jumps to its next place holds this one instead of sliding across.
    if (pose[a + 8] < 0) f = 0;
    let dot = 0;
    for (let i = 3; i < 7; i++) dot += pose[a + i] * pose[b + i];
    for (let i = 0; i < POSE; i++) {
      const next = i === 8 ? Math.abs(pose[b + i]) : i > 2 && i < 7 && dot < 0 ? -pose[b + i] : pose[b + i];
      now[i] = (i === 8 ? Math.abs(pose[a + i]) : pose[a + i]) * (1 - f) + next * f;
    }
    return now;
  };

  const middle = [0, 0];
  const half = [0, 0, 0];
  /** Cuts a slat to the piece of ground on show; false where nothing of it is left. */
  const cut = (slat: number[], scale: number[], belt: NonNullable<Head["belt"]>, x: number, y: number) => {
    const at = [x + slat[0], y + slat[1]];
    at[1] -= Math.round(at[1] / belt.loop) * belt.loop;
    half[2] = scale[2];
    for (let i = 0; i < 2; i++) {
      const low = Math.max(at[i] - scale[i], -belt.half[i]);
      const high = Math.min(at[i] + scale[i], belt.half[i]);
      if (high - low < 0.006) return false;
      middle[i] = (low + high) / 2;
      half[i] = (high - low) / 2;
    }
    return true;
  };

  const place = ({ drawing, seconds, turn, zoom, x, y }: Placed, sheet: Sheet) => {
    const { head, mesh, pose } = drawing;
    const u = parts.at;
    const az = (head.az * Math.PI) / 180 + turn;
    const el = (head.el * Math.PI) / 180;
    const [ca, sa, ce, se] = [Math.cos(az), Math.sin(az), Math.cos(el), Math.sin(el)];
    gl.bindVertexArray(mesh);
    gl.uniformMatrix3fv(u.view, false, [ca, sa * se, -sa * ce, sa, -ca * se, ca * ce, 0, ce, se]);
    gl.uniform3fv(u.eye, head.eye);
    gl.uniform1f(u.px, zoom * sheet.density * sheet.fine);
    gl.uniform4f(u.frame, (2 * zoom) / sheet.width, (2 * zoom) / sheet.height, (2 * x) / sheet.width - 1, 1 - (2 * y) / sheet.height);

    const at = (seconds * head.fps) % head.frames;
    const frame = Math.floor(at);
    const next = (frame + 1) % head.frames;
    const unit = head.reach / 32767;
    let rolled = 0;
    if (head.belt) {
      const y = (f: number) => pose[(f * head.bodies + head.belt!.body) * POSE + 1] * unit;
      // The belt starts over once a lap, between two frames.
      const ahead = y(next) + (y(next) < y(frame) - head.belt.loop / 2 ? head.belt.loop : 0);
      rolled = y(frame) + (ahead - y(frame)) * (at - frame);
    }
    for (const part of head.parts) {
      const p = between(pose, (frame * head.bodies + part.body) * POSE, (next * head.bodies + part.body) * POSE, at - frame);
      const weight = p[7] / 32767;
      const size = (p[8] / 32767) * 1.25;
      // Specks on their way in or out are not worth a line.
      if (weight < 0.004 || size < 0.15) continue;
      const slat = part.slat && head.belt;
      if (slat && !cut(part.slat!, part.scale, slat, p[0] * unit, rolled)) continue;
      gl.uniform3f(u.move, slat ? middle[0] : p[0] * unit, slat ? middle[1] : p[1] * unit, p[2] * unit);
      gl.uniformMatrix3fv(u.turn, false, matrix(p.slice(3, 7), size));
      gl.uniform3fv(u.scale, slat ? half : part.scale);
      gl.uniform3fv(u.base, part.base);
      gl.uniform4f(u.part, part.id / 255, part.crease, part.tint, weight);
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, part.first * 2);
    }
  };

  const read = ({ made, at }: ReturnType<typeof program>, names: string[]) => {
    gl.useProgram(made);
    names.forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, layers[i]);
      gl.uniform1i(at[name], i);
    });
  };

  const draw = (list: Placed[], sheet: Sheet, inks: Inks) => {
    const w = Math.round(sheet.width * sheet.density);
    const h = Math.round(sheet.height * sheet.density);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    resize(w * sheet.fine, h * sheet.fine);

    gl.bindFramebuffer(gl.FRAMEBUFFER, partsTarget);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(parts.made);
    for (const placed of list) place(placed, sheet);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(nothing);

    gl.bindFramebuffer(gl.FRAMEBUFFER, edgeTarget);
    read(edges, ["A", "B"]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    read(inked, ["A", "B", "E"]);
    gl.uniform3fv(inked.at.ink, inks.ink);
    gl.uniform3fv(inked.at.paper, inks.paper);
    gl.uniform3fv(inked.at.red, inks.red);
    gl.uniform1f(inked.at.fine, sheet.fine);
    gl.uniform1f(inked.at.wide, (sheet.line * sheet.density * sheet.fine) / 2.6);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return { load, draw };
}
