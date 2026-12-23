// The wraith: a drowned nun whose body is only mist. It drifts around the hunter through walls and trees, almost
// unseen but for its eyes, and the blade goes through it. To strike it has to take shape: from the moment its arms go
// up until a breath after the blow it can be hurt, and a wound keeps it solid a little longer. The light of a lit
// bonfire and holy ground hold it solid all along. Named ones (the abbess) also sing: orbs that seek the hunter.
import * as THREE from 'three';
import { registerCreature, centerY } from '../enemies.js';
import { registerPack } from '../spawner.js';
import { Rig, tube, ellipsoid, spike, humanBones } from '../characters.js';
import { pose, add } from '../creatureanim.js';
import { clip, sample, E, clamp01, damp, smooth } from '../anim.js';
import { box } from '../models.js';
import { sfx, synth, registerSfx } from '../audio.js';
import { L } from '../i18n.js';
import { kit, say, still, fade, rnd, HALF } from './kit.js';

const LIGHT = 7.5; // metres around a lit bonfire in which mist takes shape
const REAP = { dur: 1.75, tell: 0.8, rest: 0.95 };
const DIRGE = { dur: 2.1, tell: 1.05 };
const HURT = 1.5; // seconds a wound keeps it solid

function buildWraith() {
  const C = { habit: 0x565c82, dark: 0x343852, lining: 0x1c1e34, linen: 0xe8eefc, skin: 0xa8bcd4, bone: 0xc4d2e4, void: 0x06070e, eye: 0x9ff4ff, gold: 0xe8c860 };
  const R = new Rig();
  humanBones(R, { arm: 1.25 });
  R.bone('cape', 'chest', [0, 1.6, -0.1]).bone('cape2', 'cape', [0, 1.0, -0.2], [0, 0.35, -0.36]);
  // the habit narrows to nothing: there are no feet
  R.add(tube([
    { p: [0, 1.58, -0.01], r: [0.1, 0.085], c: C.habit }, { p: [0, 1.5, 0], r: [0.22, 0.125], c: C.habit }, { p: [0, 1.32, 0.01], r: [0.2, 0.135], c: C.habit },
    { p: [0, 1.1, 0], r: [0.135, 0.105], c: C.habit }, { p: [0, 0.8, -0.02], r: [0.17, 0.14], c: C.habit }, { p: [0, 0.45, -0.09], r: [0.165, 0.14], c: C.dark },
    { p: [0, 0.12, -0.26], r: [0.09, 0.08], c: C.dark }, { p: [0, -0.1, -0.52], r: [0.015, 0.015], c: C.lining },
  ], { segs: 12 }), ['chest', 'spine', 'hips', 'legL', 'legR']);
  for (let i = 0; i < 11; i++) {
    // rags
    const a = (i / 11) * Math.PI * 2, y = i % 3 ? 0.62 : 0.86, x = Math.sin(a) * 0.17, z = Math.cos(a) * 0.14 - 0.05, k = 0.36 + (i % 4) * 0.1;
    R.add(spike([x, y, z], [x * 1.9, y - k, z * 1.6 - 0.16], 0.065, i % 2 ? C.habit : C.dark, 3), ['hips', 'legL', 'legR']);
  }
  // a white band around a drowned face — hollow eyes, the mouth wide open — under a long dark veil
  R.add(tube([{ p: [0, 1.68, 0.01], r: [0.1, 0.09], c: C.linen }, { p: [0, 1.58, 0.012], r: [0.125, 0.105], c: C.linen }, { p: [0, 1.53, 0.01], r: [0.17, 0.125], c: C.habit }], { segs: 12 }), ['chest', 'neck']);
  R.add(ellipsoid([0, 1.82, 0.012], [0.145, 0.172, 0.13], C.linen, { w: 12, h: 9 }), 'head');
  R.add(ellipsoid([0, 1.805, 0.062], [0.1, 0.135, 0.095], C.bone, { w: 11, h: 8 }), 'head');
  for (const sx of [1, -1]) {
    R.add(ellipsoid([0.043 * sx, 1.842, 0.135], [0.034, 0.034, 0.024], C.void, { w: 7, h: 5, rz: 0.4 * sx }), 'head');
    R.add(ellipsoid([0.043 * sx, 1.84, 0.155], [0.014, 0.014, 0.01], C.eye, { w: 5, h: 4 }), 'head', true);
    R.add(tube([{ p: [0.045 * sx, 1.81, 0.153], r: [0.009, 0.004], c: C.void }, { p: [0.052 * sx, 1.74, 0.142], r: [0.004, 0.003], c: C.void }], { segs: 4 }), 'head');
  }
  R.add(ellipsoid([0, 1.748, 0.135], [0.034, 0.055, 0.024], C.void, { w: 7, h: 6 }), 'head');
  R.add(tube([
    { p: [0, 1.58, -0.05], r: [0.22, 0.16], c: C.dark }, { p: [0, 1.82, -0.035], r: [0.175, 0.17], c: C.dark }, { p: [0, 1.96, -0.03], r: [0.14, 0.14], c: C.dark }, { p: [0, 2.03, -0.05], r: [0.03, 0.03], c: C.dark },
  ], { arc: [HALF + 1.05, HALF * 5 - 1.05], segs: 12 }), ['neck', 'head']);
  const veil = (k, c) => tube([{ p: [0, 1.66, -0.03], r: [0.21 * k, 0.17 * k], c }, { p: [0, 1.35, -0.06], r: [0.3 * k, 0.2 * k], c }, { p: [0, 0.85, -0.1], r: [0.36 * k, 0.24 * k], c }, { p: [0, 0.3, -0.2], r: [0.4 * k, 0.28 * k], c }], { arc: [Math.PI + 0.05, Math.PI * 2 - 0.05], segs: 10 });
  R.add(veil(1, C.dark), ['chest', 'cape', 'cape2']);
  R.add(veil(0.95, C.lining), ['chest', 'cape', 'cape2']);
  // wide sleeves, long dead hands
  for (const sx of [1, -1]) {
    const sd = sx > 0 ? 'L' : 'R';
    R.add(tube([{ p: [0.18 * sx, 1.52, 0], r: 0.075, c: C.habit }, { p: [0.23 * sx, 1.3, 0], r: 0.075, c: C.habit }, { p: [0.255 * sx, 1.1, 0], r: 0.085, c: C.habit }, { p: [0.285 * sx, 0.86, -0.02], r: [0.12, 0.13], c: C.dark }], { segs: 8 }), ['chest', 'arm' + sd, 'fore' + sd]);
    for (const [x, z] of [[0, -0.13], [0.09, -0.06], [-0.09, -0.06]]) R.add(spike([0.285 * sx + x, 0.88, z], [0.285 * sx + x * 1.3, 0.55, z * 1.6], 0.05, C.dark, 3), ['fore' + sd]);
    R.add(tube([{ p: [0.27 * sx, 0.98, 0], r: 0.03, c: C.skin }, { p: [0.285 * sx, 0.78, 0], r: 0.028, c: C.skin }], { segs: 5 }), ['fore' + sd, 'hand' + sd]);
    R.add(ellipsoid([0.287 * sx, 0.74, 0.01], [0.038, 0.055, 0.03], C.skin, { w: 6, h: 5 }), 'hand' + sd);
    for (let i = -1.5; i <= 1.5; i++) R.add(spike([0.287 * sx + i * 0.02, 0.71, 0.015], [0.292 * sx + i * 0.034, 0.5, 0.05], 0.014, C.skin, 4), 'hand' + sd);
  }
  R.add(tube([{ p: [0.09, 1.44, 0.15], r: 0.01, c: C.gold }, { p: [0, 1.2, 0.17], r: 0.01, c: C.gold }, { p: [-0.09, 1.44, 0.15], r: 0.01, c: C.gold }], { segs: 4 }), ['chest', 'spine']);
  R.prop('spine', (g) => { box(g, 0.035, 0.17, 0.03, C.gold, 0, 1.12, 0.18, { glow: 1.3 }); box(g, 0.1, 0.035, 0.03, C.gold, 0, 1.15, 0.18, { glow: 1.3 }); });
  // the abbess: a crown of thorns, alight
  R.prop('head', (g) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      box(g, 0.1, 0.022, 0.022, C.gold, Math.sin(a) * 0.19, 2.06 + (i % 2) * 0.02, Math.cos(a) * 0.19 - 0.04, { ry: a, glow: 1.9 });
      box(g, 0.02, i % 3 ? 0.08 : 0.16, 0.02, C.gold, Math.sin(a) * 0.2, 2.1 + (i % 3 ? 0 : 0.04), Math.cos(a) * 0.2 - 0.04, { glow: 1.9 });
    }
  }, 'halo');
  return R.build();
}

