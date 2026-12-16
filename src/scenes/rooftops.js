import * as THREE from 'three';
import { V3 } from '../core.js';
import { wanderingCat } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { snowballs } from '../eggs/mischief.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { HOUSE_COLS, house } from '../props/buildings.js';
import { lamp, xmasTree } from '../props/decor.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { canvasTex } from '../textures.js';
import { R, pick, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// silhouettes of people inside lit windows (drawn black, the window's glow shows around them)
const person = (g, x, y, s, { arm = 0, lean = 0 } = {}) => {
  g.save(); g.translate(x, y); g.rotate(lean); g.scale(s, s);
  g.beginPath(); g.arc(0, -70, 15, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-22, -50); g.quadraticCurveTo(0, -58, 22, -50); g.lineTo(26, 40); g.lineTo(-26, 40); g.closePath(); g.fill();
  g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(18, -44); g.lineTo(18 + Math.cos(arm) * 40, -44 - Math.sin(arm) * 40); g.stroke();
  g.restore();
};
const SILS = [
  c => { c.fillRect(30, 190, 196, 14); c.fillRect(40, 204, 10, 60); c.fillRect(206, 204, 10, 60); person(c, 70, 170, 0.8, { arm: -0.4 }); person(c, 186, 175, 0.85, { arm: 2.6 }); person(c, 128, 190, 0.55); },   // supper at the table
  c => { c.beginPath(); c.moveTo(80, 60); c.lineTo(20, 260); c.lineTo(140, 260); c.closePath(); c.fill(); person(c, 190, 230, 1, { arm: 2.2 }); },                                                           // trimming the tree
  c => { person(c, 100, 220, 1, { arm: 0.9, lean: 0.12 }); person(c, 160, 222, 0.95, { arm: 2.3, lean: -0.12 }); },                                                                                          // dancing
  c => { person(c, 128, 210, 1.1, { arm: 1.4 }); c.beginPath(); c.ellipse(172, 145, 22, 13, -0.3, 0, 7); c.fill(); c.beginPath(); c.moveTo(186, 130); c.lineTo(192, 116); c.lineTo(196, 134); c.fill(); },   // someone holding up the cat
  c => { person(c, 128, 150, 0.7, { arm: 2.4 }); },                                                                                                                                                           // a child jumping
];
const SIL_TEX = SILS.map(draw => canvasTex(256, 300, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#000'; draw(g); }));

// ================================================================ SCENE — over the rooftops
export function sceneRooftops() {
  reseed(233);
  const sc = shell({ fog: 0x0c1230, fogD: 0.012, moonDir: [0.5, 0.55, -0.6], moonI: 0.9, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 34,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 4, 10], [0xff2020, 2, 3], [0x20ff60, 2, 3]] }, envI: 0.6 });
  const { S, camera, ups } = sc;
  const MOON = [0.5, 0.35, -0.75];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.35, glow: 0x0a1a30 });
  const hFn = () => 0;
  terrain(S, 400, 40, hFn);
  mountains(S, { rIn: 220, rOut: 440, height: 110, seed: 91 });
  forest(S, { count: 500, rMin: 50, rMax: 180, hFn });
  // a few rows of houses, crowded together along the lanes
  const sils = [];
  const silM = SIL_TEX.map(t => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.88, depthWrite: false, color: 0x000000 }));
  const houses = [];
  for (let row = -2; row <= 2; row++) {
    let x = -30 + rr(0, 3);
    while (x < 30) {
      const w = rr(5.2, 7.5), d = 7, h = rr(5.5, 10), roofH = rr(2.6, 3.8), z = row * 11 + rr(-0.6, 0.6), rotY = row % 2 ? Math.PI : 0;
      const g = house(S, { x: x + w / 2, z, rotY, w, d, h, roofH, wall: pick(HOUSE_COLS), ups, colors: R() < 0.3 ? PAL.multi : PAL.warm, lightMode: R() < 0.2 ? 1 : 0 });
      houses.push({ g, w, d, h, roofH });
      // silhouettes in some of the front windows (same layout house() uses)
      const floors = Math.max(1, Math.round(h / 2.8)), fh = h / floors, cols = Math.max(1, Math.floor((w - 0.8) / 1.6));
      for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
        if ((f === 0 && c === Math.floor(cols / 2) && cols % 2 === 1) || R() > 0.3) continue;
        const k = Math.floor(R() * SIL_TEX.length), m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.94), silM[k]);
        const wx = (c - (cols - 1) / 2) * (w - 0.6) / cols;
        m.position.set(wx, fh * f + fh * 0.55 - 0.2, d / 2 + 0.012); g.add(m);
        sils.push({ m, x0: wx, k, ph: R() * 10 });
      }
      x += w + rr(0.2, 1.5);
    }
  }
  ups.push(t => {
    for (const s of sils) {
      if (s.k === 2) { s.m.position.x = s.x0 + Math.sin(t * 0.8 + s.ph) * 0.1; s.m.rotation.z = Math.sin(t * 1.6 + s.ph) * 0.05; }
      else if (s.k === 4) s.m.position.y += (Math.abs(Math.sin(t * 2.4 + s.ph)) * 0.08 - (s.m.userData.j || 0)), s.m.userData.j = Math.abs(Math.sin(t * 2.4 + s.ph)) * 0.08;
      else s.m.position.x = s.x0 + Math.sin(t * 0.15 + s.ph) * 0.05;
    }
  });
  // lamps along the lanes, a tree in the little square
  for (let row = -2; row < 2; row++) for (let i = -4; i <= 4; i++) lamp(S, i * 7 + 2, row * 11 + 5.5, 0, { height: 3.2, light: Math.abs(i) < 2 && row > -2, intensity: 10, ups, glowSize: 2 });
  xmasTree(S, { x: 4, z: 5.5, height: 6, radius: 2.2, snow: 0.5, nBulbs: 500, nOrn: 60, colors: PAL.multi, bulbSize: 0.05, ups, lights: 1, lightI: 12, seed: 231 });
  // a cat on a roof ridge, the odd snowball between neighbours
  const hc = houses[Math.floor(houses.length / 2)], rg = hc.g, ry = hc.h + hc.roofH + 0.12;
  rg.updateMatrixWorld();
  wanderingCat(S, ups, camera, [[new V3(0, ry, -hc.d / 2 + 0.3).applyMatrix4(rg.matrixWorld), new V3(0, ry, hc.d / 2 - 0.3).applyMatrix4(rg.matrixWorld)]], { chance: 0.5, color: 0x141414 });
  snowballs(S, ups, camera, houses.slice(10, 18).map(h => { const p = new V3(0, 2.2, h.d / 2 + 0.02).applyMatrix4(h.g.matrixWorld); const n = new V3(0, 0, 1).applyQuaternion(h.g.quaternion); return { p, n }; }), { every: [18, 32] });
  snowfall(S, { center: new V3(0, 10, 0), box: new V3(60, 26, 60), speed: 0.7, count: 6500 });
  skyEggs(sc, skyM, MOON, { santa: 0.6 });
  hideGnome(S, ups, [[3, 0, 7.5, 0.4], [-5, 0, 4.8, 0.2], [9, 0, 6.2, -0.3]], 1.4);
  void MAT;
  return { title: 'Over the Rooftops', S, camera, ups, exposure: 0.95, bloom: [0.45, 0.35, 0.95], dof: 0.15,
    grade: { tint: [1.0, 0.98, 1.04], sat: 1.04, con: 1.04 },
    amb: { wind: 0.5, bells: 0.6 },
    orbit: { target: new V3(0, 5, 0), radius: [20, 28], height: [21, 27], angle: [-0.9, 0.9], pan: [8, 1.5, 6] } };
}
