import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Music } from '../audio/music.js';
import { DATE, V3 } from '../core.js';
import { MAT } from '../materials.js';
import { figMat, figure } from '../props/people.js';
import { canvasTex } from '../textures.js';
import { easeIO, hsh } from '../util/random.js';

const visit = (sc, k) => hsh(sc.seed * k);

// ---------------------------------------------------------------- snowballs
// Now and then a snowball arcs in from beside the camera and bursts against something in view.
// targets: { c: V3, r } (a sphere, e.g. a snowman) or { p: V3, n: V3 } (a wall).
const SPLAT = canvasTex(128, 128, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = '#fff';
  g.beginPath(); g.arc(w / 2, h / 2, 26, 0, 7); g.fill();
  for (let i = 0; i < 14; i++) { const a = i / 14 * 7 + Math.random() * 0.3, r = 26 + Math.random() * 30; g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 4 + Math.random() * 7, 0, 7); g.fill(); }
});
export function snowballs(S, ups, camera, targets, { every = [14, 28], first = [4, 9] } = {}) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), MAT.snow); ball.visible = false; S.add(ball);
  const N = 40, bp = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) vel.push(new V3());
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  const burst = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xeef2ff, size: 0.05, transparent: true, depthWrite: false }));
  burst.frustumCulled = false; burst.visible = false; S.add(burst);
  const splats = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: SPLAT, transparent: true, depthWrite: false, roughness: 0.9, color: 0xf4f6ff, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; S.add(m); return m; });
  let si = 0, next = 0, fly = null, bt = -1, last = -1;
  const f = new V3(), rgt = new V3(), up = new V3(0, 1, 0), P = new V3(), N0 = new V3();
  ups.push((t, dt) => {
    if (t - last > 1) { next = t + first[0] + Math.random() * (first[1] - first[0]); fly = null; bt = -1; ball.visible = burst.visible = false; for (const s of splats) s.visible = false; }
    last = t;
    if (!fly && t > next) {
      camera.getWorldDirection(f);
      let best = null, bd = 0.8;
      for (const tg of targets) {
        const c = tg.c || tg.p, d = c.distanceTo(camera.position), dot = f.dot(c.clone().sub(camera.position).normalize());
        if (d < 32 && d > 3 && dot > bd) { bd = dot; best = tg; }
      }
      next = t + every[0] + Math.random() * (every[1] - every[0]);
      if (best) {
        if (best.c) { N0.copy(camera.position).sub(best.c); N0.y = 0; N0.normalize(); P.copy(best.c).addScaledVector(N0, best.r); }
        else { P.copy(best.p); N0.copy(best.n); }
        rgt.crossVectors(f, up).normalize();
        const side = Math.random() < 0.5 ? -1 : 1;
        const from = camera.position.clone().addScaledVector(rgt, side * 1.6).addScaledVector(up, -0.4).addScaledVector(f, 0.6);
        fly = { t0: t, from, to: P.clone(), n: N0.clone(), dur: 1.05 };
        Music.whoosh();
      }
    }
    if (fly) {
      const k = (t - fly.t0) / fly.dur;
      if (k < 1) {
        ball.visible = true; ball.position.copy(fly.from).lerp(fly.to, k); ball.position.y += Math.sin(k * Math.PI) * 1.1;
      } else {
        ball.visible = false; bt = t;
        for (let i = 0; i < N; i++) {
          bp[i * 3] = fly.to.x; bp[i * 3 + 1] = fly.to.y; bp[i * 3 + 2] = fly.to.z;
          vel[i].set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(1.6).addScaledVector(fly.n, 1.2 + Math.random());
        }
        const s = splats[si++ % splats.length]; s.visible = true; s.material.opacity = 0.95;
        s.position.copy(fly.to).addScaledVector(fly.n, 0.012); s.lookAt(fly.to.clone().add(fly.n)); s.rotation.z = Math.random() * 6; s.userData.t0 = t;
        fly = null;
      }
    }
    if (bt > 0) {
      const k = t - bt;
      if (k > 0.9) { burst.visible = false; bt = -1; }
      else {
        burst.visible = true; burst.material.opacity = 1 - k / 0.9;
        for (let i = 0; i < N; i++) { vel[i].y -= 9.8 * dt; bp[i * 3] += vel[i].x * dt; bp[i * 3 + 1] += vel[i].y * dt; bp[i * 3 + 2] += vel[i].z * dt; }
        bg.attributes.position.needsUpdate = true;
      }
    }
    for (const s of splats) if (s.visible) { const a = t - s.userData.t0; s.material.opacity = 0.95 * Math.min(1, Math.max(0, (14 - a) / 4)); if (a > 14) s.visible = false; }
  });
}

