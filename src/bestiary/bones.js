// The dead without flesh.
// Skeleton: behind its round shield nothing from the front gets through, until a charged blow, a plunge, an Arte or a
// thrown thing knocks the shield aside (or enough ordinary blows wear the arm down); its back is open and it turns
// slowly, and it lowers the shield to strike. Hammering on the shield earns a bash. Cut down, it falls to a heap of
// bones that gets up once more unless the heap is struck again; heavy blows, fire and the sun break it for good.
// Archer: keeps its distance and draws on the hunter — the red line follows, then holds still an instant before the
// arrow leaves. The blade can send the arrow back, and one arrow is all an archer can take.
import * as THREE from 'three';
import { registerCreature, centerY } from '../enemies.js';
import { registerPack } from '../spawner.js';
import { Rig, tube, ellipsoid, spike, humanBones } from '../characters.js';
import { add, pose } from '../creatureanim.js';
import { clip, sample, stride, E, clamp01, smooth } from '../anim.js';
import { box, cyl, bake } from '../models.js';
import { basic, glowSprite } from '../ps1.js';
import { sfx, synth, registerSfx } from '../audio.js';
import { L } from '../i18n.js';
import { kit, say, still, steer, rnd, HALF } from './kit.js';

const BONE = 0xd8cda4, OLD = 0x9c8e68, DARK = 0x120e12, IRON = 0x6a6470, RUST = 0x8a4a26;
const HEAP = 3.4, MEND = 0.95; // seconds as a heap, and getting up
const OPEN = 3.6; // seconds with the shield knocked aside
const ARM = 6; // what the shield arm can take from ordinary blows

// ------------------------------------------------------------------ models
function boneBody(R, eye) {
  const B = (c, r, o) => ellipsoid(c, r, BONE, { w: 7, h: 5, ...o });
  const bar = (a, b, r0, r1, bones, c = BONE) => R.add(tube([{ p: a, r: r0, c }, { p: b, r: r1, c }], { segs: 6 }), bones);
  R.add(ellipsoid([0, 0.98, 0], [0.15, 0.085, 0.09], OLD, { w: 8, h: 5 }), 'hips');
  bar([0, 0.95, -0.02], [0, 1.56, -0.03], 0.042, 0.036, ['hips', 'spine', 'chest', 'neck'], OLD);
  // ribs: hoops around the spine, widest in the middle, and the breastbone
  for (const [y, w, d] of [[1.19, 0.125, 0.085], [1.27, 0.16, 0.105], [1.35, 0.18, 0.115], [1.43, 0.175, 0.105]]) {
    const ring = [];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ring.push({ p: [Math.cos(a) * w, y - Math.sin(a) * 0.025, Math.sin(a) * d], r: [0.024, 0.016], c: BONE }); }
    R.add(tube(ring, { closed: true, segs: 4 }), ['chest', 'spine']);
  }
  R.add(tube([{ p: [0, 1.46, 0.105], r: [0.035, 0.014], c: BONE }, { p: [0, 1.22, 0.1], r: [0.02, 0.012], c: BONE }], { segs: 5 }), ['chest', 'spine']);
  bar([-0.2, 1.52, 0], [0.2, 1.52, 0], 0.03, 0.03, ['chest', 'armL', 'armR']);
  bar([0, 1.55, -0.02], [0, 1.72, 0], 0.034, 0.032, ['chest', 'neck', 'head'], OLD);
  // skull: dome, cheeks, a separate jaw, black sockets with a spark inside
  R.add(ellipsoid([0, 1.84, -0.01], [0.112, 0.108, 0.125], BONE, { w: 10, h: 7 }), 'head');
  R.add(ellipsoid([0, 1.765, 0.055], [0.08, 0.05, 0.062], BONE, { w: 8, h: 5 }), 'head');
  R.add(ellipsoid([0, 1.712, 0.05], [0.066, 0.028, 0.064], OLD, { w: 8, h: 4 }), 'head');
  R.add(ellipsoid([0, 1.738, 0.1], [0.05, 0.012, 0.02], DARK, { w: 6, h: 4 }), 'head');
  R.add(ellipsoid([0, 1.785, 0.112], [0.016, 0.022, 0.014], DARK, { w: 5, h: 4 }), 'head');
  for (const sx of [1, -1]) {
    const sd = sx > 0 ? 'L' : 'R';
    R.add(ellipsoid([0.045 * sx, 1.828, 0.092], [0.034, 0.034, 0.032], DARK, { w: 7, h: 5 }), 'head');
    R.add(ellipsoid([0.045 * sx, 1.826, 0.118], [0.017, 0.017, 0.012], eye, { w: 5, h: 4 }), 'head', true);
    R.add(B([0.205 * sx, 1.51, 0], [0.056, 0.05, 0.052]), ['chest', 'arm' + sd]);
    bar([0.21 * sx, 1.5, 0], [0.25 * sx, 1.21, 0], 0.036, 0.03, ['arm' + sd, 'fore' + sd]);
    R.add(B([0.25 * sx, 1.2, 0], [0.042, 0.042, 0.042]), ['arm' + sd, 'fore' + sd]);
    bar([0.25 * sx, 1.2, 0], [0.28 * sx, 0.95, 0], 0.034, 0.026, ['fore' + sd, 'hand' + sd]);
    R.add(B([0.285 * sx, 0.9, 0.01], [0.036, 0.05, 0.034]), 'hand' + sd);
    for (let i = -1; i <= 1; i++) R.add(spike([0.285 * sx + i * 0.02, 0.87, 0.02], [0.288 * sx + i * 0.024, 0.79, 0.04], 0.012, BONE, 4), 'hand' + sd);
    R.add(B([0.105 * sx, 0.94, 0], [0.055, 0.055, 0.055]), ['hips', 'leg' + sd]);
    bar([0.105 * sx, 0.93, 0], [0.12 * sx, 0.54, 0.01], 0.044, 0.034, ['leg' + sd, 'shin' + sd]);
    R.add(B([0.12 * sx, 0.52, 0.015], [0.046, 0.046, 0.048]), ['leg' + sd, 'shin' + sd]);
    bar([0.12 * sx, 0.51, 0.01], [0.12 * sx, 0.1, 0], 0.04, 0.028, ['shin' + sd, 'foot' + sd]);
    R.add(B([0.12 * sx, 0.045, 0.06], [0.05, 0.036, 0.115]), 'foot' + sd);
  }
}

