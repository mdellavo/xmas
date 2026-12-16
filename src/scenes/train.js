import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3, lerp, sstep } from '../core.js';
import { hideGnome } from '../eggs.js';
import { bulbs, glow, lightString } from '../lights.js';
import { MAT, windowMat } from '../materials.js';
import { PAL } from '../palette.js';
import { cpuSmoke, snowfall } from '../particles.js';
import { snowman } from '../props/animals.js';
import { house, prism, ribbon } from '../props/buildings.js';
import { lamp, wreath, xmasTree } from '../props/decor.js';
import { shell, skyEggs } from './shell.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, easeIO, fbm, reseed } from '../util/random.js';

// ================================================================ SCENE — the night train
export function sceneTrain() {
  reseed(66);
  const sc = shell({ fog: 0x0b1432, fogD: 0.0065, moonDir: [0.4, 0.5, -0.7], moonI: 1.2, moonCol: 0x9ab0ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 90,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x202838, blobs: [[0xffa040, 3, 8], [0xff2020, 2, 3], [0x20ff60, 2, 3]] }, envI: 0.5 });
  const { S, camera, ups } = sc;
  const MOON = [0.4, 0.38, -0.82];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.5, glow: 0x0a1a30 });
  const trackR = a => 70 + 9 * Math.sin(3 * a);
  const tdist = (x, z) => Math.hypot(x, z) - trackR(Math.atan2(z, x));
  const hFn = (x, z) => { const d = tdist(x, z), ad = Math.abs(d); const hills = (fbm(x * 0.011 + 4, z * 0.011, 5) - 0.32) * 70 * sstep(ad, 12, 90) + (fbm(x * 0.3, z * 0.3, 2) - 0.5) * 0.3; return lerp(0.3, hills, sstep(ad, 3.5, 16)); };
  terrain(S, 520, 320, hFn);
  mountains(S, { rIn: 270, rOut: 480, height: 130, seed: 5 });
  forest(S, { count: 1100, rMin: 0, rMax: 240, hFn, avoid: (x, z) => { const d = tdist(x, z); return d > -9 && d < 30; }, near: (x, z) => Math.abs(tdist(x, z)) < 45 });
  // track
  const pts = []; for (let i = 0; i < 480; i++) { const a = i / 480 * Math.PI * 2, r = trackR(a); pts.push(new V3(Math.cos(a) * r, 0.5, Math.sin(a) * r)); }
  const curve = new THREE.CatmullRomCurve3(pts, true), L = curve.getLength(), NS = 900;
  const bed = new THREE.Mesh(ribbon(curve, NS, 0, 3.6, 0.42), new THREE.MeshStandardMaterial({ color: 0x5a6070, roughness: 1, map: TEX.noise })); bed.receiveShadow = true; S.add(bed);
  for (const o of [-0.72, 0.72]) { const rail = new THREE.Mesh(ribbon(curve, NS * 2, o, 0.09, 0.66), new THREE.MeshStandardMaterial({ color: 0x8890a0, metalness: 0.95, roughness: 0.25 })); S.add(rail); }
  const nSl = Math.floor(L / 0.7), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.14, 0.24), MAT.darkWood, nSl), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < nSl; i++) { const t = i / nSl, p = curve.getPointAt(t), tg = curve.getTangentAt(t); q.setFromAxisAngle(new V3(0, 1, 0), Math.atan2(tg.x, tg.z)); m4.compose(new V3(p.x, 0.52, p.z), q, new V3(1, 1, 1)); sl.setMatrixAt(i, m4); }
  sl.receiveShadow = true; S.add(sl);
  const snowBed = new THREE.Mesh(ribbon(curve, NS, 0, 1.2, 0.6), MAT.snow); S.add(snowBed);
  for (const s of [-1, 1]) { const sh = new THREE.Mesh(ribbon(curve, NS, s * 2.4, 1.6, 0.5), MAT.snow); S.add(sh); }
  // telegraph poles with festive light strings along the line
  const poleTops = []; const NP = Math.floor(L / 34);
  for (let i = 0; i < NP; i++) {
    const t = i / NP, p = curve.getPointAt(t), tg = curve.getTangentAt(t), nx = tg.z, nz = -tg.x, l = Math.hypot(nx, nz);
    const x = p.x + nx / l * 4.2, z = p.z + nz / l * 4.2, y = hFn(x, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6, 8), MAT.log); pole.position.set(x, y + 3, z); pole.castShadow = true; S.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), MAT.log); arm.position.set(x, y + 5.6, z); arm.rotation.y = Math.atan2(tg.x, tg.z) + Math.PI / 2; S.add(arm);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), MAT.snow); cap.position.set(x, y + 6.02, z); S.add(cap);
    poleTops.push(new V3(x, y + 5.5, z));
  }
  for (let i = 0; i < NP; i++) lightString(S, [poleTops[i], poleTops[(i + 1) % NP]], { perSeg: 22, sag: 1.4, colors: i % 2 ? PAL.multi : PAL.warm, size: 0.07, intensity: 5.5, random: true });
  // a little station with a tree
  { const t = 0.02, p = curve.getPointAt(t), tg = curve.getTangentAt(t), nx = tg.z, nz = -tg.x, l = Math.hypot(nx, nz), ry = Math.atan2(tg.x, tg.z);
    const st = new THREE.Group(); st.position.set(p.x + nx / l * 3.6, 0, p.z + nz / l * 3.6); st.rotation.y = ry; S.add(st);
    const plat = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 22), MAT.stone); plat.position.set(1.4, 0.45, 0); plat.receiveShadow = true; st.add(plat);
    const ps = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.1, 21.8, 2, 0.04), MAT.snow); ps.position.set(1.4, 0.93, 0); st.add(ps);
    house(st, { x: 7.5, z: 0, rotY: -Math.PI / 2, w: 9, d: 6, h: 4, roofH: 2.4, wall: 0x7a2a20, ups, colors: PAL.multi, chimney: true, y: 0.9 });
    for (const zz of [-8, 0, 8]) lamp(st, 1.6, zz, 0.9, { height: 3, light: zz === 0, intensity: 12, ups });
    xmasTree(st, { x: 2.0, z: 4, y: 0.95, height: 4.2, radius: 1.5, snow: 0.5, nBulbs: 360, nOrn: 60, colors: PAL.multi, bulbSize: 0.045, ups, lights: 1, lightI: 6, seed: 61 });
    snowman(st, 2.2, 0.95, -4, -Math.PI / 2, 0.8);
  }
  for (const [a, off, col] of [[1.3, 16, 0xc08a2c], [2.6, -14, 0x2f6f6b], [3.9, 18, 0x8c2a1e], [5.1, 15, 0xd9cdb0]]) {
    const r = trackR(a) + off, x = Math.cos(a) * r, z = Math.sin(a) * r;
    house(S, { x, z, rotY: Math.atan2(-x, -z), w: 6, d: 6, h: 3.6, roofH: 2.6, wall: col, ups, colors: PAL.warm, y: hFn(x, z) - 0.2 });
  }
  // ---- the train
  const green = new THREE.MeshPhysicalMaterial({ color: 0x1a6a3c, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.5, metalness: 0.4 });
  const red = new THREE.MeshPhysicalMaterial({ color: 0xa01418, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
  const wheelM = new THREE.MeshStandardMaterial({ color: 0x8a1010, roughness: 0.4, metalness: 0.5 });
  const cars = [], wheels = [];
  const box = (p, w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); p.add(b); return b; };
  const cyl = (p, r1, r2, h, x, y, z, m, seg = 24, rx = 0, rz = 0) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); c.position.set(x, y, z); c.rotation.set(rx, 0, rz); p.add(c); return c; };
  const wheel = (p, r, x, z) => { const w = new THREE.Group(); w.position.set(x, r + 0.62, z); p.add(w); cyl(w, r, r, 0.14, 0, 0, 0, wheelM, 24, 0, Math.PI / 2); cyl(w, r * 0.3, r * 0.3, 0.2, 0, 0, 0, MAT.gold, 12, 0, Math.PI / 2); wheels.push({ w, r }); };
  // locomotive (forward = +z)
  const loco = new THREE.Group(); S.add(loco); cars.push({ g: loco, len: 9.6 });
  box(loco, 2.3, 0.4, 9.4, 0, 1.25, 0.6, black);
  cyl(loco, 0.82, 0.82, 5.0, 0, 2.3, 2.1, green, 32, Math.PI / 2);
  cyl(loco, 0.86, 0.86, 1.0, 0, 2.3, 5.0, black, 32, Math.PI / 2);
  for (const z of [0.4, 2.1, 3.8]) cyl(loco, 0.84, 0.84, 0.1, 0, 2.3, z, MAT.gold, 32, Math.PI / 2);
  cyl(loco, 0.28, 0.22, 1.2, 0, 3.6, 4.9, black); cyl(loco, 0.38, 0.28, 0.25, 0, 4.25, 4.9, black);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.gold); dome.position.set(0, 3.0, 2.6); loco.add(dome);
  box(loco, 2.5, 2.5, 2.6, 0, 2.7, -1.6, red); box(loco, 2.8, 0.14, 3.0, 0, 4.0, -1.6, black);
  const cr = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.18, 2.9, 2, 0.06), MAT.snow); cr.position.set(0, 4.14, -1.6); loco.add(cr);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), windowMat(R())); w.position.set(s * 1.26, 3.1, -1.6); w.rotation.y = s * Math.PI / 2; loco.add(w); }
  const cw = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.7), windowMat(R())); cw.position.set(0, 3.35, -0.29); loco.add(cw);
  const cc = new THREE.Mesh(prism(2.2, 1.0, 0.9), red); cc.rotation.x = Math.PI / 2; cc.position.set(0, 1.0, 5.9); loco.add(cc);
  for (const s of [-1, 1]) for (const z of [0.5, 2.1, 3.7]) wheel(loco, 0.72, s * 1.1, z);
  for (const s of [-1, 1]) for (const z of [-1.6, -0.6]) wheel(loco, 0.45, s * 1.1, z);
  wreath(loco, new V3(0, 2.3, 5.52), 0, 0.45);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.4), MAT.lampGlass); hl.position.set(0, 3.25, 5.4); loco.add(hl);
  glow(loco, new V3(0, 3.25, 5.7), 0xffd090, 5, 0.8);
  const spot = new THREE.SpotLight(0xffd8a0, 140, 90, 0.42, 0.6, 1.6); spot.position.set(0, 3.25, 5.6); loco.add(spot); spot.target.position.set(0, 0, 30); loco.add(spot.target);
  const bp = []; for (let i = 0; i <= 18; i++) bp.push(new V3(0, 3.16, 0.2 + i * 0.27)); bulbs(loco, bp, { colors: PAL.multi, size: 0.05, intensity: 5 });
  for (const s of [-1, 1]) lightString(loco, [new V3(s * 1.38, 4.0, -3.0), new V3(s * 1.38, 4.0, -0.2)], { perSeg: 10, sag: 0.08, colors: PAL.gold, size: 0.045, intensity: 5, wire: false });
  // tender
  const tender = new THREE.Group(); S.add(tender); cars.push({ g: tender, len: 5.2 });
  box(tender, 2.4, 1.8, 4.8, 0, 2.0, 0, green); box(tender, 2.42, 0.1, 4.82, 0, 2.5, 0, MAT.gold);
  const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), black); coal.scale.set(1.1, 0.35, 2.1); coal.position.set(0, 2.9, 0); tender.add(coal);
  const cs = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), MAT.snow); cs.scale.set(1.0, 0.2, 1.9); cs.position.set(0, 3.08, 0); tender.add(cs);
  for (const s of [-1, 1]) for (const z of [-1.6, 1.6]) wheel(tender, 0.45, s * 1.1, z);
  hideGnome(tender, ups, [[0.35, 3.12, 1.1, 0.4], [-0.4, 3.12, -1.3, -0.3], [0.1, 3.16, 0, 1.5]], 1.4);
  // carriages with lit windows and string lights
  const carLights = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); S.add(g); cars.push({ g, len: 10.4 });
    box(g, 2.6, 2.4, 9.8, 0, 2.5, 0, k % 2 ? green : red);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 10.0, 24, 1, false, -0.95, 1.9), black); roof.rotation.set(Math.PI / 2, 0, Math.PI); roof.position.y = 2.83; g.add(roof);
    const rs = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.14, 9.6, 2, 0.06), MAT.snow); rs.position.set(0, 4.34, 0); g.add(rs);
    box(g, 2.64, 0.08, 9.84, 0, 2.05, 0, MAT.gold);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.85), windowMat(R())); w.position.set(s * 1.31, 2.85, -3.9 + i * 1.3); w.rotation.y = s * Math.PI / 2; g.add(w); }
    for (const s of [-1, 1]) lightString(g, [new V3(s * 1.36, 3.78, -4.9), new V3(s * 1.36, 3.78, 4.9)], { perSeg: 30, sag: 0.12, colors: k % 2 ? PAL.multi : PAL.classic, size: 0.05, intensity: 5.5, mode: k % 2, speed: 1.5, wire: false });
    for (const s of [-1, 1]) for (const z of [-3.6, -2.4, 2.4, 3.6]) wheel(g, 0.42, s * 1.1, z);
    if (k === 3) wreath(g, new V3(0, 2.8, -4.95), Math.PI, 0.4);
    const L2 = new THREE.PointLight(0xffa860, 18, 16, 1.6); L2.position.set(0, 2.6, 0); g.add(L2); carLights.push(L2);
  }
  for (const c of cars) c.g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const speed = 2.6; let s0 = 30, dist = 0;
  const tmp = new V3(), tmp2 = new V3(), headP = new V3(); let heading = 0;
  ups.push((t, dt, sc2) => {
    const v = speed * (0.55 + 0.45 * easeIO((sc2 ? sc2.t : 9) / 6)); dist += v * dt;
    const head = s0 + dist; let off = 0;
    for (const c of cars) {
      const mid = head - off - c.len / 2, f = ((mid + c.len * 0.35) / L % 1 + 1) % 1, b = ((mid - c.len * 0.35) / L % 1 + 1) % 1;
      curve.getPointAt(f, tmp); curve.getPointAt(b, tmp2);
      c.g.position.copy(tmp).add(tmp2).multiplyScalar(0.5); c.g.position.y = 0;
      c.g.lookAt(tmp.x, 0, tmp.z);
      off += c.len + 0.5;
    }
    for (const w of wheels) w.w.rotation.x += v * dt / w.r;
    headP.copy(loco.position); heading = loco.rotation.y;
    const lt = new V3(0, 0, 4); loco.localToWorld(lt);
    heading = Math.atan2(lt.x - loco.position.x, lt.z - loco.position.z);
  });
  cpuSmoke(S, ups, e => { e.set(0, 4.3, 4.9); loco.localToWorld(e); }, { count: 220, every: 0.035, life: 6, size: 2.6, color: 0xbcc6d8, opacity: 0.3, rise: 2.2, spread: 0.7, drift: new V3(0.5, 0, 0.3) });
  snowfall(S, { center: new V3(0, 8, 0), box: new V3(60, 26, 60), speed: 0.9, count: 6000, follow: true });
  skyEggs(sc, skyM, MOON);
  return { title: 'The Night Train', ground: hFn, S, camera, ups, exposure: 1.1, bloom: [0.45, 0.35, 0.95], dof: 0.3,
    amb: { wind: 0.4, train: 1, bells: 0.2 },
    orbit: { target: new V3(0, 2.4, 0), follow: () => ({ p: headP.clone().add(new V3(0, 0, 0)), a: heading }), radius: [16, 23], height: [3.2, 6.5], angle: [Math.PI / 2 - 0.95, Math.PI / 2 + 0.2], pan: [1.5, 0.6, 1.5] } };
}
