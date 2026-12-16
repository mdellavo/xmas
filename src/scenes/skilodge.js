import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3, sstep } from '../core.js';
import { hideGnome } from '../eggs.js';
import { lightShaft } from '../fx/atmosphere.js';
import { catenary, flicker, glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { CANDLE_FLAME, FLAME_GEO, smoke, snowfall } from '../particles.js';
import { groundTrack, lantern, slab, snowDrift } from '../props/buildings.js';
import { lamp, wreath, xmasTree } from '../props/decor.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { fbm, pick, reseed } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// ================================================================ SCENE — ski lodge after dark
export function sceneSkiLodge() {
  reseed(199);
  const sc = shell({ fog: 0x0c1430, fogD: 0.007, moonDir: [-0.4, 0.6, -0.6], moonI: 0.8, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 26, shadowCenter: new V3(0, 0, -2),
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 4, 10], [0xff6020, 3, 4]] }, envI: 0.55 });
  const { S, camera, ups } = sc;
  const MOON = [-0.35, 0.45, -0.8];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.5, glow: 0x0a1a30 });
  // the slope rises behind the lodge toward the summit
  const hFn = (x, z) => Math.max(0, -z - 8) * 0.42 * (0.85 + 0.3 * fbm(x * 0.02 + 5, z * 0.02, 3)) + sstep(Math.abs(x), 30, 90) * 12 * sstep(-z, -10, 40) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.25;
  terrain(S, 420, 280, hFn, MAT.snow, 0, -100);
  mountains(S, { rIn: 260, rOut: 480, height: 170, seed: 61 });
  const run = x => Math.abs(x + 6 + Math.sin(x * 0.05) * 4) < 9;   // the cleared piste
  forest(S, { count: 900, rMin: 14, rMax: 200, cz: -60, hFn, avoid: (x, z) => (z < -8 && run(x)) || (z > -14 && z < 34 && x > -30 && x < 22) });
  // the lodge: a big A-frame with a glowing glass gable
  const W = 10, D = 11, AH = 9;
  const lodge = new THREE.Group(); lodge.position.set(4, 0, -4); lodge.rotation.y = -0.25; S.add(lodge);
  for (const s of [-1, 1]) {
    slab(lodge, new V3(0, AH, 0), new V3(s * (W / 2 + 0.8), -0.2, 0), D + 1.2, 0.3, MAT.shingle);
    slab(lodge, new V3(0, AH + 0.08, 0), new V3(s * (W / 2 + 0.7), -0.05, 0), D + 1.0, 0.45, MAT.snow, 0.3);
  }
  const gable = new THREE.Shape(); gable.moveTo(-W / 2, 0); gable.lineTo(W / 2, 0); gable.lineTo(0, AH - 0.3); gable.closePath();
  const glassM = MAT.window.clone(); glassM.uniforms.uTime = MAT.window.uniforms.uTime; glassM.uniforms.uSeed.value = 0.12; glassM.uniforms.uI.value = 1.3;
  const front = new THREE.Mesh(new THREE.ShapeGeometry(gable), glassM); front.position.z = D / 2 - 0.3; lodge.add(front);
  const back = new THREE.Mesh(new THREE.ShapeGeometry(gable), MAT.darkWood); back.position.z = -D / 2 + 0.3; back.rotation.y = Math.PI; lodge.add(back);
  // mullions across the glass front
  const mull = (a, b) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, a.distanceTo(b), 0.12), MAT.darkWood); m.position.copy(a).lerp(b, 0.5); m.position.z = D / 2 - 0.22; m.rotation.z = -Math.atan2(b.x - a.x, b.y - a.y); lodge.add(m); };
  for (const x of [-3, -1.5, 0, 1.5, 3]) { const yTop = (AH - 0.3) * (1 - Math.abs(x) / (W / 2)); mull(new V3(x, 0, 0), new V3(x, yTop, 0)); }
  for (const y of [2.4, 4.8]) { const hw = W / 2 * (1 - y / (AH - 0.3)); mull(new V3(-hw, y, 0), new V3(hw, y, 0)); }
  for (const s of [-1, 1]) mull(new V3(s * W / 2, 0, 0), new V3(0, AH - 0.3, 0));
  // inside: warm light, a fireplace glow, people's silhouettes against it
  const inL = new THREE.PointLight(0xffa860, 40, 0, 2); inL.position.set(0, 3, D / 2 + 1.5); lodge.add(inL); flicker(ups, inL, 40, 0.06, 0.6);
  glow(lodge, new V3(0, 3.5, D / 2 - 0.2), 0xffa050, 12, 0.18);
  lightShaft(lodge, { pos: new V3(0, 2.5, D / 2 - 0.3), dir: new V3(0, -0.35, 1), length: 9, r0: 3.5, r1: 5.5, color: 0xffa860, intensity: 0.05, dust: 0.8 });
  xmasTree(lodge, { x: 2.2, z: D / 2 - 1.4, height: 4, radius: 1.4, snow: 0, nBulbs: 420, nOrn: 80, colors: PAL.multi, bulbSize: 0.035, ups, lights: 1, lightI: 4, seed: 191 });
  lightString(lodge, [new V3(-W / 2 - 0.8, -0.1, D / 2 + 0.7), new V3(0, AH + 0.2, D / 2 + 0.7), new V3(W / 2 + 0.8, -0.1, D / 2 + 0.7)], { perSeg: 30, sag: 0.1, colors: PAL.warm, size: 0.06, intensity: 5 });
  // deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 3, 0.3, 4), MAT.planks); deck.position.set(0, 0.15, D / 2 + 1.8); deck.receiveShadow = true; lodge.add(deck);
  snowDrift(lodge, 0, 0.3, D / 2 + 3.6, W + 2.4, 0, 0.3, 0.6);
  wreath(lodge, new V3(0, AH - 1.6, D / 2 - 0.1), 0, 0.7);
  for (const x of [-W / 2 - 1, W / 2 + 1]) lantern(lodge, new V3(x, 0.3, D / 2 + 3.4), { scale: 3, light: true, intensity: 3, ups });
  smoke(lodge, new V3(-2.2, AH - 0.5, -2), { height: 9, size: 1.8, opacity: 0.18 });
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3, 0.9), MAT.stone); chim.position.set(-2.2, AH - 2, -2); lodge.add(chim);
  // skis and poles stuck in the snow by the deck
  const skiM = [0xb01818, 0x1d55a8, 0xe0b020, 0x1a1a1a, 0xf0e8d8].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }));
  for (let i = 0; i < 6; i++) {
    const x = -9 + i * 0.7, z = 6 + (i % 2) * 0.3, m = pick(skiM);
    for (const s of [-1, 1]) { const sk = new THREE.Mesh(new RoundedBoxGeometry(0.09, 1.7, 0.02, 1, 0.008), m); sk.position.set(x + s * 0.06, 0.7 + hFn(x, z), z); sk.rotation.set(0.08 * s, 0, s * 0.12); sk.castShadow = true; S.add(sk); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.3, 6), MAT.metal); pole.position.set(x + 0.3, 0.6, z + 0.2); pole.rotation.z = 0.15; S.add(pole);
  }
  // chairlift: towers up the slope, a cable loop, chairs with swinging lanterns
  const lx0 = -18, lz0 = 6, lx1 = -30, lz1 = -90, NT = 7, towers = [];
  for (let i = 0; i < NT; i++) {
    const k = i / (NT - 1), x = lx0 + (lx1 - lx0) * k, z = lz0 + (lz1 - lz0) * k, y = hFn(x, z), h = 8;
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, h, 10), MAT.metal); tw.position.set(x, y + h / 2, z); tw.castShadow = true; S.add(tw);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 0.2), MAT.metal); arm.position.set(x, y + h, z); arm.rotation.y = Math.atan2(lx1 - lx0, lz1 - lz0) + Math.PI / 2; S.add(arm);
    towers.push(new V3(x, y + h - 0.1, z));
  }
  const dir = new V3(lx1 - lx0, 0, lz1 - lz0).normalize(), side = new V3(-dir.z, 0, dir.x);
  const lines = [-1, 1].map(s => { const pts = []; for (let i = 0; i < NT - 1; i++) pts.push(...catenary(towers[i].clone().addScaledVector(side, s * 1.8), towers[i + 1].clone().addScaledVector(side, s * 1.8), 1.2, 12).slice(i ? 1 : 0)); return new THREE.CatmullRomCurve3(pts); });
  for (const c of lines) S.add(new THREE.Mesh(new THREE.TubeGeometry(c, 200, 0.03, 4), MAT.wire));
  const chairs = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group(); S.add(g);
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), MAT.metal); hanger.position.y = -0.8; g.add(hanger);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.1, 0.5, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x1d4a6a, roughness: 0.5 })); seat.position.y = -1.6; g.add(seat);
    const back2 = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.5, 0.08, 2, 0.03), seat.material); back2.position.set(0, -1.35, -0.25); g.add(back2);
    const L = lantern(g, new V3(0.6, -1.25, 0.15), { scale: 1.6, light: i % 4 === 0, intensity: 3, ups, glowSize: 1.2 });
    chairs.push({ g, L, o: i / 14 });
  }
  const P = new V3(), Q = new V3();
  ups.push(t => {
    for (const c of chairs) {
      const u = (c.o + t * 0.008) % 1, up = u < 0.5, k = up ? u * 2 : (u - 0.5) * 2, line = lines[up ? 0 : 1];
      line.getPointAt(up ? k : 1 - k, P); line.getPointAt(Math.min(1, (up ? k : 1 - k) + 0.01), Q);
      c.g.position.copy(P); c.g.rotation.y = Math.atan2(dir.x, dir.z) + (up ? 0 : Math.PI);
      c.g.rotation.x = Math.sin(t * 0.9 + c.o * 30) * 0.03; c.L.rotation.x = Math.sin(t * 1.3 + c.o * 20) * 0.12; c.L.rotation.z = Math.sin(t * 1.1 + c.o * 9) * 0.08;
    }
  });
  // a torchlight descent: skiers carrying flares weave down the piste in a slow line
  const zig = []; for (let i = 0; i <= 40; i++) { const k = i / 40, z = -150 + k * 150, x = -6 - Math.sin(z * 0.05) * 4 + Math.sin(k * Math.PI * 9) * 5.5; zig.push(new V3(x, hFn(x, z) + 1.0, z)); }
  const path = new THREE.CatmullRomCurve3(zig);
  const torches = [], NTorch = 16;
  for (let i = 0; i < NTorch; i++) {
    const g = new THREE.Group(); S.add(g);
    const f = new THREE.Mesh(FLAME_GEO, CANDLE_FLAME); f.scale.set(0.12, 0.35, 1); g.add(f);
    glow(g, new V3(0, 0.12, 0), 0xff7020, 2.6, 0.9); glow(g, new V3(0, 0.1, 0), 0xffc060, 0.8, 1);
    torches.push({ g, o: i * 0.018 });
  }
  const tl = [0, 1].map(() => { const L = new THREE.PointLight(0xff8030, 14, 0, 2); S.add(L); return L; });
  ups.push(t => {
    torches.forEach((tc, i) => {
      const u = ((t * 0.006 - tc.o) % 1 + 1) % 1; path.getPointAt(u, P);
      tc.g.position.copy(P); tc.g.position.y += Math.sin(t * 3 + i) * 0.05; tc.g.visible = u > 0.01 && u < 0.985;
      if (i === 2 || i === 9) tl[i === 2 ? 0 : 1].position.copy(P).add(new V3(0, 0.6, 0));
    });
  });
  groundTrack(S, zig.map(p => new V3(p.x + 0.4, 0, p.z)), 1.4, TEX.sledTracks, hFn, { opacity: 0.35, period: 1.5 });
  for (const [x, z] of [[-4, 9], [-10, 12], [12, 6]]) lamp(S, x, z, hFn(x, z) - 0.05, { height: 3, light: x > 0, intensity: 10, ups, glowSize: 2.2 });
  snowfall(S, { center: new V3(0, 8, 4), box: new V3(60, 24, 60), speed: 0.7, count: 5500 });
  skyEggs(sc, skyM, MOON, { santa: 0.45 });
  hideGnome(S, ups, [[-6.2, hFn(-6.2, 7.2), 7.2, 0.4], [9, hFn(9, 5), 5, -0.4], [-1.5, hFn(-1.5, 11), 11, 0.2]], 1.4);
  return { title: 'Ski Lodge after Dark', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.48, 0.38, 0.92], dof: 0.25,
    grade: { tint: [1.0, 0.98, 1.03], sat: 1.05, con: 1.04 },
    amb: { wind: 0.5, bells: 0.35 },
    orbit: { target: new V3(-2, 5, -10), radius: [24, 30], height: [4, 7.5], angle: [-0.55, 0.15], pan: [4, 1.5, 3] } };
}
