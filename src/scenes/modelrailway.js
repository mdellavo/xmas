import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3 } from '../core.js';
import { hideGnome } from '../eggs.js';
import { glow, lightString } from '../lights.js';
import { MAT, windowMat } from '../materials.js';
import { PAL } from '../palette.js';
import { cpuSmoke, fire } from '../particles.js';
import { HOUSE_COLS, house, m4set } from '../props/buildings.js';
import { lamp, presents, xmasTree } from '../props/decor.js';
import { makeEnv } from '../sky.js';
import { forest, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, fbm, pick, reseed, rr } from '../util/random.js';

// Everything is built at "giant" scale: the toy village is life-size and the living room around it is enormous,
// so the camera at village height plus a strong tilt-shift blur reads as a miniature under the tree.
const K = 14;   // room scale relative to the village

function loco(parent) {
  const g = new THREE.Group(); parent.add(g);
  const red = new THREE.MeshPhysicalMaterial({ color: 0x9a0c0c, roughness: 0.3, clearcoat: 1 }), blk = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4, metalness: 0.5 });
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 4.2, 24), red); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 1.85, 0.6); g.add(boiler);
  const smokebox = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.8, 24), blk); smokebox.rotation.x = Math.PI / 2; smokebox.position.set(0, 1.85, 2.9); g.add(smokebox);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 1.1, 14), blk); chim.position.set(0, 3.0, 2.7); g.add(chim);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 10), MAT.gold); dome.position.set(0, 2.65, 1.0); g.add(dome);
  for (const zz of [-0.4, 1.6]) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.04, 6, 24), MAT.gold); band.position.set(0, 1.85, zz); g.add(band); }
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.9, 2.0, 1.7, 2, 0.08), red); cab.position.set(0, 2.25, -1.9); g.add(cab);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.15, 2.0, 2, 0.06), blk); roof.position.set(0, 3.3, -1.9); g.add(roof);
  const wm = windowMat(0.33);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), wm); w.position.set(s * 0.96, 2.6, -1.9); w.rotation.y = s * Math.PI / 2; g.add(w); }
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.4, 6.4), blk); chassis.position.set(0, 0.9, 0.2); g.add(chassis);
  const cow = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.9, 4), MAT.gold); cow.rotation.set(-Math.PI / 2, Math.PI / 4, 0); cow.position.set(0, 0.6, 3.55); cow.scale.set(1, 1, 0.5); g.add(cow);
  const wheels = [];
  for (const [zz, r] of [[2.2, 0.5], [0.9, 0.75], [-0.6, 0.75], [-2.0, 0.5]]) for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 20), red); w.rotation.z = Math.PI / 2; w.position.set(s * 0.9, r, zz); g.add(w); wheels.push(w);
  }
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 1.6), MAT.metal); rod.position.set(0.98, 0.75, 0.15); g.add(rod);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 14), MAT.lampGlass); head.rotation.x = Math.PI / 2; head.position.set(0, 2.85, 3.35); g.add(head);
  glow(g, new V3(0, 2.85, 3.6), 0xffe0a0, 3.2, 0.9);
  const L = new THREE.SpotLight(0xffe0a0, 120, 40, 0.45, 0.6, 1.5); L.position.set(0, 2.85, 3.5); L.target.position.set(0, 0, 14); g.add(L, L.target);
  return { g, wheels, rod };
}
function wagon(parent, kind) {
  const g = new THREE.Group(); parent.add(g);
  const cols = [0x1d4a34, 0x1d3a6a, 0x7a4a1a, 0x9a0c0c];
  const body = new THREE.MeshPhysicalMaterial({ color: cols[kind % 4], roughness: 0.35, clearcoat: 1 }), blk = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4, metalness: 0.5 });
  const ch = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 5), blk); ch.position.y = 0.85; g.add(ch);
  for (const zz of [-1.6, 1.6]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 18), blk); w.rotation.z = Math.PI / 2; w.position.set(s * 0.88, 0.5, zz); g.add(w); }
  if (kind === 1) {
    const c = new THREE.Mesh(new RoundedBoxGeometry(2.0, 2.0, 4.8, 2, 0.1), body); c.position.y = 2.05; g.add(c);
    const r = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.2, 5.0, 2, 0.08), MAT.snow); r.position.y = 3.1; g.add(r);
    const wm = windowMat(R());
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.7), wm); w.position.set(s * 1.01, 2.25, -1.65 + i * 1.1); w.rotation.y = s * Math.PI / 2; g.add(w); }
  } else {
    const tub = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 4.8), body); tub.position.y = 1.5; g.add(tub);
    const pg = new THREE.Group(); pg.position.y = 2.0; pg.scale.setScalar(2.4); g.add(pg); presents(pg, 0, 0, 5, 0.5, 0);
  }
  return g;
}