// ------------------------------------------------------------------ mind
const solid = (e) => e.shape > 0 || e.lit || e.stun > 0 || e.broken > 0 || e.frozen > 0;

function litAt(e) {
  const G = kit.G;
  if (G.hazards?.poolAt(e.pos, 'holy')) return true;
  for (const s of G.quests?.sites || []) if (s.kind === 'bonfire' && s.state === 'done' && Math.hypot(s.x - e.pos.x, s.z - e.pos.z) < LIGHT) return true;
  return false;
}

const WRAITH = {
  model: () => 'wraith', title: L('Aparição', 'Wraith'), hp: 6, speed: 5.6, dmg: 18, range: 2.3, windup: 0.6, blood: 0x9ad8ff, souls: 4,
  fly: 0.45, center: 1.1, radius: 0.45, burns: true, ownDeath: true, loot: 0.3,
  tip: L('✧ Aparição: só dá para feri-la quando ataca — ou à luz de uma fogueira ou em solo sagrado.', '✧ Wraith: it can only be hurt as it strikes — or by the light of a bonfire or on holy ground.'),
  onSpawn(e) { Object.assign(e, { shape: 0.8, lit: false, litT: 0, alpha: 1, cd: rnd(0.8, 1.8), dirgeCd: 5, orbit: rnd(5, 7) }); },

  onHit(e, info, en) {
    if (solid(e)) { e.shape = Math.max(e.shape, HURT); if (e.lit) info.dmg *= 1.2; return; }
    if (info.by === 'art') { info.dmg *= 0.6; e.shape = 2.2; return; } // an Arte tears the mist together
    en.fx.burst(e.pos.clone().setY(centerY(e)), 0x90b0e0, 8, { speed: 2, up: 1, gravity: 0, life: 0.6, size: 0.2 });
    sfx.ghost?.(e.pos);
    say(e, L('ATRAVESSOU', 'PASSED THROUGH'), 0x9ab8e8);
    return false;
  },

  tick(e, dt, en) {
    if (e.dying) return;
    if (e.shape > 0) e.shape -= dt;
    if ((e.litT -= dt) <= 0) {
      e.litT = 0.2;
      const was = e.lit;
      e.lit = litAt(e);
      if (e.lit && !was) say(e, L('MATERIALIZADA', 'MADE FLESH'), 0xffe0a0);
    }
    if (e.lit && Math.random() < 0.25) en.fx.burst(e.pos.clone().setY(e.pos.y + rnd(0.3, 1.8)), 0xffd890, 1, { speed: 0.5, up: 1.5, gravity: 0, life: 0.5, size: 0.12 });
    const d = Math.hypot(en.playerRef.pos.x - e.pos.x, en.playerRef.pos.z - e.pos.z);
    e.alpha = damp(e.alpha, solid(e) ? 1 : d < 5 ? 0.3 : 0.2, solid(e) ? 14 : 3.5, dt);
    fade(e, e.alpha);
  },

  think(e, dt, c) {
    const { en, player, dist } = c, M = e.move, ux = c.dx / dist, uz = c.dz / dist;
    e.dirgeCd -= dt;
    if (M) M.t += dt;
    if (M?.id === 'reap') {
      e.shape = Math.max(e.shape, 0.15);
      if (M.t < M.tell) {
        // takes shape while it closes in, arms up; the last stretch is a rush along the line it chose
        if (M.t < M.tell - 0.16) M.dir = Math.atan2(c.dx, c.dz);
        still(e, c, M.dir);
        const rush = M.t >= M.tell - 0.16;
        c.mx = Math.sin(M.dir); c.mz = Math.cos(M.dir);
        c.speed = rush ? 13 : dist > 3.6 ? Math.min(9, (dist - 3.4) / Math.max(0.1, M.tell - 0.16 - M.t)) : 0.4;
        return true;
      }
      if (!M.hit) {
        M.hit = true;
        sfx.reap?.(e.pos);
        en.fx.burst(e.pos.clone().setY(centerY(e)), 0xc0e8ff, 12, { speed: 5, up: 1, gravity: 0, life: 0.35, size: 0.13 });
        en.strike(e, player, dist < 2.3, dist < 4.4);
        e.shape = REAP.rest;
      }
      if (M.t >= M.dur) { e.move = null; e.cd = rnd(1.2, 2.4); }
      return still(e, c, M.dir);
    }
    if (M?.id === 'dirge') {
      e.shape = Math.max(e.shape, 0.4);
      if (M.t >= M.tell && M.n < 3 && M.t >= M.tell + M.n * 0.22) {
        const a = e.facing + (M.n - 1) * 1.1, from = e.pos.clone().setY(e.pos.y + 2.1 * e.m.root.scale.y);
        from.x += Math.sin(a) * 0.7; from.z += Math.cos(a) * 0.7;
        en.shoot(e, { from, speed: 7.5, color: 0x80d0ff, dmg: 0.7, homing: 1.7, life: 5 });
        sfx.hexShot?.(from);
        M.n++;
      }
      if (M.t >= M.dur) { e.move = null; e.cd = 1; }
      return still(e, c, Math.atan2(c.dx, c.dz));
    }
    e.cd -= dt;
    if (player.dead) { c.mx = -ux; c.mz = -uz; c.speed = 1.5; return true; }
    if (e.name && e.dirgeCd <= 0 && c.free && dist < 16 && dist > 4) {
      e.dirgeCd = rnd(8, 11);
      en.begin(e, 'dirge', DIRGE.dur, DIRGE.tell).n = 0;
      return still(e, c, Math.atan2(c.dx, c.dz));
    }
    if (e.cd <= 0 && c.free && dist < 9.5) {
      en.begin(e, 'reap', REAP.dur, REAP.tell).dir = Math.atan2(c.dx, c.dz);
      return still(e, c, e.move.dir);
    }
    // drifts around the hunter, in and out of the fog
    const ring = e.orbit + Math.sin(c.time * 0.7 + e.phase) * 1.6, r = dist > 15 ? 1 : (dist - ring) / 3, side = e.side * (Math.sin(c.time * 0.31 + e.phase) > -0.5 ? 1 : -1);
    const q = Math.max(-1, Math.min(1, r));
    c.mx = ux * q - uz * side * 0.8;
    c.mz = uz * q + ux * side * 0.8;
    c.speed = e.T.speed * e.speedMul * (dist > 18 ? 1.7 : e.shape > 0 && !e.lit ? 1.25 : 0.75);
    c.waiting = !c.free;
    return true;
  },
  onDie(e) { fade(e, 1); },
};

