// The gargoyle. It sits in stone, where blades only strike sparks, until someone comes near (or hits it). Then it takes
// to the air and circles out of the sword's reach, and dives on a circle that follows the hunter and holds still an
// instant before the crash. A dive that finds the hunter soon carries it back up; one that misses leaves its claws
// stuck in the ground: that is the moment to strike. It fights on foot for a while before it can take off again.
import { registerCreature, centerY } from '../enemies.js';
import { registerPack } from '../spawner.js';
import { SKIN_MAT, Rig, tube, ellipsoid, spike, eyes, wings, humanBones, humanBody } from '../characters.js';
import { pose, add } from '../creatureanim.js';
import { clip, sample, stride, E, clamp01, damp, smooth } from '../anim.js';
import { groundAt } from '../world.js';
import { sfx, synth, registerSfx } from '../audio.js';
import { L } from '../i18n.js';
import { kit, say, still, rnd } from './kit.js';

const WAKE = 0.95, NEAR = 9.5; // seconds of cracking stone; how near is too near
const DIVE = { dur: 1.05, tell: 1.0, drop: 0.6, r: 2.7 }; // the circle is drawn at once, it falls from `drop` on
const STUCK = 2.7, FOOT = [3.5, 5], ALT = 4.7;

function buildGargoyle() {
  const C = { stone: 0x827e94, dark: 0x5a5668, light: 0xa29eb0, wing: 0x625c78, claw: 0x2e2a36, eye: 0xffa020 };
  const R = new Rig();
  humanBones(R, { arm: 1.2 });
  R.bone('tail', 'hips', [0, 0.95, -0.14]).bone('tail2', 'tail', [0, 0.7, -0.5], [0, 0.6, -0.95]);
  wings(R, 'L', C.wing, C.dark, 1.25);
  wings(R, 'R', C.wing, C.dark, 1.25);
  humanBody(R, { skin: C.stone, top: C.stone, pants: C.dark, boot: C.stone, bootHigh: true, sleeve: C.stone, collar: C.dark, belt: C.dark, mouth: 0x241c28 }, { arm: 1.2, w: 1.35 });
  // chest plates, heavy shoulders and brow, horns, a snout with tusks
  for (const [y, w] of [[1.42, 0.13], [1.28, 0.115], [1.16, 0.1]]) for (const sx of [1, -1]) R.add(ellipsoid([0.075 * sx, y, 0.135], [w * 0.6, 0.06, 0.05], C.light, { w: 7, h: 5 }), ['chest', 'spine']);
  R.add(ellipsoid([0, 1.8, 0.105], [0.075, 0.055, 0.09], C.light, { w: 8, h: 6 }), 'head');
  R.add(tube([{ p: [0.1, 1.86, 0.08], r: [0.028, 0.03], c: C.dark }, { p: [0, 1.845, 0.125], r: [0.032, 0.035], c: C.dark }, { p: [-0.1, 1.86, 0.08], r: [0.028, 0.03], c: C.dark }], { segs: 6 }), 'head');
  eyes(R, C.eye, true, 1.825, 0.052, 0.024);
  for (const sx of [1, -1]) {
    const sd = sx > 0 ? 'L' : 'R';
    R.add(tube([{ p: [0.07 * sx, 1.88, 0], r: 0.042, c: C.dark }, { p: [0.15 * sx, 1.98, -0.05], r: 0.032, c: C.dark }, { p: [0.17 * sx, 2.1, 0.0], r: 0.018, c: C.light }, { p: [0.14 * sx, 2.19, 0.05], r: 0.003, c: C.light }], { segs: 6 }), 'head');
    R.add(spike([0.09 * sx, 1.81, -0.02], [0.23 * sx, 1.9, -0.1], 0.045, C.stone, 5), 'head');
    R.add(spike([0.04 * sx, 1.765, 0.17], [0.046 * sx, 1.84, 0.185], 0.013, 0xe8e0d0, 4), 'head');
    R.add(ellipsoid([0.23 * sx, 1.54, 0], [0.12, 0.085, 0.11], C.light, { w: 8, h: 6 }), ['chest', 'arm' + sd]);
    R.add(spike([0.25 * sx, 1.6, -0.02], [0.33 * sx, 1.74, -0.05], 0.04, C.dark, 4), ['chest', 'arm' + sd]);
    for (let i = -1; i <= 1; i++) {
      R.add(spike([0.285 * sx + i * 0.03, 0.75, 0.03], [0.29 * sx + i * 0.042, 0.61, 0.08], 0.018, C.claw, 4), 'hand' + sd);
      R.add(spike([0.12 * sx + i * 0.04, 0.04, 0.15], [0.12 * sx + i * 0.055, 0.015, 0.27], 0.02, C.claw, 4), 'foot' + sd);
    }
  }
  R.add(tube([
    { p: [0, 0.96, -0.12], r: 0.075, c: C.stone }, { p: [0, 0.7, -0.5], r: 0.05, c: C.stone }, { p: [0, 0.62, -0.85], r: 0.03, c: C.dark }, { p: [0, 0.63, -0.9], r: [0.09, 0.03], c: C.light }, { p: [0, 0.6, -1.08], r: 0.004, c: C.light },
  ], { segs: 7 }), ['hips', 'tail', 'tail2']);
  return R.build();
}

