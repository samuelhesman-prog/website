// Three rooms of Sennacherib's Southwest Palace, on one straight line: a long hall, a second hall, and Room XXXVI with the Lachish reliefs.
//
// Metres; +x east, +y up, +z SOUTH; origin 43.15123 E, 36.35706 N, in the middle of Room XXXVI. "s" is the distance walked toward it, "u" the distance to the right.
// Sources: [S] sourced  [C] conjectural
//   plan, room sizes, line of doorways: Layard's plan (1853) read off with its own scale [S], good to a metre or so. Room XXXVI is 38 by 18 feet.
//   order of the reliefs: siege opposite the door, king on the right-hand wall, camp beside the door; south wall not recorded (Layard; Russell 1995) [S]
//   colossi: winged bulls in the outer doorways, probably lions in the last (Russell 1995) [S]; their exact size and look here [C]
//   everything above the slabs, ceilings, floors, paint, lamps, people [C]
import * as THREE from 'three';
import { light, LIGHT, NOISE, OUT, propMaterial } from '../hezekiah/tunnel.js';
import { asset, loadTexture } from '../../earth.js';
export const FLOOR = 0.4, SLAB = 2.7;
const H = 249 * Math.PI / 180, D = [Math.sin(H), -Math.cos(H)], R = [-D[1], D[0]];     // looking along the walk, and to the right of it
export const MID = 41.25, L = 46;
/** distance along, distance to the right, height above the floor -> world */
export const place = (s, u, y = 0) => new THREE.Vector3(D[0] * (s - MID) + R[0] * u, FLOOR + y, D[1] * (s - MID) + R[1] * u);
export const near = (x, z) => x * D[0] + z * D[1] + MID;
export const yaw = () => 249;
export const stand = (s, turn = 0, pitch = 0) => { const p = place(s, 0, 1.62); return { s, inside: true, x: p.x, y: p.y, z: p.z, yaw: 249 + turn, pitch }; };
export const walk = { length: L, near, at: s => stand(s), yaw, limits: () => [15.2, 42.4] };
export const heading = (ds, du) => Math.atan2(D[0] * ds + R[0] * du, D[1] * ds + R[1] * du);   // rotation.y for something that faces (ds, du)

// rooms: [from s, to s, half width, height]; doors: [from s, to s, half width, height]
export const ROOMS = [[14, 24, 20, 8.5], [28.4, 35, 19, 7.8], [38.5, 44, 5.8, 6.2]], DOORS = [[10, 14, 1.9, 5.6], [24, 28.4, 1.75, 5.2], [35, 38.5, 1.3, 4]];

