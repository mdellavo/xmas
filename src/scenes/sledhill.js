import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3, sstep } from '../core.js';
import { hideGnome } from '../eggs.js';
import { blowHat, snowballs } from '../eggs/mischief.js';
import { breath, sparks } from '../fx/atmosphere.js';
import { lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { fire, snowfall } from '../particles.js';
import { groundTrack, house } from '../props/buildings.js';
import { lamp } from '../props/decor.js';
import { snowman } from '../props/animals.js';
import { figure } from '../props/people.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, fbm, pick, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

const COATS = [0xa01818, 0x1d55a8, 0x2a6a3a, 0xe0a020, 0x6a2a7a, 0xd05a20];
const HATS = [0xf0e8d8, 0xb01818, 0x1d4a34, 0x1a1a1a, 0xe0c030];

// a wooden sled with curled runners
function sledGeo() {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.05, 1.1, 2, 0.02), MAT.planks); deck.position.y = 0.2; deck.castShadow = true; g.add(deck);
  const run = new THREE.CatmullRomCurve3([new V3(0, 0.02, -0.55), new V3(0, 0.02, 0.4), new V3(0, 0.08, 0.6), new V3(0, 0.25, 0.62), new V3(0, 0.3, 0.5)]);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.TubeGeometry(run, 16, 0.018, 5), MAT.red); r.position.x = s * 0.21; g.add(r);
    for (const z of [-0.35, 0.25]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), MAT.red); p.position.set(s * 0.21, 0.11, z); g.add(p); }
  }
  return g;
}

