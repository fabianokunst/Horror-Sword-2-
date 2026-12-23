// Who comes for the hunter, when and how. The night breathes: a lull with a straggler or two, a rise with small
// groups, then a wave — a whole pack at once, out of the graves, the mist, the sky or from both flanks — and a lull
// again to loot and catch one's breath. By day the valley is almost quiet.
//
// The campaign decides the raw material (enemies.update gets it as `spawn`): night and day pools of creature types,
// how many may be alive (max) and the pace (interval, seconds). A pack can come as soon as every type in it is in the
// pool, so a chapter that adds a creature unlocks its packs by itself. Omens (omens.js) push packs with `favor`.
import { L } from './i18n.js';

const LULL = [16, 24], RISE = [10, 15], WAVE = 26; // seconds each beat lasts (a wave ends earlier, once most of it is down)
const HUSH = 9; // the first seconds of a lull nobody comes at all: time to loot, talk, read, look around
const DAY = 16; // seconds between two stragglers by day

// of: the creatures; how: 'grave' (out of the ground, close), 'mist' (close, from the sides), 'sky', 'walk' (one group
// from afar), 'flank' (two groups from opposite sides); w: weight; text: what the hunter notices
export const PACKS = [
  { id: 'horde', of: ['ghoul', 'ghoul', 'ghoul', 'ghoul'], how: 'grave', w: 3, text: L('A terra se abre: os mortos se erguem!', 'The earth opens: the dead rise!') },
  { id: 'swarm', of: ['bat', 'bat', 'bat', 'bat', 'bat', 'bat'], how: 'sky', w: 1.5, text: L('Um enxame de morcegos desce do céu!', 'A swarm of bats descends from the sky!') },
  { id: 'pack', of: ['wolf', 'wolf', 'wolf'], how: 'flank', w: 2, sound: 'howl', text: L('Uivos dos dois lados: a matilha cerca você!', 'Howls on both sides: the pack surrounds you!') },
  { id: 'court', of: ['vampire', 'vampire', 'vampire'], how: 'mist', w: 2, sound: 'blink', text: L('A névoa se fecha: vampiros à espreita!', 'The mist closes in: vampires on the prowl!') },
  { id: 'escort', of: ['vampire', 'ghoul', 'ghoul', 'ghoul'], how: 'walk', w: 1.5, text: L('Um vampiro lidera seus carniçais!', 'A vampire leads its ghouls!') },
  { id: 'coven', of: ['witch', 'witch', 'ghoul', 'ghoul'], how: 'walk', w: 1.5, text: L('Bruxas! Derrube-as primeiro.', 'Witches! Bring them down first.') },
  { id: 'choir', of: ['bride', 'bride', 'bat', 'bat'], how: 'sky', w: 1.5, text: L('Um canto gelado vem do alto...', 'A chilling song comes from above...') },
];
export const registerPack = (p) => { PACKS.push(p); };
// these run away, wander off or stand still while watched: no use in a group that has to be brought down (encounters)
export const LONERS = ['thief', 'listener', 'scarecrow'];

const rnd = (a, b) => a + Math.random() * (b - a);

export class Spawner {
  constructor(enemies) {
    this.en = enemies;
    this.onWave = null; // (pack) — main.js: warning on the HUD
    this.favor = null; // omens: { packId: weight multiplier }
    this.reset();
  }

  reset() {
    this.beat = 'lull';
    this.left = 5; // of the current beat
    this.timer = 3; // to the next arrival
    this.wave = [];
    this.waves = 0;
    this.last = '';
    this.met = {}; // when each of the rare ones (T.rare) last came
    this.pool = null; // the creatures that may come now
    this.quiet = 0; // > 0: an encounter (events.js) or an objective has its own creatures; only stragglers meanwhile
  }

  to(beat, left) { this.beat = beat; this.left = left; }