// what is left of it when it falls apart: shown in place of the body
function heap(root, eye) {
  const g = new THREE.Group();
  g.name = 'pile';
  const bones = [[0, 0.1, 0, 0.6, 0.4, 0.1], [0.2, 0.12, 0.15, 0.55, 1.5, -0.1], [-0.22, 0.1, 0.1, 0.5, 2.4, 0.15], [0.1, 0.2, -0.18, 0.5, 0.9, 0.3], [-0.12, 0.2, -0.05, 0.62, 2.9, -0.2], [0.3, 0.07, -0.25, 0.4, 0.1, 0], [-0.35, 0.07, -0.2, 0.42, 1.9, 0]];
  for (const [x, y, z, l, ry, rz] of bones) {
    box(g, l, 0.055, 0.055, BONE, x, y, z, { ry, rz });
    for (const s of [-1, 1]) box(g, 0.09, 0.09, 0.09, OLD, x + Math.cos(ry) * s * l * 0.5, y + s * rz * 0.2, z - Math.sin(ry) * s * l * 0.5, { ry });
  }
  for (let i = 0; i < 4; i++) cyl(g, 0.17 - i * 0.012, 0.17 - i * 0.012, 0.03, 8, i % 2 ? OLD : BONE, -0.02, 0.17 + i * 0.065, 0.02 - i * 0.02, { rx: 0.25 });
  box(g, 0.2, 0.19, 0.22, BONE, 0.06, 0.46, 0.08, { ry: 0.4, rz: 0.2 });
  box(g, 0.14, 0.07, 0.17, OLD, 0.1, 0.35, 0.13, { ry: 0.4, rz: 0.2 });
  for (const s of [-1, 1]) {
    box(g, 0.06, 0.06, 0.03, DARK, 0.11 + s * 0.045, 0.48 + s * 0.01, 0.185 - s * 0.02, { ry: 0.4 });
    box(g, 0.026, 0.026, 0.03, eye, 0.115 + s * 0.045, 0.48 + s * 0.01, 0.195 - s * 0.02, { ry: 0.4, glow: 2.2 });
  }
  bake(g);
  g.scale.setScalar(1.25);
  g.visible = false;
  root.add(g);
  return root;
}

