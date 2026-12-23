// The things people left around the valley, piece by piece: crates, fences, crosses, carts, stakes, camps, ruins.
// Every function draws in the site's own mesh (Site in structures.js), so a landmark costs the same number of draw
// calls however much is lying about. (x, z) are local to the site, y is the ground there, ry the heading.
import { box, cyl, group } from './models.js';

export const C = {
  wood: 0x6a4428, wood2: 0x7a5434, wood3: 0x5a3a22, beam: 0x3a2414, log: 0x5a3820, stone: 0x8a8494, dark: 0x4a4454, moss: 0x6a7a62,
  iron: 0x1c1a22, bone: 0xd8d0b8, straw: 0xd8b040, sack: 0xa89468, cloth: 0xd8ccb0, red: 0x9a2020, earth: 0x4a3a28, leaf: 0x3e5a2c,
  garlic: 0xf0ead8, wax: 0xe8dcc0, flame: 0xffc050, pumpkin: 0xe07818, rust: 0x5a3426,
};
const TAU = Math.PI * 2;
// a piece written around its own origin, standing at a spot of the site (it melts into the site's mesh: models.js bake)
export const at = (s, x, y, z, ry = 0) => {
  const g = group(s.g || s, '', x, y, z);
  g.rotation.y = ry;
  g.userData.loose = true;
  return g;
};

