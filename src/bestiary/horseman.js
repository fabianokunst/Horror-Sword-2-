// The headless horseman, a roaming boss. Mounted he circles at a gallop and is hard to reach: he rears and charges
// along a strip that lights up first, and lobs flaming pumpkins that leave fire behind (the blade can send them back).
// A charge that ends against a tree or a wall throws him off balance, his poise broken. At half health the horse is
// gone, and he goes on on foot: heavy cuts, a whirl of the sword around him, and pumpkins by the handful.
import * as THREE from 'three';
import { registerCreature, centerY } from '../enemies.js';
import { Rig, tube, ellipsoid, spike, humanBones, humanBody } from '../characters.js';
import { pose, add } from '../creatureanim.js';
import { clip, sample, stride, E, clamp01, damp, smooth } from '../anim.js';
import { box, bake } from '../models.js';
import { glowSprite } from '../ps1.js';
import { groundAt, WATER } from '../world.js';
import { sfx, synth, registerSfx } from '../audio.js';
import { L } from '../i18n.js';
import { kit, say, still, steer, rnd } from './kit.js';

const CHARGE = { tell: 1.0, len: 30, w: 3, speed: 24, reach: 2 };
const LOB = { dur: 1.0, tell: 0.55, speed: 13, gravity: 20, r: 2.9 };
const WHIRL = { dur: 1.55, tell: 0.8, r: 4 };
const SADDLE = 0.66, HIND = -0.7; // how much the rider is raised; where the hind hooves are (rearing turns about them)

// ------------------------------------------------------------------ models
function pumpkinParts(g, x, y, z, r) {
  for (let i = 0; i < 3; i++) box(g, r * 2, r * 1.5, r * 1.25, i % 2 ? 0xff8420 : 0xe8660c, x, y, z, { ry: (i / 3) * Math.PI });
  box(g, r * 1.5, r * 1.8, r * 1.5, 0xf07814, x, y, z, { ry: Math.PI / 4 });
  box(g, r * 0.3, r * 0.6, r * 0.3, 0x3a6a24, x, y + r * 1.1, z, { rz: 0.3 });
  for (const s of [-1, 1]) box(g, r * 0.45, r * 0.4, r * 0.2, 0xfff080, x + s * r * 0.45, y + r * 0.28, z + r * 1.0, { rz: Math.PI / 4 * s, glow: 2.6 });
  box(g, r * 1.3, r * 0.25, r * 0.2, 0xffd040, x, y - r * 0.35, z + r * 1.0, { glow: 2.6 });
  for (const s of [-1, 0, 1]) box(g, r * 0.2, r * 0.3, r * 0.2, 0xffd040, x + s * r * 0.5, y - r * 0.2 - Math.abs(s) * r * 0.06, z + r * 1.0, { glow: 2.6 });
}
function pumpkinMesh() {
  const g = new THREE.Group(), q = new THREE.Group();
  pumpkinParts(q, 0, 0, 0, 0.2);
  bake(q);
  g.add(q, glowSprite(0xff8020, 1.8, 0.75));
  return g;
}

