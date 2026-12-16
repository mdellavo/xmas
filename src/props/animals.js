import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Col, V3, sstep } from '../core.js';
import { MAT } from '../materials.js';
import { lantern } from './buildings.js';
import { presents } from './decor.js';
import { R, rr, vnoise } from '../util/random.js';

export function snowman(parent, x, y, z, rotY = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(s); parent.add(g);
  const ball = (r, yy) => { const geo = new THREE.SphereGeometry(r, 24, 16), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i); v.multiplyScalar(1 + (vnoise(v.x * 9 + yy, v.z * 9 + v.y * 5) - 0.5) * 0.06); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, MAT.snow); m.position.y = yy; m.castShadow = m.receiveShadow = true; g.add(m); };
  ball(0.48, 0.42); ball(0.36, 1.12); ball(0.25, 1.63);
  const coal = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6 });
  for (const sx of [-0.08, 0.08]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), coal); e.position.set(sx, 1.7, 0.22); g.add(e); }
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), coal); b.position.set(0, 1.0 + i * 0.13, 0.35 - Math.abs(i - 1) * 0.02); g.add(b); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0xd8601a, roughness: 0.6 })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.63, 0.33); g.add(nose);
  const hatG = new THREE.Group(); hatG.position.y = 1.83; g.add(hatG); g.userData.hat = hatG;   // grouped so the hat can blow away
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 20), coal); hat.position.y = 0.12; hatG.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.025, 24), coal); hatG.add(brim);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.163, 0.05, 20), MAT.red); band.position.y = 0.04; hatG.add(band);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 28), MAT.red); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.42; g.add(scarf);
  const tail = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.38, 0.04, 2, 0.015), MAT.red); tail.position.set(0.12, 1.25, 0.24); tail.rotation.z = 0.15; g.add(tail);
  for (const s of [-1, 1]) {
    const pts = [new V3(s * 0.3, 1.2, 0), new V3(s * 0.6, 1.38, 0.05), new V3(s * 0.85, 1.55, 0.02)];
    const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.018, 5), MAT.bark); g.add(arm);
    const tw = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pts[1], new V3(s * 0.7, 1.58, 0.05)]), 4, 0.01, 4), MAT.bark); g.add(tw);
  }
  return g;
}

