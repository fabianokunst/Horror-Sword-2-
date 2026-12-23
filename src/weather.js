// The weather over the valley (a system of extras.js). It turns slowly from one kind to the next, never two alike in a
// row, and is saved nowhere: every hunt starts under a clear sky. Near the castle ash falls whatever the weather.
//   G.weather.kind          'clear' | 'mist' | 'rain' | 'storm' | 'ash'
//   G.weather.set(kind, now)  change it (now: at once, without the slow turn)
//   G.weather.wind          0-1, for whatever the wind moves (valley.js)
// It touches the hunt lightly: fire dies sooner in the rain, creatures far off in the mist lose the hunter's trail,
// and a thunderbolt sometimes picks one of them. In the catacombs (G.crypt.inside) there is no weather.
import * as THREE from 'three';
import { heightAt, WATER, CASTLE } from './world.js';
import { sfx, registerSfx, synth } from './audio.js';
import { L } from './i18n.js';

// how each kind looks (0-1): rain, mist, wind, clouds over the sky, gloom (light and color lost), ash
const KINDS = {
  clear: { rain: 0, mist: 0, wind: 0.2, cover: 0.5, gloom: 0, ash: 0, stay: [80, 150] },
  mist: { rain: 0, mist: 1, wind: 0.08, cover: 0.62, gloom: 0.35, ash: 0, stay: [60, 100], say: L('A névoa sobe do vale: quem está longe perde o seu rastro', 'Mist rises from the valley: whatever is far off loses your trail') },
  rain: { rain: 0.65, mist: 0.22, wind: 0.5, cover: 0.78, gloom: 0.6, ash: 0, stay: [60, 110], say: L('Começa a chover: o fogo apaga mais cedo', 'It starts to rain: fire dies out sooner') },
  storm: { rain: 1, mist: 0.28, wind: 1, cover: 0.92, gloom: 0.85, ash: 0, stay: [50, 90], say: L('Tempestade sobre o vale: os raios não escolhem lado', 'A storm over the valley: lightning takes no sides') },
  ash: { rain: 0, mist: 0.15, wind: 0.35, cover: 0.7, gloom: 0.45, ash: 1, stay: [60, 90] },
};
// what may follow what, and how often
const NEXT = {
  clear: [['mist', 3], ['rain', 3], ['storm', 1.5]], mist: [['clear', 3], ['rain', 2]], rain: [['clear', 2], ['storm', 2], ['mist', 1.5]],
  storm: [['rain', 2], ['clear', 1.5]], ash: [['clear', 1]],
};
const TURN = 9; // seconds one kind takes to become another
const FAR = 24, LOST = 0.45; // in the mist, creatures farther than this many meters come on at this pace

registerSfx({
  // a second or so of falling water; called again and again while it rains
  rainfall(t, k) {
    const { out, noise, ambBus, rnd } = synth, o = out(null, 0.04, ambBus);
    noise(o, t, 'highpass', 2400, 2700, 2.4, 0.2 * k, 0.4, 0.8);
    noise(o, t, 'bandpass', 620, 560, 2.4, 0.16 * k, 0.5, 0.8);
    for (let i = 0; i < 3; i++) noise(o, t + rnd(0, 1), 'bandpass', rnd(1800, 4200), 1400, 0.03, 0.12 * k, 4, 0.002);
  },
  gust(t, k) {
    const { out, noise, ambBus, rnd } = synth, o = out(null, 0.2, ambBus);
    noise(o, t, 'bandpass', rnd(260, 420), rnd(500, 760), rnd(2.4, 4), 0.35 * k, 1.6, 1.2);
  },
  // d: how far it struck (m): near ones crack, far ones only roll
  thunderbolt(t, d) {
    const { out, noise, thunder } = synth, o = out(null, 0.5), near = Math.max(0, 1 - d / 160);
    if (near > 0.4) noise(o, t, 'highpass', 5000, 900, 0.22, near, 0.7, 0.001);
    thunder(o, t, 0.35 + near * 0.8);
  },
});

