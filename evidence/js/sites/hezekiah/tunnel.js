// The tunnel under the City of David, shared by both periods: its course, the rock, the water, and the lamplight.
//
// Metres; +x east, +y up, +z SOUTH; origin 35.2358 E, 31.7722 N, on the ridge above the tunnel. "s" is the distance walked from the Gihon Spring.
// Sources: [S] sourced  [P] judged from photographs taken in the tunnel  [C] conjectural
//   course: traced from Warren and Conder's survey (1884, public domain) and fitted to the two ends in OpenStreetMap [S]; good to a few metres.
//   length: the trace gives about 523 m, the measured length is 533 m (Gill 1996).  width about 0.6 m; ceiling from about 1.45 m to about 5 m [S].
// Nothing in here is lit by the sun. All of it uses its own light: a few lamps near the walker, and a lamp in the walker's hand.
import * as THREE from 'three';

const TRACE = [[300, 60], [290, 59], [275, 55], [262, 50], [240, 44], [222, 47], [208, 54], [197, 64], [194, 78], [195, 89], [200, 95], [210, 108], [222, 122], [234, 137], [242, 152], [245, 168], [243, 180], [235, 189], [231, 200], [225, 208], [219, 212], [220, 219], [227, 221], [231, 226], [232, 235], [230, 245], [225, 260], [222, 280], [223, 300], [230, 320], [238, 335], [239, 350], [232, 365], [222, 382], [210, 400], [200, 408], [188, 411], [176, 408], [160, 399], [148, 391], [130, 381], [110, 374], [95, 379], [75, 390], [62, 400], [55, 412], [54, 418]];
const FROM = [97.4, -115.1], TO = [-113.1, 145.5];         // the spring and the Siloam end, in this site's coordinates
const FLOOR = -36.9, WATER = 0.34, STEP = 0.25, RING = 56;  // floor about 636 m above the sea [S]; knee-deep water [P]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const table = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return mix(pts[i - 1][1], pts[i][1], smooth(pts[i - 1][0], pts[i][0], x)); return pts.at(-1)[1]; };
const NT = (() => { let a = 77; return Float32Array.from({ length: 65536 }, () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }); })();
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), A = i & 255, B = (i + 1) & 255, C = (j & 255) << 8, E = ((j + 1) & 255) << 8; return mix(mix(NT[A + C], NT[B + C], u), mix(NT[A + E], NT[B + E], u), v); }

// ---------------------------------------------------------------- the course
export const path = (() => {
  const a = TRACE[0], b = TRACE.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, ex = TO[0] - FROM[0], ey = TO[1] - FROM[1], c = (ex * dx + ey * dy) / q, d = (ey * dx - ex * dy) / q;
  const world = ([x, y]) => new THREE.Vector3(FROM[0] + (x - a[0]) * c - (y - a[1]) * d, 0, FROM[1] + (x - a[0]) * d + (y - a[1]) * c);
  const curve = new THREE.CatmullRomCurve3(TRACE.map(world), false, 'centripetal'); curve.arcLengthDivisions = 4000; const length = curve.getLength(), n = Math.round(length / STEP), P = [], T = [];
  for (let i = 0; i <= n; i++) P.push(curve.getPointAt(i / n));
  for (let i = 0; i <= n; i++) { const p = P[Math.max(0, i - 2)], r = P[Math.min(n, i + 2)]; T.push(r.clone().sub(p).normalize()); }
  const at = (list, s) => { const f = clamp(s / length) * n, i = Math.min(n - 1, Math.floor(f)); return list[i].clone().lerp(list[i + 1], f - i); };
  let meet = 0, best = 1e9; const j = world([230, 221]); P.forEach((p, i) => { const e = p.distanceTo(j); if (e < best) { best = e; meet = i / n * length; } });
  const near = (x, z) => { let b = 0, m = 1e9; for (let i = 0; i <= n; i++) { const e = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (e < m) { m = e; b = i; } } return b / n * length; };
  return { length, n, P, T, meet, near, point: s => at(P, s), dir: s => at(T, s).normalize(), yaw: s => { const t = at(T, s); return Math.atan2(t.x, -t.z) * 180 / Math.PI; } };
})();
const L = path.length, M = path.meet;
export const FIND_S = L - 6;                                // the inscription was about 19 feet (6 m) in from the Siloam end [S]

