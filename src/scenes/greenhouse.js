import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Col, U, V3 } from '../core.js';
import { wanderingCat } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { lightShaft } from '../fx/atmosphere.js';
import { lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { lantern, m4set } from '../props/buildings.js';
import { lathe } from '../props/people.js';
import { GLSL_NOISE } from '../shaders.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { R, fbm, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// misted glass: condensation with drops that run down and leave clear trails; roof panes collect snow
function paneMat(roof) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: U.time, uRoof: { value: roof ? 1 : 0 }, uSettle: U.settle },
    vertexShader: `varying vec3 vPW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vPW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime, uRoof, uSettle; varying vec3 vPW; varying vec2 vUv;
      ${GLSL_NOISE}
      void main(){
        vec2 p = vec2(vPW.x + vPW.z, vPW.y)*vec2(1., 1.);
        float mist = .16 + .2*fbm2(p*1.3) + .14*smoothstep(2.5, 0., vPW.y);
        // drips: in narrow columns, each with a head sliding down and a clear trail above it
        float cx = floor(p.x*7.), fx = fract(p.x*7.) - .5, r = h12(vec2(cx, 3.1));
        float head = fract(-uTime*(.02 + r*.03) + r*7.)*6. - .5;
        float trail = smoothstep(.12, .0, abs(fx + sin(p.y*3. + r*9.)*.12))*step(head, p.y)*step(r, .55)*smoothstep(head + 2.5, head, p.y);
        float bead = smoothstep(.09, .0, length(vec2(fx, (p.y - head)*.6)))*step(r, .55);
        float dots = smoothstep(.62, .7, n2(p*38.))*.5;
        float a = clamp(mist*(1. - trail*.9) + dots*.15, 0., .6);
        vec3 col = vec3(.78,.84,.9)*(.35 + .35*smoothstep(0., 4., vPW.y)) + vec3(1.,.9,.75)*bead*.8;
        // snow lying on the roof glass, thickening as the visit goes on
        if(uRoof > .5){
          float s = smoothstep(.75 - uSettle*.6, .85 - uSettle*.6, fbm2(p*.8)*.8 + n2(p*4.)*.2);
          col = mix(col, vec3(.55,.6,.72), s); a = mix(a, .97, s);
        }
        gl_FragColor = vec4(col, a);
      }`,
  });
}

// a poinsettia: red bracts in rosettes over dark leaves
const BRACT = new THREE.SphereGeometry(1, 8, 6).scale(0.045, 0.012, 0.11).translate(0, 0, 0.1);
const BR_M = new THREE.MeshPhysicalMaterial({ color: 0xc0101a, roughness: 0.55, sheen: 0.6, sheenColor: new Col(0xff6060) });
const LEAF_M = new THREE.MeshStandardMaterial({ color: 0x1a4020, roughness: 0.6 });
const POT_M = new THREE.MeshStandardMaterial({ color: 0xa85a38, roughness: 0.85 });
function poinsettia(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const pot = new THREE.Mesh(lathe([[0.001, 0], [0.11, 0], [0.15, 0.2], [0.17, 0.21], [0.17, 0.24], [0.001, 0.24]], 16), POT_M); pot.castShadow = true; g.add(pot);
  const br = new THREE.InstancedMesh(BRACT, BR_M, 42), lv = new THREE.InstancedMesh(BRACT, LEAF_M, 18); let b = 0, l = 0;
  for (let c = 0; c < 6; c++) {
    const ca = c / 6 * Math.PI * 2 + R(), cr = c ? 0.12 : 0, cy = 0.34 + R() * 0.06;
    for (let k = 0; k < 7; k++) m4set(br, b++, new V3(Math.cos(ca) * cr, cy, Math.sin(ca) * cr), new THREE.Euler(rr(-0.5, -0.2), k / 7 * Math.PI * 2 + c, 0, 'YXZ'), new V3(1, 1, rr(0.8, 1.3)));
    for (let k = 0; k < 3; k++) m4set(lv, l++, new V3(Math.cos(ca) * cr * 1.3, cy - 0.06, Math.sin(ca) * cr * 1.3), new THREE.Euler(-0.1, ca + k * 2.1, 0, 'YXZ'), new V3(1.2, 1, 1.4));
  }
  br.castShadow = true; g.add(br, lv);
  return g;
}
// a little orange tree in a tub
const FRUIT_M = new THREE.MeshStandardMaterial({ color: 0xff8a10, roughness: 0.45, emissive: 0x401000, emissiveIntensity: 0.5 });
function citrus(parent, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.6, 16), MAT.planks); tub.position.y = 0.3; g.add(tub);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.2, 8), MAT.darkWood); tr.position.y = 1.1; g.add(tr);
  const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.17, 0), MAT.greenery, 90), fruit = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 12, 10), FRUIT_M, 22);
  for (let i = 0; i < 90; i++) { const d = new V3(rr(-1, 1), rr(-0.7, 1), rr(-1, 1)).normalize().multiplyScalar(rr(0.2, 0.62)); m4set(leaves, i, d.add(new V3(0, 2.0, 0)), new THREE.Euler(rr(0, 3), rr(0, 3), 0), new V3(1, 0.6, 1.2)); }
  for (let i = 0; i < 22; i++) { const d = new V3(rr(-1, 1), rr(-0.8, 0.8), rr(-1, 1)).normalize().multiplyScalar(0.62); m4set(fruit, i, d.add(new V3(0, 1.98, 0))); }
  leaves.castShadow = true; g.add(leaves, fruit);
  return g;
}

