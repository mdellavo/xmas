import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Col, V3 } from '../core.js';
import { hideGnome } from '../eggs.js';
import { breath, footprints } from '../fx/atmosphere.js';
import { flicker, glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { smoke, snowfall } from '../particles.js';
import { lantern, m4set } from '../props/buildings.js';
import { figure } from '../props/people.js';
import { sky } from '../sky.js';
import { mountains, terrain } from '../terrain.js';
import { R, fbm, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// a sled dog curled up asleep, nose tucked into its tail
function sleepingDog(parent, ups, { x, y, z, rotY, col = 0x6a6058, pale = 0xe8e2d8, s = 1 }) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(s); parent.add(g);
  const fur = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.95, sheen: 1, sheenColor: new Col(0x9a9088) }), light = new THREE.MeshPhysicalMaterial({ color: pale, roughness: 0.95, sheen: 1 });
  const sph = new THREE.SphereGeometry(1, 20, 14);
  const body = new THREE.Mesh(sph, fur); body.scale.set(0.42, 0.24, 0.36); body.position.y = 0.2; body.castShadow = true; g.add(body);
  const belly = new THREE.Mesh(sph, light); belly.scale.set(0.3, 0.16, 0.26); belly.position.set(0.12, 0.14, 0.08); g.add(belly);
  const head = new THREE.Group(); head.position.set(0.28, 0.2, 0.22); head.rotation.y = 0.9; g.add(head);
  const sk = new THREE.Mesh(sph, fur); sk.scale.set(0.15, 0.13, 0.16); head.add(sk);
  const mz = new THREE.Mesh(sph, light); mz.scale.set(0.08, 0.07, 0.1); mz.position.set(0, -0.03, 0.14); head.add(mz);
  const nose = new THREE.Mesh(sph, new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.3 })); nose.scale.setScalar(0.025); nose.position.set(0, -0.01, 0.235); head.add(nose);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), fur); e.position.set(sx * 0.08, 0.12, -0.02); e.rotation.set(-0.3, 0, -sx * 0.25); head.add(e); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 16, Math.PI * 1.1), light); tail.rotation.set(Math.PI / 2, 0, 0.6); tail.position.set(0.02, 0.18, 0.12); g.add(tail);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.3), MAT.snow); cap.scale.set(0.3, 0.16, 0.24); cap.position.set(-0.08, 0.26, -0.06); g.add(cap);
  const ph = R() * 10, rate = rr(0.9, 1.3);
  ups.push(t => { const b = Math.sin(t * rate + ph); body.scale.y = 0.24 * (1 + b * 0.04); body.scale.x = 0.42 * (1 + b * 0.02); head.rotation.z = Math.max(0, Math.sin(t * 0.13 + ph) - 0.93) * 4; });
  breath(head, ups, { every: 3.6 + R(), ph, size: 0.14 });
  return g;
}

