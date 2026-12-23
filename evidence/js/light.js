// Light shared by every place: the sky as a lamp, and soft shade where things meet (contact shading).
import * as THREE from 'three';

/** a clear morning sky baked into a light probe: blue overhead, pale at the horizon, brighter toward the sun, warm ground below */
export function skyLight(renderer, sunDir) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uS: { value: sunDir } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uS; void main(){ vec3 d=normalize(vD); float s=max(dot(d,uS),0.);
      vec3 sky=mix(vec3(.62,.66,.70),vec3(.17,.31,.58),pow(clamp(d.y,0.,1.),.55)); sky+=vec3(1.,.82,.58)*(pow(s,6.)*.35+pow(s,48.)*.8);
      vec3 low=vec3(.34,.25,.165)*(1.+.25*dot(normalize(d.xz+1e-4),normalize(uS.xz))); gl_FragColor=vec4(mix(low,sky,smoothstep(-.06,.05,d.y)),1.); }` });
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), mat), g = new THREE.PMREMGenerator(renderer); s.add(m);
  const t = g.fromScene(s, 0.02).texture; g.dispose(); mat.dispose(); m.geometry.dispose(); return t;
}

/** darkens corners and the ground under things. A half-size picture of distances and surface directions is drawn first, then its shade is laid over the finished frame. */
export class ContactShade {
  constructor(renderer) {
    this.r = renderer; this.on = !!renderer.extensions.get('EXT_color_buffer_float') && !matchMedia('(pointer: coarse)').matches; this.slow = 0; this.last = 0; if (!this.on) return;
    const rt = type => new THREE.WebGLRenderTarget(4, 4, { type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    this.a = rt(THREE.FloatType); this.b = rt(THREE.UnsignedByteType); this.b.depthBuffer = false; this.size = new THREE.Vector2();
    this.pre = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vV; void main(){ #include <begin_vertex>\n#include <project_vertex>\n#include <logdepthbuf_vertex>\nvV=mvPosition.xyz; }`.replace('{ #', '{\n#'),
      fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec3 vV; void main(){\n#include <logdepthbuf_fragment>\nvec3 n=normalize(cross(dFdx(vV),dFdy(vV))); if(dot(n,vV)>0.) n=-n; gl_FragColor=vec4(n,-vV.z); }` });
    this.land = this.pre.clone(); this.land.uniforms = { uClear: { value: 0 } }; this.land.vertexShader = this.pre.vertexShader.replace('varying vec3 vV;', 'varying vec3 vV; varying vec2 vXZ;').replace('vV=mvPosition.xyz;', 'vV=mvPosition.xyz; vXZ=position.xz;'); this.land.fragmentShader = this.pre.fragmentShader.replace('varying vec3 vV;', 'varying vec3 vV; varying vec2 vXZ; uniform float uClear;').replace('void main(){', 'void main(){ if(length(vXZ)<uClear) discard;');   // the terrain, with the same gap where a place draws its own ground
    const U = this.u = { tA: { value: this.a.texture }, tB: { value: this.b.texture }, uP: { value: new THREE.Vector4() }, uR: { value: 1 }, uPx: { value: new THREE.Vector2() }, uK: { value: 1 }, uHot: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] } }, v = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
    const head = 'varying vec2 vU; uniform sampler2D tA,tB; uniform vec4 uP; uniform float uR,uK; uniform vec2 uPx; uniform vec3 uHot[3]; vec3 at(vec2 u,float z){ return vec3((u*2.-1.+uP.zw)*uP.xy*z,-z); }';
    this.ao = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: v, fragmentShader: head + `
      void main(){ vec4 g=texture2D(tA,vU); if(g.w<=0.){ gl_FragColor=vec4(1.); return; } vec3 p=at(vU,g.w),n=g.xyz; float R=uR, px=min(R/(g.w*uP.y*2.),.16), t=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), o=0.;
        for(int i=0;i<14;i++){ float f=(float(i)+.5)/14., a=t+float(i)*2.399963; vec2 u=vU+vec2(cos(a)*uP.y/uP.x,sin(a))*px*f; float z=texture2D(tA,u).w; if(z<=0.) continue; vec3 q=at(u,z)-p; float d=dot(q,q); o+=max(0.,dot(q,n)/sqrt(d+1e-5)-.10)*max(0.,1.-d/(R*R))*(.6+f); }
        gl_FragColor=vec4(vec3(clamp(1.-o/14.*1.9,0.,1.)),1.); }` });
    this.lay = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: U, vertexShader: v, fragmentShader: head + `
      void main(){ vec4 g=texture2D(tA,vU); float s=0.,w=0.; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 u=vU+(vec2(x,y)+.5)*uPx; float z=texture2D(tA,u).w, k=(g.w<=0.)!=(z<=0.)?0.:1./(1.+abs(z-g.w)*30./max(g.w,.01)); s+=texture2D(tB,u).r*k; w+=k; }
        float a=w>0.?s/w:1., k=uK*(g.w>0.?1.:0.); for(int i=0;i<3;i++) if(uHot[i].z>0.){ vec2 q=(vU-uHot[i].xy)*vec2(uP.x/uP.y,1.); k*=smoothstep(.55,1.,length(q)/uHot[i].z); } a=mix(1.,a,k);   // no shade over the glow of a find
        gl_FragColor=vec4(mix(vec3(.10,.085,.09),vec3(1.),a),1.); }` });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.ao); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); this.w = new THREE.Scene(); this.w.matrixWorldAutoUpdate = false;
  }
  /** keep the shade off things that glow: [{x, y, r}] in parts of the picture's height, at most three */
  spare(list) { if (this.on) this.u.uHot.value.forEach((v, i) => list[i] ? v.set(list[i].x, list[i].y, list[i].r) : v.set(0, 0, 0)); }
  /** lay the shade of one model over what has just been drawn; dist = how far off the viewer is */
  draw(group, camera, dist, earth) {
    if (!this.on || dist > 1400) return; const r = this.r, U = this.u, t = performance.now(), dt = t - this.last; this.last = t; if (dt < 120 && !this.force) { this.slow += dt > 30 ? 1 : -0.6; this.slow = Math.max(0, this.slow); if (this.slow > 45) { this.on = false; return; } }   // too slow here: do without
    r.getDrawingBufferSize(this.size); const w = this.size.x >> 1, h = this.size.y >> 1; if (this.a.width !== w || this.a.height !== h) { this.a.setSize(w, h); this.b.setSize(w, h); U.uPx.value.set(1 / w, 1 / h); }
    const e = camera.projectionMatrix.elements; U.uP.value.set(1 / e[0], 1 / e[5], e[8], e[9]); U.uR.value = Math.min(9, Math.max(0.9, dist * 0.022)); U.uK.value = 0.85 * (1 - THREE.MathUtils.smoothstep(dist, 800, 1400));
    const auto = r.autoClear, sh = r.shadowMap.enabled, cc = new THREE.Color(), ca = r.getClearAlpha(), hid = []; r.getClearColor(cc); group.traverse(o => { if (o.visible && ((o.customDepthMaterial && !o.userData.shade) || o.userData.shade === false || o.isPoints || o.isLine || o.isSprite || (o.isMesh && [o.material].flat().some(m => m.transparent || m.blending !== THREE.NormalBlending || !m.depthWrite)))) { hid.push(o); o.visible = false; } });
    const home = group.parent; try {
      r.shadowMap.autoUpdate = false; r.autoClear = true; r.setClearColor(0, 0); this.w.children = [group]; this.w.overrideMaterial = this.pre; r.setRenderTarget(this.a); r.render(this.w, camera);
      if (earth?.near) { r.autoClear = false; this.land.uniforms.uClear.value = earth.clear.value; this.w.children = [earth.near]; this.w.overrideMaterial = this.land; r.render(this.w, camera); }
      this.q.material = this.ao; r.setRenderTarget(this.b); r.render(this.s, this.c); r.setRenderTarget(null); r.autoClear = false; this.q.material = this.lay; r.render(this.s, this.c);
    } finally { this.w.children = []; for (const o of hid) o.visible = true; r.setRenderTarget(null); r.autoClear = auto; r.shadowMap.enabled = sh; r.setClearColor(cc, ca); group.parent = home; }
  }
  /** build its programs while something else is on screen */
  warm(camera) { if (!this.on) return; const g = new THREE.Group(), b = new THREE.BoxGeometry(1, 1, 1), m = new THREE.MeshBasicMaterial(); g.add(new THREE.Mesh(b, m), new THREE.InstancedMesh(b, m, 1)); g.updateMatrixWorld(true); const k = this.u.uK; this.draw(g, camera, 1399); k.value = 1; b.dispose(); m.dispose(); }
}
