// Campaign director: chapters and their steps, enemy scaling, XP/level-ups, checkpoints and NG+ cycles.
// The things a chapter asks the hunter to light, break or hold in the valley are in quests.js.
import { groundAt } from './world.js';
import { siteKind } from './quests.js';
import { sfx } from './audio.js';
import {
  DIFFICULTIES, PERKS, computeStats, rankOf, addXp, xpToNext, rollPerks,
  newSave, writeSave, clearSave, cloneSave, updateRecords,
} from './progress.js';
import { L } from './i18n.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
export const roman = (n) => ROMAN[n - 1] || String(n);

// One chapter per step of the hunt. After the Count falls, the next cycle replays them with stronger
// creatures, more elites and every creature type roaming (see applyScaling / spawnConfig).
// `rune`: the sword rune revealed when the chapter is completed (runes.js).
export const CHAPTERS = [
  {
    title: L('A Primeira Noite', 'The First Night'), intro: L('O sol se põe sobre a Transilvânia...', 'The sun sets over Transylvania...'),
    rune: 'brasa',
    steps: [
      {
        kind: 'sites', site: 'bonfire', text: L('Acenda as fogueiras de Borgo', 'Light the bonfires of Borgo'),
        calls: [['ghoul', 'ghoul'], ['ghoul', 'ghoul', 'bat', 'bat']],
        tips: [L('♨ O fogo cura quem luta perto dele e queima as criaturas', '♨ The fire mends whoever fights beside it and burns the creatures')],
      },
      { kind: 'survive', say: [L('AS FOGUEIRAS ARDEM', 'THE BONFIRES BURN'), L('Lute perto do fogo e sobreviva até o amanhecer.', 'Fight by the fire and survive until dawn.')] },
    ],
    density: 6, night: ['ghoul', 'ghoul', 'ghoul', 'bat', 'thief'], day: ['ghoul'],
  },
  {
    title: L('O Cemitério', 'The Cemetery'), intro: L('Três túmulos profanados mantêm os mortos de pé.', 'Three profaned tombs keep the dead on their feet.'),
    rune: 'sangria',
    steps: [
      {
        kind: 'sites', site: 'tomb', text: L('Quebre os túmulos profanados', 'Break the profaned tombs'),
        wakes: [null, null, { type: ['necromancer', 'vampire'], name: L('O COVEIRO', 'THE GRAVEDIGGER'), say: L('Ele enterrou todos eles. Agora os chama de volta.', 'He buried them all. Now he calls them back.'), hp: 3.5, scale: 1.2, shade: true, arrive: 'grave', escort: ['ghoul', 'ghoul', 'ghoul'] }],
      },
      {
        kind: 'coffin', id: 'cemetery', place: L('do Cemitério', 'in the Cemetery'),
        say: [L('O SELO SE PARTE', 'THE SEAL BREAKS'), L('O caixão do Conde está exposto entre as lápides.', "The Count's coffin lies bare among the headstones.")],
        guards: [{ type: 'vampire', n: 2, arrive: 'mist' }, { type: 'ghoul', n: 3, arrive: 'grave' }],
      },
    ],
    density: 8, night: ['ghoul', 'ghoul', 'vampire', 'vampire', 'bat', 'bat', 'skeleton', 'skeleton', 'thief'], day: ['ghoul', 'ghoul', 'thief'],
  },
  {
    title: L('Uivos no Moinho', 'Howls at the Mill'), intro: L('Os batedores da matilha vigiam a estrada do moinho.', "The pack's scouts watch the road to the mill."),
    rune: 'tempestade',
    steps: [
      {
        kind: 'hunt', text: L('Cace os batedores da matilha', "Hunt down the pack's scouts"),
        foes: [
          { at: [52, 84], type: 'wolf', name: L('OLHO BRANCO', 'WHITE EYE'), say: L('O mais veloz da matilha.', 'The fastest of the pack.'), hp: 1.4, scale: 1.1, elite: 'veloz', sound: 'howl' },
          { at: [34, 6], type: 'wolf', name: L('PELE DE FERRO', 'IRON HIDE'), say: L('Golpes carregados quebram a armadura.', 'Charged blows break its armor.'), hp: 1.4, scale: 1.2, elite: 'blindado', sound: 'howl' },
          { at: [92, -48], type: 'wolf', name: L('MANDÍBULA RUBRA', 'RED JAW'), say: L('Ele se cura do sangue que tira.', 'It heals from the blood it draws.'), hp: 1.4, scale: 1.2, elite: 'vampirico', sound: 'howl', escort: ['wolf'] },
        ],
      },
      {
        kind: 'coffin', id: 'windmill', place: L('do Moinho', 'at the Mill'),
        say: [L('A MATILHA RECUA', 'THE PACK FALLS BACK'), L('O Alfa espera junto ao caixão, no moinho queimado.', 'The Alpha waits by the coffin, at the burnt mill.')],
        guards: [{ type: 'wolf', name: L('LOBO ALFA', 'ALPHA WOLF'), hp: 6, scale: 1.5 }, { type: 'wolf', n: 2 }],
      },
    ],
    density: 10, night: ['wolf', 'wolf', 'ghoul', 'ghoul', 'vampire', 'bat', 'witch', 'scarecrow', 'scarecrow', 'skeleton', 'archer', 'thief'], day: ['ghoul', 'wolf', 'scarecrow'],
  },
  {
    title: L('As Noivas da Abadia', 'The Brides of the Abbey'), intro: L('Três velas negras ardem entre as ruínas, uma por noiva.', 'Three black candles burn among the ruins, one for each bride.'),
    rune: 'geada',
    steps: [
      {
        kind: 'sites', site: 'candle', text: L('Apague as velas negras', 'Snuff the black candles'),
        wakes: [
          { type: 'bride', name: L('NOIVA DO INVERNO', 'THE WINTER BRIDE'), say: L('O chão congela sob os passos dela.', 'The ground freezes beneath her.'), hp: 1.1, scale: 1.1, elite: 'gelido', shade: true, arrive: 'sky' },
          { type: 'bride', name: L('NOIVA DA TORMENTA', 'THE STORM BRIDE'), say: L('Saia dos círculos: o raio cai onde você está.', 'Leave the circles: lightning falls where you stand.'), hp: 1.1, scale: 1.1, elite: 'tormenta', shade: true, arrive: 'sky' },
          { type: 'bride', name: L('NOIVA DE SANGUE', 'THE BLOOD BRIDE'), say: L('Cada golpe que ela acerta a cura.', 'Every blow she lands heals her.'), hp: 1.3, scale: 1.15, elite: 'vampirico', shade: true, arrive: 'sky' },
        ],
      },
      {
        kind: 'coffin', id: 'abbey', place: L('da Abadia', 'in the Abbey'),
        say: [L('A ÚLTIMA VELA SE APAGA', 'THE LAST CANDLE DIES'), L('Nada mais protege o caixão no altar... quase nada.', 'Nothing guards the coffin at the altar anymore... almost nothing.')],
        guards: [{ type: ['wraith', 'bride'], name: L('A ABADESSA', 'THE ABBESS'), hp: 4, scale: 1.25, shade: true, arrive: 'mist' }, { type: 'vampire', n: 2, arrive: 'mist' }],
      },
    ],
    density: 11, night: ['bride', 'vampire', 'vampire', 'bat', 'bat', 'wolf', 'ghoul', 'witch', 'wraith', 'wraith', 'skeleton', 'archer', 'thief'], day: ['ghoul', 'wolf', 'scarecrow', 'thief'],
  },
  {
    title: L('Lua de Sangue', 'Blood Moon'), intro: L('O selo do castelo bebe de três altares de sangue.', "The castle's seal drinks from three blood altars."),
    bloodMoon: true, gate: true, rune: 'aurora',
    steps: [
      { kind: 'sites', site: 'altar', text: L('Purifique os altares de sangue', 'Purify the blood altars'), tips: [L('✠ Um elo do selo se partiu', '✠ One link of the seal is broken'), L('✠ O portão do castelo estremece', '✠ The castle gate trembles')] },
      {
        kind: 'hunt', text: L('Derrube os vigias do portão', 'Bring down the watchers of the gate'),
        say: [L('OS VIGIAS DESPERTAM', 'THE WATCHERS WAKE'), L('Só a pedra ainda guarda o portão do castelo.', 'Only stone still guards the castle gate.')],
        foes: [
          { at: [-8, -165], type: ['gargoyle', 'vampire'], name: L('VIGIA DO OESTE', 'WATCHER OF THE WEST'), hp: 2, scale: 1.15, shade: true, elite: 'tormenta' },
          { at: [8, -165], type: ['gargoyle', 'vampire'], name: L('VIGIA DO LESTE', 'WATCHER OF THE EAST'), hp: 2, scale: 1.15, shade: true, elite: 'explosivo' },
        ],
      },
    ],
    density: 13, night: ['ghoul', 'vampire', 'vampire', 'bat', 'bat', 'wolf', 'wolf', 'bride', 'witch', 'gargoyle', 'gargoyle', 'wraith', 'skeleton', 'archer', 'listener', 'thief'], day: ['ghoul', 'wolf', 'wolf', 'scarecrow', 'gargoyle'],
  },
  {
    title: L('O Conde Drácula', 'Count Dracula'), intro: L('O portão está aberto. Ele espera por você.', 'The gate is open. He is waiting for you.'),
    steps: [{ kind: 'boss' }], bloodMoon: true,
    density: 9, night: ['vampire', 'vampire', 'bat', 'bat', 'bride', 'witch', 'gargoyle', 'wraith', 'listener'], day: ['ghoul', 'wolf', 'gargoyle'],
  },
];

