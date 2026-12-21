import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from './core.js';
import { DofPass } from './fx/dof.js';
import { Q } from './quality.js';
import { renderer } from './renderer.js';
import { GLSL_NOISE } from './shaders.js';

// ---------------------------------------------------------------- post / composition
export function makeSlot() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Math.min(Q.msaa, renderer.capabilities.maxSamples), depthTexture: new THREE.DepthTexture(4, 4) });
  const c = new EffectComposer(renderer, rt); c.renderToScreen = false;
  if (!c.renderTarget2.depthTexture) c.renderTarget2.depthTexture = new THREE.DepthTexture(4, 4);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); c.addPass(rp);
  const dof = new DofPass(); c.addPass(dof);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.55, 0.85); c.addPass(bloom);
  c.addPass(new OutputPass());
  return { c, rp, bloom, dof };
}
export const slots = [makeSlot(), makeSlot()];
export const finalMat = new THREE.ShaderMaterial({
  uniforms: {
    tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uMode: { value: 0 }, uTime: U.time, uFade: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
    uGradeA: { value: new THREE.Vector4(1, 1, 1, 1) }, uGradeB: { value: new THREE.Vector4(1, 1, 1, 1) }, uConA: { value: 1 }, uConB: { value: 1 },
    uWhite: U.whiteout, uGlobe: U.globe, uFrost: { value: 0 }, uDuskF: { value: 0 },
    uHaze: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D tA,tB; uniform float uMix,uMode,uTime,uFade,uConA,uConB,uWhite,uGlobe,uFrost,uDuskF; uniform vec2 uRes; uniform vec4 uGradeA,uGradeB; uniform vec4 uHaze[4]; varying vec2 vUv;
  ${GLSL_NOISE}
  vec3 samp(sampler2D t, vec2 uv){ vec2 c=uv-.5; float k=dot(c,c)*.022;
    return vec3(texture2D(t,uv-c*k).r, texture2D(t,uv).g, texture2D(t,uv+c*k).b); }
  vec3 blurS(sampler2D t, vec2 uv, float r){   // small disc blur for the defocus transition
    vec3 s = texture2D(t,uv).rgb; float n = 1.;
    for(int i=0;i<12;i++){ float a = float(i)*2.39996; float rr = r*sqrt((float(i)+.5)/12.); s += texture2D(t, uv + vec2(cos(a),sin(a))*rr*vec2(uRes.y/uRes.x,1.)).rgb; n += 1.; }
    return s/n; }
  // per-scene grade: x,y,z tint, w saturation; contrast separately
  vec3 grade(vec3 c, vec4 g, float con){ c *= g.xyz; float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, g.w); return max(vec3(0.), (c-.5)*con+.5); }
  vec3 scene(vec2 uv){
    vec3 a = grade(samp(tA,uv), uGradeA, uConA);
    if(uMix<=0.) return a;
    vec3 b = grade(samp(tB,uv), uGradeB, uConB);
    float m; vec3 col;
    if(uMode < .5){                          // drifting noise dissolve
      vec2 q = uv*vec2(uRes.x/uRes.y,1.);
      float n = fbm2(q*2.2+uTime*.05);
      m = smoothstep(n*.55, n*.55+.45, uMix);
      col = mix(a,b,m)*(1.+.12*sin(uMix*3.14159));
    } else if(uMode < 1.5){                  // defocus: blur out, swap, blur back in
      float r = sin(uMix*3.14159)*.022;
      m = smoothstep(.3,.7,uMix);
      col = mix(grade(blurS(tA,uv,r),uGradeA,uConA), grade(blurS(tB,uv,r),uGradeB,uConB), m);
    } else if(uMode < 2.5){                  // a shower of snowflakes reveals the next scene
      vec2 q = uv*vec2(uRes.x/uRes.y,1.)*14.;
      vec2 id = floor(q), f = fract(q)-.5;
      float th = h12(id)*.6 + (1.-uv.y)*.35;
      float r = clamp((uMix*1.1 - th)*5., 0., 1.);
      vec2 o = (vec2(h12(id+3.1), h12(id+7.7))-.5)*.3;
      float d = length(f-o);
      float flake = smoothstep(r*.75, r*.75-.08, d);
      m = max(flake, step(th+.2, uMix*1.1));
      col = mix(a,b,m) + vec3(.9,.95,1.)*flake*(1.-r)*.9;
    } else {                                 // warm light flash with an anamorphic streak
      m = smoothstep(.35,.65,uMix);
      float f = pow(sin(uMix*3.14159), 2.);
      col = mix(a,b,m);
      col += vec3(1.,.82,.58)*f*(.35 + .9*exp(-abs(uv.y-.5)*14.)*exp(-abs(uv.x-.5)*1.5));
    }
    return col;
  }
  void main(){
    vec2 uv = vUv;
    float asp = uRes.x/uRes.y;
    // heat haze: shimmer the air above fires (x,y screen position, z size, w strength)
    for(int i=0;i<4;i++){ vec4 H = uHaze[i]; if(H.w <= 0.) continue;
      vec2 d = (vUv - H.xy)*vec2(asp,1.)/H.z;
      float m = exp(-d.x*d.x*5.)*smoothstep(-.1,.35,d.y)*(1.-smoothstep(.6,2.4,d.y));
      vec2 w = vec2(n2(vec2(d.x*9., d.y*5. - uTime*5.)), n2(vec2(d.x*7.+5., d.y*6. - uTime*6.3))) - .5;
      uv += w*m*H.w*H.z*.05; }
    // snow-globe view: the frame seen through a glass sphere on a wooden base
    vec2 gc = vec2(.5*asp + sin(uTime*1.7)*.006*uGlobe, .54 + sin(uTime*2.3+1.)*.004*uGlobe);
    vec2 lp = vec2(uv.x*asp, uv.y) - gc; float R = .4, k = length(lp)/R;
    vec3 col;
    if(uGlobe > .001){
      vec2 f = lp/R; f *= .78 + .22*dot(f,f);
      vec2 guv = .5 + f*vec2(.5,.5);
      vec3 inside = scene(clamp(guv, .001, .999));
      inside += vec3(.9,.95,1.)*(smoothstep(.86,1.,k)*.25 + smoothstep(.12,.0,length(lp/R - vec2(-.42,.45)))*.5);
      vec3 room = mix(vec3(.025,.018,.014), vec3(.09,.05,.03), smoothstep(-.1,.9,uv.y)) + vec3(.35,.2,.1)*exp(-k*k*1.2)*.25;
      float by = (uv.y - (gc.y - R*1.22))/(R*.42), bx = abs(lp.x)/(R*(.78 - by*.12));
      vec3 base = mix(vec3(.16,.08,.04), vec3(.32,.17,.08), by) * (.75+.25*n2(vec2(uv.x*40., uv.y*4.)));
      base = mix(base, vec3(.9,.65,.25), smoothstep(.06,.0,abs(by-.82))*.8);
      float inB = step(0.,by)*step(by,1.)*step(bx,1.);
      vec3 g = mix(room, base, inB);
      g = mix(g, inside, smoothstep(1.,.985,k));
      col = mix(scene(uv), g, uGlobe);
    } else col = scene(uv);
    // whiteout: everything softens toward the falling snow
    col = mix(col, vec3(.42,.46,.55), uWhite*.28);
    // blue hour / dawn: lift the shadows a little
    col = col*(1.+.2*uDuskF) + vec3(.012,.02,.045)*uDuskF;
    // frost creeping in from the corners of a cold lens
    if(uFrost > .001){
      vec2 q = vUv*vec2(asp,1.);
      float e = length((vUv-.5)*vec2(asp*.6,1.))*1.2;          // ~1 in the corners
      float fr = fbm2(q*4.5)*.55 + fbm2(q*17.)*.3;
      float fm = smoothstep(1.02-uFrost*.42, 1.2-uFrost*.3, e + fr*.45);
      float feather = pow(fbm2(q*48.), 1.5) + pow(fbm2(q*120. + 3.), 3.)*.8;
      float glint = step(.992, h12(floor(vUv*uRes*.5)))*(.6+.4*sin(uTime*3. + h12(floor(vUv*uRes*.5)+2.)*40.));
      col = mix(col, col*.6 + vec3(.55,.64,.8)*(.3 + .9*feather) + glint*.5, fm*.55);
    }
    vec2 c=vUv-.5; c.x*=asp;
    col *= mix(1., smoothstep(1.15,.25,length(c)), .55);
    col += (h12(vUv*uRes+fract(uTime*7.)*100.)-.5)*.028;
    gl_FragColor = vec4(col*uFade,1.);
  }`,
  depthTest: false, depthWrite: false
});
export const fsq = new FullScreenQuad(finalMat);

export function renderScene(sc, slot) {
  slot.rp.scene = sc.S; slot.rp.camera = sc.camera;
  slot.bloom.strength = sc.bloom[0]; slot.bloom.radius = sc.bloom[1]; slot.bloom.threshold = sc.bloom[2];
  renderer.toneMappingExposure = sc.exposure;
  slot.dof.enabled = (sc.dof || 0) > 0; slot.dof.camera = sc.camera; slot.dof.mat.uniforms.uAp.value = sc.dof || 0; slot.dof.mat.uniforms.uFocus.value = sc.focus || 10;
  if (!sc.shadowed) { renderer.shadowMap.needsUpdate = true; sc.shadowed = true; }
  slot.c.render();
  return slot.c.readBuffer.texture;
}
