import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3 } from '../core.js';
import { bulbs, flicker, glow } from '../lights.js';
import { MAT } from '../materials.js';
import { C, PAL } from '../palette.js';
import { pineGeometry, surfR } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, hash2, pick, rr, vnoise } from '../util/random.js';

// ---------------------------------------------------------------- props
export function starGeo(R1 = 0.6, R2 = 0.25) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? R2 : R1, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2 }); g.center(); return g;
}
MAT.star = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffc060, emissiveIntensity: 3, metalness: 0.5, roughness: 0.3 });
export const ORN_COLS = [C(.55, .01, .02), C(.85, .55, .12), C(.7, .7, .75), C(.02, .07, .45), C(.01, .3, .08), C(.45, .03, .3)];
MAT.ornament = new THREE.MeshPhysicalMaterial({ metalness: 0.85, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6 });
export function xmasTree(S, { x = 0, y = 0, z = 0, height = 10, radius = 3.6, snow = 0, nBulbs = 900, nOrn = 200, colors = PAL.multi, mode = 0, bulbSize = 0.05, bulbI = 4.5, star = true, seed = 7, ups, lights = 2, lightI = 25, lightCol = 0xffa860 }) {
  const g = new THREE.Group(); g.position.set(x, y, z); S.add(g);
  const geo = pineGeometry(seed, { height, radius, tiers: Math.round(9 + height * 0.5), snow, green: [0.012, 0.05, 0.022], tip: [0.03, 0.1, 0.04] });
  const tree = new THREE.Mesh(geo, MAT.pine); tree.castShadow = true; tree.receiveShadow = true; g.add(tree);
  const frs = new THREE.Mesh(geo.userData.fronds, MAT.frond); frs.castShadow = frs.receiveShadow = true; g.add(frs);
  const tH = geo.userData.trunkH, H2 = height - tH;
  const pos = [];
  const nh = Math.floor(nBulbs * 0.5);
  for (let i = 0; i < nBulbs; i++) {
    let f, a;
    if (i < nh) { const t = i / nh; f = 1 - Math.sqrt(1 - t * 0.97); a = f * 8.5 * Math.PI * 2 + rr(-0.05, 0.05); }
    else { f = 1 - Math.sqrt(1 - R() * 0.97); a = R() * Math.PI * 2; }
    const yy = tH + 0.2 + f * (H2 - 0.3);
    const rad = surfR(geo, yy) * rr(0.93, 1.06);
    pos.push(new V3(Math.cos(a) * rad, yy, Math.sin(a) * rad));
  }
  bulbs(g, pos, { colors, size: bulbSize, intensity: bulbI, mode, random: mode !== 1 });
  if (nOrn) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), MAT.ornament, nOrn);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < nOrn; i++) {
      const f = 1 - Math.sqrt(1 - R() * 0.9), yy = tH + 0.3 + f * (H2 - 0.6), a = R() * Math.PI * 2;
      const rad = surfR(geo, yy) * rr(0.86, 0.98), s = rr(0.055, 0.1) * Math.sqrt(height / 3.5);
      m4.compose(new V3(Math.cos(a) * rad, yy - s * 0.6, Math.sin(a) * rad), q, new V3(s, s, s));
      im.setMatrixAt(i, m4); im.setColorAt(i, pick(ORN_COLS));
    }
    im.castShadow = true; g.add(im);
  }
  if (star) {
    const s = new THREE.Mesh(starGeo(), MAT.star); const sc = height / 11 + 0.15; s.scale.setScalar(sc); s.position.y = height + 0.35 * sc; g.add(s);
    glow(g, s.position, 0xffc070, 3.2 * sc, 0.45);
    ups.push(t => s.rotation.y = Math.sin(t * 0.22) * 0.35);
  }
  for (let i = 0; i < lights; i++) {
    const a = i * 2.4 + 0.6, L = new THREE.PointLight(lightCol, lightI, 0, 2);
    L.position.set(Math.cos(a) * radius * 1.35, height * (0.25 + i * 0.25), Math.sin(a) * radius * 1.35); g.add(L);
    flicker(ups, L, lightI, 0.12, 0.4);
  }
  return { group: g, geo };
}
export function presents(parent, cx, cz, count, spread, y = 0) {
  const out = [];
  const ribbonMats = [MAT.gold, new THREE.MeshStandardMaterial({ color: 0xc01020, roughness: 0.35, metalness: 0.3 }), new THREE.MeshStandardMaterial({ color: 0xe8e8f0, roughness: 0.3, metalness: 0.6 })];
  for (let i = 0; i < count; i++) {
    const w = rr(0.3, 0.7), h = rr(0.2, 0.5), d = rr(0.3, 0.6);
    const a = R() * 7, r = Math.sqrt(R()) * spread;
    const g = new THREE.Group(); g.position.set(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r); g.rotation.y = R() * 7; parent.add(g); out.push(g);
    const box = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.015), new THREE.MeshStandardMaterial({ map: pick(TEX.wraps), roughness: 0.45 }));
    box.position.y = h / 2; box.castShadow = box.receiveShadow = true; g.add(box);
    const rm = pick(ribbonMats);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h + 0.01, 0.05), rm); r1.position.y = h / 2; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, h + 0.01, d + 0.01), rm); r2.position.y = h / 2; g.add(r2);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), rm); b.position.set(s * 0.05, h + 0.04, 0); b.rotation.set(0, Math.PI / 2, s * 0.6); g.add(b); }
  }
  return out;
}
export function wreath(parent, pos, rotY = 0, r = 0.38) {
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY; parent.add(g);
  const tg = new THREE.TorusGeometry(r, r * 0.3, 12, 40); const p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i); const n = vnoise(v.x * 30, v.y * 30 + v.z * 20); v.multiplyScalar(1 + (n - 0.5) * 0.12); p.setXYZ(i, v.x, v.y, v.z); }
  tg.computeVertexNormals();
  g.add(new THREE.Mesh(tg, MAT.greenery));
  const bow = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 12, 8), MAT.red); bow.scale.set(1.6, 0.8, 0.5); bow.position.set(0, -r, r * 0.25); g.add(bow);
  const pts = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; pts.push(new V3(Math.cos(a) * r * (1 + rr(-0.25, 0.25)), Math.sin(a) * r * (1 + rr(-0.25, 0.25)), r * 0.28)); }
  bulbs(g, pts, { colors: PAL.warm, size: 0.025, intensity: 5 });
  return g;
}
export function garland(parent, pts, { thick = 0.09, density = 30, lights = true, colors = PAL.warm, ups } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts); const len = curve.getLength(); const n = Math.floor(len * density);
  const geo = new THREE.IcosahedronGeometry(1, 1); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i); v.multiplyScalar(0.75 + hash2(i * 7, 3) * 0.5); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, MAT.greenery, n); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const c = curve.getPointAt(i / n).add(new V3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(thick * 0.5)); q.setFromEuler(new THREE.Euler(R() * 7, R() * 7, R() * 7)); const s = thick * rr(0.7, 1.2); m4.compose(c, q, new V3(s, s, s)); im.setMatrixAt(i, m4); }
  im.castShadow = true; parent.add(im);
  if (lights) { const bp = []; const nb = Math.floor(len * 6); for (let i = 0; i < nb; i++) bp.push(curve.getPointAt((i + 0.5) / nb).add(new V3(rr(-1, 1), rr(-1, 1), rr(0, 1)).multiplyScalar(thick))); bulbs(parent, bp, { colors, size: 0.025, intensity: 5, random: true }); }
}
export function lamp(parent, x, z, y = 0, { height = 3.4, light = false, intensity = 20, ups, glowSize = 2.4, color = 0xffa04a } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, height, 10), MAT.metal); pole.position.y = height / 2; pole.castShadow = true; g.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.4, 12), MAT.metal); base.position.y = 0.2; g.add(base);
  const hd = new THREE.Group(); hd.position.y = height + 0.22; g.add(hd);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.26), MAT.lampGlass); hd.add(glass);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.22, 4), MAT.metal); roof.rotation.y = Math.PI / 4; roof.position.y = 0.3; hd.add(roof);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.09, 4), MAT.snow); cap.rotation.y = Math.PI / 4; cap.position.y = 0.38; hd.add(cap);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.3), MAT.metal); bot.position.y = -0.21; hd.add(bot);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.4, 0.025), MAT.metal); f.position.set(a * 0.135, 0, b * 0.135); hd.add(f); }
  glow(hd, new V3(), color, glowSize, 0.45);
  if (light) { const L = new THREE.PointLight(color, intensity, 0, 2); L.position.y = height + 0.1; g.add(L); flicker(ups, L, intensity, 0.05, 0.6); }
  return { group: g, top: new V3(x, y + height + 0.05, z) };
}

// windows & houses