function buildHorse() {
  const C = { coat: 0x24202e, dark: 0x15131c, light: 0x3a3448, fire: 0xff7a18, hot: 0xffd050, hoof: 0x5a5060, tack: 0x6a1622, gold: 0xb08a38, bone: 0xd8cda4 };
  const R = new Rig(0);
  R.bone('hBody', null, [0, 1.25, -0.7], [0, 1.3, 0.4]).bone('hNeck', 'hBody', [0, 1.45, 0.5]).bone('hHead', 'hNeck', [0, 2.05, 0.98], [0, 1.8, 1.45]);
  R.bone('hTail', 'hBody', [0, 1.45, -0.85], [0, 0.7, -1.25]);
  for (const [sd, sx] of [['L', 1], ['R', -1]]) {
    R.bone('hF' + sd, 'hBody', [0.17 * sx, 1.12, 0.42]).bone('hF' + sd + '2', 'hF' + sd, [0.17 * sx, 0.6, 0.44], [0.17 * sx, 0, 0.44]);
    R.bone('hB' + sd, 'hBody', [0.18 * sx, 1.12, HIND]).bone('hB' + sd + '2', 'hB' + sd, [0.18 * sx, 0.62, HIND - 0.12], [0.18 * sx, 0, HIND - 0.05]);
  }
  R.add(tube([
    { p: [0, 1.32, -1.0], r: [0.12, 0.14], c: C.coat }, { p: [0, 1.32, -0.85], r: [0.27, 0.28], c: C.coat }, { p: [0, 1.27, -0.45], r: [0.29, 0.31], c: C.coat },
    { p: [0, 1.25, 0.05], r: [0.3, 0.33], c: C.coat }, { p: [0, 1.3, 0.45], r: [0.26, 0.33], c: C.coat }, { p: [0, 1.36, 0.68], r: [0.12, 0.18], c: C.coat },
  ], { segs: 11 }), ['hBody']);
  R.add(tube([{ p: [0, 1.36, 0.42], r: [0.17, 0.27], c: C.coat }, { p: [0, 1.68, 0.72], r: [0.125, 0.2], c: C.coat }, { p: [0, 1.98, 0.92], r: [0.095, 0.15], c: C.coat }, { p: [0, 2.1, 1.0], r: [0.07, 0.1], c: C.coat }], { segs: 9 }), ['hBody', 'hNeck', 'hHead']);
  R.add(tube([{ p: [0, 2.1, 0.92], r: [0.09, 0.1], c: C.coat }, { p: [0, 2.03, 1.08], r: [0.1, 0.12], c: C.coat }, { p: [0, 1.88, 1.32], r: [0.062, 0.075], c: C.light }, { p: [0, 1.78, 1.47], r: [0.068, 0.065], c: C.light }, { p: [0, 1.75, 1.52], r: [0.04, 0.04], c: C.dark }], { segs: 8 }), 'hHead');
  // a skull plate over the face, eyes and nostrils alight, a mane and a tail of flames
  R.add(tube([{ p: [0, 2.17, 1.02], r: [0.05, 0.02], c: C.bone }, { p: [0, 2.06, 1.2], r: [0.075, 0.025], c: C.bone }, { p: [0, 1.88, 1.45], r: [0.04, 0.02], c: C.bone }], { segs: 6 }), 'hHead');
  for (const sx of [1, -1]) {
    R.add(ellipsoid([0.09 * sx, 2.06, 1.14], [0.018, 0.026, 0.036], C.fire, { w: 6, h: 5 }), 'hHead', true);
    R.add(ellipsoid([0.045 * sx, 1.79, 1.51], [0.015, 0.014, 0.018], C.fire, { w: 5, h: 4 }), 'hHead', true);
    R.add(spike([0.055 * sx, 2.15, 0.96], [0.085 * sx, 2.33, 0.95], 0.035, C.coat, 4), 'hHead');
    for (const [f, z, zk, zh] of [['hF', 0.42, 0.44, 0.44], ['hB', HIND, HIND - 0.12, HIND - 0.05]]) {
      const b = f + (sx > 0 ? 'L' : 'R'), x = 0.17 * sx, back = f === 'hB';
      R.add(tube([{ p: [x * 0.8, 1.3, z], r: [0.12, back ? 0.22 : 0.17], c: C.coat }, { p: [x, 0.98, z], r: [0.1, back ? 0.16 : 0.12], c: C.coat }, { p: [x, 0.62, zk], r: 0.062, c: C.coat }, { p: [x, 0.56, zk], r: 0.066, c: C.light }, { p: [x, 0.3, (zk + zh) / 2], r: 0.042, c: C.dark }, { p: [x, 0.14, zh], r: 0.052, c: C.dark }], { segs: 7 }), ['hBody', b, b + '2']);
      R.add(tube([{ p: [x, 0.15, zh], r: 0.055, c: C.hoof }, { p: [x, 0.0, zh + 0.03], r: 0.08, c: C.hoof }], { segs: 7 }), b + '2');
      for (let i = 0; i < 4; i++) R.add(spike([x + Math.sin(i * 1.57) * 0.04, 0.12, zh + Math.cos(i * 1.57) * 0.04], [x + Math.sin(i * 1.57) * 0.09, 0.26, zh - 0.09 + Math.cos(i * 1.57) * 0.05], 0.03, i % 2 ? C.fire : C.hot, 3), b + '2', true);
    }
  }
  for (let i = 0; i < 8; i++) {
    const k = i / 7, y = 1.62 + k * 0.56, z = 0.4 + k * 0.52;
    R.add(spike([0, y, z], [(i % 2 ? 0.06 : -0.06), y + 0.2 + (i % 3) * 0.05, z - 0.24], 0.055, i % 2 ? C.hot : C.fire, 4), ['hNeck', 'hHead', 'hBody'], true);
  }
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.04; R.add(spike([x, 1.45, -0.92], [x * 3.2, 0.72 + (i % 3) * 0.13, -1.32 - (i % 2) * 0.13], 0.06, i % 2 ? C.fire : C.hot, 4), ['hBody', 'hTail'], true); }
  // tack: saddle, a torn blood-red cloth, straps
  R.add(tube([{ p: [0, 1.29, -0.42], r: [0.318, 0.335], c: C.tack }, { p: [0, 1.27, 0.2], r: [0.325, 0.35], c: C.tack }], { arc: [0, Math.PI], segs: 9 }), 'hBody');
  R.add(ellipsoid([0, 1.6, -0.08], [0.2, 0.07, 0.3], C.dark, { w: 8, h: 5 }), 'hBody');
  R.add(tube([{ p: [0, 1.5, 0.44], r: [0.17, 0.3], c: C.gold }, { p: [0, 1.52, 0.47], r: [0.172, 0.302], c: C.gold }], { segs: 10 }), ['hBody', 'hNeck']);
  const root = R.build();
  root.getObjectByName('spin').name = 'hSpin';
  root.name = 'horse';
  return root;
}

