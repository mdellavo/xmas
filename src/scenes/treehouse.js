import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3 } from '../core.js';
import { owlPine } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { blowHat, snowballs } from '../eggs/mischief.js';
import { lightShaft } from '../fx/atmosphere.js';
import { flicker, glow, lightString } from '../lights.js';
import { MAT, windowMat } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { snowman } from '../props/animals.js';
import { lantern, slab } from '../props/buildings.js';
import { lamp } from '../props/decor.js';
import { lathe } from '../props/people.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { fbm, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// a big bare oak: tapering trunk, limbs that fork twice, snow lying along the tops of the branches
function oak(S, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); S.add(g);
  const bark = MAT.bark || MAT.darkWood, branches = [];
  const trunk = new THREE.Mesh(lathe([[1.5, 0], [1.1, 0.6], [0.95, 2], [0.85, 5], [0.7, 8], [0.5, 10.5], [0.001, 11]], 18), bark); trunk.castShadow = true; g.add(trunk);
  const limb = (p0, dir, len, r, depth) => {
    const pts = [p0.clone()]; let p = p0.clone(), d = dir.clone();
    for (let i = 1; i <= 4; i++) { d.add(new V3(rr(-0.25, 0.25), rr(-0.05, 0.2), rr(-0.25, 0.25))).normalize(); p = p.clone().addScaledVector(d, len / 4); pts.push(p); }
    const c = new THREE.CatmullRomCurve3(pts), m = new THREE.Mesh(new THREE.TubeGeometry(c, 12, r, 7), bark); m.castShadow = true; g.add(m);
    const sn = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => q.clone().add(new V3(0, r * 0.75, 0)))), 12, r * 0.6, 6), MAT.snow); sn.scale.y = 0.6; sn.position.y = r * 0.3; g.add(sn);
    branches.push(c);
    if (depth > 0) for (let k = 0; k < 2 + (depth > 1 ? 1 : 0); k++) { const t = rr(0.45, 0.9), q = c.getPointAt(t), nd = c.getTangentAt(t).add(new V3(rr(-0.8, 0.8), rr(0, 0.5), rr(-0.8, 0.8))).normalize(); limb(q, nd, len * rr(0.5, 0.7), r * 0.55, depth - 1); }
  };
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rr(-0.3, 0.3), h = rr(4.5, 9.5); limb(new V3(Math.cos(a) * 0.5, h, Math.sin(a) * 0.5), new V3(Math.cos(a), rr(0.25, 0.7), Math.sin(a)).normalize(), rr(4.5, 7), 0.32 - h * 0.015, 2); }
  return { g, branches };
}

