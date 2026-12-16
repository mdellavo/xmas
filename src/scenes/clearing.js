import * as THREE from 'three';
import { model } from '../assets.js';
import { V3, sstep } from '../core.js';
import { hideGnome } from '../eggs.js';
import { glow } from '../lights.js';
import { MAT } from '../materials.js';
import { C, PAL } from '../palette.js';
import { fire, snowfall } from '../particles.js';
import { reindeer, sleigh, snowman } from '../props/animals.js';
import { groundTrack, lantern } from '../props/buildings.js';
import { xmasTree } from '../props/decor.js';
import { shell, skyEggs } from './shell.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { fbm, reseed } from '../util/random.js';
import { owlPine, rudolph } from '../eggs/critters.js';

// ================================================================ SCENE — reindeer in the clearing
export function sceneReindeer() {
  reseed(133);
  const sc = shell({ fog: 0x081430, fogD: 0.012, moonDir: [0.3, 0.55, -0.7], moonI: 0.8, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.55, shadowExtent: 26,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 3, 8], [0x40ff90, 2.5, 8], [0xff40c0, 2, 3]] }, envI: 0.55 });
  const { S, camera, ups } = sc;
  const MOON = [0.3, 0.4, -0.85];
  const skyM = sky(S, { top: 0x010310, mid: 0x061436, hor: 0x18305c, moon: MOON, aurora: 1.0, aurA: C(.06, 1, .45), aurB: C(.75, .1, .85), glow: 0x08203a });
  const hFn = (x, z) => { const d = Math.hypot(x, z); return (fbm(x * 0.025 + 2, z * 0.025, 4) - 0.42) * 16 * sstep(d, 15, 60) + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.25; };
  terrain(S, 320, 240, hFn);
  mountains(S, { rIn: 200, rOut: 420, height: 100, seed: 29 });
  forest(S, { count: 700, rMin: 15, rMax: 130, hFn, avoid: (x, z) => x < -8 && Math.abs(z + 0.6 * x) < 4 });
  // the sleigh, the team and their tracks
  sleigh(S, { x: -2.2, y: hFn(-2.2, -0.5), z: -0.5, rotY: 0.75, ups });
  rudolph(reindeer(S, { x: 0.4, y: hFn(0.4, 1.9), z: 1.9, rotY: 0.75, s: 1, ups, harness: true, graze: false }), ups);
  owlPine(S, ups, camera, { x: -7.5, y: hFn(-7.5, -6.5), z: -6.5, rotY: 0.75, perch: 3.2 });
  for (const s2 of [-1, 1]) { const a = new V3(-1.55 + s2 * 0.4, 0.75, 0.6), b = new V3(0.15 + s2 * 0.25, 1.1, 1.6); const tr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.5).add(new V3(0, -0.1, 0)), b]), 10, 0.012, 5), new THREE.MeshStandardMaterial({ color: 0x3a1a0a, roughness: 0.7 })); S.add(tr); }
  reindeer(S, { x: 4.5, y: hFn(4.5, -4), z: -4, rotY: -2.2, s: 0.95, ups });
  reindeer(S, { x: -6, y: hFn(-6, 4.5), z: 4.5, rotY: 2.6, s: 1.05, ups });
  reindeer(S, { x: 7.5, y: hFn(7.5, 3.5), z: 3.5, rotY: -0.6, s: 0.9, ups });
  const trackPts = [new V3(-60, 0, 36), new V3(-35, 0, 21), new V3(-18, 0, 10.5), new V3(-8, 0, 4), new V3(-3.2, 0, 0.5)];
  groundTrack(S, trackPts, 1.25, TEX.sledTracks, hFn, { opacity: 0.55, period: 1.5 });
  groundTrack(S, [new V3(-1, 0, 2.5), new V3(2, 0, 0), new V3(4.5, 0, -3.4)], 0.5, TEX.footprints, hFn, { opacity: 0.4 });
  // fire pit (CC0 model) with a small fire, logs to sit on
  const fx = 3.2, fz = 3.4, fy = hFn(fx, fz);
  if (!model(S, 'stone_fire_pit', { pos: [fx, fy + 0.12, fz] })) for (let i = 0; i < 10; i++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), MAT.stone); const a = i / 10 * Math.PI * 2; st.position.set(fx + Math.cos(a) * 0.75, fy + 0.05, fz + Math.sin(a) * 0.75); S.add(st); }
  for (let i = 0; i < 4; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.9, 8), MAT.bark); const a = i / 4 * Math.PI * 2; lg.position.set(fx + Math.cos(a) * 0.2, fy + 0.25, fz + Math.sin(a) * 0.2); lg.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); S.add(lg); }
  fire(S, new V3(fx, fy + 0.15, fz), { scale: 0.7, intensity: 26, ups });
  for (const a of [0.4, 2.2]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.8, 12), MAT.log); b.rotation.z = Math.PI / 2; b.rotation.y = a; b.position.set(fx + Math.sin(a) * 2.0, fy + 0.2, fz + Math.cos(a) * 2.0); b.castShadow = true; S.add(b); }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.8, 8), MAT.darkWood); post.position.set(-4.5, hFn(-4.5, -3) + 0.9, -3); S.add(post);
  lantern(S, new V3(-4.5, hFn(-4.5, -3) + 1.8, -3), { scale: 2.4, light: true, intensity: 3, ups });
  xmasTree(S, { x: -9, z: -9, y: hFn(-9, -9) - 0.1, height: 5, radius: 1.9, snow: 0.6, nBulbs: 380, nOrn: 0, colors: PAL.gold, bulbSize: 0.05, star: true, ups, lights: 1, lightI: 7, seed: 131 });
  // easter egg: an owl watching from the trees
  const owl = new THREE.Group(); owl.position.set(-11.5, hFn(-11.5, -4) + 4.6, -4); S.add(owl);
  const eyes = [-1, 1].map(s2 => { const e = glow(owl, new V3(s2 * 0.07, 0, 0), 0xffd040, 0.22, 1.2); return e; });
  const ob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.9 })); ob.scale.set(1, 1.4, 0.9); ob.position.y = -0.15; owl.add(ob);
  ups.push(t => { const blink = Math.sin(t * 0.7) > 0.985 ? 0 : 1; eyes.forEach(e => e.visible = !!blink); owl.rotation.y = Math.sin(t * 0.25) * 0.6 + 0.8; });
  snowman(S, 6.5, hFn(6.5, -2), -2, -2.0, 0.9);
  snowfall(S, { center: new V3(0, 8, 0), box: new V3(50, 22, 50), speed: 0.6, count: 4500, size: [0.016, 0.042] });
  skyEggs(sc, skyM, MOON, { santa: 0.55 });
  hideGnome(S, ups, [[3.2, hFn(3.2, 3.6), 3.6, 0.7], [-2.6, hFn(-2.6, 2.8), 2.8, 0.2], [-4.5, hFn(-4.5, -1.2), -1.2, 1.0]], 1.3);
  return { title: 'Reindeer in the Clearing', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.45, 0.35, 0.95], dof: 0.4,
    amb: { wind: 0.45, fire: 0.45, bells: 0.9 },
    orbit: { target: new V3(0.5, 1.3, 0.5), radius: [9.5, 13], height: [1.9, 3.4], angle: [-0.2, 1.6], pan: [2, 0.4, 2] } };
}
