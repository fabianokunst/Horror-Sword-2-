// The sounds of the catacombs (audio.js registerSfx): stone, iron, water, traps, a music box and what the dark breathes.
import { registerSfx, synth } from '../audio.js';

const { out, osc, noise, voice, bell, organ, rnd, hz, free } = synth;
// the lullaby of the princess, in D minor: [step, midi]
const TUNE = [[0, 74], [1, 77], [2, 81], [4, 79], [5, 77], [6, 76], [8, 74], [9, 76], [10, 77], [12, 76], [13, 73], [14, 69], [16, 70], [17, 74], [18, 77], [20, 76], [21, 74], [22, 73], [24, 74]];

registerSfx({
  // stone dragged over stone, then a thud
  grind(t, pos, dur = 0.9) {
    if (!free('grind', 0.1)) return;
    const o = out(pos, 0.35);
    for (let i = 0; i < dur * 12; i++) noise(o, t + i / 12 + rnd(0, 0.03), 'bandpass', rnd(220, 420), rnd(160, 260), 0.1, 0.5, 1.6, 0.01);
    noise(o, t, 'lowpass', 180, 90, dur, 0.7, 1, 0.08);
    osc(o, t + dur, 'sine', 90, 38, 0.3, 0.6, 0.002);
  },
  // an iron gate on its chains; up = false: it falls shut
  gate(t, pos, up = true) {
    const o = out(pos, 0.45), n = up ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const s = t + i * (up ? 0.13 : 0.05);
      osc(o, s, 'square', rnd(600, 900), rnd(400, 500), 0.04, 0.08, 0.001);
      noise(o, s, 'bandpass', rnd(1800, 3000), 900, 0.05, 0.25, 3, 0.001);
    }
    const e = t + (up ? 1.2 : 0.24);
    osc(o, e, 'sine', 110, 40, 0.4, up ? 0.4 : 0.9, 0.002);
    for (const f of [310, 467, 721]) osc(o, e, 'triangle', f, f * 0.98, 0.9, up ? 0.05 : 0.14, 0.001);
  },
  lever(t, pos) {
    const o = out(pos, 0.3);
    noise(o, t, 'bandpass', 900, 500, 0.18, 0.4, 3, 0.03);
    osc(o, t + 0.2, 'square', 240, 120, 0.06, 0.25, 0.001);
    osc(o, t + 0.2, 'sine', 130, 60, 0.2, 0.6, 0.002);
  },
  scythe(t, pos) {
    const o = out(pos, 0.15);
    noise(o, t, 'bandpass', 300, 1700, 0.34, 0.75, 1.6, 0.14);
    osc(o, t + 0.05, 'sawtooth', 190, 150, 0.22, 0.03, 0.06);
  },
  spikesArm(t, pos) { const o = out(pos, 0.15); osc(o, t, 'square', 1200, 700, 0.03, 0.1, 0.001); osc(o, t + 0.09, 'square', 1000, 600, 0.03, 0.1, 0.001); },
  spikesUp(t, pos) {
    const o = out(pos, 0.2);
    noise(o, t, 'highpass', 2600, 5200, 0.12, 0.5, 1, 0.001);
    for (const f of [820, 1240, 1910]) osc(o, t, 'triangle', f, f * 0.97, 0.35, 0.07, 0.001);
  },
  rockfall(t, pos) {
    const o = out(pos, 0.45);
    osc(o, t, 'sine', 120, 30, 0.5, 0.9, 0.002);
    noise(o, t, 'lowpass', 1500, 100, 0.7, 0.8, 1, 0.002);
    for (let i = 0; i < 6; i++) noise(o, t + rnd(0.1, 0.8), 'bandpass', rnd(500, 1500), 300, 0.06, 0.3, 2, 0.001);
  },
  rumble(t) { const o = out(null, 0.6); noise(o, t, 'lowpass', 130, 50, 2.2, 0.9, 1, 0.5); },
  ignite(t, pos) { const o = out(pos, 0.35); noise(o, t, 'bandpass', 400, 1500, 0.5, 0.6, 1, 0.03); noise(o, t + 0.1, 'lowpass', 900, 300, 0.9, 0.35, 1, 0.1); },
  gust(t) { const o = out(null, 0.6); noise(o, t, 'bandpass', 380, 900, 1.3, 0.8, 1.4, 0.3); noise(o, t + 0.2, 'bandpass', 1400, 700, 1.0, 0.25, 4, 0.3); },
  urn(t, pos) {
    const o = out(pos, 0.25);
    for (let i = 0; i < 6; i++) { const f = rnd(1400, 3600); osc(o, t + rnd(0, 0.1), 'triangle', f, f * 0.8, 0.07, 0.13, 0.001); }
    noise(o, t, 'bandpass', 2600, 1200, 0.12, 0.5, 1.4, 0.001);
  },
  drip(t, pos) { const o = out(pos, 0.75), f = rnd(900, 1700); osc(o, t, 'sine', f, f * 1.7, 0.05, 0.16, 0.002); osc(o, t + rnd(0.14, 0.3), 'sine', f * 1.2, f * 1.9, 0.04, 0.07, 0.002); },
  // something far off in the galleries: a sigh, a chain, a stone
  far(t, pos, k = 0) {
    const o = out(pos, 0.9);
    if (k === 0) voice(o, t, [rnd(90, 130), 120, 80], rnd(2, 3), 0.35, 'u', { v2: 'o', a: 0.8, vib: 0.02, shift: 0.9 });
    else if (k === 1) for (let i = 0; i < 6; i++) osc(o, t + i * rnd(0.07, 0.16), 'triangle', rnd(1200, 2400), rnd(900, 1500), 0.08, 0.08, 0.001);
    else if (k === 2) { noise(o, t, 'lowpass', 420, 120, 0.8, 0.5, 1, 0.1); osc(o, t + 0.7, 'sine', 80, 40, 0.3, 0.4, 0.004); }
    else for (let i = 0; i < 9; i++) osc(o, t + i * 0.09 + rnd(0, 0.05), 'triangle', rnd(500, 900), 320, 0.05, 0.09, 0.001); // a rattle of bones
  },
  musicBox(t, k = 1) {
    const o = out(null, 0.7);
    for (const [s, m] of TUNE) { const f = hz(m + 12), at = t + s * 0.27 * (1 + s * 0.006); osc(o, at, 'sine', f, f, 0.9, 0.13 * k, 0.002); osc(o, at, 'sine', f * 2.76, f * 2.76, 0.2, 0.04 * k, 0.001); osc(o, at, 'square', 3000, 2600, 0.01, 0.012 * k, 0.001); }
  },
  // the king
  kingWake(t) {
    const o = out(null, 0.7);
    noise(o, t, 'lowpass', 160, 60, 2.6, 0.9, 1, 0.6);
    for (const [m, s] of [[38, 0.4], [45, 0.9], [50, 1.4], [53, 1.9]]) organ(o, t + s, hz(m), 3.4 - s, 0.05);
    bell(o, t + 0.2, 98, 0.35, 5);
  },
  kingSweep(t, pos) { const o = out(pos, 0.25); noise(o, t, 'bandpass', 240, 1500, 0.4, 1, 1.3, 0.05); osc(o, t, 'sine', 180, 50, 0.35, 0.4, 0.02); },
  kingSlam(t, pos) {
    const o = out(pos, 0.45);
    osc(o, t, 'sine', 120, 28, 0.7, 1, 0.002);
    noise(o, t, 'lowpass', 2000, 80, 0.8, 0.9, 1, 0.002);
    for (let i = 0; i < 9; i++) osc(o, t + rnd(0.02, 0.4), 'triangle', rnd(500, 1300), 260, 0.06, 0.14, 0.001);
  },
  kingBones(t, pos) { const o = out(pos, 0.3); noise(o, t, 'lowpass', 1300, 140, 0.35, 0.7, 1, 0.002); for (let i = 0; i < 5; i++) osc(o, t + rnd(0, 0.12), 'triangle', rnd(700, 1500), 380, 0.06, 0.14, 0.001); },
  kingSkulls(t, pos) { const o = out(pos, 0.5); voice(o, t, [210, 260, 150], 0.7, 0.6, 'a', { v2: 'o', rough: 0.4, a: 0.05 }); noise(o, t, 'bandpass', 700, 2200, 0.5, 0.4, 2, 0.05); },
  kingRage(t) {
    const o = out(null, 0.6);
    voice(o, t, [70, 130, 95, 60], 2.2, 1, 'a', { v2: 'o', rough: 0.5, shift: 0.75, a: 0.1 });
    for (const m of [38, 44, 50, 53, 56]) organ(o, t + 0.2, hz(m), 1.8, 0.035);
    noise(o, t, 'lowpass', 300, 70, 2, 0.8, 1, 0.1);
  },
  kingRest(t) { const o = out(null, 0.8); [[50, 0], [57, 0.5], [62, 1], [66, 1.5], [69, 2], [74, 2.6]].forEach(([m, s]) => voice(o, t + s, [hz(m)], 4.6 - s, 0.12, 'a', { v2: 'o', sus: true, a: 0.8, vib: 0.006 })); },
});
