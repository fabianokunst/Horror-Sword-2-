// The people of the valley, their stories and the hunter's journal (a system of extras.js).
//   people.js   who they are and how they move      talk.js     conversations and papers
//   tales.js    the side quests and what everyone says, chapter by chapter
//   strays.js   villagers caught on the roads        journal.js  the journal (J)      forge.js  Radu's anvil
// Everything they remember is in save.story: { q: { id: { s: stage, ... } }, pages: [ids], saved: n, met: [ids] }.
// It is written at every step (campaign.keep), so a fall never undoes a story.
import * as THREE from 'three';
import { groundAt } from '../world.js';
import { glowSprite } from '../ps1.js';
import { group, bake } from '../models.js';
import { WORLD_MAT, WORLD_GLOW } from '../structures.js';
import { sfx } from '../audio.js';
import { L } from '../i18n.js';
import { Person } from './people.js';
import { Talk, Paper } from './talk.js';
import { Journal } from './journal.js';
import { Forge } from './forge.js';
import { Strays } from './strays.js';
import { TALES, PEOPLE, chatter } from './tales.js';

// Something lying in the valley to be picked up, read or used with E
class Find {
  // o: { x, z, verb, build(g), color, on(): is it there now, use(), secret: a secret for the gravedigger's lantern, lift }
  constructor(G, o) {
    Object.assign(this, o);
    const at = G.world.openSpot(o.x, o.z, 0.7) || o;
    this.x = at.x;
    this.z = at.z;
    this.y = groundAt(at.x, at.z);
    this.root = new THREE.Group();
    this.root.position.set(this.x, this.y, this.z);
    this.root.rotation.y = o.ry ?? (o.x * 7) % 6;
    o.build(group(this.root, ''));
    bake(this.root, WORLD_MAT, WORLD_GLOW, true, true);
    this.glow = glowSprite(o.color ?? 0xffe0a0, 1.1, 0.7);
    this.glow.position.y = (o.lift ?? 0.3) + 0.15;
    this.root.add(this.glow);
    this.root.visible = false;
    G.scene.add(this.root);
  }
}

export class Story {
  constructor(G) {
    this.G = G;
    G.story = this;
    G.campaign.growth.push('story', 'forge');
    // scarecrows are seldom seen twice; the third to fall leaves what was beating inside it
    G.bus.on('kill', ({ e }) => {
      if (e.type !== 'scarecrow' || G.relics.has('palha')) return;
      this.data.straw = (this.data.straw || 0) + 1;
      if (this.data.straw >= 3) G.relics.grant('palha');
    });
    this.talk = new Talk(G);
    this.paper = new Paper();
    this.journal = new Journal(this);
    this.forge = new Forge(G);
    this.finds = [];
    this.queue = []; // panels to open as soon as the hunt is back in play
    this.t = 0;
    this.people = {};
    for (const [id, p] of Object.entries(PEOPLE)) {
      const at = G.world.openSpot(p.at[0], p.at[1], 0.9) || { x: p.at[0], z: p.at[1] };
      const face = p.face ? Math.atan2(p.face[0] - at.x, p.face[1] - at.z) : 0;
      this.people[id] = Object.assign(new Person(G, { model: id, x: at.x, z: at.z, facing: face, scale: p.scale, stoop: p.stoop, ghost: p.ghost, solid: p.solid }), { id, name: p.name, pitch: p.pitch });
    }
    const smith = this.people.radu;
    this.forge.place(smith.pos.x, smith.pos.z, smith.home);
    this.tales = TALES.map((T) => new T(this));
    this.tale = Object.fromEntries(this.tales.map((t) => [t.id, t]));
    this.strays = new Strays(this);
  }

  get data() {
    const s = this.G.save, d = (s.story ??= {});
    d.q ??= {};
    d.pages ??= [];
    d.saved ??= 0;
    return d;
  }

  keep() { this.G.campaign.keep('story'); }

  find(o) { const f = new Find(this.G, o); this.finds.push(f); return f; }

  start(save) {
    this.queue.length = 0;
    this.welcome = save.chapter === 0 && !Object.keys(this.data.q).length && !save.cycle ? 7 : 0;
    for (const t of this.tales) t.start?.();
    this.strays.start();
    this.refresh();
  }

  // --- talking and reading
  speaker(id) {
    const p = PEOPLE[id];
    return { name: p.name, model: id, pitch: p.pitch, ghost: p.ghost, stoop: p.stoop };
  }

  speak(id, script) {
    sfx.select();
    this.talk.run(this.speaker(id), script || ((t) => chatter(id, t, this)));
  }

