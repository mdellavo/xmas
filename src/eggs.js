import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Music } from './audio/music.js';
import { Col, U, V3, lerp } from './core.js';
import { glow } from './lights.js';
import { MAT } from './materials.js';
import { reindeer, sleigh } from './props/animals.js';
import { lantern } from './props/buildings.js';
import { presents } from './props/decor.js';
import { figure } from './props/people.js';
import { GB_MAN } from './scenes/kitchen.js';
import { TEX, canvasTex } from './textures.js';
import { showTitle } from './ui.js';
import { easeBack, easeIO, hsh, rng } from './util/random.js';

// ---------------------------------------------------------------- easter eggs
// ups callbacks receive (t, dt, sc): sc.t is the time since this visit began and sc.seed changes on every visit

// a garden gnome that hides somewhere new on every visit
export function gnome(parent, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s); parent.add(g);
  const M = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const P = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  P(new THREE.CylinderGeometry(0.1, 0.13, 0.16, 16), M(0x1d4a8a), 0, 0.1, 0);
  for (const sx of [-1, 1]) P(new THREE.SphereGeometry(0.045, 10, 8), M(0x3a2410), sx * 0.05, 0.025, 0.04).scale.set(1, 0.6, 1.5);
  P(new THREE.SphereGeometry(0.085, 16, 12), M(0xe8b898, 0.5), 0, 0.25, 0);
  P(new THREE.SphereGeometry(0.025, 10, 8), M(0xe88a78, 0.4), 0, 0.245, 0.085);
  const beard = P(new THREE.ConeGeometry(0.085, 0.2, 16), M(0xf4f0ea, 0.9), 0, 0.15, 0.045); beard.rotation.x = Math.PI + 0.25;
  const hat = P(new THREE.ConeGeometry(0.095, 0.3, 18), M(0xb01418, 0.5), 0, 0.42, -0.01); hat.rotation.x = -0.15; hat.rotation.z = 0.12;
  for (const sx of [-1, 1]) P(new THREE.SphereGeometry(0.009, 6, 5), M(0x101010, 0.3), sx * 0.03, 0.27, 0.078);
  return g;
}
export function hideGnome(parent, ups, spots, s = 1) {
  const g = gnome(parent, s); let seen = null;
  ups.push((t, dt, sc) => {
    if (!sc || sc.seed === seen) return; seen = sc.seed;
    const [x, y, z, ry = 0, par] = spots[Math.floor(hsh(sc.seed * 3.7) * spots.length) % spots.length];
    if (par && g.parent !== par) par.add(g); else if (!par && g.parent !== parent) parent.add(g);
    g.position.set(x, y, z); g.rotation.y = ry + (hsh(sc.seed) - 0.5) * 0.8;
  });
  return g;
}

