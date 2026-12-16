import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V3, lerp, sstep } from './core.js';
import { MAT, settleSnow } from './materials.js';
import { TEX } from './textures.js';
import { R, fbm, rng, rr, vnoise } from './util/random.js';

// ---------------------------------------------------------------- terrain / trees
export function terrain(S, size, seg, hFn, mat = MAT.snow, cx = 0, cz = 0) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hFn(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; S.add(m); return m;
}
export function paint(geo, fn) {
  const n = geo.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const v = fn(i); c[i * 3] = v[0]; c[i * 3 + 1] = v[1]; c[i * 3 + 2] = v[2]; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
export function pineGeometry(seed, o = {}) {
  const { height = 8, radius = 2.4, tiers = 10, snow = 0.7, green = [0.016, 0.055, 0.026], tip = [0.04, 0.11, 0.045] } = o;
  const r = rng(seed); const geos = []; const info = [];
  const trunkH = height * 0.1, H2 = height - trunkH;
  const tg = new THREE.CylinderGeometry(radius * 0.045, radius * 0.085, trunkH * 2.4, 8, 1);
  tg.translate(0, trunkH * 1.2 - 0.15, 0); paint(tg, () => [0.06, 0.035, 0.022]); geos.push(tg);
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1);
    const rad = radius * Math.pow(1 - f, 1.05) * (0.9 + r() * 0.16) + 0.1;
    const th = H2 * (0.3 - 0.13 * f);
    const y0 = trunkH + H2 * f * 0.8;
    const cg = new THREE.ConeGeometry(rad, th, 64, 5, true);
    const pos = cg.attributes.position, ph = r() * 50, k = 5 + Math.floor(r() * 4);
    for (let v = 0; v < pos.count; v++) {
      let x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      const d = Math.hypot(x, z); if (d < 1e-5) continue;
      const a = Math.atan2(z, x), ca = Math.cos(a), sa = Math.sin(a), rn = d / rad;
      const jag = 1 + 0.17 * Math.sin(a * k + ph) * rn + 0.28 * (vnoise(ca * 2.2 + ph, sa * 2.2 + y * 1.5) - 0.5) * rn + 0.1 * (vnoise(ca * 9 + ph, sa * 9) - 0.5) * rn + 0.07 * Math.sin(a * (k * 5 + 3) + ph) * Math.pow(rn, 3) + 0.06 * (vnoise(ca * 30 + ph, sa * 30 + y * 6) - 0.5) * rn;
      const nd = d * jag;
      y -= rn * rn * th * 0.32 * (0.6 + 0.8 * vnoise(ca * 3 + ph, sa * 3 + i));
      pos.setXYZ(v, ca * nd, y, sa * nd);
    }
    cg.translate(0, y0 + th / 2, 0);
    cg.computeVertexNormals();
    const n = cg.attributes.normal;
    paint(cg, v => {
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      const rn = Math.min(1, Math.hypot(x, z) / rad);
      const nz = vnoise(x * 2.7 + ph, z * 2.7 + y);
      const g = [lerp(green[0], tip[0], rn) * (0.8 + nz * 0.5), lerp(green[1], tip[1], rn) * (0.8 + nz * 0.5), lerp(green[2], tip[2], rn) * (0.8 + nz * 0.5)];
      if (snow <= 0) return g;
      const s = THREE.MathUtils.clamp((n.getY(v) - 0.55) * 3 + (nz - 0.5) * 2.2 + (snow - 0.5) * 2.4 - rn * rn * 0.9 + 0.3, 0, 1);
      return [lerp(g[0], 0.78, s), lerp(g[1], 0.83, s), lerp(g[2], 0.92, s)];
    });
    geos.push(cg); info.push({ y0, th, rad });
  }
  const geo = mergeGeometries(geos);
  geo.userData.fronds = frondGeometry(info, r, snow, green, tip);
  geo.userData.tiers = info; geo.userData.height = height; geo.userData.trunkH = trunkH;
  return geo;
}
export function surfR(geo, y) { let m = 0; for (const t of geo.userData.tiers) if (y >= t.y0 - t.th * 0.25 && y <= t.y0 + t.th) m = Math.max(m, t.rad * Math.min(1, (t.y0 + t.th - y) / t.th)); return m; }
export const PINES = [0, 1, 2].map(i => pineGeometry(100 + i, { height: 9, radius: 2.6 + i * 0.25, tiers: 13 + i, snow: 0.75 }));
export function forest(S, { count, rMin, rMax, hFn, avoid = () => false, scale = [0.7, 1.4], cx = 0, cz = 0, shadow = true, near = null }) {
  const isNear = near || ((x, z, rad) => rad < rMin + 32);
  const per = Math.ceil(count / PINES.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  PINES.forEach(geo => {
    const im = new THREE.InstancedMesh(geo, MAT.pine, per), fr = new THREE.InstancedMesh(geo.userData.fronds, MAT.frond, per); let n = 0, nf = 0, guard = 0;
    while (n < per && guard++ < per * 50) {
      const a = R() * Math.PI * 2, rad = Math.sqrt(lerp(rMin * rMin, rMax * rMax, R()));
      const x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad;
      if (avoid(x, z)) continue;
      const s = rr(scale[0], scale[1]) * (1 + (rad - rMin) / (rMax - rMin + 1) * 0.5);
      q.setFromAxisAngle(new V3(0, 1, 0), R() * 7);
      m4.compose(new V3(x, hFn(x, z) - 0.15, z), q, new V3(s * rr(0.85, 1.15), s, s * rr(0.85, 1.15)));
      im.setMatrixAt(n++, m4);
      if (isNear(x, z, rad)) fr.setMatrixAt(nf++, m4);
    }
    im.count = n; im.castShadow = shadow; im.receiveShadow = true; S.add(im);
    fr.count = nf; fr.castShadow = shadow; fr.receiveShadow = true; if (nf) S.add(fr);
  });
}
export function mountains(S, { rIn = 200, rOut = 420, height = 80, seed = 3, tint = 1 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1, 320, 14); const p = g.attributes.position, uv = g.attributes.uv;
  const cols = [];
  for (let i = 0; i < p.count; i++) {
    const a = uv.getX(i) * Math.PI * 2, t = uv.getY(i), rad = lerp(rIn, rOut, t);
    const ca = Math.cos(a), sa = Math.sin(a);
    const ridge = 1 - Math.abs(fbm(ca * 2.2 + seed, sa * 2.2, 5) * 2 - 1);
    const big = fbm(ca * 1.1 + seed * 3, sa * 1.1, 3);
    const prof = Math.pow(Math.sin(t * Math.PI), 0.7);
    const y = (ridge * 0.6 + big * 0.9 - 0.45) * height * prof + fbm(ca * 18, sa * 18 + t * 4, 3) * height * 0.12 * prof - 4;
    p.setXYZ(i, ca * rad, y, sa * rad);
    const sn = sstep(y / height + (fbm(ca * 30, sa * 30 + t * 9, 3) - 0.5) * 0.4, 0.18, 0.32);
    cols.push(lerp(0.025, 0.55, sn) * tint, lerp(0.03, 0.6, sn) * tint, lerp(0.045, 0.72, sn) * tint);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  S.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })));
}