const DUSK = 0.44; // time of day a new hunt starts at, a few seconds before nightfall
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const coffinOf = (ch) => ch.steps.find((s) => s.kind === 'coffin')?.id;
const siteOf = (ch) => ch.steps.find((s) => s.kind === 'sites')?.site;

export class Campaign {
  constructor({ world, enemies, player, hud, fx, quests, bus }) {
    Object.assign(this, { world, enemies, player, hud, fx, quests, bus });
    this.home = { x: player.pos.x, z: player.pos.z, facing: player.facing };
    this.save = newSave();
    this.snapshot = cloneSave(this.save); // state at the last checkpoint, restored on death
    this.diff = DIFFICULTIES.normal;
    this.task = null;
    this.spawn = null;
    this.offer = null;
    this.dayT = DUSK;
    this.isNight = false;
    this.inv = null; // optional inventory with save()/load()
    this.blade = null; // optional sword runes (runes.js) with load()/grant()
    this.onVictory = null;
    // for the systems around the core (extras.js): what they change in the hunter's stats and in who roams the
    // valley, the save keys that survive a fall on easy, and the night's title card (night) => [title, sub] | null
    this.statMods = []; // (stats, save) => {}, then refreshStats()
    this.spawnMods = []; // (config) => {}, then refreshSpawn()
    this.scaleMods = []; // (enemies.mods) => {}, then applyScaling()
    this.growth = ['level', 'xp', 'picks', 'perks', 'purse', 'runes'];
    this.nightBanner = null;
    quests.onDone = (s) => this.siteDone(s);
    quests.locked = () => this.task.guard && `${this.task.guard.name} ${L('ainda está de pé', 'still stands')}`;
    this.setupChapter();
    // every soul is experience and one coin for Borgo's merchant
    enemies.onSoul = (xp) => {
      this.save.purse = (this.save.purse || 0) + 1;
      this.gainXp(xp);
    };
    world.onCoffinDestroyed = (c) => this.coffinDestroyed(c);
    world.onCoffinSealed = () => {
      sfx.deny();
      hud.toast(L('✝ Selado por magia antiga — ainda não é a hora deste caixão', '✝ Sealed by old magic — this coffin’s time has not come'));
    };
  }

