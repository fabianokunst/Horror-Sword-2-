// The sky: a gradient in dithered bands with the glow of the setting sun, chunky clouds that drift with the wind, far
// ranges beyond the valley's own mountains, a moon with its phases and, on clear nights, a shooting star.
// Two domes around the camera, one draw call each: what is behind the stars and what passes in front of them.
import * as THREE from 'three';
import { pixelTexture } from './ps1.js';

const VS = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = vec4(p.xy, p.w * 0.99999, p.w); // as far away as anything can be
}`;
const COMMON = /* glsl */ `
uniform vec3 uHorizon, uTop, uGlow, uSun;
uniform float uFlash;
varying vec3 vDir;
float hsBayer(vec2 p) {
  p = floor(p);
  vec2 a = mod(p, 2.0), b = mod(floor(p * 0.5), 2.0);
  return (mod(3.0 * a.x + 2.0 * a.y - 4.0 * a.x * a.y, 4.0) * 4.0 + mod(3.0 * b.x + 2.0 * b.y - 4.0 * b.x * b.y, 4.0) + 0.5) / 16.0;
}`;
const BACK_FS = /* glsl */ `
${COMMON}
void main() {
  vec3 d = normalize(vDir);
  float dith = hsBayer(gl_FragCoord.xy) - 0.5;
  // the valley's mist reaches a little above the horizon, then the bands begin
  float t = clamp((d.y - 0.04) / 0.8, 0.0, 1.0);
  t = floor(sqrt(t) * 11.0 + dith + 0.5) / 11.0;
  vec3 c = mix(uHorizon, uTop, t);
  float side = max(dot(normalize(d.xz + 1e-4), normalize(uSun.xz + 1e-4)), 0.0);
  float g = pow(side, 3.0) * exp(-max(d.y - 0.02, 0.0) * 4.5) * smoothstep(-0.02, 0.1, d.y) + pow(max(dot(d, uSun), 0.0), 24.0) * 0.8;
  c += uGlow * floor(g * 9.0 + dith + 0.5) / 9.0;
  gl_FragColor = vec4(c + uFlash * vec3(0.10, 0.11, 0.17), 1.0);
}`;
const FRONT_FS = /* glsl */ `
${COMMON}
uniform sampler2D uNoise;
uniform vec3 uLit, uShade, uRidge;
uniform float uCover, uTime;
uniform vec2 uBolt;
void main() {
  vec3 d = normalize(vDir);
  float dith = hsBayer(gl_FragCoord.xy);
  // two ranges, the farther one paler
  float a = atan(d.x, d.z) / 6.2831853;
  float r1 = 0.10 + texture2D(uNoise, vec2(a * 2.0, 0.13)).g * 0.17, r2 = 0.05 + texture2D(uNoise, vec2(a * 3.0 + 0.4, 0.61)).g * 0.15;
  if (d.y < max(r1, r2) + 0.02 && d.y > -0.05) {
    if (d.y < r2) { gl_FragColor = vec4(mix(uHorizon, uRidge, 0.55 * smoothstep(-0.02, 0.16, d.y)) + uFlash * 0.03, 1.0); return; }
    if (d.y < r1) { gl_FragColor = vec4(mix(uHorizon, uRidge, 0.28 * smoothstep(0.0, 0.2, d.y)) + uFlash * 0.05, 1.0); return; }
  }
  if (d.y < 0.03) discard;
  vec2 p = d.xz / (d.y + 0.16) * 0.21;
  float n = texture2D(uNoise, p + vec2(uTime * 0.0021, uTime * 0.0009)).r * 0.68 + texture2D(uNoise, p * 2.3 + vec2(uTime * 0.0043, 0.37)).r * 0.32;
  float k = (n - (1.0 - uCover)) * 5.0 * smoothstep(0.03, 0.2, d.y);
  if (k <= dith * 0.7) discard;
  // three tones: a lit rim, the body, a dark belly
  float up = texture2D(uNoise, p + vec2(uTime * 0.0021, uTime * 0.0009) + uSun.xz * 0.02).r;
  float tone = clamp((n - up) * 5.0 + 0.62 - k * 0.32, 0.0, 1.0);
  tone = floor(tone * 3.0 + dith) / 3.0;
  float near = pow(max(1.0 - abs(fract(a - uBolt.x + 0.5) - 0.5) * 5.0, 0.0), 2.0);
  vec3 c = mix(uShade, uLit, tone);
  c += uGlow * 0.5 * tone * pow(max(dot(d, uSun), 0.0), 3.0);
  c = mix(uHorizon, c, smoothstep(0.02, 0.3, d.y));
  gl_FragColor = vec4(c + uFlash * (0.25 + near * 1.6) * (0.4 + tone) * vec3(0.55, 0.6, 0.9), 1.0);
}`;

// value noise that wraps around, in two flavors: r for clouds, g for mountain ridges (sharp peaks)
function noiseTex() {
  const N = 128, out = new Uint8Array(N * N * 4);
  let s = 90210;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), G = Array.from({ length: 1024 }, r);
  const at = (x, y, c) => {
    const u = (x / N) * c, v = (y / N) * c, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m, n) => G[((m % c) * 37 + (n % c) * 101 + c * 7) % 1024];
    const sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b);
    return (q(i, j) * (1 - sa) + q(i + 1, j) * sa) * (1 - sb) + (q(i, j + 1) * (1 - sa) + q(i + 1, j + 1) * sa) * sb;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4;
    out[o] = 255 * (at(x, y, 5) * 0.45 + at(x, y, 11) * 0.3 + at(x, y, 23) * 0.17 + at(x, y, 47) * 0.08);
    out[o + 1] = 255 * (1 - Math.abs(at(x, y, 8) * 2 - 1)) * (0.62 + 0.38 * at(x, y, 40));
    out[o + 3] = 255;
  }
  const t = new THREE.DataTexture(out, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

const col = (h) => new THREE.Color(h);
const TOP = { day: col(0x3e5c86), night: col(0x03040e), dusk: col(0x30244e), blood: col(0x100106) };
const LIT = { day: col(0xc4ccd6), night: col(0x232a52), dusk: col(0xd8705a), blood: col(0x5a1420) };
const SHADE = { day: col(0x6a7486), night: col(0x090b1c), dusk: col(0x4a2c4a), blood: col(0x1c040a) };
const GLOW = col(0xff7a30), RIDGE = { day: col(0x4a5a72), night: col(0x02030a), dusk: col(0x3a2440), blood: col(0x0a0004) };

export class SkyDome {
  constructor(scene) {
    const c = () => ({ value: new THREE.Color() });
    this.u = {
      uHorizon: c(), uTop: c(), uGlow: c(), uSun: { value: new THREE.Vector3(1, 0, 0) }, uFlash: { value: 0 }, uLit: c(), uShade: c(), uRidge: c(),
      uCover: { value: 0.5 }, uTime: { value: 0 }, uBolt: { value: new THREE.Vector2() }, uNoise: { value: noiseTex() },
    };
    const geo = new THREE.SphereGeometry(10, 24, 14);
    const make = (fragmentShader, order, transparent) => {
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader, side: THREE.BackSide, depthWrite: false, fog: false, transparent }));
      m.frustumCulled = false;
      m.renderOrder = order;
      scene.add(m);
      return m;
    };
    this.back = make(BACK_FS, -10, false);
    this.front = make(FRONT_FS, -3, true); // after the stars and the moon (main.js), before the rest of the see-through things
    this.cover = 0.5; // how much of the sky is clouded; weather.js moves these
    this.gloom = 0;
    this.flash = 0;

    // a shooting star: a short bright line somewhere up there
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.5, 0.6, 1, 3, 3, 3]), 3));
    this.star = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, fog: false, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.star.frustumCulled = false;
    this.star.visible = false;
    this.star.renderOrder = -4;
    scene.add(this.star);
    this.wish = { t: 9, next: 12, a: new THREE.Vector3(), v: new THREE.Vector3() };

    const cv = document.createElement('canvas');
    cv.width = cv.height = 48;
    this.moonCanvas = cv;
    this.moonTex = pixelTexture(new THREE.CanvasTexture(cv));
    this.phase = -1;
    this.drawMoon(0);
  }

  // Craters, seas, a dithered shadow that moves on from night to night; full under a blood moon.
  drawMoon(phase) {
    if (phase === this.phase) return;
    this.phase = phase;
    const n = 48, g = this.moonCanvas.getContext('2d'), img = g.createImageData(n, n), R = 22.5;
    const seas = [[17, 17, 7], [27, 14, 5], [30, 24, 6], [16, 28, 4], [24, 33, 3]], holes = [[33, 34, 3], [12, 23, 2], [22, 24, 2], [36, 19, 2], [27, 39, 2], [20, 9, 2]];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x - 23.5, dy = y - 23.5, d = Math.hypot(dx, dy), o = (y * n + x) * 4;
      if (d > R) continue;
      const dith = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]][y & 3][x & 3] / 16;
      let v = 1 - (d / R) ** 4 * 0.22;
      for (const [a, b, r] of seas) if (Math.hypot(x - a, y - b) < r + dith * 2) v *= 0.66;
      for (const [a, b, r] of holes) { const q = Math.hypot(x - a, y - b); if (q < r) v *= x + y < a + b ? 0.5 : 1.1; }
      // the shadow's edge is half an ellipse; phase: 0 full, up to ±0.7 of the disc in the dark
      const edge = Math.sqrt(Math.max(0, R * R - dy * dy)), dark = phase > 0 ? dx - edge * (1 - phase * 2) : -dx - edge * (1 + phase * 2);
      if (phase && dark > dith * 4 - 2) v *= 0.1;
      img.data.set([Math.min(255, v * 255), Math.min(255, v * 252), Math.min(255, v * 240), 255], o);
    }
    g.putImageData(img, 0, 0);
    this.moonTex.needsUpdate = true;
  }

  // s: { horizon, day, dusk, blood, sunDir, elev, night, dt, view }
  update({ horizon, day, dusk, blood, sunDir, night, dt, view, hide }) {
    const u = this.u, on = !view.isOrthographicCamera && !hide; // the isometric view only ever sees the ground
    this.back.visible = this.front.visible = on;
    this.drawMoon(blood ? 0 : [0.12, 0, -0.14, -0.34, -0.55, 0.62, 0.42, 0.24][night % 8]);
    if (!on) { this.star.visible = false; return; }
    const mix = (to, C) => to.copy(blood ? C.blood : C.night).lerp(C.day, day).lerp(C.dusk, dusk * (blood ? 0.4 : 0.75));
    u.uHorizon.value.copy(horizon);
    mix(u.uTop.value, TOP);
    mix(u.uLit.value, LIT);
    mix(u.uShade.value, SHADE);
    mix(u.uRidge.value, RIDGE);
    const g = this.gloom;
    if (g > 0) {
      // under a storm the sky closes in: everything sinks towards the color of the mist
      u.uTop.value.lerp(u.uHorizon.value, g * 0.55).multiplyScalar(1 - g * 0.25);
      u.uLit.value.lerp(u.uShade.value, g * 0.75);
      u.uShade.value.multiplyScalar(1 - g * 0.35);
    }
    u.uGlow.value.copy(GLOW).multiplyScalar((dusk * 1.15 + day * 0.12) * (1 - g * 0.85) * (sunDir.y > -0.35 ? 1 : 0));
    u.uSun.value.copy(sunDir);
    u.uCover.value = this.cover;
    u.uTime.value += dt;
    u.uFlash.value = this.flash;

    const w = this.wish, s = this.star;
    w.t += dt;
    if (w.t > w.next && day < 0.02 && !blood && this.cover < 0.6) {
      Object.assign(w, { t: 0, next: 10 + Math.random() * 26 });
      const a = Math.random() * Math.PI * 2, h = 0.35 + Math.random() * 0.4, b = a + (Math.random() < 0.5 ? 1 : -1) * 0.5;
      w.a.set(Math.sin(a) * (1 - h * 0.5), h, Math.cos(a) * (1 - h * 0.5)).multiplyScalar(300);
      w.v.set(Math.sin(b) * 300, 300 * (h - 0.28), Math.cos(b) * 300).sub(w.a);
    }
    const k = w.t / 0.75;
    s.visible = k < 1;
    if (s.visible) {
      const p = s.geometry.attributes.position;
      [k - 0.28, k - 0.1, k].forEach((q, i) => { q = Math.max(0, q); p.setXYZ(i, w.a.x + w.v.x * q, w.a.y + w.v.y * q, w.a.z + w.v.z * q); });
      p.needsUpdate = true;
      s.position.copy(view.position);
      s.material.opacity = Math.min(1, (1 - k) * 3);
    }
  }
}
