import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { model } from '../assets.js';
import { V3 } from '../core.js';
import { wanderingCat } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { frostGrow, lightShaft } from '../fx/atmosphere.js';
import { catenary, flicker, glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { fire, snowfall } from '../particles.js';
import { frostGlass, lantern } from '../props/buildings.js';
import { garland, presents, wreath, xmasTree } from '../props/decor.js';
import { figMat, figure } from '../props/people.js';
import { sky } from '../sky.js';
import { forest, terrain } from '../terrain.js';
import { TEX, canvasTex } from '../textures.js';
import { R, pick, reseed, rr } from '../util/random.js';
import { drum, spinningTop, teddy, toyBlock, toySoldier } from './toyshop.js';
import { shell } from './shell.js';

// an elf: a small figure with a pointed hat and pointed ears
export function elf(parent, { coat = 0x1d6a34, hat = 0xb01418, x = 0, z = 0, rotY = 0, s = 0.56 } = {}) {
  const f = figure(parent, { coat, hat, scarf: pick([0xb01418, 0xe0a020, 0xf0e8d8]), trousers: pick([0x7a1414, 0x1a3a1a, 0x3a2a14]), skates: false, scale: s });
  f.g.position.set(x, 0, z); f.g.rotation.y = rotY;
  const hm = figMat(hat, { sheen: 0.9, rough: 0.95 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 16).translate(0, 0.16, 0), hm); cone.position.set(0, 0.12, -0.01); cone.rotation.set(-0.35, 0, 0.25); cone.castShadow = true; f.head.add(cone);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), MAT.gold); bell.position.set(0.09, 0.4, -0.13); f.head.add(bell);
  const skin = f.head.children[0].material;
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 8), skin); e.position.set(sx * 0.1, 0.01, -0.01); e.rotation.z = -sx * 1.2; f.head.add(e); }
  return f;
}