// ------------------------------------------------------------------ body
const W_WIND = { 'armL.x': -2.5, 'armL.z': 0.75, 'foreL.x': -0.5, 'handL.x': -0.4, 'armR.x': -2.5, 'armR.z': -0.75, 'foreR.x': -0.5, 'handR.x': -0.4, 'spine.x': -0.25, 'chest.x': -0.12, 'neck.x': 0.15, 'head.x': 0.2, 'spin.x': -0.05, 'spin.py': 0.22 };
const W_REAP = { 'armL.x': -0.7, 'armL.z': -0.25, 'foreL.x': -0.25, 'handL.x': 0.3, 'armR.x': -0.7, 'armR.z': 0.25, 'foreR.x': -0.25, 'handR.x': 0.3, 'spine.x': 0.6, 'chest.x': 0.2, 'neck.x': -0.35, 'head.x': 0, 'spin.x': 0.4, 'spin.py': -0.05 };
const W_REST = { 'armL.x': -0.25, 'armL.z': 0.2, 'foreL.x': -0.3, 'handL.x': 0.2, 'armR.x': -0.25, 'armR.z': -0.2, 'foreR.x': -0.3, 'handR.x': 0.2, 'spine.x': 0.5, 'chest.x': 0.15, 'neck.x': 0, 'head.x': 0.35, 'spin.x': 0.1, 'spin.py': 0 };
// keyed in seconds
const W_ATK = clip([[0, W_REST], [0.32, W_WIND, E.out], [REAP.tell - 0.1, { ...W_WIND, 'spine.x': -0.35, 'armL.x': -2.75, 'armR.x': -2.75 }], [REAP.tell + 0.05, W_REAP, E.whip], [REAP.tell + 0.3, W_REAP], [REAP.dur, W_REST]]);
const W_SING = pose({ 'armL.x': -1.0, 'armL.z': 1.5, 'foreL.x': -0.5, 'handL.x': -0.5, 'armR.x': -1.0, 'armR.z': -1.5, 'foreR.x': -0.5, 'handR.x': -0.5, 'spine.x': -0.25, 'neck.x': -0.35, 'head.x': -0.35, 'spin.py': 0.35 });

