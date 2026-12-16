import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { model } from '../assets.js';
import { Col, V3 } from '../core.js';
import { bulbs, catenary, flicker, glow, lightString } from '../lights.js';
import { MAT, wallMat } from '../materials.js';
import { C, PAL } from '../palette.js';
import { CANDLE_FLAME, FLAME_GEO, smoke } from '../particles.js';
import { garland, lamp, wreath } from './decor.js';
import { GLSL_NOISE } from '../shaders.js';
import { TEX } from '../textures.js';
import { R, pick, rr, vnoise } from '../util/random.js';

export const FRAME_GEO = (() => {
  const parts = [], t = 0.07, d = 0.08, W = 1, H = 1.4;
  const add = (w, h, x, y) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, d / 2); parts.push(b); };
  add(W + t * 2, t, 0, H / 2 + t / 2); add(W + t * 2, t, 0, -H / 2 - t / 2); add(t, H, -W / 2 - t / 2, 0); add(t, H, W / 2 + t / 2, 0);
  add(0.035, H, 0, 0); add(W, 0.035, 0, H * 0.12);
  const sill = new THREE.BoxGeometry(W + 0.3, 0.06, 0.22); sill.translate(0, -H / 2 - t - 0.03, 0.11); parts.push(sill);
  return mergeGeometries(parts);
})();
export const SILL_SNOW = new RoundedBoxGeometry(1.24, 0.08, 0.2, 1, 0.035).translate(0, -1.4 / 2 - 0.07 + 0.03, 0.11);
export const WIN_PLANE = new THREE.PlaneGeometry(1, 1.4);
export function addWindow(parent, x, y, z, rotY, w = 1, h = 1.4, lit = true) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.set(w, h / 1.4, 1); parent.add(g);
  const p = new THREE.Mesh(WIN_PLANE, lit ? MAT.window : MAT.darkGlass); p.position.z = 0.01; g.add(p);
  const f = new THREE.Mesh(FRAME_GEO, MAT.trim); f.castShadow = true; g.add(f);
  g.add(new THREE.Mesh(SILL_SNOW, MAT.snow));
  return g;
}
export function slab(parent, a, b, width, thick, mat, up = 0) {
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(mat === MAT.snow ? new RoundedBoxGeometry(width, thick, len, 2, Math.min(thick * 0.45, 0.12)) : new THREE.BoxGeometry(width, thick, len), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(b, a, new V3(0, 1, 0))); if (up) m.translateY(up);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function prism(w, h, depth) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g; }
export const HOUSE_COLS = [0x8c2a1e, 0xc08a2c, 0x2f6f6b, 0xd9cdb0, 0x3b5c8c, 0x4a6b3a, 0xb86a70, 0x9a4a2a, 0xe0c890, 0x6a4a7a];
export function house(parent, { x, z, rotY = 0, w = 6, d = 7, h = 6, roofH = 3, wall, lights = true, colors = PAL.warm, lightMode = 0, chimney = true, y = 0, ups }) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat(wall)); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.7, d + 0.12), MAT.stone); base.position.y = 0.35; g.add(base);
  const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.12, d + 0.08), MAT.trim); band.position.y = h; g.add(band);
  const gab = new THREE.Mesh(prism(w, roofH, d), wallMat(wall)); gab.position.y = h; gab.castShadow = true; g.add(gab);
  const oh = 0.45, ridge = new V3(0, h + roofH + 0.1, 0);
  for (const s of [-1, 1]) {
    const eave = new V3(s * (w / 2 + oh), h - oh * roofH / (w / 2) + 0.1, 0);
    slab(g, ridge, eave, d + 0.9, 0.16, MAT.shingle);
    slab(g, ridge.clone().add(new V3(0, 0.04, 0)), eave.clone().add(new V3(-s * 0.08, 0.06, 0)), d + 0.75, 0.26, MAT.snow, 0.17);
  }
  if (chimney) {
    const cx = w * 0.22 * (R() < 0.5 ? -1 : 1), ch = new THREE.Mesh(new THREE.BoxGeometry(0.7, roofH + 1.6, 0.7), MAT.brick);
    ch.position.set(cx, h + roofH * 0.5 + 0.6, -d * 0.2); ch.castShadow = true; g.add(ch);
    const cs = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.18, 0.86, 2, 0.06), MAT.snow); cs.position.set(cx, h + roofH + 1.42, -d * 0.2); g.add(cs);
    if (R() < 0.6) smoke(g, new V3(cx, h + roofH + 1.5, -d * 0.2), { height: 6, size: 1.2, opacity: 0.16 });
  }
  const floors = Math.max(1, Math.round(h / 2.8)), fh = h / floors;
  const cols = Math.max(1, Math.floor((w - 0.8) / 1.6));
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const wx = (c - (cols - 1) / 2) * (w - 0.6) / cols;
    if (f === 0 && c === Math.floor(cols / 2) && cols % 2 === 1) continue;
    addWindow(g, wx, fh * f + fh * 0.55, d / 2 + 0.005, 0, 0.95, 1.35, R() > 0.12);
  }
  addWindow(g, 0, h + roofH * 0.33, d / 2 + 0.005, 0, 0.7, 0.95, true);
  for (const s of [-1, 1]) for (let f = 0; f < floors; f++) addWindow(g, s * (w / 2 + 0.005), fh * f + fh * 0.55, d * (R() - 0.5) * 0.5, s * Math.PI / 2, 0.9, 1.3, R() > 0.3);
  // door
  const dx = cols % 2 === 1 ? 0 : (w - 0.6) / cols * 0.5;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.12), MAT.darkWood); door.position.set(dx, 1.1, d / 2 + 0.03); g.add(door);
  const dl = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), MAT.window); dl.position.set(dx, 1.95, d / 2 + 0.1); g.add(dl);
  wreath(g, new V3(dx, 1.45, d / 2 + 0.14), 0, 0.26);
  snowDrift(g, -w / 4 - 0.35, 0, d / 2 + 0.03, w / 2 - 1.1, 0, 0.32, 0.6); snowDrift(g, w / 4 + 0.35, 0, d / 2 + 0.03, w / 2 - 1.1, 0, 0.32, 0.6);
  for (const s2 of [-1, 1]) snowDrift(g, s2 * (w / 2 + 0.03), 0, 0, d * 0.85, Math.PI / 2, 0.38, 0.7);
  const dlamp = glow(g, new V3(dx + 0.85, 2.4, d / 2 + 0.25), 0xffa050, 1.2, 0.7);
  const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), MAT.lampGlass); sconce.position.copy(dlamp.position); g.add(sconce);
  if (lights) {
    const zf = d / 2 + 0.5, e = h - oh * roofH / (w / 2) + 0.12;
    lightString(g, [new V3(-w / 2 - oh, e, zf), new V3(0, h + roofH + 0.15, zf), new V3(w / 2 + oh, e, zf)], { perSeg: Math.round(w * 2.6), sag: 0.06, colors, size: 0.04, intensity: 5, mode: lightMode, random: lightMode === 0 && colors.length > 3 });
    lightString(g, [new V3(-w / 2 - 0.1, h - 0.1, d / 2 + 0.25), new V3(w / 2 + 0.1, h - 0.1, d / 2 + 0.25)], { perSeg: Math.round(w * 3), sag: 0.25, colors, size: 0.038, intensity: 4.5, mode: lightMode });
  }
  return g;
}