// ================================================================ SCENE — Santa's workshop
export function sceneWorkshop() {
  reseed(155);
  const sc = shell({ fog: 0x120a06, fogD: 0.012, moonDir: [1, 0.6, -0.3], moonI: 0.5, moonCol: 0x8ea8ff, hemiSky: 0x5a3a24, hemiGround: 0x1a100a, hemiI: 0.25, shadowExtent: 12, shadowCenter: new V3(0, 0, -2),
    env: { top: 0x2a160a, hor: 0x40220e, bot: 0x1a0c06, blobs: [[0xff9040, 5, 12], [0xffc080, 3, 6], [0xff3030, 2, 3], [0x30ff60, 2, 3]] }, envI: 0.7, fov: 46 });
  const { S, camera, ups } = sc;
  sky(S, { top: 0x01030c, mid: 0x081436, hor: 0x1c3060, moon: [1, 0.4, -0.2], aurora: 0.8 });
  const X = 8, Z = 5.5, H = 5.2, ZF = 10.5;   // back wall at -Z, front wall well behind the camera at ZF
  terrain(S, 120, 40, () => -0.05, MAT.snow, 0, -40);
  forest(S, { count: 120, rMin: 0, rMax: 50, cx: 0, cz: -40, hFn: () => 0, avoid: (x, z) => z > -12, shadow: false });
  snowfall(S, { center: new V3(0, 5, -14), box: new V3(30, 12, 12), speed: 0.7, count: 2000 });
  const B = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; S.add(b); return b; };
  // timber room
  const planks = new THREE.MeshStandardMaterial({ map: TEX.boards.clone(), color: 0x8a5a3a, roughness: 0.75 }); planks.map.repeat.set(4, 2); planks.map.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, Z + ZF), new THREE.MeshStandardMaterial({ map: TEX.floor, roughness: 0.55, envMapIntensity: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.position.z = (ZF - Z) / 2; floor.receiveShadow = true; S.add(floor);
  // back wall with two windows
  const wins = [-4.2, 4.2], wy0 = 1.4, wy1 = 3.6, ww = 2;
  B(2 * X, wy0, 0.3, 0, wy0 / 2, -Z - 0.15, planks); B(2 * X, H - wy1, 0.3, 0, (H + wy1) / 2, -Z - 0.15, planks);
  B(X - 4.2 - ww / 2, wy1 - wy0, 0.3, -X + (X - 4.2 - ww / 2) / 2, (wy0 + wy1) / 2, -Z - 0.15, planks); B(X - 4.2 - ww / 2, wy1 - wy0, 0.3, X - (X - 4.2 - ww / 2) / 2, (wy0 + wy1) / 2, -Z - 0.15, planks);
  B(8.4 - ww, wy1 - wy0, 0.3, 0, (wy0 + wy1) / 2, -Z - 0.15, planks);
  for (const wx of wins) {
    for (const [w, h, x, y] of [[ww + 0.2, 0.12, wx, wy0], [ww + 0.2, 0.12, wx, wy1], [0.12, wy1 - wy0, wx - ww / 2, (wy0 + wy1) / 2], [0.12, wy1 - wy0, wx + ww / 2, (wy0 + wy1) / 2], [0.06, wy1 - wy0, wx, (wy0 + wy1) / 2], [ww, 0.06, wx, (wy0 + wy1) / 2]]) B(w, h, 0.2, x, y, -Z, MAT.darkWood);
    const fg = new THREE.Mesh(new THREE.PlaneGeometry(ww, wy1 - wy0), frostGlass(ww, wy1 - wy0, { col: 0xdde6ff, bright: 0.5 })); fg.position.set(wx, (wy0 + wy1) / 2, -Z + 0.02); S.add(fg); frostGrow(fg.material, ups, { from: 0.5 });
    wreath(S, new V3(wx, wy1 + 0.45, -Z + 0.12), 0, 0.35);
    lightShaft(S, { pos: new V3(wx, wy1, -Z - 0.5), dir: new V3(0.1, -0.7, 1), length: 5, r0: 0.9, r1: 1.8, color: 0x9ab4ff, intensity: 0.05, dust: 0.7 });
  }
  B(0.3, H, Z + ZF, -X - 0.15, H / 2, (ZF - Z) / 2, planks); B(0.3, H, Z + ZF, X + 0.15, H / 2, (ZF - Z) / 2, planks); B(2 * X, H, 0.3, 0, H / 2, ZF + 0.15, planks);
  B(2 * X, 0.3, Z + ZF, 0, H + 0.15, (ZF - Z) / 2, new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.9 }));
  const beams = [];
  for (let i = -3; i <= 3; i++) beams.push(B(0.35, 0.4, Z + ZF, i * 2.4, H - 0.2, (ZF - Z) / 2, MAT.darkWood));
  B(2 * X, 0.4, 0.35, 0, H - 0.5, -1.5, MAT.darkWood);
  // great stone hearth on the left wall
  const hx = -X + 0.45;
  B(0.9, 3.2, 3.2, hx, 1.6, 0.5, MAT.stone); B(0.6, 1.5, 1.8, hx + 0.2, 0.75, 0.5, new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: 1 }));
  B(1.1, 0.2, 3.5, hx + 0.15, 3.25, 0.5, MAT.darkWood);
  fire(S, new V3(hx + 0.45, 0.1, 0.5), { scale: 0.95, intensity: 45, ups, shadow: true, lightOffset: new V3(1.2, 1.0, 0) });
  garland(S, catenary(new V3(hx + 0.6, 3.3, -1.1), new V3(hx + 0.6, 3.3, 2.1), 0.3, 12), { thick: 0.1, colors: PAL.multi });
  for (const z of [-0.6, 0.5, 1.6]) { const st = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.5, 0.18, 2, 0.05), z === 0.5 ? MAT.white : MAT.red); st.position.set(hx + 0.65, 2.9, z); S.add(st); }
  // workbenches with half-built toys
  const bench = (x, z, rotY) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; S.add(g);
    const top = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.12, 1.0, 2, 0.03), new THREE.MeshStandardMaterial({ map: TEX.boards, color: 0xb08050, roughness: 0.6 })); top.position.y = 0.72; top.castShadow = top.receiveShadow = true; g.add(top);
    for (const [a, b] of [[-1.15, -0.4], [1.15, -0.4], [-1.15, 0.4], [1.15, 0.4]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), MAT.darkWood); l.position.set(a, 0.35, b); l.castShadow = true; g.add(l); }
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.8), MAT.darkWood); shelf.position.y = 0.2; g.add(shelf);
    return g;
  };
  const b1 = bench(-2.6, -1.2, 0), b2 = bench(2.6, -1.2, 0), b3 = bench(0, 2.4, Math.PI);
  teddy(b1, -0.7, 0.78, 0, 0.9, 0xc8a070, 0.3); toySoldier(b1, 0.2, 0.78, 0.1, 1.2); toyBlock(b1, 0.7, 0.78, -0.2, 0.14, 'J', '#1d55a8', 0.3);
  drum(b2, -0.6, 0.78, 0.1, 0.16); spinningTop(b2, 0.3, 0.78, -0.1, 0.6, ups); toyBlock(b2, 0.8, 0.78, 0.2, 0.14, 'O', '#b81c1c', -0.2); toyBlock(b2, 0.95, 0.78, -0.1, 0.14, 'Y', '#1e7a3a', 0.1);
  model(b3, 'horse_statue_01', { pos: [-0.6, 0.78, 0], scale: 2.2, rotY: 0.6 });
  const pw = presents(b3, 0.6, 0, 3, 0.5, 0.78);
  for (const p of pw) p.scale.multiplyScalar(0.6);
  // tools: hammers, paint pots, ribbon spools
  const toolM = new THREE.MeshStandardMaterial({ color: 0x3a3a40, metalness: 0.8, roughness: 0.35 });
  const paint = [0xb01818, 0x1d55a8, 0xe0b020, 0x1e7a3a];
  paint.forEach((c, i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 })); p.position.set(-1.1 + i * 0.12, 0.82, 0.35); b2.add(p); });
  for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16), new THREE.MeshStandardMaterial({ color: pick([0xb01818, 0xd8a020, 0x1e7a3a, 0xf0e8d8]), roughness: 0.6 })); sp.rotation.x = Math.PI / 2; sp.position.set(1.0, 0.83, -0.35 + i * 0.09); b3.add(sp); }
  // elves at work: one hammering, one painting, one wrapping
  const hammerer = elf(S, { x: -2.6, z: -0.45, rotY: Math.PI, coat: 0x1d6a34 });
  const hammer = new THREE.Group(); const hh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), MAT.darkWood); hh.position.y = -0.1; hammer.add(hh);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.05), toolM); hd.position.y = -0.25; hammer.add(hd); hammer.rotation.x = Math.PI / 2; hammer.position.y = -0.3; hammerer.arms[1].el.add(hammer);
  const painter = elf(S, { x: 2.6, z: -0.45, rotY: Math.PI, coat: 0x8a1418, hat: 0x1d6a34 });
  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), MAT.darkWood); brush.rotation.x = Math.PI / 2; brush.position.set(0, -0.3, 0.08); painter.arms[1].el.add(brush);
  const wrapper = elf(S, { x: 0, z: 1.65, rotY: 0, coat: 0x1d4a6a, hat: 0xe0a020 });
  const reader = elf(S, { x: 5.6, z: 1.8, rotY: -2.2, coat: 0x5a1a6a, s: 0.6 });
  const list = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.5), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, map: canvasTex(128, 300, (g, w, h) => { g.fillStyle = '#f0e4c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3a20'; for (let i = 0; i < 18; i++) g.fillRect(14, 30 + i * 14, 40 + Math.random() * 60, 4); g.fillStyle = '#a01010'; g.font = 'italic 20px Georgia'; g.fillText('Nice', 30, 22); }) }));
  list.position.set(0, 0.3, 0.38); list.rotation.x = -0.5; reader.torso.add(list);
  for (const sd of [-1, 1]) { reader.arms[sd].sh.rotation.set(-0.6, 0, -sd * 0.25); reader.arms[sd].el.rotation.set(-0.9, 0, 0); }
  ups.push(t => {
    const hk = Math.max(0, Math.sin(t * 3.2));
    hammerer.arms[1].sh.rotation.set(-0.9 - hk * 0.9, 0, -0.15); hammerer.arms[1].el.rotation.set(-0.6 + hk * 0.3, 0, 0);
    hammerer.arms[-1].sh.rotation.set(-0.7, 0, 0.25); hammerer.arms[-1].el.rotation.set(-0.8, 0, 0);
    hammerer.torso.rotation.x = 0.2 + hk * 0.05;
    painter.arms[1].sh.rotation.set(-1.0 + Math.sin(t * 1.7) * 0.15, 0, -0.2 + Math.sin(t * 2.3) * 0.1); painter.arms[1].el.rotation.set(-0.7, 0, 0);
    painter.arms[-1].sh.rotation.set(-0.8, 0, 0.3); painter.arms[-1].el.rotation.set(-0.9, 0, 0); painter.torso.rotation.x = 0.25; painter.head.rotation.x = 0.25;
    for (const sd of [-1, 1]) { wrapper.arms[sd].sh.rotation.set(-0.9 + Math.sin(t * 2 + sd) * 0.2, 0, -sd * (0.3 + Math.sin(t * 1.5 + sd * 2) * 0.15)); wrapper.arms[sd].el.rotation.set(-0.8 + Math.cos(t * 2 + sd) * 0.2, 0, 0); }
    wrapper.torso.rotation.x = 0.22; wrapper.head.rotation.set(0.3, Math.sin(t * 0.4) * 0.2, 0);
    reader.head.rotation.set(0.35 + Math.sin(t * 0.3) * 0.05, Math.sin(t * 0.21) * 0.1, 0); reader.torso.rotation.z = Math.sin(t * 0.5) * 0.03;
  });
  // a conveyor belt along the right wall carries wrapped presents
  const beltTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#1a1614'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2420'; for (let i = 0; i < 16; i++) g.fillRect(0, i * 16, w, 3); }); beltTex.repeat.set(1, 10);
  const BL = 9, bx0 = X - 0.9;
  B(1.0, 0.7, BL, bx0, 0.35, 0.2, MAT.darkWood);
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.85, BL), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.8 })); belt.rotation.x = -Math.PI / 2; belt.position.set(bx0, 0.71, 0.2); S.add(belt);
  for (const s2 of [-1, 1]) B(0.06, 0.12, BL, bx0 + s2 * 0.47, 0.76, 0.2, MAT.gold);
  const boxes = [];
  for (let i = 0; i < 9; i++) {
    const s2 = rr(0.25, 0.42), bxm = new THREE.Mesh(new RoundedBoxGeometry(s2, s2 * rr(0.6, 1), s2, 2, 0.02), new THREE.MeshStandardMaterial({ map: pick(TEX.wraps), roughness: 0.5 }));
    const g = new THREE.Group(); g.add(bxm); bxm.position.y = s2 * 0.4; bxm.castShadow = true; S.add(g);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(s2 + 0.01, s2 * rr(0.6, 1) + 0.01, 0.04), MAT.gold); rib.position.y = s2 * 0.4; g.add(rib);
    boxes.push({ g, o: i / 9, ry: R() * 6 });
  }
  ups.push(t => {
    beltTex.offset.y = -(t * 0.25 % 1) * 1;
    for (const b of boxes) { const u = (b.o + t * 0.025) % 1; b.g.position.set(bx0, 0.72, 0.2 + (u - 0.5) * (BL - 0.4)); b.g.rotation.y = b.ry; b.g.visible = u > 0.02 && u < 0.98; }
  });
  // sacks of presents, a tree, shelves of finished toys
  presents(S, 5.6, -3.8, 10, 1.6, 0);
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), new THREE.MeshStandardMaterial({ color: 0x8a1418, roughness: 0.95 })); sack.scale.set(1, 1.2, 0.9); sack.position.set(6.6, 0.6, -2.4); sack.castShadow = true; S.add(sack);
  xmasTree(S, { x: -6.0, z: -3.9, height: 3.6, radius: 1.35, snow: 0, nBulbs: 480, nOrn: 120, colors: PAL.multi, bulbSize: 0.026, ups, lights: 1, lightI: 4, seed: 151 });
  for (const y of [1.6, 2.3, 3.0]) {
    B(5.4, 0.06, 0.4, 0, y, -Z + 0.2, MAT.darkWood);
    for (let i = 0; i < 8; i++) { const x = -2.4 + i * 0.68; const k = (i + Math.round(y * 3)) % 3; if (k === 0) teddy(S, x, y + 0.03, -Z + 0.22, 0.42, pick([0x8a5a30, 0xc8a070, 0x6a3a20])); else if (k === 1) toySoldier(S, x, y + 0.03, -Z + 0.22, 0.85); else model(S, 'rubber_duck_toy', { pos: [x, y + 0.03, -Z + 0.22], scale: 0.55 }); }
  }
  // lanterns hanging from the beams and a string of lights between them
  const lanterns = [];
  for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.1, 4), MAT.darkWood); rope.position.set(x, H - 0.95, -0.2); S.add(rope);
    const L = lantern(S, new V3(x, H - 1.85, -0.2), { scale: 2.4, light: Math.abs(x) < 3, intensity: 4.5, ups, glowSize: 1.1 }); lanterns.push(L);
  }
  ups.push(t => lanterns.forEach((L, i) => { L.rotation.z = Math.sin(t * 0.6 + i) * 0.04; }));
  lightString(S, [-1, -0.5, 0, 0.5, 1].map(t => new V3(t * (X - 0.4), H - 0.45, -Z + 0.3)), { perSeg: 16, sag: 0.35, colors: PAL.multi, size: 0.05, intensity: 5 });
  const warm = new THREE.PointLight(0xffb070, 10, 0, 2); warm.position.set(1, 3.6, 2.5); S.add(warm); flicker(ups, warm, 10, 0.03, 0.4);
  glow(S, new V3(hx + 0.6, 1.0, 0.5), 0xff8030, 3, 0.25);
  wanderingCat(S, ups, camera, [[new V3(-6.5, 0, 3.8), new V3(3.5, 0, 4.2)]], { chance: 0.35, color: 0xc07a38 });
  hideGnome(S, ups, [[-1.3, 0.78, -1.2, 0.3], [6.2, 0, -3.2, -0.6], [-5.4, 0, -3.0, 0.5], [1.2, 0.78, 2.4, 3.0]], 0.75);
  return { title: "Santa's Workshop", S, camera, ups, exposure: 1.1, bloom: [0.4, 0.3, 1.0], dof: 0.55,
    grade: { tint: [1.04, 1.0, 0.94], sat: 1.08, con: 1.04 },
    amb: { fire: 0.7, wind: 0.15, bells: 0.4 },
    orbit: { target: new V3(0, 1.4, -0.3), radius: [6.2, 8.2], height: [1.8, 2.9], angle: [-0.7, 0.7], pan: [1.2, 0.3, 0.6] } };
}