  get chapter() { return CHAPTERS[this.save.chapter]; }
  get step() { const S = this.chapter.steps; return S[Math.min(this.save.step || 0, S.length - 1)]; }
  get global() { return this.save.cycle * CHAPTERS.length + this.save.chapter; }
  get bloodMoon() { return !!this.chapter.bloodMoon; }
  get tag() {
    const c = this.save.cycle;
    return `${c ? `${L('CICLO', 'CYCLE')} ${roman(c + 1)} · ` : ''}${L('CAP.', 'CH.')} ${roman(this.save.chapter + 1)}`;
  }
  get hunter() {
    const s = this.save;
    return { level: s.level, xp: s.xp, next: xpToNext(s.level), rank: rankOf(s.level) };
  }

  // Puts a save into the world (hunter, position, coffins, gate) and returns the time of day to resume at.
  start(save) {
    this.save = save;
    this.diff = DIFFICULTIES[save.difficulty];
    this.snapshot = cloneSave(save);
    this.offer = null;
    this.dayT = save.dayT ?? DUSK;
    const p = this.player, at = save.pos || this.home;
    p.applyStats(this.stats());
    p.reset();
    p.setRank(rankOf(save.level));
    p.pos.set(at.x, groundAt(at.x, at.z), at.z);
    p.facing = at.facing;
    this.enemies.reset();
    this.enemies.kills = save.stats.kills;
    this.enemies.souls = save.stats.souls;
    this.applyScaling();
    this.restoreWorld();
    this.setupChapter();
    // the untouched inventory of the first start is the kit every brand-new hunt begins with
    this.freshInv ??= this.inv?.save?.();
    this.inv?.load?.(save.inventory || this.freshInv);
    // the runes this hunt has earned (saves from before the runes get theirs from the chapters already done)
    const done = save.cycle > 0 ? CHAPTERS : CHAPTERS.slice(0, save.chapter);
    this.blade?.load(save, done.map((c) => c.rune).filter(Boolean));
    if (!save.savedAt) this.checkpoint(false); // a brand-new hunt is saved right away
    if (save.cycle > 0 && save.chapter === 0) this.hud.message(`${L('CICLO', 'CYCLE')} ${roman(save.cycle + 1)}`, L('As criaturas retornam mais fortes...', 'The creatures return stronger...'), 4);
    this.announce();
    return this.dayT;
  }

