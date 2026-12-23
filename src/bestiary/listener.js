// The listener: a strigoi with no eyes and very large ears. It wanders, sniffs and clicks, and knows nothing of the
// hunter but the noise: running, fighting, dodging and landing carry far, a walk only a few steps, standing still is
// silent (G.noise in kit.js; anything can make noise, a thrown bottle too, to send it somewhere else). It first pricks
// its ears, then runs to where the noise was and tears apart whatever it finds there. A blow it never heard coming
// hurts it twice as much, and a really loud noise next to it stuns it.
// For the quests: e.mode is 'calm' | 'alert' | 'hunt'; the bus event 'heard' { e, x, z } says it went hunting; with
// e.keep it stays around e.home ({ x, z, r }).
import { registerCreature } from '../enemies.js';
import { Rig, tube, ellipsoid, spike, membrane, humanBones } from '../characters.js';
import { pose, add } from '../creatureanim.js';
import { clip, sample, stride, E, clamp01, damp, smooth } from '../anim.js';
import { sfx, synth, registerSfx } from '../audio.js';
import { L } from '../i18n.js';
import { kit, say, still, goTo, rnd } from './kit.js';

const MAUL = { dur: 1.2, tell: 0.5, reach: 2.9 };
const TOUCH = 1.55; // this close it feels the hunter's breath
const ALERT = 1.5, SEARCH = 2.6;
const DEAFEN = { r: 24, d: 7 }; // a noise this loud, this near, is more than it can bear

