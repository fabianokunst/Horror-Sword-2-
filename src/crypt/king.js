// The Bone King, who waits at the bottom of the catacombs: his body, his mind and his voice (registerCreature). He is a
// named, tough creature and not a T.boss, which is the Count's alone. All his blows are marked on the ground first.
//   the king:            a wide sweep · a strip of bone spikes · hands of the dead under the hunter, and soldiers
//   the king awake (<½): the crown burns; he sweeps twice, leaps across the hall and throws rings of skulls,
//                        which the blade can send back
import * as THREE from 'three';
import { registerCreature } from '../enemies.js';
import { Rig, tube, ellipsoid, spike, humanBones, eyes } from '../characters.js';
import { box, cyl, bake } from '../models.js';
import { glowSprite, basic } from '../ps1.js';
import { clip, sample, stride, clamp01, smooth, E } from '../anim.js';
import { groundAt } from '../world.js';
import { synth, sfx } from '../audio.js';
import { L } from '../i18n.js';
import { SOLID } from './stone.js';

const PI = Math.PI;
export const KING = L('O REI DOS OSSOS', 'THE BONE KING');

// ------------------------------------------------------------------ the body
function buildKing() {
  const B = 0xd8ccaa, D = 0x9a8c6c, ROBE = 0x4a1626, HEM = 0x2a0c18, GOLD = 0xe0ac38, IRON = 0x34323e, EYE = 0x70ffd0;
  const R = new Rig();
  humanBones(R, { arm: 1.08 });
  R.bone('cape', 'chest', [0, 1.55, -0.12]).bone('cape2', 'cape', [0, 1.0, -0.2], [0, 0.1, -0.34]);
  // spine, pelvis and ribs
  R.add(tube([{ p: [0, 0.95, 0], r: 0.05, c: D }, { p: [0, 1.2, 0], r: 0.045, c: B }, { p: [0, 1.4, -0.03], r: 0.05, c: B }, { p: [0, 1.7, 0], r: 0.04, c: B }], { segs: 6 }), ['hips', 'spine', 'chest', 'neck']);
  R.add(ellipsoid([0, 0.97, 0], [0.17, 0.09, 0.1], B, { w: 8, h: 5 }), 'hips');
  for (let i = 0; i < 4; i++) {
    const y = 1.46 - i * 0.085, w = 0.19 - Math.abs(i - 1) * 0.018, ring = [];
    for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; ring.push({ p: [Math.cos(a) * w, y - 0.03 * Math.sin(a), Math.sin(a) * 0.12], r: 0.017, c: i % 2 ? D : B }); }
    R.add(tube(ring, { closed: true, segs: 4 }), ['chest', 'spine']);
  }
  R.add(tube([{ p: [0, 1.5, 0.115], r: 0.024, c: B }, { p: [0, 1.22, 0.115], r: 0.02, c: D }], { segs: 5 }), 'chest');
  // skull: cranium, cheeks, jaw and burning eyes
  R.add(ellipsoid([0, 1.84, -0.01], [0.115, 0.12, 0.13], B, { w: 9, h: 7 }), 'head');
  R.add(ellipsoid([0, 1.755, 0.06], [0.075, 0.07, 0.07], B, { w: 7, h: 5 }), 'head');
  R.add(ellipsoid([0, 1.69, 0.05], [0.068, 0.03, 0.065], D, { w: 7, h: 4 }), 'head');
  for (const s of [-1, 1]) R.add(ellipsoid([0.045 * s, 1.81, 0.1], [0.034, 0.032, 0.02], 0x0c0810, { w: 6, h: 5 }), 'head');
  eyes(R, EYE, true, 1.81, 0.045, 0.018);
  for (const s of [-1, 1]) {
    const S = s > 0 ? 'L' : 'R', x = (v) => v * s, y = (k) => 1.5 - k * 1.08;
    R.add(tube([{ p: [x(0.2), 1.52, 0], r: 0.045, c: B }, { p: [x(0.23), y(0.14), 0], r: 0.027, c: B }, { p: [x(0.25), y(0.29), 0], r: 0.042, c: D }, { p: [x(0.262), y(0.4), 0], r: 0.026, c: B }, { p: [x(0.278), y(0.55), 0], r: 0.034, c: B }], { segs: 6 }), ['chest', 'arm' + S, 'fore' + S, 'hand' + S]);
    R.add(ellipsoid([x(0.285), y(0.62), 0.01], [0.034, 0.06, 0.045], D, { w: 6, h: 5 }), ['fore' + S, 'hand' + S]);
    R.add(tube([{ p: [x(0.1), 0.96, 0], r: 0.055, c: B }, { p: [x(0.11), 0.74, 0], r: 0.034, c: B }, { p: [x(0.12), 0.53, 0.01], r: 0.052, c: D }, { p: [x(0.12), 0.32, -0.01], r: 0.031, c: B }, { p: [x(0.12), 0.08, 0], r: 0.036, c: B }], { segs: 6 }), ['hips', 'leg' + S, 'shin' + S, 'foot' + S]);
    R.add(ellipsoid([x(0.12), 0.05, 0.06], [0.05, 0.04, 0.12], D, { w: 6, h: 4 }), ['shin' + S, 'foot' + S]);
    // shoulder plates with spikes
    R.add(ellipsoid([x(0.23), 1.56, 0], [0.13, 0.075, 0.12], GOLD, { w: 7, h: 5 }), ['chest', 'arm' + S]);
    R.add(spike([x(0.26), 1.6, 0], [x(0.36), 1.78, -0.02], 0.04, B), ['chest', 'arm' + S]);
  }
  // what is left of the royal robe: a torn skirt, a belt, a mantle with a gold hem
  R.add(tube([{ p: [0, 1.1, 0], r: [0.16, 0.12], c: ROBE }, { p: [0, 0.86, 0], r: [0.23, 0.17], c: ROBE }, { p: [0, 0.5, -0.02], r: [0.29, 0.22], c: HEM }, { p: [0, 0.3, -0.03], r: [0.27, 0.2], c: HEM }], { arc: [PI / 2 + 0.6, PI * 2.5 - 0.6], segs: 11 }), ['spine', 'hips', 'legL', 'legR']);
  R.add(tube([{ p: [0, 1.12, 0], r: [0.17, 0.125], c: GOLD }, { p: [0, 1.06, 0], r: [0.18, 0.13], c: GOLD }], { segs: 10 }), ['spine', 'hips']);
  const mantle = (k, c, hem) => [{ p: [0, 1.6, -0.02], r: [0.17 * k, 0.12 * k], c }, { p: [0, 1.45, -0.05], r: [0.29 * k, 0.17 * k], c }, { p: [0, 0.95, -0.1], r: [0.36 * k, 0.22 * k], c }, { p: [0, 0.3, -0.16], r: [0.44 * k, 0.28 * k], c: hem }, { p: [0, 0.22, -0.16], r: [0.45 * k, 0.29 * k], c: GOLD }];
  for (const [k, c, h] of [[1, ROBE, HEM], [0.96, 0x6a2438, 0x3a1020]]) R.add(tube(mantle(k, c, h), { arc: [PI / 2 + 0.75, PI * 2.5 - 0.75], segs: 12 }), ['chest', 'cape', 'cape2']);
  R.prop('head', (g) => {
    cyl(g, 0.125, 0.115, 0.07, 8, GOLD, 0, 1.93, -0.01);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; box(g, 0.035, i % 2 ? 0.1 : 0.17, 0.03, GOLD, Math.sin(a) * 0.118, 2.0 + (i % 2 ? 0 : 0.03), Math.cos(a) * 0.118 - 0.01, { ry: a }); }
    box(g, 0.045, 0.045, 0.03, 0xff2040, 0, 1.935, 0.115, { glow: 1.8 });
  });
  // the great sword continues the arm line, like the hunter's
  R.prop('handR', (g) => {
    const x = -0.285, y = 0.82;
    box(g, 0.05, 0.36, 0.05, 0x3a2010, x, y, 0.01);
    box(g, 0.5, 0.07, 0.08, GOLD, x, y - 0.2, 0.01);
    box(g, 0.17, 1.25, 0.035, 0x8c8a98, x, y - 0.86, 0.01);
    box(g, 0.05, 1.2, 0.045, IRON, x, y - 0.82, 0.01);
    cyl(g, 0.085, 0, 0.24, 4, 0x8c8a98, x, y - 1.6, 0.01, { s: [1, 1, 0.3], ry: PI / 4 });
  });
  return R.build();
}

