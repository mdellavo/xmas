import * as THREE from 'three';
import { Q } from '../quality.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { model } from '../assets.js';
import { V3, sstep } from '../core.js';
import { hideGnome, runawayGingerbread } from '../eggs.js';
import { bulbs, catenary, flicker, glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { C, PAL } from '../palette.js';
import { candle, fire, smoke, snowfall } from '../particles.js';
import { snowman } from '../props/animals.js';
import { frostGlass, house, prism } from '../props/buildings.js';
import { garland, presents, starGeo, xmasTree } from '../props/decor.js';
import { shell } from './shell.js';
import { sky } from '../sky.js';
import { forest, terrain } from '../terrain.js';
import { TEX, canvasTex } from '../textures.js';
import { R, fbm, pick, reseed, rr } from '../util/random.js';
import { frostGrow } from '../fx/atmosphere.js';
import { cuckooClock } from '../eggs/mischief.js';
import { wanderingCat } from '../eggs/critters.js';

// ================================================================ SCENE — the gingerbread kitchen
export function gingerbreadHouse(parent, x, y, z, rotY, ups) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const gb = new THREE.MeshStandardMaterial({ map: TEX.gingerbread, roughness: 0.75 }), icing = new THREE.MeshStandardMaterial({ color: 0xfaf6f0, roughness: 0.55 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.28), gb); body.position.y = 0.11; body.castShadow = true; g.add(body);
  const gab = new THREE.Mesh(prism(0.28, 0.14, 0.34), gb); gab.rotation.y = Math.PI / 2; gab.position.y = 0.22; g.add(gab);
  for (const s of [-1, 1]) {
    const len = Math.hypot(0.17, 0.15), a = Math.atan2(0.15, 0.17);
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.016, len), gb); r.position.set(0, 0.295, s * 0.075); r.rotation.x = s * a; r.castShadow = true; g.add(r);
    const ic = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.014, len * 0.98, 2, 0.006), icing); ic.position.set(0, 0.305, s * 0.077); ic.rotation.x = s * a; g.add(ic);
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 8), icing); edge.rotation.z = Math.PI / 2; edge.position.set(0, 0.226, s * 0.163); g.add(edge);
  }
  const ridge = []; for (let i = 0; i <= 8; i++) ridge.push(new V3(-0.18 + i * 0.045, 0.375, 0));
  bulbs(g, ridge, { colors: [C(1, .05, .05), C(.1, .9, .2), C(1, .8, .1), C(.2, .4, 1)], size: 0.012, intensity: 3.5, mode: 2, speed: 0.6 });
  const eave = []; for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) eave.push(new V3(-0.19 + i * 0.038, 0.22, s * 0.16));
  bulbs(g, eave, { colors: [C(1, .05, .05), C(.1, .9, .2), C(1, .8, .1), C(1, .2, .7)], size: 0.009, intensity: 3, random: true });
  for (const xx of [-0.09, 0.09]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), MAT.window); w.position.set(xx, 0.13, 0.141); g.add(w); }
  const d = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.1), new THREE.MeshStandardMaterial({ color: 0x5a2a0a })); d.position.set(0, 0.05, 0.141); g.add(d);
  const L = new THREE.PointLight(0xffa040, 0.25, 0, 2); L.position.set(0, 0.12, 0); g.add(L);
  return g;
}
export const GB_MAN = (() => {
  const s = new THREE.Shape(); const pts = [[0.06, 0.27], [0.24, 0.28], [0.29, 0.22], [0.24, 0.16], [0.11, 0.17], [0.13, 0.0], [0.22, -0.27], [0.17, -0.33], [0.08, -0.3], [0, -0.1]];
  const all = pts.concat(pts.slice(0, -1).reverse().map(([a, b]) => [-a, b]));
  s.moveTo(...all[0]); for (const p of all.slice(1)) s.lineTo(...p); s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  const head = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 24); head.rotateX(Math.PI / 2); head.translate(0, 0.38, 0.03);
  const g = mergeGeometries([body, head.toNonIndexed()]); g.rotateX(-Math.PI / 2); g.scale(0.2, 0.2, 0.2); g.computeVertexNormals();
  return g;
})();
export function cookies(parent, x, y, z, n, ups) {
  const gb = new THREE.MeshStandardMaterial({ map: TEX.gingerbread, roughness: 0.7 }), icing = new THREE.MeshStandardMaterial({ color: 0xfaf6f0, roughness: 0.5 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc01010, roughness: 0.4 }), grn = new THREE.MeshStandardMaterial({ color: 0x10a040, roughness: 0.4 });
  for (let i = 0; i < n; i++) {
    const c = new THREE.Group(); c.position.set(x + (i % 3 - 1) * 0.13, y, z + (Math.floor(i / 3) - 0.5) * 0.15); c.rotation.y = rr(-0.3, 0.3); c.scale.setScalar(0.62); parent.add(c);
    const m = new THREE.Mesh(GB_MAN, gb); m.castShadow = true; c.add(m);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), icing); e.position.set(sx * 0.013, 0.034, -0.13); c.add(e); }
    for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), k ? grn : red); b.position.set(0, 0.034, -0.05 + k * 0.035); c.add(b); }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 4, 10, Math.PI), icing); smile.rotation.x = -Math.PI / 2; smile.position.set(0, 0.034, -0.115); c.add(smile);
  }
}
export function sceneKitchen() {
  reseed(99);
  const sc = shell({ fog: 0x0a0d18, fogD: 0.01, moonDir: [-1, 0.5, 0.2], moonI: 1.2, moonCol: 0x7f9cff, hemiSky: 0x40302a, hemiGround: 0x1a100c, hemiI: 0.15, shadowExtent: 8, shadowCenter: new V3(-1, 0, 0),
    env: { hdr: 'christmas_photo_studio_01', hdrI: 0.35, top: 0x1a0c08, hor: 0x301a10, bot: 0x140a06, blobs: [[0xff8030, 4, 8], [0xffc080, 3, 6], [0xff2020, 2, 2], [0x20ff40, 2, 2]] }, envI: 0.7, fov: 50 });
  const { S, camera, ups } = sc;
  sky(S, { top: 0x01030c, mid: 0x081436, hor: 0x1c3060, moon: [-1, 0.4, 0.3], aurora: 0.5 });
  const X = 3.2, Z0 = -2.6, Z1 = 4.4, H = 2.9;
  // outside, beyond the window on the left wall
  const out = (x, z) => (x < -6 ? (fbm(x * 0.05, z * 0.05, 3) - 0.4) * 5 * sstep(-x, 10, 40) : -0.02);
  terrain(S, 120, 100, out, MAT.snow, -60, 0);
  forest(S, { count: 140, rMin: 0, rMax: 55, cx: -48, cz: 0, hFn: out, avoid: x => x > -9, shadow: false });
  house(S, { x: -18, z: 6, rotY: Math.PI / 2, w: 6, d: 6, h: 3.5, roofH: 2.4, wall: 0x8c2a1e, ups, colors: PAL.multi });
  xmasTree(S, { x: -11, z: -3, height: 4, radius: 1.5, snow: 0.6, nBulbs: 300, nOrn: 0, colors: PAL.multi, bulbSize: 0.05, ups, lights: 1, lightI: 6, seed: 91 });
  snowman(S, -8, 0, 2.5, -Math.PI / 2, 0.9);
  snowfall(S, { center: new V3(-14, 5, 0), box: new V3(16, 12, 30), speed: 0.8, count: 2500 });
  // room
  const plaster = new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xe8dcc4, roughness: 0.9 });
  const B = (w, h, d, x, y, z, m = plaster) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; S.add(b); return b; };
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, Z1 - Z0), new THREE.MeshStandardMaterial({ map: TEX.floor, roughness: 0.62, envMapIntensity: 0.3 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, (Z0 + Z1) / 2); fl.receiveShadow = true; S.add(fl);
  B(2 * X, H, 0.2, 0, H / 2, Z0 - 0.1); B(2 * X, H, 0.2, 0, H / 2, Z1 + 0.1); B(0.2, H, Z1 - Z0, X + 0.1, H / 2, (Z0 + Z1) / 2);
  const wz0 = -0.6, wz1 = 0.9, wy0 = 1.05, wy1 = 2.3;
  B(0.2, H, wz0 - Z0, -X - 0.1, H / 2, (Z0 + wz0) / 2); B(0.2, H, Z1 - wz1, -X - 0.1, H / 2, (wz1 + Z1) / 2);
  B(0.2, wy0, wz1 - wz0, -X - 0.1, wy0 / 2, (wz0 + wz1) / 2); B(0.2, H - wy1, wz1 - wz0, -X - 0.1, (H + wy1) / 2, (wz0 + wz1) / 2);
  B(2 * X, 0.2, Z1 - Z0, 0, H + 0.1, (Z0 + Z1) / 2, new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.9 }));
  for (let i = -1; i <= 1; i++) B(0.22, 0.24, Z1 - Z0, i * 2.1, H - 0.12, (Z0 + Z1) / 2, MAT.darkWood);
  const wf = new THREE.MeshStandardMaterial({ color: 0xece4d4, roughness: 0.5 });
  B(0.3, 0.08, wz1 - wz0 + 0.16, -X, wy0, (wz0 + wz1) / 2, wf); B(0.3, 0.08, wz1 - wz0 + 0.16, -X, wy1, (wz0 + wz1) / 2, wf);
  B(0.3, wy1 - wy0, 0.08, -X, (wy0 + wy1) / 2, wz0, wf); B(0.3, wy1 - wy0, 0.08, -X, (wy0 + wy1) / 2, wz1, wf); B(0.1, wy1 - wy0, 0.04, -X, (wy0 + wy1) / 2, (wz0 + wz1) / 2, wf);
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(wz1 - wz0, wy1 - wy0), frostGlass(wz1 - wz0, wy1 - wy0, { col: 0xdde6ff, bright: 0.5 })); frostGrow(fg.material, ups); fg.rotation.y = Math.PI / 2; fg.position.set(-X, (wy0 + wy1) / 2, (wz0 + wz1) / 2); S.add(fg);
  B(0.36, 0.05, wz1 - wz0 + 0.3, -X + 0.12, wy0 - 0.04, (wz0 + wz1) / 2, wf);
  candle(S, -X + 0.16, wy0, 0.6, 0.18);
  const ws = new THREE.Group(); ws.position.set(-X + 0.12, wy1 - 0.25, 0.15); S.add(ws);
  const hs = new THREE.Mesh(starGeo(0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc070, emissiveIntensity: 3 })); hs.rotation.y = Math.PI / 2; ws.add(hs); glow(ws, new V3(), 0xffc070, 0.9, 0.5);
  ups.push(t => { ws.rotation.z = Math.sin(t * 0.8) * 0.05; hs.rotation.x = Math.sin(t * 0.5) * 0.3; });
  const gingham = canvasTex(128, 128, (g2, w, h) => { g2.fillStyle = '#f2ece0'; g2.fillRect(0, 0, w, h); g2.fillStyle = 'rgba(170,20,20,0.55)'; for (let i = 0; i < 8; i++) { g2.fillRect(i * 16, 0, 8, h); g2.fillRect(0, i * 16, w, 8); } }, { repeat: [3, 2] });
  for (const s of [-1, 1]) { const cg = new THREE.PlaneGeometry(0.5, 0.75, 20, 1), p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.025); cg.computeVertexNormals(); const c = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ map: gingham, roughness: 0.9, side: THREE.DoubleSide })); c.rotation.y = Math.PI / 2; c.position.set(-X + 0.14, wy1 - 0.3, (wz0 + wz1) / 2 + s * 0.6); S.add(c); }
  garland(S, [new V3(-X + 0.15, wy1 + 0.2, wz0 - 0.4), new V3(-X + 0.2, wy1 + 0.05, (wz0 + wz1) / 2), new V3(-X + 0.15, wy1 + 0.2, wz1 + 0.4)], { thick: 0.07, colors: PAL.multi });
  // back wall: cabinets, worktop, tiles, shelves
  const sage = new THREE.MeshStandardMaterial({ color: 0x4d6e58, roughness: 0.55 });
  B(4.0, 0.88, 0.62, -0.9, 0.44, Z0 + 0.31, sage);
  for (let i = 0; i < 5; i++) { B(0.72, 0.7, 0.02, -2.5 + i * 0.8, 0.45, Z0 + 0.63, sage); const k = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), MAT.gold); k.position.set(-2.5 + i * 0.8 + 0.25, 0.7, Z0 + 0.66); S.add(k); }
  B(4.1, 0.05, 0.66, -0.9, 0.905, Z0 + 0.33, MAT.planks);
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.7), new THREE.MeshStandardMaterial({ map: TEX.tiles, roughness: 0.25 })); tiles.position.set(0, 1.28, Z0 + 0.01); S.add(tiles);
  for (const y of [1.78, 2.25]) { B(3.6, 0.04, 0.26, -1.1, y, Z0 + 0.13, MAT.darkWood);
    for (let i = 0; i < 10; i++) { const x = -2.7 + i * 0.34; if (R() < 0.6) { const jr = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, rr(0.14, 0.24), 14), new THREE.MeshStandardMaterial({ color: pick([0xb03010, 0xd8a030, 0x6a2a10, 0x305a20, 0xe8d8b0]), roughness: 0.3, metalness: 0.1 })); jr.position.set(x, y + 0.02 + jr.geometry.parameters.height / 2, Z0 + 0.13); jr.castShadow = true; S.add(jr); const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.025, 14), pick([MAT.red, MAT.gold, MAT.white])); lid.position.set(x, y + 0.02 + jr.geometry.parameters.height + 0.012, Z0 + 0.13); S.add(lid); } else { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.02, 20), MAT.white); pl.rotation.x = Math.PI / 2 - 0.25; pl.position.set(x, y + 0.13, Z0 + 0.06); S.add(pl); } } }
  lightString(S, [new V3(-2.9, 2.22, Z0 + 0.27), new V3(0.7, 2.22, Z0 + 0.27)], { perSeg: 36, sag: 0.08, colors: PAL.multi, size: 0.022, intensity: 5, random: true });
  garland(S, catenary(new V3(-2.9, 2.3, Z0 + 0.3), new V3(0.7, 2.3, Z0 + 0.3), 0.18, 10), { thick: 0.06, lights: false });
  model(S, 'tea_set_01', { pos: [-1.9, 0.93, Z0 + 0.32], scale: 0.85 });
  cuckooClock(S, new V3(2.05, 1.95, Z0), 0, ups);
  smoke(S, new V3(1.65, 1.12, Z0 + 0.38), { count: 26, height: 0.7, spread: 0.1, size: 0.18, color: 0xd8dce6, opacity: 0.16, rate: 0.22, wind: new V3(0.04, 0, 0.06) });
  wanderingCat(S, ups, camera, [[new V3(2.9, 0, -1.6), new V3(-2.8, 0, -1.4)]], { chance: 0.4, color: 0x8a8a90 });
  runawayGingerbread(S, ups, -2.8, 1.0, 0.93, Z0 + 0.58);
  hideGnome(S, ups, [[0.6, 0.93, Z0 + 0.38, 0.2], [0.35, 0, 0.55, 0.3], [-2.6, 0, -1.4, 0.8], [2.4, 0, 1.6, -0.6]], 0.6);
  model(S, 'jug_01', { pos: [-0.5, 0.93, Z0 + 0.3], rotY: 0.6 });
  model(S, 'wooden_cutting_board', { pos: [-0.05, 0.93, Z0 + 0.32], rotY: 0.1 });
  // the range with a wood fire glowing through its door
  const iron = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.45, metalness: 0.6 });
  B(1.3, 0.85, 0.7, 1.95, 0.425, Z0 + 0.35, iron); B(1.36, 0.05, 0.74, 1.95, 0.875, Z0 + 0.37, iron);
  B(0.1, 1.3, 0.1, 2.35, 1.55, Z0 + 0.15, iron);
  const ovenIn = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.05), new THREE.MeshBasicMaterial({ color: 0x050302 })); ovenIn.position.set(1.7, 0.42, Z0 + 0.5); S.add(ovenIn);
  fire(S, new V3(1.7, 0.27, Z0 + 0.56), { scale: 0.18, intensity: 2.5, ups, embers: false, lightOffset: new V3(0, 1, 2.5) });
  const ovenGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), new THREE.MeshStandardMaterial({ color: 0x302010, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.25 })); ovenGlass.position.set(1.7, 0.42, Z0 + 0.705); S.add(ovenGlass);
  for (const [w, h, x, y] of [[0.56, 0.04, 0, 0.17], [0.56, 0.04, 0, -0.17], [0.04, 0.38, 0.27, 0], [0.04, 0.38, -0.27, 0]]) B(w, h, 0.03, 1.7 + x, 0.42 + y, Z0 + 0.715, MAT.gold);
  B(0.3, 0.03, 0.04, 1.7, 0.66, Z0 + 0.74, MAT.gold);
  const oL = new THREE.PointLight(0xff7a30, 2.4, 0, 2); oL.position.set(1.7, 0.4, Z0 + 1.0); S.add(oL); flicker(ups, oL, 2.4, 0.3, 1.4);
  model(S, 'pot_enamel_01', { pos: [1.65, 0.9, Z0 + 0.38], scale: 1.4 });
  smoke(S, new V3(1.65, 1.18, Z0 + 0.38), { count: 40, height: 1.0, spread: 0.25, size: 0.35, color: 0xd8dce6, opacity: 0.16, rate: 0.18, wind: new V3(0.05, 0, 0.1) });
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 8), MAT.gold); rail.rotation.z = Math.PI / 2; rail.position.set(1.95, 2.25, Z0 + 0.15); S.add(rail);
  const copper = new THREE.MeshStandardMaterial({ color: 0xc0704a, metalness: 1, roughness: 0.28 });
  for (let i = 0; i < 4; i++) { const r = 0.09 + i * 0.025, pan = new THREE.Group(); pan.position.set(1.5 + i * 0.3, 2.22, Z0 + 0.2); S.add(pan); const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, 0.05, 24), copper); b.rotation.x = Math.PI / 2; b.position.y = -0.18 - r; pan.add(b); const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.01), copper); h2.position.y = -0.09; pan.add(h2); const ph = i; ups.push(t => pan.rotation.z = Math.sin(t * 0.9 + ph) * 0.02); }
  // pendant lamp
  const pend = new THREE.Group(); pend.position.set(0, 2.05, 0.6); S.add(pend);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d4a34, roughness: 0.5, side: THREE.DoubleSide, metalness: 0.3 })); pend.add(shade);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.8, 6), MAT.wire); cord.position.y = 0.45; pend.add(cord);
  const bulbM = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), MAT.lampGlass); bulbM.position.y = -0.07; pend.add(bulbM); glow(pend, new V3(0, -0.08, 0), 0xffc080, 0.8, 0.5);
  const pL = new THREE.PointLight(0xffb070, 3.5, 0, 2); pL.position.set(0, 1.9, 0.6); pL.castShadow = true; pL.shadow.mapSize.setScalar(Q.lampShadow); pL.shadow.bias = -0.002; pL.shadow.radius = 4; S.add(pL);
  // table and the baking
  const tbl = model(S, 'WoodenTable_01', { pos: [0, 0, 0.6], scale: [1, 1.4, 1.15] });
  if (!tbl) { const t2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.76), MAT.darkWood); t2.position.set(0, 0.74, 0.6); S.add(t2); }
  {  // four sturdy turned legs so the table reads clearly from every camera height
    let wood = MAT.darkWood;
    if (tbl) tbl.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(1.6); wood = o.material; } });
    const prof = [[0.034, 0], [0.034, 0.04], [0.026, 0.07], [0.03, 0.2], [0.044, 0.24], [0.03, 0.28], [0.03, 0.52], [0.042, 0.56], [0.042, 0.72]].map(([r, y]) => new THREE.Vector2(r, y));
    const legG = new THREE.LatheGeometry(prof, 16);
    for (const x of [-0.8, 0.8]) for (const dz of [-0.31, 0.31]) { const lg = new THREE.Mesh(legG, wood); lg.position.set(x, 0, 0.6 + dz); lg.castShadow = lg.receiveShadow = true; S.add(lg); }
    for (const dz of [-0.31, 0.31]) { const ap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.03), wood); ap.position.set(0, 0.68, 0.6 + dz); ap.castShadow = true; S.add(ap); }
  }
  const TY = 0.77;
  gingerbreadHouse(S, -0.35, TY, 0.55, 0.35, ups);
  model(S, 'wooden_cutting_board', { pos: [0.4, TY, 0.72], rotY: -0.2 });
  cookies(S, 0.4, TY + 0.045, 0.72, 5, ups);
  model(S, 'wooden_bowl_01', { pos: [0.55, TY, 0.35], scale: 1.1 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; model(S, 'food_apple_01', { pos: [0.55 + Math.cos(a) * 0.07, TY + 0.04 + (i === 4 ? 0.04 : 0), 0.35 + Math.sin(a) * 0.07], rotY: a, scale: 0.9 }); }
  model(S, 'vintage_oil_lamp', { pos: [-0.75, TY, 0.42], scale: 0.7 });
  const oil = new THREE.PointLight(0xffa050, 1.6, 0, 2); oil.position.set(-0.75, TY + 0.4, 0.42); S.add(oil); flicker(ups, oil, 1.6, 0.12, 1.2);
  glow(S, new V3(-0.75, TY + 0.36, 0.42), 0xffa050, 0.7, 0.6);
  for (const [x, z, h] of [[-0.05, 0.85, 0.2], [0.08, 0.9, 0.14]]) candle(S, x, TY, z, h, 0.03);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 16), MAT.planks); pin.rotation.z = Math.PI / 2; pin.rotation.y = 0.4; pin.position.set(0.05, TY + 0.035, 0.45); S.add(pin);
  for (const s of [-1, 1]) { const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8), MAT.darkWood); hnd.rotation.z = Math.PI / 2; hnd.rotation.y = 0.4; hnd.position.set(0.05 + s * 0.2 * Math.cos(0.4), TY + 0.035, 0.45 - s * 0.2 * Math.sin(0.4)); S.add(hnd); }
  const flour = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshStandardMaterial({ color: 0xf4f0ea, transparent: true, opacity: 0.6, alphaMap: TEX.noise, roughness: 1 })); flour.rotation.x = -Math.PI / 2; flour.position.set(0.1, TY + 0.002, 0.5); S.add(flour);
  // chairs
  for (const [x, z, ry] of [[-0.6, 1.25, Math.PI + 0.2], [0.65, 1.2, Math.PI - 0.15]]) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; S.add(c);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.42), MAT.planks); seat.position.y = 0.46; seat.castShadow = true; c.add(seat);
    for (const [a, b] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.46, 8), MAT.planks); l.position.set(a, 0.23, b); c.add(l); }
    for (const a of [-0.19, 0.19]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), MAT.planks); p.position.set(a, 0.72, -0.19); c.add(p); }
    for (const y of [0.78, 0.92]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.02), MAT.planks); r.position.set(0, y, -0.19); c.add(r); }
    const cush = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.05, 0.38, 2, 0.02), new THREE.MeshPhysicalMaterial({ map: gingham, roughness: 0.9, sheen: 1 })); cush.position.y = 0.5; c.add(cush);
  }
  // a little tree on the dresser by the right wall
  B(0.5, 0.9, 1.6, X - 0.25, 0.45, 2.0, sage); B(0.54, 0.04, 1.64, X - 0.26, 0.92, 2.0, MAT.planks);
  xmasTree(S, { x: X - 0.3, z: 2.3, y: 0.94, height: 1.1, radius: 0.42, snow: 0, nBulbs: 140, nOrn: 24, colors: PAL.multi, bulbSize: 0.014, ups, lights: 1, lightI: 1, seed: 92, star: true });
  presents(S, X - 0.3, 1.7, 3, 0.15, 0.94);
  model(S, 'mantel_clock_01', { pos: [X - 0.25, 0.94, 1.45], rotY: -Math.PI / 2 });
  return { title: 'The Gingerbread Kitchen', S, camera, ups, exposure: 1.15, bloom: [0.4, 0.3, 1.0], dof: 0.85,
    amb: { fire: 0.45, wind: 0.2 },
    orbit: { target: new V3(0, 0.95, 0.5), radius: [2.4, 3.3], height: [1.35, 1.8], angle: [-0.75, 0.7], pan: [0.45, 0.15, 0.25] } };
}
