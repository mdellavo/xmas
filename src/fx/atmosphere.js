import * as THREE from 'three';
import { Col, U, V3 } from '../core.js';
import { GLSL_NOISE } from '../shaders.js';
import { TEX } from '../textures.js';
import { R } from '../util/random.js';

// ---------------------------------------------------------------- light shafts
// A soft additive cone of light with drifting snow motes caught in it. The cone hangs from `pos` along `dir`.
const SHAFT_VS = `varying float vK; varying vec3 vPW, vN, vV;
  uniform float uLen;
  void main(){
    vK = -position.y/uLen;
    vec4 w = modelMatrix*vec4(position,1.); vPW = w.xyz;
    vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix*viewMatrix*w;
  }`;
const SHAFT_FS = `uniform vec3 uCol; uniform float uI, uDust, uTime, uSnowT, uOn; varying float vK; varying vec3 vPW, vN, vV;
  ${GLSL_NOISE}
  float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  void main(){
    float k = clamp(vK, 0., 1.);   // pow() of a negative number is NaN, which bloom would smear across the frame
    float edge = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0., 1.), 1.6);
    float along = smoothstep(0., .06, k)*pow(1.-k, 1.4);
    float n = .75 + .5*n2(vPW.xz*.8 + vPW.y*.3 + uTime*.05);
    vec3 c = uCol*uI*edge*along*n;
    // motes: a sparse 3D grid of glints drifting down through the beam
    vec3 q = vPW*9. + vec3(sin(uSnowT*.3)*1.5, uSnowT*4., 0.);
    vec3 id = floor(q), f = fract(q) - .5;
    float r = h31(id);
    float m = step(.93, r)*smoothstep(.22, .0, length(f.xy))*(.6+.4*sin(uTime*3.+r*40.));
    c += uCol*m*uDust*along*2.2;
    gl_FragColor = vec4(c*uOn, 1.);
  }`;
export function lightShaft(parent, { pos, dir = new V3(0, -1, 0), length = 6, r0 = 0.15, r1 = 1.4, color = 0xffc890, intensity = 0.18, dust = 1 } = {}) {
  const geo = new THREE.CylinderGeometry(r0, r1, length, 40, 1, true).translate(0, -length / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new Col(color) }, uI: { value: intensity }, uDust: { value: dust }, uLen: { value: length }, uTime: U.time, uSnowT: U.snowT, uOn: { value: 1 } },
    vertexShader: SHAFT_VS, fragmentShader: SHAFT_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const m = new THREE.Mesh(geo, mat); m.position.copy(pos);
  m.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir.clone().normalize());
  m.renderOrder = 2; parent.add(m);
  return m;
}

