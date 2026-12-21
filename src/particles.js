import * as THREE from 'three';
import { Q } from './quality.js';
import { Col, U, V3 } from './core.js';
import { flicker, glow } from './lights.js';
import { MAT } from './materials.js';
import { GLSL_NOISE, fogMat } from './shaders.js';
import { R, rr } from './util/random.js';

// ---------------------------------------------------------------- particles
export function snowfall(S, { count = 7000, center = new V3(0, 8, 0), box = new V3(70, 30, 70), speed = 1, size = [0.018, 0.05], wind = 0.3, bright = 0.75, follow = false } = {}) {
  const g = new THREE.BufferGeometry(), base = count; count = Math.round(count * 1.7);
  const p = new Float32Array(count * 3), s = new Float32Array(count), sd = new Float32Array(count), ex = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    ex[i] = i < base ? -1 : R();   // flakes past the base count only fall in a whiteout
    p[i * 3] = center.x + (R() - 0.5) * box.x; p[i * 3 + 1] = center.y + (R() - 0.5) * box.y; p[i * 3 + 2] = center.z + (R() - 0.5) * box.z;
    s[i] = rr(size[0], size[1]) * (R() < 0.04 ? 2.2 : 1); sd[i] = R();
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(s, 1)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1)); g.setAttribute('aEx', new THREE.BufferAttribute(ex, 1));
  const m = fogMat({
    transparent: true, depthWrite: false,
    uniforms: { uTime: U.time, uSnowT: U.snowT, uWhite: U.whiteout, uProj: U.proj, uDrift: U.drift, uGust: U.gust, uParty: U.party, uC: { value: center }, uB: { value: box }, uSpeed: { value: speed }, uWind: { value: wind }, uBright: { value: bright } },
    vertexShader: `attribute float aSize; attribute float aSeed; attribute float aEx; uniform float uTime,uSnowT,uWhite,uProj,uSpeed,uWind,uDrift,uGust,uParty; uniform vec3 uC,uB; varying float vA;
    #include <fog_pars_vertex>
    void main(){
      vec3 p = position; float t=uSnowT;
      p.y -= t*uSpeed*(.55+aSeed*.7);
      p.x += sin(t*.6+aSeed*40.)*.5 + uDrift*uWind + uGust*.3*sin(t*1.3+aSeed*9.);
      p.z += cos(t*.45+aSeed*23.)*.4;
      p = mod(p-(uC-uB*.5), uB) + uC - uB*.5;
      if(uParty > .001){ vec2 rl = p.xz - uC.xz; float ang = uParty*(uTime*1.3 + aSeed*2.)/(1. + length(rl)*.06); float cs = cos(ang), sn = sin(ang);
        p.xz = uC.xz + mat2(cs,-sn,sn,cs)*rl; p.y += uParty*sin(uTime*1.5 + length(rl)*.4)*.8; }
      vec4 mvPosition = modelViewMatrix*vec4(p,1.);
      float dz = -mvPosition.z;
      gl_PointSize = min(aSize*(1.+uWhite*.5)*uProj/max(dz,.05), 90.);
      vA = smoothstep(.25,1.6,dz)*(1.-smoothstep(.42,.5,max(abs(p.x-uC.x)/uB.x, abs(p.z-uC.z)/uB.z)));
      if(aEx >= 0.) { vA *= smoothstep(aEx, aEx+.15, uWhite); if(vA < .001) gl_PointSize = 0.; }
      gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `uniform float uBright; varying float vA;
    #include <fog_pars_fragment>
    void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.08,d)*vA; if(a<.01) discard;
      gl_FragColor=vec4(vec3(.85,.9,1.)*uBright, a*.9);
      #include <fog_fragment>
    }`
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; S.add(pts);
  if (follow) { const off = center.clone(); pts.onBeforeRender = (r, sc, cam) => { center.set(cam.position.x, off.y + cam.position.y * 0.5, cam.position.z); }; }
  return pts;
}
export function smoke(S, pos, { count = 70, height = 7, spread = 1.4, size = 1.6, color = 0x50586a, opacity = 0.22, rate = 0.07, wind = new V3(0.6, 0, 0.2) } = {}) {
  const g = new THREE.BufferGeometry(); const p = new Float32Array(count * 3), sd = new Float32Array(count);
  for (let i = 0; i < count; i++) sd[i] = i / count;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  const m = fogMat({
    transparent: true, depthWrite: false,
    uniforms: { uTime: U.time, uProj: U.proj, uGust: U.gust, uH: { value: height }, uS: { value: spread }, uSize: { value: size }, uRate: { value: rate }, uWind: { value: wind }, uCol: { value: new Col(color) }, uOp: { value: opacity } },
    vertexShader: `attribute float aSeed; uniform float uTime,uProj,uH,uS,uSize,uRate,uGust; uniform vec3 uWind; varying float vA; varying float vL;
    #include <fog_pars_vertex>
    void main(){
      float life = fract(uTime*uRate + aSeed);
      vec3 p = position + vec3(0., life*uH, 0.) + uWind*life*life*uH*(.6+uGust*.9);
      // curl: each puff spirals out as it rises, with slower eddies on top
      float sw = life*5.5 + aSeed*25. + uTime*.35;
      float rad = life*uS*(.45 + .35*sin(aSeed*13. + uTime*.2));
      p.xz += vec2(cos(sw), sin(sw))*rad;
      p.x += sin(life*3.1 + uTime*.45 + aSeed*7.)*life*life*uS*.8 + sin(life*5.+aSeed*20.+uTime*.7)*life*.35*uGust*uS;
      p.z += cos(life*2.7 + uTime*.38 + aSeed*11.)*life*life*uS*.6;
      vec4 mvPosition = modelViewMatrix*vec4(p,1.);
      gl_PointSize = min(uSize*(.35+life*2.)*uProj/max(-mvPosition.z,.1), 300.);
      vA = smoothstep(0.,.1,life)*(1.-life); vL = life;
      gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `uniform vec3 uCol; uniform float uOp; varying float vA; varying float vL;
    #include <fog_pars_fragment>
    void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); float a=smoothstep(.5,.0,d); a*=a;
      gl_FragColor=vec4(uCol*(1.-vL*.3), a*vA*uOp);
      #include <fog_fragment>
    }`
  });
  const pts = new THREE.Points(g, m); pts.position.copy(pos); pts.frustumCulled = false; S.add(pts); return pts;
}
export const FIRE_FRAG = `uniform float uTime, uSeed, uI; varying vec2 vUv;
  ${GLSL_NOISE}
  void main(){
    vec2 uv=vUv; float t=uTime*1.5+uSeed*10.;
    vec2 q=vec2(uv.x*2.2, uv.y*1.4-t);
    float n=fbm2(q*1.7)+.45*fbm2(q*3.9+vec2(0.,-t*.6));
    float x=(uv.x-.5)*2.;
    float w=mix(.95,.08,pow(uv.y,.8));
    float shape=1.-abs(x)/w;
    float f=shape*1.1-uv.y*1.1+n*.95-.34;
    f=clamp(f*2.4,0.,1.)*smoothstep(0.,.08,uv.y);
    vec3 c=mix(vec3(.5,.03,0.), vec3(1.,.3,.02), smoothstep(.05,.45,f));
    c=mix(c, vec3(1.,.72,.28), smoothstep(.45,.8,f));
    c=mix(c, vec3(1.,.93,.8), smoothstep(.85,1.,f));
    gl_FragColor=vec4(c*f*uI,1.);
  }`;