function buildSkeleton() {
  const R = new Rig(), eye = 0x60ffc0;
  humanBones(R);
  boneBody(R, eye);
  // what the years left of its armor: a crested helmet, mail over one shoulder, a rotten skirt
  R.add(ellipsoid([0, 1.855, -0.012], [0.13, 0.125, 0.142], RUST, { theta: HALF, w: 10, h: 5 }), 'head');
  R.add(tube([{ p: [0, 1.862, -0.012], r: [0.142, 0.155], c: IRON }, { p: [0, 1.835, -0.012], r: [0.145, 0.158], c: IRON }], { segs: 10 }), 'head');
  R.prop('head', (g) => {
    box(g, 0.03, 0.1, 0.03, IRON, 0, 1.81, 0.145);
    box(g, 0.035, 0.12, 0.24, 0x7a1420, 0, 2.02, -0.03);
    box(g, 0.035, 0.1, 0.1, 0x7a1420, 0, 1.96, -0.17, { rx: 0.5 });
  });
  R.add(ellipsoid([-0.21, 1.53, 0], [0.095, 0.075, 0.09], RUST, { w: 8, h: 5 }), ['chest', 'armR']);
  R.add(tube([{ p: [0, 1.05, 0], r: [0.18, 0.125], c: 0x4a2230 }, { p: [0, 0.98, 0], r: [0.19, 0.13], c: IRON }, { p: [0, 0.95, 0], r: [0.19, 0.13], c: 0x4a2230 }, { p: [0, 0.62, 0.01], r: [0.24, 0.17], c: 0x2e1622 }], { segs: 10 }), ['hips', 'legL', 'legR']);
  // the shield hangs from the hand and is kept upright by the animation
  R.prop('handL', (g) => {
    const x = 0.285, y = 0.9, z = 0.09, o = { rx: HALF };
    cyl(g, 0.36, 0.36, 0.05, 12, 0x5a3218, x, y, z, o);
    cyl(g, 0.395, 0.395, 0.035, 12, IRON, x, y, z - 0.012, o);
    box(g, 0.12, 0.6, 0.02, 0x8a1626, x, y, z + 0.03);
    box(g, 0.6, 0.12, 0.02, 0x8a1626, x, y, z + 0.031);
    cyl(g, 0.05, 0.11, 0.08, 8, IRON, x, y, z + 0.05, o);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; box(g, 0.04, 0.04, 0.03, OLD, x + Math.cos(a) * 0.33, y + Math.sin(a) * 0.33, z + 0.03); }
  }, 'shield');
  R.prop('handR', (g) => {
    const x = -0.285, y = 0.875;
    box(g, 0.045, 0.15, 0.045, 0x2a1a12, x, y, 0.012);
    box(g, 0.24, 0.045, 0.06, IRON, x, y - 0.09, 0.012);
    box(g, 0.085, 0.72, 0.022, 0x9a8a80, x, y - 0.46, 0.012);
    box(g, 0.05, 0.16, 0.022, RUST, x + 0.012, y - 0.42, 0.014);
    box(g, 0.06, 0.12, 0.02, 0x9a8a80, x - 0.01, y - 0.86, 0.012, { rz: 0.4 });
  });
  return heap(R.build(), eye);
}

function buildArcher() {
  const R = new Rig(), eye = 0xff7030, HOOD = 0x2c4a48, LEATHER = 0x5a3a20;
  humanBones(R);
  R.bone('cape', 'chest', [0, 1.52, -0.12]).bone('cape2', 'cape', [0, 1.1, -0.17], [0, 0.55, -0.24]);
  boneBody(R, eye);
  // a deep hood and a torn cloak
  R.add(tube([
    { p: [0, 1.58, -0.02], r: [0.17, 0.145], c: HOOD }, { p: [0, 1.8, -0.025], r: [0.155, 0.16], c: HOOD },
    { p: [0, 1.96, -0.05], r: [0.1, 0.11], c: HOOD }, { p: [0, 2.03, -0.14], r: [0.015, 0.015], c: HOOD },
  ], { arc: [HALF + 0.7, HALF * 5 - 0.7], segs: 11 }), ['chest', 'neck', 'head']);
  R.add(tube([{ p: [0, 1.6, 0], r: [0.17, 0.13], c: HOOD }, { p: [0, 1.46, 0], r: [0.25, 0.17], c: 0x203634 }], { segs: 11 }), 'chest');
  R.add(tube([{ p: [0, 1.54, -0.04], r: [0.23, 0.13], c: HOOD }, { p: [0, 1.1, -0.08], r: [0.29, 0.17], c: HOOD }, { p: [0, 0.6, -0.12], r: [0.33, 0.2], c: 0x203634 }], { arc: [Math.PI + 0.1, Math.PI * 2 - 0.1], segs: 9 }), ['chest', 'cape', 'cape2']);
  R.add(tube([{ p: [0, 1.04, 0], r: [0.18, 0.125], c: LEATHER }, { p: [0, 0.72, 0.01], r: [0.21, 0.15], c: 0x3a2818 }], { segs: 9 }), ['hips', 'legL', 'legR']);
  R.prop('chest', (g) => {
    cyl(g, 0.07, 0.055, 0.5, 6, LEATHER, -0.12, 1.4, -0.2, { rz: 0.35 });
    for (let i = 0; i < 4; i++) box(g, 0.03, 0.16, 0.03, i % 2 ? 0xb03020 : 0xe0d8c0, -0.24 + i * 0.035, 1.69 + (i % 2) * 0.03, -0.2 + (i % 2) * 0.03, { rz: 0.35 });
  });
  // the bow, across the hand: its string is toward the archer when the arm points at the target (local -y)
  R.prop('handL', (g) => {
    const x = 0.285, y = 0.86;
    box(g, 0.05, 0.05, 0.3, LEATHER, x, y - 0.06, 0.012);
    for (const s of [-1, 1]) {
      box(g, 0.042, 0.045, 0.34, 0x7a4a24, x, y - 0.02, 0.012 + s * 0.29, { rx: s * 0.35 });
      box(g, 0.036, 0.04, 0.26, 0x7a4a24, x, y + 0.13, 0.012 + s * 0.54, { rx: s * 0.75 });
      box(g, 0.05, 0.05, 0.06, OLD, x, y + 0.22, 0.012 + s * 0.63);
    }
    box(g, 0.012, 0.012, 1.26, 0xe8e0d0, x, y + 0.22, 0.012);
  });
  // the arrow on the string, along the arm that holds the bow
  R.prop('handL', (g) => arrowParts(g, 0.285, 1.32, 0.012, true), 'nock');
  return R.build();
}

