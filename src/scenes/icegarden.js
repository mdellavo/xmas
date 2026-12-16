import * as THREE from 'three';
import { Col, V3 } from '../core.js';
import { hideGnome } from '../eggs.js';
import { slidingPenguin } from '../eggs/critters.js';
import { lightString } from '../lights.js';
import { MAT, cobbleMat } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { lantern, m4set } from '../props/buildings.js';
import { starGeo } from '../props/decor.js';
import { reindeer } from '../props/animals.js';
import { lathe } from '../props/people.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { fbm, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// carved ice: glassy, with a soft inner glow whose colour drifts slowly around the colour wheel
const ICE = [];
function iceMat(hue) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xe6f4ff, roughness: 0.12, transmission: 0.85, thickness: 0.8, ior: 1.31, attenuationColor: new Col(0x9fd4ff), attenuationDistance: 2.5,
    emissive: new Col().setHSL(hue, 0.5, 0.5), emissiveIntensity: 0.16, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 1.6, side: THREE.DoubleSide });
  m.userData.hue = hue; ICE.push(m); return m;
}
const add = (par, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };

function plinth(S, x, z, w = 2.4) {
  const g = new THREE.Group(); g.position.set(x, 0, z); S.add(g);
  add(g, new THREE.BoxGeometry(w, 0.5, w), MAT.snow, 0, 0.25, 0).receiveShadow = true;
  return g;
}