function buildListener() {
  const C = { skin: 0xb4aa9c, dark: 0x6e5a5e, bone: 0xece0c4, ear: 0x94807c, inner: 0x4c2530, maw: 0xff3a28, rag: 0x3a2c34, claw: 0x2a1c22 };
  const R = new Rig();
  humanBones(R, { arm: 1.5 });
  const T = (y, rx, rz, c, z = 0) => ({ p: [0, y, z], r: [rx, rz], c });
  // starved: a narrow waist under a cage of ribs
  R.add(tube([T(0.82, 0.05, 0.05, C.rag), T(0.92, 0.15, 0.1, C.rag), T(1.02, 0.13, 0.085, C.skin), T(1.14, 0.1, 0.075, C.skin), T(1.28, 0.165, 0.125, C.skin, 0.01), T(1.42, 0.2, 0.14, C.skin), T(1.54, 0.15, 0.1, C.skin), T(1.6, 0.06, 0.06, C.skin)], { segs: 11 }), ['hips', 'spine', 'chest', 'neck']);
  for (let i = 0; i < 4; i++) for (const sx of [1, -1]) R.add(tube([{ p: [0.02 * sx, 1.22 + i * 0.065, 0.14], r: 0.012, c: C.dark }, { p: [0.12 * sx, 1.24 + i * 0.068, 0.105], r: 0.014, c: C.dark }, { p: [0.17 * sx, 1.27 + i * 0.068, 0.02], r: 0.01, c: C.dark }], { segs: 4 }), ['chest', 'spine']);
  for (let i = 0; i < 7; i++) R.add(spike([0, 1.02 + i * 0.09, -0.09 - Math.sin(i * 0.5) * 0.03], [0, 1.05 + i * 0.09, -0.19 - Math.sin(i * 0.5) * 0.05], 0.028, C.bone, 4), ['spine', 'chest', 'neck']);
  R.add(tube([{ p: [0, 1.55, 0], r: 0.06, c: C.skin }, { p: [0, 1.74, 0.03], r: 0.055, c: C.skin }], { segs: 7 }), ['chest', 'neck', 'head']);
  // the head: bald and long, scars where eyes should be, a maw from ear to ear with a red throat
  R.add(ellipsoid([0, 1.85, -0.02], [0.115, 0.13, 0.155], C.skin, { w: 10, h: 8 }), 'head');
  R.add(ellipsoid([0, 1.755, 0.075], [0.085, 0.055, 0.075], C.maw, { w: 9, h: 6 }), 'head', true);
  R.add(ellipsoid([0, 1.805, 0.07], [0.1, 0.045, 0.09], C.skin, { w: 9, h: 6 }), 'head');
  R.add(ellipsoid([0, 1.708, 0.055], [0.088, 0.03, 0.085], C.skin, { w: 9, h: 5 }), 'head');
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.024, z = 0.15 - Math.abs(i) * 0.012;
    R.add(spike([x, 1.785, z], [x, 1.742, z + 0.006], 0.01, C.bone, 3), 'head');
    R.add(spike([x + 0.012, 1.722, z - 0.012], [x + 0.012, 1.762, z - 0.006], 0.01, C.bone, 3), 'head');
  }
  for (const sx of [1, -1]) {
    const sd = sx > 0 ? 'L' : 'R', y = (k) => 1.5 - k * 1.5;
    R.add(ellipsoid([0.045 * sx, 1.855, 0.115], [0.036, 0.022, 0.02], C.dark, { w: 6, h: 4, rz: -0.3 * sx }), 'head');
    // ears like a bat's
    R.add(membrane([[0.085 * sx, 1.95, -0.02], [0.22 * sx, 2.06, -0.08], [0.33 * sx, 2.05, -0.15], [0.47 * sx, 2.1, -0.24]], [[0.1 * sx, 1.77, -0.03], [0.21 * sx, 1.72, -0.07], [0.29 * sx, 1.83, -0.13], [0.42 * sx, 1.93, -0.22]], C.ear), 'head');
    R.add(membrane([[0.1 * sx, 1.92, 0.0], [0.21 * sx, 2.01, -0.055], [0.31 * sx, 2.01, -0.125]], [[0.11 * sx, 1.81, -0.01], [0.2 * sx, 1.78, -0.05], [0.29 * sx, 1.88, -0.11]], C.inner), 'head');
    R.add(tube([{ p: [0.085 * sx, 1.95, -0.02], r: 0.02, c: C.skin }, { p: [0.22 * sx, 2.07, -0.08], r: 0.016, c: C.skin }, { p: [0.33 * sx, 2.06, -0.15], r: 0.011, c: C.skin }, { p: [0.49 * sx, 2.11, -0.25], r: 0.003, c: C.skin }], { segs: 4 }), 'head');
    // arms that reach the knees
    R.add(ellipsoid([0.2 * sx, 1.51, 0], [0.065, 0.06, 0.06], C.skin, { w: 7, h: 5 }), ['chest', 'arm' + sd]);
    R.add(tube([{ p: [0.2 * sx, 1.5, 0], r: 0.045, c: C.skin }, { p: [0.23 * sx, y(0.16), 0], r: 0.042, c: C.skin }, { p: [0.25 * sx, y(0.3), 0], r: 0.036, c: C.skin }, { p: [0.265 * sx, y(0.42), 0.005], r: 0.04, c: C.skin }, { p: [0.28 * sx, y(0.56), 0], r: 0.026, c: C.dark }], { segs: 7 }), ['arm' + sd, 'fore' + sd, 'hand' + sd]);
    R.add(ellipsoid([0.285 * sx, y(0.6), 0.01], [0.04, 0.06, 0.03], C.dark, { w: 6, h: 5 }), 'hand' + sd);
    for (let i = -1.5; i <= 1.5; i++) R.add(spike([0.285 * sx + i * 0.022, y(0.63), 0.015], [0.29 * sx + i * 0.045, y(0.79), 0.05], 0.015, C.claw, 4), 'hand' + sd);
    R.add(tube([{ p: [0.09 * sx, 0.98, 0], r: 0.075, c: C.rag }, { p: [0.11 * sx, 0.8, 0], r: 0.07, c: C.rag }, { p: [0.115 * sx, 0.72, 0], r: 0.052, c: C.skin }, { p: [0.12 * sx, 0.52, 0.01], r: 0.045, c: C.skin }, { p: [0.12 * sx, 0.34, -0.015], r: 0.045, c: C.skin }, { p: [0.12 * sx, 0.08, 0], r: 0.03, c: C.dark }], { segs: 7 }), ['hips', 'leg' + sd, 'shin' + sd, 'foot' + sd]);
    R.add(ellipsoid([0.12 * sx, 0.04, 0.08], [0.045, 0.035, 0.14], C.dark, { w: 7, h: 5 }), 'foot' + sd);
  }
  return R.build();
}

// ------------------------------------------------------------------ mind
function mode(e, m, t = 0) {
  if (m === 'hunt' && e.mode !== 'hunt') {
    sfx.shriek?.(e.pos);
    say(e, '!', 0xff4030, 0);
    kit.G.bus?.emit('heard', { e, x: e.goal?.x, z: e.goal?.z });
  } else if (m === 'alert' && e.mode === 'calm') { say(e, '?', 0xffd060, 0); sfx.click?.(e.pos); }
  e.mode = m;
  e.modeT = t;
}

