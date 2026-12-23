// Conversations, the old PC way: a box at the bottom with the speaker's portrait, the words typed out one by one and
// numbered answers. A conversation is an async function that reads like the scene it plays:
//   async (t) => { await t.say('...'); if (await t.ask('...', ['yes', 'no']) === 0) { ... } }
// Leaving halfway (Esc) simply ends it there: what comes after the last line heard does not happen.
// Also the papers found in the valley (Paper), read full screen.
import * as THREE from 'three';
import './story.css';
import { makeModel } from '../characters.js';
import { poseBody } from './people.js';
import { sfx, registerSfx, synth } from '../audio.js';
import { L } from '../i18n.js';

const LEFT = Symbol('left the conversation');
const SPEED = 46; // letters per second
const PX = 72; // the portrait's pixels
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

registerSfx({
  // the voice of whoever speaks: one soft syllable every few letters
  blip(t, pitch = 150) {
    const o = synth.out(null, 0.05), f = pitch * synth.rnd(0.9, 1.12);
    synth.voice(o, t, [f, f * 0.94], 0.07, 0.16, synth.pick(['a', 'o', 'e', 'u']), { a: 0.01 });
  },
  // one of the cemetery road's bells, struck by the blade
  toll(t, note, pos) { const o = synth.out(pos, 0.6); synth.bell(o, t, synth.hz(note), 0.5, 3.4); },
  page(t) { const o = synth.out(null, 0.1); synth.noise(o, t, 'bandpass', 2600, 900, 0.22, 0.22, 0.8, 0.03); },
  quest(t) { const o = synth.out(null, 0.4); [57, 64, 69, 73].forEach((m, i) => synth.bell(o, t + i * 0.11, synth.hz(m), 0.11, 2.2)); },
  tale(t) { const o = synth.out(null, 0.6); [57, 61, 64, 69, 73, 76].forEach((m, i) => synth.bell(o, t + i * 0.1, synth.hz(m), 0.12, 3)); synth.organ(o, t + 0.5, synth.hz(45), 1.6, 0.05); },
});

const el = (tag, id, parent, cls) => {
  const e = document.createElement(tag);
  if (id) e.id = id;
  if (cls) e.className = cls;
  parent?.append(e);
  return e;
};

// The speaker, drawn small by the game's own renderer into a canvas with few colors
class Portrait {
  constructor(renderer, canvas) {
    this.r = renderer;
    canvas.width = canvas.height = PX;
    this.ctx = canvas.getContext('2d');
    this.img = this.ctx.createImageData(PX, PX);
    this.rt = new THREE.WebGLRenderTarget(PX, PX);
    this.buf = new Uint8Array(PX * PX * 4);
    this.clear = new THREE.Color();
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0x8090c0, 0x201018, 1.3));
    const key = new THREE.DirectionalLight(0xffc890, 3.2), rim = new THREE.DirectionalLight(0x5070ff, 1.6);
    key.position.set(-1.4, 1.2, 2);
    rim.position.set(2, 1.4, -1.6);
    this.scene.add(key, rim);
    this.cam = new THREE.PerspectiveCamera(22, 1, 0.1, 20);
    this.models = {};
    this.t = 0;
  }

  set(model, ghost) {
    if (this.m) this.scene.remove(this.m.root);
    this.m = this.models[model] ??= makeModel(model);
    this.ghost = ghost;
    this.s = { w: 0, ph: 0 };
    this.scene.add(this.m.root);
    this.t = 0;
  }

  // (redrawn a dozen times a second: enough for an old game's talking head)
  draw(dt, time, talking, stoop = 0) {
    if ((this.t -= dt) > 0 || !this.m) return;
    this.t = 0.08;
    const { m, cam, r } = this;
    poseBody(m, { time, dt: 0.08, speed: 0, look: -0.25, fear: 0, stoop: stoop * 0.5, talking: talking ? 1 : 0, ghost: this.ghost, s: this.s });
    m.root.updateMatrixWorld(true);
    const at = m.head.getWorldPosition(new THREE.Vector3());
    cam.position.set(at.x - 0.35, at.y + 0.14, at.z + 2.1);
    cam.lookAt(at.x, at.y + 0.03, at.z);
    const target = r.getRenderTarget(), alpha = r.getClearAlpha();
    r.getClearColor(this.clear);
    r.setRenderTarget(this.rt);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(this.scene, cam);
    r.readRenderTargetPixels(this.rt, 0, 0, PX, PX, this.buf);
    r.setRenderTarget(target);
    r.setClearColor(this.clear, alpha);
    const d = this.img.data, b = this.buf;
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      const s = ((PX - 1 - y) * PX + x) * 4, o = (y * PX + x) * 4, th = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 18;
      const back = [26 + (y / PX) * 22, 12 + (y / PX) * 8, 22 + (y / PX) * 10];
      for (let c = 0; c < 3; c++) {
        const lit = b[s + 3] ? 255 * (1 - Math.exp(-(b[s + c] / 255) * (this.ghost ? 0.7 : 2))) ** (1 / 2.2) : back[c];
        d[o + c] = Math.max(0, Math.min(255, Math.round((lit + th) / 17) * 17)); // 16 levels a channel, dithered
      }
      d[o + 3] = 255;
    }
    this.ctx.putImageData(this.img, 0, 0);
  }
}

export class Talk {
  constructor(G) {
    this.G = G;
    this.el = el('div', 'talk', document.body, 'hidden'); // covers the screen: a click anywhere goes on
    const box = el('div', 'tkBox', this.el);
    this.portrait = new Portrait(G.inv.pv.r, el('canvas', 'tkFace', box));
    const side = el('div', 'tkSide', box);
    this.nameEl = el('div', 'tkName', side);
    this.textEl = el('p', 'tkText', side);
    this.optsEl = el('div', 'tkOpts', side);
    this.more = el('div', 'tkMore', box);
    this.more.textContent = '▼';
    this.el.addEventListener('click', (e) => { if (!e.target.closest('button')) this.tap = true; });
    this.done = true;
    this.after = null; // what opens once the box is gone (the forge, a paper...)
  }

