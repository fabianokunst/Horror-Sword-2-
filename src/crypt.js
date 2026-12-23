// The catacombs under the cemetery: an optional place of its own, entered with E at the mausoleum. Dark rooms with
// traps, puzzles, an ambush, a hidden room and, at the bottom, the Bone King.
//   crypt/plan.js    the ground plan: floors, walls, gates, the camera's and the creatures' way
//   crypt/stone.js   walls and floors;  crypt/things.js the pieces;  crypt/rooms.js where everything stands
//   crypt/king.js    the king;  crypt/words.js the inscriptions and texts;  crypt/sounds.js the sounds
// This file runs the place. For the rest of the game (G.crypt): inside (true down there: no weather, no valley, the day
// waits), label and objective() for the HUD, chart for the maps, enter() and leave(). What the hunter has done is kept in
// save.crypt and forgotten at the next cycle. Events on the bus: crypt { inside }, cryptking {}.
import * as THREE from 'three';
import { setRealm, realmAt, groundAt } from './world.js';
import { glowSprite, basic } from './ps1.js';
import { makeModel } from './characters.js';
import { box, cyl } from './models.js';
import { realm, ROOMS, ROOM, GATES, OX, OZ, T, W, H, WATER_Y, pillars, setGate, roomAt, roomOfTile, floorOf } from './crypt/plan.js';
import { buildStone, cutView } from './crypt/stone.js';
import * as F from './crypt/things.js';
import { furnish } from './crypt/rooms.js';
import { KING, SIT, updateSpikes, clearSpikes } from './crypt/king.js';
import { WORDS, NAMES, SAY } from './crypt/words.js';
import './crypt/sounds.js';
import { ITEMS } from './items.js';
import { sfx } from './audio.js';
import { L } from './i18n.js';

const PI = Math.PI;
const DOOR = { x: -102.9, z: 90 }; // the mausoleum's door in the valley, and where the hunter comes back out
const BACK = { x: -101.6, z: 91.6, facing: PI / 2 };
const START = { x: ROOM.stairs.cx, z: ROOM.stairs.z1 - 3.6 };
const FOES = ['skeleton', 'ghoul'], BOWS = ['archer', 'skeleton', 'ghoul'];
const ORDER = F.HOURS;
const WARM = 0xffa850, LAMP = 0xffc080;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// what a hunt remembers of the place
const blank = (cycle) => ({ cycle, statue: false, oss: false, torches: false, crack: false, queen: false, royal: false, king: false, paid: false, box: false, urns: [], chests: [], seen: [], read: [] });

// the rooms one can see into from each one, two doorways away at most
const NEXT = {};
for (const r of ROOMS) NEXT[r.id] = new Set([r.id]);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const a = roomOfTile(i, j);
  if (a) for (const b of [roomOfTile(i + 1, j), roomOfTile(i, j + 1)]) if (b && b !== a) { NEXT[a.id].add(b.id); NEXT[b.id].add(a.id); }
}
const SEES = Object.fromEntries(ROOMS.map((r) => [r.id, new Set([...NEXT[r.id]].flatMap((n) => [...NEXT[n]]))]));

export class Crypt {
  static ROOM = ROOM; // (for the dev console)
  constructor(G) {
    this.G = G;
    setRealm(realm);
    this.st = blank(0);
    this.inside = false;
    this.built = false;
    this.room = null;
    this.time = 0;
    this.lampPower = 0;
    G.bus.on('kill', ({ e }) => { if (e === this.king) this.kingDown(e); });
    this.veil = document.createElement('div');
    this.veil.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .4s;z-index:900';
    document.body.append(this.veil);
  }

  // ---------------------------------------------------------------- building it (once, behind the first fade)
  build() {
    if (this.built) return;
    this.built = true;
    this.root = new THREE.Group();
    this.root.name = 'crypt';
    const stone = buildStone();
    this.caps = stone.getObjectByName('cap');
    this.root.add(stone);
    this.rooms = {}; // what belongs to each room, hidden while it cannot be seen
    this.decos = {};
    this.uses = []; // { room, x, z, r, text() → string | null, use(), off() }
    this.lights = [];
    this.glows = []; // soft halos: { s, room, x, y, z, on() }
    this.flames = []; // { g, phase }
    this.urns = [];
    this.blades = [];
    this.plates = [];
    this.figures = {};
    this.tombs = [];
    this.halves = {};
    this.chests = {};
    this.hours = {};
    this.gates = {};
    for (const r of ROOMS) { this.rooms[r.id] = new THREE.Group(); this.root.add(this.rooms[r.id]); }
    for (const id in GATES) this.buildGate(id);
    furnish(this);
    for (const g of Object.values(this.decos)) F.seal(g);
    this.lamp = { x: 0, y: 0, z: 0, color: new THREE.Color(LAMP), power: 0, phase: 1.7 };
    this.G.world.lights.push(this.lamp);
    // the king on his throne, until someone wakes him
    const m = (this.sitting = makeModel('boneking'));
    this.pose(0);
    this.rooms.throne.add(m.root);
    this.G.scene.add(this.root);
    this.restore();
  }

  deco(id, y = ROOM[id].y) {
    if (!this.decos[id]) { const r = ROOM[id]; this.decos[id] = F.at(this.rooms[id], r.cx, y, r.cz); }
    return this.decos[id];
  }
  // a piece of its own (it moves, breaks or goes out), in metres from the middle of the room
  piece(id, x, z, ry, draw, y = null) {
    const r = ROOM[id], g = F.at(this.rooms[id], r.cx + x, y ?? floorOf(r, r.cx + x, r.cz + z), r.cz + z, ry);
    draw?.(g);
    return g;
  }
  use(id, x, z, r, o) { const u = { room: id, x: ROOM[id].cx + x, z: ROOM[id].cz + z, r, off: () => false, ...o }; this.uses.push(u); return u; }
  block(id, x, z, r) { const o = { x: ROOM[id].cx + x, z: ROOM[id].cz + z, r }; this.G.world.addObstacle(o); return o; }

