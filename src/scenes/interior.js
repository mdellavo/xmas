import * as THREE from 'three';
import { V3, sstep } from '../core.js';
import { frostGrow } from '../fx/atmosphere.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { HOUSE_COLS, frostGlass, house } from '../props/buildings.js';
import { lamp, xmasTree } from '../props/decor.js';
import { forest, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { fbm, pick, rr } from '../util/random.js';

// A box room (x in -X..X, z in Z0..Z1) with a frosted window in the left wall looking out onto a snowy street.
// Returns B (add a box), the plaster material and the window's extent.
export function room(S, ups, { X, Z0, Z1, H, wall = 0xe8dcc4, floorTex = TEX.floor, win = [-0.8, 1.2, 1.0, 2.4], beams = true }) {
  const plaster = new THREE.MeshStandardMaterial({ map: TEX.plaster, color: wall, roughness: 0.9 });
  const B = (w, h, d, x, y, z, m = plaster) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; S.add(b); return b; };
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, Z1 - Z0), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6, envMapIntensity: 0.3 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, (Z0 + Z1) / 2); fl.receiveShadow = true; S.add(fl);
  B(2 * X, H, 0.2, 0, H / 2, Z0 - 0.1); B(2 * X, H, 0.2, 0, H / 2, Z1 + 0.1); B(0.2, H, Z1 - Z0, X + 0.1, H / 2, (Z0 + Z1) / 2);
  const [wz0, wz1, wy0, wy1] = win;
  B(0.2, H, wz0 - Z0, -X - 0.1, H / 2, (Z0 + wz0) / 2); B(0.2, H, Z1 - wz1, -X - 0.1, H / 2, (wz1 + Z1) / 2);
  B(0.2, wy0, wz1 - wz0, -X - 0.1, wy0 / 2, (wz0 + wz1) / 2); B(0.2, H - wy1, wz1 - wz0, -X - 0.1, (H + wy1) / 2, (wz0 + wz1) / 2);
  B(2 * X, 0.2, Z1 - Z0, 0, H + 0.1, (Z0 + Z1) / 2, new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.9 }));
  if (beams) for (let i = -1; i <= 1; i++) B(0.22, 0.24, Z1 - Z0, i * X * 0.6, H - 0.12, (Z0 + Z1) / 2, MAT.darkWood);
  const wf = new THREE.MeshStandardMaterial({ color: 0xece4d4, roughness: 0.5 });
  B(0.3, 0.08, wz1 - wz0 + 0.16, -X, wy0, (wz0 + wz1) / 2, wf); B(0.3, 0.08, wz1 - wz0 + 0.16, -X, wy1, (wz0 + wz1) / 2, wf);
  B(0.3, wy1 - wy0, 0.08, -X, (wy0 + wy1) / 2, wz0, wf); B(0.3, wy1 - wy0, 0.08, -X, (wy0 + wy1) / 2, wz1, wf);
  B(0.1, wy1 - wy0, 0.04, -X, (wy0 + wy1) / 2, (wz0 + wz1) / 2, wf); B(0.1, 0.04, wz1 - wz0, -X, (wy0 + wy1) / 2, (wz0 + wz1) / 2, wf);
  B(0.4, 0.05, wz1 - wz0 + 0.3, -X + 0.12, wy0 - 0.04, (wz0 + wz1) / 2, wf);
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(wz1 - wz0, wy1 - wy0), frostGlass(wz1 - wz0, wy1 - wy0, { col: 0xdde6ff, bright: 0.5 }));
  frostGrow(fg.material, ups); fg.rotation.y = Math.PI / 2; fg.position.set(-X - 0.02, (wy0 + wy1) / 2, (wz0 + wz1) / 2); S.add(fg);
  // the street outside the window
  const out = (x, z) => (x < -X - 8 ? (fbm(x * 0.05, z * 0.05, 3) - 0.4) * 5 * sstep(-x, 14, 40) : -0.02);
  terrain(S, 120, 90, out, MAT.snow, -60, 0);
  forest(S, { count: 120, rMin: 0, rMax: 55, cx: -50, cz: 0, hFn: out, avoid: x => x > -X - 12, shadow: false });
  for (let i = 0; i < 4; i++) house(S, { x: -X - 11 - (i % 2) * 2, z: -12 + i * 8, rotY: Math.PI / 2, w: rr(5.5, 7), d: 6, h: rr(4, 7), roofH: rr(2.2, 3), wall: pick(HOUSE_COLS), ups, colors: i % 2 ? PAL.multi : PAL.warm });
  for (const z of [-4, 6]) lamp(S, -X - 5, z, 0, { height: 3.2, light: true, intensity: 10, ups, glowSize: 2 });
  xmasTree(S, { x: -X - 6.5, z: 1.5, height: 3.5, radius: 1.3, snow: 0.6, nBulbs: 260, nOrn: 0, colors: PAL.multi, bulbSize: 0.05, ups, lights: 1, lightI: 6, seed: 901 });
  snowfall(S, { center: new V3(-X - 9, 5, 0), box: new V3(14, 12, 30), speed: 0.8, count: 2500 });
  return { B, plaster, wf };
}