export function fire(S, pos, { scale = 1, light = true, intensity = 30, embers = true, ups, shadow = false, lightOffset = new V3(0, 0.6, 0) } = {}) {
  const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(scale); S.add(g); g.userData.haze = scale;   // the frame loop shimmers the air above it
  const pg = new THREE.PlaneGeometry(1.4, 1.8); pg.translate(0, 0.9, 0);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: U.time, uSeed: { value: R() * 10 }, uI: { value: 1.5 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: FIRE_FRAG
    });
    const mesh = new THREE.Mesh(pg, m); mesh.rotation.y = i * Math.PI / 4; mesh.scale.set(1 - i * 0.08, 1 - i * 0.1, 1); g.add(mesh);
  }
  glow(g, new V3(0, 0.6, 0), 0xff7020, 4, 0.5);
  if (embers) {
    const n = 90, eg = new THREE.BufferGeometry(); const p = new Float32Array(n * 3), sd = new Float32Array(n);
    for (let i = 0; i < n; i++) sd[i] = R();
    eg.setAttribute('position', new THREE.BufferAttribute(p, 3)); eg.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
    const em = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: U.time, uProj: U.proj, uGust: U.gust, uScale: { value: scale } },
      vertexShader: `attribute float aSeed; uniform float uTime,uProj,uScale,uGust; varying float vA;
      void main(){ float life=fract(uTime*(.25+aSeed*.2)+aSeed*7.);
        vec3 p=vec3((aSeed-.5)*.8 + sin(uTime*2.+aSeed*50.)*.25*life, life*3.2, (fract(aSeed*13.)-.5)*.8 + cos(uTime*1.7+aSeed*30.)*.25*life) + vec3(1.,0.,.4)*life*life*(.3+1.6*uGust);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=min(.045*uScale*uProj/max(-mv.z,.1),12.);
        vA=(1.-life)*(.5+.5*sin(uTime*20.+aSeed*90.)); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.1,d)*vA; gl_FragColor=vec4(vec3(3.,1.,.25)*a,1.); }`
    });
    const pts = new THREE.Points(eg, em); pts.frustumCulled = false; g.add(pts);
  }
  if (light) {
    const L = new THREE.PointLight(0xff8a3a, intensity, 0, 2);
    L.position.copy(pos).add(lightOffset.clone().multiplyScalar(scale)); S.add(L);
    if (shadow) { L.castShadow = true; L.shadow.mapSize.setScalar(Q.lampShadow); L.shadow.bias = -0.002; L.shadow.radius = 4; }
    flicker(ups, L, intensity, 0.28, 1.3);
    const base = L.position.clone(); ups.push(t => { L.position.x = base.x + Math.sin(t * 9.1) * 0.04; L.position.y = base.y + Math.sin(t * 6.7) * 0.05; });
  }
  return g;
}
export const CANDLE_FLAME = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: U.time },
  vertexShader: `uniform float uTime; varying vec2 vUv; varying float vF;
  void main(){ vUv=uv; float sd=modelMatrix[3].x*7.+modelMatrix[3].z*13.;
    float sx=length(modelMatrix[0].xyz), sy=length(modelMatrix[1].xyz);
    vec3 p=position; p.x += (sin(uTime*6.+sd)*.08+sin(uTime*13.7+sd*2.)*.04)*uv.y*uv.y;
    vF = .9+.1*sin(uTime*19.+sd)*sin(uTime*7.+sd);
    p.y *= vF;
    vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.); mv.xy += p.xy*vec2(sx,sy);
    gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying vec2 vUv; varying float vF;
  void main(){ vec2 q=vUv-vec2(.5,.28); q.x*=2.4; q.y*= q.y>0. ? .62 : 1.6;
    float d=length(q); float a=smoothstep(.34,.0,d);
    vec3 c=mix(vec3(1.,.3,.04), vec3(1.,.82,.5), smoothstep(.1,.3,.34-d));
    c+=vec3(.1,.18,.9)*smoothstep(.22,.0,vUv.y)*smoothstep(.34,.1,d)*.8;
    gl_FragColor=vec4(c*a*3.2*vF,1.); }`
});
export const FLAME_GEO = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
export function candle(parent, x, y, z, h = 0.25, r = 0.04) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), MAT.wax || (MAT.wax = new THREE.MeshStandardMaterial({ color: 0xf2e4cc, roughness: 0.55, emissive: 0xff9a40, emissiveIntensity: 0.06 })));
  wax.position.y = h / 2; wax.castShadow = true; g.add(wax);
  const f = new THREE.Mesh(FLAME_GEO, CANDLE_FLAME); f.position.y = h + 0.005; f.scale.set(0.05, 0.13, 1); g.add(f);
  glow(g, new V3(0, h + 0.05, 0), 0xff9040, 0.5, 0.6);
  return g;
}

