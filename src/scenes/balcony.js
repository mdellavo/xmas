import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { model } from '../assets.js';
import { DATE, V3, sstep } from '../core.js';
import { hideGnome } from '../eggs.js';
import { fireworks } from '../fx/fireworks.js';
import { bulbs, catenary, flicker, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { C, PAL } from '../palette.js';
import { smoke, snowfall } from '../particles.js';
import { addWindow, lantern, m4set, slab, snowDrift } from '../props/buildings.js';
import { garland, wreath, xmasTree } from '../props/decor.js';
import { shell, skyEggs } from './shell.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { R, fbm, pick, reseed, rr } from '../util/random.js';

// ================================================================ SCENE — fireworks over the valley (lodge balcony)
export function sceneBalcony() {
  reseed(122);
  const sc = shell({ fog: 0x0c1030, fogD: 0.003, moonDir: [-0.6, 0.45, 0.6], moonI: 0.7, moonCol: 0x9ab0ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.45, shadowExtent: 14, shadowCenter: new V3(0, 0, 1),
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 4, 10], [0xff2080, 3, 4], [0x20ff60, 3, 4], [0x3060ff, 3, 4]] }, envI: 0.6 });
  const { S, camera, ups } = sc;
  const MOON = [-0.6, 0.3, 0.75];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.35, glow: 0x0a1a30 });
  const hFn = (x, z) => { const drop = 75 * sstep(z, 7, 150); const side = sstep(Math.abs(x), 120, 260) * 60 * sstep(z, 40, 200); return -1.2 - drop + side + (fbm(x * 0.012 + 3, z * 0.012, 5) - 0.45) * 26 * sstep(z, 12, 60) + Math.max(0, -z - 3) * 0.6 + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.2; };
  terrain(S, 900, 340, hFn, MAT.snow, 0, 300);
  mountains(S, { rIn: 520, rOut: 760, height: 190, seed: 21 });
  forest(S, { count: 1300, rMin: 9, rMax: 420, cz: 150, hFn: (x, z) => hFn(x, z), avoid: (x, z) => z < 9 || (Math.abs(x) < 120 && z > 140 && z < 320), near: (x, z) => z < 60 && Math.abs(x) < 60 });
  // the valley town: warm lights in clusters along a winding road
  const vpts = [], road = [];
  for (let c = 0; c < 9; c++) {
    const cx = rr(-100, 100), cz = rr(170, 310), n = Math.floor(rr(80, 200));
    for (let i = 0; i < n; i++) { const a = R() * 7, r = Math.sqrt(R()) * rr(12, 26), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; vpts.push(new V3(x, hFn(x, z) + rr(0.5, 6), z)); }
  }
  for (let i = 0; i < 70; i++) { const z = 150 + i * 2.4, x = Math.sin(i * 0.12) * 40; road.push(new V3(x, hFn(x, z) + 1.5, z)); }
  bulbs(S, vpts, { colors: [C(1, .55, .2), C(1, .62, .3), C(1, .45, .15), C(1, .7, .4), C(.9, .1, .1), C(.1, .8, .2)], size: 1.3, intensity: 4, mode: 0, speed: 0.4, random: true });
  bulbs(S, road, { colors: [C(1, .7, .35)], size: 1.1, intensity: 4, mode: 3 });
  const steeple = new THREE.Mesh(new THREE.ConeGeometry(2, 14, 4), new THREE.MeshStandardMaterial({ color: 0x20242e })); steeple.position.set(10, hFn(10, 240) + 12, 240); S.add(steeple);
  // deck, log wall, roof overhang
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 0.25, 7), MAT.planks); deck.position.set(0, -0.125, 0.75); deck.receiveShadow = true; S.add(deck);
  for (const x of [-5.2, 0, 5.2]) for (const z of [3.9, -1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 12, 10), MAT.log); p.position.set(x, -6.2, z); S.add(p); }
  const logs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 12, 14), MAT.log, 12);
  for (let i = 0; i < 12; i++) { m4set(logs, i, new V3(0, 0.2 + i * 0.4, -2.85), new THREE.Euler(0, 0, Math.PI / 2)); }
  logs.castShadow = logs.receiveShadow = true; S.add(logs);
  const wallCore = new THREE.Mesh(new THREE.BoxGeometry(12, 4.8, 0.3), MAT.darkWood); wallCore.position.set(0, 2.4, -3.05); S.add(wallCore);
  addWindow(S, 2.6, 1.7, -2.6, 0, 1.6, 1.5); addWindow(S, -3.8, 1.7, -2.6, 0, 1.2, 1.4);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.2), MAT.window); door.position.set(-1.2, 1.1, -2.62); S.add(door);
  const df = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.35, 0.1), MAT.darkWood); df.position.set(-1.2, 1.12, -2.7); S.add(df);
  wreath(S, new V3(-1.2, 1.6, -2.55), 0, 0.28);
  slab(S, new V3(0, 5.0, -2.9), new V3(0, 3.6, 2.6), 12.4, 0.18, MAT.darkWood);
  slab(S, new V3(0, 5.06, -2.9), new V3(0, 3.66, 2.55), 12.2, 0.4, MAT.snow, 0.27);
  for (const x of [-5.6, 5.6]) { const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 10), MAT.log); bm.position.set(x, 1.8, 2.4); bm.castShadow = true; S.add(bm); }
  lightString(S, [-1, -0.5, 0, 0.5, 1].map(t => new V3(t * 6, 3.55, 2.55)), { perSeg: 14, sag: 0.3, colors: PAL.multi, size: 0.06, intensity: 5.5 });
  const icG = new THREE.ConeGeometry(0.03, 1, 6).rotateX(Math.PI).translate(0, -0.5, 0), ic = new THREE.InstancedMesh(icG, MAT.ice, 60);
  for (let i = 0; i < 60; i++) m4set(ic, i, new V3(rr(-6, 6), 3.58, 2.58), new THREE.Euler(), new V3(1, rr(0.1, 0.5), 1));
  S.add(ic);
  // railing with snow caps
  const rail = (a, b) => { slab(S, a, b, 0.12, 0.1, MAT.planks); slab(S, a.clone().add(new V3(0, 0.08, 0)), b.clone().add(new V3(0, 0.08, 0)), 0.16, 0.1, MAT.snow); const n = Math.floor(a.distanceTo(b) / 0.35); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.05), MAT.planks); bl.position.set(p.x, 0.5, p.z); bl.castShadow = true; S.add(bl); } };
  rail(new V3(-5.4, 1.05, 4.2), new V3(5.4, 1.05, 4.2)); rail(new V3(-5.4, 1.05, -2.4), new V3(-5.4, 1.05, 4.2)); rail(new V3(5.4, 1.05, -2.4), new V3(5.4, 1.05, 4.2));
  garland(S, catenary(new V3(-5.4, 1.0, 4.25), new V3(5.4, 1.0, 4.25), 0.25, 20), { thick: 0.08, colors: PAL.warm });
  for (const x of [-5.4, 5.4]) snowDrift(S, x, 0, 1, 6, Math.PI / 2, 0.28, 0.6);
  snowDrift(S, 0, 0, 4.1, 10.5, 0, 0.22, 0.5);
  // furniture from the CC0 set, plus mugs with steam and lanterns
  model(S, 'outdoor_table_chair_set_01', { pos: [-2.6, 0, 1.4], rotY: Math.PI / 2 + 0.15, scale: 1.05 });
  for (const [x, z] of [[-2.75, 1.25], [-2.45, 1.6]]) { const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), new THREE.MeshStandardMaterial({ color: pick([0xb01818, 0xe8e2d8]), roughness: 0.35 })); mug.position.set(x, 0.79, z); S.add(mug); smoke(S, new V3(x, 0.86, z), { count: 20, height: 0.5, spread: 0.08, size: 0.12, color: 0xd8dce6, opacity: 0.18, rate: 0.25, wind: new V3(0.05, 0, 0.05) }); }
  lantern(S, new V3(-2.6, 0.74, 1.4), { scale: 2, light: true, intensity: 2, ups });
  const rc = model(S, 'Rockingchair_01', { pos: [2.6, 0, 1.4], rotY: -0.25 });
  if (rc) { const bl = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.04, 0.5, 2, 0.02), new THREE.MeshPhysicalMaterial({ color: 0x7a1414, roughness: 0.9, sheen: 1 })); bl.position.set(0, 0.62, 0.05); bl.rotation.x = -0.2; rc.add(bl); ups.push(t => { rc.rotation.x = Math.sin(t * 0.55) * 0.05; }); }
  for (const [x, z] of [[4.6, -1.8], [-4.8, 3.6]]) lantern(S, new V3(x, 0, z), { scale: 2.6, light: x > 0, intensity: 2.5, ups });
  xmasTree(S, { x: 4.4, z: -1.6, y: 0.35, height: 1.7, radius: 0.6, snow: 0.3, nBulbs: 180, nOrn: 30, colors: PAL.multi, bulbSize: 0.02, ups, lights: 1, lightI: 1.5, seed: 121 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.38, 20), MAT.darkWood); pot.position.set(4.4, 0.19, -1.6); S.add(pot);
  const wl = new THREE.PointLight(0xffa860, 6, 0, 2); wl.position.set(0, 2.2, -1.5); S.add(wl); flicker(ups, wl, 6, 0.05, 0.4);
  // the show
  fireworks(S, ups, { center: new V3(0, 0, 190), spread: new V3(90, 8, 30), height: [30, 60], radius: [20, 34], every: DATE.nye ? [0.8, 2] : [1.8, 4], slots: 6, sound: 0.9, light: 1800, size: DATE.nye ? 1.6 : 1.3 });
  snowfall(S, { center: new V3(0, 5, 2), box: new V3(30, 14, 30), speed: 0.5, count: 2200, size: [0.014, 0.034] });
  skyEggs(sc, skyM, MOON, { santa: 0.35 });
  hideGnome(S, ups, [[2.2, 0, 3.6, 3.3], [-3.5, 0, 3.8, 2.9], [4.6, 0, 2.4, 3.6]], 1.1);
  return { title: 'Fireworks over the Valley', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.5, 0.4, 0.9], dof: 0.2,
    amb: { wind: 0.35 },
    orbit: { target: new V3(0, 3.0, 8), radius: [8.5, 10.4], height: [1.75, 2.3], angle: [Math.PI - 0.38, Math.PI + 0.38], pan: [2.5, 0.8, 0.5] } };
}
