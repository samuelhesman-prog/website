// Finds: how they glow where they lie, and the close examination (turn, move, zoom; for the stele, follow the text line by line).
import * as THREE from 'three';
import { asset, loadTexture } from './earth.js';
import { clamp, smooth } from './flight.js';
const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion();

export async function loadStele(data, aniso) {
  const [meta, bin, map, map2] = await Promise.all([fetch(asset(data.json)).then(r => r.json()), fetch(asset(data.bin)).then(r => r.arrayBuffer()), loadTexture(data.img, aniso), data.img2 ? loadTexture(data.img2, aniso) : null]);
  const arr = ([o, n], T) => new T(bin.slice(o, o + n * 4));
  const frags = {};
  for (const [k, f] of Object.entries(meta.frags)) {
    const front = new THREE.BufferGeometry(); front.setAttribute('position', new THREE.BufferAttribute(arr(f.pos, Float32Array), 3)); front.setAttribute('uv', new THREE.BufferAttribute(arr(f.uv, Float32Array), 2)); front.setIndex(new THREE.BufferAttribute(arr(f.idx, Uint32Array), 1)); front.computeVertexNormals();
    const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.BufferAttribute(arr(f.bodyPos, Float32Array), 3)); body.setIndex(new THREE.BufferAttribute(arr(f.bodyIdx, Uint32Array), 1)); body.computeVertexNormals();
    frags[k] = { front, body };
  }
  return { meta, frags, map, map2: map2 ?? map };
}
const rock = `
  float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float n31(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
  vec3 basalt(vec3 p){ float a=n31(p*60.)*.5+n31(p*190.)*.3+n31(p*700.)*.2; float pit=smoothstep(.70,.80,n31(p*420.)); return mix(vec3(.050,.038,.029),vec3(.200,.150,.105),a*a*1.35)*(1.-pit*.55); }
  vec3 sherd(vec3 p){ float a=n31(p*260.)*.5+n31(p*900.)*.3+n31(p*2600.)*.2; return mix(vec3(.20,.125,.075),vec3(.40,.25,.155),a); }
  vec3 clay(vec3 p){ float a=n31(p*55.)*.5+n31(p*210.)*.3+n31(p*900.)*.2; return mix(vec3(.36,.235,.12),vec3(.62,.45,.26),a); }
  vec3 gypsum(vec3 p){ float a=n31(p*9.)*.5+n31(p*40.)*.3+n31(p*170.)*.2; return mix(vec3(.22,.155,.09),vec3(.46,.36,.24),a); }
  vec3 limestone(vec3 p){ float a=n31(p*40.)*.5+n31(p*150.)*.3+n31(p*620.)*.2; return mix(vec3(.30,.21,.13),vec3(.62,.50,.36),a); }`;