  light(id, x, y, z, color, power, glow = 2) {
    const r = ROOM[id], base = this.decos[id]?.position.y ?? r.y;
    const l = { x: r.cx + x, y: base + y, z: r.cz + z, color: new THREE.Color(color), power: 0, phase: Math.random() * 9, base: power, room: id, on: true, k: 0 };
    this.lights.push(l);
    this.G.world.lights.push(l);
    if (glow) this.halo(id, l.x, l.y, l.z, color, glow, () => l.on);
    return l;
  }
  halo(id, x, y, z, color, size, on = () => true) {
    const s = glowSprite(color, size, 0.32);
    s.position.set(x, y, z);
    this.rooms[id].add(s);
    this.glows.push({ s, room: id, x, y, z, on, size: size * 0.75, phase: Math.random() * 9 });
  }
  torch(id, x, y, z, ry, power = 1, color = 0xff8a28) {
    F.sconce(this.deco(id), x, y, z, ry, color);
    this.light(id, x + Math.sin(ry) * 0.55, y + 0.5, z + Math.cos(ry) * 0.55, color === 0xff8a28 ? WARM : color, 3.2 * power, 2);
  }
  column(id, x, z, r) {
    const R = ROOM[id];
    F.column(this.deco(id), x, z, R.ceil, r);
    this.block(id, x, z, r * 1.25);
    pillars.push({ x: R.cx + x, z: R.cz + z, r: r * 1.1 });
  }
  tablet(id, key, x, y, z, ry, color) {
    F.tablet(this.deco(id), x, y, z, ry, color);
    this.use(id, x + Math.sin(ry) * 0.9, z + Math.cos(ry) * 0.9, 2.1, { text: () => SAY.read, use: () => this.read(key), low: true });
  }
  // a bowl of fire on a foot; `royal`: the king puts it out when his crown burns
  fire(id, x, z, color, power, royal = false) {
    F.brazier(F.at(this.deco(id), x, 0, z));
    const g = this.piece(id, x, z, 0, (p) => F.seal((F.flame(p, 0xff7a20, 1.1), p)));
    g.position.y += 1.55;
    const l = this.light(id, x, 2.6, z, color, power, 3.2);
    l.royal = royal;
    this.flames.push({ g, l, phase: Math.random() * 9 });
    this.block(id, x, z, 0.85);
  }
  urn(id, x, z) {
    const n = this.urns.length, g = this.piece(id, x, z, n * 1.3, (p) => { F.urn(p, n); F.seal(p); });
    this.urns.push({ n, g, x: g.position.x, z: g.position.z, room: id, o: this.block(id, x, z, 0.32), down: false });
  }
  figure(id, who, x, z, start, goal) {
    const g = this.piece(id, x, z, 0, (p) => { F.figure(p, who); F.seal(p); });
    const f = (this.figures[who] = { who, g, x: g.position.x, z: g.position.z, start, goal, k: start, turn: start });
    this.block(id, x, z, 0.8);
    this.use(id, x, z, 2.5, { text: () => (this.st.statue ? null : SAY.turn[who]), use: () => { f.k++; sfx.grind?.(f); this.dust(f.x, f.z, 6); } });
  }
  lever(id, x, z) {
    const g = this.piece(id, x, z, 0, null);
    const { stone, dark, iron, gold } = F.C;
    drawLever(g, stone, dark, iron);
    const arm = F.at(g, 0, 0.85, 0);
    drawArm(arm, iron, gold);
    F.seal(g, true);
    this.leverArm = { g: arm, k: 0, t: 0 };
    this.block(id, x, z, 0.5);
    this.use(id, x, z, 2.3, { text: () => (this.st.statue ? null : SAY.lever), use: () => this.pullLever() });
  }
  tomb(id, x, z, ry) {
    const g = this.piece(id, x, z, ry, (p) => { F.sarcophagus(p); });
    const lid = F.at(g, 0, 0.92, 0);
    F.lid(lid);
    F.seal(g, true);
    this.tombs.push({ g, lid, x: g.position.x, z: g.position.z, ry, open: 0, want: 0 });
    for (const k of [-0.75, 0.05, 0.8]) this.block(id, x + Math.sin(ry) * k, z + Math.cos(ry) * k, 0.72);
  }
  // half of the king's seal, floating over a stand
  pedestal(id, x, z, key, queen = false) {
    const c = F.C, d = this.deco(id), y = queen ? 1.25 : 1.05, half = this.piece(id, x, z, 0, null);
    if (!queen) { drawStand(d, x, z, c); this.block(id, x, z, 0.6); }
    half.position.y += y + 0.5;
    drawHalf(half, key === 'oss' ? -1 : 1, c);
    F.seal(half);
    this.halves[key] = { g: half, y: half.position.y, taken: false };
    const l = this.light(id, x, y + 0.9, z, 0xffd060, 1.8, 1.6);
    l.half = key;
    this.use(id, x, z, 2.4, { text: () => (this.halves[key].taken ? null : SAY.take), use: () => this.takeHalf(key) });
  }
  chest(key, id, x, z, ry) {
    const g = this.piece(id, x, z, ry, (p) => { F.chestBase(p); });
    const lid = F.at(g, 0, 0.53, -0.36);
    F.chestLid(lid);
    F.seal(g, true);
    const o = this.block(id, x, z, 0.6), ready = { oss: () => this.st.oss, king: () => this.st.king, box: () => true }[key];
    this.chests[key] = { key, g, lid, o, x: g.position.x, z: g.position.z, open: 0, ready };
    this.use(id, x + Math.sin(ry) * 0.5, z + Math.cos(ry) * 0.5, 2.1, { text: () => (this.st.chests.includes(key) || !ready() ? null : SAY.chest), use: () => this.openChest(key) });
  }
  hour(id, h, x, z) {
    const g = this.piece(id, x, z, 0, (p) => { F.brazier(p); F.hourSign(p, h); F.seal(p); });
    const fire = this.piece(id, x, z, 0, (p) => { F.flame(p, F.HOUR_COLOR[h], 1.2); F.seal(p); });
    fire.position.y += 1.6;
    const l = this.light(id, x, 2.7, z, F.HOUR_COLOR[h], 4, 3.4);
    this.hours[h] = { h, x: g.position.x, z: g.position.z, l, lit: false };
    this.flames.push({ g: fire, l, phase: x });
    this.block(id, x, z, 0.85);
    this.use(id, x, z, 2.5, { text: () => (this.st.torches || this.hours[h].lit ? null : SAY.light[h]), use: () => this.lightHour(h) });
  }
  blade(id, x, phase) {
    const g = this.piece(id, x, 0, 0, (p) => { F.pendulum(p, 4.5); F.seal(p); });
    g.position.y += 5.35;
    this.blades.push({ g, x: g.position.x, z: g.position.z, phase, side: 1 });
  }
  spikes(id, x, z, phase) {
    F.spikePlate(F.at(this.deco(id), x, 0, z));
    const g = this.piece(id, x, z, 0, (p) => { F.spikes(p); F.seal(p); });
    this.plates.push({ g, x: g.position.x, y: g.position.y, z: g.position.z, phase, up: 0, state: 0 });
  }
  rest(id, x, z) {
    const g = this.deco(id), c = F.C;
    drawAltar(g, x, z, c);
    this.block(id, x, z, 0.9);
    const l = this.light(id, x, 2.6, z, 0xffd890, 3.6, 3);
    l.rest = true;
    this.use(id, x + 1, z, 2.5, { text: () => (this.rested ? null : SAY.rest), use: () => this.pray(x, z) });
  }
  // the short way back up, once the king sleeps
  wayOut(id, x, z) {
    const g = (this.exit = this.piece(id, x, z, 0, (p) => { drawExit(p, F.C); F.seal(p); }));
    const l = this.light(id, x, 2.2, z + 0.8, 0x80ffc8, 3, 3);
    l.exit = true;
    this.exitAt = { x: g.position.x, z: g.position.z + 1.2 };
    this.use(id, x, z + 1, 2.4, { text: () => (this.st.king ? SAY.leave : null), use: () => this.leave() });
  }
  // the still water of the flooded passage
  water(ids) {
    const mat = basic(0x1c4a48, 1, { transparent: true, opacity: 0.62 });
    mat.depthWrite = false;
    for (const id of ids) {
      const r = ROOM[id], m = new THREE.Mesh(new THREE.PlaneGeometry(r.w * T, r.h * T, r.w, r.h).rotateX(-PI / 2), mat);
      m.position.set(r.cx, WATER_Y, r.cz);
      m.renderOrder = -1; // under the warning marks on the bottom, which have to be seen through it
      this.rooms[id].add(m);
    }
    this.waterMat = mat;
  }