  // Creature stats grow with every chapter and cycle; the difficulty multiplies on top.
  applyScaling() {
    const D = this.diff, g = this.global;
    this.enemies.mods = {
      hp: D.hp * (1 + 0.12 * g),
      dmg: D.dmg * (1 + 0.07 * g),
      elite: Math.min(0.4, Math.max(0, 0.02 + 0.025 * g + D.elite)),
      xp: D.xp * (1 + 0.1 * g),
      // each new-game+ cycle lets one more creature strike at once (two more at most)
      attackers: (D.attackers || 3) + Math.min(2, this.save.cycle),
      chapter: this.save.cycle ? CHAPTERS.length : this.save.chapter,
      speed: 1,
    };
    for (const f of this.scaleMods) f(this.enemies.mods);
  }

  // the hunter's stats: levels and perks, then whatever the other systems add (relics, forge...)
  stats() {
    const st = computeStats(this.save);
    for (const f of this.statMods) f(st, this.save);
    return st;
  }

  refreshStats() { this.player.applyStats(this.stats()); }

  refreshSpawn() { this.spawn = this.spawnConfig(); }

  // souls in the hunter's purse
  earn(n) { this.save.purse = (this.save.purse || 0) + n; this.persistProgress(); }

  spend(n) {
    if ((this.save.purse || 0) < n) return false;
    this.save.purse -= n;
    this.persistProgress();
    return true;
  }

  spawnConfig() {
    const ch = this.chapter, D = this.diff, c = this.save.cycle;
    const cfg = {
      night: c > 0 ? [...ch.night, 'vampire', 'wolf', 'bride', 'witch'] : ch.night,
      day: ch.day,
      max: ch.density * D.spawn * (1 + 0.15 * c),
      interval: Math.max(0.6, (2.6 - 0.25 * this.save.chapter - 0.3 * c) / D.spawn),
    };
    for (const f of this.spawnMods) f(cfg);
    return cfg;
  }

  // Coffins of finished chapters stay destroyed and the gate stays open once its chapter is done.
  restoreWorld() {
    const done = CHAPTERS.slice(0, this.save.chapter);
    const coffinHp = Math.round(8 * this.enemies.mods.hp);
    for (const c of this.world.coffins || []) c.maxHp = coffinHp;
    this.world.restore?.({
      destroyed: done.map(coffinOf).filter(Boolean),
      gateOpen: done.some((c) => c.gate),
    });
    this.sealCoffins();
  }

  // only the current step's coffin can be broken
  sealCoffins() {
    const id = this.step.kind === 'coffin' ? this.step.id : null;
    for (const c of this.world.coffins || []) c.sealed = c.id !== id;
  }

  // Prepares the current step of the chapter (or the one asked for). The task is its state: how many are done (n of
  // goal), the coffin, the foes to hunt down, the named creature woken by the last thing done (guard)...
  setupChapter(step = this.save.step || 0) {
    this.save.step = Math.min(step, this.chapter.steps.length - 1);
    const g = this.step, done = (this.save.sites ??= []);
    this.applyScaling();
    this.task = { kind: g.kind, n: 0, goal: g.n || 0, age: 0, coffin: null, guarded: false, guard: null, from: '', foes: null, fight: false, sawNight: false, done: false };
    // the sites of the steps and chapters already behind keep the hunter's marks
    const past = CHAPTERS.slice(0, this.save.chapter).map(siteOf);
    if (this.save.step > 0) past.push(siteOf(this.chapter));
    this.quests.load(g.kind === 'sites' ? g.site : null, done, past.filter(Boolean));
    if (g.kind === 'sites') Object.assign(this.task, { goal: this.quests.total, n: this.quests.total - this.quests.left.length });
    if (g.kind === 'hunt') {
      this.task.foes = g.foes.map((f, i) => {
        const [x, z] = f.at, p = this.world.openSpot(x, z, 1) || { x, z };
        return { ...f, ...p, home: p, id: 'foe' + i, e: null, down: done.includes('foe' + i) };
      });
      Object.assign(this.task, { goal: g.foes.length, n: this.task.foes.filter((f) => f.down).length });
    }
    if (g.kind === 'coffin') {
      const c = this.world.coffins?.find((c) => c.id === g.id && !c.destroyed);
      // a world without that coffin still gets a playable chapter
      if (c) this.task.coffin = c;
      else Object.assign(this.task, { kind: 'kills', goal: 15 + 5 * this.save.chapter });
    }
    this.sealCoffins();
    this.spawn = this.spawnConfig();
  }

