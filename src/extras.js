// The systems that live around the core of the game, each in its own file and unaware of the others. main.js builds
// them once and calls the hooks below; a system defines only the ones it needs:
//   start(save)        a hunt was loaded into the world (new, continued, after a fall, next cycle): forget the last one
//   update(dt, s)      every frame of play, before the creatures move; s: { time, dayT, dayAmt, isNight, night }
//   frame(dt, s)       every frame, menus included, after everything has moved (only looks)
//   sky(env)           last word on the sky of this frame, see updateSky in main.js
//   swing(player, def) the blade passes: strike what is in reach and return how many things were hit
//   near(pos)          what the hunter can use here (E): null or { d (metres), text, use() }; use() may open a panel
//                      with G.openPanel(panel) and returns true
//   marks()            things to show on the maps: [{ x, z, glyph, color }]
// G carries the game: scene, world, enemies, player, hud, fx, inv, campaign, blade, interact, input, bus, hazards,
// texts, quests, spawner, streak, save (the current one), calm (true in the tests: start nothing by chance), openPanel(panel)
// and the time of day (night, isNight, dayAmt, dayT). A panel is { open(), handle(input) → false once closed, close() }.
// G.relics, G.story, G.crypt, G.weather and G.valley are the systems themselves, for those that deal with each other.
import { registerBestiary } from './bestiary/index.js';
import { Weather } from './weather.js';
import { Valley } from './valley.js';
import { Relics } from './relics.js';
import { Crypt } from './crypt.js';
import { Story } from './story/index.js';
import { Pouch } from './pouch.js';
import { Omens } from './omens.js';
import { Events } from './events.js';
import { Count } from './count.js';

export function buildExtras(G) {
  registerBestiary(G);
  G.weather = new Weather(G);
  G.valley = new Valley(G);
  G.relics = new Relics(G);
  G.crypt = new Crypt(G);
  G.story = new Story(G);
  G.pouch = new Pouch(G);
  G.omens = new Omens(G);
  G.events = new Events(G);
  G.count = new Count(G);
  return [G.weather, G.valley, G.relics, G.crypt, G.story, G.pouch, G.omens, G.events, G.count];
}