export function crate(s, x, y, z, ry = 0, w = 0.8) {
  const g = at(s, x, y, z, ry), h = w * 0.9;
  box(g, w, h, w, C.wood2, 0, h / 2, 0);
  for (const e of [-1, 1]) {
    box(g, w + 0.06, 0.1, w + 0.06, C.beam, 0, e < 0 ? 0.06 : h - 0.04, 0);
    box(g, 0.1, h, w + 0.05, C.beam, e * w * 0.45, h / 2, 0);
  }
}
export function sack(s, x, y, z, k = 1) {
  const g = at(s, x, y, z, x * 3);
  cyl(g, 0.16 * k, 0.32 * k, 0.55 * k, 6, C.sack, 0, 0.27 * k, 0, { tex: 'cloth' });
  cyl(g, 0.13 * k, 0.07 * k, 0.14 * k, 5, C.sack, 0, 0.6 * k, 0, { tex: 'cloth' });
}
export function barrel(s, x, y, z, lying = false) {
  const g = at(s, x, y, z, x + z);
  const o = lying ? { rx: Math.PI / 2 } : {}, cy = lying ? 0.4 : 0.5;
  cyl(g, 0.4, 0.4, 1, 8, C.wood, 0, cy, 0, o);
  for (const k of [-0.3, 0.3]) cyl(g, 0.43, 0.43, 0.08, 8, C.iron, 0, lying ? cy : cy + k, lying ? k : 0, o);
}
export function woodpile(s, x, y, z, ry = 0, n = 4) {
  const g = at(s, x, y, z, ry);
  for (let r = 0; r < 3; r++) for (let i = 0; i < n - r; i++)
    cyl(g, 0.14, 0.14, 1, 5, i % 2 ? C.log : 0x6a4a2c, (i - (n - r - 1) / 2) * 0.29, 0.14 + r * 0.24, 0, { rx: Math.PI / 2, ry: i, tex: 'bark' });
  for (const e of [-1, 1]) box(g, 0.08, 0.9, 0.08, C.beam, e * (n * 0.145 + 0.08), 0.45, 0);
}
export function stump(s, x, y, z, axe = false) {
  const g = at(s, x, y, z, x);
  cyl(g, 0.32, 0.42, 0.5, 7, C.log, 0, 0.25, 0, { tex: 'bark' });
  cyl(g, 0.3, 0.3, 0.02, 7, 0xb08a58, 0, 0.51, 0, { tex: 'timber' });
  if (!axe) return;
  box(g, 0.05, 0.75, 0.05, C.wood, 0.16, 0.86, 0, { rz: -0.5 });
  box(g, 0.24, 0.16, 0.04, 0x9098a8, -0.02, 0.56, 0, { rz: -0.5, tex: 'iron' });
}
export function log(s, x, y, z, ry = 0, len = 3, r = 0.28) {
  const g = at(s, x, y, z, ry);
  cyl(g, r * 0.85, r, len, 6, C.log, 0, r * 0.8, 0, { rx: Math.PI / 2, tex: 'bark' });
  cyl(g, r * 0.72, r * 0.72, len + 0.02, 6, 0xb08a58, 0, r * 0.8, 0, { rx: Math.PI / 2, tex: 'timber' });
  cyl(g, 0.02, r * 0.3, 0.7, 4, C.log, r * 0.6, r * 1.5, len * 0.2, { rz: -0.7, tex: 'bark' });
  box(g, r * 1.2, 0.05, len * 0.4, C.leaf, 0, r * 1.75, -len * 0.15, { tex: 'grass' });
}
// posts and two rails along a line; gone: which spans have fallen
export function fence(s, x1, z1, x2, z2, ground, gone = []) {
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 1.9)), ry = Math.atan2(-(z2 - z1), x2 - x1);
  const p = (i) => { const t = i / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t; return [x, ground(x, z), z]; };
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = p(i);
    box(s.g, 0.13, 1.15, 0.13, C.wood3, x, y + 0.5, z, { ry, rz: Math.sin(i * 7.3) * 0.12 });
    if (i === n) break;
    const [xb, yb, zb] = p(i + 1), l = len / n;
    if (gone.includes(i)) { box(s.g, l * 0.9, 0.1, 0.06, C.wood3, (x + xb) / 2, Math.min(y, yb) + 0.1, (z + zb) / 2 + 0.3, { ry: ry + 0.4 }); continue; }
    const tilt = Math.atan2(yb - y, l);
    for (const h of [0.45, 0.88]) box(s.g, l * 1.03, 0.11, 0.06, C.wood2, (x + xb) / 2, (y + yb) / 2 + h, (z + zb) / 2, { ry, rz: tilt + Math.sin(i * 3.1 + h * 9) * 0.05 });
  }
}
// logs sharpened and planted side by side
export function palisade(s, x1, z1, x2, z2, h = 2.4) {
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.round(len / 0.4);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, k = h + Math.sin(i * 5.7) * 0.25;
    cyl(s.g, 0.18, 0.2, k, 5, i % 3 ? C.log : 0x4a3420, x, k / 2 - 0.2, z, { tex: 'bark', ry: i });
    cyl(s.g, 0, 0.18, 0.45, 5, 0x9a7a50, x, k + 0.02, z, { tex: 'timber', ry: i });
  }
  s.wall(x1, z1, x2, z2, 0.4);
}
// a barricade of crossed stakes pointing outwards (+z)
export function stakes(s, x, y, z, ry = 0, w = 2.6) {
  const g = at(s, x, y, z, ry), n = Math.round(w / 0.6);
  cyl(g, 0.1, 0.1, w, 5, C.log, 0, 0.62, 0, { rz: Math.PI / 2, tex: 'bark' });
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) {
    const px = (i + 0.5 - n / 2) * 0.58 + e * 0.1;
    cyl(g, 0.02, 0.08, 1.9, 4, i % 2 ? 0x8a6a42 : C.log, px, 0.66, 0, { rx: e * 0.75, tex: 'timber' });
  }
  s.block(x, z, 0.7);
}
export function signpost(s, x, y, z, arms) {
  const g = at(s, x, y, z, 0);
  box(g, 0.16, 2.6, 0.16, C.wood3, 0, 1.2, 0, { rz: 0.04 });
  arms.forEach((ry, i) => {
    const a = 2.25 - i * 0.4, dx = Math.sin(ry), dz = Math.cos(ry);
    box(g, 0.08, 0.26, 1.1, i % 2 ? C.wood2 : C.wood, dx * 0.55, a, dz * 0.55, { ry });
    box(g, 0.07, 0.18, 0.18, i % 2 ? C.wood2 : C.wood, dx * 1.12, a, dz * 1.12, { ry, rx: Math.PI / 4 });
    box(g, 0.1, 0.05, 0.7, C.beam, dx * 0.5, a, dz * 0.5, { ry });
  });
  s.block(x, z, 0.25);
}
export function cross(s, x, y, z, ry = 0, k = 1, color = C.wood3) {
  const g = at(s, x, y, z, ry), t = Math.sin(x * 9 + z * 5) * 0.14;
  box(g, 0.13 * k, 1.5 * k, 0.11 * k, color, 0, 0.65 * k, 0, { rz: t });
  box(g, 0.7 * k, 0.13 * k, 0.1 * k, color, -Math.sin(t) * k, 1.02 * k, 0, { rz: t });
}
export function mound(s, x, y, z, ry = 0, len = 1.9) {
  const g = at(s, x, y, z, ry);
  box(g, 0.95, 0.3, len, C.earth, 0, 0.05, 0);
  box(g, 0.65, 0.2, len * 0.8, 0x3a2a1a, 0, 0.17, 0);
}
export function skull(p, x, y, z, k = 1, ry = 0) {
  const c = Math.cos(ry), n = Math.sin(ry), q = (a, b) => [x + a * c + b * n, z - a * n + b * c];
  box(p, 0.24 * k, 0.22 * k, 0.26 * k, C.bone, x, y + 0.14 * k, z, { ry });
  const [jx, jz] = q(0, 0.05 * k);
  box(p, 0.16 * k, 0.1 * k, 0.18 * k, C.bone, jx, y + 0.02 * k, jz, { ry });
  for (const e of [-1, 1]) { const [ex, ez] = q(e * 0.06 * k, 0.13 * k); box(p, 0.06 * k, 0.07 * k, 0.03 * k, 0x100c10, ex, y + 0.14 * k, ez, { ry }); }
}
export function bones(s, x, y, z, n = 5) {
  for (let i = 0; i < n; i++) box(s.g, 0.07, 0.06, 0.5 + (i % 3) * 0.12, C.bone, x + Math.sin(i * 2.4) * 0.4, y + 0.05 + (i % 2) * 0.05, z + Math.cos(i * 1.9) * 0.4, { ry: i * 1.3 });
  skull(s.g, x + 0.1, y + 0.05, z + 0.15, 1, x);
}
export function pike(s, x, y, z, ry = 0, h = 2.6) {
  box(s.g, 0.09, h, 0.09, C.log, x, y + h / 2 - 0.1, z, { rz: Math.sin(x + z) * 0.08 });
  skull(s.g, x - Math.sin(Math.sin(x + z) * 0.08) * h * 0.5, y + h - 0.12, z, 1.15, ry);
}
export function cart(s, x, y, z, ry = 0, broken = true) {
  const g = at(s, x, y, z, ry), t = broken ? 0.22 : 0;
  box(g, 1.5, 0.12, 2.7, C.wood, 0, 0.72 - t, 0, { rz: t });
  for (const e of [-1, 1]) box(g, 0.1, 0.45, 2.7, C.wood2, e * 0.72, 0.95 - t + e * t * 0.7, 0, { rz: t });
  box(g, 1.5, 0.45, 0.1, C.wood2, 0, 0.95 - t, -1.32, { rz: t });
  for (const e of [-1, 1]) box(g, 0.09, 0.09, 1.7, C.beam, e * 0.4, 0.55 - t, 2.1, { rx: 0.2 });
  const wheel = (wx, wy, wz, o) => {
    cyl(g, 0.6, 0.6, 0.1, 10, C.beam, wx, wy, wz, o);
    cyl(g, 0.44, 0.44, 0.12, 10, C.wood2, wx, wy, wz, o);
    cyl(g, 0.12, 0.12, 0.2, 6, C.iron, wx, wy, wz, o);
  };
  wheel(-0.92, 0.6, -0.3, { rz: Math.PI / 2 });
  if (broken) wheel(1.5, 0.1, 0.5, { rx: 0.12 });
  else wheel(0.92, 0.6, -0.3, { rz: Math.PI / 2 });
  s.rect(x, z, 1.4, 2.6, ry, 0.6);
}
// a cold camp: a ring of stones, charred logs, a bedroll and what was left behind; lit: someone was here not long ago
export function camp(s, x, y, z, ry = 0, lit = false) {
  const g = at(s, x, y, z, ry);
  for (let i = 0; i < 7; i++) box(g, 0.28, 0.22, 0.24, i % 2 ? C.stone : C.dark, Math.sin((i / 7) * TAU) * 0.62, 0.08, Math.cos((i / 7) * TAU) * 0.62, { ry: i });
  for (let i = 0; i < 4; i++) cyl(g, 0.06, 0.07, 0.8, 4, 0x1e1614, Math.sin(i * 1.57) * 0.15, 0.18, Math.cos(i * 1.57) * 0.15, { rx: Math.cos(i * 1.57) * 1.1, rz: -Math.sin(i * 1.57) * 1.1, tex: 'bark' });
  box(g, 0.75, 0.14, 1.8, 0x6a5a48, 1.7, 0.08, 0.2, { ry: 0.2, tex: 'cloth' });
  box(g, 0.6, 0.18, 0.35, 0x8a3030, 1.55, 0.18, -0.55, { ry: 0.2, tex: 'cloth' });
  cyl(g, 0.22, 0.22, 1.6, 6, C.log, -1.5, 0.2, 0, { rx: Math.PI / 2, tex: 'bark' });
  if (!lit) return;
  cyl(g, 0, 0.26, 0.75, 5, 0xff7020, 0, 0.45, 0, { glow: 2.6 });
  cyl(g, 0, 0.14, 0.9, 5, 0xffd040, 0, 0.5, 0, { glow: 3, ry: 0.6 });
  s.light(x, y + 1, z, 0xff8030, 2.6, 2.4);
  s.smoke(x, y + 0.9, z, 0.6);
}
// the corner of a house nobody rebuilt
export function ruin(s, x, y, z, ry = 0) {
  const g = at(s, x, y, z, ry), W = 3.4, D = 2.8, row = (n, len, f) => { for (let i = 0; i < n; i++) f((i + 0.5) * (len / n), i); };
  const hs = [2.5, 1.9, 2.2, 1.1, 0.5], ht = [2.6, 1.5, 0.8, 0.35];
  row(5, W, (d, i) => box(g, W / 5 + 0.02, hs[i] + 0.5, 0.5, i === 1 ? C.moss : C.stone, d, hs[i] / 2 - 0.25, 0));
  row(4, D, (d, i) => box(g, 0.5, ht[i] + 0.5, D / 4 + 0.02, i === 2 ? C.moss : C.stone, 0, ht[i] / 2 - 0.25, d));
  box(g, 0.2, 0.2, 3, C.beam, 1.4, 1.2, 1, { rx: 0.7, ry: 0.4 });
  for (const [a, b, k] of [[2, 1.2, 0.5], [1.2, 2, 0.35], [3, 0.9, 0.4], [2.7, 2.3, 0.3]]) box(g, k * 1.3, k, k, C.stone, a, k * 0.3, b, { ry: a * 3, rx: 0.3 });
  const c = Math.cos(ry), n = Math.sin(ry), w = (a, b) => [x + a * c + b * n, z - a * n + b * c];
  s.wall(...w(0, 0), ...w(W * 0.75, 0), 0.5);
  s.wall(...w(0, 0), ...w(0, D * 0.7), 0.5);
}
// a dead giant, hollow and dark inside
export function hollowTree(s, x, y, z, ry = 0) {
  const g = at(s, x, y, z, ry), c = 0x5a4e42;
  cyl(g, 0.75, 1.15, 3.2, 7, c, 0, 1.4, 0, { tex: 'bark' });
  cyl(g, 0.35, 0.78, 1.6, 6, c, 0.15, 3.7, 0, { rz: -0.15, tex: 'bark' });
  for (const [a, b, r, l, rx, rz] of [[0.7, 4.3, 0.2, 2.2, 0.2, -0.9], [-0.55, 3.6, 0.18, 1.9, -0.3, 1], [0.1, 5, 0.16, 1.7, 0.5, -0.1]]) cyl(g, 0.03, r, l, 5, c, a, b, 0, { rx, rz, tex: 'bark' });
  for (let i = 0; i < 5; i++) cyl(g, 0.05, 0.28, 1.3, 4, c, Math.sin(i * 1.3 + 1) * 1.15, 0.2, Math.cos(i * 1.3 + 1) * 1.15, { rx: Math.cos(i * 1.3 + 1) * -0.9, rz: Math.sin(i * 1.3 + 1) * 0.9, tex: 'bark' });
  box(g, 0.75, 1.5, 0.3, 0x0a0808, 0, 0.85, 0.96, { rx: -0.12 });
  box(g, 0.4, 0.4, 0.3, 0x0a0808, 0, 1.75, 0.86, { rx: -0.12, rz: Math.PI / 4 });
  for (const e of [-1, 1]) box(g, 0.07, 0.06, 0.03, 0xffe040, e * 0.13, 1.25, 1.1, { glow: 2.4 });
  s.block(x, z, 1.15);
}
export function menhirs(s, x, z, ground, n = 6, r = 4) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, h = 1.6 + ((i * 7) % 5) * 0.32, y = ground(px, pz), fallen = i === 2;
    box(s.g, 0.8, h, 0.5, i % 2 ? C.moss : 0x7a7484, px, y + (fallen ? 0.2 : h / 2 - 0.25), pz, { ry: a, rx: fallen ? 1.45 : Math.sin(i * 5) * 0.1, tex: 'rock' });
    s.block(px, pz, 0.6);
  }
  box(s.g, 1.5, 0.5, 0.9, 0x7a7484, x, ground(x, z) + 0.15, z, { ry: 0.4, tex: 'rock' });
}
export function pumpkins(s, x, z, ground, n = 6) {
  for (let i = 0; i < n; i++) {
    const px = x + Math.sin(i * 2.4) * (0.5 + i * 0.25), pz = z + Math.cos(i * 2.4) * (0.5 + i * 0.25), r = 0.2 + ((i * 5) % 4) * 0.05, y = ground(px, pz);
    cyl(s.g, r * 0.8, r, r * 1.1, 7, C.pumpkin, px, y + r * 0.5, pz, { tex: 'cloth' });
    box(s.g, 0.05, 0.14, 0.05, C.leaf, px, y + r * 1.15, pz, { rz: 0.3 });
  }
}
export function candles(p, x, y, z, n = 4, color = C.flame) {
  for (let i = 0; i < n; i++) {
    const px = x + Math.sin(i * 2.1) * 0.24, pz = z + Math.cos(i * 2.1) * 0.24, h = 0.12 + ((i * 3) % 4) * 0.07;
    box(p, 0.08, h, 0.08, C.wax, px, y + h / 2, pz);
    box(p, 0.05, 0.1, 0.05, color, px, y + h + 0.05, pz, { glow: 3 });
  }
}
export function garlic(p, x, y, z, w = 1) {
  for (let i = 0; i < 6; i++) { const t = i / 5; box(p, 0.11, 0.13, 0.1, C.garlic, x + (t - 0.5) * w, y - Math.sin(t * Math.PI) * 0.16, z, { rz: t * 2 }); }
}
// a line between two poles with the washing nobody dared to come out and take in
export function clothesline(s, x1, z1, x2, z2, colors) {
  const len = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(-(z2 - z1), x2 - x1), n = colors.length;
  for (const [x, z] of [[x1, z1], [x2, z2]]) { box(s.g, 0.12, 2.2, 0.12, C.wood3, x, 1.05, z); s.block(x, z, 0.2); }
  for (let i = 0; i < 4; i++) {
    const a = i / 4, b = (i + 1) / 4, ya = 2 - Math.sin(a * Math.PI) * 0.22, yb = 2 - Math.sin(b * Math.PI) * 0.22, m = (a + b) / 2;
    box(s.g, len / 4 + 0.04, 0.03, 0.03, 0xb09060, x1 + (x2 - x1) * m, (ya + yb) / 2, z1 + (z2 - z1) * m, { ry, rz: Math.atan2(yb - ya, len / 4) });
  }
  colors.forEach((c, i) => {
    const t = (i + 0.7) / (n + 0.4), h = 0.6 + (i % 3) * 0.22, w = 0.45 + (i % 2) * 0.2, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = 1.98 - Math.sin(t * Math.PI) * 0.22;
    box(s.g, w, h, 0.04, c, x, y - h / 2, z, { ry, rx: Math.sin(i * 4) * 0.12, tex: 'cloth' });
  });
}
export function bench(s, x, y, z, ry = 0) {
  const g = at(s, x, y, z, ry);
  box(g, 1.7, 0.1, 0.42, C.wood2, 0, 0.5, 0);
  for (const e of [-1, 1]) box(g, 0.12, 0.5, 0.36, C.wood3, e * 0.65, 0.25, 0);
}
export function trough(s, x, y, z, ry = 0) {
  const g = at(s, x, y, z, ry);
  box(g, 2, 0.55, 0.8, C.stone, 0, 0.28, 0);
  box(g, 1.7, 0.04, 0.54, 0x2a5a7a, 0, 0.55, 0);
  s.rect(x, z, 1.8, 0.6, ry, 0.4);
}
// something hanging from an iron arm: a cage with what is left of its guest
export function gibbet(s, x, y, z, ry = 0) {
  const g = at(s, x, y, z, ry);
  box(g, 0.2, 4.2, 0.2, C.beam, 0, 2, 0);
  box(g, 1.5, 0.16, 0.16, C.beam, 0.65, 4, 0);
  box(g, 0.12, 0.9, 0.12, C.beam, 0.35, 3.65, 0, { rz: -0.8 });
  box(g, 0.04, 0.6, 0.04, C.iron, 1.25, 3.6, 0);
  for (let i = 0; i < 6; i++) box(g, 0.05, 1.3, 0.05, C.iron, 1.25 + Math.sin((i / 6) * TAU) * 0.32, 2.65, Math.cos((i / 6) * TAU) * 0.32);
  for (const h of [2, 2.7, 3.3]) cyl(g, 0.36, 0.36, 0.06, 6, C.iron, 1.25, h, 0);
  skull(g, 1.25, 2.75, 0, 1, 0.4);
  box(g, 0.2, 0.55, 0.14, C.bone, 1.25, 2.4, 0);
  s.block(x, z, 0.3);
}
// a wayside cross under its little roof, with candles somebody still comes to light
export function calvary(s, x, y, z, ry = 0, lit = true) {
  const g = at(s, x, y, z, ry);
  box(g, 1.1, 0.35, 0.9, C.stone, 0, 0.12, 0);
  box(g, 0.2, 2.5, 0.18, C.wood3, 0, 1.5, 0);
  box(g, 1.05, 0.17, 0.16, C.wood3, 0, 2.05, 0);
  for (const e of [-1, 1]) box(g, 0.85, 0.08, 0.55, C.wood, e * 0.33, 2.85, 0, { rz: -e * 0.65 });
  box(g, 0.16, 0.7, 0.1, 0xb8a890, 0, 1.85, 0.12, { tex: 'marble' });
  box(g, 0.7, 0.1, 0.09, 0xb8a890, 0, 2.05, 0.12, { tex: 'marble' });
  garlic(g, 0, 1.6, 0.14, 0.6);
  if (lit) { candles(g, 0, 0.3, 0.3); s.light(x, y + 0.9, z, 0xffc070, 1.7, 1.3); }
  s.block(x, z, 0.5);
}
export function haystack(s, x, y, z, k = 1) {
  const g = at(s, x, y, z, x);
  cyl(g, 1.05 * k, 1.35 * k, 1.5 * k, 8, C.straw, 0, 0.7 * k, 0);
  cyl(g, 0.05, 1.08 * k, 0.95 * k, 8, 0xc8a030, 0, 1.9 * k, 0);
  box(g, 0.07, 1.8 * k, 0.07, C.wood3, 0.9 * k, 1.1 * k, 0.6 * k, { rz: 0.5 });
  s.block(x, z, 1.3 * k);
}
export function boat(s, x, y, z, ry = 0) {
  const g = at(s, x, y, z, ry);
  box(g, 1.1, 0.12, 2.6, C.wood3, 0, 0.1, 0);
  for (const e of [-1, 1]) {
    box(g, 0.1, 0.5, 2.7, C.wood, e * 0.6, 0.3, 0, { rz: -e * 0.25 });
    box(g, 0.1, 0.5, 0.95, C.wood, e * 0.3, 0.32, 1.6, { ry: -e * 0.72 });
  }
  box(g, 1.2, 0.5, 0.1, C.wood, 0, 0.3, -1.35);
  for (const k of [-0.5, 0.5]) box(g, 1.15, 0.07, 0.26, C.wood2, 0, 0.42, k);
  box(g, 0.07, 0.07, 2.4, C.wood2, 0.2, 0.52, 0.1, { ry: 0.3 });
}
export function rubble(s, x, y, z, n = 6, r = 1.2, color = C.stone) {
  for (let i = 0; i < n; i++) {
    const k = 0.22 + ((i * 7) % 5) * 0.09, a = i * 2.4, d = r * Math.sqrt((i + 0.3) / n);
    box(s.g, k * 1.4, k, k * 1.1, i % 3 ? color : C.moss, x + Math.sin(a) * d, y + k * 0.3, z + Math.cos(a) * d, { ry: i * 1.9, rx: Math.sin(i * 3) * 0.35 });
  }
}
export function ivy(p, x, y, z, w, h, side = 'z') {
  for (let i = 0; i < 7; i++) {
    const a = ((i * 5) % 7) / 7 - 0.5, b = ((i * 3) % 7) / 7, k = 0.5 + ((i * 4) % 3) * 0.2, lx = a * w, ly = y + (1 - b) * h * 0.5;
    if (side === 'z') box(p, k, h * (0.35 + b * 0.4), 0.08, i % 2 ? C.leaf : 0x2e4a26, x + lx, ly, z, { tex: 'litter' });
    else box(p, 0.08, h * (0.35 + b * 0.4), k, i % 2 ? C.leaf : 0x2e4a26, x, ly, z + lx, { tex: 'litter' });
  }
}
