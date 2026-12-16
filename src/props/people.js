import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Col, lerp } from '../core.js';
import { MAT } from '../materials.js';
import { pick } from '../util/random.js';

// ---------------------------------------------------------------- skaters
// ---------------------------------------------------------------- people (skaters, carolers)
// A jointed figure: pelvis → torso (coat, arms with elbows, gloves, head with hair under a knitted hat) and
// legs with knees and ankles ending in skates or winter boots. pose() drives a slow push-and-glide stride.
export const FIG = { cache: {} };
export function figMat(c, { sheen = 0.5, rough = 0.85, metal = 0 } = {}) {
  const k = c + '|' + sheen + '|' + rough + '|' + metal;
  return FIG.cache[k] || (FIG.cache[k] = sheen
    ? new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, sheen, sheenRoughness: 0.6, sheenColor: new Col(c).lerp(new Col(0xffffff), 0.35), metalness: metal })
    : new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }));
}
export function lathe(pts, seg = 20) { return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
export function limb(r0, r1, len, seg = 12) {   // tapered limb hanging down from its joint, rounded at both ends
  const g = new THREE.CapsuleGeometry(1, 1, 4, seg), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = Math.min(1, Math.max(0, (0.5 - y) / 1)), r = lerp(r0, r1, k);
    const yy = y > 0.5 ? (y - 0.5) * r0 : y < -0.5 ? (y + 0.5) * r1 : 0;
    p.setXYZ(i, p.getX(i) * r, -(k * len) + yy, p.getZ(i) * r);
  }
  g.computeVertexNormals(); return g;
}
FIG.geo = {
  coat: lathe([[0.001, -0.3], [0.222, -0.3], [0.205, -0.1], [0.168, 0.1], [0.178, 0.28], [0.198, 0.42], [0.17, 0.5], [0.08, 0.55], [0.001, 0.56]], 22),
  longCoat: lathe([[0.001, -0.4], [0.25, -0.4], [0.215, -0.15], [0.17, 0.08], [0.172, 0.28], [0.195, 0.42], [0.165, 0.5], [0.08, 0.55], [0.001, 0.56]], 22),
  thigh: limb(0.092, 0.07, 0.44), shin: limb(0.068, 0.052, 0.42), upper: limb(0.052, 0.044, 0.28), fore: limb(0.044, 0.036, 0.25),
  head: new THREE.SphereGeometry(0.098, 24, 18), neck: new THREE.CylinderGeometry(0.045, 0.05, 0.08, 12),
  hair: new THREE.SphereGeometry(0.104, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
  hat: new THREE.SphereGeometry(0.108, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), cuff: new THREE.TorusGeometry(0.1, 0.022, 8, 24),
  pom: new THREE.IcosahedronGeometry(0.042, 2), nose: new THREE.SphereGeometry(0.016, 8, 6), eye: new THREE.SphereGeometry(0.009, 8, 6),
  ear: new THREE.SphereGeometry(0.022, 8, 6), collar: new THREE.TorusGeometry(0.085, 0.04, 10, 22),
  tail: new RoundedBoxGeometry(0.075, 0.34, 0.025, 2, 0.01), glove: new THREE.SphereGeometry(0.045, 12, 10), thumb: new THREE.CapsuleGeometry(0.016, 0.035, 3, 6),
  boot: (() => { const g = new RoundedBoxGeometry(0.115, 0.17, 0.28, 3, 0.04); g.translate(0, -0.03, 0.045); return g; })(),
  bootTop: new THREE.CylinderGeometry(0.068, 0.06, 0.12, 14),
  blade: (() => { const s = new THREE.Shape(); s.moveTo(-0.15, 0); s.lineTo(0.13, 0); s.quadraticCurveTo(0.2, 0.0, 0.19, 0.05); s.lineTo(0.15, 0.05); s.lineTo(-0.15, 0.03); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(0.003, -0.225, 0.045); return g; })(),
  buttons: new THREE.SphereGeometry(0.012, 8, 6), ponytail: new THREE.CapsuleGeometry(0.035, 0.16, 4, 8),
};
export const SKIN = [0xe8b896, 0xd9a07a, 0xc08660, 0x9a6440, 0x6e4428, 0xf0c8a8];
export const HAIR = [0x2a1a10, 0x4a2a14, 0x7a4a20, 0xb08048, 0x1a1410, 0x8a8478, 0xa03a14];
export function figure(parent, { coat, hat, scarf, trousers = 0x1a1a24, gloves = null, skates = true, long = false, skin = null, hair = null, ponytail = false, scale = 1 } = {}) {
  const G = FIG.geo, rnd = Math.random;
  const g = new THREE.Group(); g.scale.setScalar(scale); parent.add(g);
  const coatM = figMat(coat, { sheen: 0.6 }), skinM = figMat(skin ?? pick(SKIN), { sheen: 0, rough: 0.6 }), hairM = figMat(hair ?? pick(HAIR), { sheen: 0.8, rough: 0.7 });
  const hatM = figMat(hat, { sheen: 0.9, rough: 0.95 }), scarfM = figMat(scarf, { sheen: 0.9, rough: 0.95 }), trouserM = figMat(trousers, { sheen: 0.25, rough: 0.8 });
  const gloveM = figMat(gloves ?? (rnd() < 0.5 ? scarf : 0x1a1a1e), { sheen: 0.7, rough: 0.9 });
  const add = (par, geo, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; par.add(o); return o; };
  const pelvis = new THREE.Group(); pelvis.position.y = 0.98; g.add(pelvis);
  const torso = new THREE.Group(); pelvis.add(torso);
  const c = add(torso, long ? G.longCoat : G.coat, coatM); c.scale.z = 0.74;
  for (let i = 0; i < 4; i++) add(torso, G.buttons, figMat(0x1a1410, { sheen: 0, rough: 0.4 }), 0, 0.02 + i * 0.12, 0.152 - (i === 0 ? 0.0 : 0.006), false);
  add(torso, G.neck, skinM, 0, 0.58, 0);
  add(torso, G.collar, scarfM, 0, 0.55, 0.005).rotation.x = Math.PI / 2;
  const tail = add(torso, G.tail, scarfM, 0.06, 0.4, 0.155); tail.rotation.z = 0.1;
  const head = new THREE.Group(); head.position.y = 0.7; torso.add(head);
  const hd = add(head, G.head, skinM); hd.scale.set(0.92, 1.06, 0.98);
  add(head, G.nose, skinM, 0, -0.005, 0.098, false);
  for (const s of [-1, 1]) { add(head, G.eye, figMat(0x14100c, { sheen: 0, rough: 0.2 }), s * 0.034, 0.018, 0.087, false); add(head, G.ear, skinM, s * 0.092, 0, -0.005, false).scale.set(0.5, 1, 0.8); }
  const hr = add(head, G.hair, hairM, 0, 0.012, -0.012); hr.rotation.x = -0.5; hr.scale.set(1, 1, 1.02);
  if (ponytail) { const pt = add(head, G.ponytail, hairM, 0, -0.08, -0.11); pt.rotation.x = 0.35; }
  const ht = add(head, G.hat, hatM, 0, 0.035, -0.005); ht.scale.y = 1.12; ht.rotation.x = -0.12;
  add(head, G.cuff, hatM, 0, 0.04, -0.005).rotation.x = Math.PI / 2 - 0.12;
  add(head, G.pom, figMat(rnd() < 0.6 ? 0xf2ede4 : scarf, { sheen: 1, rough: 1 }), 0, 0.165, -0.025);
  const arms = {}, legs = {};
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.2, 0.47, 0); torso.add(sh);
    add(sh, G.upper, coatM);
    const el = new THREE.Group(); el.position.y = -0.28; sh.add(el);
    add(el, G.fore, coatM);
    const hand = new THREE.Group(); hand.position.y = -0.28; el.add(hand);
    add(hand, G.glove, gloveM).scale.set(0.8, 1.15, 0.65);
    const th = add(hand, G.thumb, gloveM, -s * 0.03, 0.01, 0.02); th.rotation.z = s * 0.5;
    arms[s] = { sh, el };
    const hip = new THREE.Group(); hip.position.set(s * 0.1, 0, 0); pelvis.add(hip);
    add(hip, G.thigh, trouserM);
    const kn = new THREE.Group(); kn.position.y = -0.44; hip.add(kn);
    add(kn, G.shin, trouserM);
    const an = new THREE.Group(); an.position.y = -0.42; kn.add(an);
    const bootM = skates ? figMat(rnd() < 0.7 ? 0xf0ebe2 : 0x161412, { sheen: 0, rough: 0.45 }) : figMat(0x3a2414, { sheen: 0, rough: 0.7 });
    add(an, G.bootTop, bootM, 0, 0.02, 0);
    add(an, G.boot, bootM, 0, -0.06, 0);
    if (skates) add(an, G.blade, MAT.metal, 0, 0, 0);
    legs[s] = { hip, kn, an };
  }
  const foot = skates ? 0.225 : 0.175;
  const fig = { g, pelvis, torso, head, arms, legs, tail, skates,
    // body = torso, limbs kept for older callers
    body: torso, limbs: { [-1]: { sh: arms[-1].sh, hip: legs[-1].hip }, [1]: { sh: arms[1].sh, hip: legs[1].hip } } };
  // stand the figure so the lower foot rests on the ground, given the current leg angles
  fig.plant = () => {
    let ext = 0;
    for (const s of [-1, 1]) { const L = legs[s], a = L.hip.rotation.x, b = a + L.kn.rotation.x, cz = Math.cos(L.hip.rotation.z); ext = Math.max(ext, (0.44 * Math.cos(a) + 0.42 * Math.cos(b)) * cz); }
    pelvis.position.y = ext + foot;
  };
  // push-and-glide: p is the stride phase (radians), style 0 swinging arms, 1 hands behind the back, 2 wobbly beginner
  fig.skate = (p, style = 0, lean = 0, t = 0) => {
    const s = Math.sin(p), wL = s > 0 ? Math.pow(s, 1.6) : 0, wR = s < 0 ? Math.pow(-s, 1.6) : 0, W = { [-1]: wL, [1]: wR };
    for (const sd of [-1, 1]) {
      const w = W[sd], L = legs[sd], bend = 0.34 * (1 - w) + 0.06;
      L.hip.rotation.x = -bend * 0.55 + w * 0.32; L.hip.rotation.z = sd * (0.03 + w * 0.36); L.hip.rotation.y = sd * w * 0.25;
      L.kn.rotation.x = bend; L.an.rotation.x = -(L.hip.rotation.x + L.kn.rotation.x) + w * 0.25; L.an.rotation.z = -L.hip.rotation.z * 0.85;
    }
    fig.plant();
    const sup = wR - wL;   // + = weight on the left leg
    pelvis.position.x = -sup * 0.07; pelvis.rotation.z = lean + sup * 0.05; pelvis.rotation.y = sup * 0.08;
    torso.rotation.x = 0.3 + 0.05 * (wL + wR); torso.rotation.z = -sup * 0.04; torso.rotation.y = -sup * 0.1;
    head.rotation.x = -0.26; head.rotation.z = sup * 0.03;
    tail.rotation.z = 0.1 + sup * 0.15; tail.rotation.x = -0.25 - 0.1 * (wL + wR);
    for (const sd of [-1, 1]) {
      const A = arms[sd], fwd = sd < 0 ? wR : wL, back = sd < 0 ? wL : wR;
      if (style === 1) { A.sh.rotation.set(0.55, 0, -sd * 0.12); A.el.rotation.set(-0.35, 0, -sd * 1.25); }
      else if (style === 2) { A.sh.rotation.set(-0.35 + Math.sin(t * 0.9 + sd) * 0.1, 0, sd * (0.85 + Math.sin(t * 0.7 + sd * 2) * 0.12)); A.el.rotation.set(-0.5, 0, 0); }
      else { A.sh.rotation.set(-0.55 * fwd + 0.35 * back - 0.05, 0, sd * (0.12 + 0.12 * back)); A.el.rotation.set(-0.35 - 0.35 * fwd, 0, 0); }
    }
  };
  // standing pose with relaxed knees
  fig.stand = () => {
    for (const sd of [-1, 1]) { const L = legs[sd]; L.hip.rotation.set(-0.04, 0, sd * 0.03); L.kn.rotation.x = 0.08; L.an.rotation.x = -0.04; L.an.rotation.z = -sd * 0.03; }
    fig.plant(); torso.rotation.set(0.02, 0, 0); head.rotation.set(0, 0, 0);
    for (const sd of [-1, 1]) { arms[sd].sh.rotation.set(0.05, 0, sd * 0.1); arms[sd].el.rotation.set(-0.15, 0, 0); }
  };
  fig.stand();
  return fig;
}
export function skater(parent, o) { return figure(parent, { ...o, skates: true }); }