// ------------------------------------------------------------------ how he moves (clips in fractions of each move)
const STAND = { 'armR.x': -0.15, 'armR.y': 0, 'armR.z': -0.3, 'foreR.x': -0.35, 'handR.x': -0.55, 'armL.x': -0.25, 'armL.z': 0.2, 'foreL.x': -0.7, 'spine.x': 0.16, 'spine.y': 0, 'chest.x': 0.08, 'chest.y': 0, 'neck.x': -0.1, 'head.x': 0, 'head.y': 0, 'hips.py': -0.03, 'hips.y': 0, 'legL.x': -0.1, 'shinL.x': 0.15, 'legR.x': 0.1, 'shinR.x': 0.15, 'spin.x': 0, 'spin.py': 0, 'spin.pz': 0 };
const WIND = { ...STAND, 'armR.x': -1.5, 'armR.y': -0.9, 'armR.z': -1.1, 'foreR.x': -0.2, 'handR.x': -0.2, 'chest.y': -0.75, 'spine.y': -0.4, 'head.y': 0.8, 'hips.py': -0.1, 'legL.x': -0.45, 'shinL.x': 0.5, 'legR.x': 0.35, 'shinR.x': 0.25 };
const CUT = { ...STAND, 'armR.x': -1.35, 'armR.y': 1.1, 'armR.z': 0.1, 'foreR.x': -0.05, 'handR.x': 0, 'chest.y': 0.75, 'spine.y': 0.35, 'spine.x': 0.3, 'head.y': -0.6, 'hips.py': -0.14, 'legR.x': -0.45, 'shinR.x': 0.5, 'legL.x': 0.4, 'shinL.x': 0.25, 'armL.x': 0.4, 'armL.z': 0.6 };
const HIGH = { ...STAND, 'armR.x': -2.9, 'armR.z': -0.15, 'foreR.x': -0.35, 'handR.x': -0.2, 'armL.x': -2.7, 'armL.z': 0.1, 'foreL.x': -0.5, 'spine.x': -0.25, 'chest.x': -0.12, 'head.x': 0.1, 'hips.py': 0.02 };
const DOWN = { ...STAND, 'armR.x': -0.75, 'armR.z': -0.05, 'foreR.x': -0.1, 'handR.x': 0.1, 'armL.x': -0.8, 'armL.z': -0.05, 'foreL.x': -0.3, 'spine.x': 0.85, 'chest.x': 0.2, 'neck.x': -0.6, 'hips.py': -0.22, 'legL.x': -0.7, 'shinL.x': 0.85, 'legR.x': 0.45, 'shinR.x': 0.45, 'spin.x': 0.08 };
const PLANT = { ...STAND, 'armR.x': -1.15, 'armR.z': 0.1, 'foreR.x': -0.9, 'handR.x': 1.9, 'armL.x': -1.15, 'armL.z': -0.1, 'foreL.x': -0.9, 'spine.x': 0.2, 'head.x': 0.35, 'hips.py': -0.05 };
const SPREAD = { ...STAND, 'armR.x': -0.9, 'armR.z': -1.5, 'foreR.x': -0.2, 'armL.x': -0.9, 'armL.z': 1.5, 'foreL.x': -0.2, 'spine.x': -0.3, 'chest.x': -0.15, 'head.x': -0.5, 'hips.py': 0.03 };
const SQUAT = { ...DOWN, 'armR.x': 0.5, 'armL.x': 0.5, 'handR.x': -0.9, 'spine.x': 0.6, 'hips.py': -0.4, 'legL.x': -1.1, 'shinL.x': 1.5, 'legR.x': -0.6, 'shinR.x': 1.3, 'spin.x': 0 };
const FLY = { ...HIGH, 'legL.x': -0.7, 'shinL.x': 1.1, 'legR.x': 0.3, 'shinR.x': 1.0, 'spine.x': -0.1 };
const KNEEL = { ...STAND, 'armR.x': -0.7, 'handR.x': -0.3, 'foreR.x': -0.4, 'armL.x': -1.3, 'foreL.x': -1.6, 'spine.x': 0.5, 'neck.x': 0.3, 'head.x': 0.35, 'hips.py': -0.46, 'legL.x': -1.4, 'shinL.x': 1.5, 'legR.x': 0.15, 'shinR.x': 1.6 };
export const SIT = { 'legL.x': -1.45, 'legR.x': -1.45, 'shinL.x': 1.4, 'shinR.x': 1.4, 'armL.x': -0.55, 'armL.z': 0.25, 'foreL.x': -0.75, 'armR.x': -0.5, 'armR.z': -0.3, 'foreR.x': -0.6, 'handR.x': 0.5, 'spine.x': 0.12, 'neck.x': 0.25, 'head.x': 0.3, 'head.z': 0.12 };
const MOVES = {
  wake: clip([[0, STAND], [0.35, SPREAD, E.out3], [0.8, SPREAD], [1, STAND]]),
  sweep: clip([[0, STAND], [0.3, WIND], [0.54, { ...WIND, 'chest.y': -0.9 }], [0.64, CUT, E.whip], [0.82, CUT], [1, STAND]]),
  slam: clip([[0, STAND], [0.34, HIGH], [0.56, { ...HIGH, 'spine.x': -0.35 }], [0.64, DOWN, E.in3], [0.86, DOWN], [1, STAND]]),
  call: clip([[0, STAND], [0.28, HIGH], [0.45, PLANT, E.in3], [0.85, PLANT], [1, STAND]]),
  skulls: clip([[0, STAND], [0.35, SPREAD], [0.9, { ...SPREAD, 'spine.x': -0.38 }], [1, STAND]]),
  leap: clip([[0, STAND], [0.3, SQUAT], [0.4, SQUAT], [0.5, FLY, E.out3], [0.68, FLY], [0.76, DOWN, E.in3], [0.92, DOWN], [1, STAND]]),
};
function animate(e, a, q, s, dt, time) {
  const c = MOVES[s.act];
  if (c) {
    sample(c, s.k, q);
    if (e.move?.back && s.act === 'sweep') sample(c, s.k, q, 1, false);
    if (s.act === 'leap') s.flat = 0;
    return;
  }
  if (s.act === 'shield') { sample(MOVES.skulls, 0.5 + 0.1 * Math.sin(time * 30), q); return; }
  if (e.listening > 0) { sample(clip([[0, KNEEL], [1, KNEEL]]), 0, q); q.head.z += Math.sin(time * 1.6) * 0.12; q.spine.z += Math.sin(time * 1.6) * 0.05; return; }
  const amt = clamp01(s.sp / 3), sn = Math.sin(a.ph);
  sample(clip2, 0, q);
  stride(q, 'L', a.ph, 0.42 * amt, 0.6 * amt, s.dx, s.dz);
  stride(q, 'R', a.ph + PI, 0.42 * amt, 0.6 * amt, s.dx, s.dz);
  q.hips.py += 0.05 * Math.abs(sn) * amt - 0.03 * amt;
  q.spine.z += 0.07 * sn * amt; q.chest.y -= 0.14 * sn * amt; q.armL.x += 0.25 * sn * amt; q.armR.x -= 0.1 * sn * amt;
  q.head.y += Math.sin(time * 0.7 + e.phase) * 0.12; q.chest.x += Math.sin(time * 1.4) * 0.02;
}
const clip2 = clip([[0, STAND], [1, STAND]]);

