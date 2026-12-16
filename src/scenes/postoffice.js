import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3 } from '../core.js';
import { wanderingCat } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { lightShaft } from '../fx/atmosphere.js';
import { flicker, glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { lantern, m4set } from '../props/buildings.js';
import { garland, wreath, xmasTree } from '../props/decor.js';
import { figure, lathe } from '../props/people.js';
import { sky } from '../sky.js';
import { canvasTex } from '../textures.js';
import { R, pick, reseed, rr } from '../util/random.js';
import { room } from './interior.js';
import { shell } from './shell.js';
import { stationClock } from './station.js';

const envTex = canvasTex(64, 44, (g, w, h) => {
  g.fillStyle = '#f2ead6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,80,.5)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.55); g.lineTo(w, 0); g.stroke();
  g.fillStyle = '#b01818'; g.fillRect(w - 12, 4, 8, 10); g.fillStyle = 'rgba(40,40,60,.6)'; for (let i = 0; i < 3; i++) g.fillRect(14, 24 + i * 5, 26 - i * 4, 1.5);
});
const ENV_M = new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.8, side: THREE.DoubleSide });

// a canvas mail sack, tied at the top
function sack(parent, x, z, rotY, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set(rr(-0.1, 0.1), rotY, rr(-0.12, 0.12)); g.scale.setScalar(s); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color: pick([0xb0a080, 0x9a8a6a, 0xa89878]), roughness: 0.95 });
  const b = new THREE.Mesh(lathe([[0.001, 0], [0.3, 0.02], [0.4, 0.25], [0.38, 0.55], [0.22, 0.78], [0.08, 0.86], [0.12, 0.98], [0.001, 1.0]], 18), m); b.scale.set(1, 1, 0.8); b.castShadow = true; g.add(b);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 6, 12), MAT.red); tie.rotation.x = Math.PI / 2; tie.position.y = 0.86; g.add(tie);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshStandardMaterial({ color: 0xf0e8d0 })); lab.position.set(0, 0.45, 0.31); lab.rotation.x = -0.15; g.add(lab);
  return g;
}

