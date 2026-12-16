import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Col, V3 } from '../core.js';
import { frostGrow, lightShaft } from '../fx/atmosphere.js';
import { bulbs, flicker, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { C, PAL } from '../palette.js';
import { candle, smoke, snowfall } from '../particles.js';
import { frostGlass, house } from '../props/buildings.js';
import { presents, xmasTree } from '../props/decor.js';
import { lathe } from '../props/people.js';
import { sky } from '../sky.js';
import { terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { R, fbm, reseed, rr } from '../util/random.js';
import { shell } from './shell.js';

// ================================================================ SCENE — the snow globe on the windowsill
export function sceneSnowGlobe() {
  reseed(144);
  const sc = shell({ fog: 0x0a0e1c, fogD: 0.004, moonDir: [0.3, 0.6, -1], moonI: 0.5, moonCol: 0x9ab0ff, hemiSky: 0x40302a, hemiGround: 0x1a100c, hemiI: 0.25, shadowExtent: 3, shadowCenter: new V3(0, 1, 0),
    env: { top: 0x1a0c08, hor: 0x2a1a14, bot: 0x140a06, blobs: [[0xff9040, 4, 10], [0xffc080, 3, 6], [0x8090ff, 2, 4]] }, envI: 0.7, fov: 38 });
  const { S, camera, ups } = sc;
  const MOON = [0.25, 0.3, -1];
  sky(S, { top: 0x01030c, mid: 0x081436, hor: 0x1c3060, moon: MOON, aurora: 0.25 });
  // the view outside: a snowy village far below the window
  const out = (x, z) => (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 6 - 6;
  terrain(S, 400, 120, out, MAT.snow, 0, -150);
  for (let i = 0; i < 14; i++) { const x = rr(-60, 60), z = rr(-160, -40); house(S, { x, z, rotY: rr(-0.4, 0.4), w: rr(5, 8), d: 6, h: rr(4, 8), roofH: 2.6, wall: 0x6a3a2a, ups, colors: PAL.warm, y: out(x, z) }); }
  const far = []; for (let i = 0; i < 300; i++) { const x = rr(-120, 120), z = rr(-260, -60); far.push(new V3(x, out(x, z) + rr(0.5, 4), z)); }
  bulbs(S, far, { colors: [C(1, .55, .2), C(1, .62, .3), C(.9, .1, .1), C(.1, .8, .2)], size: 0.6, intensity: 4, random: true });
  snowfall(S, { center: new V3(0, 2, -8), box: new V3(20, 10, 12), speed: 0.6, count: 1600 });
  // the window and the wall around it
  const wallM = new THREE.MeshStandardMaterial({ map: TEX.plaster, color: 0xd8c8b0, roughness: 0.9 });
  const B = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; S.add(b); return b; };
  const wx = 1.1, wy0 = 1.05, wy1 = 2.45, WZ = -0.38;
  B(6, wy0, 0.3, 0, wy0 / 2, WZ - 0.15, wallM); B(6, 1.6, 0.3, 0, wy1 + 0.8, WZ - 0.15, wallM);
  B(2.4, wy1 - wy0, 0.3, -wx - 1.2, (wy0 + wy1) / 2, WZ - 0.15, wallM); B(2.4, wy1 - wy0, 0.3, wx + 1.2, (wy0 + wy1) / 2, WZ - 0.15, wallM);
  const frameM = new THREE.MeshStandardMaterial({ color: 0xeae2d2, roughness: 0.5 });
  B(2 * wx + 0.16, 0.08, 0.12, 0, wy1, WZ, frameM); B(0.08, wy1 - wy0, 0.12, -wx, (wy0 + wy1) / 2, WZ, frameM); B(0.08, wy1 - wy0, 0.12, wx, (wy0 + wy1) / 2, WZ, frameM);
  B(0.05, wy1 - wy0, 0.06, 0, (wy0 + wy1) / 2, WZ, frameM); B(2 * wx, 0.05, 0.06, 0, (wy0 + wy1) / 2 + 0.2, WZ, frameM);
  for (const s of [-1, 1]) {
    const fg = new THREE.Mesh(new THREE.PlaneGeometry(wx - 0.05, wy1 - wy0), frostGlass(wx - 0.05, wy1 - wy0, { col: 0xdde6ff, bright: 0.45, edge: 0.22 }));
    fg.position.set(s * wx / 2, (wy0 + wy1) / 2, WZ + 0.01); S.add(fg); frostGrow(fg.material, ups, { from: 0.2, over: 15 });
  }
  // sill
  const sill = new THREE.Mesh(new RoundedBoxGeometry(2 * wx + 0.6, 0.06, 0.75, 2, 0.02), new THREE.MeshStandardMaterial({ map: TEX.boards, color: 0xc8a080, roughness: 0.45 }));
  sill.position.set(0, wy0 - 0.03, 0); sill.receiveShadow = true; S.add(sill);
  const Y = wy0;
  // curtains
  const cm = new THREE.MeshPhysicalMaterial({ color: 0x6a0f14, roughness: 0.8, sheen: 1, sheenColor: new Col(0xff8080), side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const cg = new THREE.PlaneGeometry(0.6, 2.4, 30, 1); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26) * 0.05); cg.computeVertexNormals(); const c = new THREE.Mesh(cg, cm); c.position.set(s * (wx + 0.35), 1.85, WZ + 0.15); c.castShadow = true; S.add(c); }
  lightString(S, [new V3(-wx - 0.05, wy0 + 0.05, WZ + 0.08), new V3(-wx - 0.05, wy1 + 0.05, WZ + 0.08), new V3(wx + 0.05, wy1 + 0.05, WZ + 0.08), new V3(wx + 0.05, wy0 + 0.05, WZ + 0.08)], { perSeg: 22, sag: 0.04, colors: PAL.warm, size: 0.018, intensity: 5, wire: false });
  // the snow globe
  const globe = new THREE.Group(); globe.position.set(0, Y, 0.02); S.add(globe);
  const wood = new THREE.MeshStandardMaterial({ map: TEX.boards, color: 0x5a2a14, roughness: 0.35 });
  const base = new THREE.Mesh(lathe([[0.001, 0], [0.2, 0], [0.205, 0.02], [0.19, 0.05], [0.17, 0.11], [0.165, 0.13], [0.001, 0.13]], 48), wood); base.castShadow = true; globe.add(base);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.006, 8, 64), MAT.gold); band.rotation.x = Math.PI / 2; band.position.y = 0.06; globe.add(band);
  const R0 = 0.22, GC = new V3(0, 0.13 + R0 * 0.86, 0);
  const inner = new THREE.Group(); inner.position.copy(GC); globe.add(inner);
  const floorY = -R0 * 0.86 + 0.01;
  const snowFloor = new THREE.Mesh(new THREE.SphereGeometry(R0 * 0.52, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.snow); snowFloor.scale.set(1, 0.18, 1); snowFloor.position.y = floorY; inner.add(snowFloor);
  const tiny = new THREE.Group(); tiny.position.y = floorY + 0.01; tiny.scale.setScalar(0.016); inner.add(tiny);
  house(tiny, { x: -2.5, z: -2, rotY: 0.4, w: 5, d: 5, h: 3.4, roofH: 2.2, wall: 0x8c2a1e, ups, colors: PAL.multi, chimney: false });
  house(tiny, { x: 3.4, z: -1.5, rotY: -0.5, w: 4, d: 4, h: 2.8, roofH: 1.8, wall: 0x2f6f6b, ups, colors: PAL.warm, chimney: false });
  xmasTree(tiny, { x: 0.6, z: 3, height: 6, radius: 2.2, snow: 0.5, nBulbs: 160, nOrn: 0, colors: PAL.multi, bulbSize: 0.14, ups, lights: 0, seed: 141 });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R0, 64, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.06, ior: 1.45, specularIntensity: 1, envMapIntensity: 1.4, clearcoat: 1 }));
  glass.position.copy(GC); globe.add(glass);
  // the snow inside: shaken up every so often, then it settles on the floor of the globe
  const N = 700, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  const floorAt = (x, z) => floorY + 0.008 + Math.max(0, R0 * 0.52 * 0.18 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (R0 * 0.52) ** 2)));
  for (let i = 0; i < N; i++) { const a = R() * 7, r = Math.sqrt(R()) * R0 * 0.8; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 2] = Math.sin(a) * r; pos[i * 3 + 1] = floorAt(pos[i * 3], pos[i * 3 + 2]); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flakes = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.006, transparent: true, opacity: 0.95, depthWrite: false })); flakes.frustumCulled = false; inner.add(flakes);
  let shakeAt = -1, last = -1;
  ups.push((t, dt, s) => {
    if (!s) return;
    if (s.t < last) shakeAt = -1;
    last = s.t;
    if (shakeAt < 0 || s.t - shakeAt > 13) {
      shakeAt = s.t + 1.2;
      for (let i = 0; i < N; i++) { const x = pos[i * 3], z = pos[i * 3 + 2]; vel[i * 3] = -z * 6 + (R() - 0.5) * 0.4; vel[i * 3 + 1] = 0.5 + R() * 0.9; vel[i * 3 + 2] = x * 6 + (R() - 0.5) * 0.4; }
    }
    const k = s.t - shakeAt, shaking = k > -1.2 && k < 0;
    globe.rotation.z = shaking ? Math.sin(k * 14) * 0.06 * Math.sin((k + 1.2) / 1.2 * Math.PI) : Math.sin(Math.max(0, k) * 9) * 0.02 * Math.exp(-Math.max(0, k) * 3);
    globe.rotation.x = shaking ? Math.cos(k * 11) * 0.03 : 0;
    if (k < 0) return;
    const drag = Math.exp(-dt * 2.2), sw = Math.exp(-k * 0.4);
    for (let i = 0; i < N; i++) {
      const j = i * 3; let x = pos[j], y = pos[j + 1], z = pos[j + 2];
      const fl = floorAt(x, z);
      if (y <= fl && vel[j + 1] <= 0) { pos[j + 1] = fl; continue; }
      vel[j] = vel[j] * drag + (-z * 0.6 * sw) * dt; vel[j + 2] = vel[j + 2] * drag + (x * 0.6 * sw) * dt;
      vel[j + 1] = vel[j + 1] * drag - 0.09 * dt;
      vel[j + 1] = Math.max(vel[j + 1], -0.03 - (i % 7) * 0.003);
      x += vel[j] * dt; y += vel[j + 1] * dt; z += vel[j + 2] * dt;
      const r = Math.hypot(x, y, z); if (r > R0 * 0.95) { const f = R0 * 0.95 / r; x *= f; y *= f; z *= f; vel[j] *= -0.3; vel[j + 2] *= -0.3; }
      pos[j] = x; pos[j + 1] = Math.max(y, fl); pos[j + 2] = z;
    }
    pg.attributes.position.needsUpdate = true;
  });
  // things on the sill: candles, a mug of cocoa, holly, a small present, a pine cone
  for (const [x, z, h] of [[-0.62, -0.05, 0.22], [-0.5, 0.08, 0.14], [0.72, -0.08, 0.18]]) candle(S, x, Y, z, h, 0.03);
  const cl = new THREE.PointLight(0xff9a4a, 1.2, 0, 2); cl.position.set(-0.55, Y + 0.35, 0.05); S.add(cl); flicker(ups, cl, 1.2, 0.25, 1.4);
  const cl2 = new THREE.PointLight(0xff9a4a, 0.7, 0, 2); cl2.position.set(0.72, Y + 0.3, -0.05); S.add(cl2); flicker(ups, cl2, 0.7, 0.25, 1.3);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 24), new THREE.MeshPhysicalMaterial({ color: 0xb01818, roughness: 0.3, clearcoat: 1 })); mug.position.set(0.42, Y + 0.05, 0.14); mug.castShadow = true; S.add(mug);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16), mug.material); handle.position.set(0.47, Y + 0.055, 0.14); S.add(handle);
  const cocoa = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), new THREE.MeshStandardMaterial({ color: 0x3a1a0a, roughness: 0.3 })); cocoa.rotation.x = -Math.PI / 2; cocoa.position.set(0.42, Y + 0.095, 0.14); S.add(cocoa);
  smoke(S, new V3(0.42, Y + 0.1, 0.14), { count: 22, height: 0.35, spread: 0.05, size: 0.07, color: 0xe0e4ee, opacity: 0.2, rate: 0.28, wind: new V3(0.02, 0, 0.03) });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x0e3a1c, roughness: 0.4 }), berry = new THREE.MeshPhysicalMaterial({ color: 0xb00810, roughness: 0.2, clearcoat: 1 });
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), leaf); l.scale.set(1.6, 0.2, 0.7); l.position.set(-0.3 + i * 0.03, Y + 0.01, 0.2 + (i % 2) * 0.03); l.rotation.y = i * 1.3; S.add(l); }
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), berry); b.position.set(-0.25 + i * 0.015, Y + 0.02, 0.21 + i * 0.01); S.add(b); }
  const pr = presents(S, 0.78, 0.18, 1, 0.01, Y); if (pr[0]) pr[0].scale.setScalar(0.35);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 10), MAT.bark); cone.rotation.z = Math.PI / 2; cone.position.set(-0.85, Y + 0.03, 0.15); S.add(cone);
  // room light from behind the camera, moonlight through the window
  const room = new THREE.PointLight(0xffb070, 2.2, 0, 2); room.position.set(0.8, 2.1, 2.2); S.add(room);
  lightShaft(S, { pos: new V3(0.2, wy1, WZ - 0.4), dir: new V3(-0.15, -0.75, 1), length: 2.6, r0: 0.6, r1: 1.0, color: 0x9ab4ff, intensity: 0.05, dust: 0.5 });
  return { title: 'The Snow Globe', S, camera, ups, exposure: 1.15, bloom: [0.4, 0.3, 1.0], dof: 1.2,
    grade: { tint: [1.03, 1, 0.96], sat: 1.05, con: 1.03 },
    amb: { wind: 0.25, fire: 0.08 },
    orbit: { target: new V3(0, Y + 0.3, 0), radius: [1.05, 1.45], height: [Y + 0.32, Y + 0.6], angle: [-0.55, 0.55], pan: [0.2, 0.06, 0.08] } };
}