// ---------------------------------------------------------------- snow drifts, tracks, frost
export function snowDrift(parent, x, y, z, len, rotY = 0, h = 0.45, depth = 1.1) {
  const g = new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position, ph = R() * 50;
  for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vz = p.getZ(i); p.setY(i, p.getY(i) * (0.8 + 0.45 * vnoise(vx * 2.5 + ph, vz * 2.5))); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, MAT.snow); m.scale.set(len / 2, h, depth); m.position.set(x, y - 0.03, z); m.rotation.y = rotY; m.receiveShadow = true; parent.add(m); return m;
}
// a strip that hugs the ground along a path, textured with footprints or sled runners
export function groundTrack(S, pts, width, tex, hFn, { lift = 0.035, color = 0x40507a, opacity = 0.6, period = 2 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts), n = Math.ceil(curve.getLength() * 3);
  const pos = [], uv = [], idx = []; let along = 0, prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t), tg = curve.getTangentAt(t), sx = tg.z, sz = -tg.x, l = Math.hypot(sx, sz) || 1;
    if (prev) along += p.distanceTo(prev); prev = p;
    for (const s of [-1, 1]) { const qx = p.x + sx / l * width / 2 * s, qz = p.z + sz / l * width / 2 * s; pos.push(qx, hFn(qx, qz) + lift, qz); uv.push((s + 1) / 2, along / (width * period)); }
    if (i < n) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, alphaMap: tex, transparent: true, opacity, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide }));
  m.receiveShadow = true; S.add(m); return m;
}
// frosted window glass: ice crystals creeping in from the edges
export function frostGlass(w, h, { col = 0xcfdcff, bright = 0.5, edge = 0.3, amount = 0.85 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uSize: { value: new THREE.Vector2(w, h) }, uCol: { value: new Col(col).multiplyScalar(bright) }, uEdge0: { value: edge }, uAmt: { value: amount }, uGrow: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec2 uSize; uniform vec3 uCol; uniform float uEdge0, uAmt, uGrow; varying vec2 vUv;
    #define uEdge (uEdge0*(.3+.7*uGrow))
    ${GLSL_NOISE}
    void main(){
      vec2 p=vUv*uSize;
      float e=min(min(vUv.x,1.-vUv.x)*uSize.x, min(vUv.y,1.-vUv.y)*uSize.y);
      float n=fbm2(p*5.)*.6+fbm2(p*18.)*.4;
      float f=smoothstep(uEdge,.02,e+(n-.5)*uEdge);
      f=max(f, smoothstep(uEdge*1.6,.0,vUv.y*uSize.y+(n-.5)*.35)*.85);
      float fern=1.-abs(n2(p*34.+n*6.)*2.-1.); fern=pow(fern,3.);
      float a=f*(.35+.65*fern)*uAmt;
      gl_FragColor=vec4(uCol*(.7+.6*fern), a);
    }`
  });
}

// ---------------------------------------------------------------- props that use the CC0 models
export function lantern(parent, pos, { scale = 2.2, light = false, intensity = 2.5, ups, color = 0xffa040, glowSize = 0.9, rotY = 0 } = {}) {
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY; parent.add(g);
  const m = model(g, 'Lantern_01', { scale });
  const fy = (m ? 0.105 : 0.2) * scale;
  if (!m) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1 * scale, 0.16 * scale, 0.1 * scale), MAT.lampGlass); b.position.y = fy; g.add(b); }
  const f = new THREE.Mesh(FLAME_GEO, CANDLE_FLAME); f.position.y = fy - 0.012 * scale; f.scale.set(0.018 * scale, 0.05 * scale, 1); g.add(f);
  glow(g, new V3(0, fy + 0.01 * scale, 0), color, glowSize, 0.55);
  if (light) { const L = new THREE.PointLight(color, intensity, 0, 2); L.position.y = fy + 0.05; g.add(L); flicker(ups, L, intensity, 0.18, 1.2); }
  return g;
}
export function streetLamp(parent, x, z, { y = 0, rotY = 0, light = true, intensity = 16, ups } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  if (!model(g, 'street_lamp_01')) { lamp(g, 0, 0, 0, { height: 3.6, light: false }); }
  glow(g, new V3(0, 3.35, 0.0), 0xffb060, 2.4, 0.5);
  if (light) { const L = new THREE.PointLight(0xffb060, intensity, 0, 2); L.position.set(0, 3.2, 0); g.add(L); flicker(ups, L, intensity, 0.04, 0.5); }
  return g;
}
export function marketStall(S, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; S.add(g);
  const w = 3.4, d = 2.2, h = 2.3;
  const b = (bw, bh, bd, bx, by, bz, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); k.position.set(bx, by, bz); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
  b(w, h, 0.1, 0, h / 2, -d / 2, MAT.boards); for (const sx of [-1, 1]) { b(0.1, 1.0, d, sx * w / 2, 0.5, 0, MAT.boards); b(0.12, h, 0.12, sx * w / 2, h / 2, d / 2 - 0.06, MAT.darkWood); b(0.1, 0.5, d, sx * w / 2, h - 0.25, 0, MAT.boards); }
  const counterMat = new THREE.MeshStandardMaterial({ color: pick([0x7a1a14, 0x1d4a2c, 0x2a3a6a]), roughness: 0.6 });
  b(w - 0.1, 1.0, 0.5, 0, 0.5, d / 2 - 0.25, counterMat); b(w, 0.06, 0.6, 0, 1.03, d / 2 - 0.25, MAT.darkWood);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, h - 0.2), MAT.window); back.position.set(0, h / 2, -d / 2 + 0.06); g.add(back);
  for (let s = 0; s < 2; s++) b(w - 0.2, 0.04, 0.35, 0, 1.4 + s * 0.45, -d / 2 + 0.25, MAT.darkWood);
  const goods = []; for (let s = 0; s < 2; s++) for (let i = 0; i < 12; i++) goods.push(new V3(-w / 2 + 0.3 + i * (w - 0.6) / 11, 1.48 + s * 0.45, -d / 2 + 0.25 + rr(-0.06, 0.06)));
  bulbs(g, goods, { colors: [C(1, .1, .05), C(1, .6, .1), C(.1, .5, 1), C(.2, 1, .4), C(1, .3, .8)], size: 0.06, intensity: 2.2, mode: 3, random: true });
  const rm = new THREE.MeshStandardMaterial({ map: TEX.shingle, color: pick([0x5a1a14, 0x1a3a24, 0x4a2a1a]), roughness: 0.7 });
  const ridge = new V3(0, h + 0.95, 0);
  for (const s of [-1, 1]) {
    const e = new V3(0, h - 0.15, s * (d / 2 + 0.55));
    slab(g, ridge, e, w + 0.5, 0.1, rm);
    slab(g, ridge.clone().add(new V3(0, 0.04, 0)), e.clone().add(new V3(0, 0.05, -s * 0.05)), w + 0.4, 0.24, MAT.snow, 0.14);
  }
  for (const s of [-1, 1]) { const gb = new THREE.Mesh(prism(d, 1.0, 0.1), MAT.boards); gb.rotation.y = Math.PI / 2; gb.position.set(s * w / 2, h, 0); g.add(gb); }
  const fe = d / 2 + 0.55;
  garland(g, catenary(new V3(-w / 2 - 0.2, h - 0.2, fe), new V3(w / 2 + 0.2, h - 0.2, fe), 0.25, 8), { thick: 0.08, colors: PAL.gold });
  lightString(g, [new V3(-w / 2, h - 0.35, d / 2 - 0.2), new V3(w / 2, h - 0.35, d / 2 - 0.2)], { perSeg: 16, sag: 0.18, colors: PAL.warm, size: 0.04, intensity: 5 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 0.05), MAT.gold); sign.position.set(0, h + 0.35, fe - 0.15); sign.rotation.x = -0.45; g.add(sign);
  snowDrift(g, 0, 0, -d / 2 - 0.05, w + 0.6, 0, 0.3, 0.6);
  return g;
}
// a ribbon mesh following a closed curve (track bed, rails)
export function ribbon(curve, n, offset, width, y, closed = true) {
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = (i % n) / n, p = curve.getPointAt(t), tg = curve.getTangentAt(t), sx = tg.z, sz = -tg.x, l = Math.hypot(sx, sz);
    for (const s of [-0.5, 0.5]) { const o = offset + s * width; pos.push(p.x + sx / l * o, y, p.z + sz / l * o); }
    if (i < n) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function m4set(im, i, p, e = new THREE.Euler(), s = new V3(1, 1, 1)) { im.setMatrixAt(i, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(e), s)); }
