import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V3 } from '../core.js';
import { wanderingCat } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { lightShaft, sparks } from '../fx/atmosphere.js';
import { flicker, glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { fire, smoke } from '../particles.js';
import { m4set } from '../props/buildings.js';
import { garland, wreath } from '../props/decor.js';
import { figure, lathe } from '../props/people.js';
import { sky } from '../sky.js';
import { TEX } from '../textures.js';
import { reseed, rr } from '../util/random.js';
import { room } from './interior.js';
import { shell } from './shell.js';

const CRUST = new THREE.MeshStandardMaterial({ color: 0xb06a2a, roughness: 0.7, bumpMap: TEX.stone, bumpScale: 0.4 });
const CRUST_D = new THREE.MeshStandardMaterial({ color: 0x7a3e14, roughness: 0.7 });
const LOAF = new THREE.SphereGeometry(1, 16, 10).scale(0.17, 0.09, 0.11).translate(0, 0.07, 0);
const ROUND = new THREE.SphereGeometry(1, 16, 10).scale(0.12, 0.08, 0.12).translate(0, 0.06, 0);
function pie(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const tin = new THREE.Mesh(lathe([[0.001, 0], [0.13, 0], [0.16, 0.05], [0.165, 0.05], [0.001, 0.05]], 24), MAT.metal); g.add(tin);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), CRUST); top.scale.y = 0.25; top.position.y = 0.045; g.add(top);
  for (let i = 0; i < 5; i++) { const lat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.02), CRUST_D); lat.position.set(0, 0.075, -0.1 + i * 0.05); g.add(lat); const l2 = lat.clone(); l2.rotation.y = Math.PI / 2; l2.position.set(-0.1 + i * 0.05, 0.078, 0); g.add(l2); }
  return g;
}
function cake(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  g.add(new THREE.Mesh(lathe([[0.001, 0], [0.08, 0], [0.03, 0.04], [0.03, 0.08], [0.2, 0.1], [0.2, 0.11], [0.001, 0.11]], 24), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.6, roughness: 0.1 })));
  const top = new THREE.Group(); top.position.y = 0.11; g.add(top);
  const sponge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 28), new THREE.MeshStandardMaterial({ color: 0x8a5028, roughness: 0.8 })); sponge.position.y = 0.08; top.add(sponge);
  const ice = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.04, 28), new THREE.MeshStandardMaterial({ color: 0xfaf6f0, roughness: 0.4 })); ice.position.y = 0.17; top.add(ice);
  const cherry = new THREE.MeshStandardMaterial({ color: 0xc0101a, roughness: 0.3 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), cherry); d.position.set(Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12); top.add(d); }
  const holly = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: 0x1a5a2a })); holly.position.y = 0.205; holly.scale.set(1.5, 0.4, 0.8); top.add(holly);
  return g;
}

