import { core, GAP, ring, RINGS, RING_WIDTH, shackle, shield, signal, START, ticks, type Mesh } from "./shape";
import { beamFragment, beamVertex, solidFragment, solidVertex, sparkFragment, sparkVertex } from "./shaders";

const TAU = Math.PI * 2;
const near = (angle: number) => angle - Math.round(angle / TAU) * TAU;
const ease = (t: number) => t * t * (3 - 2 * t);

export interface View {
  /** Centre of the lock and pixels per unit, in CSS pixels. */
  x: number;
  y: number;
  unit: number;
  /** Where the light should come out, in radians. 0 is right, like the logo. */
  aim: number;
  /** 0 is the resting view, 1 is inside the keyhole. */
  dive: number;
}

export interface LockOptions {
  /** Reads where the lock should be drawn. Called for every frame. */
  view: () => View;
  onTurn?: (angles: readonly number[]) => void;
  onOpen?: () => void;
}

export interface Lock {
  /** Which ring is under a point, or -1. */
  ringAt: (x: number, y: number) => number;
  angleAt: (x: number, y: number) => number;
  hover: (ring: number) => void;
  turn: (ring: number, angle: number) => void;
  /** Lets go of a ring, which settles into place when it's close. */
  release: () => void;
  /** Spins one ring to where it belongs. */
  solve: (ring: number) => void;
  open: () => void;
  close: () => void;
  point: (x: number, y: number) => void;
  play: (playing: boolean) => void;
  destroy: () => void;
}

function program(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const made = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error("The lock's shaders didn't compile.");
  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name));
    return places.get(name)!;
  };
  return { made, at };
}

