import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Col, V3 } from '../core.js';
import { owlPine } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { sparks } from '../fx/atmosphere.js';
import { glow } from '../lights.js';
import { MAT } from '../materials.js';
import { snowfall } from '../particles.js';
import { groundTrack } from '../props/buildings.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX, canvasTex } from '../textures.js';
import { R, fbm, pick, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// birch bark: white with dark lenticels and a darker, rougher foot
const BIRCH = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${200 + Math.random() * 40},${195 + Math.random() * 40},${185 + Math.random() * 40},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 10, 1 + Math.random() * 2); }
  for (let i = 0; i < 160; i++) { const y = Math.random() * h, x = Math.random() * w, l = 6 + Math.random() * 40; g.fillStyle = `rgba(20,18,16,${0.5 + Math.random() * 0.4})`; g.fillRect(x, y, l, 1.5 + Math.random() * 3); }
  for (let i = 0; i < 18; i++) { const y = Math.random() * h, x = Math.random() * w; g.fillStyle = 'rgba(25,22,20,.8)'; g.beginPath(); g.ellipse(x, y, 4 + Math.random() * 8, 2 + Math.random() * 4, 0, 0, 7); g.fill(); }
  const gr = g.createLinearGradient(0, h * 0.85, 0, h); gr.addColorStop(0, 'rgba(30,26,22,0)'); gr.addColorStop(1, 'rgba(30,26,22,.85)'); g.fillStyle = gr; g.fillRect(0, h * 0.85, w, h * 0.15);
}, { repeat: [1, 3] });
BIRCH.wrapS = BIRCH.wrapT = THREE.RepeatWrapping;

// a birch template: a gently bent trunk plus a dozen thin branches, merged into one geometry; tips are kept for lanterns
function birchGeometry(seed) {
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const h = 11 + rnd() * 4, parts = [], tips = [];
  const trunk = new THREE.CylinderGeometry(0.07, 0.2, h, 10, 16).translate(0, h / 2, 0);
  const p = trunk.attributes.position, ph = rnd() * 6;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 0.25 + ph) * 0.25 * (y / h)); }
  trunk.computeVertexNormals(); parts.push(trunk);
  for (let i = 0; i < 14; i++) {
    const y = h * (0.4 + rnd() * 0.55), a = rnd() * Math.PI * 2, len = 1.2 + rnd() * 2.2 * (1 - (y / h - 0.4)), up = 0.5 + rnd() * 0.6;
    const b = new THREE.CylinderGeometry(0.012, 0.035, len, 5).translate(0, len / 2, 0);
    const m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(-(Math.PI / 2 - up)));
    const base = new V3(Math.sin(y * 0.25 + ph) * 0.25 * (y / h), y, 0);
    b.applyMatrix4(m); b.translate(base.x, base.y, base.z); parts.push(b);
    tips.push(new V3(0, len * 0.85, 0).applyMatrix4(m).add(base));
  }
  const geo = mergeGeometries(parts); geo.userData.tips = tips; return geo;
}

// a round paper lantern with ribs and little lacquered caps
const LGEO = new THREE.SphereGeometry(0.22, 20, 14).scale(1, 1.15, 1), RIB = new THREE.TorusGeometry(0.22, 0.006, 4, 24), CAP = new THREE.CylinderGeometry(0.07, 0.08, 0.05, 12);
const CAPM = new THREE.MeshStandardMaterial({ color: 0x1a1010, roughness: 0.4 });
function paperLantern(parent, pos, color, ups, string = 0.8) {
  const piv = new THREE.Group(); piv.position.copy(pos); parent.add(piv);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, string, 4), CAPM); str.position.y = -string / 2; piv.add(str);
  const g = new THREE.Group(); g.position.y = -string - 0.25; piv.add(g);
  g.add(new THREE.Mesh(LGEO, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2, roughness: 0.9, side: THREE.DoubleSide })));
  for (let i = -2; i <= 2; i++) { const r = new THREE.Mesh(RIB, CAPM); r.rotation.x = Math.PI / 2; r.position.y = i * 0.08; r.scale.setScalar(Math.cos(i * 0.08 / 0.25 * 1.2)); g.add(r); }
  for (const s of [-1, 1]) { const c = new THREE.Mesh(CAP, CAPM); c.position.y = s * 0.25; g.add(c); }
  glow(g, new V3(), color, 1.8, 0.55);
  const ph = R() * 10, amp = 0.05 + R() * 0.05;
  ups.push(t => { piv.rotation.z = Math.sin(t * 0.7 + ph) * amp; piv.rotation.x = Math.sin(t * 0.53 + ph * 2) * amp * 0.7; });
  return piv;
}

