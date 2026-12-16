// Campus walkway graph + shortest path (Dijkstra). Coordinates match the SVG map (1000 x 700).
// 1 map unit ≈ 0.8 meters.
export const NODES: Record<string, [number, number]> = {
  GATE: [512, 650],   // main entrance
  PLAZA: [512, 470],  // courtyard between the two buildings
  A1D: [330, 470],    // academic building door
  A2D: [700, 470],    // administration building door
  BACK: [512, 300],   // covered walkway behind the plaza
};

// [a, b, step-free]
export const EDGES: [string, string, boolean][] = [
  ["GATE", "PLAZA", true],
  ["PLAZA", "A1D", true],
  ["PLAZA", "A2D", true],
  ["PLAZA", "BACK", true],
  ["BACK", "A1D", false],  // the short way behind the buildings has three steps
  ["BACK", "A2D", true],
];

export const ENTRY: Record<string, string> = {
  A1: "A1D",
  A2: "A2D",
};

// Door points on each building (where the path leaves the building)
export const DOOR: Record<string, [number, number]> = {
  A1: [300, 470],
  A2: [730, 470],
};

const METERS_PER_UNIT = 0.8;
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function shortestPath(fromB: string, toB: string, accessible = false) {
  if (fromB === toB) return { points: [DOOR[fromB]], meters: 0, minutes: 0, steps: [] as string[] };
  const start = ENTRY[fromB];
  const goal = ENTRY[toB];
  if (!start || !goal) return null;
  const adj: Record<string, { to: string; w: number }[]> = {};
  for (const [a, b, acc] of EDGES) {
    if (accessible && !acc) continue;
    const w = dist(NODES[a], NODES[b]);
    (adj[a] ||= []).push({ to: b, w });
    (adj[b] ||= []).push({ to: a, w });
  }
  const d: Record<string, number> = { [start]: 0 };
  const prev: Record<string, string> = {};
  const seen = new Set<string>();
  while (true) {
    let u: string | null = null;
    for (const k of Object.keys(d)) if (!seen.has(k) && (u === null || d[k] < d[u])) u = k;
    if (u === null) return null;
    if (u === goal) break;
    seen.add(u);
    for (const e of adj[u] || []) {
      const nd = d[u] + e.w;
      if (d[e.to] === undefined || nd < d[e.to]) { d[e.to] = nd; prev[e.to] = u; }
    }
  }
  const nodes: string[] = [];
  for (let n: string | undefined = goal; n; n = prev[n]) nodes.unshift(n);
  const points: [number, number][] = [DOOR[fromB], ...nodes.map((n) => NODES[n]), DOOR[toB]];
  let units = 0;
  for (let i = 1; i < points.length; i++) units += dist(points[i - 1], points[i]);
  const meters = Math.round(units * METERS_PER_UNIT);
  return { points, meters, minutes: Math.max(1, Math.round(meters / 75)), steps: nodes };
}

export function walkMinutes(a?: string | null, b?: string | null) {
  if (!a || !b) return 0;
  return shortestPath(a, b)?.minutes ?? 0;
}