const LISTENER = {
  model: () => 'listener', title: L('Escutador', 'Listener'), hp: 13, speed: 9.6, dmg: 36, range: 2.4, windup: 0.5, blood: 0xb01830, souls: 7,
  radius: 0.5, scale: 1.22, tough: true, poise: 10, turn: 7, gait: 1.35, loot: 0.5, rare: 100, burns: true,
  tip: L('◌ Escutador: é cego. Ande devagar, não corra nem lute perto dele — ou golpeie sem ser ouvido.', '◌ Listener: it is blind. Walk, do not run or fight near it — or strike before it hears you.'),
  onSpawn(e, en, o) {
    Object.assign(e, { mode: 'calm', modeT: rnd(1, 3), goal: null, home: { x: e.pos.x, z: e.pos.z, r: 7 }, spot: null, ear: 0, heardAt: -9 });
  },

  // something was heard (kit.js): r, how far it carries; d, how far away it was
  hear(e, x, z, r, d) {
    if (e.dying || e.rise > 0 || e.frozen > 0 || d < 0.3) return; // (its own wounds are not news)
    const en = kit.G.enemies;
    if (r >= DEAFEN.r && d < DEAFEN.d && !(e.deafT > en.clock)) {
      e.deafT = en.clock + 8;
      e.stun = Math.max(e.stun, 2.2);
      en.interrupt(e, true);
      e.goal = { x, z };
      mode(e, 'hunt', 6);
      say(e, L('ENSURDECIDO', 'DEAFENED'), 0xffe080, 0);
      return;
    }
    // the farther the noise, the vaguer the place
    const off = Math.min(2.5, d * 0.08);
    e.goal = { x: x + rnd(-off, off), z: z + rnd(-off, off) };
    e.heardAt = en.clock;
    if (e.mode === 'hunt') { e.modeT = 6; e.searching = 0; return; }
    if (e.mode === 'alert' ? e.modeT < ALERT - 0.45 : r / Math.max(1, d) > 2.2) { e.searching = 0; mode(e, 'hunt', 6); } else if (e.mode === 'calm') mode(e, 'alert', ALERT);
  },

  onHit(e, info, en) {
    if (e.mode === 'calm' || (e.mode === 'alert' && en.clock - e.heardAt > 0.1)) {
      info.dmg *= 2;
      say(e, L('SURPREENDIDO', 'AMBUSHED'), 0xffd060, 0);
    }
    const P = en.playerRef.pos;
    e.goal = { x: P.x, z: P.z };
    e.searching = 0;
    mode(e, 'hunt', 6);
  },

  think(e, dt, c) {
    const { en, player, dist } = c, M = e.move;
    e.modeT -= dt;
    e.searching = Math.max(0, (e.searching || 0) - dt);
    if (M?.id === 'maul') {
      M.t += dt;
      still(e, c, M.dir);
      if (M.t < M.tell - 0.12) M.dir = Math.atan2(c.dx, c.dz);
      else if (M.t < M.tell && dist > 1.6) { c.mx = Math.sin(M.dir); c.mz = Math.cos(M.dir); c.speed = 9; }
      if (M.t >= M.tell && !M.hit) {
        M.hit = true;
        const front = Math.cos(Math.atan2(c.dx, c.dz) - M.dir) > 0.1;
        en.strike(e, player, front && dist < MAUL.reach, dist < MAUL.reach + 1.8);
      }
      if (M.t >= M.dur) { e.move = null; e.cd = 0.35; e.searching = 1; }
      return true;
    }
    e.cd -= dt;
    // bumped into the hunter, or found them where the noise was
    if (!player.dead && e.cd <= 0 && (dist < TOUCH || (e.mode === 'hunt' && dist < 2.7 && en.clock - e.heardAt < 2.5))) {
      if (e.mode !== 'hunt') { e.goal = { x: player.pos.x, z: player.pos.z }; mode(e, 'hunt', 6); }
      en.begin(e, 'maul', MAUL.dur, MAUL.tell).dir = Math.atan2(c.dx, c.dz);
      return still(e, c, e.move.dir);
    }
    if (e.mode === 'hunt') {
      if (e.searching > 0 || !e.goal) {
        // nothing here... it turns around, listening
        if (e.searching <= 0.05) { mode(e, 'calm', 2); e.goal = null; }
        return still(e, c, e.facing + Math.sin(c.time * 3) * 1.2);
      }
      // around the walls when the noise is where the hunter is, straight to it otherwise
      const near = Math.hypot(e.goal.x - player.pos.x, e.goal.z - player.pos.z) < 4;
      if (near) { en.chase(e, c); if (e.pathing) { c.face = Math.atan2(c.mx, c.mz); return true; } }
      if (goTo(e, c, e.goal.x, e.goal.z, e.T.speed * e.speedMul, 1.2) || e.modeT <= 0) { e.searching = SEARCH; sfx.click?.(e.pos); }
      return true;
    }
    if (e.mode === 'alert') {
      const a = e.goal ? Math.atan2(e.goal.x - e.pos.x, e.goal.z - e.pos.z) : e.facing;
      if (e.modeT > 0) return still(e, c, a);
      // goes to see, on tiptoe
      if (!e.goal || e.modeT < -7 || goTo(e, c, e.goal.x, e.goal.z, 2.6, 1.5)) { e.goal = null; mode(e, 'calm', 2.5); return still(e, c); }
      return true;
    }
    // calm: from one spot to another around its home. One that nobody set there drifts toward the hunter's part of the valley
    const h = e.home;
    if (!e.keep && !e.name && dist > 16) { h.x += (c.dx / dist) * 1.6 * dt; h.z += (c.dz / dist) * 1.6 * dt; }
    if (e.modeT > 0) return still(e, c, e.facing + Math.sin(c.time * 0.9 + e.phase) * 0.6);
    if (!e.spot || Math.hypot(e.spot.x - h.x, e.spot.z - h.z) > h.r + 6) { const a = rnd(0, Math.PI * 2), r = rnd(0.3, 1) * h.r; e.spot = c.world.openSpot?.(h.x + Math.sin(a) * r, h.z + Math.cos(a) * r, 0.8, 5) || { x: h.x, z: h.z }; e.spotT = 9; }
    e.spotT -= dt;
    if (goTo(e, c, e.spot.x, e.spot.z, dist > 40 ? 4 : 1.7, 0.8) || e.spotT <= 0) { e.spot = null; e.modeT = rnd(1.2, 3.2); if (dist < 30) sfx.click?.(e.pos); return still(e, c); }
    return true;
  },
};

