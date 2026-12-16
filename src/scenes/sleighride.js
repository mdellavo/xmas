import * as THREE from 'three';
import { V3 } from '../core.js';
import { owlPine } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { breath } from '../fx/atmosphere.js';
import { glow } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { cpuSmoke, snowfall } from '../particles.js';
import { reindeer, sleigh } from '../props/animals.js';
import { groundTrack, house, lantern } from '../props/buildings.js';
import { xmasTree } from '../props/decor.js';
import { figure } from '../props/people.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, fbm, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// a horse: the reindeer body without antlers, recoloured bay with a dark mane, legs that trot
function horse(S, ups) {
  const d = reindeer(S, { s: 1.35, ups, graze: false, harness: true });
  const coat = new THREE.MeshPhysicalMaterial({ color: 0x4a2a18, roughness: 0.6, sheen: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: 0x140c08, roughness: 0.7 }), pale = new THREE.MeshPhysicalMaterial({ color: 0x5a3420, roughness: 0.6 });
  d.group.traverse(o => {
    if (!o.isMesh) return;
    if (o.geometry.type === 'TubeGeometry') { o.visible = false; return; }        // antlers
    const c = o.material.color ? o.material.color.getHex() : 0;
    if (o.material === MAT.red || o.material === MAT.gold) return;
    o.material = c > 0x808080 ? pale : (o.material.color && o.material.color.r < 0.12 ? dark : coat);
  });
  const neck = d.group.children.find(o => o.isGroup && Math.abs(o.position.z - 0.62) < 0.01);
  if (neck) { const mane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.16), dark); mane.position.set(0, 0.28, -0.02); mane.rotation.x = 0.5; neck.add(mane); }
  const hips = d.group.children.filter(o => o.isGroup && Math.abs(o.position.y - 1.0) < 0.01);
  return { g: d.group, hips, neck };
}

