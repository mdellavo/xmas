import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3 } from '../core.js';
import { wanderingCat } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { lightShaft } from '../fx/atmosphere.js';
import { reflectiveWater } from '../fx/water.js';
import { catenary, glow, lightString } from '../lights.js';
import { MAT, windowMat } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { HOUSE_COLS, house, m4set } from '../props/buildings.js';
import { lamp, wreath, xmasTree } from '../props/decor.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { R, fbm, pick, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// a boat hull: a box tapered to a bow, narrower at the keel
function hullGeo(L, W, H) {
  const g = new THREE.BoxGeometry(W, H, L, 4, 3, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = z / L + 0.5;            // 0 stern .. 1 bow
    const bow = 1 - Math.pow(THREE.MathUtils.smoothstep(k, 0.45, 1), 1.6) * 0.97, keel = y < 0 ? 1 - (-y / H) * 0.9 : 1;
    p.setX(i, x * bow * keel * (k < 0.08 ? 0.85 + k * 1.8 : 1)); p.setY(i, y + Math.pow(Math.max(0, k - 0.6), 2) * H * 1.2);
  }
  g.computeVertexNormals(); return g;
}
function boat(S, ups, { x, z, rotY, L = 7, col = 0x8a1a14, cabin = true, lights = PAL.multi }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; S.add(g);
  const hm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }), W = L * 0.32, H = L * 0.17;
  const hull = new THREE.Mesh(hullGeo(L, W, H), hm); hull.position.y = H * 0.2; hull.castShadow = true; g.add(hull);
  const stripe = new THREE.Mesh(hullGeo(L * 1.003, W * 1.01, H * 0.12), MAT.trim); stripe.position.y = H * 0.55; g.add(stripe);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.06, L * 0.7), MAT.planks); deck.position.set(0, H * 0.72, -L * 0.06); g.add(deck);
  const dsnow = new THREE.Mesh(new RoundedBoxGeometry(W * 0.8, 0.06, L * 0.62, 2, 0.03), MAT.snow); dsnow.position.set(0, H * 0.76, -L * 0.08); g.add(dsnow);
  let top = H * 0.75;
  if (cabin) {
    const cw = W * 0.7, ch = H * 1.4, cl = L * 0.26;
    const c = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cl), MAT.trim); c.position.set(0, H * 0.75 + ch / 2, -L * 0.12); c.castShadow = true; g.add(c);
    const roof = new THREE.Mesh(new RoundedBoxGeometry(cw * 1.15, 0.12, cl * 1.2, 2, 0.04), MAT.snow); roof.position.set(0, H * 0.75 + ch + 0.06, -L * 0.12); g.add(roof);
    const wm = windowMat(R());
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(cl * 0.6, ch * 0.38), wm); w.position.set(s * (cw / 2 + 0.01), H * 0.75 + ch * 0.62, -L * 0.12); w.rotation.y = s * Math.PI / 2; g.add(w); }
    const fw = new THREE.Mesh(new THREE.PlaneGeometry(cw * 0.7, ch * 0.35), wm); fw.position.set(0, H * 0.75 + ch * 0.62, -L * 0.12 + cl / 2 + 0.01); g.add(fw);
    top = H * 0.75 + ch;
  }
  const mh = L * 0.75, mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, mh, 8), MAT.darkWood); mast.position.set(0, top + mh / 2, L * 0.08); g.add(mast);
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, W * 1.1, 6), MAT.darkWood); yard.rotation.z = Math.PI / 2; yard.position.set(0, top + mh * 0.72, L * 0.08); g.add(yard);
  const tip = new V3(0, top + mh, L * 0.08);
  lightString(g, [new V3(0, H * 1.3, L * 0.5), tip, new V3(0, H * 1.0, -L * 0.48)], { perSeg: Math.round(L * 3), sag: 0.25, colors: lights, size: 0.06, intensity: 6, random: true });
  glow(g, tip.clone().add(new V3(0, 0.15, 0)), 0xffe8c0, 1.2, 0.8);
  const ph = R() * 10, base = g.position.y;
  ups.push(t => { g.rotation.z = Math.sin(t * 0.55 + ph) * 0.035; g.rotation.x = Math.sin(t * 0.43 + ph * 2) * 0.015; g.position.y = base + Math.sin(t * 0.6 + ph) * 0.06; });
  return g;
}