// an arrow along -y from (x, y, z), or along +z
function arrowParts(g, x, y, z, down) {
  const at = (d, w, l, c, o) => (down ? box(g, w, l, w, c, x, y - d, z, o) : box(g, w, w, l, c, x, y, z + d, o));
  at(0.32, 0.026, 0.8, 0xb08850);
  at(0.76, 0.06, 0.12, 0xff8a40, { glow: 2.2 });
  at(-0.06, 0.085, 0.14, 0xc03020);
}
const arrowMesh = () => {
  const g = new THREE.Group(), q = new THREE.Group();
  arrowParts(q, 0, 0, -0.4, false);
  bake(q);
  q.scale.setScalar(1.25);
  g.add(q, glowSprite(0xff7030, 0.9, 0.7));
  return g;
};

// ------------------------------------------------------------------ skeleton: mind
const guarding = (e) => !(e.open > 0 || e.stun > 0 || e.broken > 0 || e.frozen > 0 || e.heap > 0 || e.mend > 0 || e.atk >= (e.windup || e.T.windup) * 0.75 || e.move?.id === 'bash');
const chest = (e, y = 0) => e.pos.clone().setY(centerY(e) + y);

const SKELETON = {
  model: () => 'skeleton', title: L('Esqueleto', 'Skeleton'), hp: 4, speed: 4.6, dmg: 11, range: 2.1, windup: 0.42, blood: 0xd8cda4, souls: 2,
  radius: 0.48, digs: true, turn: 2.6, gait: 1.7, loot: 0.18,
  tip: L('☠ Esqueleto: o escudo barra tudo pela frente. Golpe carregado, mergulho ou pelas costas — e quebre os ossos no chão!', '☠ Skeleton: its shield stops all from the front. Charged blow, plunge or from behind — and break the bones on the ground!'),
  onSpawn(e) { Object.assign(e, { arm: ARM, open: 0, heap: 0, mend: 0, rose: false, blocked: 0, blockT: 0, armT: 0 }); },

  onHit(e, info, en) {
    if (e.heap > 0) { info.dmg = Math.max(info.dmg, e.hp + 1); return; } // the heap breaks at any blow
    if (!guarding(e)) return;
    if (-(info.dirX * Math.sin(e.facing) + info.dirZ * Math.cos(e.facing)) < 0.2) return; // from behind or the side
    if (/heavy|plunge|art|blast|throw/.test(info.by)) return knockOpen(e, en);
    e.arm -= info.by === 'finisher' ? 2.5 : info.by === 'thrust' ? 1.6 : info.by === 'bolt' ? 0.5 : 1;
    e.armT = 4;
    if (e.arm <= 0) return knockOpen(e, en);
    e.blocked++;
    e.blockT = 0.22;
    e.kx = info.dirX * 3;
    e.kz = info.dirZ * 3;
    en.fx.burst(chest(e, 0.25).add(new THREE.Vector3(Math.sin(e.facing) * 0.5, 0, Math.cos(e.facing) * 0.5)), 0xffe0a0, 9, { speed: 5, up: 2, life: 0.25, size: 0.08 });
    sfx.clang?.(e.pos);
    say(e, L('BLOQUEADO', 'BLOCKED'), 0xc8d0e0);
    return false;
  },

  // falls apart instead of dying, once
  onFall(e, en) {
    if (e.rose || e.heap > 0 || /heavy|plunge|art|blast|throw|fire|sun|zap/.test(e.lastBy)) return false;
    Object.assign(e, { heap: HEAP, hp: Math.max(0.5, e.maxHp * 0.12), stun: 0, broken: 0, frozen: 0, chillN: 0, fire: 0, atk: -1, open: 0 });
    e.move = { id: 'heap', t: 0, dur: HEAP, tell: 0 };
    en.fx.burst(chest(e), BONE, 26, { speed: 4, up: 4, life: 0.7, size: 0.17 });
    sfx.bones?.(e.pos);
    say(e, L('QUEBRE OS OSSOS!', 'BREAK THE BONES!'), 0x60ffc0, 0);
    return true;
  },

  think(e, dt, c) {
    const { en, player, dist } = c;
    if (e.heap > 0) {
      e.heap -= dt;
      e.move = { id: 'heap', t: HEAP - e.heap, dur: HEAP, tell: 0 };
      if (Math.random() < dt * (4 + 16 * (1 - e.heap / HEAP))) en.fx.burst(e.pos.clone().setY(e.pos.y + 0.3), 0x60ffc0, 1, { speed: 0.6, up: 2.2, gravity: 0, life: 0.6, size: 0.11, spread: 0.7 });
      if (e.heap <= 0) {
        Object.assign(e, { heap: 0, mend: MEND, rose: true, hp: e.maxHp * 0.5, arm: ARM });
        sfx.mend?.(e.pos);
      }
      return still(e, c);
    }
    if (e.mend > 0) {
      e.mend -= dt;
      e.move = e.mend > 0 ? { id: 'mend', t: MEND - e.mend, dur: MEND, tell: 0 } : null;
      return still(e, c);
    }
    if (e.open > 0 && (e.open -= dt) <= 0) e.arm = ARM;
    if (!(e.open > 0) && (e.armT -= dt) <= 0) e.arm = Math.min(ARM, e.arm + dt * 3);
    if (e.blockT > 0) e.blockT -= dt;
    const M = e.move;
    if (M?.id === 'bash') {
      // the shield driven forward: little harm, but it knocks the breath out
      M.t += dt;
      still(e, c, M.t < M.tell ? Math.atan2(c.dx, c.dz) : e.facing);
      if (M.t > M.tell - 0.1 && M.t < M.tell + 0.12) { c.mx = Math.sin(e.facing); c.mz = Math.cos(e.facing); c.speed = 11; }
      if (M.t >= M.tell && !M.hit) {
        M.hit = true;
        if (en.strike(e, player, dist < 2.2, dist < 3.6, e.dmg * 0.4) === 'hit') { player.stagger(0.45); en.onStagger?.(); sfx.clang?.(e.pos); }
      }
      if (M.t >= M.dur) { e.move = null; e.cd = 0.7; }
      return true;
    }
    if (e.blocked >= 3 && c.free && dist < 2.8 && e.atk < 0 && !(e.open > 0) && !player.dead) {
      e.blocked = 0;
      en.begin(e, 'bash', 0.85, 0.4);
      return still(e, c, Math.atan2(c.dx, c.dz));
    }
    if (e.blocked && e.armT <= 0) e.blocked = 0;
    return false;
  },
};