// ---------------------------------------------------------------- the snowman's hat blows off
// sm is a snowman() group; on some visits a gust lifts the hat, tumbles it and drops it in the snow.
export function blowHat(sm, ups, { chance = 0.4, land = new V3(1.35, 0.22, 0.55) } = {}) {
  const h = sm.userData.hat, p0 = h.position.clone();
  let seen = null, on = false, t0 = 0;
  ups.push((t, dt, sc) => {
    if (!sc) return;
    if (sc.seed !== seen) { seen = sc.seed; on = visit(sc, 9.3) < chance; t0 = 4 + visit(sc, 1.7) * 5; }
    const k = on ? Math.min(1, Math.max(0, (sc.t - t0) / 1.9)) : 0;
    const e = 1 - (1 - k) ** 2;
    h.position.copy(p0).lerp(land, e); h.position.y += Math.sin(k * Math.PI) * 0.7;
    h.rotation.set(0.3 * e + Math.sin(k * Math.PI) * 1.2, k * 2.2, (Math.PI / 2) * e + Math.sin(k * Math.PI) * 1.8);
  });
}

// ---------------------------------------------------------------- a cuckoo clock that shows the real time
export function cuckooClock(parent, pos, rotY, ups, { chance = 0.55 } = {}) {
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY; parent.add(g);
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 0.8 });
  const B = (w, h, d, x, y, z, m = wood, par = g) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.15), m); b.position.set(x, y, z); b.castShadow = true; par.add(b); return b; };
  B(0.34, 0.4, 0.15, 0, 0, 0.075);
  for (const s of [-1, 1]) { const r = B(0.26, 0.025, 0.2, s * 0.1, 0.25, 0.08); r.rotation.z = -s * 0.6; }
  B(0.05, 0.05, 0.02, 0, 0.36, 0.16, wood).rotation.z = Math.PI / 4;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: 0x2a4a1a, roughness: 0.7 })); l.scale.set(1.4, 0.6, 0.4); l.position.set(s * (0.13 + i * 0.02), -0.05 + i * 0.09, 0.155); l.rotation.z = s * (0.6 + i * 0.3); g.add(l); }
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#efe4c8'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill();
    c.strokeStyle = '#3a2410'; c.lineWidth = 6; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, 0, 7); c.stroke();
    c.fillStyle = '#2a1808'; c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i / 12 * Math.PI * 2; c.fillText(n, w / 2 + Math.sin(a) * 92, h / 2 - Math.cos(a) * 92); });
  }) }));
  face.position.set(0, -0.04, 0.152); g.add(face);
  const hand = (len, wd) => { const p = new THREE.Group(); p.position.set(0, -0.04, 0.156); g.add(p); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, 0.004).translate(0, len / 2 - 0.01, 0), dark); p.add(m); return p; };
  const hh = hand(0.055, 0.012), mh = hand(0.08, 0.007);
  // door and bird
  B(0.075, 0.075, 0.01, 0, 0.135, 0.15, dark);
  const doors = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.037, 0.135, 0.158); g.add(p); B(0.037, 0.07, 0.008, -s * 0.0185, 0, 0, wood, p); return p; });
  const bird = new THREE.Group(); bird.position.set(0, 0.13, 0.1); g.add(bird);
  const bm = figMat(0x7a5a30, { sheen: 0.4, rough: 0.7 });
  bird.add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bm)).scale.set(0.9, 0.9, 1.3);
  const bh = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), bm); bh.position.set(0, 0.016, 0.02); bird.add(bh);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.02, 6), MAT.gold); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.016, 0.042); bird.add(bk);
  // pendulum and pine-cone weights on chains
  const pend = new THREE.Group(); pend.position.set(0, -0.2, 0.06); g.add(pend);
  pend.add(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.26, 0.004).translate(0, -0.13, 0), MAT.gold));
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 24), MAT.gold); bob.rotation.x = Math.PI / 2; bob.position.y = -0.27; pend.add(bob);
  for (const [x, l] of [[-0.06, 0.38], [0.06, 0.3]]) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, l, 4), MAT.gold); ch.position.set(x, -0.2 - l / 2, 0.05); g.add(ch);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.1, 10), wood); cone.position.set(x, -0.2 - l - 0.05, 0.05); g.add(cone);
  }
  let seen = null, at = -1, played = false;
  ups.push((t, dt, sc) => {
    pend.rotation.z = Math.sin(t * Math.PI / 0.75) * 0.22;
    const d = DATE.now(), h = d.getHours() % 12, m = d.getMinutes(), s = d.getSeconds();
    mh.rotation.z = -(m + s / 60) / 60 * Math.PI * 2; hh.rotation.z = -(h + m / 60) / 12 * Math.PI * 2;
    if (!sc) return;
    if (sc.seed !== seen) { seen = sc.seed; at = visit(sc, 4.4) < chance ? 5 + visit(sc, 8.8) * 3 : -1; played = false; }
    const k = at > 0 ? sc.t - at : -1;
    const open = k < 0 ? 0 : Math.min(1, k / 0.3, Math.max(0, (3.3 - k) / 0.3));
    doors.forEach((p, i) => { p.rotation.y = (i ? 1 : -1) * open * 1.6 * -1; });
    const out = k < 0 ? 0 : Math.min(1, Math.max(0, (k - 0.2) / 0.3), Math.max(0, (3.0 - k) / 0.3));
    const bobk = k > 0.5 && k < 3 ? Math.max(0, Math.sin((k - 0.5) / 0.9 * Math.PI * 2)) : 0;
    bird.position.z = 0.1 + out * 0.075 + bobk * 0.012; bird.rotation.x = -bobk * 0.35;
    if (k > 0.45 && !played) { played = true; Music.cuckoo(); }
  });
  return g;
}