  buildGate(id) {
    const { at: [i, j, w, h], span, kind } = GATES[id];
    const x = OX + (i + w / 2) * T, z = OZ + (j + h / 2) * T, len = (span === 'x' ? w : h) * T, r = roomOfTile(i, j);
    const y = Math.min(floorOf(r, x - 0.9, z - 0.9), floorOf(r, x + 0.9, z + 0.9));
    const g = F.at(this.rooms[r.id], x, y, z, span === 'x' ? 0 : kind === 'crack' ? -PI / 2 : PI / 2);
    if (kind === 'door') { for (const s of [-1, 1]) { const leaf = F.at(g, (s * len) / 4, 0, 0); F.doorLeaf(leaf, s, len / 2 - 0.04, 5); } }
    else if (kind === 'crack') F.crackedWall(g, len, 3.9);
    else F.bars(g, len, 4.1);
    F.seal(g);
    this.gates[id] = { id, g, x, z, y, kind, room: r.id, shut: false, k: 0, hp: 2 };
  }
  // shut or open a gate; now: no movement, no sound (a save being loaded)
  gate(id, shut, now = false) {
    const g = this.gates[id];
    if (g.shut !== shut && !now) sfx[g.kind === 'door' ? 'grind' : 'gate']?.(g, g.kind === 'door' ? 2 : !shut);
    g.shut = shut;
    setGate(id, shut);
    if (now) g.k = shut ? 1 : 0;
  }

  // ---------------------------------------------------------------- a hunt was loaded
  start(save) {
    const c = save.crypt;
    this.st = save.crypt = c && c.cycle === save.cycle ? { ...blank(save.cycle), ...c } : blank(save.cycle);
    this.inside = !!realmAt(this.G.player.pos.x, this.G.player.pos.z);
    if (this.inside) this.build();
    if (this.built) this.restore();
    this.G.bus.emit('crypt', { inside: this.inside });
  }

  // everything as this hunt left it
  restore() {
    const s = this.st;
    const shut = { royal: !s.royal, statue: !s.statue, ossIn: false, ossOut: !s.oss, torch: !s.torches, crack: !s.crack, queenIn: false, queenOut: !s.queen, boss: false };
    for (const id in shut) this.gate(id, shut[id], true);
    this.gates.crack.hp = 2;
    for (const f of Object.values(this.figures)) f.k = f.turn = s.statue ? f.goal : f.start;
    this.leverArm.k = this.leverArm.t = s.statue ? 1 : 0;
    for (const u of this.urns) { u.down = s.urns.includes(u.n); u.g.visible = !u.down; u.o.r = u.down ? 0 : 0.32; }
    for (const t of this.tombs) t.open = t.want = s.oss ? 1 : 0;
    for (const k in this.halves) this.halves[k].taken = s[k];
    for (const c of Object.values(this.chests)) c.open = s.chests.includes(c.key) ? 1 : 0;
    this.lit = [];
    for (const h of Object.values(this.hours)) h.lit = s.torches;
    this.king = null;
    this.waking = -1;
    this.sitting.root.visible = !s.king;
    this.pose(0);
    this.rested = false;
    this.fresh = false; // the king fell in this descent
    this.fight = null; // { kind, wave, e } an ambush going on
    this.met = new Set(); // rooms whose creatures have shown up
    this.rocks?.forEach((r) => this.root.remove(r.g));
    this.rocks = [];
    this.later = []; // { t, fn }
    if (s.king && !s.paid) this.after(1.5, () => this.reward()); // the hunter fell, or the game closed, before the crown was handed over
    this.rockT = 2; this.dripT = 1; this.farT = 6; this.cold = 0;
    this.room = null;
    clearSpikes();
    this.paint();
  }

  save(toast = true) { this.G.campaign.checkpoint(toast); }
  after(t, fn) { this.later.push({ t, fn }); }

  // ---------------------------------------------------------------- in and out
  // the screen goes black, the hunter is somewhere else, the light comes back
  travel(go) {
    const t0 = performance.now(), veil = this.veil;
    let done = false;
    const once = () => { if (!done) { done = true; go(); } };
    this.G.openPanel({
      open: () => { veil.style.opacity = 1; },
      handle: () => {
        const t = performance.now() - t0;
        if (t > 480) once();
        return t < 900;
      },
      close: () => { once(); veil.style.opacity = 0; },
    });
  }

  barred() {
    const { campaign, enemies, player } = this.G, t = campaign.task || {};
    if (t.fight) return SAY.barredFight;
    if (t.guard || enemies.list.some((e) => !e.dying && e.name && flat(e.pos, player.pos) < 45)) return SAY.barredGuard;
    // the guards of a coffin are not left behind this way
    if (t.guarded && t.coffin && flat(t.coffin, player.pos) < 45 && enemies.list.some((e) => !e.dying && flat(e.pos, t.coffin) < 24)) return SAY.barredGuard;
    return null;
  }

  enter() {
    const no = this.barred();
    if (no) { sfx.deny(); this.G.hud.toast(no); return; }
    sfx.grind?.(DOOR, 0.8);
    this.travel(() => {
      this.build();
      this.restore();
      this.place(START.x, START.z, PI);
      this.inside = true;
      this.G.campaign.checkpoint(false);
      this.G.hud.message(SAY.title, this.st.king ? SAY.asleep : SAY.subtitle, 3.5);
      this.G.bus.emit('crypt', { inside: true });
    });
  }

  leave() {
    if (this.fight || this.king) { sfx.deny(); return; }
    for (const l of this.later.splice(0)) l.fn(); // whatever was still to come (a reward) comes now
    sfx.grind?.(this.G.player.pos, 0.8);
    this.travel(() => {
      this.inside = false;
      const p = this.G.world.openSpot(BACK.x, BACK.z, 0.8) || BACK;
      this.place(p.x, p.z, BACK.facing);
      this.G.campaign.checkpoint(false);
      this.G.bus.emit('crypt', { inside: false });
    });
  }

  place(x, z, facing) {
    const { player, enemies, texts } = this.G;
    enemies.reset();
    texts.clear();
    player.pos.set(x, groundAt(x, z), z);
    player.vel.set(0, 0, 0);
    player.facing = facing;
    this.G.look?.(facing + PI);
  }

  // ---------------------------------------------------------------- what the hunter does down there
  near(pos) {
    if (!this.inside) {
      const d = flat(pos, DOOR);
      return d < 2.8 && !this.G.player.dead ? { d, text: `⚰ ${SAY.enter}`, use: () => this.enter() } : null;
    }
    let best = null;
    const here = roomAt(pos.x, pos.z)?.id;
    for (const u of this.uses) {
      if (u.room !== here) continue;
      const text = u.text();
      if (!text) continue;
      const d = flat(u, pos) + (u.low ? 0.4 : 0);
      if (d < u.r && (!best || d < best.d)) best = { d, text, use: u.use, off: u.off() };
    }
    if (here === 'stairs' && pos.z > ROOM.stairs.z1 - 2.6 && !best) best = { d: 1, text: `⚰ ${SAY.leave}`, use: () => this.leave() };
    // the king's door
    const g = this.gates.royal;
    if (g.shut && here === 'hub' && flat(g, pos) < 4.4 && !best) {
      const n = (this.st.oss ? 0 : 1) + (this.st.queen ? 0 : 1);
      best = n ? { d: 1.5, text: `${SAY.locked} ${n} ${n > 1 ? SAY.halves : SAY.oneHalf}`, off: true, use: () => {} } : { d: 1.5, text: SAY.openDoor, use: () => this.openRoyal() };
    }
    return best;
  }

  read(key) {
    const w = WORDS[key];
    if (!this.st.read.includes(key)) this.st.read.push(key);
    sfx.paper?.();
    if (this.G.story?.read) this.G.story.read(w);
    else this.G.hud.message(w.title, w.text.replace(/\s*\n+\s*/g, ' · '), 9);
  }

  dust(x, z, n = 10, color = 0x8a8494) {
    this.G.fx.burst(v3(x, groundAt(x, z) + 0.3, z), color, n, { speed: 2.4, up: 1.6, gravity: -3, life: 0.6, size: 0.14 });
  }

