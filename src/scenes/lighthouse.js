import * as THREE from 'three';
import { Col, U, V3, sstep } from '../core.js';
import { owlPine } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { lightShaft } from '../fx/atmosphere.js';
import { glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { house, m4set } from '../props/buildings.js';
import { lamp } from '../props/decor.js';
import { lathe } from '../props/people.js';
import { GLSL_NOISE, fogMat } from '../shaders.js';
import { sky } from '../sky.js';
import { forest, mountains, paint, terrain } from '../terrain.js';
import { fbm, reseed, rr } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// island outline: the same function on the CPU (terrain) and the GPU (sea, ice shelf and surf)
const shoreR = a => 26 + 4 * Math.sin(3 * a + 1) + 2.5 * Math.sin(5 * a + 2) + 1.5 * Math.sin(9 * a);
const SHORE_GLSL = `float shoreR(float a){ return 26. + 4.*sin(3.*a+1.) + 2.5*sin(5.*a+2.) + 1.5*sin(9.*a); }`;

function seaMat(moonDir) {
  return fogMat({
    uniforms: { uTime: U.time, uMoon: { value: new V3(...moonDir).normalize() }, uSky: { value: new Col(0x1c3060) }, uDeep: { value: new Col(0x02060e) } },
    vertexShader: `uniform float uTime; varying vec3 vPW; varying vec2 vGrad;
    #include <fog_pars_vertex>
    vec3 wave(vec2 p, vec2 d, float k, float a, float s){ float ph = dot(p,d)*k + uTime*s; return vec3(a*sin(ph), a*k*cos(ph)*d); }
    void main(){
      vec4 w = modelMatrix*vec4(position,1.);
      float r = length(w.xz), sh = 26. + 4.*sin(3.*atan(w.z,w.x)+1.);
      float calm = smoothstep(sh+4., sh+16., r);          // the ice shelf holds the sea still near the island
      vec3 h = wave(w.xz, normalize(vec2(1.,.3)), .12, .45, 1.1) + wave(w.xz, normalize(vec2(-.4,1.)), .21, .22, 1.6) + wave(w.xz, normalize(vec2(.7,-.7)), .43, .08, 2.3);
      w.y += h.x*calm; vGrad = h.yz*calm; vPW = w.xyz;
      vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `uniform float uTime; uniform vec3 uMoon, uSky, uDeep; varying vec3 vPW; varying vec2 vGrad;
    #include <fog_pars_fragment>
    ${GLSL_NOISE}
    ${SHORE_GLSL}
    void main(){
      float r = length(vPW.xz), a = atan(vPW.z, vPW.x), d = r - shoreR(a);
      vec3 V = normalize(cameraPosition - vPW);
      // open water
      vec2 g = vGrad + (vec2(n2(vPW.xz*.9 + uTime*.4), n2(vPW.zx*.9 - uTime*.35)) - .5)*.25;
      vec3 N = normalize(vec3(-g.x, 1., -g.y));
      float fr = pow(1. - max(dot(N,V),0.), 4.);
      vec3 col = mix(uDeep, uSky*.6, fr);
      vec3 Rf = reflect(-V, N);
      float glint = pow(max(dot(Rf, uMoon), 0.), 260.)*4. + pow(max(dot(Rf, uMoon), 0.), 30.)*.15;
      col += vec3(.75,.82,1.)*glint;
      // surf where the waves meet the ice
      float edge = 5. + (n2(vPW.xz*.12) - .5)*5.;
      float foam = smoothstep(2.5, 0., abs(d - edge))*(.5 + .5*n2(vPW.xz*1.3 + uTime*.6));
      foam += smoothstep(.75, .95, n2(vPW.xz*.35 + uTime*.25))*smoothstep(.0,.3,g.x+g.y)*.4;
      col = mix(col, vec3(.62,.68,.8), clamp(foam,0.,1.)*.8);
      // the ice shelf: pale, cracked, a little translucent at the edge
      float ice = 1. - smoothstep(edge - .6, edge, d);
      float n = fbm2(vPW.xz*.25);
      float crack = smoothstep(.035, .0, abs(n2(vPW.xz*.6)*2. - 1.))*.6 + smoothstep(.02, .0, abs(n2(vPW.xz*1.7 + 4.)*2. - 1.))*.4;
      vec3 ic = mix(vec3(.34,.42,.58), vec3(.62,.7,.86), n)*(1. - crack*.45);
      ic += vec3(.75,.82,1.)*pow(max(dot(reflect(-V, vec3(0,1,0)), uMoon), 0.), 60.)*.4;
      col = mix(col, ic, ice);
      gl_FragColor = vec4(col, 1.);
      #include <fog_fragment>
    }`,
  });
}

// ================================================================ SCENE — the lighthouse on a frozen coast
export function sceneLighthouse() {
  reseed(177);
  const MOON = [-0.55, 0.32, -0.75];
  const sc = shell({ fog: 0x0a1228, fogD: 0.006, moonDir: [-0.55, 0.6, -0.75], moonI: 0.85, moonCol: 0x8ea8ff, hemiSky: 0x2a3d80, hemiGround: 0x101420, hemiI: 0.5, shadowExtent: 34,
    env: { top: 0x050a20, hor: 0x18305a, bot: 0x0a1020, blobs: [[0xffa040, 3, 6], [0xfff0c0, 3, 3]] }, envI: 0.5 });
  const { S, camera, ups } = sc;
  const skyM = sky(S, { top: 0x01030c, mid: 0x061032, hor: 0x1a2e64, moon: MOON, aurora: 0.55, glow: 0x0a1a30 });
  const hFn = (x, z) => {
    const r = Math.hypot(x, z), s = shoreR(Math.atan2(z, x));
    const base = Math.min(6.5, (s - r) * 0.42) * sstep(s - r, -6, 6) + Math.min(0, (s - r) * 0.3);
    return base + (fbm(x * 0.08 + 3, z * 0.08, 4) - 0.5) * 2.2 * sstep(s - r, -2, 4) + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.2;
  };
  terrain(S, 110, 200, hFn);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 260, 260), seaMat(MOON)); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.15; S.add(sea);
  mountains(S, { rIn: 380, rOut: 600, height: 110, seed: 41, tint: 0.8 });
  // rocks along the shore, capped with snow
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), MAT.stone, 160), caps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), MAT.snow, 160);
  for (let i = 0; i < 160; i++) {
    const a = rr(0, Math.PI * 2), r = shoreR(a) + rr(-2.5, 2.5), x = Math.cos(a) * r, z = Math.sin(a) * r, s = rr(0.5, 1.8), y = Math.max(hFn(x, z), -0.2) + s * 0.25;
    m4set(rocks, i, new V3(x, y, z), new THREE.Euler(rr(0, 3), rr(0, 3), 0), new V3(s * rr(0.8, 1.4), s * rr(0.6, 1), s));
    m4set(caps, i, new V3(x, y + s * 0.42, z), new THREE.Euler(0, rr(0, 3), 0), new V3(s * 0.85, s * 0.3, s * 0.85));
  }
  rocks.castShadow = rocks.receiveShadow = true; S.add(rocks, caps);
  forest(S, { count: 70, rMin: 3, rMax: 20, hFn, avoid: (x, z) => Math.hypot(x - 4, z + 6) < 7 || Math.hypot(x + 4, z + 1) < 7 || hFn(x, z) < 1 || z > 4, scale: [0.5, 0.9] });
  // the lighthouse: striped tower, gallery, lantern room
  const LX = 4, LZ = -6, LY = hFn(LX, LZ), TH = 16;
  const lh = new THREE.Group(); lh.position.set(LX, LY - 0.3, LZ); S.add(lh);
  const towerG = lathe([[2.15, 0], [2.0, 2], [1.75, 8], [1.45, TH], [0.001, TH]], 40); paint(towerG, i => { const y = towerG.attributes.position.getY(i); return Math.floor(y / 3.2) % 2 ? [0.62, 0.05, 0.04] : [0.85, 0.83, 0.8]; });
  const tower = new THREE.Mesh(towerG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); tower.castShadow = tower.receiveShadow = true; lh.add(tower);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.8, 40), MAT.stone); plinth.position.y = 0.4; lh.add(plinth);
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.9, 0.3, 40), MAT.metal); gallery.position.y = TH + 0.15; lh.add(gallery);
  const gsnow = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.08, 40), MAT.snow); gsnow.position.y = TH + 0.33; lh.add(gsnow);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.04, 6, 48), MAT.metal); rail.rotation.x = Math.PI / 2; rail.position.y = TH + 1.2; lh.add(rail);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 4), MAT.metal); p.position.set(Math.cos(a) * 2.05, TH + 0.75, Math.sin(a) * 2.05); lh.add(p); }
  const lampGlass = new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffd890, emissiveIntensity: 3.2, roughness: 0.1 });
  const lroom = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.0, 24, 1, true), lampGlass); lroom.position.y = TH + 1.3; lh.add(lroom);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 0.06), MAT.metal); f.position.set(Math.cos(a) * 1.07, TH + 1.3, Math.sin(a) * 1.07); lh.add(f); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a0a08, roughness: 0.45, metalness: 0.4 })); dome.position.y = TH + 2.3; lh.add(dome);
  const dsnow = new THREE.Mesh(new THREE.SphereGeometry(1.22, 32, 6, 0, Math.PI * 2, 0, Math.PI * 0.22), MAT.snow); dsnow.position.y = TH + 2.3; lh.add(dsnow);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8, 8), MAT.metal); fin.position.y = TH + 3.8; lh.add(fin);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.3), MAT.darkWood); door.position.set(0, 1.8, 2.0); lh.add(door);
  for (const y of [5, 9, 13]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.7), MAT.window); const r = 2.0 - y * 0.036 + 0.02; w.position.set(0, y, r); lh.add(w); }
  // the rotating beam (two shafts back to back) and its glare when it sweeps past the camera
  const beam = new THREE.Group(); beam.position.y = TH + 1.3; lh.add(beam);
  for (const s of [-1, 1]) lightShaft(beam, { pos: new V3(0, 0, 0), dir: new V3(s, -0.03, 0), length: 90, r0: 0.5, r1: 11, color: 0xfff0d0, intensity: 0.16, dust: 1.2 });
  const core = glow(beam, new V3(), 0xffe8b0, 5, 1.2), glare = glow(lh, new V3(0, TH + 1.3, 0), 0xfff0d0, 10, 0);
  const lampL = new THREE.PointLight(0xffe0a0, 60, 0, 2); lampL.position.set(0, TH + 1.3, 0); lh.add(lampL);
  const bw = new V3(), toCam = new V3(), lampW = new V3();
  ups.push(t => {
    beam.rotation.y = t * 0.45;
    lh.localToWorld(lampW.set(0, TH + 1.3, 0));
    toCam.subVectors(camera.position, lampW); toCam.y = 0; toCam.normalize();
    bw.set(Math.cos(-beam.rotation.y), 0, Math.sin(-beam.rotation.y));
    const d = Math.abs(bw.dot(toCam)), k = Math.pow(d, 60);
    glare.material.opacity = k * 0.9; glare.scale.setScalar(10 + k * 30); core.material.opacity = 0.8 + k * 0.6;
  });
  // the keeper's cottage, a path of lamps, a little fence of lights
  const CX = -4, CZ = -1;
  house(S, { x: CX, z: CZ, rotY: 0.5, w: 5.5, d: 5, h: 3.4, roofH: 2.4, wall: 0xd9cdb0, ups, colors: PAL.warm, y: hFn(CX, CZ) - 0.2 });
  for (let i = 0; i < 5; i++) { const x = CX + 2 + i * 2.2, z = CZ + 3.2 + i * 0.4; lamp(S, x, z, hFn(x, z) - 0.05, { height: 1.1, light: i % 2 === 0, intensity: 3, ups, glowSize: 1.2 }); }
  const fp = []; for (let i = 0; i <= 8; i++) { const x = CX - 4 + i * 1.2, z = CZ + 6 + Math.sin(i) * 0.3; fp.push(new V3(x, hFn(x, z) + 0.9, z)); }
  lightString(S, fp, { perSeg: 8, sag: 0.15, colors: PAL.multi, size: 0.05, intensity: 5 });
  owlPine(S, ups, camera, { x: -9, y: hFn(-9, -8), z: -8, rotY: 0.6, perch: 3.0, scale: 0.75 });
  snowfall(S, { center: new V3(2, 10, 6), box: new V3(80, 30, 80), speed: 0.8, count: 6000 });
  skyEggs(sc, skyM, MOON, { santa: 0.4 });
  hideGnome(S, ups, [[LX - 1.5, hFn(LX - 1.5, LZ + 2.6), LZ + 2.6, 0.4], [CX + 2.6, hFn(CX + 2.6, CZ + 2.6), CZ + 2.6, 0.6], [1, hFn(1, 6), 6, 0]], 1.6);
  return { title: 'The Lighthouse', ground: (x, z) => Math.max(hFn(x, z), 0.5), S, camera, ups, exposure: 1.0, bloom: [0.5, 0.4, 0.9], dof: 0.2,
    grade: { tint: [0.95, 0.99, 1.06], sat: 1.0, con: 1.05 },
    amb: { wind: 0.7, bells: 0.15 },
    orbit: { target: new V3(LX - 2, 8, LZ + 1), radius: [34, 44], height: [7, 15], angle: [-0.7, 0.9], pan: [5, 3, 4] } };
}