// an elf peeking over a window sill, who ducks out of sight when the camera comes close
export function elfWindow(house, x, sillY, z, ups, camera, { s = 1, near = 15 } = {}) {
  house.updateMatrixWorld(true);
  const sillW = new V3(x, sillY, z).applyMatrix4(house.matrixWorld).y;
  const clip = [new THREE.Plane(new V3(0, 1, 0), -sillW)];
  const M = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, clippingPlanes: clip });
  const g = new THREE.Group(); g.scale.setScalar(s); house.add(g);
  const P = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); g.add(o); return o; };
  P(new THREE.CapsuleGeometry(0.15, 0.3, 6, 12), M(0x1d7a3a), 0, -0.32, 0);
  const skin = M(0xf0c0a0, 0.5);
  P(new THREE.SphereGeometry(0.15, 18, 14), skin, 0, 0, 0).scale.set(1, 1.05, 0.95);
  for (const sx of [-1, 1]) { const e = P(new THREE.ConeGeometry(0.045, 0.16, 10), skin, sx * 0.17, 0.03, 0); e.rotation.z = -sx * 1.25; }
  P(new THREE.SphereGeometry(0.028, 10, 8), M(0xe07a70, 0.4), 0, -0.01, 0.15);
  for (const sx of [-1, 1]) P(new THREE.SphereGeometry(0.02, 8, 6), M(0x101010, 0.2), sx * 0.055, 0.04, 0.13);
  const hat = P(new THREE.ConeGeometry(0.15, 0.42, 18), M(0x1d7a3a), 0.05, 0.27, -0.02); hat.rotation.z = -0.45;
  P(new THREE.TorusGeometry(0.145, 0.03, 8, 20), M(0xc01818), 0, 0.1, 0).rotation.x = Math.PI / 2;
  P(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd8b040, metalness: 0.9, roughness: 0.25, clippingPlanes: clip }), 0.2, 0.43, -0.02);
  const up = sillY + 0.08 * s, down = sillY - 0.45 * s, wp = new V3(); let k = 0;
  g.position.set(x, down, z);
  ups.push((t, dt) => {
    g.getWorldPosition(wp);
    const curious = Math.sin(t * 0.11) > 0.3 ? 1 : 0, far = camera.position.distanceTo(wp) < near ? 0 : 1;
    k += ((curious * far) - k) * Math.min(1, dt * 0.7);
    g.position.y = lerp(down, up, easeIO(k));
    g.rotation.z = Math.sin(t * 0.3) * 0.1 * k; g.rotation.y = Math.sin(t * 0.17) * 0.2;
  });
  return g;
}

// a red post box stuffed with letters to Santa
export function mailbox(parent, x, y, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const red = new THREE.MeshPhysicalMaterial({ color: 0xa8141a, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 10), MAT.darkWood); post.position.y = 0.5; post.castShadow = true; g.add(post);
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.34, 0.56, 3, 0.04), red); box.position.y = 1.15; box.castShadow = true; g.add(box);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.56, 24, 1, false, 0, Math.PI), red); top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2; top.position.y = 1.32; g.add(top);
  const snowCap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.5, 24, 1, false, -0.9, 1.8), MAT.snow); snowCap.rotation.x = Math.PI / 2; snowCap.position.set(0, 1.335, 0); g.add(snowCap);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.08), MAT.gold); flag.position.set(0.22, 1.4, -0.12); g.add(flag);
  const env = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.8 });
  for (let i = 0; i < 5; i++) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.005, 0.15), env); e.position.set(-0.04 + i * 0.02, 1.13 + i * 0.012, 0.32 + (i % 2) * 0.02); e.rotation.set(0.25 + i * 0.07, (i - 2) * 0.12, (i - 2) * 0.05); g.add(e); }
  const sealM = new THREE.MeshStandardMaterial({ color: 0xc01818, roughness: 0.4 });
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 12), sealM); seal.position.set(0.0, 1.19, 0.38); g.add(seal);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1), new THREE.MeshStandardMaterial({ map: canvasTex(256, 86, (c, w, h) => {
    c.fillStyle = '#d8b25a'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a1a08'; c.font = 'italic 600 30px Georgia, serif'; c.textAlign = 'center'; c.fillText('Letters to', w / 2, 36); c.fillText('Santa', w / 2, 72);
  }), metalness: 0.6, roughness: 0.35 })); plate.position.set(0, 1.12, 0.285); g.add(plate);
  const drift = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.snow); drift.scale.y = 0.35; g.add(drift);
  return g;
}