  foe(kinds, x, z, o = {}) {
    const { campaign, enemies, world } = this.G, r = roomAt(x, z), p = world.openSpot(x, z, 0.55, 3);
    const at = p && roomAt(p.x, p.z) === r ? p : { x, z };
    const e = enemies.spawnAt(campaign.typeOf(kinds), at.x, at.z, { arrive: 'grave', elite: false, ...o });
    e.keep = true;
    return e;
  }
  get foes() { return this.G.enemies.list.filter((e) => !e.dying); }

  pullLever() {
    if (this.leverArm.t > 0) return;
    this.leverArm.t = 1;
    sfx.lever?.(this.gates.statue);
    const F3 = Object.values(this.figures);
    if (F3.every((f) => (f.k - f.goal) % 4 === 0)) {
      this.st.statue = true;
      this.after(0.7, () => {
        this.gate('statue', false);
        sfx.reward();
        this.G.hud.toast(SAY.rightLever);
        for (const f of F3) this.G.fx.burst(v3(f.x, 25, f.z), 0xffd070, 14, { speed: 2, up: 2, life: 0.8, size: 0.12 });
        this.save(false);
      });
      return;
    }
    this.after(0.7, () => {
      this.leverArm.t = 0;
      sfx.deny();
      if (this.foes.length > 2) return;
      this.G.hud.warn(SAY.wrongLever);
      const r = ROOM.statues;
      for (const [x, z] of [[0, -4], [-4, 6]]) this.foe(FOES, r.cx + x, r.cz + z);
    });
  }

  lightHour(h) {
    if (this.cold > 0) return;
    const H4 = this.hours, b = H4[h];
    b.lit = true;
    this.lit.push(h);
    sfx.ignite?.(b);
    this.G.fx.burst(v3(b.x, 24, b.z), F.HOUR_COLOR[h], 18, { speed: 2.5, up: 4, gravity: 1, life: 0.7, size: 0.16 });
    if (this.lit.every((k, i) => k === ORDER[i])) {
      if (this.lit.length < 4) return;
      this.st.torches = true;
      this.after(0.8, () => { this.gate('torch', false); sfx.reward(); this.G.hud.toast(SAY.rightLight); this.save(false); });
      return;
    }
    this.cold = 1.6;
    this.lit = [];
    this.after(0.7, () => {
      sfx.gust?.();
      for (const k of ORDER) {
        if (!H4[k].lit) continue;
        H4[k].lit = false;
        this.G.fx.burst(v3(H4[k].x, 23.8, H4[k].z), 0x9098a8, 12, { speed: 1.5, up: 2.5, gravity: 1, life: 1, size: 0.18 });
      }
      this.G.hud.warn(SAY.wrongLight);
      if (this.foes.length > 2) return;
      const r = ROOM.torches;
      for (const [x, z] of pick([[[0, -7], [-7, 1]], [[0, 7], [7, -1]]])) this.foe(FOES, r.cx + x, r.cz + z);
    });
  }

  // one of the halves of the seal: whoever guards it wakes
  takeHalf(key) {
    this.halves[key].taken = true;
    sfx.pickup();
    this.G.fx.ring(v3(this.G.player.pos.x, this.G.player.pos.y + 0.3, this.G.player.pos.z), 0xffd060, 3, 0.5);
    if (key === 'oss') {
      this.gate('ossIn', true);
      this.fight = { kind: 'oss', wave: 0, rest: 1.2 };
      this.G.hud.warn(SAY.ambush);
      sfx.rumble?.();
    } else {
      this.gate('queenIn', true);
      this.fight = { kind: 'queen', rest: 1.4, wave: 0 };
      sfx.rumble?.();
    }
  }

  // sets of creatures climb out of the sarcophagi, the captain with the last
  waves(dt) {
    const f = this.fight, left = this.foes.length;
    if (f.rest > 0 && (f.rest -= dt) > 0) return;
    const r = ROOM[f.kind === 'oss' ? 'ossuary' : 'queen'];
    if (f.kind === 'queen') {
      if (!f.wave) {
        f.wave = 1;
        const e = (f.e = this.foe(['wraith', 'bride'], r.cx, r.cz - 7.4, { arrive: 'mist' }));
        this.G.enemies.empower(e, { name: SAY.maid, hp: 3.2, scale: 1.12 });
        this.G.hud.message(SAY.maid, SAY.maidSay, 3.5);
        return;
      }
      if (f.wave === 1 && f.e && f.e.hp < f.e.maxHp * 0.5) { f.wave = 2; for (const s of [-1, 1]) this.foe(FOES, r.cx + s * 5, r.cz + 6); }
      if (left) return;
      this.won('queen', ['queenIn', 'queenOut']);
      return;
    }
    if (f.wave < 3 && left <= (f.wave === 0 ? 9 : f.wave === 1 ? 1 : 0)) {
      const set = [[FOES, FOES, ['ghoul']], [BOWS, FOES, FOES, ['ghoul']], [FOES, BOWS, 'captain']][f.wave++];
      f.rest = 1;
      const shut = this.tombs.filter((t) => !t.want || f.wave === 3);
      for (const k of set) {
        const t = shut.length ? shut.splice(Math.floor(Math.random() * shut.length), 1)[0] : pick(this.tombs), dir = Math.cos(t.ry);
        t.want = 1;
        sfx.grind?.(t, 0.7);
        this.dust(t.x, t.z, 16);
        const e = this.foe(k === 'captain' ? FOES : k, t.x + rnd(-0.6, 0.6), t.z + dir * 2.3);
        if (k === 'captain') {
          this.G.enemies.empower(e, { name: SAY.captain, hp: 4, scale: 1.3 });
          this.G.hud.message(SAY.captain, '', 2.5);
        }
      }
      return;
    }
    if (f.wave === 3 && !left) this.won('oss', ['ossIn', 'ossOut']);
  }
  won(key, gates) {
    this.fight = null;
    this.st[key] = true;
    for (const g of gates) this.gate(g, false);
    for (const t of this.tombs) if (key === 'oss') t.want = 1;
    sfx.reward();
    this.G.hud.message(SAY.seal, SAY.half[this.st.oss && this.st.queen ? 1 : 0], 4.5);
    this.after(1.2, () => this.save());
  }

  openRoyal() {
    this.st.royal = true;
    this.gate('royal', false);
    this.G.fx.shake += 0.4;
    sfx.bell(1);
    this.save(false);
  }

  openChest(key) {
    const c = this.chests[key], G = this.G;
    this.st.chests.push(key);
    sfx.reward();
    G.fx.burst(v3(c.x, c.g.position.y + 0.8, c.z), 0xffd060, 26, { speed: 3, up: 5, life: 0.9, size: 0.12 });
    const [souls, ...items] = { oss: [15, 'herbR', 'water'], box: [15, 'mixGR'], king: [40, 'mixGGG', 'incense', 'water'] }[key];
    for (let i = 0; i < souls / 5; i++) G.enemies.dropOrb(c.x + rnd(-1, 1), c.z + rnd(-1, 1));
    G.campaign.earn(souls - Math.floor(souls / 5));
    let full = false;
    for (const id of items) {
      if (G.inv.add(id)) continue;
      full = true;
      G.inv.pickups.spawn(id, G.player.pos.x + rnd(-1, 1), G.player.pos.z + rnd(-1, 1), { life: 600, pop: true });
    }
    G.hud.toast(`${items.map((id) => ITEMS[id].name).join(' · ')} · ✦ ${souls}${full ? ' · ' + SAY.full : ''}`);
    G.bus.emit('chest', {});
    if (key === 'box') {
      this.st.box = true;
      G.hud.message(SAY.box, SAY.boxSub, 5);
      sfx.musicBox?.(1);
    }
    this.save(false);
  }