// ------------------------------------------------------------------ body
const L_BASE = pose({ 'spine.x': 0.62, 'chest.x': 0.25, 'neck.x': -0.45, 'head.x': -0.25, 'hips.py': -0.16, 'legL.x': -0.35, 'shinL.x': 0.65, 'legR.x': -0.25, 'shinR.x': 0.65, 'armL.x': -0.75, 'armL.z': 0.22, 'foreL.x': -0.45, 'handL.x': 0.35, 'armR.x': -0.75, 'armR.z': -0.22, 'foreR.x': -0.45, 'handR.x': 0.35 });
const L_EAR = pose({ 'spine.x': -0.35, 'chest.x': -0.15, 'neck.x': 0.35, 'head.x': 0.3, 'head.z': 0.45, 'hips.py': 0.12, 'armL.x': 0.3, 'armR.x': 0.3, 'foreL.x': -0.6, 'foreR.x': -0.6, 'handL.x': 0.6, 'handR.x': 0.6 });
const L_RUN = pose({ 'spine.x': 0.35, 'neck.x': -0.35, 'head.x': -0.15, 'armL.x': 1.1, 'armL.z': 0.35, 'armR.x': 1.1, 'armR.z': -0.35, 'foreL.x': 0.2, 'foreR.x': 0.2 });
const ML_WIND = { 'spine.x': -0.1, 'chest.x': -0.15, 'neck.x': -0.1, 'head.x': -0.5, 'hips.py': -0.02, 'armL.x': -2.2, 'armL.z': 1.0, 'foreL.x': -0.9, 'handL.x': -0.5, 'armR.x': -2.2, 'armR.z': -1.0, 'foreR.x': -0.9, 'handR.x': -0.5, 'legL.x': -0.4, 'shinL.x': 0.4, 'legR.x': 0.3, 'shinR.x': 0.3, 'spin.x': 0 };
const ML_BITE = { 'spine.x': 0.95, 'chest.x': 0.3, 'neck.x': -0.75, 'head.x': 0.1, 'hips.py': -0.22, 'armL.x': -1.3, 'armL.z': -0.3, 'foreL.x': -0.5, 'handL.x': 0.3, 'armR.x': -1.3, 'armR.z': 0.3, 'foreR.x': -0.5, 'handR.x': 0.3, 'legL.x': -0.8, 'shinL.x': 0.8, 'legR.x': 0.5, 'shinR.x': 0.3, 'spin.x': 0.12 };
const L_MAUL = clip([[0, ML_WIND], [0.2, ML_WIND], [MAUL.tell - 0.05, { ...ML_WIND, 'spine.x': -0.25, 'armL.x': -2.5, 'armR.x': -2.5 }], [MAUL.tell + 0.06, ML_BITE, E.whip], [0.85, { ...ML_BITE, 'spine.x': 1.05 }], [MAUL.dur, { ...ML_BITE, 'spine.x': 0.7, 'spin.x': 0 }]]);