/** Draws the lock. Throws when the browser can't, so the still picture stays instead. */
export function createLock(canvas: HTMLCanvasElement, { view, onTurn, onOpen }: LockOptions): Lock {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!gl) throw new Error("No WebGL");

  const solid = program(gl, solidVertex, solidFragment);
  const beam = program(gl, beamVertex, beamFragment);
  const spark = program(gl, sparkVertex, sparkFragment);

  const upload = (mesh: Mesh) => {
    const vertices = gl.createBuffer(), index = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.data), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(mesh.index), gl.STATIC_DRAW);
    return { vertices, index, count: mesh.index.length };
  };
  const parts = {
    shield: upload(shield()), ticks: upload(ticks()), shackle: upload(shackle()), core: upload(core()),
    rings: RINGS.map((_, i) => upload(ring(i))), signals: RINGS.map((_, i) => upload(signal(i))),
  };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const SPARKS = 420, seeds = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: SPARKS * 4 }, Math.random)), gl.STATIC_DRAW);

  // Each ring's angle counts from where the light should come out, so 0 is always solved.
  const rest = START.map((angle) => near(angle - view().aim));
  const angles: number[] = [...rest], speed = [0, 0, 0], goal: (number | null)[] = [null, null, null];
  const glow = [0, 0, 0], warm = [0, 0, 0];
  let hovered = -1, held = -1, touched = false, opened = false, openness = 0, burst = -1;
  let aimX = 0, aimY = 0, tiltX = 0, tiltY = 0;
  let frame = 0, last = 0, clock = 0, playing = false;
  let quality = Math.min(window.devicePixelRatio || 1, 2), slow = 0;
  let tilt = [1, 0, 0, 0, 1, 0, 0, 0, 1], now: View = view();

  function step(dt: number) {
    clock += dt;
    for (let i = 0; i < 3; i++) {
      if (held !== i) {
        const target = opened ? 0 : goal[i];
        if (target !== null) {
          // A spring, so each ring lands with a little weight.
          speed[i] += (near(target - angles[i]) * 70 - speed[i] * 11) * dt;
          angles[i] += speed[i] * dt;
        } else if (!touched && clock > 1.2) {
          angles[i] += [0.16, -0.11, 0.075][i] * dt * Math.min(1, (clock - 1.2) / 2);
        }
      }
      const lined = opened ? Math.max(0, Math.min(1, burst * 5 - i * 0.7)) : 0;
      glow[i] += (lined - glow[i]) * Math.min(1, dt * 12);
      warm[i] += ((hovered === i || held === i ? 1 : 0) - warm[i]) * Math.min(1, dt * 10);
    }
    if (burst >= 0) burst += dt;
    openness += ((opened ? 1 : 0) - openness) * Math.min(1, dt * 5);
    const calm = 1 - Math.min(1, now.dive * 3);
    tiltX += ((-0.10 + aimY * 0.22 + Math.sin(clock * 0.6) * 0.025) * calm - tiltX) * Math.min(1, dt * 5);
    tiltY += ((0.2 + aimX * 0.34 + Math.sin(clock * 0.45) * 0.04) * calm - tiltY) * Math.min(1, dt * 5);
  }

  function setTilt() {
    const cx = Math.cos(tiltX), sx = Math.sin(tiltX), cy = Math.cos(tiltY), sy = Math.sin(tiltY);
    tilt = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
  }

  function draw() {
    const { clientWidth: width, clientHeight: height } = canvas;
    const w = Math.round(width * quality), h = Math.round(height * quality);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl!.viewport(0, 0, w, h);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    setTilt();

    const begin = ({ made, at }: typeof solid) => {
      gl!.useProgram(made);
      gl!.uniform2f(at("uCentre"), (now.x / width) * 2 - 1, 1 - (now.y / height) * 2);
      gl!.uniform2f(at("uScale"), (now.unit * 2) / width, (now.unit * 2) / height);
      gl!.uniform1f(at("uDepth"), 7.5);
      gl!.uniformMatrix3fv(at("uTilt"), false, tilt);
      gl!.uniform3f(at("uSpin"), angles[0] + now.aim, angles[1] + now.aim, angles[2] + now.aim);
      gl!.uniform1f(at("uAim"), now.aim);
      gl!.uniform1f(at("uPower"), 0.95 + Math.sin(clock * 1.7) * 0.07 + openness * 0.55 + (burst >= 0 ? Math.exp(-burst * 2.6) * 2.4 : 0));
      gl!.uniform1f(at("uTime"), clock);
      gl!.uniform1f(at("uOpen"), openness);
    };

    gl!.enable(gl!.DEPTH_TEST);
    gl!.disable(gl!.BLEND);
    begin(solid);
    const part = (mesh: ReturnType<typeof upload>, kind: number, turn = 0, y = 0, z = 0, hot = 0, bright = 0) => {
      gl!.uniform1f(solid.at("uKind"), kind);
      gl!.uniform1f(solid.at("uTurn"), turn);
      gl!.uniform3f(solid.at("uMove"), 0, y, z);
      gl!.uniform1f(solid.at("uHover"), hot);
      gl!.uniform1f(solid.at("uGlow"), bright);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, mesh.vertices);
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, mesh.index);
      const p = gl!.getAttribLocation(solid.made, "aPosition"), n = gl!.getAttribLocation(solid.made, "aNormal");
      gl!.enableVertexAttribArray(p);
      gl!.enableVertexAttribArray(n);
      gl!.vertexAttribPointer(p, 3, gl!.FLOAT, false, 24, 0);
      gl!.vertexAttribPointer(n, 3, gl!.FLOAT, false, 24, 12);
      gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_SHORT, 0);
    };
    const pop = opened && burst >= 0 ? 1 - Math.exp(-burst * 7) * Math.cos(burst * 17) : openness;
    part(parts.shield, 0);
    part(parts.ticks, 4);
    part(parts.shackle, 2, 0, pop * 0.4, 0.06);
    parts.rings.forEach((mesh, i) => part(mesh, 1, angles[i] + now.aim, 0, 0.02 + warm[i] * 0.05, warm[i]));
    parts.signals.forEach((mesh, i) => glow[i] > 0.02 && part(mesh, 3, now.aim, 0, 0.02, 0, glow[i]));
    part(parts.core, 3, 0, 0, 0, 0, 1);

    gl!.disable(gl!.DEPTH_TEST);
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    begin(beam);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, quad);
    const q = gl!.getAttribLocation(beam.made, "aPosition");
    gl!.enableVertexAttribArray(q);
    gl!.vertexAttribPointer(q, 2, gl!.FLOAT, false, 0, 0);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);

    if (burst >= 0 && burst < 2.6) {
      begin(spark);
      gl!.uniform1f(spark.at("uBurst"), burst);
      gl!.uniform1f(spark.at("uSize"), now.unit * quality * 0.055);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, seeds);
      const s = gl!.getAttribLocation(spark.made, "aSeed");
      gl!.enableVertexAttribArray(s);
      gl!.vertexAttribPointer(s, 4, gl!.FLOAT, false, 0, 0);
      gl!.drawArrays(gl!.POINTS, 0, SPARKS);
    }
  }

  function tick(time: number) {
    frame = requestAnimationFrame(tick);
    const passed = last ? time - last : 16;
    last = time;
    now = view();
    // Long steps would make the springs jump.
    for (let left = Math.min(passed / 1000, 0.1); left > 0; left -= 0.016) step(Math.min(left, 0.016));
    draw();
    // Draws fewer pixels on graphics chips that can't keep up.
    slow = passed > 24 && passed < 200 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && quality > 0.7) {
      quality = Math.max(0.7, quality * 0.78);
      slow = 0;
    }
  }

  function local(x: number, y: number) {
    // Undoes the tilt well enough to know which ring is under a finger.
    const px = (x - now.x) / now.unit, py = -(y - now.y) / now.unit;
    return { x: px / Math.cos(tiltY) - Math.tan(tiltY) * 0.25, y: py / Math.cos(tiltX) + Math.tan(tiltX) * 0.25 };
  }

  function open() {
    if (opened) return;
    opened = touched = true;
    held = -1;
    burst = 0;
    onOpen?.();
  }

  function settle() {
    if (!opened && angles.every((angle, i) => Math.abs(near((goal[i] ?? angle))) < 0.2)) open();
  }

  step(0);
  tiltX = -0.1;
  tiltY = 0.2;
  onTurn?.(angles);
  draw();

  return {
    ringAt(x, y) {
      const p = local(x, y), r = Math.hypot(p.x, p.y);
      return RINGS.findIndex((radius) => Math.abs(r - radius) < RING_WIDTH / 2 + 0.06);
    },
    angleAt(x, y) {
      const p = local(x, y);
      return Math.atan2(p.y, p.x);
    },
    hover: (index) => void (hovered = index),
    turn(index, angle) {
      if (opened) return;
      touched = true;
      held = index;
      goal[index] = null;
      speed[index] = 0;
      angles[index] = angle;
      onTurn?.(angles);
    },
    release() {
      if (held < 0) return;
      const index = held, angle = near(angles[index]);
      held = -1;
      goal[index] = Math.abs(angle) < GAP * 0.5 ? 0 : angle;
      onTurn?.(angles);
      settle();
    },
    solve(index) {
      if (opened) return;
      touched = true;
      goal[index] = 0;
      onTurn?.(angles.map((angle, i) => (i === index ? 0 : angle)));
      settle();
    },
    open,
    close() {
      if (!opened) return;
      opened = false;
      burst = -1;
      rest.forEach((angle, i) => (goal[i] = angle));
    },
    point(x, y) {
      aimX = x;
      aimY = y;
    },
    play(next) {
      if (next === playing) return;
      playing = next;
      cancelAnimationFrame(frame);
      last = 0;
      if (next) frame = requestAnimationFrame(tick);
    },
    destroy() {
      cancelAnimationFrame(frame);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

export { ease };