// ------------------------------------------------------------------ bone spikes breaking through the floor
const SPIKES = [];
let spikeN = 0;
function bonesUp(scene, x, z, r = 1) {
  if (SPIKES.length < 14) {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) { const a = i * 1.05, d = i ? 0.55 : 0; cyl(g, 0, 0.16, i ? 1.3 : 2, 5, i % 2 ? 0xd8ccaa : 0xb0a280, Math.sin(a) * d, i ? 0.55 : 0.85, Math.cos(a) * d, { rx: Math.cos(a) * 0.4 * (d ? 1 : 0), rz: -Math.sin(a) * 0.4 * (d ? 1 : 0) }); }
    bake(g, SOLID, SOLID, false);
    SPIKES.push({ g, t: 9 });
  }
  const s = SPIKES[spikeN++ % SPIKES.length];
  if (s.g.parent !== scene) scene.add(s.g);
  s.t = 0; s.r = r; s.y = groundAt(x, z);
  s.g.position.set(x, s.y - 2, z);
  s.g.scale.setScalar(r);
  s.g.rotation.y = Math.random() * 6;
  s.g.visible = true;
}
export function updateSpikes(dt) {
  for (const s of SPIKES) {
    if (!s.g.visible) continue;
    s.t += dt;
    s.g.position.y = s.y - 2 * s.r * (1 - smooth(0, 0.09, s.t) + smooth(0.6, 1.2, s.t));
    if (s.t > 1.25) s.g.visible = false;
  }
}
export function clearSpikes() { for (const s of SPIKES) s.g.visible = false; }