// ================================================================ SCENE — the lantern wood
export function sceneLanternWood() {
  reseed(222);
  const sc = shell({ fog: 0x0c1028, fogD: 0.028, moonDir: [-0.3, 0.7, -0.5], moonI: 0.45, moonCol: 0x8ea8ff, hemiSky: 0x2a3060, hemiGround: 0x141018, hemiI: 0.4, shadowExtent: 22,
    env: { top: 0x050a20, hor: 0x1a2040, bot: 0x201828, blobs: [[0xffa040, 5, 12], [0xff4020, 3, 5], [0xff8080, 3, 4]] }, envI: 0.6 });
  const { S, camera, ups } = sc;
  const MOON = [-0.3, 0.5, -0.8];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x18264e, moon: MOON, aurora: 0.2, glow: 0x0a1a30 });
  const hFn = (x, z) => (fbm(x * 0.04 + 2, z * 0.04, 4) - 0.5) * 3 + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.25;
  terrain(S, 260, 200, hFn);
  mountains(S, { rIn: 180, rOut: 380, height: 80, seed: 81 });
  // a winding path, trodden down and lit
  const pathX = z => Math.sin(z * 0.09) * 4 + Math.sin(z * 0.031 + 1) * 3;
  const pathPts = []; for (let z = -60; z <= 40; z += 4) pathPts.push(new V3(pathX(z), 0, z));
  groundTrack(S, pathPts, 2.2, TEX.footprints, hFn, { opacity: 0.55, period: 1.4, color: 0x30406a });
  // birches, avoiding the path
  const templates = [0, 1, 2, 3].map(i => birchGeometry(1000 + i * 77));
  const bark = new THREE.MeshStandardMaterial({ map: BIRCH, roughness: 0.75 });
  const trees = [];
  for (let i = 0; i < 160; i++) {
    const z = rr(-70, 45), x = pathX(z) + (R() < 0.5 ? -1 : 1) * rr(2.2, 26);
    trees.push({ x, z, t: Math.floor(R() * 4), ry: R() * 6, s: rr(0.8, 1.15) });
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  templates.forEach((geo, ti) => {
    const list = trees.filter(t => t.t === ti), im = new THREE.InstancedMesh(geo, bark, list.length);
    list.forEach((t, i) => { q.setFromAxisAngle(new V3(0, 1, 0), t.ry); m4.compose(new V3(t.x, hFn(t.x, t.z) - 0.1, t.z), q, new V3(t.s, t.s, t.s)); im.setMatrixAt(i, m4); t.m = m4.clone(); });
    im.castShadow = im.receiveShadow = true; S.add(im);
  });
  forest(S, { count: 260, rMin: 34, rMax: 120, cz: -10, hFn, scale: [0.6, 1.1] });
  // lanterns hanging from branch tips near the path
  const cols = [0xffa040, 0xff5a28, 0xff8a80, 0xffc860, 0xff6a50];
  const nearPath = trees.filter(t => Math.abs(t.x - pathX(t.z)) < 9 && t.z > -45 && t.z < 30);
  let nl = 0;
  for (const t of nearPath) {
    const tips = templates[t.t].userData.tips;
    for (const tip of tips) {
      if (R() > 0.32 || nl > 70) continue;
      const w = tip.clone().applyMatrix4(t.m); if (w.y > 7.5 || w.y < 2.6) continue;
      paperLantern(S, w, new Col(pick(cols)), ups, rr(0.3, 1.2)); nl++;
    }
  }
  for (let z = -40; z <= 28; z += 12) { const L = new THREE.PointLight(0xff9a50, 12, 0, 2); L.position.set(pathX(z), 3.2, z); S.add(L); }
  sparks(S, ups, { center: new V3(pathX(0), 2, -6), box: new V3(14, 3.5, 60), count: 120, color: 0xffb060, size: 0.05, speed: 0.12 });
  owlPine(S, ups, camera, { x: pathX(-14) + 5.5, y: hFn(pathX(-14) + 5.5, -14), z: -14, rotY: -1.2, perch: 3.2, scale: 0.8 });
  snowfall(S, { center: new V3(0, 6, -6), box: new V3(40, 16, 60), speed: 0.45, count: 3500, size: [0.016, 0.04] });
  skyEggs(sc, skyM, MOON, { santa: 0.3 });
  hideGnome(S, ups, [[pathX(-4) + 1.8, hFn(pathX(-4) + 1.8, -4), -4, 0.8], [pathX(6) - 1.9, hFn(pathX(6) - 1.9, 6), 6, -0.6], [pathX(-12) - 1.6, hFn(pathX(-12) - 1.6, -12), -12, 0.3]], 1.5);
  const tgt = new V3(pathX(-6), 2.4, -6);
  void MAT;
  return { title: 'The Lantern Wood', ground: hFn, S, camera, ups, exposure: 1.05, bloom: [0.5, 0.4, 0.9], dof: 0.5,
    grade: { tint: [1.04, 0.98, 0.97], sat: 1.06, con: 1.03 },
    amb: { wind: 0.25, bells: 0.2 },
    orbit: { target: tgt, radius: [9, 13], height: [1.7, 3.2], angle: [-0.55, 0.45], pan: [1.5, 0.6, 5] } };
}