function buildHorseman() {
  const C = { steel: 0x3c3c50, dark: 0x1e1c28, gold: 0xb08a38, cape: 0x3a1020, lining: 0xc01a30, glove: 0x15131c, fire: 0xff7a18, hot: 0xffe070 };
  const R = new Rig();
  humanBones(R, { arm: 1.08 });
  R.bone('cape', 'chest', [0, 1.55, -0.13]).bone('cape2', 'cape', [0, 1.0, -0.2], [0, 0.35, -0.3]);
  const w = 1.22, T = (y, rx, rz, c, z = 0) => ({ p: [0, y, z], r: [rx * w, rz * w], c });
  // (humanBody comes with a head: this one is built by hand)
  R.add(tube([T(0.8, 0.06, 0.05, C.dark), T(0.88, 0.17, 0.11, C.dark), T(1.0, 0.18, 0.12, C.gold), T(1.06, 0.178, 0.118, C.gold), T(1.08, 0.165, 0.115, C.steel), T(1.3, 0.2, 0.14, C.steel, 0.01), T(1.45, 0.23, 0.13, C.steel), T(1.55, 0.17, 0.105, C.steel), T(1.6, 0.085, 0.075, C.gold), T(1.67, 0.09, 0.08, C.gold), T(1.66, 0.05, 0.045, 0x5a0c14)], { segs: 11 }), ['hips', 'spine', 'chest', 'neck']);
  for (let i = 0; i < 3; i++) R.add(tube([{ p: [0.15, 1.16 + i * 0.1, 0.125 + i * 0.012], r: 0.014, c: C.dark }, { p: [0, 1.13 + i * 0.1, 0.165 + i * 0.01], r: 0.014, c: C.gold }, { p: [-0.15, 1.16 + i * 0.1, 0.125 + i * 0.012], r: 0.014, c: C.dark }], { segs: 4 }), ['chest', 'spine']);
  // where the head should be: a fire
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, k = i % 2; R.add(spike([Math.sin(a) * 0.045, 1.64, Math.cos(a) * 0.04], [Math.sin(a) * 0.075, 1.84 + k * 0.1, Math.cos(a) * 0.06 - 0.04], 0.045, k ? C.hot : C.fire, 4), ['neck', 'head'], true); }
  R.add(spike([0, 1.64, 0], [0, 2.0, -0.05], 0.06, C.fire, 5), ['neck', 'head'], true);
  for (const sx of [1, -1]) {
    const sd = sx > 0 ? 'L' : 'R', y = (k) => 1.5 - k * 1.08;
    R.add(ellipsoid([0.25 * sx, 1.55, 0], [0.14, 0.09, 0.13], C.steel, { w: 8, h: 6 }), ['chest', 'arm' + sd]);
    R.add(spike([0.3 * sx, 1.6, 0], [0.42 * sx, 1.76, -0.02], 0.045, C.gold, 5), ['chest', 'arm' + sd]);
    R.add(tube([{ p: [0.21 * sx, 1.53, 0], r: 0.075, c: C.dark }, { p: [0.25 * sx, y(0.3), 0], r: 0.066, c: C.dark }, { p: [0.255 * sx, y(0.33), 0], r: 0.075, c: C.steel }, { p: [0.28 * sx, y(0.54), 0], r: 0.062, c: C.steel }, { p: [0.282 * sx, y(0.57), 0], r: 0.045, c: C.glove }], { segs: 8 }), ['chest', 'arm' + sd, 'fore' + sd, 'hand' + sd]);
    R.add(ellipsoid([0.285 * sx, y(0.625), 0.012], [0.045, 0.062, 0.052], C.glove, { w: 7, h: 5 }), ['hand' + sd]);
    R.add(tube([{ p: [0.1 * sx, 1.0, 0], r: 0.11, c: C.dark }, { p: [0.12 * sx, 0.56, 0.01], r: 0.075, c: C.dark }, { p: [0.12 * sx, 0.55, 0.012], r: 0.095, c: C.steel }, { p: [0.12 * sx, 0.36, -0.01], r: 0.082, c: C.steel }, { p: [0.12 * sx, 0.07, 0], r: 0.06, c: C.steel }], { segs: 8 }), ['hips', 'leg' + sd, 'shin' + sd, 'foot' + sd]);
    R.add(ellipsoid([0.12 * sx, 0.055, 0.07], [0.068, 0.055, 0.145], C.steel, { w: 7, h: 5 }), ['foot' + sd]);
  }
  const cape = (k, c) => tube([{ p: [0, 1.6, -0.03], r: [0.24 * k, 0.15 * k], c }, { p: [0, 1.4, -0.05], r: [0.32 * k, 0.2 * k], c }, { p: [0, 0.95, -0.09], r: [0.4 * k, 0.26 * k], c }, { p: [0, 0.25, -0.16], r: [0.5 * k, 0.34 * k], c }], { arc: [Math.PI - 0.1, Math.PI * 2 + 0.1], segs: 13 });
  R.add(cape(1, C.cape), ['chest', 'cape', 'cape2']);
  R.add(cape(0.95, C.lining), ['chest', 'cape', 'cape2']);
  R.prop('handR', (g) => {
    const x = -0.285, y = 0.83;
    box(g, 0.05, 0.3, 0.05, 0x2a1418, x, y + 0.03, 0.012);
    box(g, 0.36, 0.06, 0.08, C.gold, x, y - 0.13, 0.012);
    box(g, 0.13, 1.1, 0.028, 0x8a8ea8, x, y - 0.7, 0.012);
    box(g, 0.035, 0.95, 0.036, C.fire, x, y - 0.66, 0.012, { glow: 2 });
    box(g, 0.092, 0.092, 0.027, 0x8a8ea8, x, y - 1.25, 0.012, { rz: Math.PI / 4 });
  });
  R.prop('handL', (g) => pumpkinParts(g, 0.285, 0.64, 0.02, 0.15), 'pumpkin');
  const root = R.build();
  root.add(buildHorse());
  return root;
}