// ------------------------------------------------------------------ his mind
const SKULL = new THREE.Group();
box(SKULL, 0.5, 0.42, 0.52, 0xd8ccaa, 0, 0.05, 0);
box(SKULL, 0.36, 0.2, 0.36, 0xb0a280, 0, -0.22, 0.05);
for (const s of [-1, 1]) box(SKULL, 0.14, 0.14, 0.06, 0x70ffd0, s * 0.12, 0.05, 0.25, { glow: 2.4 });
bake(SKULL, SOLID, basic(0x70ffd0, 2.2), false);

const rnd = (a, b) => a + Math.random() * (b - a);
const fwd = (e, d) => ({ x: e.pos.x + Math.sin(e.aim) * d, z: e.pos.z + Math.cos(e.aim) * d });
const COL = 0x50ffc0;

function start(e, en, id, player) {
  const fast = e.stage >= 2 ? 0.84 : 1, P = player.pos, hz = en.hazards;
  e.aim = Math.atan2(P.x - e.pos.x, P.z - e.pos.z);
  if (id === 'sweep') {
    const M = en.begin(e, id, 1.5 * fast, 0.86 * fast), at = fwd(e, 1.7);
    hz.warn({ x: at.x, z: at.z, r: 3.7, t: 0.88 * fast, owner: e, onLand: () => { sfx.kingSweep?.(e.pos); en.fx.ring(new THREE.Vector3(at.x, e.pos.y + 0.8, at.z), 0xffe0b0, 3.7, 0.25); hit(e, en, player, Math.hypot(P.x - at.x, P.z - at.z), 3.7, 1); } });
    M.again = e.stage >= 2 && !e.twice;
    e.twice = M.again;
  } else if (id === 'slam') {
    en.begin(e, id, 1.75 * fast, 1.08 * fast);
    const dx = Math.sin(e.aim), dz = Math.cos(e.aim), o = fwd(e, 1), n = e.stage >= 2 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const a = e.aim + (i - (n - 1) / 2) * 0.6, ax = n > 1 ? Math.sin(a) : dx, az = n > 1 ? Math.cos(a) : dz;
      const w = hz.warn({ x: o.x, z: o.z, dx: ax, dz: az, len: 13, w: 2.6, t: 1.1 * fast, owner: e, onLand: (h) => {
        if (i === 0) { sfx.kingSlam?.(e.pos); en.fx.shake += 0.7; }
        for (let k = 0; k < 5; k++) bonesUp(en.scene, o.x + ax * (1.4 + k * 2.6), o.z + az * (1.4 + k * 2.6), 0.9 + k * 0.08);
        const inside = hz.inside(h, P, 0.2);
        if (inside || hz.inside(h, P, 1.4)) en.strike(e, player, inside, true, e.dmg * 1.2);
      } });
      w.keep = true;
    }
  } else if (id === 'call') {
    const M = en.begin(e, id, 2.0 * fast, 0.85 * fast);
    M.hands = e.stage >= 2 ? 5 : 3;
    M.gap = 0.4;
    M.next = 0.8 * fast;
    M.raise = true;
  } else if (id === 'skulls') {
    const M = en.begin(e, id, 2.1, 0.75);
    M.rings = 2; M.next = 0.78;
  } else if (id === 'leap') {
    const M = en.begin(e, id, 2.0, 0.8);
    hz.warn({ x: P.x, z: P.z, r: 3.6, t: 1.5, owner: e, follow: player, lock: 0.62, onLand: () => {} });
    M.mark = hz.warns[hz.warns.length - 1];
    M.x0 = e.pos.x; M.z0 = e.pos.z;
  }
}
function hit(e, en, player, d, r, k) {
  if (Math.abs(player.pos.y - e.pos.y) < 2.6) en.strike(e, player, d < r + 0.2, d < r + 1.6, e.dmg * k);
}

