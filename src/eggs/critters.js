import * as THREE from 'three';
import { Music } from '../audio/music.js';
import { V3 } from '../core.js';
import { glow } from '../lights.js';
import { MAT } from '../materials.js';
import { figMat, lathe } from '../props/people.js';
import { PINES, surfR } from '../terrain.js';
import { easeIO, hsh } from '../util/random.js';

const add = (par, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
const visit = (sc, k) => hsh(sc.seed * k);   // a per-visit random number in [0, 1)

// ---------------------------------------------------------------- a cat
// Body along +z; legs swing in diagonal pairs; eyes catch the light.
export function cat(parent, { color = 0x2a2420, s = 1 } = {}) {
  const g = new THREE.Group(); g.scale.setScalar(s); parent.add(g);
  const fur = figMat(color, { sheen: 0.8, rough: 0.9 });
  const body = new THREE.Group(); body.position.y = 0.215; g.add(body);
  add(body, new THREE.CapsuleGeometry(0.075, 0.22, 6, 14).rotateX(Math.PI / 2), fur).scale.set(0.9, 1.05, 1);
  add(body, new THREE.SphereGeometry(0.085, 14, 10), fur, 0, 0.01, 0.1).scale.set(0.85, 0.95, 1);
  add(body, new THREE.SphereGeometry(0.08, 14, 10), fur, 0, 0.0, -0.1).scale.set(0.95, 0.95, 1);
  const head = new THREE.Group(); head.position.set(0, 0.075, 0.2); body.add(head);
  add(head, new THREE.SphereGeometry(0.068, 16, 12), fur).scale.set(1.1, 0.95, 0.95);
  add(head, new THREE.SphereGeometry(0.03, 10, 8), fur, 0, -0.02, 0.048).scale.set(1.2, 0.8, 0.9);
  add(head, new THREE.SphereGeometry(0.008, 6, 4), figMat(0xd07a80, { sheen: 0, rough: 0.5 }), 0, -0.006, 0.072);
  for (const sx of [-1, 1]) {
    const ear = add(head, new THREE.ConeGeometry(0.024, 0.05, 4), fur, sx * 0.034, 0.058, -0.004); ear.rotation.z = -sx * 0.3;
    add(head, new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshStandardMaterial({ color: 0x406010, emissive: 0xb8ff50, emissiveIntensity: 1.6, roughness: 0.1 }), sx * 0.025, 0.012, 0.05);
  }
  const legs = [];
  const legG = new THREE.CylinderGeometry(0.026, 0.016, 0.2, 8).translate(0, -0.1, 0), pawG = new THREE.SphereGeometry(0.021, 8, 6);
  for (const [lx, lz] of [[-0.042, 0.12], [0.042, 0.12], [-0.042, -0.11], [0.042, -0.11]]) {
    const hip = new THREE.Group(); hip.position.set(lx, -0.02, lz); body.add(hip); legs.push(hip);
    add(hip, legG, fur); add(hip, pawG, fur, 0, -0.195, 0.008).scale.set(1, 0.6, 1.3);
  }
  const tail = []; let par = body;
  for (let i = 0; i < 7; i++) {
    const seg = new THREE.Group(); seg.position.set(0, i ? 0 : 0.03, i ? -0.034 : -0.17); par.add(seg); tail.push(seg);
    add(seg, new THREE.CylinderGeometry(0.017 - i * 0.0012, 0.019 - i * 0.0012, 0.04, 8).rotateX(Math.PI / 2).translate(0, 0, -0.017), fur);
    par = seg;
  }
  let ph = 0;
  const pose = (dt, speed, t, alert = 0) => {
    ph += dt * speed * 15;
    const a = Math.min(1, speed * 3) * 0.45;
    legs.forEach((L, i) => { L.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * a; });
    body.position.y = 0.215 + Math.abs(Math.sin(ph)) * 0.008 * Math.min(1, speed * 3);
    tail.forEach((sg, i) => { sg.rotation.x = i === 0 ? 0.95 - alert * 0.3 : -0.1 + Math.sin(t * 1.3 - i * 0.6) * 0.04; sg.rotation.y = Math.sin(t * (1.1 + alert * 2) - i * 0.5) * (0.1 + alert * 0.12); });
  };
  return { g, body, head, legs, tail, pose };
}

// A cat that turns up on some visits: walks along a route, stops halfway to look at the camera, then trots off.
// routes are [a, b] pairs of points in parent space, on the surface the cat walks along.
export function wanderingCat(parent, ups, camera, routes, { chance = 0.4, color } = {}) {
  const cols = [0x2a2420, 0xc07a38, 0x8a8a90, 0x141414, 0xe8e0d4];
  const c = cat(parent, { color: color ?? cols[Math.floor(hsh(routes.length * 7.7 + routes[0][0].x) * cols.length)] });
  c.g.visible = false;
  let seen = null, route = null; const cp = new V3(), dir = new V3();
  ups.push((t, dt, sc) => {
    if (!sc) return;
    if (sc.seed !== seen) { seen = sc.seed; route = visit(sc, 2.3) < chance ? routes[Math.floor(visit(sc, 5.9) * routes.length) % routes.length] : null; }
    const st = sc.t - 1.5;
    if (!route || st < 0) { c.g.visible = false; return; }
    const [a, b] = route, L = a.distanceTo(b), t1 = (L / 2) / 0.28, tp = 5.5, t2 = (L / 2) / 0.5;
    let d, speed, alert = 0;
    if (st < t1) { const k = st / t1; d = L / 2 * Math.sin(k * Math.PI / 2); speed = 0.28 * Math.cos(k * Math.PI / 2) * 1.5 + 0.02; }
    else if (st < t1 + tp) { d = L / 2; speed = 0; alert = Math.sin(Math.min(1, (st - t1) / tp) * Math.PI); }
    else if (st < t1 + tp + t2) { const k = (st - t1 - tp) / t2; d = L / 2 + L / 2 * (1 - Math.cos(k * Math.PI / 2)); speed = 0.5 * Math.sin(Math.max(0.15, k) * Math.PI / 2); }
    else { c.g.visible = false; return; }
    c.g.visible = true;
    c.g.position.copy(a).lerp(b, d / L);
    dir.subVectors(b, a); c.g.rotation.y = Math.atan2(dir.x, dir.z);
    c.pose(dt, speed, t, alert);
    // look at the camera while paused
    c.g.updateMatrixWorld(); cp.copy(camera.position); c.g.worldToLocal(cp);
    const yaw = Math.max(-1.3, Math.min(1.3, Math.atan2(cp.x, cp.z - 0.2))) * alert;
    c.head.rotation.y += (yaw - c.head.rotation.y) * Math.min(1, dt * 3);
    c.head.rotation.x = -0.15 * alert;
  });
  return c;
}

// ---------------------------------------------------------------- a penguin who belly-slides across the ice
export function penguin(parent, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s); parent.add(g);
  const inner = new THREE.Group(); g.add(inner);
  const black = figMat(0x15171c, { sheen: 0.6, rough: 0.6 }), white = figMat(0xf2f0ea, { sheen: 0.5, rough: 0.7 }), orange = figMat(0xe08a20, { sheen: 0, rough: 0.5 });
  add(inner, lathe([[0.001, 0], [0.11, 0.03], [0.15, 0.13], [0.15, 0.26], [0.12, 0.37], [0.08, 0.43], [0.001, 0.45]], 20), black).scale.z = 0.85;
  add(inner, new THREE.SphereGeometry(0.13, 18, 14), white, 0, 0.2, 0.05).scale.set(0.92, 1.4, 0.62);
  const head = new THREE.Group(); head.position.y = 0.48; inner.add(head);
  add(head, new THREE.SphereGeometry(0.085, 18, 14), black);
  for (const sx of [-1, 1]) {
    add(head, new THREE.SphereGeometry(0.03, 10, 8), white, sx * 0.05, 0.01, 0.05).scale.set(0.6, 1, 0.5);
    add(head, new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.1 }), sx * 0.042, 0.02, 0.068);
  }
  const beak = add(head, new THREE.ConeGeometry(0.02, 0.07, 10), orange, 0, -0.012, 0.1); beak.rotation.x = Math.PI / 2;
  const flippers = [];
  for (const sx of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(sx * 0.14, 0.34, 0); inner.add(f); flippers.push(f);
    add(f, new THREE.CapsuleGeometry(0.025, 0.15, 4, 8).translate(0, -0.09, 0), black).scale.z = 0.35;
    f.rotation.z = sx * 0.15;
    add(inner, new THREE.SphereGeometry(0.04, 10, 6), orange, sx * 0.05, 0.012, 0.06).scale.set(0.8, 0.35, 1.5);
  }
  return { g, inner, head, flippers };
}
// a = where it appears, c = where the slide stops, b = where it waddles off to (all at ice level y)
export function slidingPenguin(parent, ups, { a, c, b, y = 0, chance = 0.45, s = 1.4 }) {
  const P = penguin(parent, s); P.g.visible = false;
  let seen = null, on = false; const dir = new V3();
  ups.push((t, dt, sc) => {
    if (!sc) return;
    if (sc.seed !== seen) { seen = sc.seed; on = visit(sc, 3.9) < chance; }
    const st = sc.t - 2, slide = 5.5, rise = 1.2, wd = c.distanceTo(b) / 0.22;
    if (!on || st < 0 || st > slide + rise + wd) { P.g.visible = false; return; }
    P.g.visible = true;
    let lying, k;
    if (st < slide) { k = 1 - (1 - st / slide) ** 2; P.g.position.copy(a).lerp(c, k); lying = 1; dir.subVectors(c, a); }
    else if (st < slide + rise) { P.g.position.copy(c); lying = 1 - easeIO((st - slide) / rise); dir.subVectors(c, a).lerp(new V3().subVectors(b, c), easeIO((st - slide) / rise)); }
    else { k = (st - slide - rise) / wd; P.g.position.copy(c).lerp(b, k); lying = 0; dir.subVectors(b, c); }
    P.g.rotation.y = Math.atan2(dir.x, dir.z);
    P.inner.rotation.x = lying * Math.PI / 2 * 0.94;
    P.inner.position.y = lying * 0.14;
    const w = st > slide + rise ? 1 : 0;
    P.inner.rotation.z = Math.sin(st * 7) * 0.14 * w;
    P.g.position.y = y + Math.abs(Math.sin(st * 7)) * 0.015 * w;
    P.flippers.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * (0.15 + lying * 0.5 + w * (0.25 + Math.sin(st * 7 + i * Math.PI) * 0.15)); f.rotation.x = lying * 0.4; });
    P.head.rotation.x = -lying * 0.9;
  });
  return P;
}