// ---------------------------------------------------------------- reindeer & sleigh
export const DEER = {
  coat: new THREE.MeshPhysicalMaterial({ color: 0x4a3020, roughness: 0.95, sheen: 1, sheenColor: new Col(0xb08a60), sheenRoughness: 0.6 }),
  pale: new THREE.MeshPhysicalMaterial({ color: 0xb8a68a, roughness: 0.95, sheen: 1, sheenColor: new Col(0xffffff), sheenRoughness: 0.6 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.8 }),
  antler: new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 0.7 }),
};
export function reindeer(parent, { x = 0, y = 0, z = 0, rotY = 0, s = 1, ups, harness = false, graze = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(s); parent.add(g);
  const add = (geo, mat, px, py, pz, sx = 1, sy = 1, sz = 1, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); m.castShadow = true; par.add(m); return m; };
  const sph = new THREE.SphereGeometry(1, 24, 16);
  add(sph, DEER.coat, 0, 1.08, 0, 0.36, 0.36, 0.78);                 // barrel
  add(sph, DEER.pale, 0, 0.98, 0.05, 0.3, 0.26, 0.62);                // belly
  add(sph, DEER.coat, 0, 1.12, -0.52, 0.33, 0.33, 0.36);              // rump
  add(sph, DEER.pale, 0, 1.2, 0.5, 0.33, 0.38, 0.34);                 // chest / mane
  add(sph, DEER.pale, 0, 1.08, -0.86, 0.07, 0.09, 0.06);              // tail
  // legs
  const legG = new THREE.CylinderGeometry(1, 0.7, 1, 10).translate(0, -0.5, 0);
  const legs = [];
  for (const [lx, lz] of [[-0.17, 0.48], [0.17, 0.48], [-0.17, -0.55], [0.17, -0.55]]) {
    const hip = new THREE.Group(); hip.position.set(lx, 1.0, lz); g.add(hip); legs.push(hip);
    add(legG, DEER.coat, 0, 0, 0, 0.085, 0.5, 0.085, hip);
    const knee = new THREE.Group(); knee.position.y = -0.5; hip.add(knee);
    add(legG, DEER.dark, 0, 0, 0, 0.045, 0.46, 0.045, knee);
    add(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 8), DEER.dark, 0, -0.47, 0.01, 1, 1, 1, knee);
  }
  // neck + head on a pivot so it can graze
  const neck = new THREE.Group(); neck.position.set(0, 1.28, 0.62); g.add(neck);
  const nk = add(new THREE.CylinderGeometry(0.13, 0.19, 0.62, 12), DEER.pale, 0, 0.26, 0.12, 1, 1, 1, neck); nk.rotation.x = 0.5;
  const head = new THREE.Group(); head.position.set(0, 0.55, 0.3); neck.add(head);
  add(sph, DEER.coat, 0, 0, 0.06, 0.11, 0.12, 0.2, head);
  add(sph, DEER.coat, 0, -0.05, 0.24, 0.075, 0.07, 0.11, head);
  const nose = add(sph, harness ? new THREE.MeshStandardMaterial({ color: 0x300808, roughness: 0.4 }) : DEER.dark, 0, -0.04, 0.34, 0.035, 0.03, 0.025, head);
  for (const sx of [-1, 1]) {
    add(sph, DEER.dark, sx * 0.075, 0.03, 0.12, 0.018, 0.018, 0.018, head);
    const ear = add(new THREE.ConeGeometry(0.04, 0.14, 8), DEER.coat, sx * 0.1, 0.09, -0.02, 1, 1, 0.5, head); ear.rotation.z = -sx * 1.1;
    // antlers: main beam with tines
    const beam = [new V3(sx * 0.05, 0.1, -0.02), new V3(sx * 0.16, 0.3, -0.12), new V3(sx * 0.26, 0.55, -0.08), new V3(sx * 0.3, 0.75, 0.06), new V3(sx * 0.26, 0.88, 0.16)];
    const bc = new THREE.CatmullRomCurve3(beam); add(new THREE.TubeGeometry(bc, 16, 0.018, 6), DEER.antler, 0, 0, 0, 1, 1, 1, head);
    for (const [t, dx, dy, dz] of [[0.25, 0.02, 0.12, 0.16], [0.5, 0.08, 0.16, 0.1], [0.72, -0.06, 0.14, 0.12], [0.9, 0.06, 0.08, 0.06]]) {
      const p0 = bc.getPointAt(t), p1 = p0.clone().add(new V3(sx * dx, dy, dz));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p0.clone().lerp(p1, 0.5).add(new V3(0, 0.02, 0)), p1]), 6, 0.011, 5), DEER.antler, 0, 0, 0, 1, 1, 1, head);
    }
  }
  if (harness) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 28), MAT.red); strap.position.set(0, 1.12, 0.32); strap.scale.set(1.05, 1.1, 1); g.add(strap);
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), MAT.gold); b.position.set(Math.sin(a) * 0.36, 1.12 - Math.cos(a) * 0.38, 0.33); g.add(b); }
  }
  const ph = R() * 100, rate = rr(0.45, 0.7);
  ups && ups.push((t) => {
    const tt = t * rate + ph;
    const down = graze ? sstep(Math.sin(tt * 0.22), 0.1, 0.7) : 0;   // slowly lower the head to the snow and back up
    neck.rotation.x = down * 1.25 + Math.sin(tt * 0.9) * 0.03;
    head.rotation.x = down * 0.5 - 0.15; head.rotation.y = Math.sin(tt * 0.31) * 0.25 * (1 - down);
    g.children[0].scale.y = 0.36 * (1 + Math.sin(tt * 1.7) * 0.012);
    g.children[4].rotation.x = Math.max(0, Math.sin(tt * 2.3) - 0.85) * 3;
  });
  return { group: g, nose };
}
export function sleigh(parent, { x = 0, y = 0, z = 0, rotY = 0, ups } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const lac = new THREE.MeshPhysicalMaterial({ color: 0x7a0a0c, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 });
  // side profile with a curled front
  const sh = new THREE.Shape(); sh.moveTo(-1.3, 0.35); sh.lineTo(1.0, 0.35); sh.quadraticCurveTo(1.55, 0.4, 1.5, 0.95); sh.quadraticCurveTo(1.45, 1.25, 1.2, 1.15); sh.quadraticCurveTo(1.05, 0.95, 0.9, 0.85);
  sh.lineTo(0.2, 0.82); sh.quadraticCurveTo(-0.3, 1.35, -1.0, 1.45); sh.quadraticCurveTo(-1.4, 1.45, -1.35, 1.1); sh.closePath();
  for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), lac); side.rotation.y = -Math.PI / 2; side.position.x = s * 0.55 - (s > 0 ? 0.06 : 0); side.castShadow = true; g.add(side); }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 2.4), lac); floor.position.set(0, 0.38, -0.1); g.add(floor);
  const seat = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.22, 0.6, 3, 0.08), MAT.red); seat.position.set(0, 0.62, -0.55); g.add(seat);
  const back = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.6, 0.18, 3, 0.08), MAT.red); back.position.set(0, 0.95, -0.92); back.rotation.x = -0.25; g.add(back);
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.06, 0.7, 2, 0.03), new THREE.MeshPhysicalMaterial({ color: 0x1a4a2a, roughness: 0.9, sheen: 1 })); blanket.position.set(0, 0.76, -0.5); blanket.rotation.set(0.1, 0.1, 0.05); g.add(blanket);
  // gold trim and runners
  for (const s of [-1, 1]) {
    const run = [new V3(s * 0.5, 0.05, -1.4), new V3(s * 0.5, 0.0, 0), new V3(s * 0.5, 0.05, 1.2), new V3(s * 0.5, 0.35, 1.6), new V3(s * 0.5, 0.6, 1.45), new V3(s * 0.5, 0.5, 1.3)];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), 40, 0.035, 8), MAT.gold));
    for (const zz of [-0.9, 0.1, 0.9]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), MAT.gold); st.position.set(s * 0.5, 0.2, zz); g.add(st); }
    const trim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sh.getPoints(30).map(p => new V3(s * 0.585, p.y, -p.x))), 120, 0.016, 5, true), MAT.gold); g.add(trim);
  }
  presents(g, 0, 0.3, 5, 0.35, 0.42);
  lantern(g, new V3(0.62, 1.0, 0.95), { scale: 2, light: true, intensity: 2.5, ups });
  lantern(g, new V3(-0.62, 1.0, 0.95), { scale: 2, light: false });
  return g;
}