// ------------------------------------------------------------------ mind
const HORSEMAN = {
  model: () => 'horseman', title: L('Cavaleiro sem Cabeça', 'Headless Horseman'), hp: 26, speed: 5.4, dmg: 24, range: 2.7, windup: 0.52, blood: 0xff7a18, souls: 18,
  radius: 0.75, center: 1.55, scale: 1.12, tough: true, poise: 12, turn: 9, gait: 1.35, loot: 1, burns: false,
  tip: L('♞ Cavaleiro: saia da faixa quando ele empinar — e faça-o bater numa árvore ou parede!', '♞ Horseman: leave the strip when he rears — and make him crash into a tree or a wall!'),
  onSpawn(e) {
    Object.assign(e, { mounted: true, cd: 1.6, lobCd: 3, whirlCd: 3, charges: 0, empty: 0, hoofT: 0 });
    e.speedMul = 1;
    const g = glowSprite(0xff7a18, 1.3, 0.7);
    if (e.m.head) { e.m.head.add(g); g.position.set(0, 0.1, 0); }
  },
  // the horse always goes first, however hard the blow
  onFall(e, en) {
    if (!e.mounted) return false;
    e.hp = e.maxHp * 0.35;
    dismount(e, en);
    return true;
  },
  tick(e, dt, en) {
    if (e.dying) return;
    if (e.empty > 0) e.empty -= dt;
    if (e.m.pumpkin) e.m.pumpkin.visible = !(e.empty > 0);
    if (Math.random() < dt * 22) {
      const p = e.m.head.getWorldPosition(new THREE.Vector3());
      en.fx.burst(p, Math.random() < 0.5 ? 0xff7a18 : 0xffd050, 1, { speed: 0.5, up: 3, gravity: 2, life: 0.5, size: 0.14, spread: 0.1 });
    }
  },
  think(e, dt, c) {
    const { en, player, dist } = c, M = e.move, look = Math.atan2(c.dx, c.dz);
    if (M) M.t += dt;
    e.lobCd -= dt;
    e.whirlCd -= dt;
    if (e.mounted && e.hp < e.maxHp * 0.5) { dismount(e, en); return still(e, c, look); }
    if (M?.id === 'lob') lob(e, en, player, M);
    if (M?.id === 'charge') return charge(e, en, player, c, M, dt);

    if (e.mounted) {
      e.cd -= dt;
      en.chase(e, c, 2.1);
      const hx = c.mx, hz = c.mz; // (the way to the hunter, around the walls)
      if (player.dead) { steer(e, c, -c.dx, -c.dz, 7); c.face = Math.atan2(c.mx, c.mz); return true; }
      if (!M && e.cd <= 0 && !e.hidden) {
        if (dist > 7 && dist < 24 && (e.lobCd > 0 || Math.random() < 0.6)) { startCharge(e, en, c); return still(e, c, e.move.dir); }
        if (e.lobCd <= 0 && dist > 5 && dist < 24) { en.begin(e, 'lob', LOB.dur, LOB.tell).n = 1; e.lobCd = rnd(4, 6); e.cd = 1.3; }
      }
      // a wide circle at a gallop, closing in from afar and drawing away from a hunter at his stirrups
      const want = 13, r = Math.max(-1, Math.min(1, (dist - want) / 4)), ux = c.dx / dist, uz = c.dz / dist;
      if (dist > 26 || e.hidden) steer(e, c, hx, hz, 12.5);
      else steer(e, c, ux * r - uz * e.side, uz * r + ux * e.side, dist < 8 ? 11.5 : 9.5);
      if (e.steerStuck > 3) e.side = -e.side;
      c.face = Math.atan2(c.mx, c.mz);
      hooves(e, dt, 0.42);
      return true;
    }

    // on foot
    if (M?.id === 'whirl') {
      still(e, c, e.facing);
      if (M.t < M.tell) { if (dist > 2) { c.mx = c.dx; c.mz = c.dz; c.speed = 1.6; } } else if (!M.hit) {
        M.hit = true;
        en.fx.ring(e.pos, 0xff7a18, WHIRL.r, 0.35);
        en.fx.burst(e.pos.clone().setY(centerY(e)), 0xffa040, 26, { speed: 11, up: 1, gravity: 0, life: 0.35, size: 0.16 });
        sfx.whirl?.(e.pos);
        en.strike(e, player, dist < WHIRL.r, dist < WHIRL.r + 1.6);
      }
      if (M.t >= M.dur) { e.move = null; e.cd = 0.8; }
      return true;
    }
    if (M) return still(e, c, look);
    if (e.atk >= 0 || player.dead) return false;
    if (e.whirlCd <= 0 && dist < 4) {
      e.whirlCd = rnd(5, 7.5);
      en.begin(e, 'whirl', WHIRL.dur, WHIRL.tell);
      kit.G.hazards.warn({ x: e.pos.x, z: e.pos.z, r: WHIRL.r, t: WHIRL.tell, owner: e, follow: e, lock: 0, color: 0xff6010 });
      return still(e, c);
    }
    if (e.lobCd <= 0 && dist > 6 && dist < 22) { en.begin(e, 'lob', LOB.dur + 0.2, LOB.tell).n = 3; e.lobCd = rnd(5, 7); return still(e, c, look); }
    return false;
  },
  onDie(e, en) {
    e.m.horse.visible = false;
    const p = e.pos.clone().setY(centerY(e));
    en.fx.burst(p, 0xff7a18, 50, { speed: 8, up: 8, life: 1.1, size: 0.22 });
    en.fx.ring(e.pos, 0xffa040, 6, 0.6);
    sfx.neigh?.(e.pos);
  },
};