class Shell {
  constructor() { this.p = []; this.n = []; this.q = []; }
  /** a flat rectangle: corner, two edges, kind (0 wall, 1 floor, 2 ceiling), start of its own measure */
  rect(a, e, f, kind, q0 = 0, y0 = 0) {
    const n = e.clone().cross(f).normalize(), el = e.length(), fl = f.length(), P = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (const [i, j] of P) { const v = a.clone().addScaledVector(e, i).addScaledVector(f, j); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.q.push(q0 + i * el, y0 + j * fl, kind); }
  }
  mesh() { const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', this.p], ['normal', this.n], ['aQ', this.q]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.Mesh(g, shellMaterial()); m.frustumCulled = false; return m; }
}
const shellMaterial = () => new THREE.ShaderMaterial({ uniforms: light, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aQ; varying vec3 vP,vN,vQ; void main(){ vP=position; vN=normal; vQ=aQ; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 vP,vN,vQ; ${LIGHT} ${NOISE}
    float band(float y,float a,float b){ return smoothstep(a-.006,a+.006,y)*(1.-smoothstep(b-.006,b+.006,y)); }
    void main(){ vec3 V=uEye-vP; float d=length(V); V/=d; vec3 N=normalize(vN); if(dot(N,V)<0.) N=-N; vec2 q=vQ.xy; float g=n2(q*3.)*.5+n2(q*11.)*.3+n2(q*47.)*.2; vec3 c; float gloss=14.,sh=.05;
      if(vQ.z<.5){ float y=q.y;                         // wall: a dado of gypsum slabs, then plaster with a painted border
        if(y<${SLAB.toFixed(2)}){ c=mix(vec3(.50,.45,.36),vec3(.68,.63,.53),g); float w=1.9,k=abs(fract(q.x/w+.5)-.5)*w; c*=mix(.35,1.,smoothstep(.004,.014,k)); c*=mix(1.,.93,smoothstep(.55,.7,n2(q*vec2(2.,.7)+5.))); sh=.14; gloss=30.; }
        else { c=mix(vec3(.66,.58,.45),vec3(.78,.71,.58),g); vec3 blue=vec3(.05,.13,.34),red=vec3(.42,.07,.035),black=vec3(.035,.03,.03),white=vec3(.80,.75,.65); float b=y-${(SLAB + 0.12).toFixed(2)};
          c=mix(c,black,band(b,0.,.05)); c=mix(c,red,band(b,.05,.16)); c=mix(c,blue,band(b,.16,.62)); c=mix(c,red,band(b,.62,.73)); c=mix(c,black,band(b,.73,.78));
          vec2 r=vec2((fract(q.x/.46)-.5)*.46,b-.39); float l=length(r),a=atan(r.y,r.x),pet=.150*(.80+.20*abs(cos(a*6.))); float on=band(b,.16,.62); c=mix(c,white,on*smoothstep(pet+.004,pet-.004,l)); c=mix(c,vec3(.62,.34,.06),on*smoothstep(.052,.046,l)); c=mix(c,black,on*smoothstep(.006,.0,abs(l-pet))*.8);
          c*=.86+.22*g; } }
      else if(vQ.z<1.5){ vec2 t=q/vec2(1.05,1.05),e=(.5-abs(fract(t)-.5))*1.05; float id=h2(floor(t)); c=mix(vec3(.40,.35,.27),vec3(.58,.53,.43),id*.6+g*.4); c*=mix(.42,1.,smoothstep(.003,.014,min(e.x,e.y))); sh=.22; gloss=24.; }
      else { float w=.62,k=fract(q.x/w); c=mix(vec3(.10,.045,.018),vec3(.24,.12,.05),n2(vec2(q.x*30.,q.y*1.2))*.7+g*.3); c*=k<.55?1.:.32; if(k<.55) N=normalize(N+vec3(0.,0.,0.)); }
      // the corners of a room are darker
      vec3 s,a=lit(vP,N,V,gloss,s); c=c*(a+vec3(.012,.013,.016))+s*sh; float alpha=1.; ${OUT} }` });
export function shell() {
  const S = new Shell(), v = (s, u, y) => place(s, u, y), dS = place(1, 0).sub(place(0, 0)), dU = place(0, 1).sub(place(0, 0)), up = new THREE.Vector3(0, 1, 0), S_ = k => dS.clone().multiplyScalar(k), U_ = k => dU.clone().multiplyScalar(k), Y_ = k => up.clone().multiplyScalar(k);
  for (const [a, b, w, h] of ROOMS) {
    S.rect(v(a, -w, 0), U_(2 * w), S_(b - a), 1); S.rect(v(a, -w, h), U_(2 * w), S_(b - a), 2);
    for (const e of [-1, 1]) S.rect(v(a, e * w, 0), S_(b - a), Y_(h), 0);
    for (const [s, d] of [[a, DOORS.find(q => q[1] === a)], [b, DOORS.find(q => q[0] === b)]]) { if (!d) { S.rect(v(s, -w, 0), U_(2 * w), Y_(h), 0); continue; } const [, , o, top] = d; S.rect(v(s, -w, 0), U_(w - o), Y_(h), 0); S.rect(v(s, o, 0), U_(w - o), Y_(h), 0, 0.3); S.rect(v(s, -o, top), U_(2 * o), Y_(h - top), 0, 0, top); }
  }
  for (const [a, b, o, top] of DOORS) { S.rect(v(a, -o, 0), U_(2 * o), S_(b - a), 1); S.rect(v(a, -o, top), U_(2 * o), S_(b - a), 2); for (const e of [-1, 1]) S.rect(v(a, e * o, 0), S_(b - a), Y_(top), 0); }
  return S.mesh();
}
/** daylight from the court, beyond the first doorway */
export function daylight() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 7), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 q; ${NOISE} void main(){ float y=q.y+3.5; vec3 c=mix(vec3(1.05,.86,.60),vec3(1.7,1.75,1.8),smoothstep(1.4,4.6,y+n2(q*2.)*.4)); float alpha=1.; ${OUT} }` }));
  m.position.copy(place(10.1, 0, 3.5)); m.rotation.y = heading(1, 0); return m;
}

