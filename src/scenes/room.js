import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { model } from '../assets.js';
import { Col, V3, sstep } from '../core.js';
import { hideGnome, popPresents } from '../eggs.js';
import { flicker } from '../lights.js';
import { MAT } from '../materials.js';
import { C, PAL } from '../palette.js';
import { candle, fire, snowfall } from '../particles.js';
import { frostGlass } from '../props/buildings.js';
import { garland, lamp, presents, wreath, xmasTree } from '../props/decor.js';
import { shell } from './shell.js';
import { sky } from '../sky.js';
import { forest, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, fbm, pick, reseed, rr } from '../util/random.js';
import { frostGrow, lightShaft } from '../fx/atmosphere.js';
import { mistletoeCouple } from '../eggs/mischief.js';
import { wanderingCat } from '../eggs/critters.js';

// ================================================================ SCENE 4 — fireside room
export function sceneRoom() {
  reseed(44);
  const { S, camera, ups } = shell({ fog: 0x0a0d18, fogD: 0.012, moonDir: [1, 0.55, -0.15], moonI: 1.6, moonCol: 0x7f9cff, hemiSky: 0x40302a, hemiGround: 0x1a100c, hemiI: 0.12, shadowExtent: 12, shadowCenter: new V3(2, 0, -1),
    env: { top: 0x1a0c08, hor: 0x301a10, bot: 0x140a06, blobs: [[0xff8030, 4, 10], [0xffc080, 3, 6], [0xff2020, 2, 3], [0x20ff40, 2, 3]] }, envI: 0.6, fov: 50 });
  camera.fov = 50;
  sky(S, { top: 0x01030c, mid: 0x081436, hor: 0x1c3060, moon: [1, 0.4, -0.2], aurora: 0.6 });
  const X = 7, Z = 6, H = 4.4;
  // outside
  const out = (x, z) => (x > 8 ? (fbm(x * 0.05, z * 0.05, 3) - 0.4) * 5 * sstep(x, 14, 40) : -0.02);
  terrain(S, 140, 120, out, MAT.snow, 70, 0);
  forest(S, { count: 160, rMin: 0, rMax: 60, cx: 50, cz: 0, hFn: out, avoid: (x) => x < 13, shadow: false });
  xmasTree(S, { x: 15, z: -2, y: 0, height: 5, radius: 1.9, snow: 0.6, nBulbs: 320, nOrn: 0, colors: PAL.multi, bulbSize: 0.05, star: true, ups, lights: 1, lightI: 10, seed: 41 });
  for (let i = 0; i < 4; i++) lamp(S, 11 + i * 0.01, -8 + i * 5, 0, { height: 2.6, light: false, glowSize: 2 });
  snowfall(S, { center: new V3(20, 6, -1), box: new V3(25, 14, 36), speed: 0.8, count: 3000 });
  // room shell
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, 2 * Z), new THREE.MeshStandardMaterial({ map: TEX.floor, roughness: 0.38, envMapIntensity: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  TEX.floor.repeat.set(6, 5);
  const wmat = new THREE.MeshStandardMaterial({ map: TEX.wallpaper, roughness: 0.85 });
  const box = (w, h, d, x, y, z, m = wmat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; S.add(b); return b; };
  box(2 * X, H, 0.3, 0, H / 2, -Z - 0.15); box(2 * X, H, 0.3, 0, H / 2, Z + 0.15); box(0.3, H, 2 * Z, -X - 0.15, H / 2, 0);
  const wz0 = -2.4, wz1 = 0.4, wy0 = 0.9, wy1 = 3.3;
  box(0.3, H, wz0 + Z, X + 0.15, H / 2, (-Z + wz0) / 2); box(0.3, H, Z - wz1, X + 0.15, H / 2, (wz1 + Z) / 2);
  box(0.3, wy0, wz1 - wz0, X + 0.15, wy0 / 2, (wz0 + wz1) / 2); box(0.3, H - wy1, wz1 - wz0, X + 0.15, (H + wy1) / 2, (wz0 + wz1) / 2);
  box(2 * X, 0.3, 2 * Z, 0, H + 0.15, 0, new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.9 }));
  for (let i = -2; i <= 2; i++) box(0.3, 0.32, 2 * Z, i * 3, H - 0.16, 0, MAT.darkWood);
  // wainscot
  const wain = new THREE.MeshStandardMaterial({ map: TEX.boards, color: 0x7a4a30, roughness: 0.6 });
  box(2 * X, 1.1, 0.06, 0, 0.55, -Z + 0.03, wain); box(0.06, 1.1, 2 * Z, -X + 0.03, 0.55, 0, wain);
  box(2 * X, 0.06, 0.1, 0, 1.12, -Z + 0.05, MAT.darkWood); box(0.1, 0.06, 2 * Z, -X + 0.05, 1.12, 0, MAT.darkWood);
  // window frame
  const wg = new THREE.Group(); wg.position.set(X, 0, (wz0 + wz1) / 2); S.add(wg);
  const fw = new THREE.MeshStandardMaterial({ color: 0xe9e1d2, roughness: 0.5 });
  const wb = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fw); b.position.set(x, y, z); b.castShadow = true; wg.add(b); };
  const ww = wz1 - wz0;
  wb(0.36, 0.1, ww + 0.2, 0, wy0, 0); wb(0.36, 0.1, ww + 0.2, 0, wy1, 0); wb(0.36, wy1 - wy0, 0.1, 0, (wy0 + wy1) / 2, -ww / 2); wb(0.36, wy1 - wy0, 0.1, 0, (wy0 + wy1) / 2, ww / 2);
  wb(0.12, wy1 - wy0, 0.05, 0, (wy0 + wy1) / 2, 0); for (const f of [1 / 3, 2 / 3]) wb(0.12, 0.05, ww, 0, wy0 + (wy1 - wy0) * f, 0);
  wb(0.5, 0.07, ww + 0.4, -0.2, wy0 - 0.04, 0);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wy1 - wy0), new THREE.MeshStandardMaterial({ color: 0x8aa0c0, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.1 }));
  glass.rotation.y = -Math.PI / 2; glass.position.set(0, (wy0 + wy1) / 2, 0); wg.add(glass);
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(ww, wy1 - wy0), frostGlass(ww, wy1 - wy0, { col: 0xdde6ff, bright: 0.55 })); frostGrow(frost.material, ups); frost.rotation.y = -Math.PI / 2; frost.position.set(-0.03, (wy0 + wy1) / 2, 0); wg.add(frost);
  candle(S, X - 0.2, wy0, -1.6, 0.3); candle(S, X - 0.2, wy0, -1.3, 0.2);
  // curtains
  const cm = new THREE.MeshPhysicalMaterial({ color: 0x0f3a24, roughness: 0.8, sheen: 1, sheenColor: new Col(0x60c080), side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const cg = new THREE.PlaneGeometry(0.9, 3.4, 30, 1); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 22) * 0.06); cg.computeVertexNormals(); const c = new THREE.Mesh(cg, cm); c.rotation.y = -Math.PI / 2; c.position.set(X - 0.22, 2.2, (wz0 + wz1) / 2 + s * (ww / 2 + 0.35)); c.castShadow = true; S.add(c); }
  // fireplace
  const fz = -Z;
  box(0.85, 2.6, 0.85, -1.42, 1.3, fz + 0.42, MAT.stone); box(0.85, 2.6, 0.85, 1.42, 1.3, fz + 0.42, MAT.stone);
  box(2.0, 1.0, 0.85, 0, 2.1, fz + 0.42, MAT.stone);
  box(4.4, 0.14, 1.6, 0, 0.07, fz + 0.8, MAT.stone);
  box(2.0, 1.6, 0.1, 0, 0.8, fz + 0.06, new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: 1 }));
  box(3.2, H - 2.6, 0.55, 0, 2.6 + (H - 2.6) / 2, fz + 0.27, MAT.stone);
  box(4.5, 0.18, 0.65, 0, 2.69, fz + 0.5, MAT.darkWood);
  for (let i = 0; i < 3; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.3, 10), MAT.bark); lg.rotation.z = Math.PI / 2; lg.rotation.y = (i - 1) * 0.35; lg.position.set((i - 1) * 0.1, 0.26 + (i === 1 ? 0.16 : 0), fz + 0.5 + (i - 1) * 0.12); S.add(lg); }
  const coals = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshBasicMaterial({ color: new Col(1, .25, .03).multiplyScalar(2), map: TEX.noise, blending: THREE.AdditiveBlending, transparent: true }));
  coals.rotation.x = -Math.PI / 2; coals.position.set(0, 0.16, fz + 0.5); S.add(coals);
  fire(S, new V3(0, 0.2, fz + 0.5), { scale: 0.75, intensity: 28, ups, shadow: true, lightOffset: new V3(0, 0.9, 1.4) });
  for (const dx of [-0.4, 0.38]) fire(S, new V3(dx, 0.18, fz + 0.48 + dx * 0.1), { scale: 0.5, light: false, embers: false, ups });
  garland(S, [new V3(-2.3, 2.8, fz + 0.85), new V3(-1.6, 2.5, fz + 0.9), new V3(-0.8, 2.62, fz + 0.88), new V3(0, 2.5, fz + 0.9), new V3(0.8, 2.62, fz + 0.88), new V3(1.6, 2.5, fz + 0.9), new V3(2.3, 2.8, fz + 0.85)], { thick: 0.09 });
  // stockings
  const st = new THREE.Shape(); st.moveTo(-0.14, 0); st.lineTo(0.14, 0); st.lineTo(0.14, -0.5); st.quadraticCurveTo(0.16, -0.7, 0.36, -0.72); st.quadraticCurveTo(0.46, -0.78, 0.4, -0.88); st.lineTo(0.0, -0.9); st.quadraticCurveTo(-0.16, -0.88, -0.14, -0.65); st.closePath();
  const sgeo = new THREE.ExtrudeGeometry(st, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
  for (const [x, c] of [[-1.2, 0x8a0d10], [0, 0x0f4a26], [1.2, 0x8a0d10]]) {
    const m = new THREE.Mesh(sgeo, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.8, sheen: 1, sheenColor: new Col(0xff8080) })); m.position.set(x, 2.5, fz + 0.86); m.castShadow = true; S.add(m);
    const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.14, 0.18, 2, 0.05), MAT.white); cuff.position.set(x, 2.5, fz + 0.91); S.add(cuff);
  }
  for (const [x, h] of [[-1.9, 0.35], [-1.6, 0.25], [1.6, 0.3], [1.9, 0.42]]) candle(S, x, 2.78, fz + 0.5, h);
  const cl = new THREE.PointLight(0xff9040, 3, 0, 2); cl.position.set(0, 3.3, fz + 1.0); S.add(cl); flicker(ups, cl, 3, 0.2, 1.5);
  wreath(S, new V3(0, 3.55, fz + 0.58), 0, 0.42);
  // tree & presents
  xmasTree(S, { x: -4.6, z: -3.7, height: 3.7, radius: 1.45, snow: 0, nBulbs: 520, nOrn: 140, colors: PAL.multi, bulbSize: 0.026, bulbI: 4.5, ups, lights: 2, lightI: 4, seed: 13, lightCol: 0xffb070 });
  presents(S, -4.6, -3.7, 9, 1.4, 0);
  popPresents(S, ups, -4.4, -3.2, 4, 1.75, 3, 2.6);
  mistletoeCouple(S, ups, { x: 2.75, z: -4.85, rotY: 0.25, ceiling: H });
  wanderingCat(S, ups, camera, [[new V3(X - 0.22, wy0 + 0.04, wz0 + 0.15), new V3(X - 0.22, wy0 + 0.04, wz1 - 0.15)]], { chance: 0.45, color: 0xc07a38 });
  lightShaft(S, { pos: new V3(X + 0.3, wy1 - 0.2, (wz0 + wz1) / 2), dir: new V3(-1, -0.62, -0.1), length: 7, r0: 0.9, r1: 2.0, color: 0x9ab4ff, intensity: 0.06, dust: 0.8 });
  hideGnome(S, ups, [[-3.2, 0, -2.4, 0.5], [1.9, 0, -1.3, -0.5], [-2.3, 0, -4.7, 0.2], [0.9, 0.02, -3.9, 0]], 1.1);
  // armchairs
  const chairMat = new THREE.MeshPhysicalMaterial({ color: 0x6a1010, roughness: 0.75, sheen: 1, sheenColor: new Col(0xff7070), sheenRoughness: 0.4 });
  for (const s of [-1, 1]) {
    const mc = model(S, 'ArmChair_01', { pos: [s * 1.9, 0, -2.5], rotY: Math.PI + s * 0.5, scale: 1.15 });
    if (mc) { if (s < 0) { const bl = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.05, 0.55, 2, 0.02), new THREE.MeshPhysicalMaterial({ color: 0xd8c8a0, roughness: 0.9, sheen: 1 })); bl.position.set(0.05, 0.5, 0.05); bl.rotation.set(0.15, 0.3, 0.1); mc.add(bl); } continue; }
    const c = new THREE.Group(); c.position.set(s * 1.9, 0, -2.5); c.rotation.y = s * 0.5; S.add(c);
    const part = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.08), chairMat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; c.add(m); };
    part(1.0, 0.36, 0.9, 0, 0.38, 0); part(1.2, 1.05, 0.26, 0, 0.75, 0.48); part(0.22, 0.62, 1.0, -0.55, 0.52, 0.02); part(0.22, 0.62, 1.0, 0.55, 0.52, 0.02); part(0.96, 0.16, 0.86, 0, 0.62, -0.02);
    for (const [a, b] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.5], [0.5, 0.5]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.2, 8), MAT.darkWood); l.position.set(a, 0.1, b); c.add(l); }
    if (s < 0) { const bl = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.05, 0.7, 2, 0.02), new THREE.MeshPhysicalMaterial({ color: 0xd8c8a0, roughness: 0.9, sheen: 1 })); bl.position.set(0.1, 0.72, 0.1); bl.rotation.set(0.2, 0.3, 0.1); c.add(bl); }
  }
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.2), new THREE.MeshStandardMaterial({ map: TEX.rug, roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, -2.6); rug.receiveShadow = true; S.add(rug);
  const tbl = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.08, 0.7, 2, 0.02), MAT.darkWood); tbl.position.set(0, 0.45, -2.2); tbl.castShadow = tbl.receiveShadow = true; S.add(tbl);
  for (const [a, b] of [[-0.6, -0.28], [0.6, -0.28], [-0.6, 0.28], [0.6, 0.28]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), MAT.darkWood); l.position.set(a, 0.21, -2.2 + b); S.add(l); }
  for (const [x, z, h] of [[-0.3, -2.2, 0.22], [-0.15, -2.1, 0.14], [-0.4, -2.05, 0.1]]) candle(S, x, 0.49, z, h, 0.035);
  if (!model(S, 'tea_set_01', { pos: [0.25, 0.49, -2.2], scale: 0.6, rotY: 0.1 })) { const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 16), new THREE.MeshStandardMaterial({ color: 0xb01818, roughness: 0.3 })); mug.position.set(0.35, 0.545, -2.25); S.add(mug); }
  model(S, 'mantel_clock_01', { pos: [0, 2.78, fz + 0.4], scale: 1.4 });
  model(S, 'Rockingchair_01', { pos: [5.0, 0, -3.4], rotY: -2.1 });
  const tl = new THREE.PointLight(0xff9a4a, 1.6, 0, 2); tl.position.set(-0.3, 0.9, -2.2); S.add(tl); flicker(ups, tl, 1.6, 0.25, 1.4);
  // floor lamp
  const fl = new THREE.Group(); fl.position.set(3.6, 0, -3.8); S.add(fl);
  const fpole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 8), MAT.gold); fpole.position.y = 0.8; fl.add(fpole);
  const fbase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 20), MAT.gold); fbase.position.y = 0.02; fl.add(fbase);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.38, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xf0dcb0, emissive: 0xffa050, emissiveIntensity: 1.4, side: THREE.DoubleSide, roughness: 0.9 })); shade.position.y = 1.7; fl.add(shade);
  const fll = new THREE.PointLight(0xffb070, 4, 0, 2); fll.position.set(3.6, 1.65, -3.8); S.add(fll);
  // bookshelf
  const bs = new THREE.Group(); bs.position.set(-X + 0.3, 0, 2.2); bs.rotation.y = Math.PI / 2; S.add(bs);
  const sh = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT.darkWood); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; bs.add(b); };
  sh(2.4, 0.06, 0.4, 0, 3.2, 0); sh(0.06, 3.2, 0.4, -1.2, 1.6, 0); sh(0.06, 3.2, 0.4, 1.2, 1.6, 0); sh(2.4, 3.2, 0.04, 0, 1.6, -0.2);
  const books = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 160); let bi = 0;
  const bcol = [C(.3, .02, .02), C(.02, .12, .06), C(.04, .05, .2), C(.35, .22, .06), C(.15, .08, .04), C(.4, .35, .25)];
  for (let s = 0; s < 5; s++) { sh(2.4, 0.05, 0.4, 0, 0.1 + s * 0.65, 0); let x = -1.13; while (x < 1.1 && bi < 160) { const w = rr(0.04, 0.09), h = rr(0.38, 0.55); const m = new THREE.Matrix4().compose(new V3(x + w / 2, 0.125 + s * 0.65 + h / 2, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, R() < 0.06 ? 0.2 : 0)), new V3(w, h, 0.3)); books.setMatrixAt(bi, m); books.setColorAt(bi++, pick(bcol)); x += w + 0.004; if (R() < 0.04) x += 0.2; } }
  books.count = bi; books.castShadow = true; bs.add(books);
  return { title: 'By the Fireside', S, camera, ups, exposure: 1.2, bloom: [0.4, 0.3, 1.0], dof: 0.6,
    amb: { fire: 1, wind: 0.2 },
    orbit: { target: new V3(-0.6, 1.55, -3.2), radius: [6.6, 5.6], height: [2.0, 1.55], angle: [-0.62, 0.55], pan: [0.7, 0.3, 0.5] } };
}
