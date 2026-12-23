// The creatures beyond the first ones, one file per family. Each registers itself with enemies.js (registerCreature),
// spawner.js (registerPack) and audio.js (registerVoice), and each has to be fought in its own way:
// - bones.js: the skeleton hides behind its shield and gets up again unless its bones are broken; the archer keeps
//   away and shoots arrows the blade can send back;
// - wraith.js: can only be struck while it strikes, or in the light of a bonfire or on holy ground;
// - gargoyle.js: asleep in stone until someone is near, then dives from the sky and is stuck when it misses;
// - scarecrow.js: moves only while nobody looks at it;
// - listener.js: blind, hunts by the noise the hunter makes (G.noise, see kit.js);
// - thief.js: runs away with a sack of souls;
// - horseman.js: headless rider, a roaming boss: charges, flaming pumpkins, and on foot at half health.
// G: see extras.js.
import { kit, buildNoise, buildTips } from './kit.js';
import { registerBones } from './bones.js';
import { registerWraith } from './wraith.js';
import { registerGargoyle } from './gargoyle.js';
import { registerScarecrow } from './scarecrow.js';
import { registerListener } from './listener.js';
import { registerThief } from './thief.js';
import { registerHorseman } from './horseman.js';

export function registerBestiary(G) {
  kit.G = G;
  for (const f of [registerBones, registerWraith, registerGargoyle, registerScarecrow, registerListener, registerThief, registerHorseman]) f(G);
  G.enemies.ticks.push((dt) => { for (const e of G.enemies.list) e.T.tick?.(e, dt, G.enemies); });
  buildNoise(G);
  buildTips(G);
}