const DROPS = 520, FLAKES = 170;
const BOX = new THREE.Vector3(26, 17, 26); // they fall inside this box around the hunter and wrap at its sides

// Falling things move in the vertex shader alone: each has its place in the box and a speed, and the clock does the rest.
function falling(n, line, { color, opacity, vel, sway, size }) {
  const per = line ? 2 : 1, seed = new Float32Array(n * per * 4);
  for (let i = 0; i < n; i++) {
    const s = [Math.random(), Math.random(), Math.random()];
    for (let k = 0; k < per; k++) seed.set([...s, k], (i * per + k) * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * per * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Vector3() }, uBox: { value: BOX }, uT: { value: 0 }, uVel: { value: vel }, uSway: { value: sway }, uColor: { value: new THREE.Color(color) }, uA: { value: 0 }, uSize: { value: size || 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform vec3 uC, uBox, uVel;
      uniform float uT, uSway, uSize;
      varying float vK;
      void main() {
        float speed = 0.8 + fract(aSeed.x * 7.0 + aSeed.y * 3.0) * 0.4;
        vec3 p = aSeed.xyz * uBox + uVel * speed * uT;
        p.xz += vec2(sin(uT * 0.9 + aSeed.x * 40.0), cos(uT * 0.7 + aSeed.z * 40.0)) * uSway;
        p = mod(p - uC, uBox) - uBox * 0.5 + uC;
        p -= uVel * speed * 0.034 * aSeed.w;
        vK = aSeed.w * 0.7 + 0.3;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * (1.0 + step(0.7, aSeed.y));
      }`,
    fragmentShader: 'uniform vec3 uColor; uniform float uA; varying float vK; void main() { gl_FragColor = vec4(uColor, uA * vK); }',
    transparent: true, depthWrite: false,
  });
  const m = line ? new THREE.LineSegments(g, mat) : new THREE.Points(g, mat);
  m.frustumCulled = false;
  m.visible = false;
  m.userData.opacity = opacity;
  return m;
}

const _c = new THREE.Color(), GREY = new THREE.Color(), BOLT = new THREE.Color(0x8088c0);

export class Weather {
  constructor(G) {
    this.G = G;
    this.kind = 'clear';
    this.now = { ...KINDS.clear };
    this.t = 100; // until the next turn
    this.flash = 0;
    this.boltT = 5;
    this.claps = []; // thunder on its way
    this.rainT = this.gustT = 0;
    this.rain = falling(DROPS, true, { color: 0xa8bce0, opacity: 0.42, vel: new THREE.Vector3(3, -19, 1.5), sway: 0 });
    this.ash = falling(FLAKES, false, { color: 0x9a90a0, opacity: 0.85, vel: new THREE.Vector3(0.7, -0.9, 0.3), sway: 0.7 });
    // the bolt itself: a jagged line from the clouds to the ground, with a fork
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(34 * 2 * 3), 3));
    this.bolt = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xe8ecff, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.bolt.frustumCulled = false;
    this.bolt.visible = false;
    G.scene.add(this.rain, this.ash, this.bolt);
  }

  get wind() { return this.now.wind; }
  get inside() { return !!this.G.crypt?.inside; }

  set(kind, now = false) {
    const K = KINDS[kind];
    if (!K) return;
    if (kind !== this.kind && K.say && !now && !this.inside) this.G.hud.toast(K.say);
    this.kind = kind;
    this.t = K.stay[0] + Math.random() * (K.stay[1] - K.stay[0]);
    if (now) Object.assign(this.now, K);
  }

  start() {
    this.set('clear', true);
    this.claps.length = 0;
    this.flash = 0;
  }

  update(dt) {
    const G = this.G, N = this.now;
    if (this.inside) return;
    if (!G.calm && (this.t -= dt) <= 0) {
      const list = NEXT[this.kind];
      let r = Math.random() * list.reduce((s, [, w]) => s + w, 0);
      this.set(list.find(([, w]) => (r -= w) <= 0)?.[0] || 'clear');
    }
    for (const e of G.enemies.list) {
      if (e.dying) continue;
      // rain on a burning creature
      if (N.rain > 0.3 && e.fire > 0) e.fire -= dt * 0.6 * N.rain;
      // out of sight in the mist: it gropes its way (never the great ones, nor those of a quest)
      const lost = N.mist > 0.6 && !e.T.boss && !e.name && !e.keep && Math.hypot(e.pos.x - G.player.pos.x, e.pos.z - G.player.pos.z) > FAR;
      if (lost !== !!e.lost) { e.lost = lost; e.speedMul *= lost ? LOST : 1 / LOST; }
    }
    if (N.rain > 0.85 && (this.boltT -= dt) <= 0) {
      this.boltT = 5 + Math.random() * 9;
      this.strike();
    }
  }

  // Lightning: usually far away over the hills; now and then close by, on a creature out in the open.
  strike(at) {
    const G = this.G, p = G.player.pos;
    const e = !at && Math.random() < 0.3 && G.enemies.list.find((q) => !q.dying && !q.T.boss && !q.name && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > 6 && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 30);
    if (e) at = { x: e.pos.x, z: e.pos.z };
    if (!at) {
      const a = Math.random() * Math.PI * 2, d = 55 + Math.random() * 90;
      at = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d };
    }
    const y = Math.max(heightAt(at.x, at.z), WATER), d = Math.hypot(at.x - p.x, at.z - p.z);
    const arr = this.bolt.geometry.attributes.position.array, top = 95;
    let n = 0, x = at.x, z = at.z;
    const seg = (x0, y0, z0, x1, y1, z1) => { arr.set([x0, y0, z0, x1, y1, z1], n * 6); n++; };
    for (let i = 0; i < 20; i++) {
      const y0 = y + (top * i) / 20, nx = x + (Math.random() - 0.5) * 9, nz = z + (Math.random() - 0.5) * 9;
      seg(x, y0, z, nx, y + (top * (i + 1)) / 20, nz);
      if (i === 9 || i === 13) {
        let fx = nx, fz = nz;
        for (let k = 0; k < 6; k++) { const gx = fx + (Math.random() - 0.3) * 8 * (i === 9 ? 1 : -1), gz = fz + (Math.random() - 0.5) * 7; seg(fx, y0 + 5 - k * 4, fz, gx, y0 + 1 - k * 4, gz); fx = gx; fz = gz; }
      }
      x = nx; z = nz;
    }
    this.bolt.geometry.setDrawRange(0, n * 2);
    this.bolt.geometry.attributes.position.needsUpdate = true;
    this.flash = d < 40 ? 1.25 : 0.95;
    this.flick = 0.09 + Math.random() * 0.1;
    this.yaw = Math.atan2(at.x - p.x, at.z - p.z) / (Math.PI * 2);
    this.claps.push({ t: Math.min(1.6, d / 90), d });
    if (d < 40) {
      const q = new THREE.Vector3(at.x, y + 0.4, at.z);
      G.fx.burst(q, 0xe0e8ff, 34, { speed: 9, up: 6, life: 0.6, size: 0.14 });
      G.fx.ring(q, 0xc0d0ff, 4, 0.4);
      G.fx.shake += 0.5;
      if (e) G.enemies.bite(e, 6, 'zap');
    }
  }

  // the sky of this frame, after main.js set it by the hour
  sky(env) {
    const N = this.now;
    if (this.inside) { env.dome.cover = 0.5; env.dome.gloom = env.dome.flash = 0; return; }
    const g = N.gloom, day = env.dayAmt;
    // the color drains out of the light; at night there is little left to lose
    GREY.setRGB(0.012 + day * 0.17, 0.014 + day * 0.185, 0.03 + day * 0.215);
    if (!env.blood) env.sky.lerp(GREY, g * 0.75);
    env.sun.intensity *= 1 - g * 0.72;
    env.sun.color.lerp(_c.set(0xb0c0d8), g * 0.6);
    env.hemi.intensity *= 1 - g * 0.12;
    // in the mist the far things go first; the lamps still show
    const m = N.mist;
    env.fog.near = env.fog.near * (1 - m * 0.75);
    env.fog.far = env.fog.far * (1 - m * 0.52) * (1 - N.rain * 0.14);
    env.mist.x += m * 3;
    env.mist.y += m * 5;
    env.mist.z = Math.min(1, env.mist.z + m * 0.25);
    // lightning whitens the whole valley for an instant
    const f = this.flash * (this.flash > 0.5 && this.flash < 0.8 ? 0.3 : 1); // a stutter in the middle
    if (f > 0.01) {
      env.sky.lerp(BOLT, Math.min(0.6, f * 0.4));
      env.hemi.color.lerp(_c.set(0xc0ccff), Math.min(1, f));
      env.hemi.intensity += f * 2.4;
    }
    Object.assign(env.dome, { cover: N.cover, gloom: g, flash: f });
    env.dome.u.uBolt.value.x = this.yaw || 0;
    this.day = day;
  }

  frame(dt) {
    const G = this.G, N = this.now, K = KINDS[this.kind], p = G.player.pos;
    const k = Math.min(1, dt / TURN * 3);
    for (const key of ['rain', 'mist', 'wind', 'cover', 'gloom', 'ash']) N[key] += (K[key] - N[key]) * (Math.abs(K[key] - N[key]) < 0.01 ? 1 : k);
    const off = this.inside;
    this.flash = Math.max(0, this.flash - dt * 2.6);
    this.bolt.visible = !off && this.flash > 0.55;
    this.bolt.material.opacity = Math.min(1, this.flash);
    const near = Math.max(0, Math.min(1, (125 - Math.hypot(p.x - CASTLE.x, p.z - CASTLE.z)) / 60)), ash = Math.max(N.ash, near) * (1 - N.rain);
    for (const [mesh, amount, count] of [[this.rain, N.rain, DROPS * 2], [this.ash, ash, FLAKES]]) {
      mesh.visible = !off && amount > 0.02;
      if (!mesh.visible) continue;
      const u = mesh.material.uniforms;
      u.uT.value += dt;
      u.uC.value.set(p.x, p.y + 4, p.z);
      u.uA.value = mesh.userData.opacity * Math.min(1, 0.4 + amount * 0.6) * (mesh === this.rain ? 0.55 + 0.45 * (this.day ?? 1) : 1);
      u.uColor.value.set(mesh === this.rain ? 0xa8bce0 : 0x9a90a0).multiplyScalar(0.28 + 0.72 * (this.day ?? 1) + this.flash);
      mesh.geometry.setDrawRange(0, Math.floor((count * Math.min(1, amount)) / 2) * 2);
    }
    if (off) return;
    if (N.rain > 0.1) {
      // drops bursting on the ground around the hunter
      if (Math.random() < N.rain * 0.8) {
        const a = Math.random() * Math.PI * 2, d = 1.5 + Math.random() * 7, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
        G.fx.burst({ x, y: Math.max(heightAt(x, z), WATER) + 0.08, z }, 0x7888a8, 2, { speed: 0.9, up: 1.1, life: 0.22, size: 0.055, spread: 0.05 });
      }
      if ((this.rainT -= dt) <= 0) { this.rainT = 0.8; sfx.rainfall(N.rain); }
    }
    if (N.wind > 0.35 && (this.gustT -= dt) <= 0) { this.gustT = 3 + Math.random() * 5; sfx.gust(N.wind); }
    for (let i = this.claps.length - 1; i >= 0; i--) if ((this.claps[i].t -= dt) <= 0) sfx.thunderbolt(this.claps.splice(i, 1)[0].d);
  }
}