// ================================================================ SCENE — the post office on Christmas Eve
export function scenePostOffice() {
  reseed(299);
  const sc = shell({ fog: 0x0a0d18, fogD: 0.01, moonDir: [-1, 0.5, 0.2], moonI: 0.9, moonCol: 0x7f9cff, hemiSky: 0x40302a, hemiGround: 0x1a100c, hemiI: 0.2, shadowExtent: 9,
    env: { top: 0x1a0c08, hor: 0x301a10, bot: 0x140a06, blobs: [[0xff8030, 4, 8], [0xffc080, 3, 6], [0xff2020, 2, 2], [0x20ff40, 2, 2]] }, envI: 0.65, fov: 50 });
  const { S, camera, ups } = sc;
  sky(S, { top: 0x01030c, mid: 0x081436, hor: 0x1c3060, moon: [-1, 0.4, 0.3], aurora: 0.4 });
  const X = 4.6, Z0 = -3.4, Z1 = 4.2, H = 3.4;
  const { B } = room(S, ups, { X, Z0, Z1, H, wall: 0xd8c8a8, win: [-1.4, 1.4, 1.0, 2.7] });
  const wood = new THREE.MeshStandardMaterial({ map: MAT.planks.map, color: 0x7a4a2a, roughness: 0.55 });
  // the pigeonhole wall: a grid of cubbies, most of them holding a letter or two
  const CX = 0.6, CW = 6.4, CH = 2.3, NX = 16, NY = 8, cw = CW / NX, ch = CH / NY, y0 = 0.6;
  B(CW + 0.1, CH + 0.1, 0.06, CX, y0 + CH / 2, Z0 + 0.03, wood);
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wood, NX + NY + 2); let si = 0;
  for (let i = 0; i <= NX; i++) m4set(slats, si++, new V3(CX - CW / 2 + i * cw, y0 + CH / 2, Z0 + 0.22), new THREE.Euler(), new V3(0.025, CH, 0.4));
  for (let j = 0; j <= NY; j++) m4set(slats, si++, new V3(CX, y0 + j * ch, Z0 + 0.22), new THREE.Euler(), new V3(CW, 0.025, 0.4));
  slats.castShadow = true; S.add(slats);
  const env = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.16), ENV_M, NX * NY * 2); let ei = 0;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const k = R(); if (k < 0.25) continue;
    for (let e = 0; e < (k > 0.75 ? 2 : 1); e++) m4set(env, ei++, new V3(CX - CW / 2 + (i + 0.5) * cw + rr(-0.02, 0.02), y0 + j * ch + 0.1 + e * 0.02, Z0 + 0.12 + e * 0.06), new THREE.Euler(-1.35 + rr(-0.1, 0.1), rr(-0.15, 0.15), rr(-0.2, 0.2)));
  }
  env.count = ei; S.add(env);
  B(CW + 0.4, 0.12, 0.5, CX, y0 + CH + 0.1, Z0 + 0.25, wood);
  garland(S, [new V3(CX - CW / 2, y0 + CH + 0.25, Z0 + 0.45), new V3(CX, y0 + CH + 0.1, Z0 + 0.5), new V3(CX + CW / 2, y0 + CH + 0.25, Z0 + 0.45)], { thick: 0.08, colors: PAL.warm });
  const sign = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#1a3a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8b860'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#f0e0b0'; g.font = 'bold 50px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LETTERS  ·  PARCELS', w / 2, h / 2 + 3); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), new THREE.MeshStandardMaterial({ map: sign, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.12 })); sg.position.set(CX, H - 0.35, Z0 + 0.02); S.add(sg);
  // the counter with a brass grille, a stamping machine and a postmistress at work
  const CZ = -1.1;
  B(6.2, 1.05, 0.7, 0.9, 0.525, CZ, wood);
  B(6.4, 0.06, 0.85, 0.9, 1.08, CZ, new THREE.MeshStandardMaterial({ color: 0x3a1a10, roughness: 0.35 }));
  const grille = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 6), MAT.gold, 40);
  for (let i = 0; i < 40; i++) m4set(grille, i, new V3(-2.1 + i * 0.155, 1.52, CZ + 0.3)); S.add(grille);
  B(6.2, 0.05, 0.05, 0.9, 1.93, CZ + 0.3, MAT.gold);
  const machine = new THREE.Group(); machine.position.set(1.4, 1.1, CZ - 0.05); S.add(machine);
  const castR = new THREE.MeshPhysicalMaterial({ color: 0x8a0c0c, roughness: 0.35, clearcoat: 0.8 });
  const mb = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.3, 0.35, 2, 0.04), castR); mb.position.y = 0.15; machine.add(mb);
  const arm = new THREE.Group(); arm.position.set(0, 0.32, -0.1); machine.add(arm);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 8), MAT.gold); rod.rotation.x = Math.PI / 2; rod.position.z = 0.22; arm.add(rod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshStandardMaterial({ color: 0x101010 })); knob.position.z = 0.45; arm.add(knob);
  const pile = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.16), ENV_M, 14);
  for (let i = 0; i < 14; i++) m4set(pile, i, new V3(0.85 + (i % 2) * 0.05, 1.12 + i * 0.006, CZ - 0.1), new THREE.Euler(-Math.PI / 2, 0, rr(-0.3, 0.3))); S.add(pile);
  const pm = figure(S, { coat: 0x1a2a4a, hat: 0x1a2a4a, scarf: 0xb01818, trousers: 0x1a1a24, skates: false, long: true });
  pm.g.position.set(1.15, 0, CZ - 0.75); pm.g.rotation.y = 0.15;
  ups.push(t => {
    const c = (t * 0.9) % 2.2, k = c < 0.35 ? Math.sin(c / 0.35 * Math.PI) : 0;       // thunk: stamp, pause, move the letter across
    arm.rotation.x = -k * 0.55;
    pm.arms[1].sh.rotation.set(-0.9 - (1 - k) * 0.25, 0, 0.25); pm.arms[1].el.rotation.set(-0.6 + k * 0.4, 0, 0);
    const sw = c > 0.6 && c < 1.4 ? Math.sin((c - 0.6) / 0.8 * Math.PI) : 0;
    pm.arms[-1].sh.rotation.set(-0.8, 0, -0.2 - sw * 0.5); pm.arms[-1].el.rotation.set(-0.7, 0, 0);
    pm.head.rotation.set(0.35, Math.sin(t * 0.2) * 0.12 - sw * 0.25, 0); pm.torso.rotation.x = 0.08;
  });
  // a chute in the right wall pouring letters onto a heap of sacks
  const chute = new THREE.Group(); chute.position.set(X - 0.45, 2.3, 2.2); chute.rotation.z = -0.65; S.add(chute);
  const cb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.7), wood); chute.add(cb);
  for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.04), wood); side.position.set(0, 0.09, s * 0.35); chute.add(side); }
  const hatch = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshBasicMaterial({ color: 0x080404 })); hatch.position.set(X - 0.01, 2.9, 2.2); hatch.rotation.y = -Math.PI / 2; S.add(hatch);
  for (let i = 0; i < 7; i++) sack(S, X - 1.1 + rr(-0.5, 0.4), 2.2 + rr(-1, 1), rr(0, 6), rr(0.8, 1.1));
  const heap = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.16), ENV_M, 60);
  for (let i = 0; i < 60; i++) { const a = R() * 7, r = Math.sqrt(R()) * 0.9; m4set(heap, i, new V3(X - 1.6 + Math.cos(a) * r, 0.01 + (1 - r) * 0.12 + R() * 0.04, 2.2 + Math.sin(a) * r * 1.3), new THREE.Euler(-Math.PI / 2 + rr(-0.3, 0.3), 0, R() * 7)); }
  S.add(heap);
  const NL = 26, fall = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.16), ENV_M, NL), lt = [...Array(NL)].map(() => ({ o: R(), sp: rr(0.7, 1.1), sx: rr(-1, 1), sz: rr(-1, 1), r: R() * 6 }));
  fall.frustumCulled = false; S.add(fall);
  const P = new V3(), E = new THREE.Euler(), sc1 = new V3(1, 1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  ups.push(t => {
    lt.forEach((l, i) => {
      const u = ((t * 0.16 * l.sp + l.o) % 1);
      if (u < 0.35) { const k = u / 0.35; P.set(-0.8 + k * 1.6, 0.06, l.sz * 0.2).applyAxisAngle(new V3(0, 0, 1), -0.65).add(chute.position); E.set(-Math.PI / 2 + 0.65, 0, l.r); }
      else { const k = (u - 0.35) / 0.65; const ex = new V3(0.8, 0.06, 0).applyAxisAngle(new V3(0, 0, 1), -0.65).add(chute.position);
        P.set(ex.x - k * (0.9 + l.sx * 0.3) + Math.sin(k * 9 + l.r) * 0.12, ex.y - Math.min(1, k * 1.15) * (ex.y - 0.25 - (1 - Math.abs(l.sx)) * 0.2), ex.z + l.sz * 0.4 * k);
        E.set(Math.sin(k * 11 + l.r) * 1.2 + k * 2, l.r + k * 3, Math.cos(k * 8 + l.r) * 0.8); }
      M.compose(P, Q.setFromEuler(E), sc1); fall.setMatrixAt(i, M);
    });
    fall.instanceMatrix.needsUpdate = true;
  });
  // lamps, a clock that keeps real time, a tree by the window, parcels waiting on a trolley
  for (const x of [-2, 1, 3.6]) { const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), MAT.wire); cord.position.set(x, H - 0.3, 0.8); S.add(cord); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d4a34, side: THREE.DoubleSide, roughness: 0.5 })); sh.position.set(x, H - 0.65, 0.8); S.add(sh); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), MAT.lampGlass); bl.position.set(x, H - 0.72, 0.8); S.add(bl); glow(S, bl.position, 0xffb060, 1, 0.5); const L = new THREE.PointLight(0xffb070, 5, 0, 2); L.position.set(x, H - 0.8, 0.8); S.add(L); flicker(ups, L, 5, 0.03, 0.3); }
  const ph = new THREE.PointLight(0xffc080, 6, 0, 2); ph.position.set(CX, 2.4, Z0 + 1.4); S.add(ph);
  stationClock(S, new V3(-2.6, H - 0.8, -0.4), ups);
  xmasTree(S, { x: -X + 0.9, z: 3.2, height: 2.4, radius: 0.85, snow: 0, nBulbs: 260, nOrn: 40, colors: PAL.multi, bulbSize: 0.028, ups, lights: 1, lightI: 3, seed: 291 });
  wreath(S, new V3(X - 0.02, 1.9, -1.6), -Math.PI / 2, 0.42);
  const trolley = new THREE.Group(); trolley.position.set(-2.4, 0, 1.6); trolley.rotation.y = 0.4; S.add(trolley);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.7), wood); tb.position.y = 0.35; trolley.add(tb);
  for (const [x, z] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 14), MAT.metal); w.rotation.x = Math.PI / 2; w.position.set(x, 0.12, z); trolley.add(w); }
  const paper = new THREE.MeshStandardMaterial({ color: 0xa88a5a, roughness: 0.9 }), string = new THREE.MeshStandardMaterial({ color: 0xe8e0d0 });
  for (let i = 0; i < 5; i++) { const w = rr(0.3, 0.55), h = rr(0.18, 0.35), d = rr(0.25, 0.4), p = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.015), paper); p.position.set(rr(-0.35, 0.35), 0.38 + h / 2 + (i > 2 ? 0.3 : 0), rr(-0.15, 0.15)); p.rotation.y = rr(-0.4, 0.4); p.castShadow = true; trolley.add(p); const s1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h + 0.01, 0.015), string); s1.position.copy(p.position); s1.rotation.copy(p.rotation); trolley.add(s1); }
  lantern(S, new V3(-X + 0.3, 1.1, -1.0), { scale: 2, light: true, intensity: 2, ups });
  lightShaft(S, { pos: new V3(-X + 0.1, 2.3, 0), dir: new V3(1, -0.5, 0.1), length: 4.5, r0: 0.6, r1: 1.6, color: 0x9fb4ff, intensity: 0.06, dust: 1.2 });
  lightString(S, [new V3(-X + 0.15, H - 0.1, -1.6), new V3(-X + 0.15, H - 0.1, 1.6)], { perSeg: 16, sag: 0.25, colors: PAL.multi, size: 0.04, intensity: 5 });
  wanderingCat(S, ups, camera, [[new V3(-1.8, 1.11, CZ + 0.15), new V3(3.6, 1.11, CZ + 0.15)], [new V3(X - 2, 0, 3.6), new V3(-2, 0, 3.4)]], { chance: 0.45, color: 0x141414 });
  hideGnome(S, ups, [[CX + CW / 2 - 0.25, y0 + 3 * ch + 0.02, Z0 + 0.3, 0], [X - 0.6, 0.0, 0.6, -1.2], [-X + 0.35, 0.98, 0.9, 1.4]], 0.7);
  return { title: 'The Post Office', S, camera, ups, exposure: 1.05, bloom: [0.45, 0.4, 0.9], dof: 0.6,
    grade: { tint: [1.05, 0.99, 0.93], sat: 1.04, con: 1.03 },
    amb: { fire: 0.15, wind: 0.2, bells: 0.3 },
    orbit: { target: new V3(0.8, 1.4, -0.6), radius: [3.6, 4.6], height: [1.5, 2.2], angle: [-0.45, 0.45], pan: [1.4, 0.3, 0.4] } };
}
