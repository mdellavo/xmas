import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// ---------------------------------------------------------------- depth of field (gathers a bokeh disc from the depth buffer)
export class DofPass extends Pass {
  constructor() {
    super();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, uNear: { value: 0.1 }, uFar: { value: 2000 }, uFocus: { value: 10 }, uAp: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `uniform sampler2D tColor, tDepth; uniform float uNear, uFar, uFocus, uAp; uniform vec2 uRes; varying vec2 vUv;
      float lin(float d){ return uNear*uFar/(uFar - d*(uFar-uNear)); }
      float coc(float z){ return clamp(uAp*abs(z-uFocus)/max(z,.01)*uRes.y*.008, 0., 9.); }
      void main(){
        vec4 c0 = texture2D(tColor, vUv);
        float z = lin(texture2D(tDepth, vUv).r), cc = coc(z);
        vec3 acc = c0.rgb; float ws = 1.;
        // rotate the spiral per pixel so small bright lights fill a smooth disc instead of a sparse, blocky pattern
        float rot = 6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        for(int i=0;i<64;i++){
          float fi = float(i), a = fi*2.39996 + rot;
          // hexagonal aperture: stretch the disc sample out to the hexagon's edge at this angle
          float hx = .866/cos(mod(a + .2618, 1.0472) - .5236);
          float r = sqrt((fi+.5)/64.)*9.*hx;
          vec2 uv = vUv + vec2(cos(a),sin(a))*r/uRes;
          float sz = lin(texture2D(tDepth, uv).r), sc = coc(sz);
          if(sz > z) sc = min(sc, cc*1.5 + .5);
          float w = smoothstep(r-1.5, r+.5, sc);
          vec3 s = texture2D(tColor, uv).rgb;
          w *= 1. + 1.5*smoothstep(1., 4., dot(s, vec3(.3,.5,.2)))*min(sc/4., 1.);   // bright points bloom into crisp bokeh
          acc += s*w; ws += w;
        }
        gl_FragColor = vec4(acc/ws, c0.a);
      }`
    });
    this.fsq = new FullScreenQuad(this.mat); this.camera = null;
  }
  setSize(w, h) { this.mat.uniforms.uRes.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.mat.uniforms; u.tColor.value = readBuffer.texture; u.tDepth.value = readBuffer.depthTexture;
    if (this.camera) { u.uNear.value = this.camera.near; u.uFar.value = this.camera.far; }
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsq.render(renderer);
  }
}
