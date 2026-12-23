// Caesarea: the ground round the theatre and the shore, and the sea itself. Metres; +x east, +z SOUTH; origin 34.8913 E, 32.4957 N, just behind the seats.
// [S] outlines of theatre, promontory palace, hippodrome, shore: OpenStreetMap (ODbL)    [C] all heights: the free height data are coarse here
import * as THREE from 'three';
import COAST from './coast.js';
import { smooth, mix, noise, inside } from '../corinth/kit.js';
import { R, toLine, local, into } from '../delphi/kit.js';
import { NOISE } from '../hezekiah/tunnel.js';
import { loadTexture, breathe } from '../../earth.js';
export * from '../delphi/kit.js';
export { inside };
export const SEA = -11.54;                                           // the sea, against the ground at the origin
export const T = { x: -24, z: -41, y: -3.2, up: 0.284, ry: Math.atan2(-0.96, -0.28), r0: 13, rows: 29, tread: 0.86, rise: 0.42, gap: 15, half: 92, drop: 17, step: 1.5 };   // the theatre; u runs along the stage to the south, v toward the sea
export const POOL = { x: -153, z: -150, u: 35, v: 18, ry: -0.355 };
export const HIP = { x: -66, z: -318, u: 262, v: 46, ry: Math.atan2(0.984, 0.18) };                                                                                          // u runs north
const LAND = [...COAST, [3000, COAST.at(-1)[1]], [3000, COAST[0][1]]];
/** metres from the water: above 0 on land */
export const shore = (x, z) => { const d = toLine(COAST, x, z)[0]; return inside(LAND, x, z) ? d : -d; };
const box = (o, x, z, g = 0) => { const [u, v] = into(o, x, z); return Math.hypot(Math.max(0, Math.abs(u) - o.u / 2 - g), Math.max(0, Math.abs(v) - o.v / 2 - g)); };
export function land(ground) {
  const lumps = (x, z) => (noise(x * 0.06 + 3, z * 0.06 + 8) - 0.5) * 0.9 + (noise(x * 0.4 + 2, z * 0.4) - 0.5) * 0.16, hip = SEA + 5.2;
  const stage = { ...at(0, 17), u: 64, v: 34, ry: T.ry }; function at(u, v) { const [x, z] = local(T, u, v); return { x, z }; }
  const height = (x, z) => {
    const d = shore(x, z), rim = Math.hypot(x, z); if (d < 0) return SEA - Math.min(3.5, 0.15 - d * 0.07);
    let h = ground(x, z); if (rim > R - 2) return h; h = Math.max(h, SEA + 0.25 + Math.min(1.4, d * 0.10)) + lumps(x, z) * smooth(2, 25, d) * smooth(R, R - 60, rim);
    const p = Math.hypot(x - POOL.x - 4, z - POOL.z - 2); h = mix(h, SEA + 1.5 + noise(x * 0.35, z * 0.35) * 0.5, smooth(48, 30, p) * smooth(1, 6, d)); if (box(POOL, x, z, 1.5) === 0) h = SEA - 1.6;                     // the rock shelf and the pool cut in it
    h = mix(h, hip, smooth(20, 3, box(HIP, x, z)) * smooth(2, 12, d));
    const r = Math.hypot(x - T.x, z - T.z); h = mix(h, T.y - 0.12, Math.max(smooth(58, 46, r) * 0.999, smooth(9, 1, box(stage, x, z)))); return h; };
  return { height, hip, stage };
}
/** the sea inside the hand-made ground. It takes on the terrain picture toward the rim, where the plain picture carries on */
export async function sea(L, meta) {
  const S = 300, N = 170, p = [], a = [], uv = [], ix = [], lv = meta.levels.at(-1), q = lv.rect, D = Math.PI / 180, mx = lon => (lon + 180) / 360, my = lat => (1 - Math.asinh(Math.tan(lat * D)) / Math.PI) / 2;
  for (let j = 0; j < N; j++) { if (j % 12 === 0) await breathe(); const r = (R + 2) * j / (N - 1); for (let i = 0; i < S; i++) { const t = i / S * 6.28318531, x = Math.cos(t) * r, z = Math.sin(t) * r; p.push(x, SEA + 0.03, z); a.push(box(POOL, x, z, 1.2) === 0 ? -16 : x < 60 ? shore(x, z) : 99); uv.push((mx(meta.lon + x / (6371000 * Math.cos(meta.lat * D)) / D) - q[0]) / (q[2] - q[0]), 1 - (my(meta.lat - z / 6371000 / D) - q[1]) / (q[3] - q[1])); if (j) { const e = (i + 1) % S, k = j * S, m = k - S; ix.push(m + i, k + e, k + i, m + i, m + e, k + e); } } }
  const g = new THREE.BufferGeometry(), keep = []; for (let i = 0; i < ix.length; i += 3) if (Math.min(a[ix[i]], a[ix[i + 1]], a[ix[i + 2]]) < 26) keep.push(ix[i], ix[i + 2], ix[i + 1]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(a, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(keep);
  const time = { value: 0 }, m = new THREE.MeshStandardMaterial({ map: await loadTexture(lv.img, 8), roughness: 0.22, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; varying float vS; varying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS; vG=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vS; varying vec3 vG; uniform float uT; ${NOISE}
      float wv(vec2 p){ return n2(p*vec2(.11,.05)+vec2(uT*.10,0.))*1.5+n2(p*vec2(.42,.22)+vec2(uT*.32,uT*.05))*.55+n2(p*1.5+vec2(uT*.5,-uT*.3))*.14; }`)
      .replace('#include <normal_fragment_maps>', `{ float far=length(vViewPosition), e=max(.12,far*.004), k=1.-smoothstep(60.,700.,far)*.85; vec2 g=vec2(wv(vG.xz+vec2(e,0.))-wv(vG.xz-vec2(e,0.)),wv(vG.xz+vec2(0.,e))-wv(vG.xz-vec2(0.,e)))/(2.*e); normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x*k,1.,-g.y*k)),0.)).xyz); }`)
      .replace('#include <opaque_fragment>', `{ float dep=max(0.,-vS), far=length(vViewPosition); vec3 V=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normal,V),0.,1.),4.); vec3 deep=mix(vec3(.10,.30,.31),vec3(.018,.085,.135),smoothstep(3.,70.,dep)); deep=mix(vec3(.30,.36,.28),deep,smoothstep(0.,7.,dep)); vec3 c=deep*.95+vec3(.42,.55,.68)*fr*.75+outgoingLight*.10;
        float sw=n2(vG.xz*.16+uT*.05)*6.; float run=dep+sw; float line=smoothstep(.80,1.,sin(run*.55+uT*.55))*smoothstep(15.,2.,dep)*smoothstep(.45,.75,n2(vG.xz*.55+uT*.12)); float edge=smoothstep(2.6,.2,dep+sin(uT*.7+sw)*.7); float foam=clamp(line*.45+edge*.6,0.,1.)*(.55+.45*n2(vG.xz*2.6+uT*.4)); c=mix(c,vec3(.80,.84,.82),foam);
        float k=max(smoothstep(500.,2200.,far),smoothstep(${(R - 130).toFixed(1)},${(R - 6).toFixed(1)},length(vG.xz))); outgoingLight=mix(c,texture2D(map,vMapUv).rgb,k); outgoingLight=mix(outgoingLight,vec3(.55,.66,.78),1.-exp(-far/120000.)); }
      #include <opaque_fragment>`); };
  const o = new THREE.Mesh(g, m); o.name = 'sea'; o.frustumCulled = false; o.receiveShadow = false; return { mesh: o, tick: t => { time.value = t; } };
}
