import * as THREE from 'three';
import { V3, sstep } from '../core.js';
import { elfWindow, hideGnome, mailbox } from '../eggs.js';
import { fireworks } from '../fx/fireworks.js';
import { lightString } from '../lights.js';
import { MAT, cobbleMat } from '../materials.js';
import { C, PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { snowman } from '../props/animals.js';
import { HOUSE_COLS, house } from '../props/buildings.js';
import { lamp, presents, xmasTree } from '../props/decor.js';
import { shell, skyEggs } from './shell.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { fbm, pick, reseed, rr } from '../util/random.js';
import { blowHat, snowballs } from '../eggs/mischief.js';
import { wanderingCat } from '../eggs/critters.js';

// ================================================================ SCENE 2 — village square
export function sceneVillage() {
  reseed(22);
  const { S, camera, ups } = shell({ fog: 0x0d1128, fogD: 0.016, moonDir: [0.6, 0.6, -0.4], moonI: 0.6, moonCol: 0x9aaaff, hemiSky: 0x343a80, hemiGround: 0x18141a, hemiI: 0.6, shadowExtent: 34,
    env: { top: 0x080a20, hor: 0x281e40, bot: 0x201818, blobs: [[0xffa050, 4, 14], [0xff2020, 3, 4], [0x20ff50, 3, 4], [0x3050ff, 3, 3]] }, envI: 0.6 });
  const skyM = sky(S, { top: 0x02030c, mid: 0x0a0c30, hor: 0x2a2050, moon: [0.6, 0.5, -0.6], aurora: 0, glow: 0x301a30, milky: 1.2 });
  const hFn = (x, z) => { const d = Math.hypot(x, z), fl = sstep(d, 36, 60); return (fbm(x * 0.02, z * 0.02 + 5, 4) - 0.4) * 22 * fl + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.15; };
  terrain(S, 320, 240, hFn);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(15, 64), cobbleMat(9, 9, { snow: 0.5, rough: 0.5, env: 1.2 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.06; plaza.receiveShadow = true; S.add(plaza);
  mountains(S, { rIn: 220, rOut: 420, height: 70, seed: 7, tint: 0.8 });
  forest(S, { count: 420, rMin: 42, rMax: 130, hFn });
  // houses ring
  const N = 15;
  for (let i = 0; i < N; i++) {
    if (i === 4 || i === 11) continue;
    const a = i / N * Math.PI * 2 + rr(-0.03, 0.03), rad = 27 + rr(-1, 1.5);
    const x = Math.sin(a) * rad, z = Math.cos(a) * rad;
    const w = rr(5.5, 7.5), h = rr(5.5, 9);
    const hg = house(S, { x, z, rotY: a + Math.PI, w, d: 7, h, roofH: rr(2.6, 3.6), wall: pick(HOUSE_COLS), ups, colors: i % 3 === 0 ? PAL.multi : PAL.warm, lightMode: i % 4 === 1 ? 1 : 0 });
    if (i === 6) {
      const floors = Math.max(1, Math.round(h / 2.8)), fh = h / floors, cols = Math.max(1, Math.floor((w - 0.8) / 1.6));
      elfWindow(hg, (0 - (cols - 1) / 2) * (w - 0.6) / cols + 0.1, fh * 0.55 - 0.675, 3.56, ups, camera, { s: 1.45, near: 33 });
    }
  }
  // tree
  xmasTree(S, { height: 14, radius: 4.8, snow: 0.35, nBulbs: 1700, nOrn: 280, colors: PAL.multi, bulbSize: 0.07, bulbI: 5, ups, lights: 3, lightI: 60, seed: 5 });
  presents(S, 0, 0, 14, 6, 0.06);
  // fence ring with chase lights
  const fp = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2; fp.push(new V3(Math.cos(a) * 6.8, 0.75, Math.sin(a) * 6.8)); if (i < 28) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 8), MAT.gold); p.position.set(fp[i].x, 0.45, fp[i].z); S.add(p); } }
  lightString(S, fp, { perSeg: 8, sag: 0.08, colors: [C(1, .55, .2)], size: 0.035, intensity: 6, mode: 1 });
  // lamp posts + canopy strings from tree top
  const LP = 10, tops = [];
  for (let i = 0; i < LP; i++) {
    const a = i / LP * Math.PI * 2 + 0.3; const l = lamp(S, Math.sin(a) * 13, Math.cos(a) * 13, 0.06, { height: 3.6, light: i % 2 === 0, intensity: 18, ups });
    tops.push(l.top.clone().add(new V3(0, 0.55, 0)));
  }
  for (let i = 0; i < LP; i++) {
    lightString(S, [tops[i], tops[(i + 1) % LP]], { perSeg: 16, sag: 0.9, colors: PAL.classic, size: 0.05, intensity: 5 });
    lightString(S, [new V3(0, 12.3, 0).add(tops[i].clone().setY(0).multiplyScalar(0.12)), tops[i]], { perSeg: 34, sag: 0.8, colors: PAL.warm, size: 0.04, intensity: 5, mode: 0, wire: true });
  }
  snowfall(S, { center: new V3(0, 9, 0), box: new V3(64, 26, 64), speed: 0.8, count: 7000 });
  const sm = snowman(S, 9.5, 0.06, 8.5, 0.8, 0.9);
  blowHat(sm, ups, { chance: 0.35 });
  snowballs(S, ups, camera, [{ c: new V3(9.5, 0.06 + 1.0, 8.5), r: 0.33 }]);
  wanderingCat(S, ups, camera, [[new V3(5.5, 0.06, 13.5), new V3(14.5, 0.06, 4.5)], [new V3(13.5, 0.06, -3.5), new V3(6.5, 0.06, 12.5)]], { chance: 0.35 });
  mailbox(S, 12.0, 0.06, 4.2, 0.35);
  hideGnome(S, ups, [[8.0, 0.06, 10.6, 0.6], [11.3, 0.06, 2.6, 1.0], [4.6, 0.06, 7.7, 0.4], [13.4, 0.06, -2.5, 1.3]]);
  fireworks(S, ups, { center: new V3(-90, 10, -230), spread: new V3(80, 10, 30), height: [45, 75], radius: [12, 20], every: [8, 16], slots: 3, sound: 0.2, size: 0.6 });
  skyEggs({ S, ups, camera }, skyM, [0.6, 0.5, -0.6]);
  return { title: 'The Village Tree', ground: hFn, S, camera, ups, exposure: 0.95, bloom: [0.42, 0.35, 1.0], dof: 0.3,
    amb: { wind: 0.3, bells: 0.8 },
    orbit: { target: new V3(0, 6, 0), radius: [22, 17], height: [3.2, 5.5], angle: [0.2, 1.25], pan: [1.6, 2.5, 1.6] } };
}