function wraithAnim(e, a, q, s, dt, time) {
  const t = time + e.phase;
  if (e.m.halo) e.m.halo.visible = !!e.name;
  s.flat = 0;
  q.spin.ky = 1;
  if (s.act === 'die') {
    // drawn upward and torn thin
    q.spin.py = s.k * s.k * 2.2; q.spin.sy = 0.9 * s.k; q.spin.z = Math.sin(e.dying * 30) * 0.06;
    q.armL.x = q.armR.x = -2.8 * smooth(0, 0.3, s.k); q.armL.z = 0.4; q.armR.z = -0.4; q.head.x = -0.8 * smooth(0, 0.3, s.k);
    fade(e, 1 - s.k * 1.2);
    return;
  }
  q.legL.x += 0.15 * Math.sin(t * 1.5) + 0.25; q.legR.x += 0.15 * Math.sin(t * 1.5 + 1) + 0.25;
  if (s.act === 'reap') {
    sample(W_ATK, e.move.t, q);
    const tr = e.move.t < REAP.tell ? Math.sin(time * 50) * 0.03 : 0;
    q.armL.z += tr; q.armR.z -= tr;
    return;
  }
  q.armL.x += -0.55 + 0.16 * Math.sin(t * 1.1); q.armL.z += 0.18; q.foreL.x += -0.7 + 0.15 * Math.sin(t * 1.6); q.handL.x += 0.7;
  q.armR.x += -0.55 + 0.16 * Math.sin(t * 1.1 + 1); q.armR.z -= 0.18; q.foreR.x += -0.7 + 0.15 * Math.sin(t * 1.6 + 1); q.handR.x += 0.7;
  q.head.z += 0.22 * Math.sin(t * 0.6); q.head.x += 0.15;
  q.spine.z += 0.05 * Math.sin(t * 0.9);
  q.spin.x += 0.12 + Math.max(-0.15, Math.min(0.4, s.lz * 0.05));
  q.spin.z += -s.lx * 0.03;
  q.spin.py += 0.08 * Math.sin(t * 1.8);
  if (s.act === 'dirge') {
    const w = smooth(0, 0.25, s.k) * (1 - smooth(0.88, 1, s.k));
    for (const [b, ax, v] of W_SING) q[b][ax] += (v - q[b][ax]) * w;
    q.head.y += Math.sin(time * 40) * 0.04 * w;
  }
}