// eyes dark and nothing glowing while it sleeps
function petrify(e, on) {
  if (e.stony === on) return;
  e.stony = on;
  for (const m of e.m.meshes) {
    const flesh = (m.userData.flesh ??= m.userData.orig);
    m.userData.orig = on && Array.isArray(flesh) ? flesh.map(() => SKIN_MAT) : flesh;
  }
}

const dust = (en, e, n, y = 0.2) => en.fx.burst(e.pos.clone().setY(e.pos.y + y), 0x9a94a4, n, { speed: 5, up: 3, life: 0.8, size: 0.2, spread: 0.6 });

// ------------------------------------------------------------------ mind
const go = (e, st, t = 0) => { e.st = st; e.stT = t; };

const GARGOYLE = {
  model: () => 'gargoyle', title: L('Gárgula', 'Gargoyle'), hp: 9, speed: 5.4, dmg: 21, range: 2.2, windup: 0.42, blood: 0x9a94a4, souls: 5,
  radius: 0.65, scale: 1.18, tough: true, poise: 9, wings: true, ownDeath: true, gait: 1.4, turn: 6, loot: 0.35,
  tip: L('▲ Gárgula: saia do círculo no último instante. Se ela errar, fica presa no chão — ataque!', '▲ Gargoyle: leave the circle at the last instant. If it misses it is stuck in the ground — strike!'),
  onSpawn(e, en, o) {
    Object.assign(e, { alt: 0, asleep: 0, diveCd: rnd(1, 2) });
    if (o?.arrive === 'sky') { go(e, 'fly', 0); e.alt = e.leapY = 14; e.aloft = true; } else { go(e, 'stone'); petrify(e, true); }
  },

  onHit(e, info, en) {
    if (e.st === 'stone' || e.st === 'wake') {
      info.dmg *= /heavy|plunge|art|blast/.test(info.by) ? 0.3 : 0.08;
      en.fx.burst(e.pos.clone().setY(centerY(e)), 0xffe0a0, 8, { speed: 6, up: 2, life: 0.25, size: 0.08 });
      sfx.clang?.(e.pos);
      say(e, L('PEDRA', 'STONE'), 0xb8b4c4);
      if (e.st === 'stone') wake(e, en);
    } else if (e.st === 'stuck') info.dmg *= 1.4;
  },
  onDie(e, en) { petrify(e, true); dust(en, e, 30, 1); sfx.crumble?.(e.pos); e.aloft = false; },

  think(e, dt, c) {
    const { en, player, dist } = c, look = Math.atan2(c.dx, c.dz);
    let M = e.move;
    if (M) M.t += dt;
    e.stT -= dt;
    e.diveCd -= dt;
    // knocked out of the air (a broken poise, ice): it goes on from wherever it fell to
    e.alt = Math.min(e.alt, (e.leapY || 0) + 9 * dt + 0.05);

    switch (e.st) {
      case 'stone':
        if (dist < NEAR && !player.dead) wake(e, en);
        // one that nobody set on a perch does not wait forever
        else if (!e.keep && !e.name && (e.asleep += dt) > 16) wake(e, en);
        return still(e, c);
      case 'wake':
        if (Math.random() < dt * 20) dust(en, e, 2, rnd(0.4, 2));
        if (!M || M.t >= WAKE) { petrify(e, false); e.move = null; go(e, 'rise'); sfx.wings?.(e.pos); dust(en, e, 24, 1); }
        return still(e, c, look);
      case 'rise':
        e.aloft = true;
        e.leapY = e.alt = damp(e.alt, ALT, 3, dt) + dt * 1.5;
        if (e.alt > ALT * 0.85) go(e, 'fly');
        c.mx = -c.dx; c.mz = -c.dz; c.speed = dist < 7 ? 5 : 0; c.face = look;
        return true;
      case 'fly': {
        if (e.alt < 0.5) { go(e, 'foot', 1.5); e.aloft = false; return still(e, c, look); }
        e.leapY = e.alt = damp(e.alt, ALT + Math.sin(c.time * 1.7 + e.phase) * 0.35, 2.5, dt);
        const r = Math.max(-1, Math.min(1, (dist - 7) / 3));
        c.mx = (c.dx / dist) * r - (c.dz / dist) * e.side;
        c.mz = (c.dz / dist) * r + (c.dx / dist) * e.side;
        c.speed = dist > 16 ? 11 : 6.5;
        c.face = dist > 12 ? null : look;
        if (e.diveCd <= 0 && c.free && dist < 13 && !player.dead) dive(e, en, player);
        return true;
      }
      case 'dive': {
        if (!M) { go(e, 'foot', 1); e.aloft = e.alt > 0.5; return still(e, c, look); }
        const w = M.warn;
        if (M.t < DIVE.drop) {
          e.leapY = e.alt = damp(e.alt, ALT + 1.6, 4, dt);
          c.mx = c.dx; c.mz = c.dz; c.speed = dist > 5 ? 9 : 0; c.face = look;
          M.x = e.pos.x; M.z = e.pos.z; M.y = e.alt;
          return true;
        }
        const k = clamp01((M.t - DIVE.drop) / (DIVE.tell - DIVE.drop)), n = k * k;
        const tx = w.x - Math.sin(e.facing) * 0.6, tz = w.z - Math.cos(e.facing) * 0.6;
        e.pos.x = M.x + (tx - M.x) * n;
        e.pos.z = M.z + (tz - M.z) * n;
        e.leapY = e.alt = M.y * (1 - k * k * k);
        if (k >= 1) crash(e, en, player, w);
        return still(e, c, k < 0.15 ? Math.atan2(w.x - e.pos.x, w.z - e.pos.z) : e.facing);
      }
      case 'stuck':
        e.leapY = e.alt = 0;
        if (!M || M.t >= M.dur) { e.move = null; go(e, 'foot', rnd(...FOOT)); e.cd = 0.3; }
        return still(e, c);
      default: // on foot: like any other, until its wings carry it again
        e.aloft = false;
        if (e.atk < 0 && e.stT <= 0 && !player.dead) { go(e, 'rise'); e.diveCd = rnd(1.2, 2.6); sfx.wings?.(e.pos); dust(en, e, 12); return still(e, c, look); }
        return false;
    }
  },
};

