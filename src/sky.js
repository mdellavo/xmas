import * as THREE from 'three';
import { HDR } from './assets.js';
import { Col, U, V3 } from './core.js';
import { C } from './palette.js';
import { renderer } from './renderer.js';
import { GLSL_NOISE } from './shaders.js';
import { rr } from './util/random.js';

// ---------------------------------------------------------------- sky
export function sky(S, o) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTime: U.time, uTop: { value: new Col(o.top) }, uMid: { value: new Col(o.mid) }, uHor: { value: new Col(o.hor) },
      uMoonDir: { value: new V3(...o.moon).normalize() }, uMoon: { value: o.moonI ?? 1 },
      uAur: { value: o.aurora || 0 }, uAurA: { value: o.aurA || C(.08, 1, .42) }, uAurB: { value: o.aurB || C(.55, .08, .85) },
      uStars: { value: o.stars ?? 1 }, uMilky: { value: o.milky ?? 1 }, uGlow: { value: new Col(o.glow || 0x000000) },
      uDusk: U.dusk, uDawn: U.dawn, uSS0: { value: new V3(0, 1, 0) }, uSS1: { value: new V3(0, 1, 0) }, uSST: { value: -100 }, uSSD: { value: 1 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime, uAur, uStars, uMilky, uMoon, uSST, uSSD, uDusk, uDawn; uniform vec3 uTop,uMid,uHor,uMoonDir,uAurA,uAurB,uGlow,uSS0,uSS1; varying vec3 vDir;
    ${GLSL_NOISE}
    void main(){
      vec3 d = normalize(vDir); float h = d.y;
      vec3 col = mix(uHor, uMid, smoothstep(-.02,.25,h));
      col = mix(col, uTop, smoothstep(.22,.9,h));
      col += uGlow*exp(-max(h,0.)*9.);
      // blue hour (or a Christmas-morning dawn): a deep blue sky with a warm band low on the horizon
      if(uDusk > 0.){
        float hz = exp(-max(h,0.)*6.), ah = .6 + .4*max(0., dot(normalize(d.xz+1e-4), normalize(vec2(-.3,-1.))));
        vec3 band = mix(vec3(.62,.36,.42), vec3(1.,.66,.36), uDawn)*ah;
        col = mix(col, mix(vec3(.05,.1,.26), vec3(.12,.2,.42), 1.-smoothstep(.05,.8,h)), uDusk*.75) + band*hz*uDusk*.75;
      }
      // milky way
      vec3 ax = normalize(vec3(.35,.45,-.82));
      float band = exp(-pow(dot(d,ax),2.)*12.);
      float mw = fbm3(d*5.)*band;
      col += vec3(.18,.16,.32)*pow(mw*1.6,2.)*uMilky*smoothstep(0.,.35,h);
      // stars
      float vis = smoothstep(.0,.18,h)*uStars*(1.-uDusk*.8);
      for(int l=0;l<2;l++){
        float sc = l==0 ? 160. : 380.;
        vec3 p = d*sc; vec3 c = floor(p); float r = h13(c+float(l)*17.31);
        float th = l==0 ? .975 : .985;
        if(r>th){
          vec3 o = h33(c)*.7+.15;
          float dd = length(fract(p)-o);
          float b = (r-th)/(1.-th);
          float tw = .55+.45*sin(uTime*(1.+b*6.)+r*300.);
          vec3 sc3 = mix(vec3(.7,.8,1.), vec3(1.,.85,.65), h13(c*3.1));
          col += sc3*exp(-dd*dd*(l==0?55.:90.))*(.3+b*b*3.5)*tw*vis;
        }
      }
      // aurora
      if(uAur>0.){
        float az = atan(d.z,d.x); vec2 cs = vec2(cos(az),sin(az));
        vec3 aur = vec3(0.);
        for(int i=0;i<3;i++){
          float fi = float(i);
          float y0 = .13 + fi*.06 + .09*n2(cs*1.4+vec2(fi*3.1,uTime*.025)) + .03*sin(az*3.+fi*2.+uTime*.07);
          float dy = h - y0;
          float cur = smoothstep(-.012,.012,dy)*exp(-max(dy,0.)*(7.5-fi*1.6));
          float rays = .35+.65*n2(cs*vec2(38.)+vec2(fi*10.,uTime*.35));
          rays *= .6+.4*n2(cs*vec2(9.)-vec2(uTime*.12,fi));
          float mask = smoothstep(.3,.72,n2(cs*1.2+vec2(fi*5.7,uTime*.018)));
          vec3 c = mix(uAurA, uAurB, smoothstep(.0,.2,dy));
          aur += c*cur*rays*mask*(1.-fi*.2);
        }
        col += aur*uAur*smoothstep(-.02,.06,h)*(1.-uDusk*.7);
      }
      // moon
      float md = dot(d, uMoonDir);
      float disc = smoothstep(.99962,.99972,md);
      float mott = .78+.22*fbm2(d.xy*500.+d.z*300.);
      col += vec3(1.,.96,.88)*(disc*7.*mott + pow(max(md,0.),900.)*.7 + pow(max(md,0.),60.)*.09 + pow(max(md,0.),8.)*.02)*uMoon;
      // shooting star along a great-circle arc
      float sk = (uTime-uSST)/uSSD;
      if(sk > 0. && sk < 1.){
        vec3 n = normalize(cross(uSS0,uSS1)); float dl = dot(d,n);
        vec3 dp = normalize(d - n*dl);
        float tot = acos(clamp(dot(uSS0,uSS1),-1.,1.));
        float pa = atan(dot(cross(uSS0,dp),n), dot(uSS0,dp))/tot;
        float tl = sk*1.2 - pa;
        float tail = step(0.,tl)*smoothstep(.4,0.,tl)*step(0.,pa);
        float w = exp(-dl*dl*1.6e6)*(1.+3.*exp(-tl*tl*900.));
        col += vec3(.85,.92,1.)*w*tail*tail*sin(sk*3.14159)*2.2*smoothstep(0.,.08,h);
      }
      gl_FragColor = vec4(col,1.);
    }`
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), mat);
  m.renderOrder = -10; m.frustumCulled = false; S.add(m);
  return mat;
}
export function makeEnv(o) {
  const es = new THREE.Scene();
  const g = new THREE.SphereGeometry(50, 32, 16); const cols = [];
  const top = new Col(o.top), hor = new Col(o.hor), bot = new Col(o.bot);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; const c = y > 0 ? hor.clone().lerp(top, Math.pow(y, 0.6)) : hor.clone().lerp(bot, Math.pow(-y, 0.5)); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  if (o.hdr && HDR[o.hdr]) es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.MeshBasicMaterial({ map: HDR[o.hdr], side: THREE.BackSide, color: new Col(1, 1, 1).multiplyScalar(o.hdrI ?? 0.5) })));
  else es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [hex, inten, n] of o.blobs || []) for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(rr(0.8, 2.5), 8, 6), new THREE.MeshBasicMaterial({ color: new Col(hex).multiplyScalar(inten) }));
    const a = rr(0, 7), e = rr(-0.15, 0.5); m.position.set(Math.cos(a) * Math.cos(e) * 35, Math.sin(e) * 35, Math.sin(a) * Math.cos(e) * 35); es.add(m);
  }
  const t = pmrem.fromScene(es, 0.03).texture;
  return t;
}
export const pmrem = new THREE.PMREMGenerator(renderer);