function dismount(e, en) {
  const p = e.pos.clone().setY(e.pos.y + 1.3);
  Object.assign(e, { mounted: false, shield: 1.25, move: null, stun: 0, broken: 0, poise: 0, frozen: 0, fire: 0, cd: 0.4, lobCd: 3, whirlCd: 1.2 });
  e.m.horse.visible = false;
  en.fx.burst(p, 0xff7a18, 60, { speed: 7, up: 7, life: 1.1, size: 0.24 });
  en.fx.burst(p, 0x15131c, 40, { speed: 4, up: 3, gravity: 2, life: 1.4, size: 0.34 });
  en.fx.ring(e.pos, 0xff7a18, 5, 0.5);
  en.fx.shake += 0.5;
  sfx.neigh?.(e.pos);
  say(e, L('SEM MONTARIA', 'UNHORSED'), 0xffa040, 0);
}

function startCharge(e, en, c) {
  const m = en.begin(e, 'charge', CHARGE.tell + CHARGE.len / CHARGE.speed + 0.1, CHARGE.tell);
  Object.assign(m, { dir: Math.atan2(c.dx, c.dz), gone: 0, stuck: 0, hit: false, trod: new Set(), x: e.pos.x, z: e.pos.z });
  kit.G.hazards.warn({ x: e.pos.x, z: e.pos.z, dx: Math.sin(m.dir), dz: Math.cos(m.dir), len: CHARGE.len, w: CHARGE.w, t: CHARGE.tell, owner: e, color: 0xff5010 });
  sfx.neigh?.(e.pos);
}

