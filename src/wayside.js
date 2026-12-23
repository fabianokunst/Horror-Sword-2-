// What the hunter passes on the way from one place to the next: signposts, broken carts, graves by the road, cold
// camps, ruins, hollow trees, the leftovers of those who marched on the castle. Each stretch is one Site (one mesh).
// Coordinates are the valley's own. The parts step aside from trees and rocks (world.openSpot), never onto a road.
import { Site } from './structures.js';
import * as X from './pieces.js';
import { box, cyl } from './models.js';

// (s, put) for each stretch; put(x, z, pad, fn(x, y, z)) finds room around (x, z) and calls fn with the ground there
const STRETCHES = [
  // the south road, by which the hunter came
  [[0, 175], (s, put, g) => {
    put(6.4, 167, 1.6, (x, y, z) => { X.cart(s, x, y, z, 0.5); X.sack(s, x + 1.9, g(x + 1.9, z + 1), z + 1); X.crate(s, x - 1.7, g(x - 1.7, z + 1.6), z + 1.6, 0.8); });
    put(-7, 158, 0.8, (x, y, z) => X.calvary(s, x, y, z, 1.2));
    X.fence(s, -5.6, 172, -6, 156, g, [2, 5]); X.fence(s, 6, 163, 6.4, 152, g, [3]);
    put(9, 158, 1.4, (x, y, z) => X.log(s, x, y, z, 0.5, 3.6));
    put(-9, 162, 1.5, (x, y, z) => X.haystack(s, x, y, z, 0.9)); put(-11.5, 168, 1.5, (x, y, z) => X.haystack(s, x, y, z, 0.75));
  }],
  // fields and the road to the cemetery
  [[-52, 96], (s, put, g) => {
    X.signpost(s, -5.4, g(-5.4, 92.6), 92.6, [Math.PI, -Math.PI / 2, 0]);
    X.fence(s, -40, 89.6, -56, 86.4, g, [3, 6]); X.fence(s, -43, 101.5, -47, 107, g, [1]); X.fence(s, -54, 104, -68, 100, g, [2, 4]);
    put(-59.5, 85.4, 0.7, (x, y, z) => X.calvary(s, x, y, z, 0));
    for (let i = 0; i < 4; i++) put(-64.5 - i * 1.7, 83.6 + (i % 2) * 0.7, 0.8, (x, y, z) => { X.mound(s, x, y, z, 0.1); X.cross(s, x, y, z - 1.2, 0, 0.85, i === 2 ? X.C.stone : undefined); });
    put(-44, 84, 1.5, (x, y, z) => X.haystack(s, x, y, z)); put(-49.5, 81.5, 1.5, (x, y, z) => X.haystack(s, x, y, z, 0.8));
    put(-58, 109, 2.6, (x, y, z) => X.ruin(s, x, y, z, 0.5));
    put(-48, 113, 0.8, (x, y, z) => X.pumpkins(s, x, z, g, 10));
    put(-73.5, 98, 1.2, (x, y, z) => X.cart(s, x, y, z, -0.7)); put(-71, 82, 0.5, (x, y, z) => X.gibbet(s, x, y, z, 0.6));
  }],
  // the river's near bank
  [[0, 66], (s, put, g) => {
    X.signpost(s, 4.8, g(4.8, 66), 66, [0, Math.PI]);
    put(-16, 57, 0.2, (x, y, z) => { X.boat(s, x, y, z, 0.8); }); put(-12.5, 60, 0.6, (x, y, z) => { X.barrel(s, x, y, z); X.crate(s, x - 1.1, g(x - 1.1, z), z, 0.5, 0.6); });
    // nets drying on poles
    put(-20, 62, 0.8, (x, y, z) => { for (const e of [-1, 1]) box(s.g, 0.1, 2, 0.1, X.C.wood3, x + e * 1.3, y + 0.9, z); box(s.g, 2.7, 0.07, 0.07, X.C.wood3, x, y + 1.85, z); box(s.g, 2.3, 1.3, 0.04, 0x8a8468, x, y + 1.15, z, { rx: 0.12, tex: 'cloth', thin: true }); });
    put(13, 62.5, 1.3, (x, y, z) => X.log(s, x, y, z, 1.2, 3)); put(17, 66, 1, (x, y, z) => X.camp(s, x, y, z, 0.6));
    X.stakes(s, -5.6, g(-5.6, 63), 63, 0.3, 2);
  }],
  // the crossroads beyond the bridge
  [[12, 12], (s, put, g) => {
    X.signpost(s, 13.4, g(13.4, 5), 5, [Math.PI, Math.PI / 2, -Math.PI * 0.75, 0]);
    put(4.4, 22, 0.6, (x, y, z) => X.gibbet(s, x, y, z, 2.6)); put(17.5, 17, 1.4, (x, y, z) => X.camp(s, x, y, z, 1.1, true));
    put(21, 14.4, 1.2, (x, y, z) => X.cart(s, x, y, z, 2.2, false)); put(1, 4.6, 0.4, (x, y, z) => X.pike(s, x, y, z, 0.4)); put(-1.6, 8.6, 0.4, (x, y, z) => X.pike(s, x, y, z, 1.4, 2.2));
    put(-4.4, 27, 2.6, (x, y, z) => X.ruin(s, x, y, z, 2.4)); X.fence(s, 15, 26, 27, 22.5, g, [2, 3]);
    put(24, 25.5, 1.4, (x, y, z) => X.haystack(s, x, y, z, 0.7));
  }],
  // the climb to the mill
  [[66, 2], (s, put, g) => {
    put(33, 13.6, 1.4, (x, y, z) => { X.cart(s, x, y, z, 1.9); X.bones(s, x + 1.8, g(x + 1.8, z + 1.4), z + 1.4, 6); });
    put(45, -6.4, 1.3, (x, y, z) => X.camp(s, x, y, z, 0.4)); X.fence(s, 53, 8.6, 68, 6, g, [2, 5]); X.fence(s, 74, 3.4, 86, 0.2, g, [1, 4]);
    put(72, -11, 1.8, (x, y, z) => X.hollowTree(s, x, y, z, 0.4)); put(76, 15, 4.8, (x, y, z) => X.menhirs(s, x, z, g));
    put(55.5, -3.4, 0.5, (x, y, z) => X.pike(s, x, y, z, 0.2)); put(94, -13, 0.8, (x, y, z) => X.calvary(s, x, y, z, 0.2, false));
    put(88, 6, 1.4, (x, y, z) => X.haystack(s, x, y, z, 0.85)); put(98, -1.6, 1, (x, y, z) => { X.sack(s, x, y, z); X.sack(s, x + 0.6, y, z + 0.4, 0.8); });
  }],
  // the way up to the gallows
  [[-14, -14], (s, put, g) => {
    put(-3.4, -7.6, 0.5, (x, y, z) => X.gibbet(s, x, y, z, 2.2)); put(-15.5, -18, 0.4, (x, y, z) => X.pike(s, x, y, z, 0.9)); put(-23.5, -26.6, 0.4, (x, y, z) => X.pike(s, x, y, z, 0.6, 2.2)); put(-27.6, -22.4, 0.4, (x, y, z) => X.pike(s, x, y, z, 1));
    put(-9, -1.6, 1.3, (x, y, z) => X.log(s, x, y, z, 0.9, 3.4)); put(-12, -21, 1.8, (x, y, z) => X.hollowTree(s, x, y, z, 1)); put(1.6, -4, 1, (x, y, z) => { X.mound(s, x, y, z, 0.8); X.cross(s, x + 0.9, g(x + 0.9, z - 0.9), z - 0.9, 0.8); });
    X.rubble(s, -20, g(-20, -9.5), -9.5, 6, 1.4, 0x6c6c80);
  }],
  // the long road north
  [[24, -45], (s, put, g) => {
    put(27.5, -21, 1.8, (x, y, z) => X.hollowTree(s, x, y, z, -1.2)); put(14.4, -28, 0.8, (x, y, z) => X.calvary(s, x, y, z, 1.4));
    X.fence(s, 15.6, -9, 19.4, -20, g, [1, 3]); put(33, -36, 2.6, (x, y, z) => X.ruin(s, x, y, z, 3.6)); put(17, -44, 1.3, (x, y, z) => X.cart(s, x, y, z, 0.3));
    put(25.6, -58, 0.6, (x, y, z) => X.gibbet(s, x, y, z, 3)); put(12.6, -61, 1.4, (x, y, z) => X.camp(s, x, y, z, 2)); put(37, -46, 1.2, (x, y, z) => X.log(s, x, y, z, 0.2, 3));
    for (let i = 0; i < 3; i++) put(10.6 - i * 0.4, -67 - i * 2.2, 0.8, (x, y, z) => { X.mound(s, x, y, z, 1.4); X.cross(s, x - 1.2, g(x - 1.2, z), z, 1.4, 0.8); });
  }],
  // where the road forks to the abbey
  [[4, -96], (s, put, g) => {
    X.signpost(s, 14.4, g(14.4, -84), -84, [Math.PI * 1.13, -Math.PI / 2, 0.24]);
    put(16, -93, 1.4, (x, y, z) => X.camp(s, x, y, z, 2.6, true)); put(20, -88, 1.2, (x, y, z) => X.cart(s, x, y, z, 2.9, false));
    put(-6, -99, 0.8, (x, y, z) => X.calvary(s, x, y, z, 0.8)); put(8, -106, 4.6, (x, y, z) => X.menhirs(s, x, z, g, 5, 3.6)); put(-1, -80.5, 1.3, (x, y, z) => X.log(s, x, y, z, 1.4, 3.6));
    X.stakes(s, 8.6, g(8.6, -99), -99, 2.8); put(-11.5, -108, 0.5, (x, y, z) => X.pike(s, x, y, z, 0.3)); put(2.4, -113, 0.5, (x, y, z) => X.pike(s, x, y, z, -0.4));
  }],
  // the monks' road
  [[-46, -91], (s, put, g) => {
    X.fence(s, -20, -92.6, -33, -95.2, g, [2, 5]); put(-29, -83.4, 2.4, (x, y, z) => X.ruin(s, x, y, z, 0.9)); put(-52, -86, 0.8, (x, y, z) => X.calvary(s, x, y, z, 0.1, false));
    put(-44, -97.6, 1, (x, y, z) => { cyl(s.g, 0.9, 1, 1, 8, X.C.stone, x, y + 0.4, z); cyl(s.g, 0.7, 0.7, 1.02, 8, 0x0a0a14, x, y + 0.42, z); X.rubble(s, x, y, z, 5, 1.7); s.block(x, z, 1); });
    for (const [px, pz] of [[-70, -87.4], [-73, -101], [-80, -87.6]]) put(px, pz, 0.9, (x, y, z) => { box(s.g, 1, 0.7, 1, X.C.stone, x, y + 0.25, z); cyl(s.g, 0.26, 0.42, 1.4, 6, 0xa098a8, x, y + 1.25, z); if (px < -75) box(s.g, 0.32, 0.32, 0.32, 0xa098a8, x, y + 2.1, z); else box(s.g, 0.32, 0.32, 0.32, 0xa098a8, x + 0.8, y + 0.15, z + 0.4, { ry: 0.7 }); s.block(x, z, 0.7); });
    put(-58, -100, 1.3, (x, y, z) => X.log(s, x, y, z, 0.3, 3.2)); put(-38, -84.6, 1.2, (x, y, z) => X.cart(s, x, y, z, 1.4));
  }],
  // the last climb: what is left of the army that marched on the castle
  [[-6, -140], (s, put, g) => {
    for (const [px, pz, a] of [[-17.4, -121, 0.8], [-6, -124, -0.5], [-13.6, -133, 0.5], [-1.4, -138, -0.6], [-7.6, -147, 0.4], [4.6, -148, -0.4], [-3.8, -155, 0.3], [7, -156, -0.3]]) put(px, pz, 0.4, (x, y, z) => X.pike(s, x, y, z, a, 2.3 + (Math.abs(px) % 1)));
    X.stakes(s, -20.4, g(-20.4, -130), -130, 2.7); X.stakes(s, 3.6, g(3.6, -130), -130, -2.7); X.stakes(s, -10.6, g(-10.6, -142), -142, 2.8); X.stakes(s, 8.6, g(8.6, -143), -143, -2.8);
    put(-19, -138, 1.5, (x, y, z) => { X.cart(s, x, y, z, 0.6); X.bones(s, x + 2, g(x + 2, z + 1), z + 1, 7); }); put(12, -136, 1.5, (x, y, z) => { X.cart(s, x, y, z, 2.4); X.crate(s, x - 1.8, g(x - 1.8, z + 1.2), z + 1.2, 0.5); });
    // a torn tent, shields in the mud, a standard still up
    put(-22, -147, 2.2, (x, y, z) => { for (const e of [-1, 1]) box(s.g, 0.08, 2.4, 3.2, 0xa89468, x + e * 0.8, y + 0.95, z, { rz: e * 0.62, tex: 'cloth' }); box(s.g, 0.12, 0.12, 3.6, X.C.wood3, x, y + 1.95, z); s.block(x, z, 1.4); });
    for (const [px, pz, c] of [[-15, -128, 0x9a2020], [1, -143, 0x3a5a8a], [-9.6, -137, 0xc8a030], [9, -151, 0x9a2020]]) put(px, pz, 0.3, (x, y, z) => { cyl(s.g, 0.42, 0.42, 0.08, 8, c, x, y + 0.12, z, { rx: 0.25, rz: 0.2, tex: 'plank' }); cyl(s.g, 0.12, 0.12, 0.14, 6, X.C.iron, x, y + 0.14, z, { rx: 0.25, rz: 0.2 }); box(s.g, 0.05, 0.05, 1.9, X.C.wood3, x + 0.6, y + 0.1, z, { ry: x }); });
    put(-1.6, -128, 0.5, (x, y, z) => { box(s.g, 0.12, 4, 0.12, X.C.wood3, x, y + 1.9, z, { rz: 0.1 }); box(s.g, 1.2, 1.7, 0.05, 0x9a2020, x + 0.4, y + 2.9, z, { rz: 0.16, tex: 'cloth', thin: true }); s.block(x, z, 0.3); });
    for (const [px, pz] of [[-13, -146], [3, -152], [-3, -133]]) put(px, pz, 0.3, (x, y, z) => X.bones(s, x, y, z, 7));
  }],
  // the lake: a landing stage nobody uses, a boat that came back empty
  [[-122, -50], (s, put, g) => {
    for (let i = 0; i < 9; i++) box(s.g, 1.9, 0.1, 0.84, i % 3 ? X.C.wood2 : X.C.wood3, -122 - i * 0.9, 0.72, -51 + (i % 2) * 0.05, { ry: Math.PI / 2 + Math.sin(i * 5) * 0.06 });
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) box(s.g, 0.18, 3, 0.18, X.C.beam, -122.6 - i * 2.2, -0.3, -51 + e * 0.95);
    X.boat(s, -127.4, 0, -48.4, 1.9); put(-117, -47, 0.4, (x, y, z) => X.boat(s, x, y, z, 0.4));
    put(-114.5, -56, 2.4, (x, y, z) => X.ruin(s, x, y, z, 1.2)); put(-116, -51.6, 0.6, (x, y, z) => { X.barrel(s, x, y, z); X.crate(s, x - 0.2, g(x - 0.2, z + 1.2), z + 1.2, 0.3, 0.7); });
    put(-112, -44, 1.3, (x, y, z) => X.camp(s, x, y, z, 1.3)); put(-121, -62, 1.3, (x, y, z) => X.log(s, x, y, z, 0.8, 4));
  }],
];

// world: heightAt as `ground`, openSpot, addSite; roadDist: how far a spot is from the nearest road
export function buildWayside(world, ground, roadDist) {
  for (const [[cx, cz], build] of STRETCHES) {
    const s = new Site(0, 0, 0, 0);
    const put = (x, z, pad, fn) => {
      const free = (q) => q && roadDist(q.x, q.z) > pad + 3 && q;
      let q = free(world.openSpot(x, z, pad, 0.1));
      // the nearest room around it that isn't on the road
      for (let r = 1; !q && r < 7; r += 1) for (let i = 0; i < 8 && !q; i++) q = free(world.openSpot(x + Math.sin(i * 0.785) * r, z + Math.cos(i * 0.785) * r, pad, 0.1));
      if (q) fn(q.x, ground(q.x, q.z), q.z);
      else world.missing.push([x, z]);
      for (const o of s.obstacles.splice(0)) world.addObstacle(o);
    };
    build(s, put, ground);
    s.center = { x: cx, z: cz };
    world.addSite(s.finish());
  }
}