/** height of the ceiling: low in the middle, rising to about 5 m at the Siloam end [S]; the values between are read from photographs [P] */
export const ceiling = s => table([[0, 2.3], [14, 1.95], [120, 1.9], [M - 50, 1.6], [M - 8, 1.78], [M + 8, 1.78], [M + 60, 1.55], [L - 130, 1.9], [L - 60, 2.8], [L - 10, 4.7], [L, 4.9]], s) + (noise(s * 0.4, 3) - 0.5) * 0.14;
/** half the width, on one side: -1 left, +1 right of someone walking from the spring */
function half(s, side) {
  let w = 0.33 + (noise(s * 0.16, side * 9 + 20) - 0.5) * 0.09; w += 0.55 * smooth(5, 0, s);                 // the spring end opens into the chamber
  w += (side === SIDE ? 0.12 : 0.24) * smooth(1.9, 0.7, Math.abs(s - FIND_S));                              // [C] a little more room before the inscription
  w += 0.10 * smooth(2.6, 0.8, Math.abs(s - M));                                                            // [C] room to swing where the crews met
  for (const [at, sd, d, r] of [[M + 5.2, 1, 1.5, 0.55], [M + 7.6, -1, 1.0, 0.5]]) if (sd === side) w += d * smooth(r + 0.22, r - 0.1, Math.abs(s - at));   // cuts that lead nowhere [S: shown on the 1884 survey]; depth [C]
  return w;
}
const right = s => { const t = path.dir(s); return new THREE.Vector3(-t.z, 0, t.x); };
export const SIDE = right(L - 6).x > 0 ? 1 : -1;            // the inscription's wall is the eastern one [S]
export const eye = s => Math.min(1.58, ceiling(s) - 0.2);
/** where a walker's eye is */
export const stand = (s, turn = 0, pitch = -4) => { const p = path.point(s); return { s, inside: true, x: p.x, y: FLOOR + eye(s), z: p.z, yaw: path.yaw(s) + turn, pitch }; };
export const place = (s, side, y) => { const p = path.point(s), r = right(s); return new THREE.Vector3(p.x + r.x * side, FLOOR + y, p.z + r.z * side); };
export { right, half, FLOOR, WATER };

// ---------------------------------------------------------------- light
export const LAMPS = 7;
export const light = { uL: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -999, 0, 0)) }, uLC: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uEye: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(0, 0, -1) }, uHand: { value: new THREE.Vector4(1, 1, 1, 1) }, uBeam: { value: 0 }, uTime: { value: 0 }, uAge: { value: 0 } };
export const LIGHT = `uniform vec4 uL[${LAMPS}]; uniform vec3 uLC[${LAMPS}],uEye,uDir; uniform vec4 uHand; uniform float uBeam,uTime,uAge;
  vec3 lit(vec3 p,vec3 n,vec3 v,float gloss,out vec3 shine){ vec3 c=vec3(0.); shine=vec3(0.);
    for(int i=0;i<${LAMPS};i++){ vec3 l=uL[i].xyz-p; float d=length(l); if(d>uL[i].w) continue; l/=d; float a=1.-d/uL[i].w; a*=a/(.22+d*d); c+=uLC[i]*a*(.10+.90*max(dot(n,l),0.)); shine+=uLC[i]*a*pow(max(dot(n,normalize(l+v)),0.),gloss); }
    // the light the walker carries: a torch beam today, an oil lamp then
    vec3 h=uEye+vec3(0.,-.28,0.)+uDir*.10-p; float d=length(h); h/=d; float cone=mix(1.,.10+smoothstep(.55,.97,dot(-h,normalize(uDir+vec3(0.,.06,0.)))),uBeam); float a=uHand.w*cone/(.35+d*mix(1.,.55,uBeam)+d*d*mix(.55,.11,uBeam)); c+=uHand.rgb*a*(.18+.82*max(dot(n,h),0.)); shine+=uHand.rgb*a*pow(max(dot(n,normalize(h+v)),0.),gloss);
    return c; }`;
export const OUT = `gl_FragColor=vec4(c,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
export const NOISE = `float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;