function charge(e, en, player, c, M, dt) {
  still(e, c, M.dir);
  if (M.t < M.tell) { M.x = e.pos.x; M.z = e.pos.z; return true; }
  c.mx = Math.sin(M.dir); c.mz = Math.cos(M.dir); c.speed = CHARGE.speed;
  hooves(e, dt, 0.2);
  // how far the last frame really took him: next to nothing means there is something solid in front
  const went = (e.pos.x - M.x) * c.mx + (e.pos.z - M.z) * c.mz;
  if (M.ran) { M.gone += went; M.stuck = went < CHARGE.speed * M.ran * 0.35 ? M.stuck + M.ran : 0; }
  M.x = e.pos.x; M.z = e.pos.z; M.ran = dt;
  if (Math.random() < dt * 40) en.fx.burst(e.pos.clone().setY(e.pos.y + 0.15), Math.random() < 0.5 ? 0xff7a18 : 0x5a4632, 2, { speed: 2.5, up: 2.5, life: 0.5, size: 0.16 });
  if (!M.hit && (c.dist < CHARGE.reach || (player.roll && c.dist < 3.6))) { M.hit = true; en.strike(e, player, c.dist < CHARGE.reach, true, e.dmg * 1.25); }
  // whoever else stands in the way is trampled
  for (const o of en.near(e.pos, 1.1, e)) if (!M.trod.has(o) && !o.name) { M.trod.add(o); en.damage(o, 4 * en.mods.hp, c.mx, c.mz, 14, 'blast'); }
  if (M.stuck > 0.07) {
    // into a tree, a wall, a rock
    e.move = null;
    e.cd = 1;
    en.fx.burst(e.pos.clone().setY(centerY(e)), 0xffe0a0, 30, { speed: 8, up: 5, life: 0.6, size: 0.15 });
    en.fx.shake += 0.6;
    sfx.smash?.();
    say(e, L('CHOCOU-SE!', 'CRASHED!'), 0xffe0a0, 0);
    en.wear(e, 99);
    return still(e, c);
  }
  if (M.gone >= CHARGE.len || M.t >= M.dur + 0.4) {
    e.move = null;
    // now and then he wheels around and comes straight back
    e.cd = ++e.charges % 3 === 2 ? 0.45 : rnd(1.6, 2.8);
    e.side = -e.side;
  }
  return true;
}

function lob(e, en, player, M) {
  if (M.t >= M.dur) { e.move = null; return; }
  if (M.thrown || M.t < M.tell) return;
  M.thrown = true;
  e.empty = 1.6;
  const from = e.pos.clone().setY(e.pos.y + (e.mounted ? 2.9 : 2.2)), H = kit.G.hazards, hurt = e.dmg;
  for (let i = 0; i < M.n; i++) {
    const a = rnd(0, Math.PI * 2), k = M.n > 1 ? (i ? rnd(2.5, 4.5) : 0) : rnd(0, 0.8), lead = 0.45;
    const x = player.pos.x + player.vel.x * lead + Math.sin(a) * k, z = player.pos.z + player.vel.z * lead + Math.cos(a) * k, y = Math.max(groundAt(x, z), WATER);
    const t = Math.max(0.35, Math.hypot(x - from.x, z - from.z) / LOB.speed);
    const mark = H.warn({ x, z, r: LOB.r, t, sure: true, color: 0xff8020 });
    en.shoot(e, {
      from, to: { x, y, z }, speed: LOB.speed, gravity: LOB.gravity, color: 0xff8020, dmg: 0.5, r: 0.8, mesh: pumpkinMesh(), spin: 7, life: 5,
      end: (p) => {
        mark.cancel();
        H.blast({ x: p.x, z: p.z, r: LOB.r, hurt: hurt * 0.8, dmg: 2 * en.mods.hp, from: e, color: 0xff7010 });
        H.pool({ x: p.x, z: p.z, r: 2, dur: 4.5, kind: 'fire', dps: 8 * en.mods.dmg });
      },
    });
  }
  sfx.lob?.(e.pos);
}

function hooves(e, dt, gap) {
  if ((e.hoofT -= dt) <= 0) { e.hoofT = gap; sfx.hooves?.(e.pos, gap < 0.3); }
}

// ------------------------------------------------------------------ body
const R_SIT = pose({ 'legL.x': -1.05, 'legL.z': 0.62, 'shinL.x': 1.25, 'footL.x': -0.2, 'legR.x': -1.05, 'legR.z': -0.62, 'shinR.x': 1.25, 'footR.x': -0.2, 'spine.x': 0.12, 'armL.x': -0.75, 'armL.z': 0.35, 'foreL.x': -0.75, 'armR.x': 0.1, 'armR.z': -0.5, 'foreR.x': -0.35, 'handR.x': -0.5 });
const R_REAR = pose({ 'armR.x': -2.7, 'armR.z': 0.25, 'foreR.x': 0.1, 'handR.x': 0.3, 'spine.x': 0.25 });
const R_LANCE = pose({ 'armR.x': -1.25, 'armR.z': 0.35, 'foreR.x': 0.1, 'handR.x': 0.1, 'spine.x': 0.55, 'armL.x': -0.4 });
const R_THROW0 = pose({ 'armL.x': -1.9, 'armL.z': 0.3, 'foreL.x': -0.5, 'chest.y': 0.6, 'spine.x': -0.2 });
const R_THROW1 = pose({ 'armL.x': -0.6, 'armL.z': -0.4, 'foreL.x': 0.6, 'chest.y': -0.6, 'spine.x': 0.35 });
const F_BASE = { 'armR.x': -0.3, 'armR.z': -0.35, 'foreR.x': -0.75, 'handR.x': 0.1, 'armL.x': -0.55, 'armL.z': 0.35, 'foreL.x': -0.75, 'spine.x': 0.12, 'chest.y': -0.15, 'legL.x': -0.2, 'shinL.x': 0.25, 'legR.x': 0.1, 'shinR.x': 0.2, 'hips.py': -0.05, 'armR.y': 0, 'spin.x': 0 };
const F_WIND = { ...F_BASE, 'armR.x': -2.7, 'armR.z': -0.4, 'foreR.x': -1.1, 'handR.x': -0.4, 'chest.y': -0.65, 'spine.x': -0.15, 'legL.x': -0.4, 'legR.x': 0.35 };
const F_CUT = { ...F_BASE, 'armR.x': -0.55, 'armR.z': 0.35, 'foreR.x': -0.05, 'handR.x': 0.2, 'chest.y': 0.75, 'spine.x': 0.6, 'legL.x': -0.75, 'shinL.x': 0.7, 'legR.x': 0.5, 'hips.py': -0.18, 'spin.x': 0.1 };
const F_ATK = clip([[0, F_WIND], [0.8, F_WIND], [1, { ...F_WIND, 'armR.x': -2.95 }], [1.12, F_CUT, E.whip], [1.5, F_CUT], [2, F_BASE]]);
const F_BASE_P = pose(F_BASE);
const F_WHIRL = pose({ 'armR.x': -1.35, 'armR.z': -0.9, 'foreR.x': -0.1, 'handR.x': 0, 'armL.x': -0.4, 'armL.z': 1.1, 'foreL.x': -0.4, 'spine.x': 0.25, 'legL.x': -0.5, 'shinL.x': 0.8, 'legR.x': 0.3, 'shinR.x': 0.8, 'hips.py': -0.2 });

