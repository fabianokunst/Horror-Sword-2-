// The furniture of the catacombs, room by room. Everything is placed in metres from the middle of its room; `c` is the
// Crypt (crypt.js), which keeps what can be used, broken, read or fallen into.
import { box, cyl } from '../models.js';
import { mulberry32 } from '../rng.js';
import { ROOM } from './plan.js';
import * as F from './things.js';
import { C } from './things.js';

const PI = Math.PI, WARM = 0xff9040, COLD = 0x60d8c8, VIOLET = 0xb078ff;

export function furnish(c) {
  const rnd = mulberry32(777);

  // ---------------------------------------------------------------- the way down
  let g = c.deco('stairs', 22);
  const zEnd = ROOM.stairs.z1 - ROOM.stairs.cz;
  box(g, 3.4, 3.6, 0.1, 0x9affd0, 0, 5.8, zEnd - 0.06, { glow: 1.5 }); // the mausoleum's door, seen from below
  for (const s of [-1, 1]) box(g, 0.5, 4, 0.5, C.stone, s * 1.95, 5.9, zEnd - 0.2);
  box(g, 4.6, 0.5, 0.6, C.stone, 0, 7.8, zEnd - 0.25);
  c.light('stairs', 0, 6, zEnd - 1.5, 0x80ffc8, 3.2, 0);
  g = c.deco('entry');
  c.tablet('entry', 'gate', -5, 1.75, 0, PI / 2);
  for (const z of [-3, 3]) c.torch('entry', 5, 2.3, z, -PI / 2);
  F.bones(g, -3.6, 3.6, rnd, 8, 0.9);
  F.rubble(g, 3.9, 3.9, rnd, 6, 0.8);
  F.candles(g, -4.2, -1.6, 6, 0xffb850, 2);
  F.candles(g, -4.3, 1.5, 4, 0xffb850, 5);
  cobweb(g, -4.95, 4.4, -4.95, 0);

  // ---------------------------------------------------------------- the hall of the kings
  g = c.deco('hub');
  box(g, 3.2, 0.05, 20, 0x5e1422, 0, 0.02, 0);
  for (const s of [-1, 1]) box(g, 0.16, 0.06, 20, 0xa8822c, s * 1.45, 0.025, 0);
  for (const x of [-11, -6, 6, 11]) for (const z of [-5, 5]) c.column('hub', x, z, 0.6);
  for (const s of [-1, 1]) {
    // two kings of stone beside the king's door
    const k = F.at(g, s * 5.1, 0, -8.5, 0);
    k.scale.setScalar(1.45);
    F.figure(k, 'warrior');
    c.block('hub', s * 5.1, -8.5, 1);
    c.fire('hub', s * 3.6, -6.6, WARM, 3.4);
    for (const x of [8.4, 13.2]) banner(g, s * x, 5.4, 9.9, PI, 0x3a2458);
  }
  chandelier(g, 0, 5.2, 0);
  c.light('hub', 0, 4.6, 0, 0xffa850, 3, 3.4);
  c.tablet('hub', 'door', 7.4, 1.8, -10, 0);
  for (const s of [-1, 1]) for (const z of [-7.5, 7.5]) c.torch('hub', s * 15, 2.8, z, -s * PI / 2);
  for (const [x, z] of [[-14, 9], [-13.1, 9.2], [-14.2, 8.1], [14, 9], [13.2, 9.2], [14.1, -8.9], [7.6, 9.2]]) c.urn('hub', x, z);
  F.rubble(g, -7.6, 8.8, rnd, 9, 1.2);
  F.bones(g, 10.2, 8.6, rnd, 9, 1);
  cobweb(g, 14.9, 6.6, -9.9, -PI / 2);

  // ---------------------------------------------------------------- west: blades, figures, soldiers
  g = c.deco('gallery');
  c.tablet('gallery', 'blades', 14.2, 1.7, -2, 0);
  for (const x of [12.2, 4.9, -0.9, -14.6]) c.torch('gallery', x, 2.6, 2, PI);
  for (const [x, ph] of [[10.4, 0], [7, 0.45], [-3.2, 0.2], [-12.2, 0.7]]) {
    c.blade('gallery', x, ph);
    for (const s of [-1, 1]) box(g, 0.34, 4.6, 0.06, 0x0c0a10, x, 2.5, s * 1.985); // the slits it comes out of
    box(g, 0.5, 0.03, 3.2, 0x3e1418, x, 0.02, 0);
  }
  for (const [x, z, ph] of [[3, -1, 0], [3, 1, 0.5], [1, -1, 0.5], [1, 1, 0], [-6.9, -1, 0], [-6.9, 1, 0], [-9, -1, 0.5], [-9, 1, 0.5]]) c.spikes('gallery', x, z, ph);
  F.bones(g, 5, -1.5, rnd, 5, 0.5);
  F.bones(g, -1, 1.4, rnd, 6, 0.5);
  c.urn('gallery', -15.2, -1.5);
  c.urn('gallery', 15.2, 1.5);

  g = c.deco('statues');
  c.figure('statues', 'warrior', -6, 0, 2, 1);
  c.figure('statues', 'queen', -6, -6.4, 1, 0);
  c.figure('statues', 'monk', 5.5, 1, 3, 2);
  c.lever('statues', 0, 5);
  c.tablet('statues', 'figures', 0, 1.8, 10, PI);
  // the altar the monk should be facing
  box(g, 2.6, 0.9, 1.1, C.stone, 5.5, 0.45, -8.9);
  box(g, 3, 0.18, 1.4, C.dark, 5.5, 0.98, -8.9);
  box(g, 0.18, 1.6, 0.14, C.gold, 5.5, 2.2, -9.7);
  box(g, 0.95, 0.18, 0.14, C.gold, 5.5, 2.5, -9.7);
  F.candles(g, 4.6, -7.9, 5, 0xffb850, 3); F.candles(g, 6.5, -7.9, 5, 0xffb850, 6);
  F.skull(g, 5.5, 1.07, -8.8, 1.3);
  c.block('statues', 5.5, -8.9, 1.1); c.block('statues', 4.6, -8.9, 0.8); c.block('statues', 6.4, -8.9, 0.8);
  c.light('statues', 5.5, 2, -8, 0xffc060, 2.4, 2);
  for (const z of [-7.8, 8]) c.torch('statues', -9, 2.6, z, PI / 2);
  c.torch('statues', 9, 2.6, 6.5, -PI / 2);
  for (const [x, z] of [[8.2, 9.1], [7.3, 9.3], [-8.3, 9.2]]) c.urn('statues', x, z);
  for (const [x, z] of [[-6, 0], [-6, -6.4], [5.5, 1]]) for (let i = 0; i < 4; i++) box(g, i % 2 ? 0.12 : 3, 0.03, i % 2 ? 3 : 0.12, 0x584e6c, x, 0.02, z); // a cross under each one

  g = c.deco('down', 20);
  c.torch('down', 2, 3.4, 1, -PI / 2);

  g = c.deco('ossuary');
  for (const [x, z] of [[-9, -6.4], [-3, -6.4], [3, -6.4], [9, -6.4], [-9.8, 5.6], [0.6, 5.6], [5.8, 5.6]]) c.tomb('ossuary', x, z, z < 0 ? 0 : PI);
  c.pedestal('ossuary', 0, -0.6, 'oss');
  c.tablet('ossuary', 'soldiers', -13, 1.7, 0, PI / 2);
  for (const [x, z] of [[-11.8, -8.8], [11.8, -8.8], [-11.8, 8.8], [11.6, 2.4]]) F.bones(g, x, z, rnd, 16, 1.1);
  for (const [x, z, k] of [[-6, -8.9, 1], [0, -8.9, 4], [6, -8.9, 7], [-12, 3.2, 2]]) { F.candles(g, x, z, 7, 0xffb850, k); }
  c.light('ossuary', -6, 1.6, -8.4, 0xffa040, 2.6, 1.6); c.light('ossuary', 6, 1.6, -8.4, 0xffa040, 2.6, 1.6);
  c.torch('ossuary', 13, 2.7, 0, -PI / 2); c.torch('ossuary', -1, 2.7, 10, PI);
  for (const [x, z] of [[12, -1.8], [12.2, 4.4]]) c.urn('ossuary', x, z);
  c.chest('oss', 'ossuary', 11.6, -4, -PI / 2);
  g = c.deco('back1', 20);
  c.torch('back1', 0, 3.4, -2, 0);
  c.torch('back2', 2, 2.5, 0, -PI / 2);
  c.urn('back2', 1.4, -7.3);

  // ---------------------------------------------------------------- east: the four hours, the water, the queen
  c.torch('hall', 0, 2.5, -2, 0);
  g = c.deco('torches');
  for (const [h, x, z] of [['dusk', -5, -5.4], ['noon', 5.5, -5.4], ['moon', -5, 5.4], ['dawn', 5.5, 5.4]]) c.hour('torches', h, x, z);
  c.tablet('torches', 'lullaby', 9, 1.8, 0, -PI / 2);
  cyl(g, 1.6, 1.75, 0.16, 12, C.dark, 0.2, 0.08, 0);
  cyl(g, 1.3, 1.3, 0.05, 12, 0x6a5a82, 0.2, 0.18, 0);
  for (let i = 0; i < 4; i++) box(g, 0.2, 0.05, 0.9, 0xb09040, 0.2 + Math.sin((i * PI) / 2) * 0.7, 0.21, Math.cos((i * PI) / 2) * 0.7, { ry: (i * PI) / 2 });
  for (const s of [-1, 1]) c.torch('torches', s * 6, 2.8, 10, PI);
  c.column('torches', -8, -9, 0.5); c.column('torches', 8, -9, 0.5); c.column('torches', 8, 9, 0.5); c.column('torches', -8, 9, 0.5);
  for (const [x, z] of [[8.3, 3], [8.4, -3], [-8.3, 4.2]]) c.urn('torches', x, z);

  c.torch('sink', 2, 2.3, 3, -PI / 2, 0.8);
  g = c.deco('flood1');
  for (const [x, z, k] of [[-6.4, -1.6, 1], [-1.5, 1.6, 2], [3.8, -1.6, 3], [8.9, 1.5, 4]]) mushrooms(g, x, z, k);
  c.light('flood1', -6.4, 1.2, -1.4, COLD, 1.1, 1.5); c.light('flood1', 3.8, 1.2, -1.4, COLD, 1.1, 1.5);
  beams(g, [-8, -3, 2, 6]);
  F.bones(g, 0.5, -1.4, rnd, 4, 0.4);
  g = c.deco('flood2');
  for (const [x, z, k] of [[1.6, 5.5, 2], [-1.6, 0, 5], [1.6, -6, 3]]) mushrooms(g, x, z, k);
  c.light('flood2', 1.4, 1.2, 5.5, COLD, 1.1, 1.5); c.light('flood2', -1.4, 1.2, 0, COLD, 1, 1.5); c.light('flood2', 1.4, 1.2, -6, COLD, 1.1, 1.5);
  for (const z of [-5, 1, 6]) { box(g, 4, 0.3, 0.35, C.wood, 0, 3.7, z); for (const s of [-1, 1]) box(g, 0.3, 3.7, 0.3, C.wood, s * 1.85, 1.85, z); }
  c.water(['flood1', 'flood2', 'flood3', 'rise', 'sink']);

  g = c.deco('queen');
  c.tablet('queen', 'queen', 0, 2.5, -9, 0, 0xc8a0ff);
  const q = F.at(g, 0, 0, -4.6, 0);
  box(q, 3.4, 0.25, 4.6, C.dark, 0, 0.12, 0);
  const q2 = F.at(q, 0, 0.25, 0, 0);
  F.sarcophagus(q2, 0x9088b8, { w: 1.5, l: 3 });
  F.lid(F.at(q2, 0, 0.92, 0), 0xc8c0e0, { w: 1.5, l: 3, crown: true });
  for (let i = -1; i <= 1; i++) c.block('queen', 0, -4.6 + i * 1.3, 1);
  c.pedestal('queen', 0, -1.4, 'queen', true);
  for (const s of [-1, 1]) {
    F.candles(g, s * 2.4, -6.4, 8, 0xc890ff, 3 + s); F.candles(g, s * 2.4, -2.8, 6, 0xc890ff, 6 + s);
    c.light('queen', s * 2.4, 1.3, -4.6, VIOLET, 2.6, 2);
    c.column('queen', s * 6, -6, 0.5); c.column('queen', s * 6, 4.6, 0.5);
    banner(g, s * 3.6, 4.9, -8.9, 0, 0x583070);
  }
  for (let i = 0; i < 22; i++) { const a = rnd() * PI * 2, d = 1.4 + rnd() * 2.6; box(g, 0.14, 0.05, 0.14, i % 3 ? 0xd8506c : 0xf0d8e0, Math.sin(a) * d, 0.04, -4.2 + Math.cos(a) * d, { ry: rnd() * 6 }); }
  c.torch('queen', 0, 2.8, 9, PI, 1, 0xb070ff);
  c.urn('queen', 8.2, 8.2); c.urn('queen', 7.4, 8.4); c.urn('queen', -8.2, -8.3);
  c.torch('back3', 2, 3, 0, -PI / 2);
  c.torch('back4', 0, 2.5, -2, 0);
  c.urn('back5', 1.4, 2.2);

  // the room behind the wall: a child's things
  g = c.deco('hidden');
  box(g, 0.9, 0.18, 1.9, C.dark, 2.4, 0.09, -3.4);
  const t = F.at(g, 2.4, 0.15, -3.4, 0);
  F.sarcophagus(t, 0xd8c8c0, { w: 0.7, l: 1.5 });
  box(t, 0.78, 0.14, 1.58, 0xf0e4dc, 0, 1.0, 0);
  for (let i = 0; i < 8; i++) box(t, 0.13, 0.08, 0.13, i % 2 ? 0xe86a8a : 0xf8e8a0, (rnd() - 0.5) * 0.5, 1.12, (rnd() - 0.5) * 1.2, { ry: i });
  c.block('hidden', 2.4, -3.9, 0.7); c.block('hidden', 2.4, -2.9, 0.7);
  horse(F.at(g, 0.4, 0, -4.4, 0.6));
  for (let i = 0; i < 6; i++) F.candles(g, [-3.8, -1.6, 4.2, 4.3, -4, 1.2][i], [-5.1, -5.3, -1, 4.6, 4.9, 5.2][i], 4 + (i % 3), 0xffc870, i + 1);
  box(g, 3.2, 0.04, 2.2, 0x9a3048, 0.4, 0.02, 1);
  box(g, 2.8, 0.05, 1.8, 0xc87848, 0.4, 0.022, 1);
  // drawings in chalk: a house, the three of them under a sun
  const ch = { glow: 0.9 };
  for (const [x, y, w, h, r, k] of [[-2.6, 1.3, 0.7, 0.05, 0, 0xe8e0d0], [-2.95, 1.6, 0.05, 0.6, 0, 0xe8e0d0], [-2.25, 1.6, 0.05, 0.6, 0, 0xe8e0d0], [-2.8, 2.05, 0.6, 0.05, 0.7, 0xe08070], [-2.4, 2.05, 0.6, 0.05, -0.7, 0xe08070], [-1.2, 1.5, 0.05, 0.6, 0, 0x90b8f0], [-0.8, 1.5, 0.05, 0.5, 0, 0xf0a0c0], [-0.45, 1.4, 0.05, 0.3, 0, 0xf0e080], [-1.2, 1.9, 0.18, 0.18, 0, 0x90b8f0], [-0.8, 1.85, 0.17, 0.17, 0, 0xf0a0c0], [-0.45, 1.65, 0.15, 0.15, 0, 0xf0e080], [-1.5, 2.5, 0.3, 0.3, 0.78, 0xffe060]]) box(g, w, h, 0.03, k, x, y, -5.97, { ...ch, rz: r });
  c.light('hidden', -2, 1.8, -4.6, 0xffb860, 2.6, 2.4); c.light('hidden', 2.6, 1.8, 3.6, 0xffb860, 2.4, 2);
  c.tablet('hidden', 'ilinca', 5, 1.7, 0, -PI / 2, 0xffd890);
  c.chest('box', 'hidden', 2.6, 4.2, PI);

  // ---------------------------------------------------------------- north: the vigil and the throne
  g = c.deco('vigil');
  c.rest('vigil', -3, 0);
  c.tablet('vigil', 'vigil', 5, 1.8, 0, -PI / 2);
  for (const z of [-3.6, 3.6]) { box(g, 0.6, 0.45, 2, C.wood, 4.2, 0.25, z); F.candles(g, -4.2, z, 5, 0xffb850, 4 + z); }
  c.torch('vigil', 3.9, 2.8, -5, 0); c.torch('vigil', -3.9, 2.8, 5, PI);
  for (const [x, z] of [[-4.3, 4.3], [4.3, 2]]) c.urn('vigil', x, z);

  g = c.deco('throne');
  box(g, 3.2, 0.05, 20, 0x5e1422, 0, 0.02, 2);
  for (const s of [-1, 1]) box(g, 0.16, 0.06, 20, 0xa8822c, s * 1.45, 0.025, 2);
  for (const s of [-1, 1]) for (const z of [-5.5, 1.5, 8.5]) c.column('throne', s * 8.4, z, 0.75);
  throne(F.at(g, 0, 0, -10.2, 0));
  c.light('throne', 0, 6.4, -6.4, 0x9ab0e8, 3, 0); // a cold light from nowhere falls on whoever sits there
  for (const x of [-1.3, 0, 1.3]) c.block('throne', x, -10.4, 1);
  // the small coffin he kept at his side
  const k = F.at(g, 3.7, 0, -9.6, -0.2);
  box(k, 1.1, 0.5, 2, C.dark, 0, 0.25, 0);
  box(k, 0.7, 0.45, 1.6, 0xe8dcd0, 0, 0.7, 0);
  box(k, 0.78, 0.1, 1.68, C.gold, 0, 0.95, 0);
  for (let i = 0; i < 9; i++) box(k, 0.14, 0.1, 0.14, i % 2 ? 0xd8506c : 0xf4ecd8, (rnd() - 0.5) * 0.5, 1.03, (rnd() - 0.5) * 1.3, { ry: i });
  c.block('throne', 3.7, -10, 0.8); c.block('throne', 3.7, -9.1, 0.8);
  for (const s of [-1, 1]) {
    c.fire('throne', s * 5.9, -9.2, WARM, 4.6, true);
    c.fire('throne', s * 11, 10, WARM, 4.2, true);
    F.bones(g, s * 11.6, -3, rnd, 22, 1.4); F.bones(g, s * 11.4, 5, rnd, 18, 1.3); F.bones(g, s * 5, -11, rnd, 10, 0.8);
    for (const z of [-2, 5]) banner(g, s * 12.95, 7.4, z, -s * PI / 2, 0x4a1626, 1.5);
    for (const x of [3.6, 6.6]) banner(g, s * x, 7.6, -11.95, 0, 0x4a1626, 1.5);
  }
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 6], [4, 6]]) chain(g, x, 9.4, z, 2.4 + ((x + z) % 3) * 0.4);
  c.chest('king', 'throne', -3.6, -9.2, 0);
  c.wayOut('throne', -9.4, -11.9);
}