  announce() {
    const ch = this.chapter;
    this.hud.message(`${L('CAPÍTULO', 'CHAPTER')} ${roman(this.save.chapter + 1)}`, `${ch.title} — ${ch.intro}`, 5);
  }

  objective() {
    const t = this.task, p = this.player.pos, st = this.step;
    const m = (o) => `${Math.round(dist(o, p))}m`;
    // something the last thing done has woken: it comes first
    if (t.guard) return { text: `☠ ${L('Derrote', 'Defeat')}: ${t.guard.name}`, target: t.guard.pos };
    switch (t.kind) {
      case 'sites': {
        const s = this.quests.nearest();
        return { text: `${siteKind(st.site).glyph} ${st.text} · ${t.n}/${t.goal}${s ? ` · ${m(s)}` : ''}`, target: s };
      }
      case 'hunt': {
        const f = t.foes.filter((f) => !f.down).sort((a, b) => dist(a, p) - dist(b, p))[0];
        return { text: `☠ ${st.text} · ${t.n}/${t.goal}${f ? ` · ${m(f)}` : ''}`, target: f };
      }
      case 'survive':
        return { text: this.isNight ? L('☾ Sobreviva até o amanhecer', '☾ Survive until dawn') : L('☾ Sobreviva à noite que se aproxima', '☾ Survive the coming night') };
      case 'coffin':
        return { text: `${L('✝ Destrua o caixão', '✝ Destroy the coffin')} ${st.place} · ${m(t.coffin)}`, target: t.coffin };
      case 'kills': {
        const night = st.night, wait = night && !this.isNight ? L(' (à noite)', ' (at night)') : '';
        return { text: `${L('☠ Abata criaturas', '☠ Slay creatures')}${night ? L(' sob a lua de sangue', ' under the blood moon') : ''} · ${t.n}/${t.goal}${wait}` };
      }
      case 'boss':
        return t.fight || !this.world.arena
          ? { text: L('☠ Derrote o Conde Drácula', '☠ Defeat Count Dracula') }
          : { text: `${L('♜ Invada o pátio do Castelo Drácula', '♜ Storm the courtyard of Castle Dracula')} · ${m(this.world.arena)}`, target: this.world.arena };
    }
    return { text: '' };
  }

  update(dt, { dayT, isNight }) {
    const t = this.task;
    this.dayT = dayT;
    this.isNight = isNight;
    this.save.stats.time += dt;
    if (isNight) t.sawNight = true;
    t.age += dt;
    if (t.coffin && !t.guarded && t.age > 2.5 && dist(t.coffin, this.player.pos) < 42) {
      t.guarded = true;
      this.spawnGuards(t.coffin);
    }
    if (t.foes) for (const f of t.foes) this.track(f);
    // a duel with a named creature: the valley holds back its packs
    const lead = t.guard || t.foes?.find((f) => f.e && dist(f, this.player.pos) < 40);
    if (lead) this.enemies.spawner.quiet = Math.max(this.enemies.spawner.quiet, 2);
    // the hunter outran it and it is gone: it does not count against the hunt
    if (t.guard && !t.guard.dying && !this.enemies.list.includes(t.guard)) this.guardDown();
  }

  guardDown() {
    this.save.sites.push(this.task.from);
    this.task.guard = null;
    this.advance();
  }

  spawnGuards(c) {
    for (const g of this.step.guards || [])
      for (let i = 0; i < (g.n || 1); i++) {
        const type = this.typeOf(g.type), e = this.enemies.spawn(type, c.x, c.z, 3, 9, { arrive: g.arrive, elite: g.name ? g.elite ?? false : g.elite });
        if (e && g.name) this.enemies.empower(e, g);
      }
    this.hud.message(L('GUARDIÕES', 'GUARDIANS'), L('Algo desperta para proteger o caixão.', 'Something wakes to guard the coffin.'), 3);
    if (this.step.guards?.some((g) => g.type === 'wolf')) sfx.howl();
  }

