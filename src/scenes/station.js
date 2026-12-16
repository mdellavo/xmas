import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DATE, V3, sstep } from '../core.js';
import { wanderingCat } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { breath, lightShaft } from '../fx/atmosphere.js';
import { lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { smoke, snowfall } from '../particles.js';
import { house, m4set, slab, snowDrift } from '../props/buildings.js';
import { garland, lamp, wreath, xmasTree } from '../props/decor.js';
import { figure } from '../props/people.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { canvasTex } from '../textures.js';
import { fbm, pick, reseed } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// a two-faced platform clock that keeps the real time
export function stationClock(parent, pos, ups) {
  const g = new THREE.Group(); g.position.copy(pos); parent.add(g);
  const face = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#f4ecd8'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill();
    c.strokeStyle = '#1a1a1a'; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 112 : 100; c.lineWidth = i % 5 ? 2 : 7; c.beginPath(); c.moveTo(w / 2 + Math.sin(a) * r0, h / 2 - Math.cos(a) * r0); c.lineTo(w / 2 + Math.sin(a) * 120, h / 2 - Math.cos(a) * 120); c.stroke(); }
  });
  const case_ = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 40), MAT.metal); case_.rotation.x = Math.PI / 2; g.add(case_);
  const hands = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.37, 40), new THREE.MeshStandardMaterial({ map: face, emissive: 0xffe8c0, emissiveMap: face, emissiveIntensity: 0.45, roughness: 0.4 }));
    f.position.z = s * 0.085; f.rotation.y = s < 0 ? Math.PI : 0; g.add(f);
    const mk = (len, w) => { const p = new THREE.Group(); p.position.z = s * 0.09; p.rotation.y = s < 0 ? Math.PI : 0; g.add(p); p.add(new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.01).translate(0, len / 2 - 0.04, 0), new THREE.MeshStandardMaterial({ color: 0x101010 }))); return p; };
    hands.push([mk(0.22, 0.035), mk(0.32, 0.022)]);
  }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), MAT.metal); rod.position.y = 0.7; g.add(rod);
  ups.push(() => {
    const d = DATE.now(), h = d.getHours() % 12, m = d.getMinutes(), sec = d.getSeconds();
    for (const [hh, mh] of hands) { mh.rotation.z = -(m + sec / 60) / 60 * Math.PI * 2; hh.rotation.z = -(h + m / 60) / 12 * Math.PI * 2; }
  });
  return g;
}

// a steamer trunk, suitcase or hat box
function luggage(parent, x, y, z, kind, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const leather = new THREE.MeshStandardMaterial({ color: pick([0x5a2a14, 0x3a1a10, 0x2a3a4a, 0x6a1a1a, 0x7a5a30]), roughness: 0.6 }), strap = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.5 });
  const [w, h, d] = kind === 0 ? [0.9, 0.55, 0.5] : kind === 1 ? [0.65, 0.42, 0.2] : [0.35, 0.3, 0.35];
  const b = kind === 2 ? new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, h, 24), leather) : new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.03), leather);
  b.position.y = h / 2; b.castShadow = true; g.add(b);
  if (kind < 2) for (const s of [-0.3, 0.3]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, h + 0.01, d + 0.01), strap); st.position.set(s * w, h / 2, 0); g.add(st); }
  if (kind === 1) { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), strap); hd.position.y = h + 0.005; g.add(hd); }
  const cap = new THREE.Mesh(new RoundedBoxGeometry(w * 0.9, 0.04, d * 0.9, 1, 0.02), MAT.snow); cap.position.y = h + 0.02; g.add(cap);
  return h;
}