function wake(e, en) {
  go(e, 'wake');
  e.move = { id: 'wake', t: 0, dur: WAKE, tell: 0 };
  sfx.crack?.(e.pos);
  dust(en, e, 12, 1.2);
}

function dive(e, en, player) {
  go(e, 'dive');
  const m = en.begin(e, 'dive', DIVE.dur, DIVE.tell);
  m.warn = kit.G.hazards.warn({ x: player.pos.x, z: player.pos.z, r: DIVE.r, t: DIVE.tell, owner: e, follow: player, lock: DIVE.tell - DIVE.drop + 0.02, color: 0xff6020 });
}

function crash(e, en, player, w) {
  const at = e.pos.clone().setY(groundAt(w.x, w.z)), d = Math.hypot(player.pos.x - w.x, player.pos.z - w.z), level = Math.abs(player.pos.y - at.y) < 2.4;
  Object.assign(e, { alt: 0, leapY: 0, aloft: false, move: null, diveCd: rnd(2, 3.5) });
  en.fx.ring(at, 0xc8c0d0, DIVE.r, 0.4);
  dust(en, e, 34, 0.1);
  en.fx.shake += Math.max(0, 0.8 - d * 0.05);
  sfx.blast?.(at);
  if (en.strike(e, player, d < DIVE.r && level, d < DIVE.r + 1.6 && level) === 'hit') {
    // on its feet over its prey for a moment, then up again
    go(e, 'foot', 1.6);
    e.cd = Math.max(e.cd || 0, 0.7);
    return;
  }
  go(e, 'stuck');
  e.move = { id: 'stuck', t: 0, dur: STUCK, tell: 0 };
  say(e, L('PRESA!', 'STUCK!'), 0xffc080, 0);
}

