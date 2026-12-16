import * as THREE from 'three';
import { model } from '../assets.js';
import { U, V3 } from '../core.js';
import { hideGnome } from '../eggs.js';
import { glow, lightString } from '../lights.js';
import { MAT, cobbleMat } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { HOUSE_COLS, house, marketStall } from '../props/buildings.js';
import { lamp, starGeo, xmasTree } from '../props/decor.js';
import { shell } from './shell.js';
import { sky } from '../sky.js';
import { terrain } from '../terrain.js';
import { R, pick, reseed, rr } from '../util/random.js';
import { wanderingCat } from '../eggs/critters.js';

// ================================================================ SCENE 5 — market street
export function sceneMarket() {
  reseed(55);
  const { S, camera, ups } = shell({ fog: 0x120e24, fogD: 0.02, moonDir: [-0.3, 0.7, 0.5], moonI: 0.45, moonCol: 0xa0a8ff, hemiSky: 0x3a3070, hemiGround: 0x201418, hemiI: 0.55, shadowExtent: 30, shadowCenter: new V3(-8, 0, 0),
    env: { top: 0x0a0820, hor: 0x302040, bot: 0x201410, blobs: [[0xffa040, 5, 18], [0xff3030, 3, 4], [0x30ff60, 3, 3], [0xffd080, 4, 8]] }, envI: 0.7 });
  sky(S, { top: 0x03020e, mid: 0x0e0a30, hor: 0x3a2050, moon: [-0.3, 0.55, 0.6], glow: 0x40202a, stars: 0.8 });
  const hFn = () => 0;
  terrain(S, 200, 60, hFn);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(90, 13), cobbleMat(27, 4, { snow: 0.6, rough: 0.42, env: 1.4 }));
  street.rotation.x = -Math.PI / 2; street.position.y = 0.02; street.receiveShadow = true; S.add(street);
  // houses rows
  for (const side of [-1, 1]) {
    let x = -46;
    while (x < 46) { const w = rr(5, 7.5); house(S, { x: x + w / 2, z: side * 13, rotY: side > 0 ? Math.PI : 0, w, d: 7, h: rr(7, 11), roofH: rr(2.8, 4), wall: pick(HOUSE_COLS), ups, colors: R() < 0.3 ? PAL.multi : PAL.warm, chimney: R() < 0.5 }); x += w + 0.15; }
  }
  // stalls
  for (const side of [-1, 1]) for (const x of [-32, -27.8, -23.6, -19.4, -15.2, -11, 7, 11.2, 15.4, 19.6, 23.8]) marketStall(S, x + (side > 0 ? 1.2 : 0), side * 4.3, side > 0 ? Math.PI : 0);
  for (const [x, z, ry] of [[-13.2, -5.6, 0.2], [-13.1, -5.7, 0.1], [9.4, 5.6, -0.3], [21.5, -5.5, 0.6], [-25.7, 5.6, 1.3]]) model(S, 'wooden_crate_01', { pos: [x, 0, z], rotY: ry });
  model(S, 'wooden_crate_01', { pos: [-13.15, 0.34, -5.65], rotY: 0.5 });
  // tree at the end of the street
  xmasTree(S, { x: -40, z: 0, height: 11, radius: 3.8, snow: 0.3, nBulbs: 1300, nOrn: 200, colors: PAL.multi, bulbSize: 0.065, bulbI: 5, ups, lights: 2, lightI: 40, seed: 9 });
  // row lights
  for (const x of [-22, 12]) for (const s of [-1, 1]) { const L = new THREE.PointLight(0xffa860, 14, 0, 2); L.position.set(x, 2.4, s * 2.8); S.add(L); }
  // lamps
  for (const x of [-35, -2, 3, 30]) for (const s of [-1, 1]) lamp(S, x, s * 3.2, 0, { height: 3.6, light: x === -2, intensity: 14, ups });
  // overhead zigzags
  const zig = (y, x0, x1, step, colors, size, mode) => { const a = []; let k = 0; for (let x = x0; x <= x1; x += step) a.push(new V3(x, y + rr(-0.2, 0.2), (k++ % 2 ? 1 : -1) * 9.4)); lightString(S, a, { perSeg: 26, sag: 1.0, colors, size, intensity: 5.5, mode, random: colors.length > 3 }); };
  zig(8.2, -44, 44, 4, PAL.warm, 0.04, 0);
  zig(9.0, -42, 44, 5, PAL.multi, 0.05, 0);
  // hanging stars
  for (const x of [-30, -18, -6, 6, 18, 30]) {
    const sg = new THREE.Mesh(starGeo(0.7, 0.3), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd8a0, emissiveIntensity: 4 })); sg.position.set(x, 6.4, 0); S.add(sg);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 3, 4), MAT.wire); wire.position.set(x, 8.2, 0); S.add(wire);
    glow(S, sg.position, 0xffd090, 4, 0.7);
    const ph = R() * 6; ups.push(t => { sg.rotation.y = t * 0.12 + ph; sg.rotation.z = Math.sin(t * 0.5 + ph) * 0.05 * (0.4 + U.gust.value); });
  }
  snowfall(S, { center: new V3(-4, 8, 0), box: new V3(50, 22, 30), speed: 0.85, count: 6000 });
  wanderingCat(S, ups, camera, [[new V3(-15, 0.02, 1.4), new V3(3, 0.02, -0.4)], [new V3(2, 0.02, 1.0), new V3(-15, 0.02, -0.6)]], { chance: 0.4 });
  hideGnome(S, ups, [[-9, 0.02, 2.7, 1.6], [-3, 0.02, -2.8, 1.2], [-12, 0.02, -2.6, 1.4], [-6.5, 0.02, 3.0, 1.8]], 1.3);
  return { title: 'The Christmas Market', S, camera, ups, exposure: 0.95, bloom: [0.42, 0.35, 1.0], dof: 0.35,
    amb: { bells: 0.7, wind: 0.2 },
    orbit: { target: new V3(-6, 3.0, 0), radius: [8, 7], height: [2.3, 2.9], angle: [1.2, 1.95], pan: [4, 0.6, 0.6] } };
}
