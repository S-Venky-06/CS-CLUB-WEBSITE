/** Measurements shared by the 3D lock, its controls and its still picture. One unit is about a third of its width. */
export const RINGS = [0.56, 0.93, 1.3] as const;
export const RING_WIDTH = 0.25;
export const CORE = 0.2;
/** Half of the opening in each ring, in radians. */
export const GAP = 0.6;
/** Where the openings point before anyone touches them. The still picture uses the same pose. */
export const START = [0.9, 2, -0.6] as const;

/** Six numbers per corner: position, then the direction it faces. */
export interface Mesh {
  data: number[];
  index: number[];
}

type Point = { x: number; y: number; nx: number; ny: number };
type Edge = { u: number; v: number; nu: number; nv: number };

/** Pushes an outline along a path, like icing through a nozzle. */
function sweep(mesh: Mesh, path: Point[], edge: Edge[], { loop = false, caps = false } = {}) {
  const base = mesh.data.length / 6, m = edge.length;
  for (const p of path) for (const e of edge) mesh.data.push(p.x + p.nx * e.u, p.y + p.ny * e.u, e.v, p.nx * e.nu, p.ny * e.nu, e.nv);
  const steps = loop ? path.length : path.length - 1;
  for (let i = 0; i < steps; i++) {
    const a = base + i * m, b = base + ((i + 1) % path.length) * m;
    for (let j = 0; j < m - 1; j++) mesh.index.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1);
  }
  if (!caps) return;
  for (const end of [0, path.length - 1]) {
    const p = path[end], sign = end === 0 ? 1 : -1, start = mesh.data.length / 6;
    // Facing along the path, away from its middle.
    for (const e of edge) mesh.data.push(p.x + p.nx * e.u, p.y + p.ny * e.u, e.v, p.ny * sign, -p.nx * sign, 0);
    for (let j = 1; j < m - 2; j++) mesh.index.push(start, start + j, start + j + 1);
  }
}

/** A rectangle with soft edges, seen end-on. */
function softRectangle(width: number, back: number, front: number, bevel: number, steps = 5): Edge[] {
  const out: Edge[] = [];
  const w = width / 2 - bevel, corners = [[w, front - bevel, 0], [-w, front - bevel, 1], [-w, back + bevel, 2], [w, back + bevel, 3]];
  for (const [u, v, quarter] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = (quarter + i / steps) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a);
      out.push({ u: u + c * bevel, v: v + s * bevel, nu: c, nv: s });
    }
  }
  out.push(out[0]);
  return out;
}

const arcPath = (radius: number, from: number, to: number, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return { x: Math.cos(a) * radius, y: Math.sin(a) * radius, nx: Math.cos(a), ny: Math.sin(a) };
  });

const empty = (): Mesh => ({ data: [], index: [] });

export function ring(index: number): Mesh {
  const mesh = empty();
  sweep(mesh, arcPath(RINGS[index], GAP, Math.PI * 2 - GAP, 96), softRectangle(RING_WIDTH, 0, 0.34, 0.035), { caps: true });
  return mesh;
}

/** The logo's orange signal: what fills the openings once they line up. */
export function signal(index: number): Mesh {
  const mesh = empty();
  sweep(mesh, arcPath(RINGS[index], -GAP + 0.13, GAP - 0.13, 32), softRectangle(RING_WIDTH - 0.03, 0.06, 0.3, 0.04), { caps: true });
  return mesh;
}

export function core(): Mesh {
  const mesh = empty();
  const edge: Edge[] = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * (Math.PI / 2);
    return { u: Math.cos(a) * CORE, v: 0.06 + Math.sin(a) * CORE, nu: Math.cos(a), nv: Math.sin(a) };
  });
  sweep(mesh, arcPath(0, 0, Math.PI * 2, 48), edge);
  return mesh;
}