function think(e, dt, c) {
  const { en, player } = c, M = e.move;
  c.speed = 0; c.mx = 0; c.mz = 1;
  if (e.listening > 0) { e.listening -= dt; c.face = e.facing; return true; }
  if (e.stage === 1 && e.hp < e.maxHp * 0.5) { rage(e, en, player); return true; }
  if (M) {
    M.t += dt;
    c.face = e.aim ?? e.facing;
    if (M.id === 'call' && M.hands > 0 && M.t >= M.next) {
      M.next += M.gap; M.hands--;
      const P = player.pos, x = P.x + player.vel.x * 0.35, z = P.z + player.vel.z * 0.35;
      en.hazards.warn({ x, z, r: 1.9, t: 0.85, color: COL, owner: e, onLand: () => {
        bonesUp(en.scene, x, z, 1.1); sfx.kingBones?.({ x, z });
        en.fx.burst(new THREE.Vector3(x, e.pos.y + 0.4, z), 0xd8ccaa, 12, { speed: 4, up: 6, life: 0.5, size: 0.14 });
        hit(e, en, player, Math.hypot(P.x - x, P.z - z), 1.9, 0.8);
      } });
      if (M.raise) { M.raise = false; e.onCall?.(e); }
    } else if (M.id === 'skulls' && M.rings > 0 && M.t >= M.next) {
      M.next += 0.62; M.rings--;
      const n = 9, off = M.rings ? 0 : PI / n;
      sfx.kingSkulls?.(e.pos);
      for (let i = 0; i < n; i++) {
        const a = e.aim + off + (i / n) * PI * 2, mesh = SKULL.clone(true);
        mesh.add(glowSprite(COL, 1.5, 0.6));
        en.shoot(e, { mesh, color: COL, speed: 8.5, dmg: 0.6, life: 3.2, spin: 6, from: e.pos.clone().setY(e.pos.y + 1.2), to: new THREE.Vector3(e.pos.x + Math.sin(a) * 9, e.pos.y + 1.0, e.pos.z + Math.cos(a) * 9) });
      }
    } else if (M.id === 'leap') {
      const u = clamp01((M.t - 0.84) / 0.66);
      if (u > 0 && u < 1 && M.mark) {
        const w = M.mark, d = Math.hypot(w.x - M.x0, w.z - M.z0) || 1, k = Math.max(0, d - 0.8) / d;
        e.pos.x = M.x0 + (w.x - M.x0) * k * u; e.pos.z = M.z0 + (w.z - M.z0) * k * u;
        e.leapY = Math.sin(u * PI) * 3.6 + 0.001;
      } else if (u >= 1 && !M.landed) {
        M.landed = true; e.leapY = 0;
        const w = M.mark;
        sfx.kingSlam?.(e.pos); en.fx.shake += 0.9;
        en.fx.ring(e.pos, 0xffe0b0, 4.4, 0.4);
        en.fx.burst(e.pos.clone().setY(e.pos.y + 0.2), 0x8a8494, 26, { speed: 8, up: 4, life: 0.6, size: 0.18 });
        for (let i = 0; i < 5; i++) bonesUp(en.scene, w.x + Math.sin(i * 1.257) * 2.2, w.z + Math.cos(i * 1.257) * 2.2, 0.8);
        hit(e, en, player, Math.hypot(player.pos.x - w.x, player.pos.z - w.z), 3.6, 1.15);
      }
    }
    if (M.t >= M.dur) {
      e.move = null;
      if (M.again && c.dist < 7.5) { start(e, en, 'sweep', player); return true; }
      e.twice = false;
      e.next = e.stage >= 2 ? rnd(0.5, 1.0) : rnd(0.9, 1.6);
    }
    return true;
  }
  // between blows: walks up to the hunter, slowly and surely
  if (c.dist > 2.9) en.chase(e, c, e.stage >= 2 ? 1.35 : 1);
  if ((e.next -= dt) > 0 || player.dead) return true;
  const d = c.dist, pool = [];
  if (d < 5.2) pool.push('sweep', 'sweep', 'slam');
  if (d >= 4 && d < 13) pool.push('slam', 'call');
  if (d >= 6) pool.push('call');
  if (e.stage >= 2) { pool.push('skulls'); if (d > 5) pool.push('leap', 'leap'); }
  let id = pool[Math.floor(Math.random() * pool.length)];
  if (id === e.lastMove && pool.length > 2) id = pool[Math.floor(Math.random() * pool.length)];
  if (!id) { e.next = 0.3; return true; }
  e.lastMove = id;
  start(e, en, id, player);
  return true;
}

