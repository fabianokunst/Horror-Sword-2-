// The villagers' side of the smoke test (smoke.mjs): conversations, side quests played to the end, the journal, the
// forge, relics, what the hunter throws and the villagers caught on the roads. Most of it calls the systems' update
// directly, without waiting for frames, so it does not depend on how fast the machine draws.
export async function stories(page, check) {
  await page.evaluate(() => {
    const h = __hs, G = h.G, s = () => ({ time: performance.now() / 1000, dayT: G.dayT, dayAmt: G.dayAmt, isNight: G.isNight, night: G.night });
    const later = () => new Promise((r) => setTimeout(r));
    const frames = (n) => new Promise((r) => { let i = 0; const f = () => (++i >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
    const press = async (k) => { h.input.press(k); h.input.release(k); await frames(2); };
    window.T = {
      frames, press,
      put(at, dx = 0, dz = 0, f = 0) { h.player.pos.set(at.x + dx, 3, at.z + dz); h.player.vel.set(0, 0, 0); h.player.facing = f; },
      step(n, dt = 0.04) { for (let i = 0; i < n; i++) { G.story.update(dt, s()); G.relics.update(dt, s()); G.pouch.update(dt, s()); } },
      // walks through a conversation: picks[i] answers the i-th question, goodbye once they run out
      async talk(picks = []) {
        const t = G.story.talk;
        await later();
        for (let k = 0; k < 90 && !t.done; k++) {
          if (t.wait) { t.shown = t.text.length; t.answer(t.opts ? (picks.length ? picks.shift() : t.opts.length - 1) : 0); }
          await later();
        }
        await frames(3);
      },
      // no level-up in the way (experience is part of the rewards)
      async calm() {
        if (h.state() === 'levelup') { h.campaign.save.picks = 1; await new Promise((r) => setTimeout(r, 700)); await press('Digit1'); }
        h.campaign.save.picks = 0;
        await frames(2);
      },
      set(id, d) { const S = G.story.data; S.q[id] = d; for (const t of G.story.tales) t.start?.(); },
      get: (id) => G.save.story?.q?.[id] || {},
      prompt: () => document.getElementById('actPrompt').textContent,
    };
  });

  const talk = await page.evaluate(async () => {
    const G = __hs.G, who = G.story.people.ilinca;
    T.put(who.pos, 0, 2);
    await T.frames(3);
    const prompt = T.prompt();
    await T.press('KeyE');
    const open = __hs.state() === 'panel' && G.story.talk.opts?.length >= 3;
    await T.talk([0, 0]);
    return { prompt, open, stage: T.get('matei').s, back: __hs.state(), kept: G.campaign.snapshot.story?.q?.matei?.s };
  });
  check('villagers: a conversation starts a side quest, saved at once', /Ilinca/.test(talk.prompt) && talk.open && talk.stage === 1 && talk.back === 'play' && talk.kept === 1, talk);

  const escort = await page.evaluate(async () => {
    const h = __hs, G = h.G, tale = G.story.tale.matei, boy = G.story.people.matei, out = {};
    for (const c of tale.clues) { T.put(c, 1); T.step(12); await T.frames(2); await T.press('KeyE'); }
    out.clues = T.get('matei').n;
    T.put(boy.pos, 1.5);
    T.step(12);
    await T.frames(2);
    await T.press('KeyE');
    await T.talk([0, 1]);
    out.lead = tale.lead;
    let far = 0;
    for (const [i, [x, z]] of [[46, 14], [24, 34], [8, 40], [1, 52], [4, 66], [3, 84], [4, 106]].entries()) {
      for (let k = 0; k < 900 && !tale.done; k++) {
        const p = h.player.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
        if (d < 0.5) break;
        p.x += (dx / d) * Math.min(d, 0.26);
        p.z += (dz / d) * Math.min(d, 0.26);
        T.step(1);
        if (tale.stalked && h.enemies.list.length) h.enemies.reset(); // (what follows them would hold him back)
        far = Math.max(far, Math.hypot(boy.pos.x - p.x, boy.pos.z - p.z));
      }
      if (i === 1) {
        h.enemies.spawnAt('ghoul', boy.pos.x + 2, boy.pos.z, {});
        T.step(60);
        out.scared = boy.fear === 1 && tale.nerve < 1;
        h.enemies.reset();
      }
    }
    T.step(200);
    out.far = +far.toFixed(1);
    await T.frames(3);
    await T.talk();
    await T.calm();
    return { ...out, stage: T.get('matei').s, medal: G.relics.wears('medalha') };
  });
  check('quest: the trail, the frightened boy and the way home', escort.clues === 3 && escort.lead && escort.scared && escort.far < 12 && escort.stage === 3 && escort.medal, escort);

  const bells = await page.evaluate(async () => {
    const h = __hs, G = h.G, B = G.story.tale.sinos, spawn = h.enemies.spawn;
    T.set('sinos', { s: 1 });
    let risen = 0;
    h.enemies.spawn = () => { risen++; return null; };
    const hit = (i) => { T.put(B.bells[i], 0, 1.6, Math.PI); B.cool = 0; return G.story.swing(h.player, { range: 3.2, arc: 0.15 }); };
    const rang = hit(2) + hit(0), wrong = B.rung.length;
    for (const i of [2, 3, 1, 0]) hit(i);
    h.enemies.spawn = spawn;
    const stage = T.get('sinos').s;
    await T.frames(3);
    await T.calm();
    return { rang, wrong, risen, stage, relic: G.relics.has('sino') };
  });
  check('quest: the bells answer the blade; a wrong toll wakes the dead, the right one is rewarded', bells.rang === 2 && bells.wrong === 0 && bells.risen === 3 && bells.stage === 2 && bells.relic, bells);

  const andrei = await page.evaluate(async () => {
    const h = __hs, G = h.G, P = G.story.people, out = {};
    h.setDay(0.7);
    await T.frames(3);
    T.put(P.andrei.pos, 1, 1);
    T.step(12);
    await T.frames(2);
    out.ghost = P.andrei.shown;
    G.story.speak('andrei');
    await T.talk([0, 0]);
    for (const c of G.story.tale.andrei.clues) { T.put(c, 1.2); T.step(12); await T.frames(2); await T.press('KeyE'); await T.frames(2); out.paper = h.state() === 'panel'; await T.press('KeyE'); await T.frames(2); }
    out.clues = T.get('andrei').c?.join('');
    G.story.speak('andrei');
    await T.talk([0, 1]);
    out.named = T.get('andrei').s === 2 && !T.get('andrei').end;
    G.story.speak('radu');
    await T.talk([0, 0]);
    await T.calm();
    return { ...out, stage: T.get('andrei').s, end: T.get('andrei').end, ring: G.relics.has('anel') };
  });
  check('quest: the ghost, three clues, a name and a choice', andrei.ghost && andrei.paper && andrei.clues === '111' && andrei.named && andrei.stage === 3 && andrei.end === 'truth' && andrei.ring, andrei);

  const forge = await page.evaluate(async () => {
    const h = __hs, G = h.G;
    G.save.purse = 40;
    const before = h.player.stats.swordMul;
    G.openPanel(G.story.forge);
    await T.press('Digit1');
    const after = h.player.stats.swordMul, purse = G.save.purse;
    await T.press('Digit1'); // cannot afford the next one
    const poor = G.save.forge.blade === 1;
    await T.press('Escape');
    return { gain: +(after / before).toFixed(2), purse, poor, saved: G.campaign.snapshot.forge?.blade, closed: h.state() === 'play' };
  });
  check("forge: souls make the blade stronger, and it is saved", forge.gain === 1.12 && forge.purse === 5 && forge.poor && forge.saved === 1 && forge.closed, forge);

  const journal = await page.evaluate(async () => {
    const h = __hs, J = h.G.story.journal;
    await T.press('KeyJ');
    const open = h.state() === 'panel', tales = J.items.length;
    await T.press('ArrowLeft');
    const relics = J.items.length, on = [...h.G.save.relics.on];
    await T.press('Enter');
    const off = h.G.save.relics.on.length;
    await T.press('Enter');
    const again = h.G.save.relics.on.length;
    await T.press('KeyJ');
    return { open, tales, relics, on: on.length, off, again, closed: h.state() === 'play' };
  });
  check('journal: J opens it, stories and relics are there, relics can be taken off and worn', journal.open && journal.tales === 3 && journal.relics === 3 && journal.on === 3 && journal.off === 2 && journal.again === 3 && journal.closed, journal);

  const thrown = await page.evaluate(async () => {
    const h = __hs, G = h.G, p = h.player, out = {};
    h.enemies.reset();
    T.put({ x: -20, z: 62 });
    await T.frames(3);
    h.inv.add('firepot');
    h.inv.add('salt');
    const at = (type) => { h.enemies.reset(); return h.enemies.spawnAt(type, p.pos.x, p.pos.z + 8, {}); };
    const toss = (e) => { G.pouch.cool = 0; G.pouch.toss(0, e); for (let i = 0; i < 40; i++) G.pouch.update(0.04); };
    let e = at('vampire');
    toss(e);
    out.fire = e.hp < e.T.hp && !!h.hazards.poolAt(e.pos, 'fire');
    e = at('vampire');
    toss(e);
    out.salt = e.stun > 0 && !!h.hazards.poolAt(e.pos, 'holy');
    e = at('vampire');
    toss(e);
    out.stone = G.pouch.hand === 'stone' && e.stun > 0;
    h.hazards.clear();
    h.enemies.reset();
    return out;
  });
  check('throwing: fire pot, consecrated salt and stones', thrown.fire && thrown.salt && thrown.stone, thrown);

  const stray = await page.evaluate(async () => {
    const h = __hs, G = h.G, S = G.story.strays;
    h.setDay(0.7);
    T.put({ x: -10, z: 20 });
    await T.frames(3);
    S.call();
    const n = S.now;
    if (!n) return { met: false };
    T.step(25);
    const life = n.life;
    for (const e of n.foes) h.enemies.damage(e, 999, 0, 1, 1, 'sword');
    T.step(3);
    const out = { met: true, foes: n.foes.length, life: +life.toFixed(2), state: n.state, saved: G.save.story.saved };
    S.start();
    h.enemies.reset();
    await T.calm();
    return out;
  });
  check('a villager caught on the road is saved by striking the creatures down', stray.met && stray.foes >= 3 && stray.life < 1 && stray.state === 'safe' && stray.saved === 1, stray);

  const relics = await page.evaluate(async () => {
    const h = __hs, G = h.G, p = h.player, was = G.save.relics;
    G.save.relics = { own: ['medalha', 'espelho', 'palha', 'coroa'], on: ['medalha', 'espelho', 'palha'] };
    G.relics.start();
    p.hp = p.maxHp = 100;
    const hurt = (n) => { p.invuln = 0; p.roll = null; p.hurt(n, 0, 0); return Math.round(p.hp); };
    const mirror = hurt(30), second = hurt(30), medal = hurt(500), rage = G.relics.damage();
    const out = { mirror, second, medal, dead: p.dead, rage };
    p.hp = p.maxHp = 1e6;
    G.save.relics = was;
    return out;
  });
  check('relics: the mirror takes a blow, the medal refuses death, the straw heart rages', relics.mirror === 100 && relics.second < 100 && relics.medal === 30 && !relics.dead && relics.rage > 1, relics);
}

// omens and what happens on the roads (after stories(), on the same page: it uses the same helpers)
export async function roads(page, check) {
  const omens = await page.evaluate(async () => {
    const h = __hs, G = h.G, O = G.omens, look = () => JSON.stringify([h.enemies.mods, h.player.stats, h.campaign.spawn, h.enemies.spawner.favor]);
    O.start();
    const clean = look();
    G.calm = false;
    G.bus.emit('nightfall', { night: 2 });
    G.calm = true;
    O.update(2);
    await T.frames(2);
    const open = h.state() === 'panel', cards = O.cards.map((o) => o.id);
    await new Promise((r) => setTimeout(r, 650));
    await T.press('Digit2');
    const taken = O.now?.id === cards[1] && h.state() === 'play';
    const changed = [];
    for (const o of O.constructor.all) { O.set(null); O.set(o); if (look() === clean && !o.sky && !o.kill) changed.push(o.id); }
    G.bus.emit('dawn', { night: 2 });
    return { open, three: new Set(cards).size === 3, taken, idle: changed, clean: look() === clean };
  });
  check('omens: three cards at nightfall, the chosen one rules until dawn and leaves nothing behind', omens.open && omens.three && omens.taken && !omens.idle.length && omens.clean, omens);

  const met = await page.evaluate(async () => {
    const h = __hs, G = h.G, E = G.events, out = {};
    h.setDay(0.7);
    const run = (n) => { for (let i = 0; i < n && E.now; i++) E.update(0.05); };
    for (const id of ['star', 'chest', 'duel', 'stranger']) {
      h.enemies.reset();
      h.hazards.clear();
      T.put({ x: -20, z: 62 }, 0, 0, Math.PI);
      await T.frames(2);
      E.start();
      if (!E.send(id)) { out[id] = 'no place'; continue; }
      const ev = E.now, purse = G.save.purse, orbs = h.enemies.orbs.length;
      run(50);
      T.put(ev.at, 1.5);
      if (id !== 'duel') { await T.frames(2); await T.press('KeyE'); }
      if (id === 'chest') { for (const e of ev.foes) h.enemies.damage(e, 1e5, 0, 1, 1, 'sword'); run(2); }
      if (id === 'duel') { h.enemies.damage(ev.foe, 1e5, 0, 1, 1, 'sword'); run(2); }
      if (id === 'stranger') { await T.talk([0]); await T.frames(2); }
      out[id] = G.save.purse > purse || h.enemies.orbs.length > orbs;
      run(200);
      out.over = (out.over ?? true) && !E.now;
      await T.calm();
    }
    E.start();
    h.enemies.reset();
    return out;
  });
  check('roads: a star, a cursed chest, a duel and a stranger, each paid and over', met.star === true && met.chest === true && met.duel === true && met.stranger === true && met.over, met);
}

// the last duel (after roads(), on the same page)
export async function duel(page, check) {
  const talk = await page.evaluate(async () => {
    const h = __hs, G = h.G, d = G.story.data;
    d.count = G.count.greeted = false;
    d.saved = 4;
    h.blade.fury = 0;
    let went = 0;
    G.count.greet(() => went++);
    await T.frames(3);
    const said = [document.getElementById('talk').textContent];
    await T.talk([2]);
    await T.frames(4);
    G.count.greet(() => went++); // the second time he goes straight to it
    return { went, open: said[0].includes('Drácula'), gossip: G.count.gossip().length, full: h.blade.ready, end: G.count.epilogue(), state: h.state() };
  });
  check('the Count: speaks once, about what the hunter did; the epilogue remembers everyone', talk.went === 2 && talk.open && talk.gossip === 2 && talk.full && talk.end.length > 2 && talk.state === 'play', talk);

  const tricks = await page.evaluate(async () => {
    const h = __hs, G = h.G, en = h.enemies, A = { x: h.world.arena.x + 13, z: h.world.arena.z + 2 }, out = {};
    G.calm = false;
    en.reset();
    h.setDay(0.75);
    h.player.maxHp = h.player.hp = 1e6;
    T.put({ x: A.x, z: A.z + 3 }, 0, 0, Math.PI);
    await T.frames(4);
    const B = en.spawnAt('dracula', A.x, A.z - 5), c = () => ({ en, player: h.player, world: h.world, dt: 0.05, dist: Math.hypot(h.player.pos.x - B.pos.x, h.player.pos.z - B.pos.z), dx: h.player.pos.x - B.pos.x, dz: h.player.pos.z - B.pos.z, time: 0 });
    // his mind is called by hand, so the check does not depend on the speed of the machine
    const spawn = en.spawn; en.spawn = () => null;
    G.calm = true;
    const go = (id, stage, t) => { Object.assign(B, { stage, seen: stage, move: null, atk: -1, cast: 0, prep: 0, dash: null, trickCd: 0, next: id, stun: 0, broken: 0, poise: 0, shield: 0 }); B.pos.x = A.x; B.pos.z = A.z - (id === 'cape' ? 0 : 5); h.hazards.clear(); for (let i = 0; i < t / 0.05; i++) B.T.think(B, 0.05, c()); };
    go('cape', 1, 0.1); out.cape = h.hazards.warns.length === 1;
    go('rain', 2, 2); out.rain = h.hazards.warns.length >= 3;
    go('lanes', 2, 1.3); out.lanes = h.hazards.warns.length === 9;
    const hp0 = h.player.hp;
    B.hp = B.maxHp * 0.6;
    go('drain', 2, 2); out.drain = G.count.thread.visible && h.player.hp < hp0 && B.hp > B.maxHp * 0.6;
    en.damage(B, 0.1, 0, 1, 0, 'bolt'); out.cut = !G.count.thread.visible && !B.move;
    go('mirrors', 2, 0.2);
    const all = () => en.list.filter((e) => e.type === 'reflection' && !e.gone).length, n = all();
    en.damage(en.list.find((e) => e.type === 'reflection'), 5, 0, 1, 0, 'sword'); out.mirror = n === 3 && all() === 2;
    en.damage(B, 0.1, 0, 1, 0, 'sword'); out.found = !all() && B.broken > 0;
    go('dark', 3, 1); out.dark = G.count.dark > 0 && B.prep > 0;
    en.spawn = spawn;
    en.reset();
    h.hazards.clear();
    G.count.start();
    await T.frames(3);
    return out;
  });
  check('the Count: cape, rain, lanes, a thread to cut, mirrors to see through, darkness', Object.values(tricks).every(Boolean), tricks);
}