/** an inscribed stone in a scene that brings its own light */
export function stoneInPlace(stele, mats) { const g = new THREE.Group(), f = stele.frags.A, b = new THREE.Box3().setFromObject(new THREE.Mesh(f.front)); g.add(new THREE.Mesh(f.front, mats.front), new THREE.Mesh(f.body, mats.body)); g.userData.size = [b.max.x - b.min.x, b.max.y - b.min.y, 0.02]; if (stele.meta.solid) g.userData.size = stele.meta.view.size; return objectInPlace(g, stele.meta.solid ? 0.6 : 0.42, !stele.meta.solid); }
/** fragment A as an ordinary lit object, for the wall where it was found */
export function steleInPlace(stele) {
  const g = new THREE.Group(), f = stele.frags.A;
  const front = new THREE.Mesh(f.front, new THREE.MeshStandardMaterial({ map: stele.map, roughness: 0.95, color: 0xffffff, emissive: 0xffe2bd, emissiveMap: stele.map, emissiveIntensity: 0.75 }));
  const bm = new THREE.MeshStandardMaterial({ roughness: 1 });
  bm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;' + rock).replace('#include <color_fragment>', 'diffuseColor.rgb=basalt(vO);'); };
  const body = new THREE.Mesh(f.body, bm); front.castShadow = body.castShadow = front.receiveShadow = body.receiveShadow = true; g.add(front, body);
  // a soft halo around the stone marks it as something to look at
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.70), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, map: { value: null } },
    vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 q; uniform float t;
      // distance to the stone's outline, so the glow surrounds it without covering the writing
      float edge(vec2 p){ vec2 v[10]=vec2[10](vec2(-.099,.162),vec2(-.121,.147),vec2(-.081,.056),vec2(-.073,.033),vec2(-.028,-.030),vec2(.066,-.162),vec2(.117,-.148),vec2(.121,.063),vec2(.114,.117),vec2(.054,.134));
        float d=dot(p-v[0],p-v[0]),s=1.; for(int i=0,j=9;i<10;j=i,i++){ vec2 e=v[j]-v[i],w=p-v[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(b,b)); bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) s=-s; } return s*sqrt(d); }
      void main(){ float r=edge(q); float a=smoothstep(-.006,.004,r)*(exp(-max(r,0.)*max(r,0.)/.0006)*.55+exp(-max(r,0.)*max(r,0.)/.009)*.28); a*=smoothstep(.31,.20,abs(q.x))*smoothstep(.35,.24,abs(q.y)); gl_FragColor=vec4(vec3(1.,.72,.30)*a*(.72+.28*sin(t*2.4)),1.); }` }));
  halo.position.z = 0.012; halo.renderOrder = 20; g.add(halo); g.userData = { halo, hit: [front, body] };
  return g;
}

/** any other find: the object itself, plus a glow that follows its outline (the object marks its pixels in the stencil, the glow skips them) */
export function objectInPlace(object, reach = 0.75, flat = false) {
  const g = new THREE.Group(), hit = [], [w, h, d] = object.userData.size; g.add(object);
  object.traverse(o => { if (!o.isMesh) return; hit.push(o); for (const m of [o.material].flat()) Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); });
  const s = new THREE.Vector2(Math.max(w, d * 0.7) / 2, h / 2), m = Math.max(0.05, Math.max(s.x, s.y) * reach);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, uniforms: { t: { value: 0 }, s: { value: s }, m: { value: m } },
    vertexShader: `varying vec2 q; uniform vec2 s; uniform float m; void main(){ q=position.xy*(s+m); vec4 c=modelViewMatrix*vec4(${flat ? 'q,.004' : '0.,0.,0.'},1.); ${flat ? '' : 'c.xy+=q;'} gl_Position=projectionMatrix*c; }`,
    fragmentShader: 'varying vec2 q; uniform vec2 s; uniform float m,t; void main(){ vec2 a=s*.55,e=max(abs(q)-a,0.); float r=length(e/(s-a+m)); float k=smoothstep(1.,0.,r); k*=.35+.65*k; gl_FragColor=vec4(1.,mix(.55,.80,k*k),mix(.10,.42,k*k),min(1.,k*1.15)*(.72+.26*sin(t*2.4))); }' }));
  halo.frustumCulled = false; halo.renderOrder = 20; g.add(halo); g.userData = { halo, hit, size: [w, h, d] };
  return g;
}

const TAN = Math.tan(14 * Math.PI / 180);
export class ArtifactViewer {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(28, 1, 0.004, 60); this.root = new THREE.Group(); this.scene.add(this.root);
    // studio light for lit objects: a warm key from the upper left, a cool fill, and a rim from behind
    const key = new THREE.DirectionalLight(0xfff1dc, 3.9), rim = new THREE.DirectionalLight(0xbcd4ff, 1.1), c = key.shadow.camera; key.position.set(-0.9, 1.15, 1.2); rim.position.set(1, 0.5, -0.8);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(c, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 1, far: 2.6 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.0006;
    this.scene.add(key, rim, new THREE.HemisphereLight(0xdfe6f2, 0x7a6a56, 1.35));
    this.s = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, z: 1, on: 0, sharp: 0, join: 0, orig: 0 }; this.goal = { ...this.s }; this.line = null; this.inset = { l: 0, r: 0, t: 0, b: 0 };
    this.open = 0; this.running = false; this.cache = new Map(); this.bind(canvas);
  }
  /** choose what to examine: { stele } or { object }. Objects are brought to a common size, so a scarab fills the view as a jar does. */
  load(id, { stele, object }) {
    if (!this.cache.has(id)) {
      const group = new THREE.Group(); let item;
      if (stele) item = { group, stele, ...this.steleParts(stele, group), ...(stele.meta.view ? { size: stele.meta.view.size, pan: [...stele.meta.view.pan] } : stele.meta.stone === 'limestone' ? { size: [0.72, 0.332, 0], pan: [-0.36, 0.36, 0.2] } : { size: [0.243, 0.328, 0], pan: [-0.26, 0.16, 0.19] }), view: stele.meta.view?.from ?? [0, 0], k: 1 };
      else { const o = object.clone(), [w, h, d] = object.userData.size, k = 0.31 / Math.max(w, h), z = object.userData; group.add(o); group.scale.setScalar(k); item = { group, size: [w * k, h * k, d * k], view: z.view ?? [0, 0], k, pan: [-0.2, 0.2, 0.2] }; }
      this.cache.set(id, item);
    }
    this.item = this.cache.get(id); this.root.clear(); this.root.add(this.item.group);
  }
  steleParts(stele, group) {
    const { meta } = stele;
    const stone = meta.stone ?? 'basalt', U = { map: { value: stele.map }, map2: { value: stele.map2 }, uOrig: { value: 0 }, uLine: { value: Array.from({ length: 6 }, () => new THREE.Vector4(9, 9, 9, 9)) }, uOn: { value: 0 }, uHalf: { value: 0.0145 }, uSharp: { value: 0 }, uSolid: { value: meta.solid ? 1 : 0 }, uAspect: { value: meta.size[0] / meta.size[1] }, uTexel: { value: new THREE.Vector2(1 / meta.size[0], 1 / meta.size[1]) } };
    const vs = 'varying vec2 vUv; varying vec3 vN,vO,vV; void main(){ vUv=uv; vO=position; vN=normalMatrix*normal; vec4 m=modelViewMatrix*vec4(position,1.); vV=-m.xyz; gl_Position=projectionMatrix*m; }';
    // Seen square-on the photograph is shown exactly as taken; turning the stone adds only a gentle change of light.
    const light = 'vec3 N=normalize(vN),V=normalize(vV); vec3 L=normalize(vec3(-.45,.62,.65));';
    const front = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: `varying vec2 vUv; varying vec3 vN,vO,vV; uniform sampler2D map,map2; uniform float uOrig; uniform vec4 uLine[6]; uniform float uOn,uHalf,uSharp,uAspect,uSolid; uniform vec2 uTexel;
      float seg(vec2 p,vec4 s){ vec2 k=vec2(uAspect,1.),a=s.xy*k,b=s.zw*k; p*=k; vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return length(p-a-d*t); }
      void main(){ ${light} vec3 c=mix(texture2D(map,vUv).rgb,texture2D(map2,vUv).rgb,uOrig);
        if(uSharp>0.){ vec3 lo=vec3(0.); for(int i=0;i<12;i++){ float a=float(i)*.5236; vec2 o=vUv+vec2(cos(a),sin(a))*uTexel*(i%2==0?16.:34.); lo+=mix(textureLod(map,o,3.5).rgb,textureLod(map2,o,3.5).rgb,uOrig); } lo/=12.; const vec3 w=vec3(.3,.59,.11); float a=dot(lo,w),b=dot(c,w); c=clamp(c*mix(1.,max(a*1.15+.02+(b-a)*2.4,.004)/max(b,.004),uSharp),0.,1.); }
        float flatN=dot(vec3(0.,0.,1.),L); float s=1.+.55*(dot(N,L)-flatN); vec3 Fz=normalize(normalMatrixZ()); s=mix(1.+.45*(dot(Fz,L)-flatN),1.+.75*(dot(N,L)-flatN),uSolid); c*=clamp(s,.45,1.35);
        if(uOn>0.){ float d=9.; for(int i=0;i<6;i++) d=min(d,seg(vUv,uLine[i])); float k=1.-smoothstep(uHalf,uHalf+min(.004,uHalf*.3),d); c*=mix(1.,mix(.36,1.22,k),uOn); }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`.replace('void main(){', 'uniform vec3 uFz; vec3 normalMatrixZ(){ return uFz; }\nvoid main(){') });
    U.uFz = { value: new THREE.Vector3(0, 0, 1) };
    const body = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: `varying vec3 vN,vO,vV; uniform float uOn; ${rock} void main(){ ${light} float e=n31(vO*230.)-.5,f=n31(vO*230.+9.)-.5; N=normalize(N+vec3(e,f,0.)*.5); vec3 c=${stone}(vO)*(.40+1.15*max(dot(N,L),0.))*mix(1.,.4,uOn); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
    const parts = {};
    for (const [k, f] of Object.entries(stele.frags)) { const g = new THREE.Group(); g.add(new THREE.Mesh(f.front, front), new THREE.Mesh(f.body, body)); group.add(g); parts[k] = g; }
    const lineOf = n => { const L = n === 'house' ? [meta.house] : meta.lines[n] ?? []; return U.uLine.value.map((v, i) => L[i] ?? [9, 9, 9, 9]); };
    // world point of a texture coordinate
    const at = (u, v) => new THREE.Vector2((u - meta.origin[0]) * meta.size[0] / meta.pxPerM, (v - meta.origin[1]) * meta.size[1] / (meta.vPerM ?? meta.pxPerM));
    return { U, parts, lineOf, at };
  }
  /** distance at which everything fits */
  fit() { const [a0, b0, sz] = this.item.size, q = Math.abs(Math.sin(this.s.roll)), sx = a0 + (b0 - a0) * q, sy = b0 + (a0 - b0) * q, w = this.goal.join ? 0.40 : (sx + sz * 0.25) * 1.19, h = (sy + sz * 0.25) * 1.19, a = this.W * (1 - this.inset.l - this.inset.r) / (this.H * (1 - this.inset.t - this.inset.b)), t = TAN * 2 * (1 - this.inset.t - this.inset.b); return Math.max(h / t, w / (t * a)); }
  home() { Object.assign(this.goal, { yaw: this.item.view[0], pitch: this.item.view[1], roll: 0, x: this.goal.join ? -0.062 : 0, y: this.wide() ? -0.055 * Math.max(1, this.item.size[0] / 0.72) : 0, z: this.wide() ? 1.1 : 1 }); this.wake(); }
  wide() { return this.item.size[0] > this.item.size[1] * 1.6 && this.item.size[0] > 0.5 && this.W > this.H && !this.inset.l && !this.inset.r; }   // a broad stone sits a little higher, clear of its title
  resize(W, H, dpr) { this.W = W; this.H = H; this.renderer.setPixelRatio(Math.min(dpr, 2)); this.renderer.setSize(W, H, false); this.camera.aspect = W / H; this.wake(); }
  setInset(i) { this.inset = i; this.wake(); }
  showLine(n, zoom) {
    const { U, lineOf, at } = this.item; if (!U) return; this.line = n; this.goal.on = n ? 1 : 0;
    if (n) { lineOf(n).forEach((s, i) => U.uLine.value[i].set(...s)); U.uHalf.value = this.item.stele.meta.half ?? (n === 'house' ? 0.021 : 0.0185); }
    if (n && zoom) { const [a, b, c, d] = lineOf(n)[0], p = at((a + c) / 2, (b + d) / 2); Object.assign(this.goal, { yaw: 0, pitch: 0, x: p.x, y: p.y, z: this.item.stele.meta.view?.line ?? (n === 'house' ? 0.30 : 0.55) }); const T = this.item.stele.meta.view?.turn?.[n]; if (T) Object.assign(this.goal, { yaw: T[0], x: T[1], y: T[2], z: T[3] }); }   // words on another side: turn to it
    this.wake();
  }
  /** show the underside, laid on its long side */
  turnOver(v) { this.home(); if (v) Object.assign(this.goal, { yaw: Math.PI, roll: Math.PI / 2, y: -0.022, z: 1.16 }); this.wake(); }
  sharpen(v) { this.goal.sharp = v ? 1 : 0; this.wake(); }
  original(v) { this.goal.orig = v ? 1 : 0; this.wake(); }
  join(v) { this.goal.join = v ? 1 : 0; this.home(); }
  start(from) { cancelAnimationFrame(this.raf); this.raf = 0; this.from = from; this.open = 0; this.opening = 1; Object.assign(this.s, { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, z: 1, on: 0, sharp: 0, join: 0, orig: 0 }); Object.assign(this.goal, this.s); this.home(); this.showLine(null); this.running = true; this.last = performance.now(); this.wake(); }
  stop(done) { this.opening = -1; this.done = done; this.goal.join = 0; this.showLine(null); this.home(); this.goal.yaw = Math.round(this.s.yaw / 6.28318) * 6.28318 + this.item.view[0]; }
  wake() { if (this.running && !this.raf) this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(now) {
    this.raf = 0; const dt = Math.min(0.05, (now - this.last) / 1000) || 0.016; this.last = now; const s = this.s, g = this.goal; let moving = false;
    for (const k in s) { const d = g[k] - s[k], r = k === 'join' ? 2.6 : 8; if (Math.abs(d) > 1e-5) { s[k] += d * (1 - Math.exp(-dt * r)); moving = true; } else s[k] = g[k]; }
    if (this.opening) { this.open = clamp(this.open + this.opening * dt / (this.opening > 0 ? 1.3 : 0.7)); moving = true; if (this.opening > 0 && this.open === 1) this.opening = 0; else if (this.opening < 0 && this.open === 0) { this.opening = 0; this.running = false; this.done?.(); return; } }
    this.draw(); if (moving) this.wake();
  }
  draw() {
    const s = this.s, e = smooth(0, 1, this.open), D = this.fit() * s.z, cam = this.camera, it = this.item;
    this.root.rotation.set(s.pitch, s.yaw, s.roll, 'XYZ'); this.root.position.set(0, 0, 0); this.root.scale.setScalar(1);
    // thick objects: measure the viewing distance from their near side, so that zooming in never passes the surface
    const R = m4.makeRotationFromEuler(this.root.rotation).elements, F = Math.hypot(...it.size.map((v, i) => v / 2 * R[i * 4 + 2]));
    // rise from where it sat on screen to the middle of the view
    if (e < 1 && this.from) { const f = this.from, h = 2 * (D + F) * TAN, k = f.size / (it.size[1] / h); this.root.scale.setScalar(k + (1 - k) * e); this.root.position.set(((f.x - 0.5) * h * cam.aspect + s.x) * (1 - e), ((0.5 - f.y) * h + s.y) * (1 - e), 0); this.root.quaternion.slerpQuaternions(f.quat, quat.copy(this.root.quaternion), e); }
    const j = s.join; if (it.parts) for (const k of ['B1', 'B2']) { const p = it.parts[k]; if (!p) continue; p.visible = j > 0.004; p.position.set(-(1 - j) * 0.22, (k === 'B1' ? 1 : -1) * (1 - j) * 0.05, (1 - j) * 0.06); p.rotation.z = (1 - j) * (k === 'B1' ? 0.35 : -0.35); }
    if (it.U) { it.U.uOn.value = s.on; it.U.uSharp.value = s.sharp; it.U.uOrig.value = s.orig; it.U.uFz.value.set(0, 0, 1).applyQuaternion(this.root.quaternion); }
    const sx = (this.inset.l - this.inset.r) / 2, sy = (this.inset.t - this.inset.b) / 2;
    cam.position.set(s.x, s.y, D + F); cam.lookAt(s.x, s.y, 0); cam.setViewOffset(this.W, this.H, -sx * this.W * e, -sy * this.H * e, this.W, this.H);
    this.renderer.render(this.scene, cam);
  }
  bind(c) {
    const P = new Map(); let pinch = null; const perPx = () => 2 * this.fit() * this.s.z * TAN / this.H, g = this.goal;
    const pan = (dx, dy) => { const k = perPx(); const p = this.item.pan; g.x = clamp(g.x - dx * k, p[0], p[1]); g.y = clamp(g.y + dy * k, -p[2], p[2]); };
    const zoom = (f, x, y) => { const z0 = g.z; g.z = clamp(g.z * f, 0.07, 1.6); const k = 2 * this.fit() * (z0 - g.z) * TAN / this.H; const sx = (this.inset.l - this.inset.r) / 2 * this.W, sy = (this.inset.t - this.inset.b) / 2 * this.H; g.x += (x - this.W / 2 - sx) * k; g.y -= (y - this.H / 2 - sy) * k; };
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY, e.button === 2 || e.button === 1 || e.shiftKey || this.panMode]); pinch = null; });
    c.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const r = c.getBoundingClientRect(), dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinch = d; pan(dx / 2, dy / 2); }
      else if (p[2]) pan(dx, dy); else { const k = 0.0065 * Math.max(0.25, Math.min(1, this.s.z)); g.yaw += dx * k; g.pitch = clamp(g.pitch + dy * k, -1.3, 1.3); }
      this.wake();
    });
    const up = e => { P.delete(e.pointerId); pinch = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); const r = c.getBoundingClientRect(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * (e.ctrlKey ? 0.012 : 0.0035)), e.clientX - r.left, e.clientY - r.top); this.wake(); }, { passive: false });
    c.addEventListener('dblclick', () => { this.showLine(null); this.home(); });
    c.addEventListener('keydown', e => { const k = { ArrowLeft: ['yaw', -.12], ArrowRight: ['yaw', .12], ArrowUp: ['pitch', -.12], ArrowDown: ['pitch', .12] }[e.key]; if (k) { g[k[0]] += k[1]; e.preventDefault(); } else if (e.key === '+' || e.key === '=') g.z = Math.max(0.07, g.z * 0.85); else if (e.key === '-') g.z = Math.min(1.6, g.z / 0.85); else return; this.wake(); });
  }
}