// ---------------------------------------------------------------- pine fronds (needle sprigs on each tier)
MAT.frond = new THREE.MeshStandardMaterial({ map: TEX.frond, vertexColors: true, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.85 });
MAT.frond.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    if(!gl_FrontFacing) diffuseColor.rgb *= vec3(.3,.42,.36);`);
};
settleSnow(MAT.frond);
export function frondGeometry(info, r, snow, green, tip) {
  const pos = [], uv = [], col = [], nor = [], idx = []; let base = 0;
  info.forEach((t, ti) => {
    const nf = Math.round(7 + t.rad * 8);
    for (let k = 0; k < nf; k++) {
      const a = (k + r() * 0.7) / nf * Math.PI * 2 + ti * 0.9, ca = Math.cos(a), sa = Math.sin(a);
      const r0 = t.rad * 0.3, r1 = t.rad * (1.0 + r() * 0.16), len = r1 - r0, wid = Math.max(0.22, len * 0.62);
      const yIn = t.y0 + t.th * (0.4 + r() * 0.3), yOut = t.y0 + t.th * (-0.08 + r() * 0.14);
      const roll = (r() - 0.5) * 0.6, nz = r();
      const sn = THREE.MathUtils.clamp(snow * 1.4 - 0.25 + (nz - 0.5) * 0.7, 0, 1);
      const S = 3;
      for (let s = 0; s <= S; s++) {
        const f = s / S, rad = lerp(r0, r1, f), y = lerp(yIn, yOut, f) + len * 0.1 * Math.sin(f * Math.PI);
        const hw = wid * 0.5 * (0.55 + 0.45 * f), cx = ca * rad, cz = sa * rad;
        for (const side of [-1, 1]) {
          pos.push(cx - sa * hw * side, y + roll * hw * side, cz + ca * hw * side); uv.push(side < 0 ? 0 : 1, f);
          nor.push(ca * 0.35, 0.9, sa * 0.35);
          const k2 = 0.75 + nz * 0.5, s2 = sn * (0.45 + 0.55 * f);
          col.push(lerp(lerp(green[0], tip[0], f) * k2 * 2.2, 0.8, s2), lerp(lerp(green[1], tip[1], f) * k2 * 2.2, 0.85, s2), lerp(lerp(green[2], tip[2], f) * k2 * 2.2, 0.94, s2));
        }
      }
      for (let s = 0; s < S; s++) { const i0 = base + s * 2; idx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); }
      base += (S + 1) * 2;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