/** rock with a grain: aRock = (distance along the tunnel, distance round the wall, which crew cut it, smoothness) */
export function rockMaterial() {
  return new THREE.ShaderMaterial({ uniforms: light, vertexShader: 'attribute vec4 aRock; varying vec4 vR; varying vec3 vP,vN,vT; attribute vec3 aAlong; void main(){ vR=aRock; vP=position; vN=normal; vT=aAlong; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec4 vR; varying vec3 vP,vN,vT; ${LIGHT} ${NOISE}
      // height of the surface: long folds down the wall, and pick strokes that slant one way for one crew and the other way for the other
      float relief(vec2 q){ float k=vR.z; vec2 r=mat2(.82,-.57*k,.57*k,.82)*q; float cut=n2(vec2(r.x*7.,r.y*46.)+n2(q*3.)*2.)*.60+n2(vec2(r.x*13.,r.y*88.)+7.)*.32;
        float fold=n2(vec2(q.x*9.+n2(q*2.5)*2.4,q.y*1.3))*1.15+n2(vec2(q.x*24.+n2(q*4.)*3.,q.y*2.6+5.))*.55; float grain=n2(q*70.)*.13+n2(q*190.)*.05;
        return mix(cut*1.05+fold*.45,cut*.42+fold*1.15,uAge)*(1.-vR.w)+grain; }
      void main(){ vec3 V=uEye-vP; float d=length(V); V/=d; vec3 N=normalize(vN),T=normalize(vT-N*dot(vT,N)),B=cross(N,T); float y=vP.y-(${FLOOR.toFixed(2)}); vec2 q=y<.045&&N.y>.6?vP.xz:vR.xy; float e=.004+d*.0012,h=relief(q),k=.021*(1.-smoothstep(5.,16.,d))/e; N=normalize(N-T*(relief(q+vec2(e,0.))-h)*k-B*(relief(q+vec2(0.,e))-h)*k);
        float big=n2(q*vec2(.7,.9)),mid=n2(q*vec2(2.6,1.4)+9.),fine=n2(q*vec2(31.,17.));
        vec3 fresh=mix(vec3(.62,.53,.40),vec3(.78,.72,.60),big); fresh=mix(fresh,vec3(.52,.37,.22),smoothstep(.62,.9,mid)*.6);
        vec3 old=mix(vec3(.50,.36,.20),vec3(.64,.55,.42),smoothstep(.25,.75,big)); old=mix(old,vec3(.33,.19,.09),smoothstep(.48,.85,mid)*.75); old=mix(old,vec3(.68,.63,.54),smoothstep(.70,.92,n2(q*vec2(3.1,.8)+40.))*.6);
        vec3 c=mix(fresh,old,uAge)*(.78+.34*fine)*(.55+.62*smoothstep(.45,1.5,h)); float wet=uAge*(1.-smoothstep(.02,.34,y-${WATER.toFixed(2)}+(mid-.5)*.25)); c*=mix(1.,.52,wet); c=mix(c,c*vec3(.86,.98,.74),wet*.5);
        vec3 s,a=lit(vP,N,V,26.,s); float under=uAge*step(y,${WATER.toFixed(2)}); c=c*a+s*(.05+.30*uAge*(.35+wet));
        if(under>0.){ float w=n2(q*vec2(7.,9.)+vec2(-uTime*1.1,uTime*.3)),x=n2(q*vec2(9.,7.)+vec2(-uTime*.8,-uTime*.35)+20.); float ca=pow(1.-abs(w-x),9.); c*=(.60+.95*ca)*vec3(.76,.92,.78); }
        float alpha=1.; ${OUT} }` });
}
const IN = '#include <common>\n';
/** plain painted things: people, lamps, baskets, stones. Vertex colours, the same lamps. */
export function propMaterial({ head = '', body = 'vec3 p=position,n=normal;', instanced = false, map = null, colour = 'color', fragHead = '', grain = '' } = {}) {
  const inst = instanced ? 'p=(instanceMatrix*vec4(p,1.)).xyz; n=mat3(instanceMatrix)*n;' + (colour === 'color' ? ' tint=instanceColor;' : '') : '';
  return new THREE.ShaderMaterial({ uniforms: { ...light, map: { value: map } }, vertexColors: true, side: THREE.DoubleSide, vertexShader: `${IN} ${head} varying vec3 vP,vN,vC; varying vec2 vUv; void main(){ ${body} vec3 tint=vec3(1.); ${inst} vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=mat3(modelMatrix)*n; vUv=uv; vC=${map ? 'vec3(1.)' : colour}*tint; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vP,vN,vC; varying vec2 vUv; uniform sampler2D map; ${fragHead} ${LIGHT} void main(){ vec3 V=normalize(uEye-vP),N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 s,a=lit(vP,N,V,18.,s); vec3 c=vC${map ? '*texture2D(map,vUv).rgb*1.35' : ''}; ${grain} c=c*a+s*.05; float alpha=1.; ${OUT} }` });
}

// ---------------------------------------------------------------- the rock-cut passage
/** rings of wall from a to b. plug: cut the passage off at that s with a broken face, leaving a ragged hole to look through */
export function passage(material, { a = 0, b = L, today = true } = {}) {
  const i0 = Math.round(a / STEP), i1 = Math.round(b / STEP), R = i1 - i0 + 1, pos = new Float32Array(R * (RING + 1) * 3), rock = new Float32Array(R * (RING + 1) * 4), al = new Float32Array(R * (RING + 1) * 3), idx = [];
  for (let r = 0, k = 0; r < R; r++) {
    const s = (i0 + r) * STEP, p = path.P[i0 + r], t = path.T[i0 + r], h = ceiling(s), wl = half(s, -1), wr = half(s, 1); let run = 0, px = 0, py = 0;
    for (let j = 0; j <= RING; j++, k++) {
      const [u, y] = section(j / RING, s, h, wl, wr), x = u; if (j) run += Math.hypot(x - px, y - py); px = x; py = y;
      pos.set([p.x - t.z * x, FLOOR + y, p.z + t.x * x], k * 3); al.set([t.x, 0, t.z], k * 3); rock.set([s, run, s < M ? 1 : -1, flat(s, u, y)], k * 4);
      if (r && j) idx.push(k - RING - 2, k, k - RING - 1, k - RING - 2, k - 1, k);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRock', new THREE.BufferAttribute(rock, 4)); g.setAttribute('aAlong', new THREE.BufferAttribute(al, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the ring closes on itself: share the normals along the seam
  const n = g.attributes.normal; for (let r = 0; r < R; r++) { const f = r * (RING + 1), e = f + RING, v = [0, 1, 2].map(c => n.array[f * 3 + c] + n.array[e * 3 + c]), l = Math.hypot(...v) || 1; for (const o of [f, e]) n.setXYZ(o, v[0] / l, v[1] / l, v[2] / l); }
  const m = new THREE.Mesh(g, material); m.frustumCulled = false;
  m.userData.window = s => { const c = clamp(Math.round((s - a) / STEP), 0, R - 1), lo = Math.max(0, c - 190), hi = Math.min(R - 1, c + 190); g.setDrawRange(lo * RING * 6, (hi - lo) * RING * 6); }; return m;
}
const flat = (s, u, y) => Math.sign(u) === SIDE ? smooth(0.62, 0.40, Math.abs(s - FIND_S)) * smooth(0.45, 0.62, y) * smooth(1.52, 1.38, y) : 0;   // the wall was smoothed for the inscription [S]
/** outline of the passage: f from 0 to 1 runs from the middle of the floor, up the left wall, over the ceiling and down the right */
function section(f, s, h, wl, wr) {
  const sd = f < 0.5 ? -1 : 1, w = sd < 0 ? wl : wr, g = f < 0.5 ? f * 2 : 2 - f * 2, ry = Math.min(0.36, h * 0.21), rx = Math.min(w * 0.8, 0.30); let x, y;   // floor, upright wall, rounded shoulder, ceiling
  if (g < 0.16) { x = w * g / 0.16; y = 0.05 * (g / 0.16) ** 6; } else if (g < 0.62) { x = w; y = mix(0.05, h - ry, (g - 0.16) / 0.46); } else if (g < 0.9) { const a = (g - 0.62) / 0.28 * Math.PI / 2; x = w - rx + rx * Math.cos(a); y = h - ry + ry * Math.sin(a); } else { x = (w - rx) * (1 - g) / 0.1; y = h; }
  const top = smooth(0.62, 0.95, g), v = sd * y + 9, u = sd * x, F = flat(s, u, y), low = smooth(0, 0.16, g);
  const bump = ((noise(s * 1.7 + 31, v * 0.75 + 60) - 0.5) * 0.12 + (noise(s * 4.6, v * 1.5 + 20) - 0.5) * 0.055 + (noise(s * 0.7, v * 2.4 + 90) - 0.5) * 0.05) * (1 - F), roof = (noise(s * 1.9 + 7, u * 3 + 33) - 0.5) * 0.13;
  x += bump * (1 - top) * low; y += roof * top + (noise(s * 3, u * 5 + 12) - 0.5) * 0.05 * (1 - low); return [sd * x, y];
}
/** how far the wall really is from the middle at a given height */
export function wallAt(s, side, y) { const h = ceiling(s), wl = half(s, -1), wr = half(s, 1); let b = 9, w = 0.3; for (let k = 8; k < 32; k++) { const [x, q] = section(side < 0 ? k / 100 : 1 - k / 100, s, h, wl, wr); if (Math.abs(q - y) < b) { b = Math.abs(q - y); w = Math.abs(x); } } return w; }
/** a wall of rock across the passage with a ragged hole through it: outer edge follows the passage, face looks along `dir` */
export function plug(material, s, dir, hole) {
  const h = ceiling(s), wl = half(s, -1), wr = half(s, 1), p = path.point(s), t = path.dir(s), K = 9, pos = [], rock = [], al = [], idx = [];
  for (let k = 0; k <= K; k++) for (let j = 0; j <= RING; j++) {
    const a = section(j / RING, s, h, wl, wr), q = Math.atan2(a[1] - hole.y, a[0] - hole.x), hr = hole.r * (1 + (noise(q * 1.7 + 9 + (q > 3 ? 0 : 0), 4) - 0.5) * 0.9), f = k / K, hx = hole.x + Math.cos(q) * hr, hy = hole.y + Math.sin(q) * hr * 1.2;
    const u = mix(a[0] * 1.06, hx, Math.min(1, f / 0.86)), y = mix(a[1], hy, Math.min(1, f / 0.86)), out = f <= 0.86 ? (noise(u * 4 + 50, y * 4 + dir * 9) - 0.5) * 0.30 - 0.10 * f : -0.10 - 0.34 * (f - 0.86) / 0.14;
    pos.push(p.x - t.z * u + t.x * out * dir, FLOOR + y, p.z + t.x * u + t.z * out * dir); rock.push(s + y * 0.9, u + 3, dir, 0); al.push(0, 1, 0); if (k && j) { const c = k * (RING + 1) + j, q4 = [c - RING - 2, c - RING - 1, c, c - RING - 2, c, c - 1]; idx.push(...(dir > 0 ? [q4[0], q4[2], q4[1], q4[3], q4[5], q4[4]] : q4)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRock', new THREE.Float32BufferAttribute(rock, 4)); g.setAttribute('aAlong', new THREE.Float32BufferAttribute(al, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = material.clone(); m.uniforms = light; m.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}
/** closed rock at the spring; daylight at the Siloam end */
export function ends(material) {
  const out = [], s = 0.05, h = ceiling(s), wl = half(s, -1), wr = half(s, 1), p = path.point(0), t = path.dir(0), sh = plug(material, 0.3, 1, { x: 0, y: 1, r: 0.001 }); out.push(sh);
  const e = path.point(L), q = path.dir(L), m = new THREE.Mesh(new THREE.PlaneGeometry(3, 6), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 q; ${NOISE} void main(){ float y=q.y+3.; vec3 c=mix(vec3(.95,.80,.55),vec3(1.9,1.85,1.7),smoothstep(.3,3.2,y+n2(q*3.)*.5)); c*=mix(.55,1.,smoothstep(.0,.9,y)); float alpha=1.; ${OUT} }` }));
  m.position.set(e.x, FLOOR + 3, e.z); m.rotation.y = Math.atan2(-q.x, -q.z); out.push(m); return out;
}
/** running water, knee-deep, flowing toward the Siloam end */
export function water() {
  const pos = [], rock = [], idx = []; for (let i = 0; i <= path.n; i += 2) { const s = i * STEP, p = path.P[i], t = path.T[i], wl = half(s, -1) + 0.12, wr = half(s, 1) + 0.12; for (const [u, c] of [[-wl, -1], [0, 0], [wr, 1]]) { pos.push(p.x - t.z * u, FLOOR + WATER, p.z + t.x * u); rock.push(s, u, t.x, t.z); } if (i) { const k = i / 2 * 3; for (const j of [0, 1]) idx.push(k - 3 + j, k - 2 + j, k + 1 + j, k - 3 + j, k + 1 + j, k + j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRock', new THREE.Float32BufferAttribute(rock, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: light, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 aRock; varying vec4 vR; varying vec3 vP; void main(){ vR=aRock; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec4 vR; varying vec3 vP; ${LIGHT} ${NOISE}
      float wave(vec2 q){ float t=uTime; return n2(q*vec2(5.,8.)+vec2(-t*2.1,t*.5))*.5+n2(q*vec2(11.,15.)+vec2(-t*3.0,-t*.9)+7.)*.3+n2(q*vec2(27.,31.)+vec2(-t*4.6,t*1.3))*.14; }
      void main(){ vec3 V=uEye-vP; float d=length(V); V/=d; vec2 q=vR.xy; float e=.012+d*.002,h=wave(q),k=.034/e*(1.-smoothstep(7.,22.,d)*.7); float a=(wave(q+vec2(e,0.))-h)*k,b=(wave(q+vec2(0.,e))-h)*k; vec3 T=vec3(vR.z,0.,vR.w),R=vec3(-vR.w,0.,vR.z); vec3 N=normalize(vec3(0.,1.,0.)-T*a-R*b);
        vec3 s,l=lit(vP,N,V,150.,s); float f=.03+.97*pow(1.-max(dot(N,V),0.),4.); vec3 r=reflect(-V,N); vec3 g,w=lit(vP+r*.9,-r,V,2.,g);   // a rough stand-in for the walls mirrored in the surface
        vec3 c=vec3(.040,.062,.042)*l+w*vec3(.55,.45,.30)*f*.8+s*1.5; float alpha=clamp(.30+f*.65+dot(s,vec3(.3)),0.,.96); ${OUT} }` })); m.renderOrder = 2; m.frustumCulled = false; return m;
}
/** flames and glows: soft dots that always face the viewer. list: {p, size, color, seed} */
export function flames(list) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.instanceCount = n;
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => [f.p.x, f.p.y, f.p.z, f.size])), 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(list.map((_, i) => i * 2.7)), 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: light, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aP; attribute float aS; varying vec2 q; varying float vS; void main(){ q=position.xy*2.; vS=aS; vec4 c=viewMatrix*vec4(aP.xyz,1.); c.xy+=position.xy*aP.w*10.; gl_Position=projectionMatrix*c; }',
    fragmentShader: `varying vec2 q; varying float vS; uniform float uTime; ${NOISE} void main(){ vec2 p=q*5.; float t=uTime*5.+vS*9.; p.x+=(n2(vec2(t*.7,p.y*1.3-t))-.5)*.35*max(p.y+.3,0.); float y=p.y*.62+.12,w=.42*(1.-smoothstep(-.2,1.15,y))+.02; float f=smoothstep(w,w*.35,abs(p.x))*smoothstep(-.55,-.2,p.y)*smoothstep(1.9,.4,p.y); vec3 c=mix(vec3(1.6,.62,.10),vec3(2.4,1.9,1.0),f)*f*1.3; float r=length(q); c+=vec3(1.,.48,.13)*(exp(-r*r*7.)*.17+exp(-r*r*34.)*.25)*smoothstep(1.,.7,r)*(.9+.1*sin(t)); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 5; return m;
}
/** choose the lamps nearest the walker and let them flicker. lamps: {p, s, color:[r,g,b], reach, steady} */
export function useLamps(lamps, s, t) {
  const near = lamps.map(l => [Math.abs(l.s - s), l]).sort((a, b) => a[0] - b[0]).slice(0, LAMPS);
  for (let i = 0; i < LAMPS; i++) { const l = near[i]?.[1]; if (!l) { light.uL.value[i].w = 0; continue; } const f = l.steady ? 1 : 0.86 + 0.14 * Math.sin(t * 9.1 + l.s * 5) * Math.sin(t * 5.3 + l.s) + 0.05 * Math.sin(t * 23 + l.s); light.uL.value[i].set(l.p.x, l.p.y, l.p.z, l.reach); light.uLC.value[i].fromArray(l.color).multiplyScalar(f); }
}
/** what the page needs in order to walk someone along the tunnel */
export const walk = { length: L, near: path.near, at: stand, yaw: path.yaw };