function knockOpen(e, en) {
  Object.assign(e, { open: OPEN, arm: 0, blocked: 0, move: null });
  e.stun = Math.max(e.stun, 0.9);
  en.fx.burst(chest(e, 0.2), 0xffd080, 20, { speed: 7, up: 4, life: 0.4, size: 0.11 });
  sfx.clang?.(e.pos);
  sfx.poise?.(e.pos);
  say(e, L('GUARDA ABERTA', 'GUARD BROKEN'), 0xffe0a0, 0);
}

// ------------------------------------------------------------------ skeleton: body
const S_BASE = {
  'armR.x': -0.35, 'armR.z': -0.3, 'foreR.x': -0.9, 'handR.x': 0.2, 'spine.x': 0.14, 'chest.x': 0.04, 'chest.y': -0.25, 'neck.x': -0.08, 'head.x': 0, 'head.y': 0.2,
  'hips.py': -0.07, 'hips.y': 0, 'legL.x': -0.25, 'shinL.x': 0.35, 'legR.x': 0.12, 'shinR.x': 0.25, 'spin.x': 0, 'spine.y': 0, 'armR.y': 0,
};
const S_WIND = { 'armR.x': -2.75, 'armR.z': -0.25, 'foreR.x': -1.0, 'handR.x': -0.3, 'spine.x': -0.15, 'chest.y': -0.5, 'head.y': 0.4, 'hips.py': -0.02, 'legL.x': -0.35, 'shinL.x': 0.3, 'legR.x': 0.3, 'shinR.x': 0.15 };
const S_CHOP = { 'armR.x': -0.45, 'armR.z': 0.1, 'foreR.x': -0.1, 'handR.x': 0.25, 'spine.x': 0.6, 'chest.y': 0.45, 'head.y': -0.25, 'neck.x': -0.35, 'hips.py': -0.18, 'legL.x': -0.65, 'shinL.x': 0.6, 'legR.x': 0.45, 'shinR.x': 0.3, 'spin.x': 0.08 };
const S_ATK = clip([[0, S_WIND], [0.8, S_WIND], [1, { ...S_WIND, 'armR.x': -2.95 }], [1.12, S_CHOP, E.whip], [1.5, S_CHOP], [2, S_BASE]]);
const S_BASE_P = pose(S_BASE);
const S_GUARD = pose({ 'armL.x': -0.85, 'armL.z': -0.12, 'foreL.x': -1.0, 'chest.y': -0.1 });
const S_LOW = pose({ 'armL.x': 0.15, 'armL.z': 0.75, 'foreL.x': -0.35, 'spine.x': -0.1, 'head.x': 0.1 });
const S_BASH0 = pose({ 'armL.x': -0.55, 'armL.z': 0.1, 'foreL.x': -1.5, 'spine.x': -0.2, 'chest.y': 0.5, 'hips.py': -0.1, 'armR.x': 0.4 });
const S_BASH1 = pose({ 'armL.x': -1.5, 'armL.z': -0.15, 'foreL.x': -0.15, 'spine.x': 0.4, 'chest.y': -0.55, 'hips.py': -0.12, 'legL.x': -0.4, 'legR.x': 0.3, 'spin.x': 0.12 });
const S_FOLD = pose({ 'hips.py': -0.72, 'legL.x': -1.5, 'shinL.x': 2.3, 'legR.x': -1.4, 'shinR.x': 2.4, 'legL.z': 0.3, 'legR.z': -0.3, 'spine.x': 1.1, 'chest.x': 0.5, 'neck.x': 0.4, 'head.x': 0.5, 'armL.x': -0.4, 'armR.x': -0.3, 'foreL.x': -0.4, 'foreR.x': -0.4 });

