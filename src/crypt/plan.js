// The ground plan of the catacombs, far to the east of the valley: rooms cut out of solid rock on a grid of 2 m tiles.
// It answers for everything the rest of the game asks about the ground there (world.js setRealm): the floor under the
// feet, what is solid, how far the camera can back off, the way for the creatures (nav.js) and the dotted guide line.
export const OX = 1200, OZ = 0, T = 2; // world position of tile (0, 0) and its size in metres
export const W = 70, H = 48;

// y: height of the floor, or `ramp`: [axis, height at the low end, height at the high end] along it; ceil: headroom
const R = (id, i, j, w, h, o = {}) => ({ id, i, j, w, h, y: 22, ceil: 4.4, wall: 'brick', floor: 'slab', tint: 0xb8b0c8, ...o });
export const ROOMS = [
  R('stairs', 33, 40, 3, 6, { ramp: ['z', 22, 26], steps: true }),
  R('entry', 32, 35, 5, 5, { ceil: 5 }),
  R('porch', 33, 33, 3, 2, { ceil: 3.8 }),
  R('hub', 27, 23, 15, 10, { ceil: 7, wall: 'ashlar', tint: 0xb4b0cc }),
  // west: the soldiers
  R('gallery', 11, 27, 16, 2, { ceil: 5.6, tint: 0xc0a898 }),
  R('statues', 2, 23, 9, 10, { ceil: 5.8, wall: 'ashlar', tint: 0xa8b4c0 }),
  R('down', 5, 17, 2, 6, { ramp: ['z', 20, 22], steps: true, tint: 0xb0a898 }),
  R('ossuary', 2, 7, 13, 10, { y: 20, ceil: 5, wall: 'skull', tint: 0xd0c0a0 }),
  R('back1', 15, 15, 13, 2, { ramp: ['x', 20, 22], tint: 0xb0a898 }),
  R('back2', 28, 15, 2, 8, { tint: 0xb0a898 }),
  // east: the queen
  R('hall', 42, 27, 4, 2),
  R('torches', 46, 23, 9, 10, { ceil: 6, wall: 'ashlar', tint: 0xc8b0a8 }),
  R('sink', 50, 17, 2, 6, { ramp: ['z', 19.6, 22], steps: true, tint: 0x90a89c }),
  R('flood1', 50, 15, 10, 2, { y: 19.6, ceil: 4, floor: 'mud', tint: 0x88a898, wet: true }),
  R('flood2', 58, 5, 2, 10, { y: 19.6, ceil: 4, floor: 'mud', tint: 0x88a898, wet: true }),
  R('flood3', 55, 5, 3, 2, { y: 19.6, ceil: 4, floor: 'mud', tint: 0x88a898, wet: true }),
  R('rise', 53, 5, 2, 2, { ramp: ['x', 20.5, 19.6], floor: 'mud', tint: 0x90a89c }),
  R('queen', 44, 3, 9, 9, { y: 20.5, ceil: 5.8, wall: 'ashlar', floor: 'checker', tint: 0xb8a8c8 }),
  R('back3', 44, 12, 2, 6, { ramp: ['z', 20.5, 22], tint: 0xb0a8b8 }),
  R('back4', 39, 18, 7, 2, { tint: 0xb0a8b8 }),
  R('back5', 39, 20, 2, 3, { tint: 0xb0a8b8 }),
  R('niche', 60, 15, 2, 2, { ramp: ['x', 19.6, 20], ceil: 3.4, tint: 0xa8a098 }),
  R('hidden', 62, 13, 5, 6, { y: 20, ceil: 4.2, tint: 0xd8b8a0 }),
  // north: the king
  R('royal', 33, 21, 3, 2, { ramp: ['z', 21, 22], ceil: 5, wall: 'ashlar' }),
  R('vigil', 32, 16, 5, 5, { y: 21, ceil: 5.2, wall: 'ashlar', tint: 0xc8b098 }),
  R('neck', 33, 14, 3, 2, { ramp: ['z', 20, 21], ceil: 5, wall: 'ashlar' }),
  R('throne', 28, 2, 13, 12, { y: 20, ceil: 9.5, wall: 'ashlar', floor: 'checker', tint: 0xa8a0c4 }),
];
export const ROOM = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
for (const r of ROOMS) {
  r.x0 = OX + r.i * T; r.z0 = OZ + r.j * T; r.x1 = r.x0 + r.w * T; r.z1 = r.z0 + r.h * T;
  r.cx = (r.x0 + r.x1) / 2; r.cz = (r.z0 + r.z1) / 2;
  r.top = (r.ramp ? Math.max(r.ramp[1], r.ramp[2]) : r.y) + r.ceil;
}
export const WATER_Y = 20.35; // the flooded passage