// ================================================================ SCENE — the model railway under the tree
export function sceneModelRailway() {
  reseed(343);
  const S = new THREE.Scene();
  S.fog = new THREE.FogExp2(0x1a0e08, 0.0022);
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.3, 4000);
  S.add(new THREE.HemisphereLight(0x5a4050, 0x2a1a10, 0.55));
  S.environment = makeEnv({ top: 0x1a1018, hor: 0x3a2418, bot: 0x2a1a10, blobs: [[0xffa040, 6, 14], [0xff3030, 3, 4], [0x30ff60, 3, 4]] }); S.environmentIntensity = 0.7;
  const ups = [];
  // the living room: a giant floorboard plane, a rug, far walls with a window and a fireplace
  const ftex = TEX.floor.clone(); ftex.repeat.set(10, 10); ftex.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.45, envMapIntensity: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.6; floor.receiveShadow = true; S.add(floor);
  const rugT = TEX.rug || null;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshStandardMaterial({ color: 0x6a1418, map: rugT, roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.y = -0.55; S.add(rug);
  const wallM = new THREE.MeshStandardMaterial({ color: 0x5a3a30, roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1400, 600), wallM); back.position.set(0, 290, -300); S.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(1400, 600), wallM); side.position.set(-330, 290, 0); side.rotation.y = Math.PI / 2; S.add(side);
  // a giant window onto falling snow, and the fireplace glow
  const win = new THREE.Mesh(new THREE.PlaneGeometry(140, 180), new THREE.MeshBasicMaterial({ color: 0x1a2a5a })); win.position.set(-120, 150, -299); S.add(win);
  for (const [x, y, w, h] of [[-120, 150, 6, 180], [-120, 150, 140, 6], [-190, 150, 8, 188], [-50, 150, 8, 188], [-120, 240, 148, 8], [-120, 60, 148, 8]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), MAT.trim); f.position.set(x, y, -297); S.add(f); }
  const fx = 170, fz = -280;
  const fpl = new THREE.Mesh(new THREE.BoxGeometry(120, 110, 30), MAT.brick); fpl.position.set(fx, 55, fz); S.add(fpl);
  const hole = new THREE.Mesh(new THREE.BoxGeometry(70, 60, 2), new THREE.MeshBasicMaterial({ color: 0x060302 })); hole.position.set(fx, 32, fz + 15.2); S.add(hole);
  fire(S, new V3(fx, 2, fz + 10), { scale: 18, intensity: 90000, ups, embers: false, lightOffset: new V3(0, 1.4, 1.5) });
  for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 26, 12), MAT.red); st.position.set(fx - 40 + i * 26, 100, fz + 18); S.add(st); }
  // the tree, towering over the layout
  xmasTree(S, { x: -10, z: -78, y: -0.6, height: 115, radius: 36, snow: 0, nBulbs: 1300, nOrn: 160, colors: PAL.multi, bulbSize: 0.9, bulbI: 5, ups, lights: 3, lightI: 30000, lightCol: 0xffa860, seed: 341 });
  const pg = new THREE.Group(); pg.scale.setScalar(K * 2); S.add(pg); presents(pg, -0.4, -2.6, 9, 1.5, -0.6 / (K * 2));
  // the layout: a cotton-snow baseboard with an oval of track around a village
  const RX = 24, RZ = 15;
  const hFn = (x, z) => { const e = Math.pow(x / (RX + 9), 2) + Math.pow(z / (RZ + 9), 2); return e > 1 ? -0.55 : 0.05 + (fbm(x * 0.06, z * 0.06, 3) - 0.5) * 1.6 * (1 - e) + (e > 0.75 ? -(e - 0.75) * 2 : 0); };
  terrain(S, 80, 120, hFn);
  const pts = []; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; pts.push(new V3(Math.cos(a) * RX, 0, Math.sin(a) * RZ)); }
  const track = new THREE.CatmullRomCurve3(pts, true);
  for (const s of [-0.72, 0.72]) {
    const rp = track.getSpacedPoints(400).map((p, i, arr) => { const n = arr[(i + 1) % arr.length].clone().sub(p).normalize(); return p.clone().add(new V3(-n.z, 0, n.x).multiplyScalar(s)).setY(0.42); });
    S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp, true), 400, 0.07, 5, true), MAT.metal));
  }
  const NS = 180, sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.16, 0.35), MAT.darkWood, NS);
  for (let i = 0; i < NS; i++) { const u = i / NS, p = track.getPointAt(u), tg = track.getTangentAt(u); m4set(sl, i, p.setY(0.28), new THREE.Euler(0, Math.atan2(tg.x, tg.z), 0)); }
  sl.receiveShadow = true; S.add(sl);
  const bal = new THREE.Mesh(new THREE.TubeGeometry(track, 300, 1.3, 4, true), new THREE.MeshStandardMaterial({ color: 0x5a5450, roughness: 1 })); bal.scale.y = 0.15; S.add(bal);
  // village inside the oval
  for (const [x, z, r, w] of [[-12, -4, 0.3, 6], [-4, -6, 0, 5.5], [5, -5, -0.2, 6.5], [13, -2, -0.5, 5], [-9, 5, 3.0, 5.5], [3, 6, 3.3, 6], [12, 6, 3.5, 5]])
    house(S, { x, z, rotY: r, w, d: 6, h: rr(4.5, 7), roofH: rr(2.2, 3), wall: pick(HOUSE_COLS), ups, colors: R() < 0.5 ? PAL.multi : PAL.warm, y: hFn(x, z) - 0.2 });
  const plaza = xmasTree(S, { x: 0, z: 0.5, y: hFn(0, 0.5), height: 6, radius: 2, snow: 0.4, nBulbs: 400, nOrn: 40, colors: PAL.multi, bulbSize: 0.06, ups, lights: 1, lightI: 15, seed: 342 });
  void plaza;
  for (const [x, z] of [[-6, 0.5], [6, 0.5], [0, -2.5]]) lamp(S, x, z, hFn(x, z), { height: 3, light: true, intensity: 10, ups, glowSize: 2 });
  forest(S, { count: 40, rMin: 4, rMax: 16, hFn, avoid: (x, z) => Math.pow(x / RX, 2) + Math.pow(z / RZ, 2) > 0.62 || Math.abs(z) < 2.2 || Math.hypot(x, z) < 4, scale: [0.35, 0.6], shadow: false });
  lightString(S, [new V3(-RX - 3, 4, 0), new V3(0, 6, -RZ - 3), new V3(RX + 3, 4, 0)], { perSeg: 40, sag: 1, colors: PAL.warm, size: 0.08, intensity: 5 });
  // the train
  const lc = loco(S), cars = [0, 1, 2, 1, 3].map(k => wagon(S, k)), LEN = track.getLength();
  const P = new V3(), T = new V3(), follow = { p: new V3(), a: 0 };
  let u0 = 0;
  const place = (g, d) => { const u = ((d / LEN) % 1 + 1) % 1; track.getPointAt(u, P); track.getTangentAt(u, T); g.position.set(P.x, 0.42, P.z); g.rotation.y = Math.atan2(T.x, T.z); };
  ups.push((t, dt) => {
    u0 += dt * 4.2;
    place(lc.g, u0); cars.forEach((c, i) => place(c, u0 - 7.2 - i * 5.6));
    for (const w of lc.wheels) w.rotation.x -= dt * 4.2 / 0.6;
    lc.rod.position.y = 0.75 + Math.sin(u0 / 0.6) * 0.18; lc.rod.position.z = 0.15 + Math.cos(u0 / 0.6) * 0.18;
    follow.p.copy(lc.g.position); follow.a = lc.g.rotation.y;
  });
  const ce = new V3();
  cpuSmoke(S, ups, e => { lc.g.localToWorld(ce.set(0, 3.6, 2.7)); e.copy(ce); }, { count: 120, every: 0.08, life: 3.5, size: 1.1, color: 0xe8ecf4, opacity: 0.45, rise: 1.4, spread: 0.3 });
  hideGnome(S, ups, [[-2, hFn(-2, 2.5), 2.5, 0.4], [8, hFn(8, 1), 1, -0.6], [-16, hFn(-16, 1), 1, 1.2]], 1.2);
  return { title: 'The Model Railway', ground: (x, z) => Math.max(hFn(x, z), -0.5), S, camera, ups, exposure: 1.05, bloom: [0.55, 0.45, 0.85], dof: 1.25,
    grade: { tint: [1.05, 0.99, 0.94], sat: 1.08, con: 1.03 },
    amb: { fire: 0.6, wind: 0.05, train: 0.35 },
    orbit: { follow: () => follow, target: new V3(0, 2, 0), radius: [11, 16], height: [3.5, 7.5], angle: [0.9, 2.1], pan: [1, 0.5, 1] } };
}