const body = (e, on) => { const m = e.m; if (m.pile && m.pile.visible === on) { m.pile.visible = !on; for (const x of m.meshes) if (x.isSkinnedMesh) x.visible = on; } };

function skeletonAnim(e, a, q, s, dt, time) {
  const amt = clamp01(s.sp / 4), ph = Math.floor(a.ph * 2.2) / 2.2, sn = Math.sin(ph); // moves by jerks, like a puppet on wires
  if (s.act === 'heap') {
    const t = s.k * HEAP;
    body(e, t < 0.16);
    add(q, S_FOLD, smooth(0, 0.16, t));
    s.flat = 0;
    return;
  }
  body(e, s.act !== 'mend' || s.k > 0.25);
  if (s.act === 'mend') {
    const w = 1 - smooth(0.25, 1, s.k), tr = Math.sin(time * 60) * 0.07 * w;
    add(q, S_FOLD, w);
    add(q, S_BASE_P, 1 - w);
    q.spine.z += tr; q.armL.z += 0.3 * w + tr; q.armR.z -= 0.3 * w + tr; q.head.y += tr * 4;
    return;
  }
  const up = guarding(e);
  a.shield = (a.shield ?? 1) + ((up ? 1 : 0) - (a.shield ?? 1)) * Math.min(1, dt * (up ? 7 : 16));
  if (s.act === 'atk') sample(S_ATK, s.u, q);
  else {
    stride(q, 'L', ph, 0.5 * amt, 0.7 * amt, s.dx, s.dz);
    stride(q, 'R', ph + Math.PI, 0.5 * amt, 0.7 * amt, s.dx, s.dz);
    add(q, S_BASE_P);
    q.hips.py += amt * 0.05 * Math.abs(sn);
    q.spine.z += 0.07 * sn * amt;
    q.head.z += 0.09 * Math.sin(Math.floor(time * 6) * 1.7 + e.phase); // the skull rattles
    q.armR.x += 0.2 * sn * amt;
  }
  const g = a.shield, k = 1 - g;
  if (s.act === 'bash') {
    const t = e.move ? e.move.t / e.move.tell : 2, w = smooth(0.85, 1.1, t);
    add(q, S_BASH0, (1 - w) * smooth(0, 0.4, t));
    add(q, S_BASH1, w * (1 - smooth(1.6, 2.1, t)));
  } else {
    add(q, S_GUARD, g);
    add(q, S_LOW, k * (s.act === 'atk' ? 0.7 : 1));
    if (e.blockT > 0) { const b = e.blockT / 0.22; q.armL.x += 0.35 * b; q.spine.x -= 0.18 * b; q.hips.pz -= 0.08 * b; }
  }
  // the shield stays upright whatever the arm does, and droops when the guard is broken
  q.handL.x = -(q.spine.x + q.chest.x + q.armL.x + q.foreL.x) * (0.55 + 0.45 * g);
  q.handL.y = -(q.chest.y + q.spine.y) * g;
}