// ================================================================ SCENE — the treehouse
export function sceneTreehouse() {
  reseed(321);
  const sc = shell({ fog: 0x0c1430, fogD: 0.013, moonDir: [-0.5, 0.6, -0.5], moonI: 0.8, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 22,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 4, 10], [0xff2020, 2, 3], [0x20ff60, 2, 3]] }, envI: 0.55 });
  const { S, camera, ups } = sc;
  const MOON = [-0.45, 0.42, -0.8];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.35, glow: 0x0a1a30 });
  const hFn = (x, z) => (fbm(x * 0.03 + 9, z * 0.03, 4) - 0.5) * 4 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 8, 40) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.15;
  terrain(S, 260, 180, hFn);
  mountains(S, { rIn: 180, rOut: 380, height: 90, seed: 151 });
  forest(S, { count: 520, rMin: 16, rMax: 140, hFn });
  const { branches } = oak(S, 0, hFn(0, 0) - 0.2, 0);
  // the platform and the hut on it
  const PY = 5.2, P = new THREE.Group(); P.position.set(0, PY, 0); S.add(P);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.2, 10), MAT.planks); deck.castShadow = deck.receiveShadow = true; P.add(deck);
  const dsn = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.08, 10), MAT.snow); dsn.position.y = 0.13; P.add(dsn);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 6), MAT.darkWood); b.position.set(Math.cos(a) * 1.7, -1.4, Math.sin(a) * 1.7); b.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); P.add(b); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.3) continue; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 5), MAT.darkWood); p.position.set(Math.cos(a) * 3.45, 0.55, Math.sin(a) * 3.45); P.add(p); }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.05, 5, 40), MAT.darkWood); rail.rotation.x = Math.PI / 2; rail.position.y = 1.0; P.add(rail);
  const hut = new THREE.Group(); hut.position.set(-0.4, 0.1, -0.9); hut.rotation.y = 0.35; P.add(hut);
  const HW = 3.0, HD = 2.4, HH = 2.0;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(HW, HH, HD), MAT.boards); walls.position.y = HH / 2; walls.castShadow = true; hut.add(walls);
  for (const s of [-1, 1]) {
    slab(hut, new V3(0, HH + 1.3, 0), new V3(s * (HW / 2 + 0.4), HH - 0.1, 0), HD + 0.5, 0.12, MAT.shingle);
    slab(hut, new V3(0, HH + 1.36, 0), new V3(s * (HW / 2 + 0.35), HH, 0), HD + 0.4, 0.22, MAT.snow, 0.15);
  }
  const gab = new THREE.Shape(); gab.moveTo(-HW / 2, 0); gab.lineTo(HW / 2, 0); gab.lineTo(0, 1.3); gab.closePath();
  for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gab), MAT.boards); gm.position.set(0, HH, s * HD / 2); if (s < 0) gm.rotation.y = Math.PI; hut.add(gm); }
  // lit windows with a blanket fort glowing inside, and a round window in the gable
  const inside = new THREE.Group(); inside.position.set(0, 0, 0); hut.add(inside);
  const wm = windowMat(0.71); wm.uniforms.uI.value = 1.6;
  for (const x of [-0.75, 0.75]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.6), wm); w.position.set(x, 1.15, HD / 2 + 0.01); hut.add(w); const f = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.06), MAT.darkWood); f.position.set(x, 1.15, HD / 2 - 0.02); f.scale.set(1, 1, 1); hut.add(f); }
  const fortCols = [0xc02a2a, 0x2a6aa0, 0xe0b030];
  fortCols.forEach((c, i) => { const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55 })); cl.position.set(-0.9 + i * 0.6, 0.95, HD / 2 + 0.02); cl.rotation.z = (i - 1) * 0.35; hut.add(cl); });
  const door = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.6, 0.08, 2, 0.03), MAT.darkWood); door.position.set(HW / 2 + 0.01, 0.8, 0.2); door.rotation.y = Math.PI / 2; hut.add(door);
  const rw = new THREE.Mesh(new THREE.CircleGeometry(0.25, 20), wm); rw.position.set(0, HH + 0.5, HD / 2 + 0.01); hut.add(rw);
  const inL = new THREE.PointLight(0xffa860, 8, 0, 2); inL.position.set(0, 1.2, HD / 2 + 0.6); hut.add(inL); flicker(ups, inL, 8, 0.08, 0.5);
  // torch beams waving out of the windows
  const beams = [-0.75, 0.75].map((x, i) => { const g = new THREE.Group(); g.position.set(x, 1.2, HD / 2); hut.add(g); lightShaft(g, { pos: new V3(), dir: new V3(0, 0, 1), length: 14, r0: 0.08, r1: 1.4, color: 0xfff0c8, intensity: 0.1, dust: 1.4 }); g.userData.ph = i * 2.3; return g; });
  ups.push((t, dt, s2) => { const tt = s2 ? s2.t : t; beams.forEach((b, i) => { const on = Math.sin(tt * 0.3 + b.userData.ph) > -0.2; b.visible = on; b.rotation.set(-0.25 + Math.sin(tt * 0.7 + i) * 0.25, Math.sin(tt * 0.45 + i * 2) * 0.6, 0); }); });
  // rope ladder hanging to the snow, swaying a little
  const lad = new THREE.Group(); lad.position.set(0, PY, 3.4); S.add(lad);
  const ropeM = new THREE.MeshStandardMaterial({ color: 0x9a8a6a, roughness: 0.95 });
  for (const s of [-0.3, 0.3]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, PY, 5), ropeM); r.position.set(s, -PY / 2, 0); lad.add(r); }
  for (let i = 1; i < 12; i++) { const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.66, 6), MAT.planks); rg.rotation.z = Math.PI / 2; rg.position.y = -i * PY / 12; lad.add(rg); }
  ups.push(t => { lad.rotation.x = Math.sin(t * 0.6) * 0.03; lad.rotation.z = Math.sin(t * 0.45 + 1) * 0.02; });
  // fairy lights along the branches and round the rail
  branches.slice(0, 14).forEach((c, i) => { if (i % 2) return; const pts = c.getSpacedPoints(6).map(p => p.clone().add(new V3(0, -0.08, 0))).map(p => p.add(new V3(0, hFn(0, 0) - 0.2, 0))); lightString(S, pts, { perSeg: 6, sag: 0.1, colors: i % 4 ? PAL.warm : PAL.multi, size: 0.04, intensity: 5, wire: false }); });
  const railPts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; railPts.push(new V3(Math.cos(a) * 3.45, PY + 1.0, Math.sin(a) * 3.45)); }
  lightString(S, railPts, { perSeg: 4, sag: 0.1, colors: PAL.multi, size: 0.05, intensity: 5, wire: false });
  lantern(S, new V3(1.4, PY + 0.12, 1.9), { scale: 2, light: true, intensity: 3, ups });
  // below: a snowman, a path, the house the kids came from
  const sm = snowman(S, 4.5, hFn(4.5, 5), 5, -0.8, 0.9); blowHat(sm, ups, { chance: 0.3 });
  snowballs(S, ups, camera, [{ c: new V3(4.5, hFn(4.5, 5) + 1.1, 5), r: 0.5 }, { p: new V3(0.01, PY + 1.4, 0.24), n: new V3(Math.sin(0.35), 0, Math.cos(0.35)) }], { every: [20, 34] });
  for (const [x, z] of [[-6, 8], [6, 12]]) lamp(S, x, z, hFn(x, z), { height: 3.2, light: true, intensity: 10, ups, glowSize: 2 });
  glow(S, new V3(0, PY + 1.2, 0), 0xffa050, 6, 0.08);
  owlPine(S, ups, camera, { x: -9, y: hFn(-9, -6), z: -6, rotY: 0.7, perch: 3.2, scale: 0.8 });
  snowfall(S, { center: new V3(0, 8, 2), box: new V3(50, 22, 50), speed: 0.6, count: 5000 });
  skyEggs(sc, skyM, MOON, { santa: 0.5 });
  hideGnome(S, ups, [[1.2, hFn(1.2, 1.6), 1.6, 0.6], [2.2, PY + 0.17, -2.2, 0], [-1.6, hFn(-1.6, -1.5), -1.5, 2.4]], 1.2);
  return { title: 'The Treehouse', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.5, 0.4, 0.9], dof: 0.3,
    grade: { tint: [1.0, 0.98, 1.03], sat: 1.05, con: 1.04 },
    amb: { wind: 0.45, bells: 0.3 },
    orbit: { target: new V3(0, PY + 0.8, 0), radius: [11, 15], height: [3, 7.5], angle: [-0.7, 0.8], pan: [1.5, 1.5, 1.5] } };
}