  // who: { name, model, pitch, ghost, stoop } of the speaker; script: see above
  run(who, script) {
    this.who = who;
    this.done = false;
    this.opts = null;
    this.text = '';
    this.shown = 0;
    this.wait = null;
    this.tap = false;
    this.after = null;
    this.G.openPanel(this);
    script(this).catch((e) => { if (e !== LEFT) console.error(e); }).finally(() => { this.done = true; });
  }

  // someone else takes the word
  as(who) { this.who = who; this.face(); return this; }

  face() {
    this.portrait.set(this.who.model, this.who.ghost);
    this.nameEl.textContent = this.who.name;
    this.el.classList.toggle('ghost', !!this.who.ghost);
  }

  line(text, opts) {
    this.text = text;
    this.shown = 0;
    this.sel = 0;
    this.opts = opts;
    this.textEl.textContent = '';
    this.optsEl.replaceChildren();
    return new Promise((ok, no) => (this.wait = { ok, no }));
  }

  say(text) { return this.line(text, null); }
  // → the index of the answer
  ask(text, opts) { return this.line(text, opts); }

  open() {
    this.el.classList.remove('hidden');
    this.time = 0;
    this.face();
  }

  close() {
    this.el.classList.add('hidden');
    const w = this.wait, next = this.after;
    this.wait = this.after = null;
    w?.no(LEFT);
    if (next) this.G.story.later(next);
  }

  answer(i) {
    const w = this.wait;
    this.wait = null;
    this.optsEl.replaceChildren();
    sfx.select();
    w?.ok(i);
  }

  options() {
    this.opts.forEach((o, i) => {
      const b = el('button', null, this.optsEl);
      b.type = 'button';
      b.innerHTML = `<i>${i + 1}</i>`;
      b.append(o);
      b.addEventListener('click', () => { if (this.wait) this.answer(i); });
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.pick(i); });
    });
    this.pick(0);
  }

  pick(i) {
    const n = this.opts.length;
    this.sel = (i + n) % n;
    [...this.optsEl.children].forEach((b, j) => b.classList.toggle('sel', j === this.sel));
  }

  handle(input) {
    const now = performance.now(), dt = Math.min(0.05, (now - (this.last ?? now)) / 1000);
    this.last = now;
    this.time += dt;
    if (this.done) return false;
    const typing = this.shown < this.text.length;
    this.portrait.draw(dt, this.time, typing, this.who.stoop);
    if (typing) {
      const was = Math.floor(this.shown);
      this.shown = Math.min(this.text.length, this.shown + SPEED * dt);
      const is = Math.floor(this.shown);
      if (is !== was) {
        this.textEl.textContent = this.text.slice(0, is);
        if (Math.floor(is / 4) !== Math.floor(was / 4) && /\S/.test(this.text[is - 1] || ' ')) sfx.blip(this.who.pitch);
      }
    }
    const go = this.tap || ['Enter', 'Space', 'KeyE', 'Mouse0'].some((k) => input.hit(k));
    this.tap = false;
    const full = this.shown >= this.text.length;
    this.more.classList.toggle('on', full && !this.opts && !!this.wait);
    if (!this.wait) return true; // the script is on its way to the next line
    if (!full) {
      if (go) { this.shown = this.text.length; this.textEl.textContent = this.text; }
      return true;
    }
    if (this.opts) {
      if (!this.optsEl.children.length) this.options();
      if (input.hit('ArrowUp') || input.hit('KeyW')) this.pick(this.sel - 1);
      if (input.hit('ArrowDown') || input.hit('KeyS')) this.pick(this.sel + 1);
      for (let i = 0; i < this.opts.length; i++) if (input.hit(`Digit${i + 1}`) || input.hit(`Numpad${i + 1}`)) { this.answer(i); return true; }
      if (input.hit('Enter') || input.hit('Space') || input.hit('KeyE')) this.answer(this.sel);
    } else if (go) this.answer(0);
    return !['Escape', 'KeyC'].some((k) => input.hit(k));
  }
}

// a paper, an inscription, a page of the journal of Van Helsing
export class Paper {
  constructor() {
    this.el = el('div', 'paper', document.body, 'overlay hidden');
    this.sheet = el('div', 'pprSheet', this.el);
    this.h = el('h3', null, this.sheet);
    this.p = el('div', 'pprText', this.sheet);
    this.hint = el('p', null, this.el, 'lu-keys');
    this.el.addEventListener('click', () => { if (performance.now() - this.at > 300) this.tap = true; });
  }

  // stone: an inscription on a wall instead of a paper
  show(G, { title, text, stone = false }) {
    this.h.textContent = title;
    this.p.replaceChildren(...text.split('\n').map((t) => { const e = document.createElement('p'); e.textContent = t; return e; }));
    this.sheet.classList.toggle('stone', stone);
    this.hint.textContent = G.input.touch ? L('Toque para guardar', 'Tap to put it away') : L('E para guardar', 'E to put it away');
    G.openPanel(this);
  }

  open() { this.tap = false; this.at = performance.now(); this.el.classList.remove('hidden'); sfx.page(); }
  close() { this.el.classList.add('hidden'); }
  handle(input) {
    if (this.tap) return false;
    return !['Enter', 'Space', 'KeyE', 'Escape', 'KeyC', 'Mouse2', 'KeyJ'].some((k) => input.hit(k));
  }
}