// ---------------------------------------------------------------- an owl in a pine
// A lone pine with an owl on a branch facing `rotY`; the owl turns its head, blinks and sometimes hoots.
export function owlPine(S, ups, camera, { x, y, z, rotY = 0, scale = 0.8, perch = 3.2, hootChance = 0.6 }) {
  const geo = PINES[1];
  const tree = new THREE.Group(); tree.position.set(x, y - 0.15, z); tree.rotation.y = rotY; tree.scale.setScalar(scale); S.add(tree);
  const pm = new THREE.Mesh(geo, MAT.pine); pm.castShadow = true; tree.add(pm);
  const fr = new THREE.Mesh(geo.userData.fronds, MAT.frond); tree.add(fr);
  const r = surfR(geo, perch / scale) + 0.12 / scale;
  const br = add(tree, new THREE.CylinderGeometry(0.02 / scale, 0.035 / scale, r + 0.1 / scale, 6), MAT.bark, 0, perch / scale - 0.02 / scale, (r + 0.1 / scale) / 2); br.rotation.x = Math.PI / 2;
  const g = new THREE.Group(); g.position.set(0, perch / scale, r * 0.92); g.scale.setScalar(1 / scale * 1.15); tree.add(g);
  const brown = figMat(0x6a4a30, { sheen: 0.7, rough: 0.9 }), pale = figMat(0xb89a78, { sheen: 0.6, rough: 0.9 }), dark = figMat(0x3a2818, { sheen: 0.5, rough: 0.9 });
  const body = add(g, new THREE.SphereGeometry(0.1, 18, 14), brown, 0, 0.1, 0); body.scale.set(1, 1.35, 0.95);
  add(g, new THREE.SphereGeometry(0.085, 16, 12), pale, 0, 0.09, 0.035).scale.set(0.9, 1.3, 0.7);
  for (const sx of [-1, 1]) add(g, new THREE.SphereGeometry(0.07, 12, 10), dark, sx * 0.08, 0.1, -0.01).scale.set(0.45, 1.25, 1);
  const head = new THREE.Group(); head.position.y = 0.25; g.add(head);
  add(head, new THREE.SphereGeometry(0.085, 18, 14), brown).scale.set(1.1, 0.95, 1);
  add(head, new THREE.SphereGeometry(0.075, 18, 12), pale, 0, -0.005, 0.045).scale.set(1.1, 0.9, 0.4);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const tuft = add(head, new THREE.ConeGeometry(0.02, 0.07, 5), dark, sx * 0.055, 0.08, 0); tuft.rotation.z = -sx * 0.35;
    const e = add(head, new THREE.SphereGeometry(0.022, 12, 10), new THREE.MeshStandardMaterial({ color: 0x804000, emissive: 0xffa020, emissiveIntensity: 2.4, roughness: 0.1 }), sx * 0.033, 0.01, 0.07);
    add(e, new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.05 }), 0, 0, 0.016);
    eyes.push(e);
  }
  const shine = glow(head, new V3(0, 0.01, 0.1), 0xffa030, 0.22, 0.35);
  add(head, new THREE.ConeGeometry(0.012, 0.03, 6), figMat(0x3a3020, { sheen: 0, rough: 0.5 }), 0, -0.02, 0.085).rotation.x = Math.PI / 2 + 0.4;
  let seen = null, hootAt = -1, look = 0, nextLook = 0, blinkAt = 1, puff = 0; const cp = new V3();
  ups.push((t, dt, sc) => {
    if (!sc) return;
    if (sc.seed !== seen) { seen = sc.seed; hootAt = visit(sc, 6.6) < hootChance ? 4 + visit(sc, 2.2) * 6 : -1; }
    if (sc.t > nextLook) {
      g.updateMatrixWorld(); cp.copy(camera.position); g.worldToLocal(cp);
      look = Math.random() < 0.65 ? Math.max(-1.6, Math.min(1.6, Math.atan2(cp.x, cp.z))) : (Math.random() - 0.5) * 3;
      nextLook = sc.t + 2.5 + Math.random() * 4;
    }
    head.rotation.y += (look - head.rotation.y) * Math.min(1, dt * 2.2);
    head.rotation.z = Math.sin(t * 0.5) * 0.06;
    if (sc.t > blinkAt + 0.16) blinkAt = sc.t + 2 + Math.random() * 3.5;
    const shut = sc.t > blinkAt ? 0.12 : 1;
    for (const e of eyes) e.scale.y = shut;
    shine.material.opacity = shut;
    if (hootAt > 0 && sc.t > hootAt) { hootAt = -1; puff = 1; Music.hoot(); }
    puff = Math.max(0, puff - dt * 0.5);
    body.scale.set(1 + puff * 0.06, 1.35 + puff * 0.04, 0.95 + puff * 0.06);
  });
  return g;
}