// ------------------------------------------------------------------ small pieces
function banner(p, x, y, z, ry, color, s = 1) {
  const g = F.at(p, x, y, z, ry);
  box(g, 1.5 * s, 0.1, 0.1, C.iron, 0, 0, 0.08);
  box(g, 1.2 * s, 1.9 * s, 0.05, color, 0, -1 * s, 0.08);
  for (const k of [-1, 0, 1]) box(g, 0.34 * s, 0.4 * s, 0.05, color, k * 0.41 * s, (-2.05 - (k ? 0 : 0.18)) * s, 0.08);
  box(g, 0.5 * s, 0.12 * s, 0.03, C.gold, 0, -0.75 * s, 0.12);
  for (const k of [-1, 0, 1]) box(g, 0.1 * s, 0.24 * s, 0.03, C.gold, k * 0.19 * s, -0.6 * s, 0.12);
  box(g, 0.1 * s, 0.6 * s, 0.03, C.gold, 0, -1.2 * s, 0.12);
}
function chandelier(p, x, y, z) {
  const g = F.at(p, x, y, z, 0);
  box(g, 0.07, 1.9, 0.07, C.iron, 0, 0.9, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2, sx = Math.sin(a), cz = Math.cos(a);
    box(g, 1.06, 0.1, 0.12, C.iron, sx * 1.25, 0, cz * 1.25, { ry: a });
    if (i % 2) continue;
    box(g, 0.05, 1.5, 0.05, C.iron, sx * 0.6, 0.55, cz * 0.6, { rx: -cz * 0.9, rz: sx * 0.9 });
    cyl(g, 0.06, 0.07, 0.24, 5, 0xe8dcc0, sx * 1.25, 0.17, cz * 1.25);
    cyl(g, 0, 0.06, 0.2, 4, 0xffb850, sx * 1.25, 0.38, cz * 1.25, { glow: 3 });
  }
}
function chain(p, x, y, z, len) {
  for (let i = 0; i < len / 0.24; i++) box(p, i % 2 ? 0.05 : 0.14, 0.2, i % 2 ? 0.14 : 0.05, C.rust, x, y - 0.1 - i * 0.22, z);
  cyl(p, 0.2, 0.06, 0.2, 5, C.iron, x, y - len - 0.1, z);
}
function cobweb(p, x, y, z, ry) {
  const g = F.at(p, x, y, z, ry);
  for (let i = 0; i < 4; i++) box(g, 1.5 - i * 0.3, 0.02, 0.02, 0x6a6878, 0.4 - i * 0.05, -i * 0.28, 0.4 - i * 0.05, { ry: PI / 4, rz: 0.1 });
  box(g, 0.02, 1.5, 0.02, 0x6a6878, 0.35, -0.5, 0.35, { rz: 0.5 });
}
function mushrooms(p, x, z, k) {
  for (let i = 0; i < 5; i++) {
    const a = i * 2.2 + k, d = 0.1 + i * 0.08, h = 0.85 + ((i * 3 + k) % 4) * 0.14, s = 0.1 + ((i + k) % 3) * 0.05;
    cyl(p, 0.03, 0.05, h, 4, 0x8aa89c, x + Math.sin(a) * d, h / 2, z + Math.cos(a) * d);
    cyl(p, 0.02, s, 0.12, 6, 0x50e8d0, x + Math.sin(a) * d, h + 0.04, z + Math.cos(a) * d, { glow: 1.7 });
  }
}
function beams(p, xs) {
  for (const x of xs) { box(p, 0.35, 0.3, 4, C.wood, x, 3.7, 0); for (const s of [-1, 1]) box(p, 0.3, 3.7, 0.3, C.wood, x, 1.85, s * 1.85); }
}
function horse(p) {
  box(p, 0.22, 0.26, 0.6, 0xb8703a, 0, 0.5, 0);
  box(p, 0.16, 0.34, 0.18, 0xb8703a, 0, 0.74, 0.3, { rx: 0.4 });
  box(p, 0.14, 0.16, 0.32, 0xb8703a, 0, 0.92, 0.42);
  box(p, 0.06, 0.34, 0.1, 0xf0e4c8, 0, 0.82, 0.2, { rx: 0.4 });
  for (const s of [-1, 1]) { box(p, 0.07, 0.36, 0.08, 0x8a5028, s * 0.09, 0.26, 0.2); box(p, 0.07, 0.36, 0.08, 0x8a5028, s * 0.09, 0.26, -0.2); box(p, 0.05, 0.07, 1.0, C.red, s * 0.14, 0.06, 0); }
  box(p, 0.24, 0.05, 0.26, C.red, 0, 0.65, -0.02);
}
function throne(p) {
  box(p, 4.4, 0.3, 3, C.dark, 0, 0.15, 0.2);
  box(p, 3.2, 0.3, 2.3, C.stone, 0, 0.42, 0);
  box(p, 2, 1, 1.4, C.stone, 0, 1.0, 0);
  box(p, 1.6, 0.14, 1.2, C.red, 0, 1.55, 0.06);
  box(p, 2.2, 3.4, 0.4, C.stone, 0, 2.7, -0.75);
  for (const s of [-1, 1]) {
    box(p, 0.36, 0.8, 1.5, C.dark, s * 1.05, 1.9, 0);
    F.skull(p, s * 1.05, 2.28, 0.6, 1.5);
    box(p, 0.4, 4.4, 0.5, C.dark, s * 1.2, 2.5, -0.8);
    cyl(p, 0, 0.26, 1.1, 4, C.bone, s * 1.2, 5.2, -0.8);
    for (let i = 0; i < 3; i++) cyl(p, 0, 0.1, 1.5 + i * 0.3, 4, C.bone, s * (0.35 + i * 0.28), 4.9 - i * 0.2, -0.75, { rz: -s * (0.12 + i * 0.16) });
  }
  F.skull(p, 0, 4.0, -0.5, 2.4);
  box(p, 1.1, 1.5, 0.06, C.red, 0, 2.8, -0.53);
}