// ================================================================ SCENE — sledding hill under the streetlamps
export function sceneSledHill() {
  reseed(244);
  const sc = shell({ fog: 0x0c1430, fogD: 0.011, moonDir: [0.5, 0.6, -0.5], moonI: 0.75, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 28,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 4, 10], [0xff6020, 3, 6]] }, envI: 0.55 });
  const { S, camera, ups } = sc;
  const MOON = [0.55, 0.4, -0.7];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.3, glow: 0x0a1a30 });
  // the hill rises to the north; flat run-out and a little town to the south
  const hill = (x, z) => sstep(-z, -2, 34) * 14 * (1 - sstep(Math.abs(x), 14, 40) * 0.7);
  const hFn = (x, z) => hill(x, z) + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 2 + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.2;
  terrain(S, 320, 240, hFn);
  mountains(S, { rIn: 200, rOut: 420, height: 100, seed: 101 });
  forest(S, { count: 600, rMin: 18, rMax: 150, cz: -10, hFn, avoid: (x, z) => (Math.abs(x) < 16 && z > -42 && z < 20) || (z > 14 && Math.abs(x) < 40) });
  for (let i = 0; i < 6; i++) { const x = -30 + i * 12, z = 30 + rr(-2, 2); house(S, { x, z, rotY: Math.PI, w: rr(5.5, 7), d: 6.5, h: rr(5, 7), roofH: rr(2.5, 3.4), wall: pick([0x8c2a1e, 0xd9cdb0, 0x3b5c8c, 0x2f6f6b, 0xc08a2c]), ups, colors: PAL.warm, y: hFn(x, z) - 0.2 }); }
  // three sledding lanes; kids ride down, slow in the run-out, then trudge back up with the sled behind
  const lanes = [-7, 0, 7].map((x0, li) => {
    const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24, z = -36 + k * 50, x = x0 + Math.sin(k * 3 + li) * 1.6; pts.push(new V3(x, hFn(x, z) + 0.02, z)); }
    groundTrack(S, pts.map(p => new V3(p.x, 0, p.z)), 0.7, TEX.sledTracks, hFn, { opacity: 0.45, period: 1.2 });
    return new THREE.CatmullRomCurve3(pts);
  });
  const riders = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); S.add(g);
    const sled = sledGeo(); g.add(sled);
    const kid = figure(g, { coat: pick(COATS), hat: pick(HATS), scarf: pick(COATS), skates: false, scale: 0.6, ponytail: R() < 0.4 });
    breath(kid.head, ups, { every: 3.5, ph: i });
    riders.push({ g, sled, kid, lane: lanes[i % 3], o: i / 6 + rr(0, 0.05), dur: rr(30, 38), two: i === 4 });
  }
  const P = new V3(), T = new V3();
  ups.push(t => {
    for (const r of riders) {
      const u = ((t / r.dur + r.o) % 1 + 1) % 1, K = r.kid;
      if (u < 0.32) {
        // the ride: ease in at the top, fast in the middle, gentle stop
        const k = THREE.MathUtils.smootherstep(u / 0.32, 0, 1);
        r.lane.getPointAt(k, P); r.lane.getTangentAt(k, T);
        r.g.position.copy(P); r.g.rotation.set(0, Math.atan2(T.x, T.z), 0); r.sled.rotation.x = -Math.asin(THREE.MathUtils.clamp(T.y, -1, 1)) * 0.9;
        K.g.position.set(0, 0.24, -0.1); K.g.rotation.set(0, 0, 0);
        for (const sd of [-1, 1]) { K.legs[sd].hip.rotation.set(-1.45, 0, sd * 0.08); K.legs[sd].kn.rotation.x = 0.2; K.arms[sd].sh.rotation.set(-0.9 + Math.sin(t * 9) * 0.04, 0, sd * 0.35); K.arms[sd].el.rotation.set(-0.3, 0, 0); }
        K.pelvis.position.y = 0.06; K.g.rotation.x = r.sled.rotation.x; K.torso.rotation.x = -0.2; K.head.rotation.y = Math.sin(t * 0.7 + r.o * 9) * 0.2;
        if (u > 0.08 && u < 0.24) { K.arms[1].sh.rotation.set(-2.7, 0, 0.3); }   // whee
      } else if (u < 0.4) {
        // stand up and pick up the rope
        r.lane.getPointAt(1, P); r.g.position.copy(P); r.sled.rotation.x = 0;
        K.stand(); K.g.position.set(0.45, 0, 0.3); K.g.rotation.y = Math.PI;
      } else {
        // trudge back up beside the lane, pulling the sled
        const k = 1 - (u - 0.4) / 0.6; r.lane.getPointAt(k, P); r.lane.getTangentAt(k, T);
        P.x += 2.0; P.y = hFn(P.x, P.z); r.g.position.copy(P); r.g.rotation.set(0, Math.atan2(-T.x, -T.z), 0);
        r.sled.rotation.x = Math.asin(THREE.MathUtils.clamp(T.y, -1, 1)) * 0.9;
        const w = t * 3.2 + r.o * 20;
        K.stand(); K.g.position.set(0, 0, 1.2); K.g.rotation.y = 0; K.torso.rotation.x = 0.25;
        for (const sd of [-1, 1]) { K.legs[sd].hip.rotation.x = Math.sin(w + (sd > 0 ? Math.PI : 0)) * 0.5 - 0.15; K.legs[sd].kn.rotation.x = Math.max(0, -Math.sin(w + (sd > 0 ? Math.PI : 0))) * 0.7 + 0.1; }
        K.plant(); K.arms[-1].sh.rotation.set(0.6, 0, -0.15); K.arms[1].sh.rotation.set(Math.sin(w) * 0.3, 0, 0.12);
      }
    }
  });
  // a bonfire at the foot of the hill with grown-ups warming their hands
  const FX = -15, FZ = 10, FY = hFn(FX, FZ);
  fire(S, new V3(FX, FY, FZ), { scale: 1.3, intensity: 40, ups, shadow: true });
  sparks(S, ups, { center: new V3(FX, FY + 2.5, FZ), box: new V3(1.6, 4, 1.6), count: 60, color: 0xff9030, size: 0.05, speed: 0.6 });
  const logs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 8), MAT.log, 4);
  [0, 1, 2, 3].forEach(i => { const a = i / 4 * Math.PI * 2 + 0.3; logs.setMatrixAt(i, new THREE.Matrix4().compose(new V3(FX + Math.cos(a) * 3.2, FY + 0.22, FZ + Math.sin(a) * 3.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, -a + Math.PI / 2, 0, 'YXZ')), new V3(1, 1, 1))); });
  S.add(logs);
  const adults = [];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.8, d = 2.3, f = figure(S, { coat: pick([0x3a2a40, 0x2a3a2a, 0x4a2a1a, 0x2a2a3a]), hat: pick(HATS), scarf: pick(COATS), skates: false, long: i % 2 === 0 });
    f.g.position.set(FX + Math.cos(a) * d, FY, FZ + Math.sin(a) * d); f.g.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
    breath(f.head, ups, { every: 3.2 + i * 0.4, ph: i * 1.3 }); adults.push({ f, ph: i * 2 });
  }
  ups.push(t => {
    for (const { f, ph } of adults) for (const sd of [-1, 1]) {
      const warm = Math.sin(t * 0.25 + ph) > 0;
      f.arms[sd].sh.rotation.set(warm ? -1.1 : 0.05, 0, sd * (warm ? -0.3 : 0.1)); f.arms[sd].el.rotation.set(warm ? -0.9 + Math.sin(t * 6 + ph) * 0.08 : -0.15, 0, 0);
      f.head.rotation.y = Math.sin(t * 0.2 + ph) * 0.3;
    }
  });
  // a snowman watching the run-out
  const sm = snowman(S, 12, hFn(12, 8), 8, -0.6, 1.1);
  blowHat(sm, ups, { chance: 0.35 });
  snowballs(S, ups, camera, [{ c: new V3(12, hFn(12, 8) + 1.2, 8), r: 0.6 }], { every: [20, 36] });
  // streetlamps up the hill, a string of lights on the fence at the top
  for (let i = 0; i < 6; i++) { const z = -34 + i * 9, x = 11; lamp(S, x, z, hFn(x, z) - 0.05, { height: 3.4, light: i % 2 === 1, intensity: 14, ups, glowSize: 2.2 }); }
  for (let i = 0; i < 6; i++) { const z = -30 + i * 9, x = -11; lamp(S, x, z, hFn(x, z) - 0.05, { height: 3.4, light: i % 2 === 0, intensity: 14, ups, glowSize: 2.2 }); }
  const fence = []; for (let i = 0; i <= 10; i++) { const x = -14 + i * 2.8, z = -40; fence.push(new V3(x, hFn(x, z) + 1.1, z)); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.2, 6), MAT.darkWood); p.position.set(x, hFn(x, z) + 0.55, z); S.add(p); }
  lightString(S, fence, { perSeg: 8, sag: 0.2, colors: PAL.multi, size: 0.06, intensity: 5 });
  snowfall(S, { center: new V3(0, 10, -6), box: new V3(60, 26, 70), speed: 0.7, count: 6000 });
  skyEggs(sc, skyM, MOON, { santa: 0.45 });
  hideGnome(S, ups, [[-13, hFn(-13, 12.5), 12.5, 1], [10.5, hFn(10.5, 5.5), 5.5, -0.6], [3.5, hFn(3.5, -38), -38, 0.3]], 1.4);
  return { title: 'Sledding Hill', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.45, 0.35, 0.95], dof: 0.3,
    grade: { tint: [1.02, 0.99, 1.02], sat: 1.05, con: 1.03 },
    amb: { wind: 0.35, fire: 0.35, bells: 0.45 },
    orbit: { target: new V3(-3, 3, -4), radius: [13, 18], height: [3.5, 6.5], angle: [-0.55, 0.45], pan: [4, 1, 3] } };
}