export function cpuSmoke(S, ups, emitter, { count = 160, every = 0.045, life = 5, size = 2.2, color = 0xc8d0e0, opacity = 0.32, rise = 1.6, drift = new V3(0, 0, 0), spread = 0.5 } = {}) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(count * 3), A = new Float32Array(count).fill(1), V = new Float32Array(count * 3);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aAge', new THREE.BufferAttribute(A, 1));
  const m = fogMat({
    transparent: true, depthWrite: false,
    uniforms: { uProj: U.proj, uSize: { value: size }, uCol: { value: new Col(color) }, uOp: { value: opacity } },
    vertexShader: `attribute float aAge; uniform float uProj, uSize; varying float vA;
    #include <fog_pars_vertex>
    void main(){ vec4 mvPosition = modelViewMatrix*vec4(position,1.);
      gl_PointSize = min(uSize*(.4+aAge*2.2)*uProj/max(-mvPosition.z,.1), 400.);
      vA = aAge >= 1. ? 0. : smoothstep(0.,.06,aAge)*(1.-aAge); gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `uniform vec3 uCol; uniform float uOp; varying float vA;
    #include <fog_pars_fragment>
    void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.0,d); a *= a; if(a*vA < .004) discard;
      gl_FragColor = vec4(uCol, a*vA*uOp);
      #include <fog_fragment>
    }`
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; S.add(pts);
  let head = 0, acc = 0; const e = new V3();
  ups.push((t, dt) => {
    acc += dt;
    while (acc > every) {
      acc -= every; emitter(e);
      P[head * 3] = e.x; P[head * 3 + 1] = e.y; P[head * 3 + 2] = e.z; A[head] = 0;
      V[head * 3] = rr(-1, 1) * spread; V[head * 3 + 1] = rise * rr(0.7, 1.3); V[head * 3 + 2] = rr(-1, 1) * spread;
      head = (head + 1) % count;
    }
    const gst = U.gust.value;
    for (let i = 0; i < count; i++) {
      if (A[i] >= 1) continue;
      A[i] = Math.min(1, A[i] + dt / life);
      P[i * 3] += (V[i * 3] + drift.x * (0.5 + gst)) * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt * (1 - A[i] * 0.6); P[i * 3 + 2] += (V[i * 3 + 2] + drift.z * (0.5 + gst)) * dt;
    }
    g.attributes.position.needsUpdate = true; g.attributes.aAge.needsUpdate = true;
  });
  return pts;
}