const VOICE = {
  die: (o, t) => { const { voice, hiss } = synth; voice(o, t, [520, 700, 1100, 1500], 1.6, 0.45, 'u', { v2: 'i', vib: 0.05, wave: 'triangle', a: 0.1, shift: 1.2 }); hiss(o, t + 0.3, 1.2, 0.2); },
  attack: (o, t) => { const { voice, noise } = synth; voice(o, t, [300, 620, 540], 0.75, 0.5, 'o', { v2: 'a', vib: 0.05, a: 0.25, shift: 1.15 }); noise(o, t, 'bandpass', 700, 2400, 0.75, 0.35, 3, 0.4); },
  // a choir of one, far away
  idle: (o, t) => { const { voice, hz } = synth; for (const [m, d] of [[69, 0], [68, 0.8], [64, 1.6]]) voice(o, t + d, [hz(m), hz(m) * 0.99], 1.2, 0.25, 'u', { v2: 'o', vib: 0.02, wave: 'triangle', a: 0.4, shift: 1.15 }); },
};

export function registerWraith() {
  registerCreature('wraith', WRAITH, { models: { wraith: buildWraith }, anim: wraithAnim, voice: VOICE });
  registerSfx({
    ghost(t, pos) { if (!synth.free('ghost', 0.2)) return; const o = synth.out(pos, 0.5); synth.noise(o, t, 'bandpass', 1800, 500, 0.4, 0.35, 4, 0.03); synth.osc(o, t, 'sine', 900, 500, 0.35, 0.08, 0.03); },
    reap(t, pos) { const o = synth.out(pos, 0.3); synth.noise(o, t, 'bandpass', 500, 3000, 0.26, 0.8, 1.6, 0.03); synth.osc(o, t, 'sine', 240, 70, 0.3, 0.3, 0.01); },
  });
  registerPack({ id: 'haunt', of: ['wraith', 'wraith'], how: 'mist', w: 1.5, text: L('Um coro sem corpos... espere que tomem forma.', 'A choir without bodies... wait until they take shape.') });
}