// ================================================================ SCENE — the ice sculpture garden
export function sceneIceGarden() {
  reseed(211);
  const sc = shell({ fog: 0x0a1230, fogD: 0.01, moonDir: [0.4, 0.6, -0.6], moonI: 0.55, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.45, shadowExtent: 24,
    env: { top: 0x050a20, hor: 0x203a6a, bot: 0x202838, blobs: [[0x60a0ff, 4, 8], [0xff60c0, 3, 4], [0x60ffc0, 3, 4], [0xffa040, 3, 4]] }, envI: 0.9 });
  const { S, camera, ups } = sc;
  const MOON = [0.4, 0.42, -0.8];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.9, glow: 0x0a1a30 });
  const hFn = (x, z) => { const d = Math.hypot(x, z); return (fbm(x * 0.03 + 7, z * 0.03, 3) - 0.4) * 10 * THREE.MathUtils.smoothstep(d, 22, 70) + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.15; };
  terrain(S, 300, 220, hFn);
  mountains(S, { rIn: 200, rOut: 420, height: 100, seed: 71 });
  forest(S, { count: 600, rMin: 24, rMax: 140, hFn });
  // a ring path of packed snow and cobbles
  const ring = new THREE.Mesh(new THREE.RingGeometry(8.5, 11, 96, 1), cobbleMat(12, 12, { snow: 0.75 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.receiveShadow = true; S.add(ring);
  // the centrepiece: an ice castle
  const castle = plinth(S, 0, 0, 5.5);
  const cm = iceMat(0.58);
  for (const [x, z, r, h] of [[-1.6, -1.2, 0.55, 4.2], [1.6, -1.2, 0.55, 4.2], [-1.6, 1.4, 0.5, 3.4], [1.6, 1.4, 0.5, 3.4], [0, -0.2, 0.75, 5.6]]) {
    add(castle, new THREE.CylinderGeometry(r, r * 1.05, h, 24), cm, x, 0.5 + h / 2, z);
    add(castle, new THREE.ConeGeometry(r * 1.3, r * 2.4, 24), cm, x, 0.5 + h + r * 1.2, z);
  }
  for (const [x, z, w, d] of [[0, -1.2, 3.2, 0.4], [0, 1.4, 3.2, 0.4], [-1.6, 0.1, 0.4, 2.6], [1.6, 0.1, 0.4, 2.6]]) {
    add(castle, new THREE.BoxGeometry(w, 2.2, d), cm, x, 1.6, z);
    const n = Math.round(Math.max(w, d) / 0.5);
    for (let i = 0; i < n; i++) if (i % 2 === 0) add(castle, new THREE.BoxGeometry(w > d ? 0.3 : 0.4, 0.35, w > d ? 0.4 : 0.3), cm, x + (w > d ? -w / 2 + 0.25 + i * (w - 0.5) / (n - 1) : 0), 2.88, z + (w > d ? 0 : -d / 2 + 0.25 + i * (d - 0.5) / (n - 1)));
  }
  const glowL = new THREE.PointLight(0x80c0ff, 30, 0, 2); glowL.position.set(0, 1.5, 0); castle.add(glowL);
  // around the ring: a swan, a giant snowflake, a star, a reindeer, an arch, a forest of ice trees
  const spots = 7, R0 = 14;
  const at = i => { const a = i / spots * Math.PI * 2 + 0.25; return [Math.sin(a) * R0, Math.cos(a) * R0, a]; };
  // swan
  { const [x, z, a] = at(0), p = plinth(S, x, z); p.rotation.y = a + Math.PI / 2; const m = iceMat(0.9);
    add(p, new THREE.SphereGeometry(0.9, 32, 20), m, 0, 1.3, 0).scale.set(1, 0.65, 1.5);
    const neck = new THREE.CatmullRomCurve3([new V3(0, 1.6, 0.9), new V3(0, 2.5, 1.2), new V3(0, 3.2, 0.9), new V3(0, 3.2, 0.5)]);
    add(p, new THREE.TubeGeometry(neck, 30, 0.16, 12), m);
    add(p, new THREE.SphereGeometry(0.25, 16, 12), m, 0, 3.25, 0.55);
    const bk = add(p, new THREE.ConeGeometry(0.08, 0.35, 10), m, 0, 3.2, 0.25); bk.rotation.x = -Math.PI / 2 - 0.4;
    for (const s of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(0.6, 0.9, 1.4, 1.5); w.quadraticCurveTo(0.9, 0.4, 1.2, 0.1); w.closePath(); const wg = add(p, new THREE.ExtrudeGeometry(w, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }), m, s * 0.5, 1.3, -0.3); wg.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0); wg.scale.x = s > 0 ? 1 : -1; } }
  // snowflake
  { const [x, z, a] = at(1), p = plinth(S, x, z); p.rotation.y = a + Math.PI; const m = iceMat(0.5);
    const sh = new THREE.Shape(); for (let i = 0; i < 6; i++) { const b = i / 6 * Math.PI * 2; const pts = [[0.12, 0], [0.12, 1.6], [0.45, 2.1], [0.32, 2.2], [0.1, 1.95], [0.1, 2.5], [0, 2.6]]; for (const [px, py] of pts) { const c = Math.cos(b), s2 = Math.sin(b); (i === 0 && px === 0.12 && py === 0 ? sh.moveTo.bind(sh) : sh.lineTo.bind(sh))(px * c - py * s2, px * s2 + py * c); } for (const [px, py] of pts.slice().reverse()) { const c = Math.cos(b), s2 = Math.sin(b); sh.lineTo(-px * c - py * s2, -px * s2 + py * c); } }
    const flake = add(p, new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), m, 0, 2.3, 0); flake.scale.setScalar(0.65);
    ups.push(t => { flake.rotation.z = t * 0.08; }); }
  // a big star
  { const [x, z, a] = at(2), p = plinth(S, x, z); p.rotation.y = a + Math.PI; const m = iceMat(0.13);
    const st = add(p, starGeo(1.5, 0.65), m, 0, 2.6, 0); st.scale.z = 2.5;
    ups.push(t => { st.rotation.y = Math.sin(t * 0.2) * 0.6; }); }
  // reindeer, carved in ice
  { const [x, z, a] = at(3), p = plinth(S, x, z, 3); const m = iceMat(0.75);
    const rd = reindeer(p, { y: 0.5, rotY: a + Math.PI / 2, s: 1.3, ups, graze: false });
    rd.group.traverse(o => { if (o.isMesh) o.material = m; }); }
  // an arch the path runs under
  { const [x, z, a] = at(4), g = new THREE.Group(); g.position.set(Math.sin(a) * 9.75, 0, Math.cos(a) * 9.75); g.rotation.y = a + Math.PI / 2; S.add(g); const m = iceMat(0.35);
    const bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.45, 0.7), m, 26);
    for (let i = 0; i < 26; i++) { const th = i / 25 * Math.PI; m4set(bricks, i, new V3(Math.cos(th) * 2.4, Math.sin(th) * 2.9 + 0.25, 0), new THREE.Euler(0, 0, th - Math.PI / 2)); }
    bricks.castShadow = true; g.add(bricks); void x; void z; }
  // a little forest of ice trees
  { const [x, z] = at(5), p = plinth(S, x, z, 3.4); const m = iceMat(0.42);
    for (const [tx, tz, s] of [[-0.8, -0.6, 1.2], [0.8, -0.4, 0.95], [0, 0.8, 1.05]]) for (let k = 0; k < 3; k++) add(p, new THREE.ConeGeometry((0.8 - k * 0.2) * s, 1.1 * s, 16), m, tx, 0.5 + (0.55 + k * 0.6) * s, tz); }
  // a vase-like urn
  { const [x, z] = at(6), p = plinth(S, x, z); const m = iceMat(0.05);
    add(p, lathe([[0.001, 0], [0.6, 0.05], [0.7, 0.3], [0.4, 0.8], [0.35, 1.3], [0.7, 2.0], [0.9, 2.5], [0.85, 2.6], [0.001, 2.55]], 40), m, 0, 0.5, 0); }
  // coloured uplights under each sculpture
  const ups2 = [];
  for (let i = 0; i < spots; i++) { const [x, z] = at(i), L = new THREE.PointLight(0xffffff, 18, 0, 2); L.position.set(x * 0.88, 0.7, z * 0.88); S.add(L); ups2.push({ L, h: i / spots }); }
  ups.push(t => {
    for (const m of ICE) m.emissive.setHSL((m.userData.hue + t * 0.012) % 1, 0.5, 0.5);
    for (const u of ups2) u.L.color.setHSL((u.h + t * 0.015) % 1, 0.8, 0.6);
    glowL.color.setHSL((0.58 + t * 0.01) % 1, 0.7, 0.65);
  });
  // lanterns on posts around the ring, a string of lights between them
  const posts = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = Math.sin(a) * 11.4, z = Math.cos(a) * 11.4; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 8), MAT.darkWood); p.position.set(x, 0.8, z); S.add(p); posts.push(new V3(x, 1.58, z)); if (i % 2 === 0) lantern(S, new V3(x, 1.6, z), { scale: 2, light: i % 4 === 0, intensity: 3, ups, glowSize: 1 }); }
  for (let i = 0; i < 16; i++) lightString(S, [posts[i], posts[(i + 1) % 16]], { perSeg: 8, sag: 0.25, colors: PAL.cool, size: 0.04, intensity: 5, mode: 1 });
  slidingPenguin(S, ups, { a: new V3(-20, 0.02, 4), c: new V3(-10.4, 0.02, 3.2), b: new V3(-7, 0.02, 9.5), y: 0.02, chance: 0.4 });
  snowfall(S, { center: new V3(0, 8, 0), box: new V3(50, 22, 50), speed: 0.6, count: 4500 });
  skyEggs(sc, skyM, MOON, { santa: 0.45 });
  hideGnome(S, ups, [[3.2, 0.5, 2.6, 0.6], [-9.6, 0.02, -4, 1.2], [8.6, 0.02, 5.5, -0.6]], 1.4);
  void rr;
  return { title: 'The Ice Garden', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.55, 0.4, 0.85], dof: 0.3,
    grade: { tint: [0.96, 1.0, 1.06], sat: 1.1, con: 1.04 },
    amb: { wind: 0.4, bells: 0.5 },
    orbit: { target: new V3(0, 2.2, 0), radius: [20, 26], height: [3, 7], angle: [-1.2, 1.2], pan: [3, 0.8, 3] } };
}