const LEGS = [['hFL', 0], ['hFR', 0.5], ['hBL', Math.PI + 0.3], ['hBR', Math.PI + 0.9]];

function horsemanAnim(e, a, q, s, dt, time) {
  const m = e.m;
  a.mount = damp(a.mount ?? 1, e.mounted ? 1 : 0, 5, dt);
  const M = e.move, charging = s.act === 'charge';
  if (e.mounted) {
    // the horse: a canter that opens into a gallop, and rearing before the charge
    a.hph = (a.hph || 0) + s.sp * dt * 1.02 + (charging && M.t < M.tell ? dt * 9 : 0);
    const run = clamp01(s.sp / 12), ph = a.hph, rear = charging ? Math.sin(clamp01(M.t / (M.tell * 0.96)) * Math.PI) ** 0.7 : 0;
    a.rear = damp(a.rear ?? 0, rear, 16, dt);
    const pitch = -0.72 * a.rear + 0.1 * Math.sin(ph + 0.6) * run * (1 - a.rear), bob = 0.09 * Math.sin(ph) * run + 0.012 * Math.sin(time * 2);
    const sn = Math.sin(pitch), cs = Math.cos(pitch);
    m.horse.rotation.x = pitch;
    // turned about the hind hooves: p - R p, for p = (0, 0, HIND)
    m.horse.position.set(0, sn * HIND + bob, HIND - cs * HIND);
    for (const [n, off] of LEGS) {
      const front = n[1] === 'F', p = ph + off, up = Math.max(0, Math.cos(p));
      m[n].rotation.x = -0.75 * Math.sin(p) * run + (front ? (-1.15 + 0.35 * Math.sin(time * 12 + off * 3)) * a.rear : 0.5 * a.rear);
      m[n + '2'].rotation.x = (front ? 1.35 : -0.55) * up * run + (front ? 1.5 * a.rear : 0.15 * a.rear) + (front ? 0 : 0.45 * Math.max(0, -Math.cos(p)) * run);
    }
    m.hNeck.rotation.x = 0.16 * Math.sin(ph + 1) * run - 0.25 * a.rear + 0.25 * (charging && M.t > M.tell ? 1 : 0) + 0.03 * Math.sin(time * 1.4);
    m.hHead.rotation.x = -0.1 * Math.sin(ph + 1) * run + 0.35 * a.rear + 0.05 * Math.sin(time * 1.1);
    m.hTail.rotation.x = -0.7 * run - 0.3 * a.rear + 0.1 * Math.sin(time * 7);
    m.hTail.rotation.y = 0.25 * Math.sin(time * 3.1);
    // the rider goes with it
    q.spin.ky = -SADDLE; q.spin.kz = HIND; q.spin.py = SADDLE * a.mount + bob; q.spin.x = pitch;
    add(q, R_SIT);
    q.spine.x += -0.35 * pitch + 0.1 * Math.sin(ph + 1) * run + 0.15 * run;
    q.armR.x += 0.12 * Math.sin(ph) * run;
    if (charging) {
      add(q, R_REAR, a.rear);
      add(q, R_LANCE, smooth(M.tell - 0.1, M.tell + 0.1, M.t));
    }
    s.flat = 0;
  } else {
    q.spin.py = SADDLE * a.mount;
    if (s.act === 'atk') { sample(F_ATK, s.u, q); return; }
    if (s.act === 'shield') {
      const k = clamp01(e.shield / 1.25); // lands on one knee and stands up
      add(q, F_BASE_P, 1 - k);
      add(q, pose({ 'hips.py': -0.42, 'legL.x': -1.2, 'shinL.x': 1.3, 'legR.x': 0.3, 'shinR.x': 1.5, 'spine.x': 0.6, 'armR.x': -1.2, 'foreR.x': -0.2, 'armL.x': 0.2, 'armL.z': 0.4 }), k);
      return;
    }
    const amt = clamp01(s.sp / 5), ph = a.ph, sn = Math.sin(ph);
    if (s.act === 'whirl') {
      const t = M.t, w = smooth(0, 0.3, t) * (1 - smooth(1.2, 1.5, t));
      add(q, F_BASE_P, 1 - w);
      add(q, F_WHIRL, w);
      q.chest.y -= 0.9 * smooth(0, 0.6, t) * (t < WHIRL.tell ? 1 : 0);
      // the whole body goes round twice
      const k = clamp01((t - WHIRL.tell + 0.08) / 0.5);
      q.hips.y += k < 1 ? Math.PI * 4 * E.out(k) : 0;
      return;
    }
    stride(q, 'L', ph, 0.5 * amt, 0.65 * amt, s.dx, s.dz);
    stride(q, 'R', ph + Math.PI, 0.5 * amt, 0.65 * amt, s.dx, s.dz);
    add(q, F_BASE_P);
    q.hips.py += 0.035 * Math.abs(sn) * amt; q.armL.x += 0.2 * sn * amt; q.armR.x -= 0.15 * sn * amt; q.spine.y += 0.08 * sn * amt;
  }
  if (s.act === 'lob') {
    const t = M.t, w = smooth(0, 0.25, t) * (1 - smooth(0.85, LOB.dur, t)), k = smooth(LOB.tell - 0.06, LOB.tell + 0.08, t);
    for (const [b, ax, v] of R_THROW0) q[b][ax] += (v - q[b][ax]) * w * (1 - k);
    for (const [b, ax, v] of R_THROW1) q[b][ax] += (v - q[b][ax]) * w * k;
  }
}

