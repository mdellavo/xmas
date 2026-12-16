import * as THREE from 'three';
import { U, V3 } from '../core.js';
import { owlPine } from '../eggs/critters.js';
import { hideGnome } from '../eggs.js';
import { breath, footprints, lightShaft } from '../fx/atmosphere.js';
import { glow, lightString } from '../lights.js';
import { MAT } from '../materials.js';
import { PAL } from '../palette.js';
import { snowfall } from '../particles.js';
import { groundTrack, lantern } from '../props/buildings.js';
import { figure } from '../props/people.js';
import { GLSL_NOISE } from '../shaders.js';
import { sky } from '../sky.js';
import { forest, mountains, terrain } from '../terrain.js';
import { TEX } from '../textures.js';
import { fbm, reseed } from '../util/random.js';
import { shell, skyEggs } from './shell.js';

// a comet: a bright head and a long, faintly forked tail, drawn on a far billboard
function comet(S, ups, camera, dir) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      ${GLSL_NOISE}
      void main(){
        vec2 p = vUv - vec2(.5, .12);                     // head near the bottom, tail streaming up
        float head = exp(-dot(p, p)*2600.)*3. + exp(-dot(p, p)*260.)*.35;
        float y = max(p.y, 0.), w = .012 + y*.16;
        float ion = exp(-pow((p.x - y*.05)/(w*.35), 2.))*exp(-y*2.6)*(.7 + .3*n2(vec2(p.x*60., y*8. - uTime*.3)));
        float dust = exp(-pow((p.x + y*y*.6)/(w*1.1), 2.))*exp(-y*3.2)*.55;
        vec3 c = vec3(.75,.88,1.)*ion*.55 + vec3(1.,.92,.75)*dust*.45 + vec3(1.,.97,.9)*head;
        gl_FragColor = vec4(c*step(-.02, p.y + .05), 1.);
      }`,
  });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(110, 260), m); b.renderOrder = -4; S.add(b);
  const q = new THREE.Quaternion();
  ups.push(() => {
    b.position.copy(camera.position).addScaledVector(dir, 900);
    b.quaternion.copy(camera.quaternion);
    q.setFromAxisAngle(new V3(0, 0, 1), -0.45); b.quaternion.multiply(q);
  });
}

// ================================================================ SCENE — the hilltop observatory
export function sceneObservatory() {
  reseed(288);
  const sc = shell({ fog: 0x060c20, fogD: 0.005, moonDir: [0.5, 0.5, 0.6], moonI: 0.35, moonCol: 0x8ea8ff, hemiSky: 0x1a2a60, hemiGround: 0x0a0c14, hemiI: 0.45, shadowExtent: 24,
    env: { top: 0x020610, hor: 0x101a38, bot: 0x101420, blobs: [[0xff3020, 2, 4], [0xffa040, 2, 4]] }, envI: 0.45 });
  const { S, camera, ups } = sc;
  const MOON = [0.6, 0.08, 0.8];
  const skyM = sky(S, { top: 0x000208, mid: 0x030a22, hor: 0x0e1a40, moon: MOON, moonI: 0.25, aurora: 0.15, glow: 0x08122a, milky: 2.4, stars: 1.4 });
  // the whole star field wheels slowly overhead
  const skyMesh = S.children.find(o => o.material === skyM);
  ups.push(t => { if (skyMesh) skyMesh.rotation.y = t * 0.006; });
  const CD = new V3(-0.5, 0.3, -0.82).normalize();
  comet(S, ups, camera, CD);
  // the hill
  const hFn = (x, z) => 7 * Math.exp(-(x * x + z * z) / 900) * (0.9 + 0.2 * fbm(x * 0.05, z * 0.05, 2)) + (fbm(x * 0.03 + 4, z * 0.03, 4) - 0.5) * 6 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 25, 80) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.15;
  terrain(S, 360, 220, hFn);
  mountains(S, { rIn: 220, rOut: 440, height: 90, seed: 141 });
  forest(S, { count: 500, rMin: 20, rMax: 150, hFn });
  // the observatory: drum, rotating dome with an open slit, the telescope inside, red work light
  const Y = hFn(0, 0) - 0.1, R0 = 3.6, WH = 3.2;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, WH, 40), new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.7 })); drum.position.set(0, Y + WH / 2, 0); drum.castShadow = drum.receiveShadow = true; S.add(drum);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.2), MAT.darkWood); door.position.set(0, Y + 1.05, R0 - 0.02); S.add(door);
  const dlamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), MAT.lampGlass); dlamp.position.set(0.9, Y + 2.4, R0 + 0.05); S.add(dlamp); glow(S, dlamp.position, 0xffa050, 1.2, 0.6);
  const domeG = new THREE.Group(); domeG.position.set(0, Y + WH, 0); S.add(domeG);
  const SL = 0.55, domeM = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R0 + 0.05, 48, 24, SL / 2, Math.PI * 2 - SL, 0, Math.PI / 2), domeM); dome.castShadow = true; domeG.add(dome);
  const dsnow = new THREE.Mesh(new THREE.SphereGeometry(R0 + 0.1, 48, 8, SL / 2 + 0.05, Math.PI * 2 - SL - 0.1, 0, Math.PI * 0.18), MAT.snow); domeG.add(dsnow);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(R0 - 0.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x401010, emissive: 0x500808, emissiveIntensity: 0.6, side: THREE.BackSide })); domeG.add(inner);
  const red = new THREE.PointLight(0xff2a1a, 10, 0, 2); red.position.set(0, 1.2, 0); domeG.add(red);
  // telescope: pier, fork and tube, pointing out of the slit at the comet
  const scope = new THREE.Group(); scope.position.set(0, 0.2, 0); domeG.add(scope);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 4.4, 24), new THREE.MeshStandardMaterial({ color: 0xe8e8ec, roughness: 0.3, metalness: 0.3 }));
  tube.rotation.x = Math.PI / 2; tube.position.z = 0.9; const tilt = new THREE.Group(); tilt.add(tube); scope.add(tilt);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 24), MAT.gold); ring.position.z = 3.1; tilt.add(ring);
  // the slit faces local +x in the sphere's phi convention; aim the group so it looks at the comet's azimuth
  const az = Math.atan2(CD.x, CD.z), el = Math.asin(CD.y);
  ups.push(t => { domeG.rotation.y = az + Math.PI / 2 + Math.sin(t * 0.05) * 0.03; scope.rotation.y = -Math.PI / 2; tilt.rotation.x = -el; });
  lightShaft(domeG, { pos: new V3(0, 1.5, 0), dir: new V3(CD.x, CD.y, CD.z).applyAxisAngle(new V3(0, 1, 0), -az - Math.PI / 2), length: 9, r0: 0.4, r1: 1.4, color: 0xff4030, intensity: 0.05, dust: 0.4 });
  // a stargazer outside with a small telescope on a tripod; a path of lanterns up the hill
  const sg = figure(S, { coat: 0x2a3a5a, hat: 0xb01818, scarf: 0xe8d8b0, trousers: 0x1a1a24, skates: false, long: true });
  const SX = 6.5, SZ = 4.5; sg.g.position.set(SX, hFn(SX, SZ), SZ); sg.g.rotation.y = Math.atan2(CD.x, CD.z);
  sg.head.rotation.x = -0.45; breath(sg.head, ups, { every: 3.5 });
  const tri = new THREE.Group(); tri.position.set(SX + CD.x * 0.7, hFn(SX, SZ), SZ + CD.z * 0.7); S.add(tri);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 5), MAT.metal); l.position.set(Math.cos(a) * 0.25, 0.7, Math.sin(a) * 0.25); l.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); tri.add(l); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.9, 12), MAT.red); st.position.y = 1.5; st.rotation.set(Math.PI / 2 - el, az, 0, 'YXZ'); tri.add(st);
  ups.push(t => { sg.arms[1].sh.rotation.set(-1.0 + Math.sin(t * 0.3) * 0.05, 0, 0.3); sg.arms[1].el.rotation.set(-0.9, 0, 0); sg.head.rotation.y = Math.sin(t * 0.17) * 0.15; });
  const pathPts = []; for (let i = 0; i <= 12; i++) { const k = i / 12, z = 4 + k * 26, x = Math.sin(k * 4) * 3; pathPts.push(new V3(x, 0, z)); }
  groundTrack(S, pathPts, 1.6, TEX.footprints, hFn, { opacity: 0.45, period: 1.4 });
  for (let i = 1; i < 12; i += 2) { const p = pathPts[i], x = p.x + 1.2, z = p.z; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1, 6), MAT.darkWood); post.position.set(x, hFn(x, z) + 0.5, z); S.add(post); lantern(S, new V3(x, hFn(x, z) + 1.0, z), { scale: 1.7, light: i === 3 || i === 7, intensity: 4, ups, glowSize: 1 }); }
  lightString(S, [new V3(-R0 - 0.4, Y + WH + 0.05, 0.4), new V3(-1.5, Y + WH + 0.05, R0 + 0.3), new V3(1.5, Y + WH + 0.05, R0 + 0.3), new V3(R0 + 0.4, Y + WH + 0.05, 0.4)], { perSeg: 12, sag: 0.25, colors: PAL.warm, size: 0.045, intensity: 5 });
  // a second figure coming up the path, leaving prints
  const walker = figure(S, { coat: 0x6a2a2a, hat: 0x1d4a34, scarf: 0xe8e0d0, trousers: 0x2a2a30, skates: false, scale: 0.7, ponytail: true });
  breath(walker.head, ups, { every: 3 });
  const route = new THREE.CatmullRomCurve3(pathPts.map(p => p.clone()).reverse());
  const WP = new V3(), WT = new V3();
  ups.push((t, dt, s2) => {
    const u = Math.min(1, ((s2 ? s2.t : t) * 0.03) % 1.4); const k = Math.min(u, 0.9);
    route.getPointAt(k, WP); route.getTangentAt(k, WT);
    walker.g.position.set(WP.x - 0.4, hFn(WP.x - 0.4, WP.z), WP.z); walker.g.rotation.y = Math.atan2(WT.x, WT.z);
    const w = t * 3.4, mv = u < 0.9 ? 1 : 0;
    for (const sd of [-1, 1]) { walker.legs[sd].hip.rotation.x = mv * Math.sin(w + (sd > 0 ? Math.PI : 0)) * 0.45 - 0.08; walker.legs[sd].kn.rotation.x = mv * Math.max(0, -Math.sin(w + (sd > 0 ? Math.PI : 0))) * 0.65 + 0.08; walker.arms[sd].sh.rotation.set(mv * Math.sin(w + (sd < 0 ? Math.PI : 0)) * 0.35, 0, sd * 0.12); }
    walker.plant(); walker.head.rotation.x = mv ? 0 : -0.5;
  });
  footprints(S, ups, [{ obj: walker.g, hFn, stride: 0.32, width: 0.16, size: 0.1 }]);
  owlPine(S, ups, camera, { x: -12, y: hFn(-12, 6), z: 6, rotY: 0.9, perch: 3, scale: 0.8 });
  snowfall(S, { center: new V3(0, 10, 4), box: new V3(50, 24, 50), speed: 0.35, count: 1800, size: [0.014, 0.035] });
  skyEggs(sc, skyM, MOON, { santa: 0.5 });
  hideGnome(S, ups, [[-1.5, hFn(-1.5, R0 + 0.5), R0 + 0.5, 0.2], [SX - 1, hFn(SX - 1, SZ + 1.2), SZ + 1.2, -0.6], [-4.2, hFn(-4.2, -2.4), -2.4, 1.4]], 1.3);
  return { title: 'The Observatory', ground: hFn, S, camera, ups, exposure: 1.05, bloom: [0.5, 0.4, 0.9], dof: 0.2,
    grade: { tint: [0.96, 0.98, 1.06], sat: 1.04, con: 1.05 },
    amb: { wind: 0.35 },
    orbit: { target: new V3(-1, Y + 5, -2), radius: [16, 21], height: [Y + 1.6, Y + 3.8], angle: [0.05, 0.6], pan: [2, 1.5, 2] } };
}