// ------------------------------------------------------------------ body
// folded like a bat's: the arm of the wing up along the back, the hand of it hanging down
const fold = (w = 1) => ({ 'wingL.y': 1.05 * w, 'wingL.z': 0.75 * w, 'wingL2.y': 0.1 * w, 'wingL2.z': -2.2 * w, 'wingR.y': -1.05 * w, 'wingR.z': -0.75 * w, 'wingR2.y': -0.1 * w, 'wingR2.z': 2.2 * w });
const G_SIT = pose({
  'hips.py': -0.52, 'legL.x': -1.35, 'shinL.x': 1.95, 'footL.x': -0.55, 'legL.z': 0.45, 'legR.x': -1.35, 'shinR.x': 1.95, 'footR.x': -0.55, 'legR.z': -0.45,
  'spine.x': 0.55, 'chest.x': 0.25, 'neck.x': -0.35, 'head.x': 0.1, 'armL.x': -0.75, 'armL.z': -0.12, 'foreL.x': -0.25, 'armR.x': -0.75, 'armR.z': 0.12, 'foreR.x': -0.25, ...fold(1),
});
const G_FOOT = {
  'hips.py': -0.12, 'legL.x': -0.25, 'shinL.x': 0.5, 'legR.x': -0.1, 'shinR.x': 0.5, 'spine.x': 0.4, 'chest.x': 0.12, 'neck.x': -0.4, 'head.x': 0,
  'armL.x': -0.55, 'armL.z': 0.42, 'foreL.x': -0.75, 'handL.x': -0.2, 'armR.x': -0.55, 'armR.z': -0.42, 'foreR.x': -0.75, 'handR.x': -0.2, 'spin.x': 0, ...fold(0.7),
};
const G_WIND = { ...G_FOOT, 'armL.x': -2.4, 'armL.z': 0.8, 'foreL.x': -0.9, 'armR.x': -2.4, 'armR.z': -0.8, 'foreR.x': -0.9, 'spine.x': -0.1, 'neck.x': -0.1, 'hips.py': -0.05, 'wingL.y': 0, 'wingL.z': 0.7, 'wingL2.y': 0, 'wingL2.z': 0.1, 'wingR.y': 0, 'wingR.z': -0.7, 'wingR2.y': 0, 'wingR2.z': -0.1 };
const G_RAKE = { ...G_WIND, 'armL.x': -0.6, 'armL.z': -0.15, 'foreL.x': -0.2, 'armR.x': -0.6, 'armR.z': 0.15, 'foreR.x': -0.2, 'spine.x': 0.8, 'neck.x': -0.6, 'hips.py': -0.2, 'legL.x': -0.6, 'shinL.x': 0.7, 'legR.x': 0.3, 'wingL.z': 0.2, 'wingR.z': -0.2, 'spin.x': 0.1 };
const G_ATK = clip([[0, G_WIND], [0.8, G_WIND], [1, { ...G_WIND, 'spine.x': -0.2 }], [1.12, G_RAKE, E.whip], [1.5, G_RAKE], [2, G_FOOT]]);
const G_FOOT_P = pose(G_FOOT);
const G_HANG = pose({ 'spin.x': 0.35, 'legL.x': 0.35, 'shinL.x': 0.9, 'legR.x': 0.15, 'shinR.x': 1.1, 'footL.x': 0.6, 'footR.x': 0.6, 'armL.x': -0.7, 'armL.z': 0.5, 'foreL.x': -0.9, 'armR.x': -0.7, 'armR.z': -0.5, 'foreR.x': -0.9, 'neck.x': -0.3, 'head.x': 0.25, 'spine.x': 0.1 });
const G_DROP = pose({ 'spin.x': 1.75, 'spin.ky': 1, 'armL.x': -2.9, 'armL.z': 0.12, 'armR.x': -2.9, 'armR.z': -0.12, 'handL.x': -0.4, 'handR.x': -0.4, 'neck.x': -0.9, 'legL.x': 0.2, 'legR.x': 0.1, 'shinL.x': 0.2, 'footL.x': 0.8, 'footR.x': 0.8, ...fold(0.75) });
const G_STUCK = pose({
  'hips.py': -0.42, 'legL.x': -1.0, 'shinL.x': 1.6, 'legR.x': -0.5, 'shinR.x': 1.5, 'spine.x': 1.05, 'chest.x': 0.4, 'neck.x': -0.8, 'head.x': -0.2,
  'armL.x': -1.35, 'armL.z': 0.25, 'foreL.x': 0, 'armR.x': -1.35, 'armR.z': -0.25, 'foreR.x': 0, 'wingL.z': -0.35, 'wingL.y': 0.2, 'wingL2.z': -0.4, 'wingR.z': 0.35, 'wingR.y': -0.2, 'wingR2.z': 0.4,
});
const flap = (x) => Math.sin(x) - 0.3 * Math.sin(2 * x);