// What closes: the tiles each one covers ([i, j, w, h]) and the way it spans ('x' or 'z')
export const GATES = {
  royal: { at: [33, 22, 3, 1], span: 'x', kind: 'door' },
  statue: { at: [5, 22, 2, 1], span: 'x', kind: 'bars' },
  ossIn: { at: [5, 17, 2, 1], span: 'x', kind: 'bars' },
  ossOut: { at: [15, 15, 1, 2], span: 'z', kind: 'bars' },
  torch: { at: [50, 22, 2, 1], span: 'x', kind: 'bars' },
  crack: { at: [60, 15, 1, 2], span: 'z', kind: 'crack' },
  queenIn: { at: [54, 5, 1, 2], span: 'z', kind: 'bars' },
  queenOut: { at: [44, 12, 2, 1], span: 'x', kind: 'bars' },
  boss: { at: [33, 14, 3, 1], span: 'x', kind: 'bars' },
};

const tile = new Int8Array(W * H).fill(-1); // room of each tile
ROOMS.forEach((r, n) => { for (let j = r.j; j < r.j + r.h; j++) for (let i = r.i; i < r.i + r.w; i++) tile[j * W + i] = n; });
const shut = new Uint8Array(W * H); // closed by a gate
export const pillars = []; // { x, z, r }: thick columns, which stop the camera too

const I = (x) => Math.floor((x - OX) / T), J = (z) => Math.floor((z - OZ) / T);
const roomIJ = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? null : ROOMS[tile[j * W + i]] || null);
export const isOpen = (i, j) => !!roomIJ(i, j) && !shut[j * W + i];
export const roomAt = (x, z) => roomIJ(I(x), J(z));
export const roomOfTile = roomIJ;
export function floorOf(r, x, z) {
  if (!r.ramp) return r.y;
  const [axis, a, b] = r.ramp, k = axis === 'x' ? (x - r.x0) / (r.x1 - r.x0) : (z - r.z0) / (r.z1 - r.z0);
  return a + (b - a) * Math.min(1, Math.max(0, k));
}
export function setGate(id, closed) {
  const [i, j, w, h] = GATES[id].at;
  for (let b = j; b < j + h; b++) for (let a = i; a < i + w; a++) shut[b * W + a] = closed ? 1 : 0;
}