export function shackle(): Mesh {
  const mesh = empty();
  const top = 1.3, r = 0.6, path: Point[] = [{ x: r, y: 0.7, nx: 1, ny: 0 }];
  path.push(...arcPath(r, 0, Math.PI, 48).map((p) => ({ ...p, y: p.y * 0.95 + top })));
  path.push({ x: -r, y: 0.7, nx: -1, ny: 0 });
  const edge: Edge[] = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return { u: Math.cos(a) * 0.125, v: Math.sin(a) * 0.125, nu: Math.cos(a), nv: Math.sin(a) };
  });
  sweep(mesh, path, edge);
  return mesh;
}

/** Rounds a list of corners into an outline with a direction for each point. */
function outline(corners: [number, number, number][], steps = 8): Point[] {
  const points: [number, number][] = [];
  corners.forEach(([x, y, soft], i) => {
    const [px, py] = corners[(i + corners.length - 1) % corners.length], [qx, qy] = corners[(i + 1) % corners.length];
    const to = (tx: number, ty: number): [number, number] => {
      const d = Math.hypot(tx - x, ty - y), t = Math.min(soft / d, 0.5);
      return [x + (tx - x) * t, y + (ty - y) * t];
    };
    const [ax, ay] = to(px, py), [bx, by] = to(qx, qy);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, s = 1 - t;
      points.push([s * s * ax + 2 * s * t * x + t * t * bx, s * s * ay + 2 * s * t * y + t * t * by]);
    }
  });
  return points.map(([x, y], i) => {
    const [ax, ay] = points[(i + points.length - 1) % points.length], [bx, by] = points[(i + 1) % points.length];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    return { x, y, nx: (by - ay) / l, ny: -(bx - ax) / l };
  });
}

function plate(mesh: Mesh, points: Point[], bevel: number, front: number, back: number, cx: number, cy: number) {
  const k = Math.SQRT1_2;
  // Three separate strips, so each keeps a crisp edge that catches the light.
  sweep(mesh, points, [{ u: -bevel, v: front, nu: k * 0.8, nv: 1 }, { u: 0, v: front - bevel * 0.7, nu: k, nv: k }], { loop: true });
  sweep(mesh, points, [{ u: 0, v: front - bevel * 0.7, nu: 1, nv: 0 }, { u: 0, v: back, nu: 1, nv: 0 }], { loop: true });
  const middle = mesh.data.length / 6;
  mesh.data.push(cx, cy, front, 0, 0, 1);
  for (const p of points) mesh.data.push(p.x - p.nx * bevel, p.y - p.ny * bevel, front, 0, 0, 1);
  points.forEach((_, i) => mesh.index.push(middle, middle + 1 + i, middle + 1 + ((i + 1) % points.length)));
}

/** The shield from the logo, with its two side plates. */
export function shield(): Mesh {
  const mesh = empty();
  const right: [number, number, number][] = [
    [0, -2.02, 0.12], [0.92, -1.55, 0.7], [1.72, -0.72, 0.6], [1.86, 0.35, 0.6], [1.5, 1.08, 0.3], [1.1, 1.42, 0.08], [1.1, 2.12, 0.06],
  ];
  const left = right.slice(1).reverse().map(([x, y, s]): [number, number, number] => [-x, y, s]);
  plate(mesh, outline([...right, [0, 2.6, 0.1], ...left]), 0.13, 0, -0.42, 0, 0);
  for (const side of [1, -1]) {
    const wing: [number, number, number][] = [[1.42, 1.5, 0.1], [2.0, 0.84, 0.12], [2.0, 1.84, 0.07], [1.42, 2.1, 0.07]];
    const corners = side === 1 ? wing : wing.map(([x, y, s]): [number, number, number] => [-x, y, s]).reverse();
    plate(mesh, outline(corners, 6), 0.05, -0.08, -0.36, side * 1.7, 1.6);
  }
  return mesh;
}

/** The marks around a safe's dial. */
export function ticks(): Mesh {
  const mesh = empty();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, long = i % 6 === 0;
    const c = Math.cos(a), s = Math.sin(a), from = long ? 1.5 : 1.545, to = 1.62;
    const path = [from, to].map((r) => ({ x: c * r, y: s * r, nx: -s, ny: c }));
    sweep(mesh, path, softRectangle(long ? 0.03 : 0.016, -0.02, 0.03, 0.006, 1), { caps: true });
  }
  return mesh;
}
