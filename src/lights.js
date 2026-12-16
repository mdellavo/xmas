import * as THREE from 'three';
import { Col, V3 } from './core.js';
import { MAT, bulbMat } from './materials.js';
import { PAL } from './palette.js';
import { TEX } from './textures.js';
import { R, pick, vnoise } from './util/random.js';

export const BULB_GEO = new THREE.SphereGeometry(1, 10, 8);
export function bulbs(parent, positions, { colors = PAL.multi, size = 0.05, elongate = 1, intensity = 4, mode = 0, speed = 1, random = false, jitter = 0 } = {}) {
  const n = positions.length; if (!n) return null;
  const geo = BULB_GEO.clone();
  const ph = new Float32Array(n), sq = new Float32Array(n);
  const mesh = new THREE.InstancedMesh(geo, bulbMat(intensity, mode, speed), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const s = size * (1 + (R() - 0.5) * jitter);
    m4.compose(positions[i], q, new V3(s, s * elongate, s));
    mesh.setMatrixAt(i, m4);
    mesh.setColorAt(i, random ? pick(colors) : colors[i % colors.length]);
    ph[i] = R(); sq[i] = i / n;
  }
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(ph, 1));
  geo.setAttribute('aSeq', new THREE.InstancedBufferAttribute(sq, 1));
  parent.add(mesh);
  return mesh;
}
export function catenary(a, b, sag, n) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; const v = a.clone().lerp(b, t); v.y -= sag * 4 * t * (1 - t); p.push(v); } return p; }
export function lightString(parent, anchors, o = {}) {
  const { perSeg = 14, sag = 0.3, wire = true, size = 0.05, elongate = 1.5 } = o;
  const pts = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const seg = catenary(anchors[i], anchors[i + 1], typeof sag === 'function' ? sag(i) : sag, perSeg);
    if (i > 0) seg.shift();
    pts.push(...seg);
  }
  if (wire) {
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.007, 4, false);
    parent.add(new THREE.Mesh(tg, MAT.wire));
  }
  const bp = pts.slice(1, -1).map(p => p.clone().add(new V3(0, -size * elongate * 0.9, 0)));
  bulbs(parent, bp, { ...o, size, elongate });
  return pts;
}
export function glow(parent, pos, color, size, intensity = 1) {
  const m = new THREE.SpriteMaterial({ map: TEX.glow, color: new Col(color).multiplyScalar(intensity), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(size); parent.add(s); return s;
}
export function flicker(ups, light, base, amt = 0.1, speed = 1) {
  const ph = R() * 100;
  ups.push(t => { const tt = t * speed + ph; light.intensity = base * (1 - amt + amt * (0.6 * Math.sin(tt * 11.3) * Math.sin(tt * 7.1) + 0.6 * vnoise(tt * 6, ph) + 0.1)); });
}