  // a note, an inscription: { title, text, stone }
  read(note) { this.later(() => this.paper.show(this.G, note)); }

  later(fn) { this.queue.push(fn); }

  openJournal(tab) { this.journal.show(tab); }

  // --- the hunter's side of the stories
  // the tale the HUD follows: the one chosen in the journal, else the last one that moved
  get followed() {
    const t = this.tale[this.data.follow];
    return t?.open ? t : this.tales.find((x) => x.open) || null;
  }

  // signs over the villagers' heads, and what is on the ground right now
  refresh() {
    for (const p of Object.values(this.people)) p.mark = null;
    for (const t of this.tales) for (const [id, sign] of Object.entries(t.signs?.() || {})) if (this.people[id] && (sign === '?' || !this.people[id].mark)) this.people[id].mark = sign;
    for (const f of this.finds) f.root.visible = !!f.on();
  }

  near(pos) {
    if (this.G.crypt?.inside) return null;
    let best = null, bd = 2.9;
    for (const [id, p] of Object.entries(this.people)) {
      if (!p.shown || p.busy) continue;
      const d = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z);
      if (d < bd) { bd = d; best = { d, text: p.verb || `${L('Falar com', 'Talk to')} ${p.name}`, use: () => (p.use ? p.use() : this.speak(id)) }; }
    }
    for (const f of this.finds) {
      if (!f.root.visible) continue;
      const d = Math.hypot(f.x - pos.x, f.z - pos.z);
      if (d >= Math.min(bd, f.reach || 2.3)) continue;
      const off = f.off?.();
      bd = d;
      best = off ? { d, text: off, off: true } : { d, text: f.verb, use: () => { f.use(); this.refresh(); } };
    }
    for (const t of [...this.tales, this.strays]) {
      const n = t.near?.(pos);
      if (n && n.d < bd) { bd = n.d; best = n; }
    }
    return best;
  }

  swing(player, def) { return this.tales.reduce((n, t) => n + (t.swing?.(player, def) || 0), 0); }

  marks() {
    const out = [];
    for (const p of Object.values(this.people)) if (p.shown && p.mark) out.push({ x: p.pos.x, z: p.pos.z, glyph: p.mark, color: '#8a5a00', size: 26 });
    const t = this.followed, at = t?.target?.();
    if (at) out.push({ x: at.x ?? at.pos.x, z: at.z ?? at.pos.z, glyph: '✎', color: '#2a4a8a', size: 24 });
    if (this.secret?.root.visible) out.push({ x: this.secret.x, z: this.secret.z, glyph: '✦', color: '#6a2a8a', size: 26 });
    if (this.G.relics.wears('lanterna')) for (const f of this.finds) if (f.secret && f.root.visible) out.push({ x: f.x, z: f.z, glyph: '✦', color: '#6a4a10', size: 18 });
    return out;
  }

  update(dt, s) {
    if (this.queue.length) this.queue.shift()();
    if (this.G.crypt?.inside) { this.G.hud.untrack('tale'); return; }
    if (this.welcome > 0 && (this.welcome -= dt) <= 0) this.G.hud.toast(L('! Os moradores de Borgo têm pedidos. O diário (J) guarda cada história', '! The people of Borgo need help. The journal (J) keeps every story'));
    for (const t of this.tales) t.update?.(dt, s);
    this.strays.update(dt, s);
    if ((this.t -= dt) > 0) return;
    this.t = 0.4;
    this.refresh();
    const t = this.followed, at = t?.target?.();
    if (!t) { this.G.hud.untrack('tale'); return; }
    const p = this.G.player.pos, m = at && Math.round(Math.hypot((at.x ?? at.pos.x) - p.x, (at.z ?? at.pos.z) - p.z));
    this.G.hud.track('tale', { icon: '✎', text: t.hint() + (at && m > 4 ? ` · ${m}m` : ''), color: '#f0d080', target: at ? { x: at.x ?? at.pos.x, z: at.z ?? at.pos.z } : null });
  }

  frame(dt, s) {
    const hide = !!this.G.crypt?.inside;
    for (const p of Object.values(this.people)) {
      if (this.talk.who?.model === p.id && !this.talk.done) p.talking = this.talk.shown < this.talk.text.length ? 0.4 : 0;
      if (hide) { p.m.root.visible = p.sign.visible = false; continue; }
      p.update(dt, s.time);
    }
    this.strays.frame(dt, s);
    if (!hide) this.forge.work(this.people.radu, dt);
    this.forge.frame(s.time);
    for (const f of this.finds) if (f.root.visible) f.glow.scale.setScalar(1 + Math.sin(s.time * 4 + f.x) * 0.25);
  }
}
