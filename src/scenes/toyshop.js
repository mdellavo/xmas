import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { model } from '../assets.js';
import { Col, V3 } from '../core.js';
import { hideGnome } from '../eggs.js';
import { flicker, glow, lightString } from '../lights.js';
import { MAT, cobbleMat } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { DEER, snowman } from '../props/animals.js';
import { addWindow, frostGlass, groundTrack, house, lantern, prism, ribbon, slab, snowDrift, streetLamp } from '../props/buildings.js';
import { garland, presents, wreath, xmasTree } from '../props/decor.js';
import { shell, skyEggs } from './shell.js';
import { sky } from '../sky.js';
import { paint, terrain } from '../terrain.js';
import { TEX, canvasTex } from '../textures.js';
import { pick, reseed, rr } from '../util/random.js';
import { hsh } from '../util/random.js';
import { frostGrow } from '../fx/atmosphere.js';
import { blowHat, snowballs } from '../eggs/mischief.js';
import { wanderingCat } from '../eggs/critters.js';

// ================================================================ SCENE — the toy shop window
export function teddy(parent, x, y, z, s = 1, color = 0x8a5a30, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = rotY; parent.add(g);
  const fur = new THREE.MeshPhysicalMaterial({ color, roughness: 0.95, sheen: 1, sheenColor: new Col(color).lerp(new Col(0xffffff), 0.5), sheenRoughness: 0.4 });
  const light = new THREE.MeshPhysicalMaterial({ color: new Col(color).lerp(new Col(0xffe0b0), 0.5), roughness: 0.95, sheen: 1 });
  const sp = (r, px, py, pz, sx = 1, sy = 1, sz = 1, m = fur) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); k.position.set(px, py, pz); k.scale.set(sx, sy, sz); k.castShadow = true; g.add(k); return k; };
  sp(0.2, 0, 0.24, 0, 1, 1.15, 0.9); sp(0.13, 0, 0.24, 0.1, 1, 1.2, 0.6, light);
  sp(0.15, 0, 0.55, 0.02); sp(0.065, 0, 0.52, 0.14, 1, 0.8, 0.8, light);
  sp(0.022, 0, 0.55, 0.2, 1, 0.8, 1, DEER.dark);
  for (const s2 of [-1, 1]) {
    sp(0.055, s2 * 0.11, 0.67, 0, 1, 1, 0.6); sp(0.016, s2 * 0.055, 0.6, 0.13, 1, 1, 1, DEER.dark);
    const arm = sp(0.07, s2 * 0.2, 0.3, 0.06, 0.8, 1.5, 0.8); sp(0.08, s2 * 0.12, 0.06, 0.12, 0.9, 0.8, 1.4);
    const sh = new THREE.Group(); sh.position.set(s2 * 0.15, 0.4, 0.05); g.add(sh); sh.add(arm); arm.position.sub(sh.position); (g.userData.arms ||= {})[s2] = sh;
  }
  const bow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), MAT.red); bow.scale.set(2, 0.8, 0.6); bow.position.set(0, 0.42, 0.13); g.add(bow);
  return g;
}
export function toySoldier(parent, x, y, z, s = 1, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = rotY; parent.add(g);
  const navy = new THREE.MeshStandardMaterial({ color: 0x101a40, roughness: 0.4 }), scarlet = new THREE.MeshStandardMaterial({ color: 0xa01010, roughness: 0.35 }), white = new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.4 });
  const c = (r1, r2, h, py, m, px = 0) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 16), m); k.position.set(px, py, 0); k.castShadow = true; g.add(k); return k; };
  for (const s2 of [-1, 1]) { c(0.022, 0.022, 0.16, 0.08, navy, s2 * 0.026); c(0.018, 0.018, 0.13, 0.24, scarlet, s2 * 0.072); }
  c(0.055, 0.05, 0.14, 0.23, scarlet); c(0.057, 0.057, 0.02, 0.17, white);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.5 })); head.position.y = 0.335; g.add(head);
  c(0.04, 0.036, 0.1, 0.41, navy); const plate = new THREE.Mesh(new THREE.CircleGeometry(0.014, 12), MAT.gold); plate.position.set(0, 0.4, 0.04); g.add(plate);
  return g;
}
export function toyBlock(parent, x, y, z, s, letter, color, rotY = 0) {
  const t = canvasTex(128, 128, (g2, w, h) => { g2.fillStyle = color; g2.fillRect(0, 0, w, h); g2.strokeStyle = '#f4ead4'; g2.lineWidth = 10; g2.strokeRect(8, 8, w - 16, h - 16); g2.fillStyle = '#f4ead4'; g2.font = 'bold 84px Georgia, serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(letter, w / 2, h / 2 + 4); });
  const b = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 2, s * 0.06), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 })); b.position.set(x, y + s / 2, z); b.rotation.y = rotY; b.castShadow = true; parent.add(b); return b;
}
export function spinningTop(parent, x, y, z, s, ups) {
  const prof = [[0, 0], [0.03, 0.01], [0.16, 0.12], [0.2, 0.17], [0.16, 0.22], [0.04, 0.25], [0.03, 0.33], [0, 0.34]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
  const geo = new THREE.LatheGeometry(prof, 32); paint(geo, i => { const yy = geo.attributes.position.getY(i) / s; return yy < 0.14 ? [0.6, 0.02, 0.02] : yy < 0.19 ? [0.9, 0.6, 0.1] : yy < 0.23 ? [0.02, 0.1, 0.5] : [0.9, 0.85, 0.75]; });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1 })); m.position.set(x, y, z); m.castShadow = true; parent.add(m);
  ups.push((t, dt) => { m.rotation.y += dt * 4.5; m.rotation.z = Math.sin(t * 0.7) * 0.05; });
}
export function drum(parent, x, y, z, r) {
  const t = canvasTex(256, 64, (g2, w, h) => { g2.fillStyle = '#a01818'; g2.fillRect(0, 0, w, h); g2.strokeStyle = '#e8c060'; g2.lineWidth = 3; g2.beginPath(); for (let i = 0; i <= 8; i++) g2.lineTo(i * w / 8, i % 2 ? h * 0.85 : h * 0.15); g2.stroke(); });
  const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 1.1, 28), [new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), MAT.white, MAT.white]); d.position.set(x, y + r * 0.55, z); d.castShadow = true; parent.add(d);
  for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.06, 8, 32), MAT.gold); rim.rotation.x = Math.PI / 2; rim.position.set(x, y + r * 0.55 + s * r * 0.55, z); parent.add(rim); }
}
export function sceneToyShop() {
  reseed(77);
  const sc = shell({ fog: 0x120e24, fogD: 0.02, moonDir: [-0.4, 0.7, 0.6], moonI: 0.35, moonCol: 0xa0a8ff, hemiSky: 0x3a3070, hemiGround: 0x201418, hemiI: 0.45, shadowExtent: 16, shadowCenter: new V3(0, 0, 2),
    env: { hdr: 'winter_evening', hdrI: 0.4, top: 0x0a0820, hor: 0x302040, bot: 0x201410, blobs: [[0xffa040, 5, 12], [0xff3030, 3, 3], [0x30ff60, 3, 3]] }, envI: 0.8, fov: 42 });
  const { S, camera, ups } = sc;
  const MOON = [-0.4, 0.55, 0.7];
  const skyM = sky(S, { top: 0x03020e, mid: 0x0e0a30, hor: 0x3a2050, moon: MOON, glow: 0x40202a, stars: 0.8 });
  const hFn = () => 0;
  terrain(S, 160, 30, hFn);
  const cob = new THREE.Mesh(new THREE.PlaneGeometry(70, 12), cobbleMat(20, 3.5, { snow: 0.55 }));
  cob.rotation.x = -Math.PI / 2; cob.position.set(0, 0.02, 9); cob.receiveShadow = true; S.add(cob);
  const swMat = new THREE.MeshStandardMaterial({ map: TEX.stone.clone(), roughness: 0.8 }); swMat.map.repeat.set(30, 1.5); swMat.map.needsUpdate = true;
  const walk = new THREE.Mesh(new THREE.BoxGeometry(70, 0.16, 3), swMat); walk.position.set(0, 0.08, 1.5); walk.receiveShadow = true; S.add(walk);
  const walkSnow = new THREE.Mesh(new RoundedBoxGeometry(70, 0.06, 0.7, 2, 0.02), MAT.snow); walkSnow.position.set(0, 0.17, 2.75); S.add(walkSnow);
  // shop front (front face at z = 0). Window x[-3.2,1.2] y[0.75,3.35]; door x[2,3.3]
  const paintM = new THREE.MeshStandardMaterial({ map: TEX.boards, color: 0x3a8a5e, roughness: 0.5 });
  const B = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; S.add(b); return b; };
  const brickM = new THREE.MeshStandardMaterial({ map: TEX.brick.clone(), roughness: 0.9, bumpMap: TEX.brick, bumpScale: 3 }); brickM.map.repeat.set(4, 2); brickM.map.needsUpdate = true;
  B(2.8, 4.2, 0.5, -4.6, 2.1, -0.25, paintM); B(0.8, 4.2, 0.5, 1.6, 2.1, -0.25, paintM); B(2.7, 4.2, 0.5, 4.65, 2.1, -0.25, paintM);
  B(4.4, 0.75, 0.5, -1.0, 0.375, -0.25, paintM); B(4.4, 0.85, 0.5, -1.0, 3.775, -0.25, paintM); B(1.3, 1.5, 0.5, 2.65, 3.45, -0.25, paintM);
  B(12, 4.6, 0.5, 0, 6.5, -0.25, brickM); B(12, 4.6, 7, 0, 6.5, -4, brickM);
  for (const xx of [-3.6, 0, 3.6]) addWindow(S, xx, 6.4, 0.01, 0, 1.0, 1.5, true);
  const roofG = new THREE.Group(); roofG.position.set(0, 8.8, -3.5); S.add(roofG);
  const gab = new THREE.Mesh(prism(8.4, 2.8, 12), brickM); gab.rotation.y = Math.PI / 2; gab.position.y = -0.2; roofG.add(gab);
  for (const s of [-1, 1]) { slab(roofG, new V3(0, 2.6, 0), new V3(0, -0.2, s * 4.2), 12.6, 0.16, MAT.shingle); slab(roofG, new V3(0, 2.64, 0), new V3(0, -0.14, s * 4.15), 12.4, 0.3, MAT.snow, 0.2); }
  B(12.4, 0.25, 0.7, 0, 4.25, 0.05, MAT.trim);
  // window trims, mullions, sill
  const trimM = new THREE.MeshStandardMaterial({ color: 0xc9a050, metalness: 0.6, roughness: 0.35 });
  B(4.6, 0.12, 0.16, -1.0, 3.38, 0.02, trimM); B(4.6, 0.12, 0.16, -1.0, 0.72, 0.02, trimM); B(0.12, 2.7, 0.16, -3.25, 2.05, 0.02, trimM); B(0.12, 2.7, 0.16, 1.25, 2.05, 0.02, trimM);
  for (const xx of [-1.73, -0.27]) B(0.06, 2.6, 0.1, xx, 2.05, -0.02, trimM);
  B(4.9, 0.1, 0.4, -1.0, 0.66, 0.15, MAT.trim); const sillSnow = new THREE.Mesh(new RoundedBoxGeometry(4.8, 0.09, 0.35, 2, 0.03), MAT.snow); sillSnow.position.set(-1.0, 0.75, 0.15); S.add(sillSnow);
  for (let i = 0; i < 3; i++) { const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 2.56), frostGlass(1.42, 2.56, { col: 0xffe8d0, bright: 0.6, edge: 0.16, amount: 0.55 })); frostGrow(fg.material, ups, { from: 0.4 }); fg.position.set(-2.46 + i * 1.46, 2.05, -0.03); S.add(fg); }
  const refl = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.6), new THREE.MeshStandardMaterial({ color: 0x8090b0, metalness: 1, roughness: 0.04, transparent: true, opacity: 0.12 })); refl.position.set(-1, 2.05, -0.04); S.add(refl);
  // door
  B(1.2, 2.5, 0.08, 2.65, 1.25, -0.2, new THREE.MeshStandardMaterial({ color: 0x5a0e10, roughness: 0.4 }));
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.3), MAT.window); dg.position.set(2.65, 1.65, -0.15); S.add(dg);
  wreath(S, new V3(2.65, 1.75, -0.08), 0, 0.3);
  // sign
  const signT = canvasTex(1024, 192, (g2, w, h) => { g2.fillStyle = '#10301f'; g2.fillRect(0, 0, w, h); g2.strokeStyle = '#d8b25a'; g2.lineWidth = 8; g2.strokeRect(14, 14, w - 28, h - 28); g2.fillStyle = '#e8c46a'; g2.font = 'italic bold 96px Georgia, serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('Toys & Wonders', w / 2, h / 2 + 6); });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.95, 0.1), [MAT.darkWood, MAT.darkWood, MAT.darkWood, MAT.darkWood, new THREE.MeshStandardMaterial({ map: signT, roughness: 0.4, emissive: 0xffc070, emissiveMap: signT, emissiveIntensity: 0.25 }), MAT.darkWood]);
  sign.position.set(-0.4, 4.95, 0.1); S.add(sign); glow(S, new V3(-0.4, 4.95, 0.6), 0xffb060, 3.5, 0.25);
  // awning
  const stripe = canvasTex(256, 64, (g2, w, h) => { for (let i = 0; i < 8; i++) { g2.fillStyle = i % 2 ? '#efe4cc' : '#a51a1a'; g2.fillRect(i * w / 8, 0, w / 8, h); } });
  stripe.repeat.set(3, 1);
  const awM = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.8, side: THREE.DoubleSide });
  slab(S, new V3(-1.0, 4.0, 0.05), new V3(-1.0, 3.45, 1.5), 5.0, 0.04, awM);
  slab(S, new V3(-1.0, 4.03, 0.1), new V3(-1.0, 3.5, 1.42), 4.9, 0.12, MAT.snow, 0.06);
  B(5.0, 0.25, 0.02, -1.0, 3.33, 1.5, awM);
  // window lights & garland outside
  garland(S, [new V3(-3.5, 3.55, 0.2), new V3(-2.3, 3.4, 0.25), new V3(-1.0, 3.5, 0.25), new V3(0.3, 3.4, 0.25), new V3(1.5, 3.55, 0.2)], { thick: 0.1, colors: PAL.multi });
  lightString(S, [new V3(-3.35, 0.8, 0.12), new V3(-3.35, 3.3, 0.12), new V3(1.35, 3.3, 0.12), new V3(1.35, 0.8, 0.12)], { perSeg: 24, sag: 0.02, colors: PAL.multi, size: 0.035, intensity: 5, mode: 1, speed: 0.8, wire: false });
  // interior room
  const wp = new THREE.MeshStandardMaterial({ map: TEX.wallpaper.clone(), roughness: 0.85, color: 0xe0d0c0 }); wp.map.repeat.set(4, 1.4); wp.map.needsUpdate = true;
  B(12, 4.2, 0.2, 0, 2.1, -4.1, wp); B(0.2, 4.2, 4, -5.6, 2.1, -2, wp); B(0.2, 4.2, 4, 5.6, 2.1, -2, wp);
  B(12, 0.2, 4.2, 0, 4.2, -2.1, new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.9 }));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.2), new THREE.MeshStandardMaterial({ map: TEX.floor, roughness: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.01, -2.1); S.add(fl);
  const shopLights = [];
  for (const [x, z] of [[-2.5, -2.2], [1.5, -2.2]]) { const L = new THREE.PointLight(0xffb070, 7, 0, 2); shopLights.push(L); L.position.set(x, 3.6, z); S.add(L); glow(S, new V3(x, 3.9, z), 0xffc080, 1.2, 0.6); const pend = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), MAT.lampGlass); pend.position.set(x, 3.85, z); S.add(pend); }
  const spill = new THREE.PointLight(0xffa860, 8, 0, 2); spill.position.set(-1, 2.0, 1.6); S.add(spill); flicker(ups, spill, 8, 0.04, 0.5);
  // display platform with a toy train running round it
  B(4.4, 0.7, 1.7, -1.0, 0.35, -0.95, MAT.red);
  const plat = new THREE.Group(); plat.position.set(-1.0, 0.7, -0.95); S.add(plat);
  const ovalPts = []; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; ovalPts.push(new V3(Math.cos(a) * 1.7, 0.012, Math.sin(a) * 0.55)); }
  const oval = new THREE.CatmullRomCurve3(ovalPts, true);
  for (const o of [-0.05, 0.05]) { const r2 = new THREE.Mesh(ribbon(oval, 160, o, 0.012, 0.015), MAT.gold); plat.add(r2); }
  const toyCars = []; const tcol = [0xb01818, 0x1a5ab0, 0x18803a, 0xd8a020];
  for (let i = 0; i < 4; i++) {
    const tc = new THREE.Group(); plat.add(tc); toyCars.push(tc);
    const bm = new THREE.MeshPhysicalMaterial({ color: tcol[i], roughness: 0.3, clearcoat: 1 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.08, 0.2, 2, 0.015), bm); body.position.y = 0.06; tc.add(body);
    if (i === 0) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.07, 10), DEER.dark); ch.position.set(0, 0.13, 0.06); tc.add(ch); const cab = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.07, 0.07, 2, 0.01), bm); cab.position.set(0, 0.125, -0.06); tc.add(cab); glow(tc, new V3(0, 0.08, 0.11), 0xffe0a0, 0.18, 0.8); }
    else { const load = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.12), new THREE.MeshStandardMaterial({ map: pick(TEX.wraps) })); load.position.y = 0.12; tc.add(load); }
    for (const s of [-1, 1]) for (const z of [-0.06, 0.06]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 12), DEER.dark); w.rotation.z = Math.PI / 2; w.position.set(s * 0.05, 0.02, z); tc.add(w); }
  }
  const tp = new V3(), tq = new V3();
  ups.push(t => { toyCars.forEach((c, i) => { const u = ((t * 0.045 - i * 0.045) % 1 + 1) % 1; oval.getPointAt(u, tp); oval.getPointAt((u + 0.01) % 1, tq); c.position.copy(tp); c.lookAt(tq.x + plat.position.x, plat.position.y + tq.y, tq.z + plat.position.z); }); });
  // rocking horse made from the horse figurine, inside the train's oval
  const rh = new THREE.Group(); rh.position.set(-1.75, 0.7, -0.95); S.add(rh);
  const horse = model(rh, 'horse_statue_01', { scale: 2.6, pos: [0, 0.1, 0] });
  if (horse) horse.traverse(o => { if (o.isMesh && /base/.test(o.material.name)) o.visible = false; });
  for (const s2 of [-1, 1]) { const ap = []; for (let i = 0; i <= 12; i++) { const th = -0.75 + i / 12 * 1.5; ap.push(new V3(Math.sin(th) * 0.5, 0.52 - Math.cos(th) * 0.5, s2 * 0.06)); } rh.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ap), 24, 0.014, 6), MAT.red)); for (const xx of [-0.14, 0.14]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), MAT.gold); post.position.set(xx, 0.08, s2 * 0.06); rh.add(post); } }
  ups.push(t => { rh.rotation.z = Math.sin(t * 0.75) * 0.07; });
  const bigTed = teddy(S, -0.55, 0.7, -0.95, 1.2, 0x8a5a30, 0.15); teddy(S, 1.0, 0.7, -1.6, 0.8, 0xd8c8a8, -0.4);
  const troop = []; for (let i = 0; i < 5; i++) troop.push(toySoldier(S, -1.9 + i * 0.16, 0.7, -0.22, 0.9, 0));
  model(S, 'rubber_duck_toy', { pos: [0.95, 0.7, -0.45], rotY: -0.6, scale: 0.7 }); model(S, 'rubber_duck_toy', { pos: [0.6, 0.7, -0.25], rotY: -1.2, scale: 0.45 });
  ['N', 'O', 'E', 'L'].forEach((l, i) => toyBlock(S, -0.95 + i * 0.17, 0.7, -0.2, 0.14, l, ['#b81c1c', '#1d55a8', '#1e7a3a', '#d89a18'][i], rr(-0.2, 0.2)));
  toyBlock(S, -0.78, 0.84, -0.2, 0.14, '★', '#6a2a8a', 0.1);
  spinningTop(S, 0.55, 0.7, -1.7, 0.5, ups); drum(S, -2.9, 0.7, -1.55, 0.13);
  xmasTree(S, { x: -4.0, z: -2.4, height: 2.6, radius: 1.0, snow: 0, nBulbs: 360, nOrn: 70, colors: PAL.multi, bulbSize: 0.022, ups, lights: 1, lightI: 3, seed: 71 });
  presents(S, -4.0, -2.4, 6, 1.0, 0);
  // shelves along the back wall, toys on top and on wall shelves
  for (const x of [-4.2, -2.6, -1.0, 0.6]) {
    const sh = model(S, 'wooden_display_shelves_01', { pos: [x, 0, -3.75], rotY: -Math.PI / 2, scale: 1.3 });
    if (!sh) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, 0.5), MAT.darkWood); b.position.set(x, 1, -3.75); S.add(b); }
    teddy(S, x - 0.3, 2.03, -3.75, 0.6, pick([0x8a5a30, 0x6a3a20, 0xc8a070]));
    toySoldier(S, x + 0.1, 2.03, -3.7, 0.8); toySoldier(S, x + 0.3, 2.03, -3.7, 0.8);
  }
  for (const y of [2.75, 3.35]) {
    B(5.6, 0.05, 0.3, -1.8, y, -3.85, MAT.darkWood);
    for (let i = 0; i < 9; i++) { const x = -4.4 + i * 0.62; const k = (i + (y > 3 ? 1 : 0)) % 4; if (k === 0) model(S, 'rubber_duck_toy', { pos: [x, y + 0.025, -3.85], scale: 0.6, rotY: 0.3 }); else if (k === 1) teddy(S, x, y + 0.025, -3.85, 0.45, pick([0x8a5a30, 0xb08050])); else if (k === 2) model(S, 'horse_statue_01', { pos: [x, y + 0.025, -3.85], scale: 1.1, rotY: Math.PI / 2 }); else toyBlock(S, x, y + 0.025, -3.85, 0.16, pick(['A', 'B', 'C', '★']), pick(['#b81c1c', '#1d55a8', '#1e7a3a']), 0.2); }
  }
  lightString(S, [new V3(-5.4, 3.9, -3.95), new V3(5.4, 3.9, -3.95)], { perSeg: 60, sag: 0.25, colors: PAL.warm, size: 0.03, intensity: 4.5 });
  // street: lamp, snowman, neighbours, drifts
  streetLamp(S, 5.6, 2.6, { ups, intensity: 14 });
  for (const x of [-4.4, 1.62]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.35), MAT.metal); br.position.set(x, 3.05, 0.17); S.add(br); lantern(S, new V3(x, 2.62, 0.34), { scale: 1.6, light: true, intensity: 2.4, ups, glowSize: 0.8 }); }
  const sm = snowman(S, -7.2, 0.16, 2.2, 0.5, 0.95);
  blowHat(sm, ups, { chance: 0.35 });
  snowballs(S, ups, camera, [{ c: new V3(-7.2, 0.16 + 1.07, 2.2), r: 0.34 }, { p: new V3(4.6, 2.4, 0.02), n: new V3(0, 0, 1) }, { p: new V3(-4.7, 2.2, 0.02), n: new V3(0, 0, 1) }]);
  wanderingCat(S, ups, camera, [[new V3(-9, 0.16, 2.3), new V3(7, 0.16, 2.0)], [new V3(-3.1, 0.8, 0.2), new V3(1.3, 0.8, 0.2)]], { chance: 0.45 });
  snowDrift(S, -1.0, 0.16, 0.02, 4.2, 0, 0.42, 0.38); snowDrift(S, -5.3, 0.16, 0.05, 1.6, 0, 0.45, 0.7); snowDrift(S, 4.8, 0.16, 0.05, 1.8, 0, 0.4, 0.6);
  house(S, { x: -12.2, z: -3.5, w: 12, d: 7, h: 8.4, roofH: 3.2, wall: 0x8c2a1e, ups, colors: PAL.warm, y: 0.16 });
  house(S, { x: 12.2, z: -3.5, w: 12, d: 7, h: 9.2, roofH: 3.4, wall: 0xc08a2c, ups, colors: PAL.multi, y: 0.16 });
  for (const x of [-22, 18]) streetLamp(S, x, 2.6, { ups, light: false });
  groundTrack(S, [new V3(-14, 0, 3.6), new V3(-6, 0, 3.0), new V3(1, 0, 3.2), new V3(8, 0, 4.2), new V3(16, 0, 3.5)], 0.6, TEX.footprints, () => 0.17, { opacity: 0.5 });
  snowfall(S, { center: new V3(0, 6, 6), box: new V3(30, 14, 16), speed: 0.7, count: 3500 });
  skyEggs(sc, skyM, MOON, { santa: 0.3 });
  // after hours: now and then the shop lights dim, the soldiers march and the big teddy waves
  let seen = null, at = -1;
  ups.push((t, dt, s) => {
    if (!s) return;
    if (s.seed !== seen) { seen = s.seed; at = hsh(s.seed * 8.1) < 0.4 ? 5 + hsh(s.seed * 2.9) * 2 : -1; }
    const k = at > 0 ? s.t - at : -1, on = k < 0 ? 0 : Math.min(1, k / 1.2, Math.max(0, (7.5 - k) / 1.2));
    for (const L of shopLights) L.intensity = 7 * (1 - 0.6 * on);
    spill.intensity *= 1 - 0.55 * on;
    troop.forEach((sd, i) => { const m = on > 0.9 ? k - 1.2 : 0; sd.position.x = -1.9 + i * 0.16 + Math.sin(m * 0.55) * 0.3 * on; sd.position.y = 0.7 + Math.abs(Math.sin(m * 5 + i)) * 0.015 * on; sd.rotation.z = Math.sin(m * 5 + i) * 0.08 * on; });
    const arm = bigTed.userData.arms[-1]; arm.rotation.z = -2.3 * on + Math.sin(s.t * 7) * 0.3 * on; arm.rotation.x = -0.3 * on;
    bigTed.rotation.y = 0.15 + 0.25 * on;
  });
  hideGnome(S, ups, [[2.6, 0.16, 0.9, -0.3], [-4.9, 0.16, 1.0, 0.3], [4.4, 0.16, 1.4, -0.5]], 1.1);
  return { title: 'The Toy Shop Window', S, camera, ups, exposure: 1.0, bloom: [0.4, 0.3, 1.0], dof: 0.75,
    amb: { wind: 0.25, bells: 0.8 },
    orbit: { target: new V3(-1.0, 1.7, -1.3), radius: [6.4, 8.6], height: [1.6, 2.4], angle: [-0.42, 0.38], pan: [1.4, 0.35, 0.4] } };
}