// Half his health gone: the crown catches fire, he cannot be touched for a moment and the hall goes dark (crypt.js)
function rage(e, en, player) {
  e.stage = 2;
  Object.assign(e, { shield: 2.1, move: null, atk: -1, stun: 0, broken: 0, poise: 0, twice: false, next: 0.8, leapY: 0 });
  for (const w of en.hazards.warns) if (w.owner === e) w.cancel();
  e.crownFire.visible = true;
  const p = e.pos.clone().setY(e.pos.y + 1.6);
  en.fx.burst(p, COL, 50, { speed: 7, up: 5, gravity: 1, life: 1.1, size: 0.26 });
  en.fx.ring(e.pos, COL, 8, 0.7);
  en.fx.shake += 0.8;
  const dx = player.pos.x - e.pos.x, dz = player.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1;
  if (d < 7) { player.vel.x += (dx / d) * 13; player.vel.z += (dz / d) * 13; }
  e.onRage?.(e);
}

const { voice, noise, osc } = synth;
registerCreature('boneking', {
  title: KING, name: KING, model: () => 'boneking', hp: 58, speed: 3.1, dmg: 21, range: 2.8, windup: 0.6, blood: 0xd8ccaa, souls: 24,
  radius: 0.9, scale: 1.6, tough: true, poise: 15, gait: 1.05, loot: 0, think,
  onSpawn(e) {
    Object.assign(e, { stage: 1, next: 1.2, aim: 0, keep: true, listening: 0, speedMul: 1 });
    const g = (e.crownFire = new THREE.Group());
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; cyl(g, 0, 0.05, 0.34, 4, 0x50ffc0, Math.sin(a) * 0.11, 0.44, Math.cos(a) * 0.11 - 0.01, { glow: 2.6 }); }
    bake(g, SOLID, basic(0xffffff, 1, { vertexColors: true }), false);
    g.add(glowSprite(COL, 1.6, 0.7));
    g.children[g.children.length - 1].position.y = 0.4;
    g.visible = false;
    (e.m.head || e.m.root).add(g);
  },
  // no single blow skips his second half
  onHit(e, info, en) {
    if (e.move?.id === 'wake') return false;
    if (e.stage !== 1) return;
    const left = e.hp - e.maxHp * 0.42;
    if (left <= 0.3) { rage(e, en, en.playerRef); return false; }
    info.dmg = Math.min(info.dmg, Math.max(0.6, left * 0.7));
  },
  onDie(e, en) { clearWarns(e, en); },
}, {
  models: { boneking: buildKing },
  anim: animate,
  voice: {
    die: (o, t) => { voice(o, t, [150, 100, 40], 3.4, 1, 'o', { v2: 'u', rough: 0.35, shift: 0.75 }); for (let i = 0; i < 16; i++) osc(o, t + 0.5 + i * 0.11 + Math.random() * 0.08, 'triangle', 500 + Math.random() * 900, 260, 0.06, 0.16, 0.001); },
    attack: (o, t) => { voice(o, t, [80, 105, 62], 0.7, 0.9, 'o', { rough: 0.5, shift: 0.75 }); for (let i = 0; i < 4; i++) osc(o, t + i * 0.05, 'triangle', 700 + Math.random() * 500, 320, 0.05, 0.12, 0.001); },
    idle: (o, t) => { voice(o, t, [70, 78, 58], 1.6, 0.6, 'u', { v2: 'o', rough: 0.25, a: 0.4, shift: 0.8 }); noise(o, t, 'bandpass', 700, 400, 1.4, 0.12, 3, 0.4); },
  },
});
function clearWarns(e, en) { for (const w of en.hazards.warns) if (w.owner === e) w.cancel(); }
export { rage };