function listenerAnim(e, a, q, s, dt, time) {
  const hunt = e.mode === 'hunt', amt = clamp01(s.sp / (hunt ? 9 : 2)), ph = a.ph, sn = Math.sin(ph);
  if (s.act === 'maul') { sample(L_MAUL, e.move.t, q); q.head.y += Math.sin(time * 40) * 0.12 * (e.move.t > MAUL.tell ? 1 : 0.2); return; }
  a.ear = damp(a.ear ?? 0, e.mode === 'alert' ? 1 : e.searching > 0 ? 0.7 : 0, 9, dt);
  a.run = damp(a.run ?? 0, hunt && s.sp > 3 ? 1 : 0, 6, dt);
  stride(q, 'L', ph, (0.45 + 0.45 * a.run) * amt, (0.7 + 0.6 * a.run) * amt, s.dx, s.dz);
  stride(q, 'R', ph + Math.PI, (0.45 + 0.45 * a.run) * amt, (0.7 + 0.6 * a.run) * amt, s.dx, s.dz);
  add(q, L_BASE);
  add(q, L_EAR, a.ear);
  add(q, L_RUN, a.run);
  // the head never stops: small quick turns, as if tuning in
  if ((a.twT -= dt) <= 0) { a.twT = 0.35 + Math.random() * (a.ear > 0.5 ? 0.35 : 1.3); a.twTo = (Math.random() - 0.5) * 1.3; }
  a.tw = damp(a.tw, a.twTo, 18, dt);
  q.head.y += a.tw * (1 - a.run * 0.7); q.head.z += a.tw * 0.35;
  q.spine.z += 0.1 * sn * amt; q.hips.py += 0.05 * Math.abs(sn) * amt;
  q.armL.x += 0.3 * sn * amt * (1 - a.run); q.armR.x -= 0.3 * sn * amt * (1 - a.run);
  q.handL.x += 0.2 * Math.sin(time * 4 + e.phase); q.handR.x += 0.2 * Math.sin(time * 4.4 + e.phase + 1);
  q.chest.x += 0.05 * Math.sin(time * 3 + e.phase);
}

// echolocation: dry clicks that slow down
const clicks = (o, t, n, peak) => { let at = t; for (let i = 0; i < n; i++) { synth.noise(o, at, 'bandpass', 2600, 1500, 0.02, peak, 5, 0.001); synth.osc(o, at, 'square', 320, 180, 0.015, peak * 0.3, 0.001); at += 0.045 + i * 0.012; } };
const VOICE = {
  die: (o, t) => { synth.voice(o, t, [900, 1300, 400, 120], 1.5, 0.7, 'i', { v2: 'o', rough: 0.45, vib: 0.03 }); clicks(o, t + 0.9, 6, 0.4); },
  attack: (o, t) => { synth.voice(o, t, [260, 520, 420], 0.5, 0.9, 'a', { v2: 'e', rough: 0.6, shift: 0.9, a: 0.06 }); },
  idle: (o, t) => { clicks(o, t, 9, 0.5); synth.noise(o, t + 0.9, 'bandpass', 900, 1500, 0.35, 0.25, 2, 0.15); synth.noise(o, t + 1.35, 'bandpass', 900, 1600, 0.3, 0.2, 2, 0.12); },
};

export function registerListener() {
  registerCreature('listener', LISTENER, { models: { listener: buildListener }, anim: listenerAnim, voice: VOICE });
  registerSfx({
    click(t, pos) { clicks(synth.out(pos, 0.4), t, 8, 0.6); },
    shriek(t, pos) { const o = synth.out(pos, 0.5); synth.voice(o, t, [420, 1300, 1100, 700], 0.95, 0.8, 'a', { v2: 'i', rough: 0.4, vib: 0.03, a: 0.04 }); synth.hiss(o, t, 0.7, 0.25); },
  });
}