// ================================================================ SCENE — the mountain railway station
export function sceneStation() {
  reseed(188);
  const sc = shell({ fog: 0x0c1430, fogD: 0.01, moonDir: [0.6, 0.6, -0.5], moonI: 0.75, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 22,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 4, 10], [0xff2020, 2, 3], [0x20ff60, 2, 3]] }, envI: 0.6 });
  const { S, camera, ups } = sc;
  const MOON = [0.6, 0.38, -0.7];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.4, glow: 0x0a1a30 });
  const hFn = (x, z) => -0.3 + sstep(-z, 14, 60) * 30 * (0.6 + fbm(x * 0.02, z * 0.02, 3)) + sstep(z, 16, 50) * -8 + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.2;
  terrain(S, 360, 240, hFn);
  mountains(S, { rIn: 180, rOut: 380, height: 150, seed: 51 });
  forest(S, { count: 650, rMin: 16, rMax: 150, hFn, avoid: (x, z) => z > -14 && z < 14 });
  // platform, edge, tracks
  const PL = 44, plat = new THREE.Mesh(new THREE.BoxGeometry(PL, 0.9, 5), MAT.stone); plat.position.set(0, 0.15, 0); plat.receiveShadow = plat.castShadow = true; S.add(plat);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(PL, 5), MAT.snow); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.605, 0); top.receiveShadow = true; S.add(top);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(PL, 0.06, 0.25), new THREE.MeshStandardMaterial({ color: 0xc8a030, roughness: 0.6 })); edge.position.set(0, 0.61, 2.38); S.add(edge);
  for (const z of [4.3, 5.7]) { const r = new THREE.Mesh(new THREE.BoxGeometry(200, 0.12, 0.08), MAT.metal); r.position.set(0, -0.15, z); S.add(r); }
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.12, 2.4), MAT.darkWood, 300); for (let i = 0; i < 300; i++) m4set(sl, i, new V3(-100 + i * 0.67, -0.25, 5)); S.add(sl);
  // canopy on iron columns
  const CH = 3.6;
  for (let i = -4; i <= 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, CH, 12), MAT.metal); c.position.set(i * 4.2, 0.6 + CH / 2, -0.4); c.castShadow = true; S.add(c);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.6), MAT.metal); br.position.set(i * 4.2, 0.6 + CH - 0.2, 0.6); S.add(br); }
  slab(S, new V3(0, 0.6 + CH + 0.5, -2.2), new V3(0, 0.6 + CH - 0.15, 2.4), PL - 4, 0.14, MAT.shingle);
  slab(S, new V3(0, 0.6 + CH + 0.58, -2.2), new V3(0, 0.6 + CH - 0.06, 2.35), PL - 4.2, 0.3, MAT.snow, 0.2);
  const valance = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#2a5a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8dcc0'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 40); g.lineTo(i * 32 + 16, 64); g.lineTo(i * 32 + 32, 40); g.fill(); } }); valance.repeat.set(14, 1);
  const val = new THREE.Mesh(new THREE.PlaneGeometry(PL - 4, 0.35), new THREE.MeshStandardMaterial({ map: valance, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 })); val.position.set(0, 0.6 + CH - 0.25, 2.42); S.add(val);
  lightString(S, [-1, -0.5, 0, 0.5, 1].map(t => new V3(t * (PL / 2 - 2.5), 0.6 + CH - 0.45, 2.45)), { perSeg: 22, sag: 0.3, colors: PAL.multi, size: 0.055, intensity: 5 });
  garland(S, [-1, -0.5, 0, 0.5, 1].map(t => new V3(t * (PL / 2 - 2.5), 0.6 + CH - 0.15, 2.5)), { thick: 0.09, colors: PAL.warm, lights: false });
  // station building behind the platform
  house(S, { x: 0, z: -6.3, w: 14, d: 7, h: 5.5, roofH: 3.2, wall: 0x8c2a1e, ups, colors: PAL.warm, y: 0.6 });
  const signT = canvasTex(1024, 160, (g, w, h) => { g.fillStyle = '#1a2a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c46a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#f0e2b8'; g.font = 'bold 90px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALPENGLOW', w / 2, h / 2 + 4); });
  for (const x of [-12, 12]) { const s = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 0.08), [MAT.darkWood, MAT.darkWood, MAT.darkWood, MAT.darkWood, new THREE.MeshStandardMaterial({ map: signT, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: 0.15 }), MAT.darkWood]); s.position.set(x, 0.6 + CH - 0.7, 0.6); S.add(s); }
  stationClock(S, new V3(2.1, 0.6 + CH - 0.75, 1.0), ups);
  wreath(S, new V3(0, 2.4, -2.75), 0, 0.5);
  xmasTree(S, { x: -7, z: -1.6, y: 0.6, height: 3.2, radius: 1.2, snow: 0.4, nBulbs: 380, nOrn: 60, colors: PAL.multi, bulbSize: 0.03, ups, lights: 1, lightI: 5, seed: 181 });
  // lamps along the platform, steam drifting under them from the engine that has just left
  for (const x of [-16, -8.4, 0.4, 8.4, 16]) lamp(S, x, 1.9, 0.6, { height: 2.6, light: Math.abs(x) < 10, intensity: 9, ups, glowSize: 2 });
  for (const x of [-8.4, 0.4, 8.4]) lightShaft(S, { pos: new V3(x, 3.4, 1.9), dir: new V3(0, -1, 0.05), length: 3, r0: 0.15, r1: 1.3, color: 0xffb060, intensity: 0.1, dust: 1 });
  for (const x of [-6, 3, 11]) smoke(S, new V3(x, 0.3, 5), { count: 50, height: 3, spread: 3, size: 2.2, color: 0xb0b8c8, opacity: 0.12, rate: 0.05, wind: new V3(1.2, 0, -0.4) });
  // benches, luggage and a family waiting for the next train
  for (const x of [-11, 5.5]) { const bn = new THREE.Group(); bn.position.set(x, 0.6, -1.3); S.add(bn); const seat = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.08, 0.5, 2, 0.02), MAT.planks); seat.position.y = 0.45; bn.add(seat); const back = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.5, 0.06, 2, 0.02), MAT.planks); back.position.set(0, 0.75, -0.22); back.rotation.x = -0.15; bn.add(back); for (const s of [-0.85, 0.85]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.45), MAT.metal); l.position.set(s, 0.22, 0); bn.add(l); } const sn = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.06, 0.45, 2, 0.02), MAT.snow); sn.position.y = 0.52; bn.add(sn); }
  let ly = 0.6; ly += luggage(S, -3.2, ly, 0.7, 0, 0.1); ly += luggage(S, -3.2, ly, 0.7, 1, -0.1); luggage(S, -3.15, ly, 0.7, 2, 0);
  luggage(S, -2.0, 0.6, 1.1, 1, 0.5); luggage(S, 7.6, 0.6, 0.2, 0, -0.2); luggage(S, 8.4, 0.6, 0.6, 2, 0);
  const fam = [
    figure(S, { coat: 0x3a2a40, hat: 0x8a1418, scarf: 0xf0e8d8, trousers: 0x1a1a24, skates: false, long: true }),
    figure(S, { coat: 0x2a3a2a, hat: 0x1a1a1a, scarf: 0xb01818, trousers: 0x2a2a30, skates: false }),
    figure(S, { coat: 0xa01818, hat: 0xf0e8d8, scarf: 0x1d4a34, trousers: 0x1a1a24, skates: false, ponytail: true, scale: 0.65 }),
  ];
  [[-2.2, 0.2, 0.9], [-1.4, 0.3, 1.25], [-1.8, 0.9, 2.0]].forEach(([x, z, ry], i) => { fam[i].g.position.set(x, 0.6, z); fam[i].g.rotation.y = ry; breath(fam[i].head, ups, { every: 3 + i * 0.5, ph: i }); });
  ups.push(t => {
    fam[2].arms[1].sh.rotation.set(-2.6 + Math.sin(t * 5) * 0.15, 0, -0.2); fam[2].arms[1].el.rotation.set(-0.2, 0, 0);   // the child waves down the line
    fam[2].head.rotation.y = Math.sin(t * 0.4) * 0.3; fam[1].head.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.2;
    fam[0].torso.rotation.z = Math.sin(t * 0.6) * 0.02; fam[0].head.rotation.y = -0.4 + Math.sin(t * 0.3) * 0.15;
  });
  for (let i = -3; i <= 3; i += 2) snowDrift(S, i * 6, 0.6, -2.3, 4, 0, 0.28, 0.5);
  wanderingCat(S, ups, camera, [[new V3(-14, 0.6, 1.6), new V3(9, 0.6, 1.8)]], { chance: 0.35 });
  snowfall(S, { center: new V3(0, 7, 3), box: new V3(50, 20, 34), speed: 0.75, count: 5000 });
  skyEggs(sc, skyM, MOON, { santa: 0.45 });
  hideGnome(S, ups, [[-12.5, 0.6, 1.8, 0.6], [6.4, 0.6, -1.8, 0.2], [13, 0.6, 1.5, -0.4]], 1.3);
  return { title: 'The Mountain Station', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.45, 0.35, 0.95], dof: 0.35,
    grade: { tint: [0.98, 0.99, 1.04], sat: 1.02, con: 1.03 },
    amb: { wind: 0.45, train: 0.0, bells: 0.5 },
    orbit: { target: new V3(-1, 2.2, 0.5), radius: [10, 14], height: [2.0, 4.2], angle: [-0.6, 0.75], pan: [5, 0.5, 1] } };
}
