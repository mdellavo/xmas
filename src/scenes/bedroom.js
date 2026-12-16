import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Col, V3 } from '../core.js';
import { hideGnome } from '../eggs.js';
import { frostGrow, lightShaft } from '../fx/atmosphere.js';
import { flicker, glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { frostGlass, house } from '../props/buildings.js';
import { presents, starGeo } from '../props/decor.js';
import { HAIR, SKIN, figMat } from '../props/people.js';
import { sky } from '../sky.js';
import { forest, terrain } from '../terrain.js';
import { TEX, canvasTex } from '../textures.js';
import { fbm, pick, reseed } from '../util/random.js';
import { teddy, toyBlock } from './toyshop.js';
import { shell } from './shell.js';

// ================================================================ SCENE — Christmas Eve: a child asleep, the sleigh crossing the moon
export function sceneBedroom() {
  reseed(166);
  const sc = shell({ fog: 0x060a18, fogD: 0.004, moonDir: [0.2, 0.55, -1], moonI: 1.3, moonCol: 0x8aa4ff, hemiSky: 0x384068, hemiGround: 0x201410, hemiI: 0.4, shadowExtent: 6, shadowCenter: new V3(0, 0, 0),
    env: { top: 0x10141e, hor: 0x1a1a24, bot: 0x0a0806, blobs: [[0xffa040, 3, 6], [0x6080ff, 2, 4]] }, envI: 0.5, fov: 46 });
  const { S, camera, ups } = sc;
  const MOON = [0.12, 0.2, -1];
  const skyM = sky(S, { top: 0x01030c, mid: 0x081436, hor: 0x1c3060, moon: MOON, moonI: 1.6, aurora: 0.2 });
  const X = 3.2, Z = 3.2, H = 2.9;
  const out = (x, z) => (fbm(x * 0.04, z * 0.04, 3) - 0.5) * 5 - 4;
  terrain(S, 300, 100, out, MAT.snow, 0, -120);
  forest(S, { count: 200, rMin: 0, rMax: 110, cx: 0, cz: -120, hFn: out, avoid: (x, z) => z > -18, shadow: false });
  for (const [x, z] of [[-9, -24], [8, -30], [-2, -40]]) house(S, { x, z, w: 6, d: 6, h: 4, roofH: 2.6, wall: 0x6a3a2a, ups, colors: PAL.warm, y: out(x, z) });
  snowfall(S, { center: new V3(0, 2, -9), box: new V3(16, 10, 10), speed: 0.5, count: 1400 });
  // Santa and the reindeer cross in front of the moon, always, tonight
  const sl = new THREE.Mesh(new THREE.PlaneGeometry(36, 36 * 400 / 2048), new THREE.MeshBasicMaterial({ map: TEX.santa, transparent: true, depthWrite: false, fog: false, color: 0x060810 }));
  sl.renderOrder = -5; S.add(sl);
  const nose = glow(sl, new V3(36 * (1970 / 2048 - 0.5), 36 * 400 / 2048 * (0.5 - 140 / 400), 0.2), 0xff1808, 1.6, 2.2);
  const md = new V3(...MOON).normalize(), side = new V3().crossVectors(md, new V3(0, 1, 0)).normalize(), upv = new V3().crossVectors(side, md);
  ups.push((t, dt, s) => {
    const st = s ? s.t : t, k = (st - 4) / 11;
    sl.visible = k > 0 && k < 1;
    if (!sl.visible) return;
    const p = md.clone().multiplyScalar(300).addScaledVector(side, (k - 0.5) * 120).addScaledVector(upv, Math.sin(k * Math.PI) * 8 - 6);
    sl.position.copy(p); sl.lookAt(0, 1.5, 0); sl.scale.x = 1;
    nose.material.opacity = 0.7 + 0.3 * Math.sin(t * 6);
  });
  void skyM;
  // room
  const wp = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2a3a5a'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(240,230,200,0.5)';
    for (let i = 0; i < 40; i++) { const x = (i * 53) % w, y = (i * 97) % h; g.save(); g.translate(x, y); for (let k = 0; k < 5; k++) { g.rotate(Math.PI * 2 / 5); g.fillRect(-1, 0, 2, 7); } g.restore(); }
  }, { repeat: [5, 3] }), roughness: 0.9 });
  const B = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; S.add(b); return b; };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, 2 * Z), new THREE.MeshStandardMaterial({ map: TEX.floor, roughness: 0.5, envMapIntensity: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const wx0 = -0.6, wx1 = 0.9, wy0 = 0.95, wy1 = 2.3;
  B(wx0 + X, H, 0.2, (-X + wx0) / 2, H / 2, -Z - 0.1, wp); B(X - wx1, H, 0.2, (wx1 + X) / 2, H / 2, -Z - 0.1, wp);
  B(wx1 - wx0, wy0, 0.2, (wx0 + wx1) / 2, wy0 / 2, -Z - 0.1, wp); B(wx1 - wx0, H - wy1, 0.2, (wx0 + wx1) / 2, (H + wy1) / 2, -Z - 0.1, wp);
  B(0.2, H, 2 * Z, -X - 0.1, H / 2, 0, wp); B(0.2, H, 2 * Z, X + 0.1, H / 2, 0, wp); B(2 * X, H, 0.2, 0, H / 2, Z + 0.1, wp);
  B(2 * X, 0.2, 2 * Z, 0, H + 0.1, 0, new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.9 }));
  const fw = new THREE.MeshStandardMaterial({ color: 0xece4d4, roughness: 0.5 }), wc = (wx0 + wx1) / 2, ww = wx1 - wx0;
  for (const [w, h, x, y] of [[ww + 0.16, 0.08, wc, wy0], [ww + 0.16, 0.08, wc, wy1], [0.08, wy1 - wy0, wx0, (wy0 + wy1) / 2], [0.08, wy1 - wy0, wx1, (wy0 + wy1) / 2], [0.04, wy1 - wy0, wc, (wy0 + wy1) / 2], [ww, 0.04, wc, (wy0 + wy1) / 2 + 0.15]]) B(w, h, 0.12, x, y, -Z, fw);
  B(ww + 0.4, 0.05, 0.3, wc, wy0 - 0.04, -Z + 0.12, fw);
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(ww, wy1 - wy0), frostGlass(ww, wy1 - wy0, { col: 0xdde6ff, bright: 0.5, edge: 0.25 })); fg.position.set(wc, (wy0 + wy1) / 2, -Z + 0.02); S.add(fg); frostGrow(fg.material, ups, { from: 0.15, over: 15 });
  lightString(S, [new V3(wx0 - 0.08, wy0, -Z + 0.08), new V3(wx0 - 0.08, wy1 + 0.08, -Z + 0.08), new V3(wx1 + 0.08, wy1 + 0.08, -Z + 0.08), new V3(wx1 + 0.08, wy0, -Z + 0.08)], { perSeg: 16, sag: 0.03, colors: PAL.cool, size: 0.02, intensity: 4, wire: false });
  // moonlight falling through the window across the floor and the bed
  lightShaft(S, { pos: new V3(wc, (wy0 + wy1) / 2 + 0.3, -Z - 0.4), dir: new V3(-0.25, -0.62, 1), length: 4.2, r0: 0.75, r1: 1.4, color: 0x9ab4ff, intensity: 0.08, dust: 1 });
  // the bed: frame, mattress, a quilt over a sleeping child
  const bedX = -1.7, bedZ = -0.6, BW = 1.2, BL = 2.1;
  const woodM = new THREE.MeshStandardMaterial({ map: TEX.boards, color: 0x8a5a3a, roughness: 0.55 });
  B(BW + 0.1, 0.35, BL + 0.1, bedX, 0.32, bedZ, woodM);
  B(BW + 0.16, 1.0, 0.08, bedX, 0.6, bedZ - BL / 2 - 0.04, woodM); B(BW + 0.16, 0.65, 0.08, bedX, 0.42, bedZ + BL / 2 + 0.04, woodM);
  for (const [px, pz, h] of [[-1, -1, 1.25], [1, -1, 1.25], [-1, 1, 0.85], [1, 1, 0.85]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, h, 12), woodM); p.position.set(bedX + px * (BW / 2 + 0.06), h / 2, bedZ + pz * (BL / 2 + 0.05)); S.add(p); const k = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), MAT.gold); k.position.set(p.position.x, h + 0.04, p.position.z); S.add(k); }
  const mat = new THREE.Mesh(new RoundedBoxGeometry(BW, 0.2, BL, 3, 0.07), MAT.white); mat.position.set(bedX, 0.58, bedZ); S.add(mat);
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.14, 0.42, 3, 0.07), MAT.white); pillow.position.set(bedX, 0.74, bedZ - BL / 2 + 0.32); pillow.rotation.x = -0.12; S.add(pillow);
  const quiltTex = canvasTex(256, 256, (g, w, h) => { const cols = ['#8a1418', '#1d4a34', '#e8dcc0', '#2a3a6a', '#c08a2c', '#6a1a3a']; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = cols[(i * 3 + j * 5) % cols.length]; g.fillRect(i * 32, j * 32, 32, 32); g.strokeStyle = 'rgba(255,240,220,.5)'; g.setLineDash([3, 3]); g.strokeRect(i * 32 + 2, j * 32 + 2, 28, 28); } });
  const qg = new THREE.PlaneGeometry(BW + 0.3, BL - 0.35, 40, 60), qp = qg.attributes.position;
  const bump = (u, v) => { const body = Math.exp(-((u + 0.05) ** 2) / 0.05) * Math.exp(-((v - 0.25) ** 2) / 0.12) * 0.17 + Math.exp(-((u + 0.06) ** 2) / 0.03) * Math.exp(-((v + 0.3) ** 2) / 0.09) * 0.08; return body; };
  const base0 = new Float32Array(qp.count);
  for (let i = 0; i < qp.count; i++) {
    const u = qp.getX(i) / (BW + 0.3), v = qp.getY(i) / (BL - 0.35), drape = Math.max(0, Math.abs(u) - 0.39) * (BW + 0.3);
    base0[i] = bump(u, v);
    qp.setZ(i, 0.06 + base0[i] - drape * 1.6 + Math.sin(u * 30 + v * 7) * 0.006);
  }
  qg.computeVertexNormals();
  const quilt = new THREE.Mesh(qg, new THREE.MeshPhysicalMaterial({ map: quiltTex, roughness: 0.9, sheen: 1, sheenColor: new Col(0xffd0c0), side: THREE.DoubleSide }));
  quilt.rotation.x = -Math.PI / 2; quilt.position.set(bedX, 0.62, bedZ + 0.17); quilt.castShadow = quilt.receiveShadow = true; S.add(quilt);
  // the child's head on the pillow (eyes closed), breathing slowly under the quilt
  const skin = figMat(pick(SKIN), { sheen: 0, rough: 0.6 }), hair = figMat(pick(HAIR), { sheen: 0.8, rough: 0.7 });
  const head = new THREE.Group(); head.position.set(bedX + 0.04, 0.86, bedZ - BL / 2 + 0.36); head.rotation.set(-0.5, 0.35, 0.25); S.add(head);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), skin); hm.scale.set(0.92, 1.05, 0.98); head.add(hm);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.106, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), hair); hr.rotation.x = -0.6; hr.position.set(0, 0.01, -0.015); head.add(hr);
  for (const sx of [-1, 1]) { const lid = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 4, 10, Math.PI), figMat(0x3a2418, { sheen: 0, rough: 0.6 })); lid.position.set(sx * 0.035, 0.012, 0.092); lid.rotation.z = Math.PI; head.add(lid); }
  const nightcap = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 16).translate(0, 0.15, 0), MAT.red); nightcap.position.set(0, 0.06, -0.02); nightcap.rotation.set(-0.9, 0, 0.3); head.add(nightcap);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), MAT.white); pom.position.set(0, 0.3, 0); nightcap.add(pom);
  ups.push(t => { const b = 0.5 + 0.5 * Math.sin(t * 1.6); for (let i = 0; i < qp.count; i++) { const u = qp.getX(i) / (BW + 0.3), v = qp.getY(i) / (BL - 0.35), drape = Math.max(0, Math.abs(u) - 0.39) * (BW + 0.3); qp.setZ(i, 0.06 + base0[i] * (1 + b * 0.06) - drape * 1.6 + Math.sin(u * 30 + v * 7) * 0.006); } qp.needsUpdate = true; head.position.y = 0.86 + b * 0.004; });
  teddy(S, bedX + 0.45, 0.72, bedZ - BL / 2 + 0.55, 0.55, 0xc8a070, -0.9);
  // a stocking on the bedpost, waiting
  const st = new THREE.Shape(); st.moveTo(-0.1, 0); st.lineTo(0.1, 0); st.lineTo(0.1, -0.35); st.quadraticCurveTo(0.12, -0.5, 0.26, -0.52); st.quadraticCurveTo(0.33, -0.56, 0.29, -0.63); st.lineTo(0, -0.64); st.quadraticCurveTo(-0.12, -0.63, -0.1, -0.46); st.closePath();
  const stock = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: 0x8a0d10, roughness: 0.8, sheen: 1, sheenColor: new Col(0xff8080) }));
  stock.position.set(bedX + BW / 2 + 0.1, 1.1, bedZ + BL / 2 + 0.1); stock.rotation.y = Math.PI / 2; S.add(stock);
  const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.1, 0.13, 2, 0.04), MAT.white); cuff.position.set(bedX + BW / 2 + 0.135, 1.1, bedZ + BL / 2 + 0.1); cuff.rotation.y = Math.PI / 2; S.add(cuff);
  // bedside table with a star night-light
  B(0.5, 0.55, 0.45, bedX + BW / 2 + 0.45, 0.275, bedZ - BL / 2 + 0.3, woodM);
  const star = new THREE.Mesh(starGeo(0.1, 0.045), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb050, emissiveIntensity: 2.2 })); star.position.set(bedX + BW / 2 + 0.45, 0.72, bedZ - BL / 2 + 0.3); star.rotation.y = 0.6; S.add(star);
  glow(S, star.position.clone(), 0xffa040, 0.9, 0.6);
  const nl = new THREE.PointLight(0xffa050, 1.4, 0, 2); nl.position.copy(star.position).add(new V3(0, 0.15, 0.1)); S.add(nl); flicker(ups, nl, 1.4, 0.03, 0.3);
  // a glass of milk and cookies left out by the window, slippers, blocks, presents not yet arrived
  B(0.8, 0.7, 0.5, 1.9, 0.35, -Z + 0.3, woodM);
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.12, 16), new THREE.MeshPhysicalMaterial({ color: 0xf6f4ee, roughness: 0.2, transmission: 0.2, thickness: 0.05 })); milk.position.set(1.8, 0.76, -Z + 0.3); S.add(milk);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.015, 24), MAT.white); plate.position.set(2.02, 0.71, -Z + 0.32); S.add(plate);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16), new THREE.MeshStandardMaterial({ map: TEX.gingerbread, roughness: 0.7 })); c.position.set(1.99 + i * 0.03, 0.725 + i * 0.012, -Z + 0.32 + (i - 1) * 0.02); S.add(c); }
  for (const sx of [-1, 1]) { const sl2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 4, 10), MAT.red); sl2.rotation.x = Math.PI / 2; sl2.scale.y = 0.6; sl2.position.set(bedX + BW / 2 + 0.35 + sx * 0.07, 0.03, bedZ + 0.6); sl2.rotation.z = 0.2; S.add(sl2); }
  ['Z', 'Z', 'Z'].forEach((l, i) => toyBlock(S, 0.6 + i * 0.16, 0, 0.9 + (i % 2) * 0.1, 0.12, l, ['#b81c1c', '#1d55a8', '#1e7a3a'][i], i * 0.3));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), new THREE.MeshStandardMaterial({ map: TEX.rug, roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.01, 0.6); rug.receiveShadow = true; S.add(rug);
  presents(S, 2.4, 1.6, 3, 0.4, 0);
  const lamp = new THREE.PointLight(0xffb070, 1.6, 0, 2); lamp.position.set(1.2, 2.4, 2.2); S.add(lamp);
  hideGnome(S, ups, [[2.6, 0, -1.6, -0.6], [-0.4, 0, 1.9, 0.4], [bedX + BW / 2 + 0.3, 0.55, bedZ - BL / 2 + 0.2, 0.2]], 0.8);
  return { title: 'Christmas Eve', S, camera, ups, exposure: 1.25, bloom: [0.45, 0.35, 0.95], dof: 0.7,
    grade: { tint: [0.94, 0.98, 1.08], sat: 0.95, con: 1.04 },
    amb: { wind: 0.3 },
    orbit: { target: new V3(-0.6, 1.05, -1.0), radius: [3.0, 3.8], height: [1.4, 1.9], angle: [0.05, 0.75], pan: [0.4, 0.2, 0.3] } };
}