// ================================================================ SCENE — the village bakery
export function sceneBakery() {
  reseed(310);
  const sc = shell({ fog: 0x0a0d18, fogD: 0.01, moonDir: [-1, 0.5, 0.2], moonI: 0.8, moonCol: 0x7f9cff, hemiSky: 0x40302a, hemiGround: 0x1a100c, hemiI: 0.22, shadowExtent: 9,
    env: { top: 0x1a0c08, hor: 0x3a1c10, bot: 0x140a06, blobs: [[0xff7020, 5, 10], [0xffc080, 3, 6]] }, envI: 0.65, fov: 50 });
  const { S, camera, ups } = sc;
  sky(S, { top: 0x01030c, mid: 0x081436, hor: 0x1c3060, moon: [-1, 0.4, 0.3], aurora: 0.3 });
  const X = 4.4, Z0 = -3.4, Z1 = 4.2, H = 3.2;
  const { B } = room(S, ups, { X, Z0, Z1, H, wall: 0xf0e0c4, win: [-0.6, 1.8, 0.95, 2.5] });
  // the wood-fired oven: a brick dome in the back wall with an arched mouth and a fire inside
  const OX = 1.6, OZ = Z0 + 1.0;
  B(3.0, 1.0, 1.9, OX, 0.5, OZ, MAT.brick);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), MAT.brick); dome.position.set(OX, 1.0, OZ - 0.2); dome.scale.set(1.1, 0.9, 0.8); dome.castShadow = true; S.add(dome);
  const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, H - 2.1, 12), MAT.brick); flue.position.set(OX, 2.1 + (H - 2.1) / 2, OZ - 0.5); S.add(flue);
  const mouth = new THREE.Shape(); mouth.moveTo(-0.45, 0); mouth.lineTo(0.45, 0); mouth.lineTo(0.45, 0.32); mouth.absarc(0, 0.32, 0.45, 0, Math.PI, false); mouth.closePath();
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(mouth, { depth: 0.35, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0x0a0402 })); arch.position.set(OX, 1.0, OZ + 0.62); S.add(arch);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 24, Math.PI), MAT.brick); rim.position.set(OX, 1.32, OZ + 0.98); S.add(rim);
  fire(S, new V3(OX, 1.02, OZ + 0.55), { scale: 0.32, intensity: 0, ups, light: false, embers: true });
  const ovenL = new THREE.PointLight(0xff7a30, 9, 0, 2); ovenL.position.set(OX, 1.35, OZ + 1.25); S.add(ovenL); flicker(ups, ovenL, 9, 0.25, 1.2);
  glow(S, new V3(OX, 1.3, OZ + 0.9), 0xff7020, 2.2, 0.6);
  B(3.2, 0.08, 0.5, OX, 1.02, OZ + 1.2, MAT.stone);
  // the baker, sliding loaves in and out on a long peel
  const baker = figure(S, { coat: 0xf2eee6, hat: 0xf8f6f0, scarf: 0xb01818, trousers: 0x3a3a40, skates: false, long: true });
  baker.g.position.set(OX - 0.35, 0, OZ + 2.3); baker.g.rotation.y = Math.PI;
  const peel = new THREE.Group(); S.add(peel);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 8), MAT.darkWood); pole.rotation.x = Math.PI / 2; pole.position.z = 0.9; peel.add(pole);
  const blade = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.015, 0.36, 2, 0.006), MAT.planks); blade.position.z = -0.1; peel.add(blade);
  const onPeel = new THREE.Mesh(LOAF, CRUST); onPeel.position.set(0, 0.008, -0.1); peel.add(onPeel);
  ups.push(t => {
    const c = (t * 0.14) % 1, k = c < 0.4 ? THREE.MathUtils.smootherstep(c / 0.4, 0, 1) : c < 0.5 ? 1 : c < 0.9 ? 1 - THREE.MathUtils.smootherstep((c - 0.5) / 0.4, 0, 1) : 0;
    peel.position.set(OX - 0.1, 1.12, OZ + 2.0 - k * 1.35); onPeel.visible = c < 0.45 || c > 0.95;
    baker.g.position.z = OZ + 2.45 - k * 0.35;
    for (const sd of [-1, 1]) { baker.arms[sd].sh.rotation.set(-1.1 - k * 0.25, 0, sd * 0.15); baker.arms[sd].el.rotation.set(-0.5 + k * 0.35, 0, 0); }
    baker.torso.rotation.x = 0.12 + k * 0.12; baker.head.rotation.y = Math.sin(t * 0.3) * 0.1;
  });
  // racks of bread along the right wall
  for (let r = 0; r < 4; r++) B(0.6, 0.04, 2.8, X - 0.32, 0.5 + r * 0.5, 0.2, MAT.planks);
  for (const z of [-1.2, 1.6]) B(0.06, 2.1, 0.06, X - 0.62, 1.05, z, MAT.darkWood);
  const loaves = new THREE.InstancedMesh(LOAF, CRUST, 40), rounds = new THREE.InstancedMesh(ROUND, CRUST_D, 24); let li = 0, ri = 0;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) { const z = -1.0 + i * 0.27 + rr(-0.03, 0.03); if (r % 2 === 0 || i % 2) m4set(loaves, li++, new V3(X - 0.32 + rr(-0.05, 0.05), 0.52 + r * 0.5, z), new THREE.Euler(0, Math.PI / 2 + rr(-0.2, 0.2), 0)); else m4set(rounds, ri++, new V3(X - 0.32, 0.52 + r * 0.5, z)); }
  loaves.count = li; rounds.count = ri; loaves.castShadow = rounds.castShadow = true; S.add(loaves, rounds);
  // counter with cakes and a cooling pie on the windowsill, steam rising off it
  B(3.2, 0.95, 0.75, -1.4, 0.475, -1.6, new THREE.MeshStandardMaterial({ map: MAT.planks.map, color: 0x8a5a3a, roughness: 0.55 }));
  B(3.3, 0.05, 0.85, -1.4, 0.97, -1.6, MAT.stone);
  cake(S, -2.4, 0.995, -1.6, 1.1); cake(S, -1.5, 0.995, -1.5, 0.9);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(ROUND, CRUST); b.position.set(-0.6 + (i % 3) * 0.26, 1.0, -1.75 + Math.floor(i / 3) * 0.25); b.scale.setScalar(0.7); S.add(b); }
  const gb = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.03, 0.35, 1, 0.01), MAT.metal); gb.position.set(-0.5, 0.99, -1.65); S.add(gb);
  pie(S, -X + 0.15, 0.95, 0.2, 1.1); pie(S, -X + 0.15, 0.95, 1.1, 1);
  smoke(S, new V3(-X + 0.15, 1.05, 0.2), { count: 30, height: 0.9, spread: 0.12, size: 0.25, color: 0xe8e4e0, opacity: 0.18, rate: 0.12, wind: new V3(0.15, 0, 0) });
  smoke(S, new V3(-X + 0.15, 1.05, 1.1), { count: 30, height: 0.8, spread: 0.12, size: 0.22, color: 0xe8e4e0, opacity: 0.16, rate: 0.1, wind: new V3(0.15, 0, 0) });
  // flour hanging in the light from the window
  lightShaft(S, { pos: new V3(-X + 0.1, 2.3, 0.6), dir: new V3(1, -0.55, 0.05), length: 5, r0: 0.7, r1: 1.9, color: 0xb0c0ff, intensity: 0.07, dust: 2.2 });
  sparks(S, ups, { center: new V3(-1.8, 1.7, 0.6), box: new V3(3, 1.6, 2.2), count: 70, color: 0x8a8070, size: 0.008, speed: 0.04 });
  // pans on the wall, a garland, warm lamps
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16 + i * 0.02, 0.14 + i * 0.02, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0xb06a3a, metalness: 0.8, roughness: 0.3 })); p.rotation.x = Math.PI / 2; p.position.set(-2.8 + i * 0.5, 2.3, Z0 + 0.05); S.add(p); }
  garland(S, [new V3(-X + 0.2, H - 0.15, -2.8), new V3(-1, H - 0.4, Z0 + 0.15), new V3(OX - 1.5, H - 0.15, Z0 + 0.15)], { thick: 0.08, colors: PAL.warm });
  wreath(S, new V3(X - 0.02, 2.5, 0.2), -Math.PI / 2, 0.4);
  for (const x of [-1.8, 0.6]) { const L = new THREE.PointLight(0xffb070, 4, 0, 2); L.position.set(x, H - 0.7, 0.8); S.add(L); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), MAT.lampGlass); bl.position.copy(L.position); S.add(bl); glow(S, bl.position, 0xffb060, 1, 0.45); }
  lightString(S, [new V3(-X + 0.15, H - 0.1, -0.8), new V3(-X + 0.15, H - 0.1, 2.0)], { perSeg: 14, sag: 0.25, colors: PAL.multi, size: 0.04, intensity: 5 });
  wanderingCat(S, ups, camera, [[new V3(-2.8, 0.995, -1.45), new V3(-0.2, 0.995, -1.4)], [new V3(-X + 0.5, 0, 3), new V3(X - 1.2, 0, 2.6)]], { chance: 0.45, color: 0xc07a38 });
  hideGnome(S, ups, [[X - 0.32, 2.02, 1.35, -1.57], [-X + 0.4, 0, -2.8, 0.8], [OX + 1.3, 1.06, OZ + 1.2, 0]], 0.7);
  return { title: 'The Bakery', S, camera, ups, exposure: 1.05, bloom: [0.48, 0.4, 0.9], dof: 0.6,
    grade: { tint: [1.06, 1.0, 0.92], sat: 1.05, con: 1.03 },
    amb: { fire: 0.6, wind: 0.15 },
    orbit: { target: new V3(0.4, 1.3, -0.8), radius: [3.6, 4.8], height: [1.4, 2.2], angle: [-0.5, 0.45], pan: [1.4, 0.3, 0.4] } };
}