  pray(x, z) {
    const { player: p, fx, hud, bus } = this.G, r = ROOM.vigil;
    this.rested = true;
    p.heal(p.maxHp);
    p.bolts = p.stats.maxBolts;
    p.stamina = p.stats.maxSt;
    sfx.bless();
    fx.burst(v3(r.cx + x, r.y + 2, r.cz + z), 0xffd080, 30, { speed: 3, up: 3, gravity: -0.5, life: 1.2, size: 0.12 });
    this.save(false);
    hud.toast(SAY.rested);
    bus.emit('rest', {});
  }

  // the blade passes: urns shatter, the cracked wall gives way
  swing(player, def) {
    if (!this.inside) return 0;
    const P = player.pos, fx = Math.sin(player.facing), fz = Math.cos(player.facing);
    let n = 0;
    const hit = (o, r) => { const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz) || 0.01; return d < def.range + r && (d < 1 || (dx * fx + dz * fz) / d > def.arc); };
    for (const u of this.urns) if (!u.down && roomAt(P.x, P.z)?.id === u.room && hit(u, 0.3)) { this.smash(u); n++; }
    const g = this.gates.crack;
    if (g.shut && hit({ x: g.x, z: Math.min(g.z + 1.6, Math.max(g.z - 1.6, P.z)) }, 0.5)) {
      n++;
      g.hp -= Math.max(1, def.dmg || 1);
      sfx.smash?.(g);
      this.G.fx.shake += 0.2;
      this.G.fx.burst(v3(g.x - 0.5, P.y + 1.4, P.z), 0x8a8a80, 16, { speed: 4, up: 3, life: 0.6, size: 0.18 });
      if (g.hp <= 0) {
        this.st.crack = true;
        this.gate('crack', false, true);
        sfx.rockfall?.(g);
        this.G.fx.shake += 0.6;
        for (const dz of [-1, 0, 1]) this.G.fx.burst(v3(g.x, g.y + 1.5, g.z + dz), dz ? 0x6a746c : 0xffb060, 20, { speed: 5, up: 4, life: 0.9, size: 0.26 });
        this.G.hud.toast(SAY.broke);
        this.G.bus.emit('smash', { kind: 'wall', x: g.x, z: g.z });
        this.save(false);
      }
    }
    return n;
  }
  smash(u) {
    u.down = true;
    u.g.visible = false;
    u.o.r = 0;
    this.st.urns.push(u.n);
    sfx.urn?.(u);
    const y = u.g.position.y, k = (u.n * 7 + 3) % 10;
    this.G.fx.burst(v3(u.x, y + 0.5, u.z), u.n % 2 ? 0xa8583a : 0x6a7a8a, 16, { speed: 4, up: 4, life: 0.7, size: 0.2 });
    if (k < 5) for (let i = 0; i < 1 + (k % 2); i++) this.G.enemies.dropOrb(u.x + rnd(-0.5, 0.5), u.z + rnd(-0.5, 0.5));
    else if (k < 8) this.G.inv.pickups.spawn(k === 5 ? 'herbR' : 'herbG', u.x, u.z, { life: 240, pop: true });
    else this.G.fx.burst(v3(u.x, y + 0.4, u.z), 0xd8ccaa, 10, { speed: 3, up: 3, life: 0.8, size: 0.14 });
    this.G.bus.emit('smash', { kind: 'urn', x: u.x, z: u.z });
  }

  // ---------------------------------------------------------------- every frame of play
  update(dt, s) {
    if (!this.inside) return;
    const G = this.G, P = G.player, en = G.enemies, slow = dt * en.timeScale;
    en.spawner.quiet = Math.max(en.spawner.quiet, 1);
    en.spawner.timer = 5;
    this.time += slow;
    this.cold = Math.max(0, this.cold - dt);
    for (const l of this.later.splice(0)) (l.t -= dt) <= 0 ? l.fn() : this.later.push(l);
    const r = roomAt(P.pos.x, P.pos.z);
    if (r && r !== this.room) this.arrive(r);
    if (this.fight) this.waves(dt);
    if (!this.st.king) this.traps(slow);
    if (r?.wet || ((r?.id === 'sink' || r?.id === 'rise') && P.pos.y < WATER_Y - 0.3)) this.flood(slow, r);
    // the king: he hears whoever gets close
    if (r?.id === 'throne' && !this.st.king && !this.king && this.waking < 0 && P.pos.z < ROOM.throne.z1 - 5) this.wake();
    if (this.waking >= 0) this.rise(dt);
    updateSpikes(slow);
    // what the dark says
    if ((this.dripT -= dt) <= 0) { this.dripT = r?.wet ? rnd(0.5, 1.6) : rnd(2, 7); sfx.drip?.({ x: P.pos.x + rnd(-9, 9), z: P.pos.z + rnd(-9, 9) }); }
    if ((this.farT -= dt) <= 0) { this.farT = rnd(9, 20); if (!this.king && !this.st.king) sfx.far?.({ x: P.pos.x + rnd(-24, 24), z: P.pos.z + rnd(-24, 24) }, Math.floor(rnd(0, 4))); }
  }

  arrive(r) {
    this.room = r;
    const st = this.st, C = ROOM[r.id];
    if (!st.seen.includes(r.id)) {
      st.seen.push(r.id);
      this.paint();
      const n = NAMES[r.id];
      if (n?.[1]) this.G.hud.message(n[0].toUpperCase(), n[1], 3);
    }
    if (st.king || this.met.has(r.id)) return;
    this.met.add(r.id);
    const f = (k, x, z, o) => this.foe(k, C.cx + x, C.cz + z, o);
    if (r.id === 'hub' && !st.oss && !st.queen) { f(FOES, -7, -1); f(FOES, 8, 2); }
    else if (r.id === 'statues' && !st.statue) f(['archer', 'ghoul'], 6.5, 6);
    else if (r.id === 'torches' && !st.torches) { f(['ghoul'], 0.2, 7.5); f(FOES, 7, -7.5); }
    else if (r.id === 'flood1' && !st.queen) f(['ghoul'], 2, 0);
    else if (r.id === 'flood2' && !st.queen) { this.G.hud.warn(SAY.drowned); f(['ghoul'], 0, 1); f(['ghoul'], 0, -5); if (!st.crack) this.after(3.5, () => { if (this.room?.wet && !st.crack) this.G.hud.toast(SAY.crack); }); }
    else if (r.id === 'back1' || r.id === 'back4') f(FOES, 0, 0);
  }

  // blades and spikes; all of it in the creatures' time, so a perfect dodge slows it down
  traps(dt) {
    const { player: p, enemies: en, fx } = this.G, P = p.pos;
    if (Math.abs(P.z - ROOM.gallery.cz) > 14 || P.x > ROOM.gallery.x1 + 14 || P.x < ROOM.gallery.x0 - 12) return;
    const near = P.x > ROOM.gallery.x0 - 1 && P.x < ROOM.gallery.x1 + 1 && Math.abs(P.z - ROOM.gallery.cz) < 2;
    const strike = (o, d, inside, close, dmg) => { if (inside || close) return en.strike({ pos: o, dmg }, p, inside, close, dmg * en.mods.dmg); };
    for (const b of this.blades) {
      const a = Math.sin(this.time * 2.5 + b.phase * PI * 2) * 0.86, z = b.z + Math.sin(a) * 4.5, y = b.g.position.y - Math.cos(a) * 4.5;
      b.a = a;
      const side = Math.sign(a);
      if (side !== b.side) { b.side = side; if (Math.abs(P.x - b.x) < 18) sfx.scythe?.(b); }
      if (near && y < P.y + 1.9) { const dx = Math.abs(P.x - b.x), dz = Math.abs(P.z - z); strike({ x: b.x + Math.sign(P.x - b.x) * -0.3, z: P.z - Math.cos(this.time * 2.5 + b.phase * PI * 2) }, 0, dx < 0.6 && dz < 1.3, dx < 1.1 && dz < 1.8, 24); }
      for (const e of en.list) if (!e.dying && !e.T.fly && Math.abs(e.pos.x - b.x) < 0.6 && Math.abs(e.pos.z - z) < 1.2 && !(e.cut > this.time)) { e.cut = this.time + 0.8; en.damage(e, 3, 0, Math.cos(this.time * 2.5 + b.phase * PI * 2), 8, 'blast'); }
    }
    const CYCLE = 3.1;
    for (const k of this.plates) {
      const t = (this.time / CYCLE + k.phase) % 1, st = t < 0.5 ? 0 : t < 0.68 ? 1 : 2; // down, clicking, out
      if (st !== k.state) {
        if (Math.abs(P.x - k.x) < 14 && k.z > ROOM.gallery.cz) st === 1 ? sfx.spikesArm?.(k) : st === 2 && sfx.spikesUp?.(k);
        if (st === 2 && near) fx.burst(v3(k.x, k.y + 0.2, k.z), 0x8a8494, 5, { speed: 2, up: 2, life: 0.4, size: 0.1 });
        k.state = st;
      }
      k.up += ((st === 2 ? 1 : st === 1 ? 0.16 : 0) - k.up) * (1 - Math.exp(-dt * (st === 2 ? 40 : 9)));
      if (st !== 2) continue;
      if (near && P.y < k.y + 0.7) { const dx = Math.abs(P.x - k.x), dz = Math.abs(P.z - k.z); strike(k, 0, dx < 1.05 && dz < 1.05, dx < 1.4 && dz < 1.4, 18); }
      for (const e of en.list) if (!e.dying && !e.T.fly && Math.abs(e.pos.x - k.x) < 1 && Math.abs(e.pos.z - k.z) < 1 && !(e.cut > this.time)) { e.cut = this.time + 1; en.damage(e, 2, 0, 0, 0, 'blast'); }
    }
  }

  // knee-deep in black water, and the ceiling is coming down
  flood(dt, r) {
    const { player: p, fx, hazards, enemies: en } = this.G, P = p.pos;
    p.slow(0.2, 0.66);
    const sp = Math.hypot(p.vel.x, p.vel.z);
    if (sp > 1 && Math.random() < dt * 9) fx.burst(v3(P.x, WATER_Y + 0.05, P.z), 0x5a9a94, 3, { speed: 1.6, up: 2, life: 0.4, size: 0.1 });
    if (this.st.king || !r.wet || (this.rockT -= dt) > 0) return;
    this.rockT = rnd(1.9, 3);
    const x = P.x + p.vel.x * 0.5 + rnd(-0.6, 0.6), z = P.z + p.vel.z * 0.5 + rnd(-0.6, 0.6), at = roomAt(x, z);
    if (!at?.wet) return;
    sfx.far?.({ x, z }, 2);
    fx.burst(v3(x, at.top - 0.3, z), 0x8a8a80, 8, { speed: 0.8, up: -0.5, life: 0.9, size: 0.1 });
    const g = F.at(this.root, x, at.top + 1, z, rnd(0, 6));
    F.boulder(g);
    F.seal(g);
    const rock = { g, y0: at.top + 1, y1: at.y + 0.35, t: 0, dur: 1.25, down: 0 };
    this.rocks.push(rock);
    hazards.warn({ x, z, r: 1.7, t: rock.dur, sure: true, onLand: () => {
      rock.down = 0.001;
      sfx.rockfall?.({ x, z });
      fx.shake += 0.35;
      fx.burst(v3(x, WATER_Y, z), 0x8ad0c8, 22, { speed: 4, up: 6, life: 0.7, size: 0.16 });
      const d = Math.hypot(P.x - x, P.z - z);
      en.strike({ pos: { x, z }, dmg: 22 }, p, d < 1.8, d < 3, 22 * en.mods.dmg);
      for (const e of en.near({ x, z }, 1.6)) en.damage(e, 3, 0, 0, 4, 'blast');
    } });
  }

  // ---------------------------------------------------------------- the king
  // the figure on the throne: 0 sitting, 1 standing in front of it
  pose(k) {
    const m = this.sitting, r = ROOM.throne;
    for (const key in SIT) { const [b, ax] = key.split('.'); if (m[b]) m[b].rotation[ax] = SIT[key] * (1 - k); }
    m.root.scale.setScalar(1.6);
    m.root.position.set(r.cx, r.y + 0.12 * (1 - k), r.cz - 9.9 + 3.1 * k);
  }
  wake() {
    this.waking = 0;
    this.gate('boss', true);
    sfx.kingWake?.();
    this.G.hud.message(KING, SAY.wake, 4);
  }
  rise(dt) {
    this.waking += dt / 2.4;
    this.pose(ease(clamp01((this.waking - 0.3) / 0.7)));
    if (this.waking < 1) return;
    this.waking = -1;
    this.sitting.root.visible = false;
    const en = this.G.enemies, r = ROOM.throne, e = (this.king = en.spawnAt('boneking', r.cx, r.cz - 6.8, { elite: false }));
    en.empower(e, { name: KING });
    e.poiseMax = e.T.poise;
    e.move = { id: 'wake', t: 0, dur: 1.4, tell: 0 };
    e.aim = 0;
    e.keep = true;
    e.onCall = () => this.raise();
    e.onRage = () => this.rage(e);
    sfx.boss?.();
    this.G.fx.shake += 0.6;
    this.G.fx.ring(e.pos, 0xffe0b0, 9, 0.7);
  }
  // soldiers answer him, three at most
  raise() {
    const r = ROOM.throne, n = this.foes.length - 1, two = this.king.stage >= 2;
    for (let i = n; i < (two ? 3 : 2); i++) this.foe(two && i === 1 ? BOWS : FOES, r.cx + (i % 2 ? 1 : -1) * rnd(7, 10.5), r.cz + rnd(-3, 7));
  }
  rage(e) {
    const { hud, fx } = this.G;
    for (const l of this.lights) if (l.royal) { l.on = false; fx.burst(v3(l.x, l.y - 0.4, l.z), 0x9098a8, 14, { speed: 1.5, up: 3, gravity: 1, life: 1, size: 0.2 }); }
    sfx.kingRage?.();
    if (!this.st.box) { hud.message(SAY.rageTitle, SAY.rage, 4); return; }
    // he knows that tune
    e.listening = 4.5;
    hud.message(SAY.tune, SAY.listen, 5);
    this.after(0.8, () => sfx.musicBox?.(1.4));
  }
  kingDown(e) {
    const { hud, enemies, fx } = this.G;
    this.king = null;
    this.st.king = true;
    this.fresh = true;
    clearSpikes();
    for (const o of enemies.list) if (o !== e && !o.dying) this.after(rnd(0.2, 0.9), () => { if (!o.dying) enemies.kill(o); });
    for (let i = 0; i < 6; i++) this.after(i * 0.25, () => fx.burst(v3(e.pos.x + rnd(-1, 1), e.pos.y + rnd(0.5, 2.5), e.pos.z + rnd(-1, 1)), i % 2 ? 0xffe0a0 : 0x70ffd0, 16, { speed: 2, up: 4, gravity: 2, life: 1.3, size: 0.16 }));
    this.after(1.2, () => { hud.message(SAY.down, SAY.downSub, 6); sfx.kingRest?.(); });
    this.after(3.4, () => {
      this.gate('boss', false);
      for (const l of this.lights) if (l.royal) l.on = true;
      this.reward();
    });
  }
  // the crown and the souls, once per cycle
  reward() {
    if (this.st.paid) return;
    const { hud, bus, campaign, relics } = this.G;
    this.st.paid = true;
    relics?.grant?.('coroa');
    campaign.earn(80);
    hud.toast(L('✦ 80 almas descansam com você', '✦ 80 souls rest with you'));
    bus.emit('cryptking', {});
    this.save(false);
  }

  // ---------------------------------------------------------------- every frame, menus included: only looks
  frame(dt, s) {
    if (!this.built) return;
    const G = this.G;
    this.root.visible = this.inside;
    G.fx.fireflies.visible = !this.inside;
    if (!this.inside) {
      if (this.lamp.power) { this.lamp.power = 0; for (const l of this.lights) l.power = l.k = 0; }
      return;
    }
    const P = G.player.pos, room = roomAt(P.x, P.z) || this.room || ROOM.stairs, sees = SEES[room.id], cut = cutView(P), t = performance.now() / 1000;
    for (const r of ROOMS) this.rooms[r.id].visible = sees.has(r.id);
    this.caps.visible = !!cut; // the tops of the cut walls
    // the hunter's lantern (held high and a little behind, so what is right in front does not burn out): strong in the dry rooms, choking down in the wet
    const want = room.wet ? 1.7 : room.id === 'throne' && this.king?.stage >= 2 ? 2.2 : 3.4;
    this.lampPower += (want - this.lampPower) * (1 - Math.exp(-dt * 1.5));
    const f = G.player.facing;
    Object.assign(this.lamp, { x: P.x - Math.sin(f) * 0.35, y: P.y + 2.5, z: P.z - Math.cos(f) * 0.35, power: this.lampPower });
    for (const l of this.lights) {
      if (l.half) l.on = !this.halves[l.half].taken;
      else if (l.rest) l.on = !this.rested;
      else if (l.exit) l.on = this.st.king;
      const on = l.on && sees.has(l.room) && (l.room === room.id || NEXT[room.id].has(l.room)) ? 1 : 0;
      l.k += (on - l.k) * (1 - Math.exp(-dt * 5));
      l.power = l.k < 0.02 ? 0 : l.base * l.k;
    }
    for (const h of Object.values(this.hours)) h.l.on = h.lit;
    for (const o of this.glows) {
      o.s.visible = o.on() && !cut?.(o.x, o.y, o.z);
      o.s.scale.setScalar(o.size * (0.9 + 0.1 * Math.sin(t * 11 + o.phase) * Math.sin(t * 6.1 + o.phase)));
    }
    for (const o of this.flames) { o.g.visible = o.l.on; o.g.scale.set(1, 0.9 + 0.16 * Math.sin(t * 13 + o.phase), 1); o.g.rotation.y = t * 1.3 + o.phase; }
    // gates: bars go up into the ceiling, the king's door sinks into the floor
    for (const g of Object.values(this.gates)) {
      const to = g.shut ? 1 : 0;
      if (g.k !== to) g.k += Math.sign(to - g.k) * Math.min(Math.abs(to - g.k), dt / (g.kind === 'door' ? 2.2 : g.shut ? 0.25 : 1.3));
      g.g.visible = g.k > 0.01;
      g.g.position.y = g.y + (g.kind === 'bars' ? 4.2 * (1 - g.k) : g.kind === 'door' ? -5.2 * (1 - g.k) : 0);
    }
    for (const o of Object.values(this.figures)) { o.turn += Math.sign(o.k - o.turn) * Math.min(Math.abs(o.k - o.turn), dt * 1.6); o.g.rotation.y = (o.turn * PI) / 2; }
    const a = this.leverArm;
    a.k += (a.t - a.k) * (1 - Math.exp(-dt * 12));
    a.g.rotation.x = -0.6 + a.k * 1.2;
    for (const o of this.tombs) { o.open += (o.want - o.open) * (1 - Math.exp(-dt * 3)); o.lid.position.x = o.open * 0.95; o.lid.position.y = 0.92 - Math.max(0, o.open - 0.5) * 0.7; o.lid.rotation.z = -o.open * 0.55; }
    for (const o of Object.values(this.halves)) { o.g.visible = !o.taken; o.g.position.y = o.y + Math.sin(t * 2) * 0.08; o.g.rotation.y = t * 1.2; }
    for (const c of Object.values(this.chests)) {
      const open = this.st.chests.includes(c.key) ? 1 : 0;
      c.open += (open - c.open) * (1 - Math.exp(-dt * 5));
      c.lid.rotation.x = -c.open * 1.9;
      c.g.visible = c.key !== 'king' || this.st.king;
      c.o.r = c.g.visible ? 0.6 : 0;
    }
    this.exit.visible = this.st.king;
    for (const b of this.blades) b.g.rotation.x = this.st.king ? 0 : -(b.a ?? 0);
    for (const k of this.plates) { k.g.position.y = k.y - 1.05 * (1 - (this.st.king ? 0 : k.up)); k.g.visible = !this.st.king && k.up > 0.03; }
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const r = this.rocks[i];
      r.t += dt;
      if (!r.down) r.g.position.y = r.y0 + (r.y1 - r.y0) * clamp01((r.t - r.dur + 0.45) / 0.45) ** 2;
      else if ((r.down += dt) > 0.05) r.g.position.y = r.y1 - Math.max(0, r.down - 2.5) * 0.8;
      if (r.down > 4) { this.root.remove(r.g); r.g.traverse((o) => o.geometry?.dispose()); this.rocks.splice(i, 1); }
    }
    this.waterMat.color.setHex(0x1c4a48).multiplyScalar(0.9 + 0.12 * Math.sin(t * 1.7));
  }

  // no sky down there: darkness, the lantern and a little of each room's own colour
  sky(env) {
    if (!this.inside) return;
    const P = this.G.player.pos, room = roomAt(P.x, P.z) || this.room, k = 1 - Math.exp(-env.dt * 1.5);
    const wet = room?.wet ? 1 : 0, big = room?.id === 'throne' || room?.id === 'hub' ? 1 : 0, calm = this.st.king ? 1 : 0;
    this.far = (this.far ?? 24) + ((wet ? 15 : big ? 38 : 31) - (this.far ?? 24)) * k;
    env.sky.set(wet ? 0x04100f : 0x07050d);
    env.fog.near = wet ? 2 : 5;
    env.fog.far = this.far;
    Object.assign(env.mist, { x: P.y + 60, y: 7, z: 1, w: 2.4 });
    env.sun.color.set(calm ? 0xb09a80 : 0x6a6a98);
    env.sun.intensity = 0.42 + calm * 0.15;
    env.sun.position.set(P.x + 14, P.y + 60, P.z + 20);
    env.hemi.color.set(wet ? 0x3a6a68 : 0x5a5480);
    env.hemi.intensity = wet ? 0.55 : 0.9 + calm * 0.2;
    env.stars.material.opacity = 0;
    env.moon.material.opacity = env.moonGlow.material.opacity = 0;
    env.tint.set(1, 1, 1);
  }

  // ---------------------------------------------------------------- the HUD and the maps
  get label() { return `${SAY.title} · ${NAMES[this.room?.id]?.[0] ?? ''}`; }

  objective() {
    const s = this.st, T3 = ROOM.throne, V = ROOM.vigil;
    if (this.king) return { text: `☠ ${L('Derrote', 'Defeat')}: ${KING}`, target: this.king.pos };
    if (this.fight) return { text: `☠ ${L('Sobreviva à emboscada', 'Survive the ambush')}` };
    if (s.king) return { text: `✝ ${SAY.asleep}`, target: this.fresh && this.room?.id === 'throne' ? this.exitAt : null };
    if (s.royal) return { text: L('☠ Encontre o rei, ao norte', '☠ Find the king, to the north'), target: this.room?.id === 'vigil' || this.room?.id === 'neck' ? (this.throneAt ??= { x: T3.cx, z: T3.cz - 4 }) : this.room?.id === 'throne' ? null : (this.vigilAt ??= { x: V.cx, z: V.cz }) };
    const n = (s.oss ? 1 : 0) + (s.queen ? 1 : 0);
    if (n < 2) return { text: `⛨ ${L('Reúna o selo do rei', "Gather the king's seal")} · ${n}/2` };
    return { text: L('⛨ Abra a porta do rei', "⛨ Open the king's door"), target: (this.royalAt ??= { x: this.gates.royal.x, z: this.gates.royal.z + 2 }) };
  }

  marks() {
    if (!this.inside) return [{ x: DOOR.x, z: DOOR.z, glyph: '⚰', color: this.st.king ? '#5a6a5a' : '#1c6a4a', size: 18 }];
    const s = this.st, out = [{ x: ROOM.stairs.cx, z: ROOM.stairs.z1 - 2, glyph: '▲', color: '#40e0a0', size: 18 }];
    const has = (id) => s.seen.includes(id);
    for (const c of Object.values(this.chests)) if (has({ oss: 'ossuary', box: 'hidden', king: 'throne' }[c.key]) && !s.chests.includes(c.key) && c.ready()) out.push({ x: c.x, z: c.z, glyph: '■', color: '#e0a838', size: 16 });
    if (has('vigil')) out.push({ x: ROOM.vigil.cx - 3, z: ROOM.vigil.cz, glyph: '†', color: this.rested ? '#6a6050' : '#ffd080', size: 20 });
    if (has('hub') && !s.royal) out.push({ x: this.gates.royal.x, z: this.gates.royal.z, glyph: '⛨', color: '#e0a838', size: 18 });
    if (s.king && this.exitAt) out.push({ ...this.exitAt, glyph: '▲', color: '#40e0a0', size: 18 });
    return out;
  }

  // the plan of the rooms already seen, drawn in place of the valley's map
  get chart() { return this.inside ? this.plan : null; }
  paint() {
    const K = 5, x0 = OX - 1, z0 = -25, x1 = OX + W * T + 1, z1 = z0 + ((x1 - x0) * 478) / 464;
    const c = (this.plan ??= { canvas: document.createElement('canvas'), x0, z0, x1, z1, range: 34, labels: [] });
    const cv = c.canvas, g = ((cv.width = (x1 - x0) * K), (cv.height = Math.round((z1 - z0) * K)), cv.getContext('2d'));
    const seen = new Set(this.st.seen);
    g.fillStyle = '#17131f';
    g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = 'rgba(120, 104, 150, 0.10)';
    for (let i = 0; i < 500; i++) g.fillRect((i * 733) % cv.width, (i * 397) % cv.height, 3, 2);
    const cell = (i, j, m) => g.fillRect((OX + i * T - x0) * K - m, (OZ + j * T - z0) * K - m, T * K + m * 2, T * K + m * 2);
    const each = (fn) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const r = roomOfTile(i, j); if (r && seen.has(r.id)) fn(i, j, r); } };
    g.fillStyle = '#c8b48a'; each((i, j) => cell(i, j, 4));
    each((i, j, r) => { g.fillStyle = r.wet ? '#33615e' : r.ramp ? '#55486a' : '#6a5a80'; cell(i, j, 0); });
    g.fillStyle = 'rgba(20, 14, 28, 0.45)';
    each((i, j, r) => { if (r.steps) for (let n = 0; n < 4; n++) g.fillRect((OX + i * T - x0) * K, (OZ + j * T - z0) * K + (n * T * K) / 4, T * K, 1); });
    c.labels = ROOMS.filter((r) => seen.has(r.id) && NAMES[r.id]?.[1] !== '' || (r.id === 'throne' && seen.has('throne'))).map((r) => ({ x: r.cx, z: r.cz, text: NAMES[r.id][0] }));
    c.name = '';
    this.charted = (this.charted || 0) + 1;
  }
}