  update(dt, player, nightAmt, S) {
    const en = this.en, px = player.pos.x, pz = player.pos.z;
    this.timer -= dt;
    this.quiet = Math.max(0, this.quiet - dt);
    this.pool = nightAmt > 0.5 ? S.night : S.day;
    if (player.dead) return;
    let alive = 0;
    for (const e of en.list) if (!e.dying) alive++;
    const max = Math.min(26, Math.floor(1 + nightAmt * S.max));
    if (nightAmt <= 0.5) {
      this.to('lull', 6);
      if (this.timer > 0) return;
      this.timer = DAY;
      if (alive < max) this.one(S.day, px, pz);
      return;
    }
    if (this.quiet > 0) {
      if (this.timer <= 0) { this.timer = S.interval * 3; if (alive < max * 0.6) this.one(S.night, px, pz); }
      return;
    }
    this.left -= dt;
    if (this.beat === 'lull') {
      if (this.timer <= 0) { this.timer = S.interval * 2.5; if (alive < Math.max(2, max * 0.3)) this.one(S.night, px, pz); }
      if (this.left <= 0) this.to('rise', rnd(...RISE));
    } else if (this.beat === 'rise') {
      if (this.timer <= 0) {
        this.timer = S.interval;
        if (alive < max) this.one(S.night, px, pz, Math.random() < 0.4 ? 2 : 1);
      }
      // the wave waits for a little room, so it never lands on top of a full fight
      if (this.left <= 0 && (alive <= Math.max(3, max * 0.6) || this.left < -12)) this.send(this.choose(S.night), px, pz, S.max);
    } else {
      let up = 0;
      for (const e of this.wave) if (!e.dying && en.list.includes(e)) up++;
      if (up <= this.wave.length * 0.34 || this.left <= 0) { this.wave.length = 0; this.to('lull', rnd(...LULL)); this.timer = HUSH; }
    }
  }

  // one straggler (or a couple) from afar; ghouls sometimes come out of the ground close by
  one(pool, px, pz, n = 1) {
    const en = this.en, now = en.clock;
    // (the rare ones let the others pass first)
    pool = pool.filter((t) => !en.TYPES[t].rare || !(now - this.met[t] < en.TYPES[t].rare));
    if (!pool.length) return;
    const type = pool[Math.floor(Math.random() * pool.length)];
    if (en.TYPES[type].rare) { this.met[type] = now; n = 1; }
    if (type === 'bat') n = 3;
    const near = !!en.TYPES[type].digs && Math.random() < 0.45;
    let e = null;
    for (let i = 0; i < n; i++) e = near ? this.place(type, px, pz, 10, 17, 'grave') : en.spawn(type, px, pz) || e;
    if (type === 'wolf' && e && Math.random() < 0.5) en.sfx.howl(e.pos);
  }

  // a pack whose every creature is in the pool, seldom the same twice in a row
  choose(pool) {
    const list = PACKS.filter((p) => p.of.every((t) => pool.includes(t)));
    if (!list.length) return null;
    const w = list.map((p) => p.w * (p.id === this.last ? 0.25 : 1) * (this.favor?.[p.id] ?? 1));
    let x = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < list.length - 1 && (x -= w[i]) > 0) i++;
    return list[i];
  }

  // The pack arrives. `density` (the chapter's) trims it early in the hunt and swells it later. Also used by the
  // encounters: send(PACKS.find(...), x, z, density, quiet). Returns the creatures that found a place.
  send(pack, px, pz, density = 8, quiet = false) {
    this.to('wave', WAVE);
    this.wave = [];
    if (!pack) return this.wave;
    this.last = pack.id;
    this.waves++;
    const of = [...pack.of];
    if (density < 7 && of.length > 2) of.pop();
    if (density >= 11) of.push(of[of.length - 1]);
    if (density >= 15) of.push(of[0]);
    const a = Math.random() * Math.PI * 2;
    of.forEach((type, i) => {
      const e = this.arrive(type, px, pz, pack.how, a + (pack.how === 'flank' && i % 2 ? Math.PI : 0));
      if (e) this.wave.push(e);
    });
    if (this.wave.length && !quiet) {
      if (pack.sound) this.en.sfx[pack.sound]?.(this.wave[0].pos);
      this.onWave?.(pack);
    }
    return this.wave;
  }

  arrive(type, px, pz, how, a) {
    const at = (d) => [px + Math.sin(a) * d, pz + Math.cos(a) * d];
    if (how === 'grave') return this.place(type, px, pz, 8, 15, this.en.TYPES[type].fly ? 'sky' : 'grave');
    if (how === 'mist') return this.place(type, px, pz, 11, 17, 'mist');
    if (how === 'sky') return this.place(type, px, pz, 14, 24, this.en.TYPES[type].fly || this.en.TYPES[type].wings ? 'sky' : null);
    const [x, z] = at(how === 'flank' ? 32 : 38);
    return this.place(type, x, z, 0, 7, null) || this.en.spawn(type, px, pz);
  }

  // a spot in the ring that is open ground (not inside a wall), or null
  place(type, px, pz, minD, maxD, arrive) {
    const en = this.en;
    for (let i = 0; i < 6; i++) {
      const p = en.world?.spawnPoint(px, pz, minD, maxD);
      if (p && !en.nav?.blockedAt(p.x, p.z)) return en.spawn(type, p.x, p.z, 0, 0.5, { arrive });
    }
    return null;
  }
}