// carolers with songbooks, swaying, one holding a lantern on a pole
export function carolers(parent, x, y, z, rotY, ups) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const cols = [[0x7a1418, 0x1a3a7a, 0xf0e8d8], [0x1d4a34, 0xa01414, 0xe0a020], [0x2a2a40, 0xf0e8d8, 0xc01010], [0x5a3a20, 0x1d5a34, 0xf0e8d8]];
  const bookM = new THREE.MeshStandardMaterial({ color: 0x6a1010, roughness: 0.6 }), pageM = new THREE.MeshStandardMaterial({ color: 0xf4eedc, roughness: 0.9 });
  const singers = [];
  cols.forEach(([coat, hat, scarf], i) => {
    const s = figure(g, { coat, hat, scarf, trousers: 0x202028, skates: false, long: i % 2 === 1, ponytail: i === 1 });
    const a = (i - 1.5) * 0.32;
    s.g.position.set(Math.sin(a) * 2.2 - 0, 0, Math.cos(a) * 2.2 - 2.2 + (i % 2) * 0.15); s.g.rotation.y = a; s.g.scale.setScalar(i === 2 ? 0.8 : 0.95 + i * 0.03);
    if (i !== 3) {
      for (const sd of [-1, 1]) { s.arms[sd].sh.rotation.set(-0.45, 0, -sd * 0.3); s.arms[sd].el.rotation.set(-1.25, 0, 0); }
      const book = new THREE.Group(); book.position.set(0, 0.3, 0.36); book.rotation.x = -0.9; s.torso.add(book);
      for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.17, 0.008), bookM); c.position.x = sd * 0.06; c.rotation.y = -sd * 0.25; book.add(c); const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.006), pageM); p.position.set(sd * 0.058, 0, 0.006); p.rotation.y = -sd * 0.25; book.add(p); }
    } else {
      s.arms[1].sh.rotation.set(-0.35, 0, -0.05); s.arms[1].el.rotation.set(-1.05, 0, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.9, 6), MAT.darkWood); pole.position.set(0.25, 1.15, 0.3); pole.rotation.x = 0.28; s.g.add(pole);
      lantern(s.g, new V3(0.25, 1.72, 0.62), { scale: 1.8, light: true, intensity: 2.2, ups, glowSize: 0.9 });
    }
    singers.push({ ...s, ph: i * 1.3 });
  });
  ups.push(t => { for (const s of singers) { s.torso.rotation.z = Math.sin(t * 0.7 + s.ph) * 0.04; s.torso.rotation.x = 0.04 + Math.sin(t * 1.4 + s.ph) * 0.015; s.head.rotation.x = -0.15 + Math.sin(t * 1.4 + s.ph) * 0.03; } });
  return g;
}

// a gingerbread man who makes a run for it along the worktop now and then
export function runawayGingerbread(parent, ups, x0, x1, y, z) {
  const gbm = new THREE.MeshStandardMaterial({ map: TEX.gingerbread, roughness: 0.7 }), icing = new THREE.MeshStandardMaterial({ color: 0xfaf6f0, roughness: 0.5 });
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); body.rotation.x = Math.PI / 2; body.position.y = 0.066; g.add(body);
  const m = new THREE.Mesh(GB_MAN, gbm); m.castShadow = true; body.add(m);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), icing); e.position.set(sx * 0.016, 0.036, -0.082); body.add(e); }
  const btn = new THREE.MeshStandardMaterial({ color: 0xc01010, roughness: 0.4 });
  for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), btn); b.position.set(0, 0.036, -0.01 + k * 0.03); body.add(b); }
  g.visible = false;
  ups.push((t, dt, sc) => {
    const ph = (sc ? sc.t : t) - 3, run = 9;
    if (!sc || hsh(sc.seed * 4.3) > 0.5 || ph < 0 || ph > run) { g.visible = false; return; }
    g.visible = true;
    const k = easeIO(ph / run);
    g.position.set(lerp(x0, x1, k), y + Math.abs(Math.sin(ph * 6)) * 0.02, z);
    g.rotation.set(0, 0.6, Math.sin(ph * 6) * 0.14);
    g.scale.setScalar(Math.min(1, ph * 3, (run - ph) * 3));
  });
  return g;
}