// ================================================================ SCENE — the greenhouse in the snow
export function sceneGreenhouse() {
  reseed(266);
  const sc = shell({ fog: 0x0c1430, fogD: 0.012, moonDir: [0.4, 0.75, -0.4], moonI: 0.5, moonCol: 0x8ea8ff, hemiSky: 0x40486a, hemiGround: 0x201810, hemiI: 0.45, shadowExtent: 14,
    env: { top: 0x101828, hor: 0x2a2a3a, bot: 0x2a1a10, blobs: [[0xffa040, 5, 12], [0xff3020, 3, 4], [0x40ff60, 2, 3]] }, envI: 0.65 });
  const { S, camera, ups } = sc;
  const MOON = [0.4, 0.5, -0.75];
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.3, glow: 0x0a1a30 });
  const hFn = (x, z) => (Math.abs(x) < 8.5 && Math.abs(z) < 5 ? 0 : (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 4 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 12, 40)) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.12;
  terrain(S, 260, 160, hFn);
  mountains(S, { rIn: 180, rOut: 380, height: 90, seed: 131 });
  forest(S, { count: 450, rMin: 14, rMax: 130, hFn });
  // the glasshouse: 14 x 8 m, brick footing, iron frame, misted glass, a ridged roof
  const X = 7, Z = 4, H = 3.6, RH = 2.6, frameM = new THREE.MeshStandardMaterial({ color: 0x1d3328, roughness: 0.5, metalness: 0.6 });
  const foot = new THREE.Mesh(new THREE.BoxGeometry(2 * X + 0.3, 0.6, 2 * Z + 0.3), MAT.brick); foot.position.y = 0.3; S.add(foot);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2 * X, 0.05, 2 * Z), MAT.stone); floor.position.y = 0.62; floor.receiveShadow = true; S.add(floor);
  const Y0 = 0.62, wallP = paneMat(false), roofP = paneMat(true);
  const bar = (a, b, r = 0.035) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), frameM); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize()); S.add(m); };
  for (let x = -X; x <= X + 0.01; x += 1.0) for (const s of [-1, 1]) { bar(new V3(x, Y0, s * Z), new V3(x, Y0 + H, s * Z)); bar(new V3(x, Y0 + H, s * Z), new V3(x, Y0 + H + RH, 0)); }
  for (let z = -Z; z <= Z + 0.01; z += 1.0) for (const s of [-1, 1]) bar(new V3(s * X, Y0, z), new V3(s * X, Y0 + H, z));
  for (const y of [Y0 + 1.2, Y0 + H]) for (const s of [-1, 1]) { bar(new V3(-X, y, s * Z), new V3(X, y, s * Z), 0.04); bar(new V3(s * X, y, -Z), new V3(s * X, y, Z), 0.04); }
  bar(new V3(-X, Y0 + H + RH, 0), new V3(X, Y0 + H + RH, 0), 0.06);
  const addPane = (w, h, pos, rot, mat) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.copy(pos); p.rotation.copy(rot); p.renderOrder = 3; S.add(p); };
  for (const s of [-1, 1]) {
    addPane(2 * X, H, new V3(0, Y0 + H / 2, s * Z), new THREE.Euler(0, 0, 0), wallP);
    addPane(2 * Z, H, new V3(s * X, Y0 + H / 2, 0), new THREE.Euler(0, Math.PI / 2, 0), wallP);
    const gab = new THREE.Shape(); gab.moveTo(-Z, 0); gab.lineTo(Z, 0); gab.lineTo(0, RH); gab.closePath();
    const gm = new THREE.Mesh(new THREE.ShapeGeometry(gab), wallP); gm.position.set(s * X, Y0 + H, 0); gm.rotation.y = Math.PI / 2; gm.renderOrder = 3; S.add(gm);
    const sl = Math.hypot(Z, RH);
    addPane(2 * X, sl, new V3(0, Y0 + H + RH / 2, s * Z / 2), new THREE.Euler(Math.atan2(-s * Z, RH), 0, 0), roofP);
  }
  // inside: a brick path, staging benches of poinsettias, orange trees, lanterns, a string of lights along the ridge
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2 * X - 0.4, 1.4), MAT.brick); path.rotation.x = -Math.PI / 2; path.position.set(0, Y0 + 0.03, 0); S.add(path);
  for (const s of [-1, 1]) {
    const bench = new THREE.Mesh(new RoundedBoxGeometry(2 * X - 1.4, 0.08, 1.6, 2, 0.02), MAT.planks); bench.position.set(0, Y0 + 0.85, s * 2.6); bench.castShadow = bench.receiveShadow = true; S.add(bench);
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 1.4), MAT.darkWood); l.position.set(-X + 1.2 + i * 2.3, Y0 + 0.42, s * 2.6); S.add(l); }
    for (let i = 0; i < 16; i++) poinsettia(S, -X + 1.3 + i * 0.75 + rr(-0.1, 0.1), Y0 + 0.89, s * 2.6 + (i % 2 ? 0.35 : -0.35), rr(0.9, 1.15));
  }
  for (const [x, z] of [[-5.5, -1.2], [-2.6, 1.25], [1.8, -1.25]]) citrus(S, x, z, rr(0.9, 1.1)).position.y = Y0;
  const ridge = [-X + 0.5, -X / 2, 0, X / 2, X - 0.5].map(x => new V3(x, Y0 + H + RH - 0.3, 0));
  lightString(S, ridge, { perSeg: 18, sag: 0.2, colors: PAL.warm, size: 0.045, intensity: 6 });
  for (const x of [-4.5, 0, 4.5]) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.4, 4), MAT.wire); ch.position.set(x, Y0 + H + RH - 1.0, 0); S.add(ch);
    lantern(S, new V3(x, Y0 + H + RH - 2.1, 0), { scale: 2.4, light: true, intensity: 4, ups, glowSize: 1.2 });
  }
  const warm = new THREE.PointLight(0xffb070, 18, 0, 2); warm.position.set(0, Y0 + 3, 0); S.add(warm);
  lightShaft(S, { pos: new V3(-2, Y0 + H + RH, -1), dir: new V3(-0.3, -1, 0.5), length: 7, r0: 0.6, r1: 2.4, color: 0x9fb4ff, intensity: 0.05, dust: 0.8 });
  wanderingCat(S, ups, camera, [[new V3(-X + 1, Y0 + 0.93, -2.4), new V3(X - 1.2, Y0 + 0.93, -2.3)], [new V3(-X + 1, Y0 + 0.05, -0.4), new V3(X - 1, Y0 + 0.05, 0.3)]], { chance: 0.4, color: 0xc07a38 });
  snowfall(S, { center: new V3(0, 9, 0), box: new V3(50, 20, 50), speed: 0.6, count: 4500 });
  skyEggs(sc, skyM, MOON, { santa: 0.4, inside: true });
  hideGnome(S, ups, [[-5.2, Y0 + 0.89, 2.9, 0.4], [6.2, Y0 + 0.03, -0.3, -1], [-6.5, Y0 + 0.03, 0.4, 1.2]], 1.0);
  const out = { title: 'The Greenhouse', ground: () => Y0 + 0.4, S, camera, ups, exposure: 1.0, bloom: [0.45, 0.4, 0.92], dof: 0.4,
    grade: { tint: [1.03, 1.0, 0.97], sat: 1.08, con: 1.03 },
    amb: { wind: 0.2, fire: 0.05 },
    orbit: { target: new V3(0, Y0 + 1.6, 0), radius: [4.6, 6.2], height: [Y0 + 1.6, Y0 + 2.5], angle: [1.42, 1.72], pan: [1.5, 0.4, 0.4] } };
  return out;
}