function gargoyleAnim(e, a, q, s, dt, time) {
  if (s.act === 'die') {
    // turns back to stone and falls to pieces
    add(q, G_SIT, smooth(0, 0.18, s.k));
    const w = smooth(0.28, 0.75, s.k);
    q.spin.sy = -0.75 * w; q.spin.z = 0.35 * w; q.spin.x = 0.2 * w;
    return;
  }
  const st = e.st;
  if (st === 'stone' || st === 'wake') {
    add(q, G_SIT);
    if (st === 'wake') {
      const k = s.k, tr = Math.sin(time * 70) * 0.05 * k;
      q.spine.z += tr; q.head.y += tr * 3; q.neck.x -= 0.5 * k; q.spine.x -= 0.3 * k;
      q.wingL.z -= tr * 3; q.wingR.z += tr * 3;
    }
    return;
  }
  if (s.act === 'stuck') {
    add(q, G_STUCK);
    const pull = Math.max(0, Math.sin(e.move.t * 9)) * smooth(0.5, 1.2, e.move.t); // tugging at its claws
    q.hips.pz -= 0.12 * pull; q.spine.x -= 0.25 * pull; q.head.z += Math.sin(time * 6) * 0.15;
    q.wingL.z += 0.4 * pull; q.wingR.z -= 0.4 * pull;
    return;
  }
  if (e.aloft) {
    s.flat = 0;
    if (s.act === 'dive' && e.move.t > DIVE.drop - 0.05) { add(q, G_DROP); q.spin.z += Math.sin(time * 30) * 0.05; return; }
    a.wph += dt * (st === 'rise' ? 15 : s.act === 'dive' ? 13 : 8.5);
    const f = flap(a.wph), f2 = flap(a.wph - 0.9), big = st === 'rise' ? 1.15 : 0.85;
    add(q, G_HANG);
    q.spin.ky = 1.1;
    q.wingL.z += 0.2 + big * f; q.wingL2.z += 0.55 * f2; q.wingR.z -= 0.2 + big * f; q.wingR2.z -= 0.55 * f2;
    q.spin.py -= 0.12 * Math.cos(a.wph);
    q.spin.z += a.bank * 2.5;
    if (s.act === 'dive') { const w = smooth(0, 0.4, e.move.t); q.spin.x -= 0.55 * w; q.armL.x -= 1.5 * w; q.armR.x -= 1.5 * w; q.armL.z += 0.4 * w; q.armR.z -= 0.4 * w; }
    return;
  }
  if (s.act === 'atk') { sample(G_ATK, s.u, q); return; }
  const amt = clamp01(s.sp / 5), ph = a.ph, sn = Math.sin(ph);
  stride(q, 'L', ph, 0.55 * amt, 0.8 * amt, s.dx, s.dz);
  stride(q, 'R', ph + Math.PI, 0.55 * amt, 0.8 * amt, s.dx, s.dz);
  add(q, G_FOOT_P);
  q.spine.z += 0.12 * sn * amt; q.hips.py += 0.06 * Math.abs(sn) * amt;
  q.armL.x += 0.35 * sn * amt; q.armR.x -= 0.35 * sn * amt;
  q.wingL.z += 0.06 * Math.sin(time * 2); q.wingR.z -= 0.06 * Math.sin(time * 2);
}