// a snow angel and a lost red mitten
export function snowAngel(S, hFn, x, z, rotY) {
  const tex = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const sh = (cx, cy, rx, ry, rot, a) => { c.save(); c.translate(cx, cy); c.rotate(rot); const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(70,90,140,${a})`); gr.addColorStop(0.75, `rgba(70,90,140,${a * 0.7})`); gr.addColorStop(1, 'rgba(70,90,140,0)'); c.scale(rx, ry); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); };
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; sh(128 + Math.sin(a) * 62, 95 - Math.cos(a) * 52, 46, 18, a + Math.PI / 2, 0.16); }   // wing sweep
    for (let i = 0; i < 5; i++) { const a = -0.45 + i * 0.22; sh(128 + Math.sin(a) * 70, 150 + Math.cos(a) * 70, 34, 14, a + Math.PI / 2, 0.14); }   // skirt
    sh(128, 128, 30, 52, 0, 0.42); sh(128, 60, 22, 24, 0, 0.45);
  }, { srgb: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rotY;
  let y = -1e9; for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) y = Math.max(y, hFn(x + dx * 0.9, z + dz * 0.9));
  m.position.set(x, y + 0.02, z); S.add(m);
  const mit = new THREE.Group(); mit.position.set(x + 1.3, hFn(x + 1.3, z + 0.6) + 0.04, z + 0.6); mit.rotation.set(-Math.PI / 2 + 0.1, 0, 0.7); S.add(mit);
  const knit = new THREE.MeshPhysicalMaterial({ color: 0xb01418, roughness: 0.95, sheen: 1, sheenColor: new Col(0xff8080) });
  const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.1, 4, 10), knit); hand.scale.set(1, 1, 0.55); mit.add(hand);
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8), knit); th.position.set(0.06, 0.01, 0); th.rotation.z = -0.6; mit.add(th);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.02, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: 1 })); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.1; cuff.scale.z = 0.55; mit.add(cuff);
}

// presents that appear under the tree one by one
export function popPresents(S, ups, cx, cz, count, spread, delay = 2, every = 1.5) {
  const gs = presents(S, cx, cz, count, spread);
  const glows = gs.map(g => glow(S, g.position.clone().add(new V3(0, 0.25, 0)), 0xffd890, 1.4, 0));
  ups.push((t, dt, sc) => {
    const st = sc ? sc.t : t;
    gs.forEach((g, i) => {
      const k = (st - delay - i * every) / 1.8;
      g.scale.setScalar(Math.max(0.0001, easeBack(k)));
      glows[i].material.opacity = k > 0 && k < 2 ? Math.sin(Math.min(1, k / 2) * Math.PI) * 0.6 : 0;
    });
  });
}

// Santa's sleigh glides down and lands on the ridge of the cabin roof; footprints then appear toward the chimney
export function rooftopSleigh(cab, ups, ridgeY, x0, chimX) {
  const rig = new THREE.Group(); cab.add(rig);
  const inner = new THREE.Group(); inner.scale.setScalar(0.5); rig.add(inner);
  sleigh(inner, { ups });
  reindeer(inner, { z: 3.0, s: 0.95, ups, harness: true, graze: false });
  reindeer(inner, { z: 4.9, s: 0.9, ups, harness: true, graze: false });
  const end = new V3(x0, ridgeY, 0), start = end.clone().add(new V3(-70, 38, -30)), ctl = end.clone().add(new V3(-22, 14, 4));
  const P = new V3(), Q = new V3(), bez = (k, o) => o.set(0, 0, 0).addScaledVector(start, (1 - k) * (1 - k)).addScaledVector(ctl, 2 * k * (1 - k)).addScaledVector(end, k * k);
  const fm = new THREE.MeshStandardMaterial({ color: 0x8a9ac0, roughness: 1, transparent: true, opacity: 0 });
  const prints = [];
  for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), fm.clone()); f.rotation.x = -Math.PI / 2; f.scale.y = 1.7; f.position.set(x0 + 1.4 + i * (chimX - x0 - 1.8) / 11, ridgeY + 0.012, (i % 2 ? 0.08 : -0.08)); cab.add(f); prints.push(f); }
  ups.push((t, dt, sc) => {
    const on = !sc || hsh(sc.seed * 6.1) < 0.6, st = sc ? sc.t : t, k = easeIO((st - 1.5) / 10.5);
    rig.visible = on && st > 1.5;
    bez(k, P); bez(Math.min(1, k + 0.01), Q);
    rig.position.copy(P);
    if (k < 0.995) { rig.rotation.y = Math.atan2(Q.x - P.x, Q.z - P.z); rig.rotation.x = -Math.atan2(Q.y - P.y, Math.hypot(Q.x - P.x, Q.z - P.z)) * 0.6; }
    else { rig.rotation.y += (Math.PI / 2 - rig.rotation.y) * Math.min(1, dt * 2); rig.rotation.x *= 0.9; }
    prints.forEach((f, i) => { f.material.opacity = on ? Math.min(0.5, Math.max(0, (st - 12 - i * 0.25) * 1.2)) : 0; });
  });
  return rig;
}

// "Merry Christmas" written in stars that slowly fade in on some visits
export const CONSTELLATION = (() => {
  const W = 900, H = 180, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.font = 'italic 700 120px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Merry Christmas', W / 2, H / 2);
  const d = g.getImageData(0, 0, W, H).data, pts = [], rnd = rng(77);
  for (let y = 0; y < H; y += 7) for (let x = 0; x < W; x += 7) {
    const jx = x + Math.floor(rnd() * 6), jy = y + Math.floor(rnd() * 6);
    if (d[(jy * W + jx) * 4 + 3] > 140 && rnd() < 0.5) pts.push((jx - W / 2) / W, -(jy - H / 2) / W, rnd());
  }
  return pts;
})();
export function constellation(S, ups, camera, chance = 0.3) {
  const n = CONSTELLATION.length / 3, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = CONSTELLATION[i * 3] * 190; pos[i * 3 + 1] = CONSTELLATION[i * 3 + 1] * 190; seed[i] = CONSTELLATION[i * 3 + 2]; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.time, uA: { value: 0 } },
    vertexShader: `attribute float aSeed; uniform float uTime; varying float vB;
      void main(){ vB = .55 + .45*sin(uTime*(1.1+aSeed*1.7) + aSeed*40.); gl_PointSize = 2.2 + aSeed*2.6; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uA; varying float vB;
      void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); gl_FragColor = vec4(vec3(.85,.9,1.)*a*a*vB*uA*1.6, 1.); }`
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = -5; S.add(pts);
  let seen = null, show = false; const f = new V3();
  ups.push((t, dt, sc) => {
    if (!sc) return;
    if (sc.seed !== seen && sc.t > 0.4) {
      seen = sc.seed; show = hsh(sc.seed * 1.31) < chance;
      camera.getWorldDirection(f); f.y = 0; f.normalize();
      const az = (hsh(sc.seed * 2.7) - 0.5) * 0.5, el = 0.3 + hsh(sc.seed * 5.1) * 0.12;
      f.applyAxisAngle(new V3(0, 1, 0), az);
      const dir = new V3(f.x * Math.cos(el), Math.sin(el), f.z * Math.cos(el));
      pts.position.copy(camera.position).addScaledVector(dir, 600);
      pts.lookAt(camera.position);
    }
    mat.uniforms.uA.value = show ? easeIO((sc.t - 3) / 7) : 0;
  });
}

// secret word: type "jingle" and the snow swirls while every light flashes
export let partyUntil = -1;
export const SECRET = 'jingle'; let typed = '';
export function secretKey(e) {
  if (e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-SECRET.length);
  if (typed === SECRET) { partyUntil = U.time.value + 12; typed = ''; showTitle('Jingle all the way!'); Music.bells(); }
}