// ---------------------------------------------------------------- the Lachish reliefs, from photographs of the slabs themselves
export async function frieze() {
  const F = await (await fetch(asset('nineveh/frieze.json'))).json(), maps = await Promise.all([0, 1, 2].map(i => loadTexture(`nineveh/frieze${i}.jpg`, 16))), g = new THREE.Group(), [a, b, w] = ROOMS[2], o = DOORS[2][2], e = 0.05, part = F.width / F.parts;
  const runs = [[2 * w, t => place(b - e, -w + t), [-1, 0]], [b - a, t => place(b - t, w - e), [0, -1]], [w - o, t => place(a + e, w - t), [1, 0]]];
  const pos = maps.map(() => []), uv = maps.map(() => []), nor = maps.map(() => []), y0 = 0.12, y1 = y0 + F.height; let from = 0; const lead = 0.3;
  for (const [len, at, n] of runs) {
    let t = from === 0 ? lead : 0; const N = place(n[0], n[1]).sub(place(0, 0)); N.y = 0;
    while (t < len - 1e-4) { const f = from + t - lead, i = Math.floor(f / part + 1e-6); if (i >= F.parts) break; const t1 = Math.min(len, t + (i + 1) * part - f), A = at(t), B = at(t1), ua = f / part - i, ub = (from + t1 - lead) / part - i; for (const [p, y, u, v] of [[A, y0, ua, 0], [B, y0, ub, 0], [B, y1, ub, 1], [A, y0, ua, 0], [B, y1, ub, 1], [A, y1, ua, 1]]) { pos[i].push(p.x, FLOOR + y, p.z); uv[i].push(u, v); nor[i].push(N.x, 0, N.z); } t = t1; }
    from += len;
  }
  maps.forEach((map, i) => {
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos[i], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor[i], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv[i], 2));
    const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { ...light, map: { value: map }, px: { value: new THREE.Vector2(1 / map.image.width, 1 / map.image.height) } }, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP,vN; varying vec2 vUv; void main(){ vP=position; vN=normal; vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vP,vN; varying vec2 vUv; uniform sampler2D map; uniform vec2 px; ${LIGHT} const vec3 W=vec3(.3,.59,.11);
        void main(){ vec3 V=uEye-vP; float d=length(V); V/=d; vec3 N=normalize(vN),T=normalize(cross(vec3(0.,1.,0.),N)); vec3 t=texture2D(map,vUv).rgb; float l=dot(t,W); vec2 e=px*2.; float gx=dot(texture2D(map,vUv+vec2(e.x,0.)).rgb,W)-dot(texture2D(map,vUv-vec2(e.x,0.)).rgb,W),gy=dot(texture2D(map,vUv+vec2(0.,e.y)).rgb,W)-dot(texture2D(map,vUv-vec2(0.,e.y)).rgb,W);
          N=normalize(N-T*gx*.28-vec3(0.,1.,0.)*gy*.28); vec3 s,a=lit(vP,N,V,22.,s); a=a/(1.+.26*dot(a,W)); vec3 blur=texture2D(map,vUv,5.).rgb; float m=dot(blur,W),k=clamp(l/max(m,.02),.15,2.2); k=pow(k,1.45); vec3 c=vec3(.62,.555,.44)*mix(k*.42,k*.62,smoothstep(.0,.3,m))*1.6; c=c*(a+vec3(.012))+s*.04; float alpha=1.; ${OUT} }` })); m.frustumCulled = false; g.add(m);
  });
  return g;
}

// ---------------------------------------------------------------- colossi in the doorways: carved in relief along the passage, with the head and chest in the round
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const cap = (x, y, [x1, y1, x2, y2, r1, r2]) => { const dx = x2 - x1, dy = y2 - y1, t = Math.min(1, Math.max(0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1))), r = r1 + (r2 - r1) * t, d = Math.hypot(x - x1 - dx * t, y - y1 - dy * t) / r; return d < 1 ? Math.sqrt(1 - d * d) * r : 0; };
const leg = (x, back, lean) => [[x, 0.48, x + lean, 0.27, 0.085, 0.05], [x + lean, 0.27, x + lean * 0.4 + (back ? 0.035 : 0), 0.06, 0.047, 0.036], [x + lean * 0.4 + (back ? 0.035 : 0) - 0.02, 0.028, x + lean * 0.4 + 0.03, 0.026, 0.045, 0.05]];
const BODY = [[0.14, 0.60, 0.42, 0.53, 0.19, 0.155], [0.42, 0.53, 0.80, 0.54, 0.155, 0.17], [0.14, 0.62, 0.09, 0.80, 0.15, 0.12], ...leg(0.10, false, -0.03), ...leg(0.27, false, 0.05), ...leg(0.42, false, -0.05), ...leg(0.72, true, -0.05), ...leg(0.88, true, 0.02), [0.93, 0.58, 0.975, 0.40, 0.028, 0.022], [0.975, 0.40, 0.955, 0.16, 0.022, 0.032]];
function flank(x, y, lion) {
  let h = 0; for (const c of BODY) h = Math.max(h, cap(x, y, c) * (c[4] > 0.1 ? 0.56 : 1.15));
  const curl = (x, y) => 0.5 + 0.5 * Math.cos(x * 210) * Math.cos(y * 210 + Math.floor(x * 33) * 3.14);
  if (h > 0 && y > 0.36 && y < 0.425 && x > 0.2 && x < 0.86) h += 0.010 * curl(x, y);           // tight curls along the belly
  if (x < 0.2 && y > 0.40 && y < 0.8) h += 0.011 * curl(x, y);
  if (!lion) { // the wing sweeps up and back from the shoulder in three tiers
    const u = (x - 0.10) / 0.88, lo = 0.60 + 0.24 * u ** 1.3, hi = 0.80 + 0.19 * Math.sqrt(Math.max(0, u)); const v = (y - lo) / (hi - lo);
    if (u > 0 && u < 1 && v > 0 && v < 1) { let f; if (u < 0.30) { const a = u * 30, b = v * 9 + (Math.floor(a) % 2) * 0.5; f = 0.4 + 0.6 * Math.sqrt(Math.max(0, 1 - ((a % 1) - 0.1) ** 2)) * (1 - Math.abs((b % 1) - 0.5) * 0.9); } else { const n = u < 0.58 ? 10 : 8, w = (v * n) % 1; f = (0.45 + 0.55 * (1 - Math.abs(w - 0.45) * 1.9)) * (u < 0.58 ? 1 : 0.86); f *= Math.abs(w - 0.45) < 0.04 ? 0.8 : 1; if (Math.abs(u - 0.58) < 0.012 || Math.abs(u - 0.30) < 0.010) f = 0.35; } h = Math.max(h, 0.095 + 0.035 * f) * 1; h *= ss(0, 0.03, Math.min(v, 1 - v) * 0.5) * 0.35 + 0.65; }
  } else { const m = cap(x, y, [0.10, 0.62, 0.16, 0.86, 0.17, 0.13]); if (m > 0) h = Math.max(h, m * 0.8 + 0.016 * Math.abs(Math.sin(y * 70 + Math.sin(x * 46) * 1.7))); }
  return h;
}
function field(nx, ny, at) { const p = [], i = []; for (let b = 0; b <= ny; b++) for (let a = 0; a <= nx; a++) p.push(...at(a / nx, b / ny)); for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) { const k = b * (nx + 1) + a; i.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } return [p, i]; }
/** local space: x runs back from the front of the beast, y up, z out into the passage */
function colossusGeometry(len, high, lion) {
  const P = [], I = [], C = [], add = ([p, i], col) => { const o = P.length / 3; P.push(...p); for (const k of i) I.push(k + o); for (let k = 0; k < p.length / 3; k++) C.push(...(typeof col === 'function' ? col(p[k * 3] / len, p[k * 3 + 1] / high, p[k * 3 + 2]) : col)); };
  const pale = [0.70, 0.64, 0.53], deep = [0.46, 0.41, 0.33], K = high * 1.15, depth = 0.95;
  add(field(150, 150, (a, b) => [a * len, b * high, flank(a, b, lion) * K]), (x, y, z) => { const k = Math.min(1, z / (0.05 * K)); return pale.map((v, i) => deep[i] + (v - deep[i]) * k); });
  // the front: chest and two forelegs side by side, seen from the hall
  add(field(56, 150, (a, b) => { const z = -a * depth, x = Math.abs(a - 0.5); let h = 0.05 * Math.sqrt(Math.max(0, 1 - (x / 0.5) ** 4)); if (b > 0.36 && b < 0.80) h += 0.20 * Math.sqrt(Math.max(0, 1 - (x / 0.47) ** 2)) * ss(0.36, 0.44, b) + 0.014 * Math.cos(a * 44) * Math.cos(b * 92); for (const c of [0.27, 0.73]) { const d = Math.abs(a - c) / (b < 0.06 ? 0.19 : 0.13); if (d < 1 && b < 0.44) h = Math.max(h, 0.22 * Math.sqrt(1 - d * d)); } return [-h * (b > 0.97 ? 0 : 1) * high / 4.2, b * high * (lion ? 0.76 : 0.84), z * 1]; }).map((v, k) => k ? v.map((_, i) => v[i - i % 3 + [0, 2, 1][i % 3]]) : v), pale);
  // head
  const lathe = (pts, cx, cy, cz, sx, sz, n, col, mod) => { const p = [], i = []; pts.forEach(([r, y]) => { for (let k = 0; k <= n; k++) { const a = k / n * 6.28318, q = r * (mod ? mod(a, y) : 1); p.push(cx - Math.cos(a) * q * sx, cy + y, cz + Math.sin(a) * q * sz); } }); for (let b = 0; b < pts.length - 1; b++) for (let k = 0; k < n; k++) { const o = b * (n + 1) + k; i.push(o, o + 1, o + n + 2, o, o + n + 2, o + n + 1); } add([p, i], col); };
  const f = high / 4.2, cx = 0.10, cy = high * (lion ? 0.79 : 0.80), cz = -depth * 0.5 + 0.06;
  if (!lion) {
    const curls = (a, y) => 1 + 0.028 * Math.cos(a * 22) * Math.cos(y / f * 62), face = (a, y) => { const c = Math.cos(a), t = y / f, nose = Math.exp(-((a > 3.14159 ? a - 6.28318 : a) ** 2) / 0.012) * Math.exp(-((t - 0.20) ** 2) / 0.006) * 0.17, eye = [-0.36, 0.36].reduce((e, q) => e - 0.055 * Math.exp(-(((a > 3.14159 ? a - 6.28318 : a) - q) ** 2) / 0.03 - (t - 0.255) ** 2 / 0.0014) + 0.055 * Math.exp(-(((a > 3.14159 ? a - 6.28318 : a) - q) ** 2) / 0.012 - (t - 0.252) ** 2 / 0.0003) + 0.05 * Math.exp(-(((a > 3.14159 ? a - 6.28318 : a) - q) ** 2) / 0.05 - (t - 0.305) ** 2 / 0.0004), 0); return 1 + nose + eye * (c > 0 ? 1 : 0); };
    lathe([[0.27, -0.62], [0.29, -0.55], [0.30, -0.25], [0.29, 0], [0.28, 0.10]].map(([r, y]) => [r * f, y * f]).flatMap((v, i, a) => i < a.length - 1 ? Array.from({ length: 7 }, (_, k) => [v[0] + (a[i + 1][0] - v[0]) * k / 7, v[1] + (a[i + 1][1] - v[1]) * k / 7]) : [v]), cx - 0.06, cy, cz, 0.95, 0.85, 72, pale.map(v => v * 0.86), curls);   // squared beard, set in rows of curls
    lathe(Array.from({ length: 34 }, (_, k) => { const t = k / 33; return [(0.255 + 0.035 * Math.sin(t * 3.1)) * f * (t > 0.96 ? 0.95 : 1), (0.06 + t * 0.40) * f]; }), cx, cy, cz, 1.05, 0.92, 72, pale, face);
    for (const q of [-1, 1]) lathe(Array.from({ length: 16 }, (_, k) => { const t = k / 15; return [0.15 * Math.sin(0.35 + t * 2.5) * f, (-0.10 + t * 0.44) * f]; }), cx + 0.17, cy, cz + q * 0.27 * f, 1, 0.9, 30, pale.map(v => v * 0.84), curls);   // hair, bunched at the shoulders
    lathe([[0.285, 0.42], [0.30, 0.44], [0.30, 0.50], [0.27, 0.51], [0.27, 0.74], [0.285, 0.75], [0.30, 0.88], [0.27, 0.885], [0, 0.89]].map(([r, y]) => [r * f, y * f]), cx + 0.02, cy, cz, 1, 0.95, 60, pale, (a, y) => 1 + (y > 0.74 * f ? 0.035 * Math.abs(Math.cos(a * 15)) : 0));  // tall crown topped with feathers
    for (const e of [0.53, 0.60, 0.67]) for (const q of [-1, 1]) { const p = [], i = []; for (let k = 0; k <= 14; k++) { const t = k / 14, a = q * (1.75 - t * 1.62), r = (0.283 + 0.02 * Math.sin(t * 3.14)) * f, w = (0.030 * (1 - t * 0.72)) * f, y = (e - 0.05 + 0.055 * t * t) * f; for (let m = 0; m < 7; m++) { const b = m / 6 * 6.28318; p.push(cx + 0.02 - Math.cos(a) * (r + Math.cos(b) * w), cy + y + Math.sin(b) * w, cz + Math.sin(a) * (r + Math.cos(b) * w) * 0.95); } if (k) for (let m = 0; m < 6; m++) { const o = (k - 1) * 7 + m; i.push(o, o + 1, o + 8, o, o + 8, o + 7); } } add([p, i], pale.map(v => v * 0.95)); }   // three pairs of horns mark it as divine
  } else {
    lathe(Array.from({ length: 22 }, (_, k) => { const t = k / 21; return [0.46 * Math.sin(0.25 + t * 2.75) * f, (-0.62 + t * 1.02) * f]; }), cx + 0.16, cy, cz, 0.9, 1, 60, pale.map(v => v * 0.88), (a, y) => 1 + 0.045 * Math.abs(Math.sin(a * 11 + y / f * 16)));
    const ball = (x, y, z, a, b, c, col) => lathe(Array.from({ length: 13 }, (_, k) => { const t = k / 12 * 3.14159; return [Math.sin(t), -Math.cos(t) * b * f]; }), x, y, z, a * f, c * f, 26, col);
    ball(cx - 0.12 * f, cy - 0.02 * f, cz, 0.27, 0.29, 0.29, pale); ball(cx - 0.34 * f, cy - 0.06 * f, cz, 0.20, 0.12, 0.18, pale); ball(cx - 0.30 * f, cy - 0.25 * f, cz, 0.17, 0.07, 0.15, pale); ball(cx - 0.33 * f, cy - 0.165 * f, cz, 0.15, 0.06, 0.13, [0.05, 0.03, 0.02]); for (const q of [-1, 1]) { ball(cx - 0.27 * f, cy + 0.10 * f, cz + q * 0.15 * f, 0.09, 0.05, 0.07, deep); ball(cx + 0.02, cy + 0.25 * f, cz + q * 0.25 * f, 0.05, 0.09, 0.08, pale); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function colossi() {
  const out = new THREE.Group(), mat = propMaterial();
  for (const [k, lion, jut] of [[1, false, 0.45], [2, true, 0.25]]) { const [a, b, w, top] = DOORS[k], len = b - a + jut, g = colossusGeometry(len, lion ? 2.9 : top * 0.86, lion);
    for (const e of [-1, 1]) { const m = new THREE.Mesh(g, mat), X = place(1, 0).sub(place(0, 0)), Z = place(0, -e).sub(place(0, 0)); X.y = Z.y = 0; m.matrixAutoUpdate = false; m.matrix.makeBasis(X, new THREE.Vector3(0, 1, 0), Z).setPosition(place(a - jut, e * (w + 0.02), 0)); m.frustumCulled = false; out.add(m); } }
  return out;
}
