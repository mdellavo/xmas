import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3, sstep } from '../core.js';
import { hideGnome, rooftopSleigh, snowAngel } from '../eggs.js';
import { bulbs, flicker, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { smoke, snowfall } from '../particles.js';
import { reindeer, snowman } from '../props/animals.js';
import { addWindow, groundTrack, prism, slab, snowDrift } from '../props/buildings.js';
import { lamp, wreath, xmasTree } from '../props/decor.js';
import { shell, skyEggs } from './shell.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { fbm, reseed, rr } from '../util/random.js';
import { lightShaft } from '../fx/atmosphere.js';
import { blowHat, snowballs } from '../eggs/mischief.js';
import { owlPine, wanderingCat } from '../eggs/critters.js';

// ================================================================ SCENE 1 — cabin
export function sceneCabin() {
  reseed(11);
  const { S, camera, ups } = shell({ fog: 0x0a1430, fogD: 0.014, moonDir: [-0.5, 0.55, -0.6], moonI: 0.9, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 30,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 3, 8], [0xff2020, 3, 3], [0x20ff60, 3, 3], [0x40ff90, 1.5, 6]] }, envI: 0.5 });
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: [-0.5, 0.42, -0.75], aurora: 0.75, glow: 0x0a1a30 });
  const hFn = (x, z) => { const d = Math.hypot(x, z), fl = sstep(d, 9, 30); return (fbm(x * 0.025 + 3, z * 0.025, 4) - 0.45) * 14 * fl + fl * d * 0.05 + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.25 - (z > 0 && Math.abs(x) < 3 ? 0.1 * sstep(z, 4, 8) : 0); };
  terrain(S, 320, 260, hFn);
  mountains(S, { rIn: 200, rOut: 420, height: 90, seed: 2 });
  forest(S, { count: 560, rMin: 13, rMax: 120, hFn, avoid: (x, z) => (z > 0 && Math.abs(x) < 7 + z * 0.15 && z < 40) || Math.hypot(x + 7.5, z - 1) < 3 });

  // cabin
  const W = 8, D = 6, H = 3.3, r = 0.17, roofH = 2.4, oh = 0.7;
  const cab = new THREE.Group(); S.add(cab);
  const logs = []; const rows = Math.floor(H / (2 * r));
  for (let i = 0; i < rows; i++) {
    const yF = r + i * 2 * r;
    for (const z of [-D / 2, D / 2]) logs.push([0, yF, z, W + 0.7, 'x']);
    if (yF + 2 * r <= H + 0.01) for (const x of [-W / 2, W / 2]) logs.push([x, yF + r, 0, D + 0.7, 'z']);
  }
  const lim = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 14), MAT.log, logs.length);
  const m4 = new THREE.Matrix4();
  logs.forEach(([x, y, z, len, ax], i) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(ax === 'z' ? Math.PI / 2 : 0, 0, ax === 'x' ? Math.PI / 2 : 0));
    m4.compose(new V3(x, y, z), q, new V3(1 + rr(-0.05, 0.05), len, 1 + rr(-0.05, 0.05))); lim.setMatrixAt(i, m4);
  });
  lim.castShadow = lim.receiveShadow = true; cab.add(lim);
  const core = new THREE.Mesh(new THREE.BoxGeometry(W - 0.15, H, D - 0.15), MAT.darkWood); core.position.y = H / 2; cab.add(core);
  for (const s of [-1, 1]) { const gb = new THREE.Mesh(prism(D, roofH, 0.2), MAT.boards); gb.rotation.y = Math.PI / 2; gb.position.set(s * W / 2, H, 0); gb.castShadow = true; cab.add(gb); }
  const ridge = new V3(0, H + roofH + 0.15, 0);
  for (const s of [-1, 1]) {
    const eave = new V3(0, H - oh * roofH / (D / 2) + 0.15, s * (D / 2 + oh));
    const a = ridge.clone().add(new V3(-0, 0, 0)), b = eave;
    const roof = slab(cab, a, b, W + 1.4, 0.2, MAT.darkWood); roof.rotation.z = 0;
    slab(cab, a.clone().add(new V3(0, 0.05, 0)), b.clone().add(new V3(0, 0.05, -s * 0.05)), W + 1.3, 0.42, MAT.snow, 0.26);
  }
  // fix slabs oriented with lookAt (width along x)
  // chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(1, roofH + 3, 1), MAT.stone); chim.position.set(W / 2 - 1.3, H + roofH / 2 + 0.6, -1); chim.castShadow = true; cab.add(chim);
  const chs = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.25, 1.2, 2, 0.1), MAT.snow); chs.position.set(W / 2 - 1.3, H + roofH + 2.15, -1); cab.add(chs);
  smoke(S, new V3(W / 2 - 1.3, H + roofH + 2.3, -1), { height: 10, size: 2.2, opacity: 0.2, spread: 2 });
  // windows, door, porch
  for (const x of [-2.4, 2.4]) addWindow(cab, x, 1.75, D / 2 + r + 0.01, 0, 1.2, 1.4);
  for (const s of [-1, 1]) addWindow(cab, s * (W / 2 + r + 0.01), 1.75, 0.4, s * Math.PI / 2, 1.1, 1.3);
  for (const s of [-1, 1]) addWindow(cab, s * (W / 2 + 0.11), H + 0.9, 0, s * Math.PI / 2, 0.8, 1.0);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, 0.1), MAT.darkWood); door.position.set(0, 1.35, D / 2 + r + 0.05); cab.add(door);
  addWindow(cab, 0, 1.9, D / 2 + r + 0.11, 0, 0.5, 0.6);
  wreath(cab, new V3(0, 1.2, D / 2 + r + 0.16), 0, 0.3);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.22, 2.2), MAT.planks); deck.position.set(0, 0.1, D / 2 + 1.25); deck.receiveShadow = true; cab.add(deck);
  const deckSnow = new THREE.Mesh(new RoundedBoxGeometry(W + 0.3, 0.1, 0.8, 2, 0.04), MAT.snow); deckSnow.position.set(0, 0.22, D / 2 + 2.0); cab.add(deckSnow);
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.3, 10), MAT.log); post.position.set(s * (W / 2 - 0.2), 1.65, D / 2 + 2.2); post.castShadow = true; cab.add(post);
    const sp = []; for (let i = 0; i < 40; i++) { const t = i / 40, a = t * Math.PI * 12; sp.push(new V3(s * (W / 2 - 0.2) + Math.cos(a) * 0.15, 0.3 + t * 2.7, D / 2 + 2.2 + Math.sin(a) * 0.15)); }
    bulbs(cab, sp, { colors: PAL.classic, size: 0.03, intensity: 5 });
  }
  const pl = lamp(cab, 0.9, D / 2 + 0.35, 1.2, { height: 0.9, light: true, intensity: 4, ups, glowSize: 1.4 });
  pl.group.children[0].visible = pl.group.children[1].visible = false;
  // eave & rake lights
  const ey = H - oh * roofH / (D / 2) + 0.05, ez = D / 2 + oh + 0.02;
  lightString(cab, [-1, -0.5, 0, 0.5, 1].map(t => new V3(t * (W / 2 + 0.6), ey, ez)), { perSeg: 12, sag: 0.22, colors: PAL.multi, size: 0.055, intensity: 5 });
  for (const s of [-1, 1]) lightString(cab, [new V3(s * (W / 2 + 0.72), ey, ez), new V3(s * (W / 2 + 0.72), H + roofH + 0.25, 0), new V3(s * (W / 2 + 0.72), ey, -ez)], { perSeg: 16, sag: 0.05, colors: PAL.gold, size: 0.045, intensity: 5 });
  // icicles
  const icN = 70, icG = new THREE.ConeGeometry(0.035, 1, 6).rotateX(Math.PI).translate(0, -0.5, 0);
  const ic = new THREE.InstancedMesh(icG, MAT.ice, icN);
  for (let i = 0; i < icN; i++) { const x = rr(-W / 2 - 0.6, W / 2 + 0.6); m4.compose(new V3(x, ey + 0.02, ez - 0.05), new THREE.Quaternion(), new V3(1, rr(0.08, 0.55), 1)); ic.setMatrixAt(i, m4); }
  cab.add(ic);
  // window light spill
  for (const x of [-2.4, 2.4]) { const L = new THREE.PointLight(0xff9a50, 5, 0, 2); L.position.set(x, 1.4, D / 2 + 1.4); S.add(L); flicker(ups, L, 5, 0.1, 0.5); }
  // path lanterns
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, z = D / 2 + 3.5 + i * 3.2, x = s * 1.8;
    lamp(S, x, z, hFn(x, z) - 0.05, { height: 1.0, light: i % 2 === 0, intensity: 3.5, ups, glowSize: 1.3 });
  }
  // yard tree
  xmasTree(S, { x: -7.5, z: 1, y: hFn(-7.5, 1) - 0.1, height: 4.4, radius: 1.7, snow: 0.55, nBulbs: 300, nOrn: 0, colors: PAL.multi, bulbSize: 0.04, ups, lights: 1, lightI: 6, seed: 21 });
  // a few lit pines in the woods
  for (const [x, z] of [[14, -8], [-16, -12]]) xmasTree(S, { x, z, y: hFn(x, z) - 0.2, height: 7, radius: 2.4, snow: 0.7, nBulbs: 260, nOrn: 0, colors: PAL.gold, bulbSize: 0.05, star: false, ups, lights: 1, lightI: 8, seed: x * 3 });
  snowfall(S, { center: new V3(0, 8, 4), box: new V3(60, 26, 60), speed: 0.9, count: 6500 });
  // drifts against the walls, footprints down the path, sled tracks, a snowman and deer at the edge of the woods
  snowDrift(cab, 0, 0, -D / 2 - r - 0.05, W + 0.6, 0, 0.6, 1.3);
  for (const s2 of [-1, 1]) snowDrift(cab, s2 * (W / 2 + r + 0.05), 0, 0, D + 0.4, Math.PI / 2, 0.55, 1.1);
  groundTrack(S, [new V3(-0.3, 0, D / 2 + 2.5), new V3(0.2, 0, 9), new V3(-0.4, 0, 15), new V3(0.3, 0, 22), new V3(-0.2, 0, 30)], 0.6, TEX.footprints, hFn);
  groundTrack(S, [new V3(-32, 0, 26), new V3(-20, 0, 16), new V3(-11, 0, 9), new V3(-4.6, 0, 5.6)], 1.2, TEX.sledTracks, hFn, { opacity: 0.5, period: 1.5 });
  const sm = snowman(S, 4.8, hFn(4.8, 7.5), 7.5, 0.3);
  blowHat(sm, ups);
  wanderingCat(S, ups, camera, [[new V3(-4.3, 0.21, 4.1), new V3(4.4, 0.21, 4.3)], [new V3(4.4, 0.21, 4.0), new V3(-4.3, 0.21, 4.4)]]);
  owlPine(S, ups, camera, { x: 10.5, y: hFn(10.5, -2), z: -2, rotY: 0.2, perch: 3.0 });
  snowballs(S, ups, camera, [{ c: new V3(4.8, hFn(4.8, 7.5) + 1.12, 7.5), r: 0.36 }, { p: new V3(-1.3, 2.5, D / 2 + r + 0.02), n: new V3(0, 0, 1) }, { p: new V3(3.6, 0.9, D / 2 + r + 0.02), n: new V3(0, 0, 1) }]);
  for (const x of [-2.4, 2.4]) lightShaft(cab, { pos: new V3(x, 2.4, D / 2 + r + 0.05), dir: new V3(0, -0.55, 1), length: 4.5, r0: 0.45, r1: 1.6, color: 0xffa860, intensity: 0.09, dust: 0.6 });
  reindeer(S, { x: -10.5, y: hFn(-10.5, -7.5), z: -7.5, rotY: 0.9, s: 0.95, ups });
  reindeer(S, { x: -8.6, y: hFn(-8.6, -9.6), z: -9.6, rotY: 2.4, s: 0.85, ups });
  rooftopSleigh(cab, ups, H + roofH + 0.42, -3.3, W / 2 - 1.3);
  snowAngel(S, hFn, 7.2, 10.2, 0.35);
  hideGnome(S, ups, [[-5.6, hFn(-5.6, 3.9), 3.9], [2.3, hFn(2.3, 9.5), 9.5], [6.4, hFn(6.4, 6.4), 6.4], [-3.4, hFn(-3.4, 7.2), 7.2, 0.4]]);
  skyEggs({ S, ups, camera }, skyM, [-0.5, 0.42, -0.75]);
  return { title: 'Cabin in the Pines', ground: hFn, S, camera, ups, exposure: 0.95, bloom: [0.45, 0.35, 0.95], dof: 0.3,
    amb: { wind: 0.55, fire: 0.1, bells: 0.5 },
    orbit: { target: new V3(0, 2.4, 0), radius: [18, 14.5], height: [3.6, 2.6], angle: [-0.95, 0.4], pan: [2.2, 0.8, 2.2] } };
}