const grind = (o, t, dur, peak, f = 320) => { const { noise, osc } = synth; noise(o, t, 'bandpass', f, f * 0.6, dur, peak, 2.5, dur * 0.3); for (let i = 0; i < 6; i++) { noise(o, t + Math.random() * dur, 'bandpass', 1400, 500, 0.06, peak * 0.8, 2, 0.001); osc(o, t + Math.random() * dur, 'triangle', 190, 80, 0.07, peak * 0.6, 0.001); } };
const VOICE = {
  die: (o, t) => { grind(o, t, 1.1, 0.7, 260); synth.voice(o, t, [120, 90, 45], 0.9, 0.6, 'o', { rough: 0.5, shift: 0.8 }); },
  attack: (o, t) => { synth.voice(o, t, [240, 420, 330], 0.6, 0.7, 'a', { v2: 'e', rough: 0.5, shift: 0.95, a: 0.08 }); },
  idle: (o, t) => { grind(o, t, 0.7, 0.3); synth.voice(o, t + 0.2, [80, 95, 70], 1, 0.4, 'o', { rough: 0.6, shift: 0.8, a: 0.2 }); },
};

export function registerGargoyle() {
  registerCreature('gargoyle', GARGOYLE, { models: { gargoyle: buildGargoyle }, anim: gargoyleAnim, voice: VOICE });
  registerSfx({
    crack(t, pos) { grind(synth.out(pos, 0.35), t, 0.95, 0.9, 380); },
    crumble(t, pos) { const o = synth.out(pos, 0.3); grind(o, t, 0.8, 0.8, 300); synth.osc(o, t, 'sine', 90, 35, 0.5, 0.6, 0.003); },
    wings(t, pos) { const o = synth.out(pos, 0.2); for (let i = 0; i < 3; i++) synth.noise(o, t + i * 0.3, 'lowpass', 900, 160, 0.26, 0.7 - i * 0.15, 1, 0.07); },
  });
  registerPack({ id: 'watch', of: ['gargoyle', 'gargoyle'], how: 'sky', w: 1.6, sound: 'wings', text: L('Asas de pedra sobre você: saia dos círculos!', 'Wings of stone above you: get out of the circles!') });
}