const NEAR = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
export const realm = {
  has: (x, z) => x > OX - 60 && x < OX + W * T + 60 && z > OZ - 60 && z < OZ + H * T + 60,
  open: (x, z) => isOpen(I(x), J(z)),
  // where feet would rest; inside the rock, at the level of the floor next to it
  ground(x, z) {
    const i = I(x), j = J(z);
    for (const [a, b] of NEAR) { const r = roomIJ(i + a, j + b); if (r) return floorOf(r, x, z); }
    return 22;
  },
  // rock (and a closed gate) reaches above every ceiling: it stops bolts and spells
  height(x, z) { return isOpen(I(x), J(z)) ? realm.ground(x, z) : 34; },
  // keeps a round body of radius r out of the rock
  collide(pos, r) {
    const ci = I(pos.x), cj = J(pos.z);
    if (!isOpen(ci, cj)) {
      // squeezed inside (a gate came down on it): out through the nearest open side
      let best = null, bd = Infinity;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (isOpen(ci + a, cj + b)) {
        const x = Math.min(Math.max(pos.x, OX + (ci + a) * T + r), OX + (ci + a + 1) * T - r), z = Math.min(Math.max(pos.z, OZ + (cj + b) * T + r), OZ + (cj + b + 1) * T - r);
        const d = Math.hypot(x - pos.x, z - pos.z);
        if (d < bd) { bd = d; best = [x, z]; }
      }
      if (best) [pos.x, pos.z] = best;
      return;
    }
    // sides first, then the corners, so a body slides along a wall without catching on its tiles
    const x0 = OX + ci * T, z0 = OZ + cj * T;
    if (!isOpen(ci - 1, cj)) pos.x = Math.max(pos.x, x0 + r);
    if (!isOpen(ci + 1, cj)) pos.x = Math.min(pos.x, x0 + T - r);
    if (!isOpen(ci, cj - 1)) pos.z = Math.max(pos.z, z0 + r);
    if (!isOpen(ci, cj + 1)) pos.z = Math.min(pos.z, z0 + T - r);
    for (const a of [0, 1]) for (const b of [0, 1]) {
      if (isOpen(ci + a * 2 - 1, cj + b * 2 - 1)) continue;
      const cx = x0 + a * T, cz = z0 + b * T, dx = pos.x - cx, dz = pos.z - cz, d = Math.hypot(dx, dz);
      if (d < r && d > 1e-5) { pos.x = cx + (dx / d) * r; pos.z = cz + (dz / d) * r; }
    }
  },
  // how far a camera can go from `o` along the unit vector `d` before it meets rock, ceiling, floor or a column
  ray(o, d, max) {
    const free = (t) => {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, i = I(x), j = J(z);
      if (!isOpen(i, j)) return false;
      const r = roomIJ(i, j);
      if (y > r.top - 0.1 || y < floorOf(r, x, z) + 0.2) return false;
      for (const p of pillars) if (Math.abs(p.x - x) < p.r && Math.hypot(p.x - x, p.z - z) < p.r) return false;
      return true;
    };
    const step = 0.2;
    for (let t = step; t < max + step; t += step) {
      const e = Math.min(t, max);
      if (free(e)) continue;
      let a = e - step, b = e;
      for (let n = 0; n < 5; n++) { const m = (a + b) / 2; if (free(m)) a = m; else b = m; }
      return Math.max(0, a);
    }
    return max;
  },
  // the way through the open rooms from one point to another (corner points), or null when something bars it
  route(from, to) {
    const s = J(from.z) * W + I(from.x), g = J(to.z) * W + I(to.x);
    if (!isOpen(I(from.x), J(from.z)) || !roomAt(to.x, to.z)) return null;
    const prev = new Int32Array(W * H).fill(-1), q = [g];
    prev[g] = g;
    for (let n = 0; n < q.length && prev[s] < 0; n++) {
      const c = q[n], i = c % W, j = (c / W) | 0;
      for (const [a, b] of NEAR.slice(1)) {
        const k = (j + b) * W + i + a;
        if (!isOpen(i + a, j + b) || prev[k] >= 0 || (a && b && !(isOpen(i + a, j) && isOpen(i, j + b)))) continue;
        prev[k] = c;
        q.push(k);
      }
    }
    if (prev[s] < 0) return null;
    const out = [{ x: from.x, z: from.z }];
    for (let c = prev[s]; c !== g; c = prev[c]) out.push({ x: OX + ((c % W) + 0.5) * T, z: OZ + (((c / W) | 0) + 0.5) * T });
    out.push({ x: to.x, z: to.z });
    return out;
  },
};