  // a list of kinds means the first one the game knows
  typeOf(type) { return [type].flat().find((k) => this.enemies.TYPES[k]) || 'ghoul'; }

  // A named creature near (x, z), with its escort. f: { type, name, hp, scale, shade, elite, arrive, escort: [types] }
  spawnFoe(f, x, z, room = 3) {
    const en = this.enemies, type = this.typeOf(f.type), a = Math.random() * Math.PI * 2;
    const p = this.world.openSpot(x + Math.sin(a) * room, z + Math.cos(a) * room, 0.9) || { x, z };
    const e = en.empower(en.spawnAt(type, p.x, p.z, { arrive: f.arrive, elite: f.elite ?? false }), f);
    e.keep = true;
    for (const k of f.escort || []) en.spawn(this.typeOf(k), p.x, p.z, 3, 7, { arrive: en.TYPES[this.typeOf(k)].digs ? 'grave' : null, elite: false });
    return e;
  }

  // a creature to hunt down waits where it was seen until the hunter comes near, and then the marker follows it
  track(f) {
    if (f.down) return;
    if (f.e && !f.e.dying && !this.enemies.list.includes(f.e)) { f.e = null; Object.assign(f, f.home); }
    if (f.e) { f.x = f.e.pos.x; f.z = f.e.pos.z; return; }
    if (dist(f, this.player.pos) > 36 || this.player.dead) return;
    f.e = this.spawnFoe(f, f.x, f.z, 0);
    f.e.foe = f;
    this.hud.message(f.name, f.say || '', 2.5);
    if (f.sound) sfx[f.sound]?.(f.e.pos);
  }

  // one more bonfire, tomb, candle or altar dealt with (quests.js)
  siteDone(s) {
    const t = this.task, st = this.step;
    if (t.kind !== 'sites' || t.done || this.player.dead) return;
    t.n++;
    for (let i = 0; i < 4; i++) this.enemies.dropOrb(s.x + (Math.random() - 0.5) * 4, s.z + (Math.random() - 0.5) * 4);
    const foe = st.wakes?.[t.n - 1];
    if (!foe) this.save.sites.push(s.id);
    else {
      // it only counts for good (in the save, after a fall) once the creature it woke is down
      t.from = s.id;
      t.guard = this.spawnFoe(foe, s.x, s.z, 4);
      this.hud.message(foe.name, foe.say || '', 3);
      if (foe.sound) sfx[foe.sound]?.(t.guard.pos);
    }
    if (st.tips?.[t.n - 1]) this.hud.toast(st.tips[t.n - 1]);
    for (const k of st.calls?.[t.n - 1] || []) this.enemies.spawn(this.typeOf(k), this.player.pos.x, this.player.pos.z, 8, 14, { arrive: this.enemies.TYPES[this.typeOf(k)].digs ? 'grave' : 'mist', elite: false });
    this.advance();
  }

  // on to the next step once everything this one asks for is done and nothing named is left standing
  advance() {
    const t = this.task, s = this.save;
    if (t.done || t.guard || t.n < t.goal || (t.kind !== 'sites' && t.kind !== 'hunt')) return;
    if (s.step >= this.chapter.steps.length - 1) return this.complete();
    t.done = true;
    s.step++;
    s.sites = [];
    this.setupChapter();
    sfx.bell(1);
    if (this.step.say) this.hud.message(...this.step.say, 4.5);
    this.checkpoint();
    this.bus.emit('chapter', { n: s.chapter, step: s.step });
  }

  // --- events from the game
  onNightfall(night) {
    this.save.stats.nights = night;
    const omen = this.nightBanner?.(night);
    if (omen) this.hud.message(...omen);
    else if (this.bloodMoon) this.hud.message(L('LUA DE SANGUE', 'BLOOD MOON'), L('O céu sangra sobre o vale.', 'The sky bleeds over the valley.'));
    else this.hud.message(`${L('NOITE', 'NIGHT')} ${night}`, this.task.kind === 'survive' ? L('Sobreviva até o amanhecer.', 'Survive until dawn.') : L('As criaturas despertam.', 'The creatures awaken.'));
  }

  onDawn() {
    if (this.task.kind === 'survive' && this.task.sawNight && !this.task.done) this.complete(L('O SOL NASCE', 'THE SUN RISES'), L('Você sobreviveu à noite.', 'You survived the night.'));
    else this.hud.message(L('AMANHECER', 'DAWN'), L('Os vampiros queimam sob o sol.', 'The vampires burn in the sun.'));
  }