// ------------------------------------------------------------------ a few pieces that belong to the play
function drawLever(p, stone, dark, iron) {
  box(p, 0.9, 0.5, 0.9, dark, 0, 0.25, 0);
  box(p, 0.7, 0.5, 0.7, stone, 0, 0.6, 0);
  box(p, 0.16, 0.12, 0.6, iron, 0, 0.88, 0);
}
function drawArm(p, iron, gold) {
  box(p, 0.09, 1.0, 0.09, iron, 0, 0.5, 0);
  cyl(p, 0.13, 0.13, 0.26, 6, gold, 0, 1.05, 0, { rz: PI / 2 });
}
function drawStand(p, x, z, c) {
  box(p, 1.3, 0.25, 1.3, c.dark, x, 0.12, z);
  cyl(p, 0.34, 0.46, 0.7, 8, c.stone, x, 0.55, z);
  box(p, 0.95, 0.16, 0.95, c.pale, x, 0.96, z);
}
function drawHalf(p, side, c) { // half of a gold disc, broken down the middle
  for (let i = 0; i < 5; i++) { const a = side * (0.3 + i * 0.62); box(p, 0.2, 0.24, 0.09, c.gold, Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0, { rz: -a, glow: 1.3 }); }
  box(p, 0.24, 0.42, 0.07, 0xffe08a, side * 0.14, 0, 0, { glow: 1.1 });
  box(p, 0.1, 0.1, 0.12, c.red, side * 0.16, 0.05, 0, { glow: 1.6 });
}
function drawAltar(p, x, z, c) {
  box(p, 1.7, 0.3, 1.7, c.dark, x, 0.15, z);
  box(p, 1.2, 0.8, 1.2, c.stone, x, 0.7, z);
  box(p, 1.4, 0.14, 1.4, c.pale, x, 1.16, z);
  cyl(p, 0.16, 0.2, 1.0, 7, 0xf0e4c8, x, 1.7, z);
  cyl(p, 0, 0.09, 0.36, 5, 0xffc860, x, 2.4, z, { glow: 3 });
  F.candles(p, x - 0.42, z - 0.4, 4, 0xffb850, 2);
  for (const [a, b] of [[-0.5, 0.45], [0.5, -0.4], [0.5, 0.5]]) { cyl(p, 0.05, 0.06, 0.3, 5, 0xe8dcc0, x + a, 1.38, z + b); cyl(p, 0, 0.04, 0.12, 4, 0xffb850, x + a, 1.6, z + b, { glow: 3 }); }
}
function drawExit(p, c) {
  box(p, 2.2, 3.3, 0.12, 0x9affd0, 0, 1.75, 0.06, { glow: 1.5 });
  for (const s of [-1, 1]) box(p, 0.5, 3.8, 0.6, c.stone, s * 1.35, 1.9, 0.2);
  box(p, 3.4, 0.5, 0.7, c.stone, 0, 3.9, 0.22);
  for (let i = 0; i < 3; i++) box(p, 2.2, 0.14 * (3 - i), 0.4, c.dark, 0, 0.07 * (3 - i), 0.3 + i * 0.4);
}
