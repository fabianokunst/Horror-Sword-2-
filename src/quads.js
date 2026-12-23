// Pictures that always face the camera, any number of them in one draw call: the halo of every lamp in the valley,
// smoke, moths, birds. Fill it anew each frame: begin(), add(...) for each, end().
// `additive` ones are light; the others are cut out with the checker pattern of the old consoles instead of real
// transparency, so nothing has to be sorted. The picture may hold several frames side by side (cells).
import * as THREE from 'three';
import { MIST, FOG_EYE } from './fog.js';

const VS = /* glsl */ `
attribute vec4 aPos; // xyz, turn
attribute vec2 aSize;
attribute vec4 aTint;
attribute float aCell;
uniform float uCells;
varying vec2 vUv2;
varying vec4 vTint;
#include <fog_pars_vertex>
void main() {
  vUv2 = vec2((uv.x + aCell) / uCells, uv.y);
  vTint = aTint;
  float c = cos(aPos.w), s = sin(aPos.w);
  vec2 p = position.xy * aSize;
  vec4 mvPosition = viewMatrix * vec4(aPos.xyz, 1.0);
  mvPosition.xy += vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FS = /* glsl */ `
#ifdef HS_ADD
#define HS_LIGHT
#endif
uniform sampler2D map;
varying vec2 vUv2;
varying vec4 vTint;
#include <fog_pars_fragment>
float hsBayer(vec2 p) {
  vec2 a = mod(p, 2.0), b = mod(floor(p * 0.5), 2.0);
  return (mod(3.0 * a.x + 2.0 * a.y - 4.0 * a.x * a.y, 4.0) * 4.0 + mod(3.0 * b.x + 2.0 * b.y - 4.0 * b.x * b.y, 4.0) + 0.5) / 16.0;
}
void main() {
  vec4 t = texture2D(map, vUv2) * vTint;
  #ifdef HS_ADD
    gl_FragColor = vec4(t.rgb * t.a, 1.0);
    FOG_DARK
  #else
    if (t.a <= hsBayer(floor(gl_FragCoord.xy))) discard;
    gl_FragColor = vec4(t.rgb, 1.0);
    #include <fog_fragment>
  #endif
}`;

const _c = new THREE.Color();
export class Quads {
  constructor({ max, map, cells = 1, additive = false }) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute('position', q.attributes.position);
    g.setAttribute('uv', q.attributes.uv);
    const attr = (name, n) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.pos = attr('aPos', 4);
    this.size = attr('aSize', 2);
    this.tint = attr('aTint', 4);
    this.cell = attr('aCell', 1);
    this.max = max;
    this.n = g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: {
        map: { value: map }, uCells: { value: cells }, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 100 },
        hsMist: { value: MIST }, hsEye: { value: FOG_EYE },
      },
      vertexShader: VS,
      // light doesn't turn into the color of the mist, it is lost in it
      fragmentShader: (additive ? '#define HS_ADD\n' : '') + FS.replace('FOG_DARK', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'vec3( 0.0 ), fogFactor')),
      fog: true, transparent: additive, depthWrite: !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    this.mesh.frustumCulled = false;
  }
  begin() { this.n = 0; }
  add(x, y, z, w, h, color, a = 1, cell = 0, turn = 0) {
    const i = this.n;
    if (i >= this.max) return;
    this.n++;
    const c = color.isColor ? color : _c.set(color);
    this.pos.setXYZW(i, x, y, z, turn);
    this.size.setXY(i, w, h);
    this.tint.setXYZW(i, c.r, c.g, c.b, a);
    this.cell.setX(i, cell);
  }
  end() {
    this.mesh.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) this.pos.needsUpdate = this.size.needsUpdate = this.tint.needsUpdate = this.cell.needsUpdate = true;
  }
}