// ---------------------------------------------------------------- a couple under the mistletoe
export function mistletoeCouple(S, ups, { x, z, rotY = 0, ceiling = 4.4, chance = 0.55 }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; S.add(g);
  const gap = 0.5;
  const a = figure(g, { coat: 0x8a1418, hat: 0xf0e8d8, scarf: 0xf0e8d8, trousers: 0x1a1a24, skates: false });
  const b = figure(g, { coat: 0x1d4a34, hat: 0xa01414, scarf: 0xe0a020, trousers: 0x2a2a3a, skates: false, long: true, ponytail: true, scale: 0.93 });
  a.g.position.x = -gap / 2; a.g.rotation.y = Math.PI / 2; b.g.position.x = gap / 2; b.g.rotation.y = -Math.PI / 2;
  // the sprig, hanging from the ceiling on a ribbon
  const sy = 2.25;
  const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, ceiling - sy, 4), MAT.red); rib.position.set(0, (ceiling + sy) / 2, 0); g.add(rib);
  const sprig = new THREE.Group(); sprig.position.y = sy; g.add(sprig);
  const leaf = new THREE.MeshStandardMaterial({ color: 0x4a7a2a, roughness: 0.6 }), berry = new THREE.MeshPhysicalMaterial({ color: 0xf4f0e0, roughness: 0.2, clearcoat: 1 });
  for (let i = 0; i < 16; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), leaf); const a2 = i * 2.4, r = 0.04 + (i % 3) * 0.02; l.position.set(Math.cos(a2) * r, -0.04 - (i % 4) * 0.025, Math.sin(a2) * r); l.scale.set(0.5, 0.25, 1.3); l.rotation.set(i, a2, 0.5); sprig.add(l); }
  for (let i = 0; i < 9; i++) { const be = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), berry); be.position.set(Math.cos(i * 2.1) * 0.04, -0.08 - (i % 3) * 0.02, Math.sin(i * 2.1) * 0.04); sprig.add(be); }
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 12), MAT.red); bow.scale.set(1.6, 1, 1); bow.position.y = 0.01; sprig.add(bow);
  // a puff of warm sparkles at the moment
  const N = 40, sp = new Float32Array(N * 3), sv = [];
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffb0a0, size: 0.035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.visible = false; g.add(sparks);
  for (let i = 0; i < N; i++) sv.push(new V3((Math.random() - 0.5) * 0.4, 0.2 + Math.random() * 0.35, (Math.random() - 0.5) * 0.4));
  let seen = null, at = -1, chimed = false;
  ups.push((t, dt, sc) => {
    sprig.rotation.y = Math.sin(t * 0.4) * 0.2;
    if (!sc) return;
    if (sc.seed !== seen) { seen = sc.seed; at = visit(sc, 5.2) < chance ? 4.5 + visit(sc, 3.3) * 3 : -1; chimed = false; delete sparks.userData.t0; }
    const k = at > 0 ? sc.t - at : -1;
    const lean = k < 0 ? 0 : easeIO(Math.min(k / 1.8, (6.4 - k) / 1.8, 1));
    for (const [f, sd] of [[a, 1], [b, -1]]) {
      f.torso.rotation.x = 0.02 + lean * 0.27; f.head.rotation.set(-0.05 * lean, 0, sd * 0.18 * lean);
      for (const s of [-1, 1]) { f.arms[s].sh.rotation.set(0.05 - lean * 0.75, 0, s * (0.1 + lean * 0.35)); f.arms[s].el.rotation.set(-0.15 - lean * 0.6, 0, 0); }
      f.head.position.y = 0.7;
    }
    if (lean > 0.95 && !chimed) {
      chimed = true; Music.chime();
      for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - 0.5) * 0.15; sp[i * 3 + 1] = 1.72; sp[i * 3 + 2] = (Math.random() - 0.5) * 0.15; }
      sparks.userData.t0 = sc.t;
    }
    const sk = sparks.userData.t0 !== undefined ? sc.t - sparks.userData.t0 : 99;
    sparks.visible = sk < 2.5;
    if (sparks.visible) {
      for (let i = 0; i < N; i++) { sp[i * 3] += sv[i].x * dt; sp[i * 3 + 1] += sv[i].y * dt; sp[i * 3 + 2] += sv[i].z * dt; }
      sg.attributes.position.needsUpdate = true; sparks.material.opacity = 1 - sk / 2.5;
    }
  });
  return g;
}