  onKill(e) {
    const t = this.task;
    if (t.done) return;
    if (e === t.guard) { this.guardDown(); return; }
    if (t.foes && e.foe && t.foes.includes(e.foe)) {
      e.foe.down = true;
      this.save.sites.push(e.foe.id);
      t.n++;
      this.advance();
      return;
    }
    if (t.kind === 'kills' && (!this.step.night || this.isNight) && ++t.n >= t.goal) this.complete();
    if (t.kind === 'boss' && e.T.boss) {
      this.player.heal(50);
      this.complete();
    }
  }

  onFinalFight() { this.task.fight = true; }

  coffinDestroyed(c) {
    sfx.smash();
    this.fx.shake += 0.6;
    this.bus.emit('coffin', { c });
    if (c === this.task.coffin && !this.task.done) this.complete(L('CAIXÃO DESTRUÍDO', 'COFFIN DESTROYED'), `${this.chapter.title} — ${L('capítulo concluído.', 'chapter complete.')}`);
  }

  // --- progression
  complete(title = L('CAPÍTULO CONCLUÍDO', 'CHAPTER COMPLETE'), sub = `${this.chapter.title} · ${L('bônus de experiência', 'experience bonus')}`) {
    const s = this.save, ch = this.chapter;
    if (this.player.dead) return; // e.g. dawn breaking over the body: the death already rewound the save
    this.task.done = true;
    this.gainXp(xpToNext(s.level) * 0.5 * this.diff.xp); // about half a level per chapter
    this.bus.emit('chapterdone', { n: s.chapter });
    if (s.chapter === CHAPTERS.length - 1) return this.victory();
    this.hud.message(title, sub, 4);
    sfx.bell(2);
    if (ch.rune) this.blade?.grant(ch.rune);
    if (ch.gate) {
      this.world.openGate?.();
      this.hud.message(L('OS PORTÕES SE ABREM', 'THE GATES OPEN'), L('O Castelo Drácula aguarda...', 'Castle Dracula awaits...'), 5);
    }
    s.chapter++;
    s.step = 0;
    s.sites = [];
    this.setupChapter();
    this.checkpoint();
    this.announce();
    this.bus.emit('chapter', { n: s.chapter, step: 0 });
  }

  victory() {
    const s = this.save;
    this.hud.message(L('VITÓRIA', 'VICTORY'), L('O Conde Drácula retorna ao pó... por enquanto.', 'Count Dracula returns to dust... for now.'), 5);
    sfx.bell(3);
    s.stats.kills = this.enemies.kills;
    s.stats.souls = this.enemies.souls;
    this.report = { cycle: s.cycle + 1, level: s.level, rank: rankOf(s.level).name, ...s.stats };
    updateRecords(s, this.global + 1);
    // each new cycle lets the sword runes grow one mastery level further (IV, then V)
    if (s.cycle < 2) this.hud.message(L('AS RUNAS DESPERTAM', 'THE RUNES AWAKEN'), L(`No próximo ciclo as runas chegam ao nível ${s.cycle ? 'V' : 'IV'}.`, `Next cycle the runes can reach level ${s.cycle ? 'V' : 'IV'}.`), 4);
    // the next cycle starts back in the village at dusk
    s.cycle++;
    s.chapter = s.step = 0;
    s.sites = [];
    s.pos = { ...this.home };
    s.dayT = DUSK;
    if (this.inv?.save) s.inventory = this.inv.save();
    writeSave(s);
    this.snapshot = cloneSave(s);
    this.onVictory?.();
  }

  checkpoint(toast = true) {
    const s = this.save, p = this.player;
    s.pos = { x: p.pos.x, z: p.pos.z, facing: p.facing };
    s.dayT = this.dayT;
    s.stats.kills = this.enemies.kills;
    s.stats.souls = this.enemies.souls;
    if (this.inv?.save) s.inventory = this.inv.save();
    this.snapshot = cloneSave(s);
    const ok = writeSave(s);
    updateRecords(s, this.global);
    if (toast) this.hud.toast(ok ? L('✦ Progresso salvo', '✦ Progress saved') : L('Este navegador não permite salvar o progresso', 'This browser does not allow saving progress'));
  }

  gainXp(xp) {
    const s = this.save, before = rankOf(s.level);
    if (!addXp(s, xp)) return;
    this.refreshStats();
    sfx.bless();
    const rank = rankOf(s.level);
    if (rank !== before) {
      this.player.setRank(rank);
      if (this.blade) this.blade.dirty = true; // bare steel takes the rank's color
      this.hud.message(L('NOVO TÍTULO', 'NEW TITLE'), `${rank.name} — ${L('sua lâmina brilha com uma nova cor.', 'your blade glows with a new color.')}`, 4);
    }
    this.persistProgress();
  }

