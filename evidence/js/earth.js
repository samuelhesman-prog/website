// The Earth as one continuous surface: a globe plus nested terrain patches that get finer toward a site.
// World frame: metres, origin at the site, +x east, +y up, +z south.
import * as THREE from 'three';

export const R = 6371000;
const D = Math.PI / 180;

/** long work is cut into slices so that the picture keeps moving: call "await breathe()" often; it only pauses when the slice is used up */
export const pace = { slice: 1e9 }; let since = 0;
export const breathe = async () => { if (performance.now() - since < pace.slice) return; await new Promise(r => { const c = new MessageChannel(); requestAnimationFrame(() => { c.port1.onmessage = r; c.port2.postMessage(0); }); }); since = performance.now(); };
const cache = new Map(); // textures and height files are shared between sites
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
export const asset = n => window.ASSETS?.[n] ?? 'data/' + n; // the single-file build carries its data inline
export const loadTexture = (name, aniso = 1, onEach) => once(name, () => new THREE.TextureLoader().loadAsync(asset(name)).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; })).then(t => { onEach?.(); return t; });

/** terrain: a terrain.json to nest inside the globe, or null for the bare globe (then lon/lat set the frame) */
export async function loadEarth({ terrain = null, lon = 35.4, lat = 32, renderer, onProgress = () => {} }) {
  const meta = terrain ? await once(terrain, async () => (await fetch(asset(terrain))).json()) : { lon, lat, h0: 0, levels: [] };
  const bin = f => once(f, async () => (await fetch(asset(f))).arrayBuffer());
  const bins = await Promise.all(meta.levels.map(l => bin(l.bin ?? 'heights.bin')));
  const total = meta.levels.length + 1; let done = 0; const aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const maps = await Promise.all(['globe.jpg', ...meta.levels.map(l => l.img ?? l.name + '.jpg')].map(n => loadTexture(n, aniso, () => onProgress(++done / total))));

  // --- geographic frame -------------------------------------------------
  const ecef = (lon, lat, r) => { const c = Math.cos(lat * D) * r; return [c * Math.cos(lon * D), c * Math.sin(lon * D), Math.sin(lat * D) * r]; };
  const frame = (lon, lat) => {
    const sl = Math.sin(lon * D), cl = Math.cos(lon * D), sp = Math.sin(lat * D), cp = Math.cos(lat * D);
    return { e: [-sl, cl, 0], n: [-sp * cl, -sp * sl, cp], u: [cp * cl, cp * sl, sp] };
  };
  const F = frame(meta.lon, meta.lat), P0 = ecef(meta.lon, meta.lat, R + meta.h0);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const dirToWorld = v => new THREE.Vector3(dot(v, F.e), dot(v, F.u), -dot(v, F.n));
  const toWorld = (lon, lat, h = 0) => { const p = ecef(lon, lat, R + h); return dirToWorld([p[0] - P0[0], p[1] - P0[1], p[2] - P0[2]]); };
  const localFrame = (lon, lat) => { const f = frame(lon, lat); return { e: dirToWorld(f.e), n: dirToWorld(f.n), u: dirToWorld(f.u) }; };
  const center = new THREE.Vector3(0, -(R + meta.h0), 0);
  const mx = lon => (lon + 180) / 360, my = lat => (1 - Math.asinh(Math.tan(lat * D)) / Math.PI) / 2;
  const mlat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / D;

  const levels = meta.levels.map((l, i) => ({ ...l, h: new Uint16Array(bins[i], l.offset, (l.mesh[0] + 1) * (l.mesh[1] + 1)) }));
  /** terrain height (m above sea level) from the finest level covering the point */
  function heightAt(lon, lat) {
    const x = mx(lon), y = my(lat);
    for (let i = levels.length - 1; i >= 0; i--) {
      const { rect: r, mesh: [w, h], h: a } = levels[i], u = (x - r[0]) / (r[2] - r[0]) * w, v = (y - r[1]) / (r[3] - r[1]) * h;
      if (u < 0 || v < 0 || u >= w || v >= h) continue;
      const c = u | 0, q = v | 0, s = u - c, t = v - q, k = q * (w + 1) + c;
      return ((a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + w + 1] * (1 - s) + a[k + w + 2] * s) * t) / 10 - 500;
    }
    return 0;
  }
  /** height of the ground in world coordinates near the site */
  const groundAt = (x, z) => heightAt(meta.lon + x / (R * Math.cos(meta.lat * D)) / D, meta.lat - z / R / D) - meta.h0 - (x * x + z * z) / (2 * R);

  // --- shared shading ---------------------------------------------------
  const U = {
    uCenter: { value: center }, uSunSpace: { value: new THREE.Vector3(0, 1, 0) }, uSpace: { value: 1 },
    uFog: { value: 0 }, uHaze: { value: new THREE.Color(0.55, 0.66, 0.78) }, uDetail: { value: 0 }, uClear: { value: 0 },
  };
  const vert = `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec2 vUv; varying vec3 vP;
    void main(){ vUv=uv; vP=position; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
    #include <logdepthbuf_vertex>
    }`;
  const noise = `
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`;
  const frag = `#include <common>
    #include <logdepthbuf_pars_fragment>
    uniform sampler2D map; uniform vec4 uHole; uniform vec3 uCenter,uSunSpace,uHaze; uniform float uSpace,uFog,uDetail,uClear;
    varying vec2 vUv; varying vec3 vP; ${noise}
    void main(){
      if(vUv.x>uHole.x&&vUv.x<uHole.z&&vUv.y>uHole.y&&vUv.y<uHole.w) discard;
      if(uClear>0.&&length(vP.xz)<uClear&&abs(vP.y)<400.) discard; // the site model draws its own ground here
      #include <logdepthbuf_fragment>
      vec3 c=texture2D(map,vUv).rgb; vec3 n=normalize(vP-uCenter); vec3 V=cameraPosition-vP; float d=length(V); V/=d;
      float k=uDetail*(1.-smoothstep(250.,1600.,d));
      if(k>0.){ float a=vn(vP.xz*1.7)*.4+vn(vP.xz*.45)*.35+vn(vP.xz*5.)*.25*(1.-smoothstep(150.,500.,d)); c*=1.+k*(a-.5)*.75;
        float q=1.-smoothstep(12.,60.,d); if(q>0.) c*=1.+q*((vn(vP.xz*23.)-.5)*.35+(vn(vP.xz*71.)-.5)*.3); }
      // fine ground texture below the resolution of the data, each octave fading out before it can shimmer
      if(uSpace<=0.){ float g=0.; float s=900.; for(int i=0;i<5;i++){ float f=1.-smoothstep(s*22.,s*60.,d); if(f>0.) g+=f*(vn(vP.xz/s+float(i)*17.)-.5); s*=.36; }
        float water=smoothstep(.0,.05,c.b-c.r); c*=1.+g*mix(.30,.14,uDetail)*(1.-water); }
      float l=dot(n,uSunSpace); c*=mix(1.,.025+1.12*smoothstep(-.12,.75,l),uSpace);
      c=mix(c,uHaze,(1.-exp(-d*uFog)));
      float rim=pow(1.-max(dot(n,V),0.),3.2); c=mix(c,vec3(.22,.48,.95)*(.15+smoothstep(-.2,.6,l)),rim*.75*uSpace);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const surface = (map, hole) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { ...U, map: { value: map }, uHole: { value: hole } } });

  const group = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; group.add(m); return m; };
  async function gridGeometry(w, h, at) {
    const p = new Float32Array((w + 1) * (h + 1) * 3), uv = new Float32Array((w + 1) * (h + 1) * 2), ix = new Uint32Array(w * h * 6);
    for (let j = 0, k = 0; j <= h; j++, await breathe()) for (let i = 0; i <= w; i++, k++) { const v = at(i, j); p[k * 3] = v.x; p[k * 3 + 1] = v.y; p[k * 3 + 2] = v.z; uv[k * 2] = i / w; uv[k * 2 + 1] = 1 - j / h; }
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; ix[k++] = a; ix[k++] = b; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = b; ix[k++] = b + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
  }
  // each surface is cut away where the next finer one takes over
  const r1 = levels[0]?.rect, cut = 0.3;
  const globeGeo = await gridGeometry(720, 360, (i, j) => toWorld(-180 + i / 2, 90 - j / 2, 0));
  const far = [];
  far.push(add(globeGeo, surface(maps[0], !r1 ? new THREE.Vector4(2, 2, 2, 2) : new THREE.Vector4(r1[0] + cut / 360, (mlat(r1[3]) + 90 + cut) / 180, r1[2] - cut / 360, (mlat(r1[1]) + 90 - cut) / 180))));
  let last;
  for (const [i, l] of levels.entries()) {
    const [w, h] = l.mesh, r = l.rect, W = r[2] - r[0], H = r[3] - r[1], c = levels[i + 1]?.rect;
    const hole = c ? new THREE.Vector4((c[0] - r[0]) / W + 1.3 / w, 1 - (c[3] - r[1]) / H + 1.3 / h, (c[2] - r[0]) / W - 1.3 / w, 1 - (c[1] - r[1]) / H - 1.3 / h) : new THREE.Vector4(2, 2, 2, 2);
    last = await gridGeometry(w, h, (x, y) => toWorld((r[0] + x / w * W) * 360 - 180, mlat(r[1] + y / h * H), l.h[y * (w + 1) + x] / 10 - 500));
    const m = add(last, surface(maps[i + 1], hole)); if (i < 2) far.push(m); await breathe();
  }
  // the finest patch also catches the model's shadows
  let shadow = null;
  if (last) {
    last.computeVertexNormals();
    const sm = new THREE.ShadowMaterial({ color: 0x1a1420, opacity: 0.5 });
    sm.onBeforeCompile = sh => {
      sh.uniforms.uClear = U.uClear;
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vXZ;\nvoid main() { vXZ=position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec2 vXZ; uniform float uClear;\nvoid main() { if(length(vXZ)<uClear) discard;');
    };
    shadow = add(last, sm); shadow.position.y = 0.12; shadow.receiveShadow = true;
  }

  // --- clouds, stars, sky -----------------------------------------------
  const cloudMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uAlpha: { value: 1 }, uE: { value: dirToWorld([1, 0, 0]) }, uN: { value: dirToWorld([0, 1, 0]) }, uZ: { value: dirToWorld([0, 0, 1]) } }, vertexShader: vert,
    fragmentShader: `#include <common>
    #include <logdepthbuf_pars_fragment>
    uniform vec3 uCenter,uSunSpace,uE,uN,uZ; uniform float uAlpha; varying vec3 vP;
    float h(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
    void main(){
      #include <logdepthbuf_fragment>
      vec3 n=normalize(vP-uCenter); vec3 q=vec3(dot(n,uE),dot(n,uN),dot(n,uZ)); vec3 s=q*vec3(3.,3.,5.5)+20.;
      vec3 w=vec3(fbm(s),fbm(s+5.2),fbm(s+9.7)); float c=fbm(s*1.5+w*2.2); float band=.045*cos(abs(q.z)*9.);
      float dry=smoothstep(.75,.97,dot(q,vec3(.72,.48,.50))); // keep the Near East clear
      float a=smoothstep(.53+band,.78,c)*(1.-dry*.9)*.85; float l=dot(n,uSunSpace);
      gl_FragColor=vec4(vec3(.95,.97,1.)*(.03+1.05*smoothstep(-.1,.7,l)),a*uAlpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const clouds = add(await gridGeometry(240, 120, (i, j) => toWorld(-180 + i * 1.5, 90 - j * 1.5, 16000)), cloudMat); clouds.renderOrder = 5;

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { ...U, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() }, uO: { value: new THREE.Vector3() }, uAir: { value: 0 }, uLonRot: { value: new THREE.Matrix3() } },
    vertexShader: `varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader: `#include <common>
    uniform mat4 uInv,uCam; uniform vec3 uO,uHaze,uSunSpace; uniform float uAir; uniform mat3 uLonRot; varying vec2 vQ;
    float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    float star(vec3 d,float s,float cut){ vec3 p=d*s,i=floor(p),f=fract(p)-.5; float r=h(i); vec3 o=(vec3(h(i+3.1),h(i+7.7),h(i+1.3))-.5)*.5; return step(cut,r)*smoothstep(.17,.0,length(f-o))*(.25+.75*h(i+9.)); }
    void main(){
      vec3 d=normalize(mat3(uCam)*(uInv*vec4(vQ,1.,1.)).xyz); vec3 up=normalize(uO);
      float e=dot(d,up); vec3 day=mix(uHaze,vec3(.13,.29,.58),pow(smoothstep(0.,.75,e),.62));
      vec3 sd=uLonRot*d; vec3 sp=vec3(.002,.003,.007)+vec3(.9,.95,1.)*(star(sd,110.,.965)*1.6+star(sd,52.,.975)*2.6);
      float along=dot(uO,d); float b=length(uO-d*along); // closest approach to the planet, in Earth radii
      float g=along<0.?exp(-max(b-1.,0.)/.016)*.75+exp(-max(b-1.,0.)/.06)*.12:0.; float l=smoothstep(-.35,.7,dot(normalize(uO-d*along),uSunSpace));
      sp=sp*(1.-min(g,1.))+vec3(.20,.47,1.)*g*l;
      gl_FragColor=vec4(mix(sp,day,uAir),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; group.add(sky);

  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /** call once per frame, after the camera is placed */
  function update(camera, { dist, lon }) {
    const o = camera.position.clone().sub(center), alt = o.length() - R;
    U.uSpace.value = ss(1.5e6, 9e6, dist);
    U.uFog.value = (1 / 120000) * Math.min(1, 7000 / Math.max(alt, 1));
    U.uDetail.value = 1 - ss(1500, 5000, dist);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    U.uSunSpace.value.copy(o).normalize().multiplyScalar(0.75).addScaledVector(right, -0.85).addScaledVector(up, 0.35).normalize();
    cloudMat.uniforms.uAlpha.value = ss(2.2e6, 8e6, dist); clouds.visible = cloudMat.uniforms.uAlpha.value > 0;
    const s = sky.material.uniforms; camera.updateMatrixWorld();
    s.uInv.value.copy(camera.projectionMatrixInverse); s.uCam.value.copy(camera.matrixWorld); s.uO.value.copy(o).divideScalar(R); s.uAir.value = 1 - ss(12000, 120000, alt);
    // stars keep still on screen while the globe turns beneath the camera
    const a = lon * D, c = Math.cos(a), q = Math.sin(a), E = dirToWorld([c, q, 0]), N = dirToWorld([-q, c, 0]), Z = dirToWorld([0, 0, 1]);
    s.uLonRot.value.set(E.x, E.y, E.z, N.x, N.y, N.z, Z.x, Z.y, Z.z);
    if (shadow) shadow.visible = dist < 12000;
    for (const m of far) m.visible = alt > 5000; // beyond the horizon when flying low
  }
  return { group, meta, center, near: shadow, clear: U.uClear, setClear: r => { U.uClear.value = r; }, toWorld, localFrame, heightAt, groundAt, update };
}
