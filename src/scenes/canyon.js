import * as THREE from 'three';
import { Col, V3 } from '../core.js';
import { owlPine } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { lightShaft } from '../fx/atmosphere.js';
import { reflectiveWater } from '../fx/water.js';
import { catenary, glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { lantern, m4set } from '../props/buildings.js';
import { sky } from '../sky.js';
import { forest, terrain } from '../terrain.js';
import { fbm, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// glassy blue ice lit from within
const iceMat = (emissive = 0x2a70c0, k = 0.5) => new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.15, transmission: 0.7, thickness: 1.2, ior: 1.31,
  attenuationColor: new Col(0x6fb0ff), attenuationDistance: 2, emissive, emissiveIntensity: k, clearcoat: 1, clearcoatRoughness: 0.2, envMapIntensity: 1.4 });

// ================================================================ SCENE — the frozen waterfall
export function sceneCanyon() {
  reseed(255);
  const FOG = 0x0a1430;
  const sc = shell({ fog: FOG, fogD: 0.014, moonDir: [0.2, 0.8, 0.4], moonI: 0.55, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101828, hemiI: 0.55, shadowExtent: 30,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x10203a, blobs: [[0x60b0ff, 5, 12], [0xffa040, 3, 4]] }, envI: 0.8 });
  const { S, camera, ups } = sc;
  const MOON = [0.25, 0.55, -0.8];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.4, glow: 0x0a1a30 });
  // a narrow gorge running along z, cliffs on both sides, the fall at its head (z = -24)
  const wall = z => 7 + 2.5 * Math.sin(z * 0.11) + 1.5 * Math.sin(z * 0.27 + 1);
  const hFn = (x, z) => {
    const w = wall(z), d = Math.abs(x) - w, head = -z - 24;
    let h = d > 0 ? Math.min(26, d * 3.2) + fbm(x * 0.15, z * 0.15, 3) * 5 : -1.2 + (fbm(x * 0.3, z * 0.3, 2) - 0.5) * 0.4;
    if (head > 0) h = Math.max(h, Math.min(26, head * 4) + fbm(x * 0.2, z * 0.2, 3) * 4);
    return h + (d > -1.6 && d < 0 ? (d + 1.6) * 0.6 : 0);
  };
  terrain(S, 220, 260, hFn);
  // dark rock showing through on the steep faces
  const rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x3a3a46, roughness: 0.85 }), 160);
  for (let i = 0; i < 160; i++) {
    const side = i % 2 ? 1 : -1, z = rr(-26, 2), x = side * (wall(z) + rr(2, 7)), y = hFn(x, z) * rr(0.6, 0.95), s = rr(1, 2.6);
    m4set(rk, i, new V3(x, y, z), new THREE.Euler(rr(0, 3), rr(0, 3), rr(0, 3)), new V3(s, s * rr(0.6, 1.4), s * rr(0.8, 1.2)));
  }
  rk.castShadow = rk.receiveShadow = true; S.add(rk);
  forest(S, { count: 300, rMin: 12, rMax: 120, hFn, avoid: (x, z) => hFn(x, z) < 18, scale: [0.7, 1.2] });
  // the frozen pool at the foot of the fall
  reflectiveWater(S, new THREE.CircleGeometry(80, 64), { y: -0.75, fog: FOG, fogD: 0.012, waves: 0.15, frozen: 1, tint: 0xa0c0e8 });
  // the fall: a curtain of ice columns pouring over the lip, lit blue from behind
  const fallG = new THREE.Group(); fallG.position.set(0, 0, -24.5); S.add(fallG);
  const fm = iceMat(0x2a6ab8, 0.6), N = 70;
  const col = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.6, 1, 10, 6), fm, N);
  for (let i = 0; i < N; i++) {
    const x = rr(-5.5, 5.5), h = 17 - Math.pow(Math.abs(x) / 5.5, 2) * 5 + rr(-1.5, 1), r = rr(0.25, 0.75) * (1 - Math.abs(x) / 9);
    m4set(col, i, new V3(x, h / 2 - 0.9, rr(-0.6, 0.8)), new THREE.Euler(rr(-0.05, 0.05), rr(0, 3), rr(-0.04, 0.04)), new V3(r, h, r));
  }
  fallG.add(col);
  const icicles = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7).rotateX(Math.PI), fm, 160);
  for (let i = 0; i < 160; i++) {
    const side = i < 100 ? 0 : (i % 2 ? 1 : -1), z = side ? rr(-20, 12) : -24 + rr(-0.3, 1.2), x = side ? side * (wall(z) + 0.2) : rr(-7, 7);
    const top = side ? Math.min(hFn(x + side * 1.5, z), 9) : 16.5 - Math.pow(Math.abs(x) / 7, 2) * 5, l = rr(0.6, 3.2), r = rr(0.06, 0.2);
    m4set(icicles, i, new V3(x, top - l / 2, z), new THREE.Euler(0, 0, 0), new V3(r, l, r));
  }
  S.add(icicles);
  const back = new THREE.PointLight(0x4a9aff, 60, 0, 2); back.position.set(0, 7, -27); S.add(back);
  const fl = new THREE.PointLight(0x80c0ff, 30, 0, 2); fl.position.set(0, 3, -19); S.add(fl);
  glow(S, new V3(0, 7, -24), 0x4a90ff, 16, 0.15);
  ups.push(t => { fm.emissiveIntensity = 0.5 + 0.12 * Math.sin(t * 0.4); back.intensity = 60 + 10 * Math.sin(t * 0.33); });
  lightShaft(S, { pos: new V3(0, 16, -20), dir: new V3(0, -1, 0.35), length: 18, r0: 1.5, r1: 7, color: 0xa0c8ff, intensity: 0.06, dust: 0.8 });
  // a rope bridge across the gorge, lanterns along its handrail
  const BZ = -8, by = 11, bw0 = wall(BZ) + 1.5;
  const L0 = new V3(-bw0, by, BZ), L1 = new V3(bw0, by, BZ), deck = catenary(L0, L1, 1.6, 30);
  const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.06, 1.3), MAT.planks, deck.length);
  deck.forEach((p, i) => m4set(planks, i, p, new THREE.Euler(0, 0, i < deck.length - 1 ? Math.atan2(deck[i + 1].y - p.y, deck[i + 1].x - p.x) : 0)));
  planks.castShadow = true; S.add(planks);
  for (const s of [-1, 1]) {
    const rail = deck.map(p => p.clone().add(new V3(0, 1.0, s * 0.65)));
    S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 60, 0.025, 5), MAT.darkWood));
    lightString(S, rail.filter((p, i) => i % 3 === 0).map(p => p.clone().add(new V3(0, -0.05, 0))), { perSeg: 5, sag: 0.08, colors: PAL.warm, size: 0.05, intensity: 6 });
    for (let i = 3; i < deck.length - 2; i += 6) lantern(S, rail[i].clone().add(new V3(0, -0.15, 0)), { scale: 1.6, light: i % 12 === 3 && s > 0, intensity: 5, ups, glowSize: 1.1 });
    for (const end of [L0, L1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.4, 8), MAT.darkWood); post.position.copy(end).add(new V3(0, 0.4, s * 0.65)); S.add(post); }
  }
  owlPine(S, ups, camera, { x: wall(6) + 4, y: hFn(wall(6) + 4, 6), z: 6, rotY: -1.4, perch: 3.4, scale: 0.85 });
  snowfall(S, { center: new V3(0, 10, -6), box: new V3(30, 24, 50), speed: 0.55, count: 3500 });
  skyEggs(sc, skyM, MOON, { santa: 0.35 });
  hideGnome(S, ups, [[wall(-14) - 1.2, hFn(wall(-14) - 1.2, -14), -14, -1.2], [-wall(-2) + 1.4, hFn(-wall(-2) + 1.4, -2), -2, 1.2], [3, -0.75, -21.5, 0]], 1.3);
  return { title: 'The Frozen Falls', ground: (x, z) => Math.max(hFn(x, z), -0.75), S, camera, ups, exposure: 1.05, bloom: [0.5, 0.4, 0.9], dof: 0.3,
    grade: { tint: [0.94, 1.0, 1.08], sat: 1.05, con: 1.05 },
    amb: { wind: 0.5 },
    orbit: { target: new V3(0, 7, -18), radius: [16, 21], height: [3, 7.5], angle: [-0.12, 0.12], pan: [1, 1.5, 1.5] } };
}