// ---------------------------------------------------------------- Rudolph
// Give a reindeer (as returned by reindeer()) a softly glowing red nose that now and then shines bright.
export function rudolph(deer, ups, { every = [8, 15] } = {}) {
  const nose = deer.nose, head = nose.parent;
  nose.material = new THREE.MeshStandardMaterial({ color: 0x600000, emissive: 0xff1808, emissiveIntensity: 1.2, roughness: 0.3 });
  nose.scale.multiplyScalar(1.5);
  const halo = glow(head, nose.position.clone().add(new V3(0, 0, 0.01)), 0xff2010, 0.5, 0.6);
  const L = new THREE.PointLight(0xff2010, 0, 2.5, 2); L.position.copy(nose.position); head.add(L);
  let next = 4, pulse = -10;
  ups.push((t, dt, sc) => {
    const st = sc ? sc.t : t;
    if (st < 0.1) { next = 3 + Math.random() * 3; pulse = -10; }
    if (st > next) { pulse = st; next = st + every[0] + Math.random() * (every[1] - every[0]); }
    const k = st - pulse, p = k >= 0 && k < 1.6 ? Math.sin(k / 1.6 * Math.PI) : 0;
    const base = 0.45 + 0.1 * Math.sin(t * 2.1);
    nose.material.emissiveIntensity = 1 + p * 5;
    halo.material.opacity = base + p * 0.8; halo.scale.setScalar(0.5 + p * 0.9);
    L.intensity = p * 2.5;
  });
}