  // the perk choice shown when a level is gained; null once every perk is maxed
  perkInfo() {
    const s = this.save;
    if (s.picks <= 0) return null;
    if (!this.offer) this.offer = rollPerks(s);
    if (!this.offer.length) { s.picks = 0; return null; }
    return {
      level: s.level, rank: rankOf(s.level), picks: s.picks,
      choices: this.offer.map((key) => ({ key, ...PERKS[key], have: s.perks[key] || 0 })),
    };
  }

  pick(key) {
    const s = this.save;
    s.perks[key] = (s.perks[key] || 0) + 1;
    s.picks = Math.max(0, s.picks - 1);
    this.offer = null;
    this.refreshStats();
    this.persistProgress();
  }

  // what makes the hunter stronger, copied from the save in play
  grown() {
    const g = {};
    for (const k of this.growth) if (this.save[k] !== undefined) g[k] = this.save[k];
    return cloneSave(g);
  }

  // Something that stays with the hunter whatever happens next, on any difficulty (relics, the villagers' stories):
  // it goes into the last checkpoint too.
  keep(key) {
    this.snapshot[key] = cloneSave(this.save[key]);
    writeSave(this.snapshot);
  }

  // Easy keeps every level and perk even after falling, so they are written immediately.
  persistProgress() {
    if (!this.diff.keepXp) return;
    Object.assign(this.snapshot, this.grown());
    writeSave(this.snapshot);
  }

  // --- death
  onDeath() {
    const s = this.save, D = this.diff;
    s.stats.deaths++;
    s.stats.kills = this.enemies.kills;
    s.stats.souls = this.enemies.souls;
    const records = updateRecords(s, this.global);
    this.report = {
      chapter: `${this.tag} — ${this.chapter.title}`, level: s.level, rank: rankOf(s.level).name, ...s.stats, records,
      permadeath: !!D.permadeath,
    };
    if (D.permadeath) {
      clearSave();
      this.next = newSave(s.difficulty);
      return;
    }
    // back to the last checkpoint, keeping lifetime stats (and, on easy, the hunter's growth)
    const next = cloneSave(this.snapshot);
    next.stats = { ...s.stats };
    // what was already done in this step of the chapter stays done
    if (next.chapter === s.chapter && (next.step || 0) === s.step) next.sites = [...s.sites];
    if (D.keepXp) Object.assign(next, this.grown());
    writeSave(next);
    this.next = next;
  }

  deathReport() {
    const r = this.report, D = this.diff;
    const penalty = r.permadeath
      ? L(`<em>Pesadelo: a caçada termina aqui e o save foi apagado.</em><br>Recorde: capítulo ${r.records.chapter + 1} · nível ${r.records.level}`,
        `<em>Nightmare: the hunt ends here and the save was erased.</em><br>Record: chapter ${r.records.chapter + 1} · level ${r.records.level}`)
      : D.keepXp
        ? L('<em>Você volta ao início do capítulo, com toda a experiência.</em>', '<em>You return to the start of the chapter, keeping all your experience.</em>')
        : L(`<em>Você volta ao último ponto salvo, no nível ${this.next.level}.</em>`, `<em>You return to the last save point, at level ${this.next.level}.</em>`);
    return `${r.chapter}<br>${L('Nível', 'Level')} <b>${r.level}</b> · ${r.rank}<br>` +
      `${L('Criaturas abatidas', 'Creatures slain')}: <b>${r.kills}</b> · ${L('Almas', 'Souls')}: <b>${r.souls}</b><br>${penalty}`;
  }

  victoryReport() {
    const r = this.report, t = Math.floor(r.time);
    return L(`Ciclo ${roman(r.cycle)} concluído`, `Cycle ${roman(r.cycle)} complete`) + ` · ${L('Nível', 'Level')} <b>${r.level}</b> · ${r.rank}<br>` +
      `${L('Tempo', 'Time')}: <b>${Math.floor(t / 60)}m ${String(t % 60).padStart(2, '0')}s</b> · ${L('Quedas', 'Falls')}: <b>${r.deaths}</b><br>` +
      `${L('Criaturas abatidas', 'Creatures slain')}: <b>${r.kills}</b> · ${L('Almas', 'Souls')}: <b>${r.souls}</b><br>` +
      L(`<em>O Ciclo ${roman(r.cycle + 1)} traz criaturas mais fortes e mais elites.</em>`, `<em>Cycle ${roman(r.cycle + 1)} brings stronger creatures and more elites.</em>`);
  }
}