// ================================================================ SCENE — the harbour, boats dressed in lights
export function sceneHarbour() {
  reseed(277);
  const FOG = 0x0a1228;
  const sc = shell({ fog: FOG, fogD: 0.007, moonDir: [-0.5, 0.55, 0.6], moonI: 0.75, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 34,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x0a1020, blobs: [[0xffa040, 4, 10], [0xff2020, 2, 3], [0x20ff60, 2, 3]] }, envI: 0.55 });
  const { S, camera, ups } = sc;
  const MOON = [0.3, 0.3, 0.9];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.3, glow: 0x0a1a30 });
  // land behind the quay rises into hills; the harbour basin is open water in front (+z)
  const hFn = (x, z) => z < 0.3 ? 1.45 + Math.max(0, -z - 14) * 0.35 * (0.7 + 0.6 * fbm(x * 0.02, z * 0.02, 3)) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.12 : -4;
  terrain(S, 300, 220, hFn, MAT.snow, 0, -60);
  mountains(S, { rIn: 220, rOut: 420, height: 100, seed: 113 });
  forest(S, { count: 500, rMin: 24, rMax: 160, cz: -40, hFn, avoid: (x, z) => z > -14 });
  reflectiveWater(S, new THREE.PlaneGeometry(1200, 1200), { y: 0, fog: FOG, fogD: 0.006, waves: 0.8 });
  // quay wall, bollards and a breakwater arm with a little light at its end
  const qw = new THREE.Mesh(new THREE.BoxGeometry(120, 5.6, 1.6), MAT.stone); qw.position.set(0, -1.35, 0.1); qw.castShadow = qw.receiveShadow = true; S.add(qw);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(120, 0.2, 1.9), MAT.stone); cap.position.set(0, 1.5, 0.15); S.add(cap);
  const bw = new THREE.Mesh(new THREE.BoxGeometry(5, 5.6, 46), MAT.stone); bw.position.set(34, -1.35, 23); bw.castShadow = bw.receiveShadow = true; S.add(bw);
  const bws = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 45.6), MAT.snow); bws.position.set(34, 1.5, 23); S.add(bws);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 5, 16), MAT.trim); tw.position.set(34, 4, 44); S.add(tw);
  const twl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.8, 16), new THREE.MeshStandardMaterial({ color: 0x300808, emissive: 0xff2010, emissiveIntensity: 3 })); twl.position.set(34, 6.9, 44); S.add(twl);
  const tg = glow(S, new V3(34, 6.9, 44), 0xff3018, 5, 0.9);
  ups.push(t => { const on = (t % 4) < 1.2 ? 1 : 0.08; tg.material.opacity = on; twl.material.emissiveIntensity = 3 * on; });
  const bol = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12), MAT.metal, 12);
  for (let i = 0; i < 12; i++) m4set(bol, i, new V3(-27.5 + i * 5, 1.85, 0.55)); S.add(bol);
  // boats along the quay, each tied up with a sagging rope
  const boats = [];
  [[-22, 6.5, 0.08, 8, 0x8a1a14], [-12, 5.2, -0.05, 6, 0x1d4a6a], [-2.5, 7.5, 0.1, 9, 0x2a5a3a], [8, 5.4, -0.08, 6.5, 0xd8d0c0], [17, 6.8, 0.05, 7.5, 0x1a1a24], [26, 5.6, 0.12, 6, 0xb08020]]
    .forEach(([x, z, r, L, col], i) => {
      const b = boat(S, ups, { x, z, rotY: Math.PI / 2 + r, L, col, cabin: i !== 3, lights: i % 2 ? PAL.warm : PAL.multi });
      boats.push(b);
      const a = new V3(x - L * 0.3, 1.9, 0.55), e = new V3(x - L * 0.35, 1.1, z - 1.1);
      S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(catenary(a, e, 0.5, 10)), 16, 0.025, 5), MAT.darkWood));
    });
  // a little fleet further out at anchor
  for (let i = 0; i < 4; i++) boat(S, ups, { x: -40 + i * 18 + rr(-3, 3), z: rr(28, 45), rotY: rr(0, 6), L: rr(6, 9), col: pick([0x8a1a14, 0x1d4a6a, 0x2a5a3a, 0xd8d0c0]), lights: PAL.warm });
  // the waterfront: tall narrow houses, lamps, crates and pots
  let hx = -44;
  while (hx < 40) { const w = rr(5, 7.5), h = rr(6, 10); house(S, { x: hx + w / 2, z: -6.2, w, d: 7, h, roofH: rr(2.4, 3.6), wall: pick(HOUSE_COLS), ups, colors: R() < 0.4 ? PAL.multi : PAL.warm, y: 1.4 }); hx += w + rr(0.1, 0.8); }
  for (let i = 0; i < 7; i++) lamp(S, -27 + i * 9, -1.3, 1.45, { height: 3.4, light: Math.abs(i - 3) < 2, intensity: 12, ups, glowSize: 2.2 });
  for (const x of [-18, 0.4, 18]) lightShaft(S, { pos: new V3(x, 4.6, -1.3), dir: new V3(0, -1, 0), length: 3.3, r0: 0.15, r1: 1.4, color: 0xffb060, intensity: 0.08, dust: 1 });
  const crate = new THREE.InstancedMesh(new RoundedBoxGeometry(0.8, 0.6, 0.8, 2, 0.04), MAT.boards, 10);
  for (let i = 0; i < 10; i++) m4set(crate, i, new V3(-14 + (i % 5) * 0.85 + (i > 4 ? 0.4 : 0), 1.75 + (i > 4 ? 0.6 : 0), -2.2), new THREE.Euler(0, rr(-0.2, 0.2), 0));
  crate.castShadow = true; S.add(crate);
  const pot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x6a5030, wireframe: true }), 6);
  for (let i = 0; i < 6; i++) m4set(pot, i, new V3(7 + (i % 3) * 0.9, 1.7 + Math.floor(i / 3) * 0.5, -2.4)); S.add(pot);
  xmasTree(S, { x: 3, z: -2.6, y: 1.45, height: 4.5, radius: 1.5, snow: 0.4, nBulbs: 420, nOrn: 50, colors: PAL.multi, bulbSize: 0.04, ups, lights: 1, lightI: 8, seed: 271 });
  lightString(S, [-30, -15, 0, 15, 30].map(x => new V3(x, 4.3, -1.3)), { perSeg: 26, sag: 0.4, colors: PAL.warm, size: 0.06, intensity: 5 });
  wreath(S, new V3(-12, 2.5, 0.95), 0, 0.5);
  wanderingCat(S, ups, camera, [[new V3(-26, 1.6, -0.6), new V3(-6, 1.6, -0.5)], [new V3(4, 1.6, 0.4), new V3(25, 1.6, 0.35)]], { chance: 0.4 });
  snowfall(S, { center: new V3(0, 10, 10), box: new V3(70, 26, 50), speed: 0.7, count: 6000 });
  skyEggs(sc, skyM, MOON, { santa: 0.45 });
  hideGnome(S, ups, [[-15.5, 1.45, -1.6, 0.4], [12, 1.45, -2.2, 0.2], [33, 1.56, 12, -1.2]], 1.4);
  return { title: 'The Harbour', ground: (x, z) => Math.max(hFn(x, z), 0.3), S, camera, ups, exposure: 1.0, bloom: [0.5, 0.4, 0.92], dof: 0.25,
    grade: { tint: [0.98, 0.99, 1.04], sat: 1.06, con: 1.04 },
    amb: { wind: 0.45, bells: 0.4 },
    orbit: { target: new V3(-2, 3, 1), radius: [22, 30], height: [3.2, 6.5], angle: [-0.5, 0.45], pan: [8, 1, 2] } };
}