// ================================================================ SCENE — the arctic camp under the aurora
export function sceneArctic() {
  reseed(354);
  const sc = shell({ fog: 0x081026, fogD: 0.004, moonDir: [0.6, 0.35, -0.5], moonI: 0.55, moonCol: 0x8ea8ff, hemiSky: 0x20406a, hemiGround: 0x101420, hemiI: 0.55, shadowExtent: 24,
    env: { top: 0x050a20, hor: 0x1a3a50, bot: 0x202838, blobs: [[0x30ff90, 6, 18], [0xffa040, 3, 4]] }, envI: 0.6 });
  const { S, camera, ups } = sc;
  const MOON = [0.6, 0.18, -0.75];
  const skyM = sky(S, { top: 0x01030c, mid: 0x04102a, hor: 0x123050, moon: MOON, moonI: 0.6, aurora: 1.8, glow: 0x0a2030, milky: 1.4 });
  const hFn = (x, z) => (fbm(x * 0.02 + 5, z * 0.02, 4) - 0.5) * 3.2 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 10, 50) + (fbm(x * 0.25, z * 0.12, 3) - 0.5) * 0.35;
  terrain(S, 500, 220, hFn);
  mountains(S, { rIn: 260, rOut: 500, height: 70, seed: 121, tint: 1.1 });
  // the igloo: rings of snow blocks spiralling up to a cap, an entrance tunnel, a warm glow inside
  const IX = 0, IZ = -2, IR = 2.4, ig = new THREE.Group(); ig.position.set(IX, hFn(IX, IZ) - 0.05, IZ); S.add(ig);
  const blockM = new THREE.MeshStandardMaterial({ color: 0xe8eef8, roughness: 0.8, emissive: 0xff9a50, emissiveIntensity: 0.06 });
  const rows = 8, mats = []; let n = 0;
  for (let k = 0; k < rows; k++) { const ph = (k + 0.5) / rows * Math.PI / 2 * 0.92, rr0 = IR * Math.cos(ph), cnt = Math.max(5, Math.round(Math.PI * 2 * rr0 / 0.62)); mats.push([k, ph, rr0, cnt]); n += cnt; }
  const blocks = new THREE.InstancedMesh(new RoundedBoxGeometry(0.58, 0.36, 0.32, 2, 0.05), blockM, n); let bi = 0;
  for (const [k, ph, rr0, cnt] of mats) for (let i = 0; i < cnt; i++) {
    const a = (i + (k % 2) * 0.5) / cnt * Math.PI * 2;
    if (k < 3 && Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.32) { m4set(blocks, bi++, new V3(0, -9, 0)); continue; }   // doorway
    const p = new V3(Math.cos(a) * rr0, IR * Math.sin(ph), Math.sin(a) * rr0);
    m4set(blocks, bi++, p, new THREE.Euler(-ph, -a + Math.PI / 2, 0, 'YXZ'), new V3(1 + rr(-0.06, 0.06), 1, 1));
  }
  blocks.castShadow = true; ig.add(blocks);
  const capS = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), blockM); capS.position.y = IR * 0.98; ig.add(capS);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(IR - 0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a1a08, side: THREE.BackSide })); ig.add(inner);
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.6, 20, 1, true, Math.PI / 2, Math.PI), blockM); tunnel.rotation.x = Math.PI / 2; tunnel.material = blockM.clone(); tunnel.material.side = THREE.DoubleSide; tunnel.position.set(0, 0, IR + 0.5); ig.add(tunnel);
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.72, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: new Col(0xffa050).multiplyScalar(1.6) })); door.position.set(0, 0, IR - 0.1); ig.add(door);
  const inL = new THREE.PointLight(0xffa050, 14, 0, 2); inL.position.set(0, 0.6, IR + 1.6); ig.add(inL); flicker(ups, inL, 14, 0.12, 0.8);
  glow(ig, new V3(0, 0.4, IR + 1.2), 0xffa050, 4, 0.4);
  // a canvas tent with a stovepipe, lit from inside
  const TX = 6.5, TZ = -6, tent = new THREE.Group(); tent.position.set(TX, hFn(TX, TZ), TZ); tent.rotation.y = -0.6; S.add(tent);
  const can = new THREE.Mesh(new THREE.ConeGeometry(2, 3.2, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.9, emissive: 0xff8a3a, emissiveIntensity: 0.35, side: THREE.DoubleSide })); can.position.y = 1.6; can.castShadow = true; tent.add(can);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 6), MAT.darkWood); p.position.set(Math.cos(a) * 0.15, 2.4, Math.sin(a) * 0.15); p.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); tent.add(p); }
  const tl = new THREE.PointLight(0xff9040, 10, 0, 2); tl.position.set(0, 0.8, 2.4); tent.add(tl); flicker(ups, tl, 10, 0.1, 1);
  smoke(S, new V3(TX, hFn(TX, TZ) + 4.1, TZ), { height: 7, size: 1.1, opacity: 0.18, color: 0x8a90a0 });
  // dogs asleep around their picket line, the sled beside them
  const DX = -6, DZ = 1.5;
  const line = [new V3(DX - 4, 0, DZ), new V3(DX + 4, 0, DZ)].map(p => p.setY(hFn(p.x, p.z) + 0.6));
  for (const p of line) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), MAT.darkWood); st.position.copy(p).setY(p.y - 0.3); S.add(st); }
  S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([line[0], line[0].clone().lerp(line[1], 0.5).setY(line[0].y - 0.15), line[1]]), 20, 0.012, 4), MAT.wire));
  const furs = [[0x6a6058, 0xe8e2d8], [0x2a2420, 0xd8d0c8], [0xa07040, 0xf0e8d8], [0x8a8a90, 0xf4f0ea], [0x3a3634, 0xe8e0d4], [0xd8d0c8, 0xf8f4ee]];
  furs.forEach(([c, p], i) => { const x = DX - 3.5 + i * 1.4 + rr(-0.2, 0.2), z = DZ + (i % 2 ? 0.9 : -0.9) + rr(-0.2, 0.2); sleepingDog(S, ups, { x, y: hFn(x, z), z, rotY: rr(0, 6.28), col: c, pale: p, s: rr(1.3, 1.5) }); });
  const sled = new THREE.Group(); sled.position.set(DX + 1, hFn(DX + 1, DZ + 3.2), DZ + 3.2); sled.rotation.y = 0.3; S.add(sled);
  for (const s of [-1, 1]) sled.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(s * 0.4, 0.05, -1.4), new V3(s * 0.4, 0.03, 1), new V3(s * 0.4, 0.25, 1.5), new V3(s * 0.4, 0.45, 1.4)]), 20, 0.03, 5), MAT.darkWood));
  for (let i = 0; i < 6; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.16), MAT.planks); sl.position.set(0, 0.3, -1.1 + i * 0.4); sled.add(sl); }
  const hb = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 6, 16, Math.PI), MAT.darkWood); hb.position.set(0, 0.3, -1.4); sled.add(hb);
  const load = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.35, 1.4, 2, 0.1), new THREE.MeshStandardMaterial({ color: 0x3a4a30, roughness: 0.9 })); load.position.set(0, 0.5, -0.3); sled.add(load);
  const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), MAT.darkWood); lp.position.set(DX + 4.4, hFn(DX + 4.4, DZ - 0.4) + 1.1, DZ - 0.4); S.add(lp);
  lantern(S, new V3(DX + 4.4, hFn(DX + 4.4, DZ - 0.4) + 2.2, DZ - 0.4), { scale: 2.2, light: true, intensity: 5, ups, glowSize: 1.2 });
  lightString(S, [new V3(IX + 1.6, hFn(IX + 1.6, IZ + 3) + 1.3, IZ + 3.1), new V3(TX - 1.2, hFn(TX - 1.2, TZ + 1) + 2.0, TZ + 1.4)], { perSeg: 18, sag: 0.3, colors: PAL.multi, size: 0.05, intensity: 5 });
  // someone wandering between the tent and the dogs with a lantern, leaving tracks
  const walker = figure(S, { coat: 0xb02a1a, hat: 0xf0e8d8, scarf: 0x1a3a5a, trousers: 0x2a2a30, skates: false, long: true });
  lantern(walker.arms[1].el, new V3(0, -0.42, 0.04), { scale: 1.6, light: true, intensity: 3, ups, glowSize: 0.9 });
  breath(walker.head, ups, { every: 3.2 });
  const route = new THREE.CatmullRomCurve3([new V3(TX - 1, 0, TZ + 2.6), new V3(2, 0, 2.5), new V3(DX + 2.5, 0, DZ - 2.2), new V3(-2, 0, 4.5), new V3(TX - 1.5, 0, TZ + 4.5)], true);
  const WP = new V3(), WT = new V3();
  ups.push(t => {
    const u = (t * 0.011) % 1, w = t * 3.1; route.getPointAt(u, WP); route.getTangentAt(u, WT);
    walker.g.position.set(WP.x, hFn(WP.x, WP.z), WP.z); walker.g.rotation.y = Math.atan2(WT.x, WT.z);
    for (const sd of [-1, 1]) { walker.legs[sd].hip.rotation.x = Math.sin(w + (sd > 0 ? Math.PI : 0)) * 0.42 - 0.08; walker.legs[sd].kn.rotation.x = Math.max(0, -Math.sin(w + (sd > 0 ? Math.PI : 0))) * 0.6 + 0.08; }
    walker.plant(); walker.arms[1].sh.rotation.set(-0.25, 0, 0.12); walker.arms[1].el.rotation.set(-0.2, 0, 0); walker.arms[-1].sh.rotation.set(Math.sin(w) * 0.3, 0, -0.12);
  });
  footprints(S, ups, [{ obj: walker.g, hFn, stride: 0.42, width: 0.22, size: 0.14 }]);
  snowfall(S, { center: new V3(0, 8, 0), box: new V3(60, 22, 60), speed: 0.4, count: 2500, size: [0.014, 0.035] });
  skyEggs(sc, skyM, MOON, { santa: 0.5 });
  hideGnome(S, ups, [[IX - 1.9, hFn(IX - 1.9, IZ + 2), IZ + 2, 0.4], [TX + 1.6, hFn(TX + 1.6, TZ + 1.8), TZ + 1.8, -0.4], [DX - 4.6, hFn(DX - 4.6, DZ + 1), DZ + 1, 0.9]], 1.3);
  return { title: 'Camp under the Aurora', ground: hFn, S, camera, ups, exposure: 1.0, bloom: [0.5, 0.4, 0.9], dof: 0.25,
    grade: { tint: [0.96, 1.0, 1.05], sat: 1.08, con: 1.04 },
    amb: { wind: 0.55 },
    orbit: { target: new V3(-0.5, 2.0, -0.5), radius: [13, 18], height: [2.2, 5], angle: [-0.4, 0.8], pan: [3, 1, 2] } };
}