// ------------------------------------------------------------------ archer: mind
const DRAW = 1.25, HOLD = 0.32; // seconds of drawing, the last ones with the aim held still
const LINE_GEO = new THREE.BoxGeometry(0.05, 0.05, 1);
LINE_GEO.translate(0, 0, 0.5);
const line = (o) => basic(0xff3018, 1.6, { transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
const LINE = [line(0.18), line(0.4), line(0.95)];

const ARCHER = {
  model: () => 'archer', title: L('Arqueiro Ossudo', 'Bone Archer'), hp: 3, speed: 5, dmg: 13, range: 1.7, windup: 0.4, blood: 0xd8cda4, souls: 2,
  radius: 0.45, digs: true, gait: 1.7, loot: 0.22, like: 'skeleton',
  tip: L('➳ Arqueiro: quando a linha vermelha parar, esquive — ou rebata a flecha com a espada.', '➳ Archer: when the red line holds still, dodge — or strike the arrow back with the blade.'),
  onSpawn(e, en) {
    e.shotCd = rnd(0.8, 2.2);
    e.corner = 0;
    e.sight = new THREE.Mesh(LINE_GEO, LINE[0]);
    e.sight.visible = false;
    e.sight.position.y = 1.42;
    e.sight.frustumCulled = false;
    e.m.root.add(e.sight);
  },
  onHit(e, info) { if (info.by === 'bolt') info.dmg *= 1.5; },
  tick(e) {
    const M = e.move, on = !e.dying && !(e.frozen > 0) && M?.id === 'aim' && !M.shot, s = e.sight;
    s.visible = on;
    if (!on) return;
    const held = M.t > DRAW - HOLD;
    s.material = held ? LINE[2] : M.t > 0.5 ? LINE[1] : LINE[0];
    const k = 1 / e.m.root.scale.y, P = kit.G.player, d = Math.max(2, Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z));
    s.rotation.x = -(M.pitch || 0);
    s.scale.set(held ? 1.5 : 1, held ? 1.5 : 1, (held ? 26 : d) * k);
    if (held && Math.floor(M.t * 24) % 2) s.visible = false;
  },
  think(e, dt, c) {
    const { en, player, dist } = c, M = e.move;
    e.shotCd -= dt;
    if (M?.id === 'aim') {
      M.t += dt;
      if (M.t < DRAW - HOLD) {
        // leads a running hunter a little, so standing still or strolling on is not enough
        const x = player.pos.x + player.vel.x * 0.18 - e.pos.x, z = player.pos.z + player.vel.z * 0.18 - e.pos.z;
        M.aim = Math.atan2(x, z);
        M.pitch = Math.atan2(player.pos.y + 1 - (e.pos.y + 1.42 * e.m.root.scale.y), Math.hypot(x, z));
      }
      if (M.t >= DRAW && !M.shot) {
        M.shot = true;
        const y = e.pos.y + 1.42 * e.m.root.scale.y, h = Math.cos(M.pitch), dx = Math.sin(M.aim) * h, dz = Math.cos(M.aim) * h, dy = Math.sin(M.pitch);
        const from = new THREE.Vector3(e.pos.x + dx * 0.7, y, e.pos.z + dz * 0.7);
        en.shoot(e, { from, to: { x: from.x + dx * 20, y: y + dy * 20, z: from.z + dz * 20 }, speed: 25, color: 0xff7030, mesh: arrowMesh(), spin: 0, r: 0.75, life: 1.6 });
        sfx.arrow?.(e.pos);
      }
      if (M.t >= M.dur) { e.move = null; e.shotCd = rnd(1.5, 2.8); e.side = -e.side; }
      return still(e, c, M.aim);
    }
    if (player.dead || e.atk >= 0) return false;
    en.chase(e, c);
    e.corner = Math.max(0, e.corner + (dist < 4 ? dt : -dt * 0.5));
    if (dist < 2.2 && e.corner > 1) return false; // nowhere to go: hits with the bow
    if (e.hidden || dist > 21) return true;
    if (e.shotCd <= 0 && c.free && dist > 4 && dist < 20) {
      const m = en.begin(e, 'aim', DRAW + 0.4, DRAW);
      m.aim = Math.atan2(c.dx, c.dz);
      sfx.draw?.(e.pos);
      return still(e, c, m.aim);
    }
    // backs away from a hunter who closes in, sidesteps in between
    const ux = c.dx / dist, uz = c.dz / dist, r = dist < 8 ? -1 : dist > 15 ? 1 : 0;
    steer(e, c, ux * r - uz * e.side * 0.6, uz * r + ux * e.side * 0.6, e.T.speed * e.speedMul * (r < 0 ? 1 : 0.6));
    c.face = Math.atan2(c.dx, c.dz);
    return true;
  },
};

const A_AIM = pose({ 'armL.x': -1.5, 'armL.y': 0.5, 'armL.z': 0, 'foreL.x': -0.06, 'armR.x': -1.45, 'armR.y': 0.75, 'armR.z': 0, 'foreR.x': -1.9, 'chest.y': -0.85, 'spine.y': -0.35, 'neck.y': 0.5, 'head.y': 0.7, 'spine.x': -0.02, 'legL.x': -0.3, 'shinL.x': 0.2, 'legR.x': 0.3, 'shinR.x': 0.2, 'hips.py': -0.06 });
const A_BASE = pose({ 'armL.x': -0.55, 'armL.z': 0.15, 'foreL.x': -0.5, 'armR.x': -0.2, 'armR.z': -0.2, 'foreR.x': -0.7, 'spine.x': 0.16, 'neck.x': -0.1, 'legL.x': -0.1, 'shinL.x': 0.2, 'legR.x': 0.05, 'shinR.x': 0.2, 'hips.py': -0.05 });
function archerAnim(e, a, q, s, dt, time) {
  const amt = clamp01(s.sp / 4.5), ph = Math.floor(a.ph * 2.2) / 2.2, sn = Math.sin(ph);
  if (s.act === 'atk') { sample(S_ATK, s.u, q); return; }
  stride(q, 'L', ph, 0.5 * amt, 0.7 * amt, s.dx, s.dz);
  stride(q, 'R', ph + Math.PI, 0.5 * amt, 0.7 * amt, s.dx, s.dz);
  const M = e.move, w = s.act === 'aim' && M ? smooth(0, 0.35, M.t) : 0;
  add(q, A_BASE, 1 - w);
  add(q, A_AIM, w);
  if (w) {
    const pull = smooth(0.2, 0.9, M.t), let_ = M.shot ? 1 : 0;
    q.foreR.x += (1 - pull) * 0.7 + let_ * 0.8;
    q.armL.x -= (M.pitch || 0);
    q.spine.x -= let_ * 0.1;
    if (M.t > DRAW - HOLD && !let_) q.armR.z += Math.sin(time * 60) * 0.02;
  }
  if (e.m.nock) e.m.nock.visible = !(M?.shot) && w > 0.3;
  q.hips.py += amt * 0.05 * Math.abs(sn);
  q.spine.z += 0.06 * sn * amt;
  q.head.z += 0.08 * Math.sin(Math.floor(time * 6) * 1.7 + e.phase);
}

// ------------------------------------------------------------------ sounds
// dry bones: a handful of short woody clicks
const rattle = (o, t, n, gap, peak, f = 1500) => { const { osc, noise, rnd: r } = synth; for (let i = 0; i < n; i++) { const at = t + i * gap * r(0.6, 1.4), k = r(0.7, 1.5); osc(o, at, 'triangle', f * k, f * k * 0.6, 0.045, peak, 0.001); noise(o, at, 'bandpass', f * 2 * k, f * k, 0.03, peak * 0.8, 3, 0.001); } };
const VOICE = {
  die: (o, t) => { rattle(o, t, 12, 0.05, 0.5, 1300); synth.voice(o, t, [220, 150, 70], 0.8, 0.3, 'o', { v2: 'u', rough: 0.4, shift: 1.2 }); },
  attack: (o, t) => { rattle(o, t, 4, 0.05, 0.4, 1900); synth.voice(o, t, [190, 260], 0.28, 0.3, 'a', { rough: 0.5, shift: 1.25 }); },
  idle: (o, t) => rattle(o, t, 6, 0.13, 0.3, 1500),
};

export function registerBones() {
  registerCreature('skeleton', SKELETON, { models: { skeleton: buildSkeleton }, anim: skeletonAnim, voice: VOICE });
  registerCreature('archer', ARCHER, {
    models: { archer: buildArcher }, anim: archerAnim,
    voice: { ...VOICE, attack: (o, t) => { synth.noise(o, t, 'bandpass', 500, 1500, 0.5, 0.25, 6, 0.2); rattle(o, t, 3, 0.07, 0.3, 2100); } },
  });
  registerSfx({
    bones(t, pos) { const o = synth.out(pos, 0.25); rattle(o, t, 16, 0.045, 0.6, 1100); synth.osc(o, t, 'sine', 130, 50, 0.25, 0.4, 0.002); },
    mend(t, pos) { const o = synth.out(pos, 0.4); rattle(o, t, 14, 0.06, 0.4, 1700); synth.osc(o, t, 'sine', 140, 420, 0.9, 0.12, 0.4); },
    draw(t, pos) { const o = synth.out(pos, 0.15); for (let i = 0; i < 5; i++) synth.noise(o, t + 0.2 + i * 0.11, 'bandpass', 500 + i * 120, 650 + i * 120, 0.09, 0.35, 8, 0.02); },
    arrow(t, pos) { const o = synth.out(pos, 0.2); synth.osc(o, t, 'triangle', 330, 90, 0.16, 0.7, 0.001); synth.noise(o, t, 'bandpass', 2600, 900, 0.3, 0.45, 2, 0.002); },
  });
  registerPack({ id: 'bones', of: ['skeleton', 'skeleton', 'skeleton'], how: 'grave', w: 2, text: L('Ossos se juntam: os mortos de escudo marcham!', 'Bones knit together: the shielded dead march!') });
  registerPack({ id: 'volley', of: ['archer', 'skeleton', 'skeleton', 'archer'], how: 'grave', w: 1.8, text: L('Arqueiros entre os mortos: cuidado com a linha vermelha!', 'Archers among the dead: beware the red line!') });
}