const VOICE = {
  // no head, no throat: a wind through armor, and laughter from the pumpkin
  die: (o, t) => { const { voice, noise, thunder } = synth; voice(o, t, [150, 110, 40], 2.4, 0.9, 'o', { v2: 'u', rough: 0.4, shift: 0.8 }); noise(o, t, 'bandpass', 900, 200, 2, 0.5, 2, 0.1); thunder(o, t + 0.4, 0.5); },
  attack: (o, t) => { const { voice, noise } = synth; noise(o, t, 'bandpass', 300, 1400, 0.5, 0.6, 3, 0.2); voice(o, t, [80, 130, 100], 0.5, 0.8, 'o', { rough: 0.5, shift: 0.75 }); },
  idle: (o, t) => { for (let i = 0; i < 4; i++) synth.voice(o, t + i * 0.19, [150 - i * 9, 118 - i * 8], 0.15, 0.7, 'o', { shift: 0.8, rough: 0.3, a: 0.01 }); },
};

export function registerHorseman() {
  registerCreature('horseman', HORSEMAN, { models: { horseman: buildHorseman }, anim: horsemanAnim, voice: VOICE });
  registerSfx({
    neigh(t, pos) { const o = synth.out(pos, 0.4); synth.voice(o, t, [620, 1150, 980, 900, 620, 380], 1.25, 0.8, 'e', { v2: 'i', vib: 0.09, rough: 0.35, shift: 1.05, a: 0.05 }); synth.noise(o, t + 1.1, 'bandpass', 700, 300, 0.4, 0.4, 1.5, 0.04); },
    hooves(t, pos, fast) { const o = synth.out(pos, 0.12); [0, 0.09, 0.17].forEach((d, i) => { synth.osc(o, t + d * (fast ? 0.7 : 1.3), 'sine', 130 - i * 12, 45, 0.1, 0.6, 0.002); synth.noise(o, t + d * (fast ? 0.7 : 1.3), 'lowpass', 1200, 200, 0.07, 0.4, 1, 0.002); }); },
    whirl(t, pos) { const o = synth.out(pos, 0.2); synth.noise(o, t, 'bandpass', 300, 2600, 0.45, 0.9, 1.3, 0.08); synth.noise(o, t + 0.18, 'bandpass', 400, 2200, 0.4, 0.6, 1.3, 0.08); },
    lob(t, pos) { const o = synth.out(pos, 0.2); synth.noise(o, t, 'bandpass', 400, 1500, 0.35, 0.6, 1.4, 0.05); for (let i = 0; i < 3; i++) synth.voice(o, t + 0.1 + i * 0.12, [420 - i * 20, 330 - i * 20], 0.1, 0.4, 'a', { shift: 1.3, rough: 0.3, a: 0.01 }); },
  });
}