// ---------------------------------------------------------------- close-up snow
// A handful of large, soft flakes drifting right in front of the lens. They read as out-of-focus bokeh discs.
export function nearFlakes(S, { count = 70, box = new V3(7, 4.5, 7), bright = 0.55 } = {}) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), sd = new Float32Array(count);
  for (let i = 0; i < count; i++) { p[i * 3] = R() * box.x; p[i * 3 + 1] = R() * box.y; p[i * 3 + 2] = R() * box.z; sd[i] = R(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  const cam = new V3();
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uSnowT: U.snowT, uTime: U.time, uProj: U.proj, uDrift: U.drift, uWhite: U.whiteout, uCam: { value: cam }, uB: { value: box }, uBright: { value: bright } },
    vertexShader: `attribute float aSeed; uniform float uSnowT,uTime,uProj,uDrift,uWhite; uniform vec3 uCam,uB; varying float vA; varying float vS;
    void main(){
      vec3 p = position; float t = uSnowT;
      p.y -= t*(.18+aSeed*.22);
      p.x += sin(t*.5+aSeed*30.)*.35 + uDrift*.25;
      p.z += cos(t*.37+aSeed*17.)*.3;
      p = mod(p - (uCam - uB*.5), uB) + uCam - uB*.5;
      vec4 mv = modelViewMatrix*vec4(p,1.);
      float dz = -mv.z;
      float size = (.035 + aSeed*.05)*(1. + uWhite*.6);
      gl_PointSize = min(size*uProj/max(dz,.05), 260.);
      vA = smoothstep(.35,.9,dz)*(1.-smoothstep(2.2,3.4,dz))*(.5+.5*uWhite);
      vS = aSeed;
      gl_Position = projectionMatrix*mv;
    }`,
    fragmentShader: `uniform float uBright; varying float vA; varying float vS;
    void main(){ float d = length(gl_PointCoord-.5)*2.; if(d>1.) discard;
      float disc = smoothstep(1., .82, d);           // bokeh: flat disc with a slightly brighter rim
      float rim = smoothstep(.6, .92, d)*disc*.35;
      float a = (disc*.55 + rim)*vA;
      gl_FragColor = vec4(vec3(.88,.92,1.)*uBright, a*.5);
    }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 10;
  pts.onBeforeRender = (r, sc, camera) => { cam.copy(camera.position); };
  S.add(pts);
  return pts;
}

// ---------------------------------------------------------------- breath
// A small puff of breath from a figure's mouth every few seconds (attach to the head group).
const PUFF = new THREE.SpriteMaterial({ map: null, color: 0xe6ecf6, transparent: true, depthWrite: false, opacity: 0 });
export function breath(head, ups, { every = 3.4, ph = R() * 10, size = 0.22 } = {}) {
  if (!PUFF.map) PUFF.map = TEX.glow;
  const s = new THREE.Sprite(PUFF.clone()); head.add(s);
  const o = new V3(0, -0.03, 0.12);
  ups.push(t => {
    const k = ((t + ph) / every) % 1, life = 1.6 / every;
    if (k > life) { s.visible = false; return; }
    const u = k / life; s.visible = true;
    s.position.set(o.x, o.y + u * 0.08, o.z + u * 0.22);
    s.scale.setScalar(size * (0.25 + u));
    s.material.opacity = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.22;
  });
  return s;
}

// ---------------------------------------------------------------- frost that creeps in over the visit
export function frostGrow(mat, ups, { from = 0.25, over = 14 } = {}) {
  ups.push((t, dt, sc) => { if (sc) mat.uniforms.uGrow.value = from + (1 - from) * Math.min(1, sc.t / over) ** 0.8; });
}

// ---------------------------------------------------------------- drifting sparks (fireflies of light)
export function sparks(S, ups, { center, box = new V3(10, 3, 10), count = 60, color = 0xffb060, size = 0.06, speed = 0.15 } = {}) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), sd = new Float32Array(count);
  for (let i = 0; i < count; i++) { p[i * 3] = center.x + (R() - 0.5) * box.x; p[i * 3 + 1] = center.y + (R() - 0.5) * box.y; p[i * 3 + 2] = center.z + (R() - 0.5) * box.z; sd[i] = R(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uProj: U.proj, uCol: { value: new Col(color).multiplyScalar(2.5) }, uSize: { value: size }, uSp: { value: speed } },
    vertexShader: `attribute float aSeed; uniform float uTime,uProj,uSize,uSp; varying float vA;
    void main(){ vec3 p = position; float t = uTime*uSp;
      p += vec3(sin(t*1.3+aSeed*40.), sin(t*.9+aSeed*13.)*.6, cos(t*1.1+aSeed*23.))*(.6+aSeed*.6);
      vec4 mv = modelViewMatrix*vec4(p,1.);
      vA = pow(max(0., sin(uTime*(.4+aSeed*.5)+aSeed*60.)), 3.);
      gl_PointSize = uSize*uProj/max(-mv.z,.1)*(.6+vA*.6);
      gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uCol; varying float vA;
    void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); gl_FragColor = vec4(uCol*a*a*vA, 1.); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; S.add(pts);
  return pts;
}