// ================================================================ SCENE — a sleigh ride through the forest
export function sceneSleighRide() {
  reseed(332);
  const sc = shell({ fog: 0x0c1430, fogD: 0.014, moonDir: [0.3, 0.6, -0.7], moonI: 0.8, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 18,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 4, 10], [0xff2020, 2, 3]] }, envI: 0.55 });
  const { S, camera, ups } = sc;
  const MOON = [0.3, 0.38, -0.85];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.45, glow: 0x0a1a30 });
  // a winding loop of road through the woods
  const ctrl = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 85 + Math.sin(a * 3 + 1) * 18 + Math.sin(a * 5) * 8; ctrl.push(new V3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const road = new THREE.CatmullRomCurve3(ctrl, true), LEN = road.getLength(), rp = road.getSpacedPoints(600);
  const roadD = (x, z) => { let m = 1e9; for (let i = 0; i < rp.length; i += 3) { const dx = rp[i].x - x, dz = rp[i].z - z, d = dx * dx + dz * dz; if (d < m) m = d; } return Math.sqrt(m); };
  const base = (x, z) => (fbm(x * 0.012 + 3, z * 0.012, 4) - 0.5) * 14;
  const hFn = (x, z) => base(x, z) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.15;
  terrain(S, 480, 260, hFn);
  mountains(S, { rIn: 260, rOut: 480, height: 110, seed: 161 });
  forest(S, { count: 1500, rMin: 0, rMax: 200, hFn, avoid: (x, z) => roadD(x, z) < 5.5, scale: [0.7, 1.4] });
  groundTrack(S, rp.filter((p, i) => i % 2 === 0), 2.6, TEX.sledTracks, hFn, { opacity: 0.4, period: 2 });
  // lanterns on posts along the road, and a cottage in a clearing on the way
  for (let i = 0; i < 40; i++) {
    const u = i / 40, p = road.getPointAt(u), t = road.getTangentAt(u), side = i % 2 ? 1 : -1, x = p.x - t.z * 3.6 * side, z = p.z + t.x * 3.6 * side;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 6), MAT.darkWood); post.position.set(x, hFn(x, z) + 0.8, z); S.add(post);
    lantern(S, new V3(x, hFn(x, z) + 1.6, z), { scale: 2, light: i % 4 === 0, intensity: 5, ups, glowSize: 1.2 });
  }
  { const p = road.getPointAt(0.3), t = road.getTangentAt(0.3), x = p.x - t.z * 14, z = p.z + t.x * 14;
    house(S, { x, z, rotY: Math.atan2(-t.z, t.x) + Math.PI / 2, w: 6, d: 6, h: 3.6, roofH: 2.6, wall: 0x8c2a1e, ups, colors: PAL.multi, y: hFn(x, z) - 0.2 });
    xmasTree(S, { x: x + t.x * 6, z: z + t.z * 6, y: hFn(x + t.x * 6, z + t.z * 6), height: 4, radius: 1.5, snow: 0.6, nBulbs: 320, nOrn: 0, colors: PAL.multi, bulbSize: 0.05, ups, lights: 1, lightI: 8, seed: 331 }); }
  // the sleigh, its two passengers under a blanket, the horse out front on shafts
  const rig = new THREE.Group(); S.add(rig);
  const sl = sleigh(rig, { ups }); sl.position.z = -1.4;
  const riders = [[-0.27, 0xb01818, 0xf0e8d8], [0.27, 0x1d3a5a, 0xb01818]].map(([x, coat, hat]) => {
    const f = figure(rig, { coat, hat, scarf: 0xe8d8b0, trousers: 0x1a1a24, skates: false, scale: 0.95 });
    f.g.position.set(x, 0.62, -1.95); for (const sd of [-1, 1]) { f.legs[sd].hip.rotation.x = -1.4; f.legs[sd].kn.rotation.x = 1.3; }
    f.pelvis.position.y = 0.1; breath(f.head, ups, { every: 3.4 + R(), size: 0.18 }); return f;
  });
  const hr = horse(rig, ups); hr.g.position.set(0, 0, 2.6);
  for (const s of [-1, 1]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.0, 6), MAT.darkWood); sh.rotation.x = Math.PI / 2 - 0.12; sh.position.set(s * 0.45, 1.0, 1.0); rig.add(sh); }
  const bellsG = new THREE.Group(); hr.g.add(bellsG);
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), MAT.gold); b.position.set(Math.sin(i - 2) * 0.33, 1.4 - Math.abs(i - 2) * 0.06, 0.45 + Math.cos(i - 2) * 0.03); bellsG.add(b); }
  glow(rig, new V3(0.62, 1.0, -0.45), 0xffb060, 1.4, 0.5);
  // ride along the road
  const P = new V3(), T = new V3(), follow = { p: new V3(), a: 0 }; let d0 = R() * LEN;
  ups.push((t, dt) => {
    d0 += dt * 4.2; const u = (d0 / LEN) % 1;
    road.getPointAt(u, P); road.getTangentAt(u, T);
    const y = hFn(P.x, P.z), ahead = road.getPointAt((u + 2.5 / LEN) % 1), ya = hFn(ahead.x, ahead.z);
    rig.position.set(P.x, y, P.z); rig.rotation.set(0, Math.atan2(T.x, T.z), 0); rig.rotateX(-Math.atan2(ya - y, 2.5) * 0.8);
    rig.position.y += Math.abs(Math.sin(t * 4.2)) * 0.03;
    const w = t * 7.5;
    hr.hips.forEach((h, i) => { const ph = (i === 0 || i === 3) ? 0 : Math.PI; h.rotation.x = Math.sin(w + ph) * 0.45; const kn = h.children.find(o => o.isGroup); if (kn) kn.rotation.x = Math.max(0, Math.sin(w + ph + 1.2)) * 1.0; });
    hr.g.position.y = Math.abs(Math.sin(w)) * 0.06; if (hr.neck) hr.neck.rotation.x = 0.1 + Math.sin(w) * 0.06;
    bellsG.rotation.z = Math.sin(w * 2) * 0.05;
    riders.forEach((f, i) => { f.head.rotation.y = Math.sin(t * 0.3 + i * 2) * 0.4; f.torso.rotation.z = Math.sin(t * 4.2 + i) * 0.03; f.arms[i ? 1 : -1].sh.rotation.set(-0.6, 0, (i ? 1 : -1) * 0.3); f.arms[i ? -1 : 1].sh.rotation.set(-0.5, 0, (i ? -1 : 1) * 0.5); });
    follow.p.copy(rig.position); follow.a = rig.rotation.y;
  });
  // snow thrown up behind the runners
  const E = new V3();
  for (const s of [-1, 1]) cpuSmoke(S, ups, e => { rig.localToWorld(E.set(s * 0.5, 0.1, -2.6)); e.copy(E); }, { count: 120, every: 0.03, life: 1.4, size: 0.5, color: 0xe8eef8, opacity: 0.4, rise: 0.6, spread: 0.6 });
  cpuSmoke(S, ups, e => { hr.g.localToWorld(E.set(0, 0.1, 0)); e.copy(E); }, { count: 80, every: 0.05, life: 1.2, size: 0.6, color: 0xe8eef8, opacity: 0.3, rise: 0.5, spread: 0.7 });
  owlPine(S, ups, camera, (() => { const p = road.getPointAt(0.62), t = road.getTangentAt(0.62); const x = p.x + t.z * 6.5, z = p.z - t.x * 6.5; return { x, y: hFn(x, z), z, rotY: Math.atan2(-t.z, t.x), perch: 3.2, scale: 0.85 }; })());
  snowfall(S, { center: new V3(0, 8, 0), box: new V3(40, 22, 40), speed: 0.7, count: 4500, follow: true });
  skyEggs(sc, skyM, MOON, { santa: 0.55 });
  hideGnome(S, ups, [0.1, 0.45, 0.8].map(u => { const p = road.getPointAt(u), t = road.getTangentAt(u), x = p.x + t.z * 4.6, z = p.z - t.x * 4.6; return [x, hFn(x, z), z, rr(0, 6)]; }), 1.3);
  return { title: 'Sleigh Ride', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.48, 0.4, 0.92], dof: 0.3,
    grade: { tint: [1.0, 0.98, 1.03], sat: 1.05, con: 1.04 },
    amb: { wind: 0.4, bells: 1.0 },
    orbit: { follow: () => follow, relHeight: true, target: new V3(0, 1.6, 0.4), radius: [6.5, 9], height: [2.2, 3.6], angle: [-2.6, -1.2], pan: [0.6, 0.3, 0.8] } };
}
