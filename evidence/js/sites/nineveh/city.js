// Nineveh from above, about 700-690 BCE.
//
// [S] sourced: line of the walls and most gates, the wall of mud brick about 25 m high and 15 m thick with a lower stone wall and a ditch outside it, the plaza and royal road,
//     which part of town was which, the citadel's outline, the places of the Ishtar and Nabu temples and the palace (plan.js; Politopoulos 2020 ch. 6 with earlier work);
//     the palace's rooms and courts (Layard 1853); battlements, towers and columns standing on lions (relief BM 124938); band of glazed brick, bronze lions, bulls (Sennacherib's own texts, RINAP 3)
// [C] conjecture: every single house, the streets south of the Khosr, heights of buildings, the throne-room court's outer ranges, the west wing's small courts, the ziggurat's exact place and size,
//     the older palace in the north, everything on Nebi Yunus, gardens, trees, boats, people, colours
import * as THREE from 'three';
import { place } from './palace.js';
import PLAN from './plan.js';
import { breathe } from '../../earth.js';
import { NOISE, noise } from '../hezekiah/tunnel.js';

const inside = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const toLine = (L, x, z) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); m = Math.min(m, Math.hypot(x - a - u * t, z - b - v * t)); } return m; };
const lin = h => new THREE.Color(h);
const PLAIN = 0, HOUSE = 1, PALACE = 2, STONE = 3, DOOR = 4, PAVED = 5, SMOOTH = 6;

/** one material for everything built: plaster, brick courses, painted bands, doors and roof edges are drawn on the faces, in metres, and fade out before they get too small to see */
function skin() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying vec3 vL,vS,vF,vW; varying float vK;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vL=position*vS; vF=normal; vK=aK; vW=(instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL,vS,vF,vW; varying float vK; ${NOISE}
      float ln(float x,float w,float p){ return 1.-smoothstep(w,w+p,abs(x)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 c=diffuseColor.rgb, f=abs(vF); int k=int(vK+.5); float p=max(length(fwidth(vW))*.7,.01), g=n2(vW.xz*.35+vW.y*.21)*.5+n2(vW.xz*1.7+vW.y*1.3)*.3+n2(vW.xz*.07)*.4; bool top=f.y>.5;
        float y=vL.y+vS.y*.5, t=vS.y-y, u=f.x>.5?vL.z:vL.x, hw=(f.x>.5?vS.z:vS.x)*.5;
        if(k!=6) c*=.78+.40*g;
        if(top){ vec2 e=vS.xz*.5-abs(vL.xz); float d=min(e.x,e.y);
          if(k<=2){ float big=step(3.,min(vS.x,vS.z)); c=mix(c,c*vec3(.90,.89,.86)*(.90+.2*n2(vW.xz*.5)),big); c*=1.-.42*big*smoothstep(.45,.5,d)*(1.-smoothstep(.5,1.15+p,d))*(1.-smoothstep(.6,2.,p)); c*=mix(1.,1.10,big*(1.-smoothstep(.42,.5,d))); }
          if(k==5){ vec2 q=abs(fract(vL.xz/2.2)-.5)*2.2; c*=1.-.16*max(ln(q.x-1.1,.03,p),ln(q.y-1.1,.03,p))*(1.-smoothstep(.3,.9,p)); c*=.9+.2*n2(floor(vL.xz/2.2)*3.7); } }
        else {
          c*=1.-.16*smoothstep(.45,.75,n2(vec2(u*.9+vW.x*.3,y*.12)))*(k==5?0.:1.);                     // rain streaks
          c*=mix(.66,1.,smoothstep(0.,k==1?5.5:9.,y));                                                      // less sky reaches the foot of a wall
          if(k==0||k==2){ float r=abs(fract(y/1.2)-.5)*1.2; c*=1.-.07*ln(r-.6,.05,p)*(1.-smoothstep(.2,.6,p)); }
          if(k==1){ float w=1.-smoothstep(.5,1.6,p), x=abs(fract(u/3.4)-.5)*3.4; float id=n2(vec2(floor(u/3.4)*7.1+vS.x*3.,vS.z*5.)); c=mix(c,vec3(.035,.026,.018),w*ln(x-.0,.24,p)*ln(t-1.7,.32,p)*step(.45,id)); if(f.z>.5&&vF.z>0.) c=mix(c,vec3(.045,.028,.016),w*ln(u-hw*.35,.62,p)*step(y,5.1)); }
          if(k==2){ float w=1.-smoothstep(.7,2.2,p), x=abs(fract(u/2.6+.5)-.5)*2.6; c*=1.-.30*w*ln(x,.20,p)*smoothstep(3.6,3.7,y)*step(3.4,t);                                       // upright recesses
            float a=t-1.25; c=mix(c,vec3(.72,.62,.42),ln(a-.85,.95,p)); c=mix(c,vec3(.025,.075,.24),ln(a-.85,.72,p)); float q=length(vec2((fract(u/1.7)-.5)*1.7,a-.85)); c=mix(c,vec3(.80,.74,.60),ln(q,.42,p)*(1.-smoothstep(.4,1.2,p))); c=mix(c,vec3(.62,.36,.05),ln(q,.15,p)*(1.-smoothstep(.3,.8,p))); }
          if(k==3){ float r=floor(y/1.1), a=abs(fract(y/1.1)-.5)*1.1, b=abs(fract(u/2.4+r*.5)-.5)*2.4; c*=1.-.28*max(ln(a-.55,.04,p),ln(b-1.2,.04,p))*(1.-smoothstep(.3,1.,p)); c*=.92+.16*n2(vec2(r*3.1,floor(u/2.4+r*.5)*5.3)); }
          if(k==4){ float r=hw-.55, h=vS.y-hw, d=y<h?abs(u)-r:length(vec2(u,y-h))-r; vec3 rim=mix(vec3(.03,.09,.27),vec3(.74,.62,.36),step(.5,fract((y<h?y:atan(u,y-h)*r)/.9))*.8); float w=1.-smoothstep(.0,p+.05,d-.5); c=mix(c,rim,w); c=mix(c,vec3(.016,.012,.010)*(1.+2.*(1.-y/vS.y)),1.-smoothstep(0.,p+.03,d)); } }
        diffuseColor.rgb=c; }`);
  };
  return m;
}

export async function ancientNineveh(ground) {
  let a = 91; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, rr = (p, q) => p + r() * (q - p);
  const { north, south, west } = PLAN.walls, CIT = PLAN.citadel, KH = PLAN.khosr, CITY = [...north, ...south, ...west];
  const mud = ['#b0946b', '#bda27a', '#a3875f', '#c6b08a', '#b39c78'].map(lin), wall = lin('#bfa67c'), pale = lin('#cdb990'), lime = lin('#d6ccb4'), stone = lin('#b9ad93'), pave = lin('#b7a483'), wood = lin('#5a3a20'), bronze = lin('#8a6430');
  let list; const groups = {}, to = n => { list = groups[n] ??= []; };
  const box = (x, y, z, w, h, d, ry, c, k = PLAIN, s = 1) => list.push([x, y + h / 2, z, w, h, d, ry, c, k, s]);
  const teeth = { fine: [], far: [] };
  /** battlements along a line at height y; "every" is the distance from one to the next */
  const crenel = (x0, z0, x1, z1, y, c, every = 2.1, size = 1.25, far = false, s = 1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / every)), ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; teeth[far ? 'far' : 'fine'].push([x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, size, size * 1.05, 0.7 * (far ? 1.6 : 1), ry, c, PLAIN, s]); } };
  /** a block with battlements all round its roof */
  const tower = (x, z, base, h, w, d, ry, c, k = PLAIN, far = false, every, size) => {
    box(x, base, z, w, h, d, ry, c, k); const X = [Math.cos(ry), -Math.sin(ry)], Z = [Math.sin(ry), Math.cos(ry)], P = (u, v) => [x + X[0] * u + Z[0] * v, z + X[1] * u + Z[1] * v], e = 0.4, q = [P(-w / 2 + e, -d / 2 + e), P(w / 2 - e, -d / 2 + e), P(w / 2 - e, d / 2 - e), P(-w / 2 + e, d / 2 - e)];
    for (let i = 0; i < 4; i++) crenel(...q[i], ...q[(i + 1) % 4], base + h, c, every, size, far, 1.04);
  };
  const along = (L, step, f) => { for (let i = 1; i < L.length; i++) { const [x0, z0] = L[i - 1], [x1, z1] = L[i], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / step)); for (let j = 0; j < n; j++) f(x0 + (x1 - x0) * (j + 0.5) / n, z0 + (z1 - z0) * (j + 0.5) / n, Math.atan2(x1 - x0, z1 - z0), l / n, [(z1 - z0) / l, -(x1 - x0) / l], j); } };
  const water = KH.filter(p => p[1] > -900), gate = (x, z) => PLAN.gates.some(g => Math.hypot(g[1] - x, g[2] - z) < 26);

  // ---------------------------------------------------------------- city walls: tall mud brick with towers, a lower stone wall outside, and gates
  to('walls');
  for (const [name, L] of Object.entries(PLAN.walls)) along(L, 33, (x, z, ry, l, [nx, nz]) => {
    if (toLine(water, x, z) < 34) return; const g = ground(x, z);   // the river passes through a gap; how it was closed is not known
    box(x, g - 5, z, 15, 28.5, l + 2, ry, wall, PLAIN, rr(0.95, 1.03)); for (const e of [-1, 1]) crenel(x + nx * e * 7 - Math.sin(ry) * l / 2, z + nz * e * 7 - Math.cos(ry) * l / 2, x + nx * e * 7 + Math.sin(ry) * l / 2, z + nz * e * 7 + Math.cos(ry) * l / 2, g + 23.5, wall, 4.6, 2.3, true);
    if (gate(x, z)) return; tower(x + nx * 5, z + nz * 5, g - 5, 32, 13, 11, ry, wall, PLAIN, true, 4.2, 2.2);
    const h = (ground(x + nx * 19, z + nz * 19) + ground(x + nx * 19 + Math.sin(ry) * l, z + nz * 19 + Math.cos(ry) * l) + ground(x + nx * 19 - Math.sin(ry) * l, z + nz * 19 - Math.cos(ry) * l)) / 3;
    for (const q of [-0.25, 0.25]) { const X = x + nx * 19 + Math.sin(ry) * l * q, Z = z + nz * 19 + Math.cos(ry) * l * q; box(X, h - 4, Z, 5, 8.8, l / 2 + 1, ry, stone, STONE); box(X + nx * 2.2, h - 4, Z + nz * 2.2, 5.5, 10.4, 6.5, ry, stone, STONE, 1.05); }
  });
  for (const [, x, z] of PLAN.gates) {
    let ry = 0, m = 1e9; for (const L of Object.values(PLAN.walls)) for (let i = 1; i < L.length; i++) { const d = toLine([L[i - 1], L[i]], x, z); if (d < m) { m = d; ry = Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); } }
    const g = ground(x, z), n = [Math.cos(ry), -Math.sin(ry)], s = [Math.sin(ry), Math.cos(ry)], at = (o, q) => [x + n[0] * o + s[0] * q, z + n[1] * o + s[1] * q], T = (o, q, w, d, h, k = PLAIN) => { const [X, Z] = at(o, q); tower(X, Z, g - 5, h + 5, w, d, ry, wall, k, true, 3.6, 2); };
    for (const e of [-1, 1]) { T(8, e * 13, 24, 16, 30, PALACE); T(-18, e * 21, 30, 9, 24); T(20, e * 27, 6, 14, 12); }   // paired towers, and a court behind to trap whoever got in
    T(4, 0, 18, 12, 25, PALACE); T(-34, 0, 9, 50, 26, PALACE);
    for (const [o, h] of [[13.1, 13], [-29.4, 12], [-38.6, 12]]) { const [X, Z] = at(o, 0); box(X, g - 0.5, Z, 0.5, h, 9, ry, wall, DOOR); }
    for (const e of [-1, 1]) { const [X, Z] = at(20.5, e * 6.2); box(X, g - 0.5, Z, 4, 5, 1.6, ry, lime, SMOOTH); }          // colossi beside the entrance, as at the Nergal Gate
  }

  // ---------------------------------------------------------------- the lower town: districts of courtyard houses, each with lanes in its own direction
  const roads = PLAN.roads, near = (x, z) => { let m = 1e9; for (const [w, L] of roads) m = Math.min(m, toLine(L, x, z) - w / 2); return m; }, east = (x, z) => Math.exp(-(((x - 1150) / 520) ** 2 + ((z + 1330) / 560) ** 2) * 1.1);
  const heading = (x, z) => { let m = 1e9, h = 0; for (const [, L] of roads) for (let i = 1; i < L.length; i++) { const d = toLine([L[i - 1], L[i]], x, z); if (d < m) { m = d; h = Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); } } return h; };
  const house = (x, z, w, d, ry, k, big) => {
    const g = ground(x, z), c = mud[r() * mud.length | 0], X = [Math.cos(ry), -Math.sin(ry)], Z = [Math.sin(ry), Math.cos(ry)], h = (big ? 5.2 : 3.8) + r() * 1.1, put = (u, v, W, D, H, s = 1) => box(x + X[0] * u + Z[0] * v, g - 3, z + X[1] * u + Z[1] * v, W, H + 3, D, ry, c, HOUSE, k * s);
    const p = big ? 6.5 : Math.min(5, d * 0.27), q = big ? 6.5 : Math.min(4.6, w * 0.24);
    if (w < 17) { put(0, -d * 0.2, w, d * 0.6, h); put(-w * 0.28, d * 0.3, w * 0.44, d * 0.4, h * 0.85, 0.96); return; }
    put(0, -d / 2 + p / 2, w, p, h + (r() < 0.4 ? 1 : 0)); put(0, d / 2 - p / 2, w, p, h * rr(0.86, 1), 0.98); put(-w / 2 + q / 2, 0, q, d - 2 * p, h * 0.92, 1.03); if (r() < 0.8) put(w / 2 - q / 2, 0, q, d - 2 * p, h * rr(0.8, 0.95), 0.97);
    if (big) put(0, -d * 0.04, w - 2 * q, p, h + 0.6); if (r() < (big ? 0.8 : 0.35)) put(rr(-0.25, 0.25) * w, (r() < 0.5 ? -1 : 1) * (d / 2 - p / 2), w * rr(0.25, 0.4), p * 0.92, h + rr(2.2, 3), 1.04);
  };
  const trees = [], palms = [], seeds = [], tree = (x, z, s) => trees.push([x, z, s]);
  for (let gz = -2300; gz < 2400; gz += 270) for (let gx = -800; gx < 2500; gx += 270) { const x = gx + rr(-95, 95), z = gz + rr(-95, 95); if (!inside(CITY, x, z)) continue; const type = Math.hypot(x + 560, z + 1200) < 430 ? 'craft' : (z < -560 && x < 330 && z > -1300) || (z > 180 && z < 760 && x < 900) ? 'rich' : east(x, z) > 0.42 ? 'open' : (z > 900 && x > 1150 && z < 1900) ? 'army' : 'town'; seeds.push([x, z, heading(x, z) + rr(-0.1, 0.1), type]); }
  const size = { craft: [15, 14, 4], rich: [40, 38, 3], open: [30, 28, 3], army: [31, 28, 4], town: [24.5, 23, 4] };
  for (const [id, [sx, sz, ry, type]] of seeds.entries()) {
    await breathe();
    const [w, d, run] = size[type], n = Math.ceil(330 / w), X = [Math.cos(ry), -Math.sin(ry)], Z = [Math.sin(ry), Math.cos(ry)];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const u = i * w + Math.floor(i / run) * 5.5 + Math.sin(j * 1.3 + id) * 1.4, v = j * d + Math.floor(j / 2) * 6, x = sx + X[0] * u + Z[0] * v, z = sz + X[1] * u + Z[1] * v, me = Math.hypot(u, v); if (me > 330 || seeds.some((s, k) => k !== id && Math.hypot(s[0] - x, s[1] - z) < me + w * 0.32)) continue;
      const half = Math.max(w, d) * 0.62; if (!inside(CITY, x, z) || toLine([...CITY, CITY[0]], x, z) < 26 + half || PLAN.gates.some(g => Math.hypot(g[1] - x, g[2] - z) < 62) || toLine(KH, x, z) < 30 + half || (x < 260 && z > -20 && z < 260 && x < 230 - (z - 100) * 0.3)) continue;
      if (inside(CIT, x, z) || toLine([...CIT, CIT[0]], x, z) < 26 + half || inside(PLAN.nebi, x, z) || toLine([...PLAN.nebi, PLAN.nebi[0]], x, z) < 12 + half || Math.hypot(x - PLAN.plaza[0], z - PLAN.plaza[1]) < 46 + half || near(x, z) < half * 0.92) continue;
      const open = noise(x * 0.0042 + 9, z * 0.0042 + 3), chance = type === 'open' ? 0.16 : type === 'army' ? 0.42 : type === 'rich' ? 0.80 : type === 'craft' ? 0.88 : 0.93, full = r() < chance * (open < 0.33 ? 0.35 : 1);
      if (!full) { const kn = type === 'open' ? 5 : type === 'army' ? 1 : 3; if (type === 'open' ? r() < 0.75 : r() < 0.7) for (let k = 0; k < kn; k++) (r() < 0.25 ? palms : trees).push([x + rr(-0.42, 0.42) * w, z + rr(-0.42, 0.42) * d, rr(3.6, 6.4)]); continue; }
      to('town' + (z < -900 ? 0 : z < 100 ? 1 : z < 1100 ? 2 : 3)); house(x, z, w - rr(0.3, 1.6), d - rr(0.3, 1.6), ry + rr(-0.025, 0.025) + (r() < 0.5 ? Math.PI : 0), rr(0.88, 1.1), type === 'rich');
      if (type === 'rich') for (let k = 0; k < 3; k++) if (r() < 0.6) palms.push([x + rr(-7, 7), z + rr(2, 9), rr(4, 6)]);
    }
  }
  await breathe();
  // stelae face each other along the royal road; Sennacherib forbade building over it
  to('walls'); along(roads[0][1], 34, (x, z, ry, l, [nx, nz]) => { for (const e of [-1, 1]) { const X = x + nx * e * 13, Z = z + nz * e * 13, g = ground(X, Z); box(X, g - 1, Z, 0.7, 4.6, 1.5, ry, lime, SMOOTH); box(X, g - 1, Z, 1.6, 1.7, 2.4, ry, lime, SMOOTH, 0.9); } });
  // a bridge over the Khosr where the road to the southern town crosses it
  { const L = roads.at(-1)[1]; let best = null; for (let i = 1; i < L.length; i++) for (let t = 0; t <= 1; t += 0.01) { const x = L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t, z = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t, d = toLine(KH, x, z); if (!best || d < best[0]) best = [d, x, z, Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])]; }
    const [, x, z, ry] = best, f = [Math.sin(ry), Math.cos(ry)], g = Math.max(ground(x + f[0] * 34, z + f[1] * 34), ground(x - f[0] * 34, z - f[1] * 34)) + 0.4; for (let i = -3; i <= 3; i++) box(x + f[0] * i * 11, g - 9, z + f[1] * i * 11, 9.5, 9, 4, ry, stone, STONE);
    box(x, g, z, 9, 0.9, 74, ry, lin('#8d7757'), PAVED); for (const e of [-1, 1]) box(x + f[1] * e * 4.3, g + 0.9, z - f[0] * e * 4.3, 0.4, 1, 74, ry, wood, SMOOTH); }

  // ---------------------------------------------------------------- the citadel: a revetted terrace with its own wall
  to('citadel'); const C = CIT.reduce((s, p) => [s[0] + p[0] / CIT.length, s[1] + p[1] / CIT.length], [0, 0]);
  const lvl = (x, z) => { const d = Math.hypot(C[0] - x, C[1] - z), k = 46 / d; return Math.max(ground(x + (C[0] - x) * k, z + (C[1] - z) * k), ground(x, z)); }, ring = [...CIT, CIT[0]].reverse(), EG = PLAN.eastGate;
  along(ring, 24, (x, z, ry, l, [nx, nz]) => {
    const g = Math.min(ground(x, z), ground(x + nx * 10, z + nz * 10)) - 5, t = Math.max(lvl(x, z), -5) + 7.5; box(x, g, z, 8, t - g, l + 2.4, ry, wall, PLAIN, rr(0.97, 1.02)); for (const e of [-1, 1]) crenel(x + nx * e * 3.6 - Math.sin(ry) * l / 2, z + nz * e * 3.6 - Math.cos(ry) * l / 2, x + nx * e * 3.6 + Math.sin(ry) * l / 2, z + nz * e * 3.6 + Math.cos(ry) * l / 2, t, wall, 2.5, 1.5);
    box(x + nx * 2, g, z + nz * 2, 8.4, Math.min(7, t - g - 5), l + 2.4, ry, stone, STONE); if (Math.hypot(x - EG[0], z - EG[1]) > 24) tower(x + nx * 3.5, z + nz * 3.5, g, t - g + 3.6, 8.5, 9, ry, wall, PLAIN, false, 2.4, 1.5);
  });
  { // the east gate and the ramp up to it
    const [x, z] = EG, ry = Math.atan2(-10, -70), n = [Math.cos(ry), -Math.sin(ry)], s = [Math.sin(ry), Math.cos(ry)], o = n[0] > 0 ? 1 : -1, g = lvl(x, z), low = ground(x + n[0] * o * 20, z + n[1] * o * 20) - 4, T = (p, q, w, d, h) => tower(x + n[0] * o * p + s[0] * q, z + n[1] * o * p + s[1] * q, low, g + h - low, w, d, ry, wall, PALACE);
    for (const e of [-1, 1]) { T(5, e * 12, 17, 13, 16); T(-14, e * 15, 24, 7, 11); } T(2, 0, 11, 12, 13); T(-27, 0, 7, 37, 13); for (const p of [7.7, -23.3, -30.7]) box(x + n[0] * o * p + 0, g - 0.6, z + n[1] * o * p, 0.4, 9, 6.6, ry, pale, DOOR);
    for (let i = 0; i < 14; i++) { const q = -10 - i * 8.2, X = x + n[0] * o * 20 + s[0] * -q * -1, Z = z + n[1] * o * 20 + s[1] * -q * -1, e = ground(x + n[0] * o * 20 + s[0] * -125, z + n[1] * o * 20 + s[1] * -125), h = Math.max(ground(X, Z) + 0.7, g - 0.5 + (e - g + 1) * (i / 13)); box(X, low - 9, Z, 13, h - low + 9, 8.5, ry, pave, PAVED); } box(x + n[0] * o * 17, low - 6, z + n[1] * o * 17, 19, g - low + 5.4, 20, ry, pave, PAVED);
  }

  await breathe();
  // ---------------------------------------------------------------- the palace. X and Y are read off Layard's printed plan: X grows to the north, Y to the east, 0.388 m each
  const K = 0.388, D = place(1, 0).sub(place(0, 0)), dir = Math.atan2(D.x, D.z), pp = (X, Y) => { const p = place(41.25 + (187 - Y) * K, (X - 137) * K); return [p.x, p.z]; };
  let top = 0; for (let X = 20; X < 380; X += 30) for (let Y = 0; Y < 800; Y += 30) top = Math.max(top, ground(...pp(X, Y)) + 0.35); top = Math.min(top, 2.6);
  const slab = (x0, x1, y0, y1, y, base, c, k, s) => { const [x, z] = pp((x0 + x1) / 2, (y0 + y1) / 2); box(x, base, z, (x1 - x0) * K, y - base, (y1 - y0) * K, dir, c, k, s); };
  /** a range of rooms under one flat roof, with battlements */
  const ranges = [], range = (x0, x1, y0, y1, h, s = 1) => { slab(x0, x1, y0, y1, top + h, top - 9, pale, PALACE, s); ranges.push([x0, x1, y0, y1, h, s]); };
  const parapets = () => { for (const R of ranges) { const [x0, x1, y0, y1, h, s] = R, e = 1.1; for (const [p, q, o] of [[[x0, y0 + e], [x1, y0 + e], [0, -4]], [[x1 - e, y0], [x1 - e, y1], [4, 0]], [[x1, y1 - e], [x0, y1 - e], [0, 4]], [[x0 + e, y1], [x0 + e, y0], [-4, 0]]]) {
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5.4)); for (let i = 0; i < n; i++) { const X = p[0] + (q[0] - p[0]) * (i + 0.5) / n, Y = p[1] + (q[1] - p[1]) * (i + 0.5) / n; if (ranges.some(B => B !== R && X + o[0] > B[0] && X + o[0] < B[1] && Y + o[1] > B[2] && Y + o[1] < B[3] && B[4] > h - 2.2)) continue; const [x, z] = pp(X, Y); teeth.fine.push([x, top + h, z, 1.25, 1.31, 0.7, dir + (o[0] ? Math.PI / 2 : 0), pale, PLAIN, 1.06 * s]); } } } };
  const pier = (X, Y, w, d, h) => { const [x, z] = pp(X, Y); tower(x, z, top - 9, h + 9, w, d, dir, pale, PALACE, false, 1.9, 1.15); };
  const door = (X, Y, ew, h, w) => { const [x, z] = pp(X, Y); box(x, top - 0.2, z, ew ? w : 0.3, h, ew ? 0.3 : w, dir, pale, DOOR); };
  /** a winged bull or lion in pale stone: body, chest and head, wing */
  const beast = (X, Y, fx, fy, k, c = lime, wing = true) => { const [x, z] = pp(X, Y), [x1, z1] = pp(X + fx, Y + fy), ry = Math.atan2(x1 - x, z1 - z), f = [Math.sin(ry), Math.cos(ry)], P = (o, y, w, h, l, s = 1) => box(x + f[0] * o * k, top + y * k, z + f[1] * o * k, w * k, h * k, l * k, ry, c, SMOOTH, s); P(0, 0.25, 0.9, 0.12, 4.4, 0.8); for (const o of [-1.5, 1.4]) P(o, 0.3, 0.85, 1.5, 0.55, 0.85); P(0, 1.6, 0.95, 1.3, 3.7); P(1.75, 2.3, 0.9, 1.3, 0.9, 1.05); P(1.9, 3.4, 0.75, 1.0, 0.8, 1.1); if (wing) P(-0.3, 2.7, 0.8, 1.1, 2.4, 0.95); };
  /** three doorways in one side of a court, the middle one between two projecting towers with bulls */
  const front = (X, Y, fx, fy, span, h, big = 1) => { const ew = fx === 0, P = (q, o) => ew ? [X + q, Y + fy * o] : [X + fx * o, Y + q]; door(...P(0, 0.6), ew, 7 * big, 4.6 * big); for (const e of [-1, 1]) { pier(...P(e * 21 * big, 3), ew ? 9 * big : 4.6, ew ? 4.6 : 9 * big, h + 1.6); beast(...P(e * 8.2 * big, 5), fx, fy, 0.85 * big); beast(...P(e * 21 * big, 11), e * (ew ? 1 : 0), e * (ew ? 0 : 1), 0.8 * big); if (span > 90) door(...P(e * span * 0.40, 0.6), ew, 5.2 * big, 3 * big); } };
  to('palace');
  slab(4, 392, -64, 812, top - 0.4, top - 24, stone, STONE); slab(388, 494, -8, 222, top - 0.45, top - 24, stone, STONE); slab(4, 392, -64, 812, top, top - 0.5, pave, PAVED); slab(388, 494, -8, 222, top - 0.05, top - 0.5, pave, PAVED);   // terrace
  for (const [q0, q1] of [[[6, -62], [390, -62]], [[6, -62], [6, 810]]]) { const [x0, z0] = pp(...q0), [x1, z1] = pp(...q1); crenel(x0, z0, x1, z1, top, pale, 2.2, 1.3); }
  // the west side, above the Tigris: columned entrance (LIV), LV, LIII, LX and their neighbours
  range(30, 78, 18, 128, 10.5); range(30, 78, 128, 176, 12); range(76, 182, 92, 134, 12.5); range(76, 182, 134, 176, 11, 0.98); range(182, 250, 94, 176, 11.5); range(224, 280, 54, 95, 10); range(276, 292, 54, 128, 8.5);
  range(76, 200, 176, 226, 13, 1.02); range(76, 200, 226, 274, 14.5); range(30, 76, 176, 274, 12); range(200, 249, 176, 274, 12, 0.98);                        // the suite with the Lachish room (XXXVI, XXXIV, XXIX)
  range(30, 86, 274, 432, 12.5); range(190, 246, 274, 406, 12.5); range(246, 266, 286, 406, 10.5); range(195, 262, 406, 430, 10, 0.98);                      // around the great court XIX
  range(278, 354, 250, 319, 12.5); range(345, 408, 319, 418, 12.5); range(262, 330, 416, 464, 11.5); range(330, 384, 416, 464, 10.5, 0.98);                   // around court VI
  range(148, 362, 462, 516, 18, 1.03); range(86, 150, 404, 516, 11.5); range(150, 200, 428, 464, 10.5); range(200, 262, 430, 464, 11);                          // throne room (I) and entrance rooms
  range(384, 482, 74, 126, 11.5); range(410, 444, 20, 76, 10); range(384, 396, 124, 212, 7.5); range(464, 482, 124, 212, 8); range(384, 482, 206, 220, 8);       // court LXIV
  for (const [x0, x1, y0, y1, h] of [[292, 384, 54, 92, 9], [292, 340, 92, 130, 8.5], [366, 384, 92, 130, 8], [280, 300, 130, 250, 8.5], [300, 384, 130, 152, 8], [300, 320, 152, 196, 8.5], [350, 384, 152, 196, 8], [300, 384, 196, 214, 9], [354, 384, 214, 319, 8.5], [318, 336, 214, 250, 8]]) range(x0, x1, y0, y1, h, 0.97);   // living quarters: lost, filled in [C]
  range(362, 410, 440, 800, 11); range(84, 130, 516, 800, 11); range(130, 362, 762, 800, 12); for (const y of [560, 625, 690]) for (const [X, f] of [[361, -1], [131, 1]]) door(X, y + 15, false, 5, 3);   // the throne-room court's other sides [C]
  parapets();
  // entrances
  front(255, 516, 0, 1, 210, 19.5, 1.35); front(246, 762, 0, -1, 120, 13.5, 1.1); front(246, 800, 0, 1, 120, 14.5, 1.25);
  front(137, 274, 0, 1, 104, 15); front(86, 340, 1, 0, 104, 13.5); front(190, 340, -1, 0, 104, 13.5); front(137, 404, 0, -1, 104, 12.5, 0.9);
  front(306, 319, 0, 1, 76, 13.5); front(345, 367, -1, 0, 80, 13.5); front(266, 367, 1, 0, 80, 12.5); front(306, 416, 0, -1, 76, 12.5, 0.9); front(430, 126, 0, 1, 66, 12.5, 0.9); door(265, 94, true, 5, 3.4);
  // the southern front (LX) and corner towers toward the terrace
  for (const [X, Y] of [[30, 20], [30, 74], [30, 128], [30, 176], [30, 226], [30, 274], [30, 330], [30, 382], [30, 432]]) pier(X - 2, Y, 4, 7, Y === 128 || Y === 274 ? 15 : 13.8); door(29, 100, false, 6.4, 4); for (const e of [-7, 7]) beast(25, 100 + e, -1, 0, 0.85); door(29, 302, false, 5, 3);
  for (const y of [470, 508]) for (const X of [150, 360]) pier(X, y, 7, 7, 20.4);
  // the pillared porch on the west front: columns on striding bronze lions
  const cols = [], porch = 94; { for (let i = 0; i < 8; i++) { const X = 84 + i * 13.2, k = i === 3 || i === 4 ? 0 : 1; if (k) beast(X, 74, 0, -1, 0.62, bronze, false); if (k) cols.push([...pp(X, 74), top + 1.7, 8.2, 0.55]); } slab(78, 182, 69, 93, top + 11.4, top + 9.9, wood, SMOOTH, 1.1); slab(76, 184, 67, 93, top + 12.2, top + 11.4, pale, PALACE); { const A = pp(77, 68), B = pp(183, 68); crenel(...A, ...B, top + 12.2, pale, 2.1, 1.25, false, 1.06); } for (const X of [100, 129, 158]) door(X, 91.4, true, 6.6, 4); pier(76, 88, 8, 11, 15.5); pier(186, 88, 8, 11, 15.5); for (const e of [-9, 9]) beast(130 + e, 80, 0, -1, 0.9); }
  // on the roofs: raised lights over the great halls, stair turrets, light wells
  for (const [X, Y, w, d, h] of [[255, 489, 62, 9, 20.6], [137, 250, 36, 7, 16.4], [137, 200, 34, 6, 14.7], [129, 113, 28, 5, 14.2], [56, 350, 6, 34, 14], [216, 340, 7, 34, 14], [378, 366, 7, 24, 14], [316, 284, 18, 7, 14], [432, 100, 20, 6, 13]]) { const [x, z] = pp(X, Y); box(x, top + h - 4, z, w, 4, d, dir, pale, HOUSE, 1.03); }
  for (const [X, Y, w, h] of [[236, 130, 8, 11.5], [56, 150, 7, 12], [222, 224, 8, 12], [110, 460, 9, 11.5], [56, 60, 7, 10.5], [388, 600, 6, 11], [106, 640, 6, 11], [340, 780, 6, 12], [160, 782, 6, 12]]) { const [x, z] = pp(X, Y); box(x, top + h, z, w, 0.12, w * 0.8, dir, lin('#1c1610'), SMOOTH); for (const e of [-1, 1]) { box(x + Math.cos(dir) * e * w / 2, top + h, z - Math.sin(dir) * e * w / 2, 0.5, 0.8, w * 0.8 + 0.5, dir, pale); box(x + Math.sin(dir) * e * w * 0.4, top + h, z + Math.cos(dir) * e * w * 0.4, w, 0.8, 0.5, dir, pale); } }
  for (const [X, Y, h] of [[190, 482, 18], [320, 482, 18], [60, 420, 12.5], [240, 296, 12.5], [396, 330, 12.5], [90, 420, 11.5]]) { const [x, z] = pp(X, Y); tower(x, z, top + h - 1, 4, 5.5, 5, dir, pale, PLAIN, false, 1.8, 0.9); }
  for (const [X, Y] of [[137, 330], [306, 367], [430, 165], [200, 640], [300, 640]]) { const [x, z] = pp(X, Y); box(x, top, z, 3.2, 0.7, 2, dir, lime, STONE); }   // basins

  await breathe();
  // ---------------------------------------------------------------- temples, stepped tower, older palace and residences on the citadel
  to('citadel');
  /** a walled precinct with one or two courts; local u across, v along */
  const precinct = (x, z, w, d, ry, h, courts, base = Math.max(ground(x, z), -2)) => {
    const X = [Math.cos(ry), -Math.sin(ry)], Z = [Math.sin(ry), Math.cos(ry)], P = (u, v) => [x + X[0] * u + Z[0] * v, z + X[1] * u + Z[1] * v], blk = (u0, u1, v0, v1, H, k = PALACE) => { const [a1, b1] = P((u0 + u1) / 2, (v0 + v1) / 2); tower(a1, b1, base - 9, H + 9, u1 - u0, v1 - v0, ry, pale, k); };
    { const [a1, b1] = P(0, 0); box(a1, base - 9, b1, w + 5, 9.4, d + 5, ry, pave, PAVED); } const e = 8; let v = -d / 2;
    for (const [len, cu, cv] of courts) { const v1 = v + len; blk(-w / 2, -cu / 2, v, v1, h); blk(cu / 2, w / 2, v, v1, h); const s = (len - cv) / 2; blk(-cu / 2, cu / 2, v, v + s, h + 1.5); if (s > 2) blk(-cu / 2, cu / 2, v1 - s, v1, h + 0.5); const [a1, b1] = P(0, v + s + 0.2), [a2, b2] = P(0, v1 - s - 0.2); box(a1, base + 0.3, b1, 4, 6, 0.4, ry, pale, DOOR); box(a2, base + 0.3, b2, 4, 6, 0.4, ry, pale, DOOR); v = v1; }
    for (const q of [-1, 1]) { const [a1, b1] = P(q * 6.5, d / 2 + 1); tower(a1, b1, base - 9, h + 13, 7, 6, ry, pale, PALACE); const [a2, b2] = P(q * w / 2 * 0.98, d / 2 * 0.985); tower(a2, b2, base - 9, h + 11.5, e, e, ry, pale); const [a3, b3] = P(q * w / 2 * 0.98, -d / 2 * 0.985); tower(a3, b3, base - 9, h + 11.5, e, e, ry, pale); } const [a4, b4] = P(0, d / 2 + 0.2); box(a4, base + 0.3, b4, 5, 7.5, 0.5, ry, pale, DOOR);
  };
  const tilt = -0.55; precinct(139, -290, 55, 106, tilt, 11, [[62, 24, 34], [44, 28, 22]]);                      // Ishtar Temple, about 55 by 106 m, entered from the southwest [S]; its rooms [C]
  precinct(66, -372, 50, 78, tilt + Math.PI, 10, [[44, 26, 30], [34, 20, 18]]);                                     // Nabu Temple, court about 26 by 35 m [S]
  precinct(214, -300, 32, 44, tilt, 8, [[44, 14, 20]]);                                                            // Kidmuri Temple: known from texts, place uncertain
  precinct(150, -548, 100, 124, tilt + Math.PI, 11.5, [[66, 52, 40], [58, 40, 32]], 0.5);                           // an older palace stood here before Ashurbanipal's [C]
  { const x = 66, z = -206, g = ground(x, z) - 6; let y = g, w = 44; for (const [h, c, k] of [[15, pale, PALACE], [8, lime, PALACE], [7, lin('#94634a'), PLAIN], [6.5, lin('#64727f'), PLAIN]]) { tower(x, z, y, h, w, w, tilt, c, k); y += h; w -= 9.4; } tower(x, z, y, 6, 9, 9, tilt, lin('#c8b684'), PLAIN); for (const e of [0, 1]) for (let i = 0; i < 30; i++) { const t = (i + 0.5) / 30, o = 24, X = [Math.cos(tilt), -Math.sin(tilt)], Z = [Math.sin(tilt), Math.cos(tilt)], q = (t - 0.5) * 40, U = e ? q : o - 1, V = e ? o - 1 : -q; box(x + X[0] * U + Z[0] * V, g, z + X[1] * U + Z[1] * V, e ? 1.4 : 4, e ? 15 * t * 0.5 + 0.5 : 15 * (0.5 + t * 0.5), e ? 4 : 1.4, tilt, pave, PAVED); } }
  const busy = [[139, -290, 74], [66, -372, 62], [214, -300, 38], [150, -548, 96], [66, -206, 44], [EG[0], EG[1], 52]], onPalace = (x, z) => { const s = x * D.x + z * D.z, q = place(0, 1).sub(place(0, 0)), u = x * q.x + z * q.z, X = u / K + 137, Y = 187 - s / K; return X > -10 && X < 508 && Y > -80 && Y < 835; };
  for (let i = -16; i <= 16; i++) for (let j = -18; j <= 18; j++) { const u = i * 28 + Math.floor(i / 3) * 6, v = j * 26 + Math.floor(j / 2) * 6, x = 60 + Math.cos(tilt) * u + Math.sin(tilt) * v, z = -330 - Math.sin(tilt) * u + Math.cos(tilt) * v; if (!inside(CIT, x, z) || toLine(ring, x, z) < 26 || onPalace(x, z) || busy.some(([p, q, m]) => Math.hypot(p - x, q - z) < m + 6)) continue; if (z > -120 && x < 215 || x > 200 && z > -170) { for (let k = 0; k < 9; k++) { const X = x + rr(-14, 14), Z = z + rr(-13, 13); if (!onPalace(X, Z) && toLine(ring, X, Z) > 12) (r() < 0.3 ? palms : trees).push([X, Z, rr(3, 5.6)]); } continue; } if (r() < 0.24) { for (let k = 0; k < 3; k++) (r() < 0.5 ? palms : trees).push([x + rr(-9, 9), z + rr(-9, 9), rr(3.5, 6)]); continue; } house(x, z, 26, 24, tilt + (r() < 0.5 ? Math.PI : 0), rr(0.95, 1.12), r() < 0.5); }

  // ---------------------------------------------------------------- Nebi Yunus: the arsenal on its own terrace, known mostly from texts
  { const N = PLAN.nebi, NR = [...N, N[0]]; along(NR, 26, (x, z, ry, l, [nx, nz]) => { const g = ground(x, z) - 5; box(x, g, z, 8, 19, l + 3, ry, wall, PLAIN); tower(x + nx * 3, z + nz * 3, g, 23, 9, 9, ry, wall, PLAIN, true, 3.6, 2); });
    const b = Math.max(...[[860, 980], [800, 930], [930, 900], [900, 1080]].map(q => ground(...q))); precinct(872, 1060, 130, 120, 0.25, 12, [[120, 88, 80]], b); precinct(900, 915, 150, 92, 0.25 + Math.PI, 13, [[92, 40, 46]], b); }

  await breathe();
  // ---------------------------------------------------------------- orchards and gardens, boats
  const RIVER = [[-1561, -1469], [-879, -712], [-378, 188], [333, 1325], [1043, 2319], [1516, 3313]];
  for (let gz = -1500; gz < 2100; gz += 15, await breathe()) for (let gx = -1100; gx < 1500; gx += 15) { const x = gx + rr(-2, 2), z = gz + rr(-2, 2), d = toLine(RIVER, x, z); if (d < 138 || d > 520 || inside(CITY, x, z) || inside(CIT, x, z) || toLine(ring, x, z) < 22 || toLine([...CITY, CITY[0]], x, z) < 46 || toLine(KH, x, z) < 24 || x < -200 - (-z) * 0.9 && z < 0 && x < -900) continue; const side = (x + 378) * 1137 - (z - 188) * 711; if (side < 0) continue; if (noise(x * 0.011 + 4, z * 0.011 + 8) > 0.47 && r() < 0.9) (r() < 0.2 ? palms : trees).push([x, z, rr(3, 5)]); }
  for (let k = 0; k < 1500; k++) { const i = r() * (water.length - 1) | 0, q = r(), e = (r() < 0.5 ? -1 : 1) * rr(24, 74), [x0, z0] = water[i], [x1, z1] = water[i + 1], l = Math.hypot(x1 - x0, z1 - z0), x = x0 + (x1 - x0) * q + (z1 - z0) / l * e, z = z0 + (z1 - z0) * q - (x1 - x0) / l * e; if (toLine(KH, x, z) < 23 || toLine(RIVER, x, z) < 128 || inside(CIT, x, z) || toLine(ring, x, z) < 14 || near(x, z) < 4 || toLine([...CITY, CITY[0]], x, z) < 26) continue; (r() < 0.35 ? palms : trees).push([x, z, rr(3.6, 6.6)]); }
  to('walls'); for (let k = 0; k < 46; k++) { const i = 1 + (r() * 3 | 0), q = r(), [x0, z0] = RIVER[i], [x1, z1] = RIVER[i + 1], ry = Math.atan2(x1 - x0, z1 - z0), e = r() < 0.6 ? 96 : rr(-70, 70), x = x0 + (x1 - x0) * q + Math.cos(ry) * e, z = z0 + (z1 - z0) * q - Math.sin(ry) * e, g = ground(x, z), l = rr(8, 14); box(x, g, z, l * 0.28, 1, l, ry + rr(-0.12, 0.12), wood, SMOOTH, rr(1, 1.5)); box(x, g + 1, z, l * 0.2, 0.8, l * 0.4, ry, lin('#a98f62'), SMOOTH); }
  await breathe();
  // ---------------------------------------------------------------- people, a stroke of colour each
  const folk = ['#8c2f22', '#c9b78f', '#2f4a78', '#d8cbb0', '#6d5637', '#a9803c', '#4d5b3c'].map(lin); to('folk'); const person = (x, z, y) => { const c = folk[r() * folk.length | 0]; box(x, y, z, 0.62, 1.4, 0.5, r() * 6, c, SMOOTH, rr(0.8, 1.1)); box(x, y + 1.4, z, 0.3, 0.34, 0.3, 0, lin('#5b3a26'), SMOOTH); };
  for (const [x0, x1, y0, y1, n] of [[140, 354, 540, 752, 150], [94, 182, 296, 396, 34], [272, 340, 330, 408, 22], [400, 460, 140, 200, 14], [20, 380, -50, 40, 60], [8, 24, 0, 780, 40], [180, 320, 802, 811, 10]]) for (let i = 0; i < n; i++) { const [x, z] = pp(rr(x0, x1), rr(y0, y1)); person(x, z, top); }
  for (let i = 0; i < 12; i++) for (const X of [226, 284]) { const [x, z] = pp(X, 560 + i * 15); person(x, z, top); }   // guards in two lines before the throne room
  for (const [w, L] of roads.slice(0, 4)) along(L, 7, (x, z, ry, l, [nx, nz]) => { if (r() < 0.6) { const e = rr(-0.42, 0.42) * w, X = x + nx * e, Z = z + nz * e; person(X, Z, ground(X, Z)); } });
  for (let i = 0; i < 260; i++) { const x = rr(-190, 330), z = rr(-660, 60); if (inside(CIT, x, z) && !onPalace(x, z) && !busy.some(([p, q, m]) => Math.hypot(p - x, q - z) < m * 0.9)) person(x, z, ground(x, z)); }

  await breathe();
  // ---------------------------------------------------------------- to the graphics card
  const o = new THREE.Object3D(), col = new THREE.Color(), out = [], mat = skin(), cube = new THREE.BoxGeometry(1, 1, 1);
  const step = new THREE.Shape([[-0.5, 0], [0.5, 0], [0.5, 0.36], [0.3, 0.36], [0.3, 0.7], [0.12, 0.7], [0.12, 1], [-0.12, 1], [-0.12, 0.7], [-0.3, 0.7], [-0.3, 0.36], [-0.5, 0.36]].map(p => new THREE.Vector2(...p))), merlon = new THREE.ExtrudeGeometry(step, { depth: 1, bevelEnabled: false }); merlon.translate(0, -0.5, -0.5);
  const send = (geo, L, shadow = true) => { const g = geo.clone(), m = new THREE.InstancedMesh(g, mat, L.length); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(L.map(b => b[8])), 1)); L.forEach(([x, y, z, w, h, d, ry, c, , s], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(w, h, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.copy(c).multiplyScalar(s)); }); m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); out.push(m); };
  for (const L of Object.values(groups)) { send(cube, L); await breathe(); } const lift = L => L.map(b => { b[1] += b[4] / 2; return b; }); send(merlon, lift(teeth.fine)); send(cube, lift(teeth.far));
  const green = ['#47592a', '#566631', '#3a4d24', '#5f6b38'].map(lin), leaf = new THREE.MeshStandardMaterial({ roughness: 1 }), plant = (geo, L, up, sx, sy, colours, m0 = leaf) => { const m = new THREE.InstancedMesh(geo, m0, L.length); L.forEach(([x, z, s], i) => { o.position.set(x, ground(x, z) + s * up, z); o.rotation.set(0, i * 2.4, 0); o.scale.set(s * sx, s * sy, s * sx); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.copy(colours[i % colours.length]).multiplyScalar(0.8 + (i * 0.37 % 1) * 0.4)); }); m.castShadow = true; m.computeBoundingSphere(); out.push(m); };
  const bush = new THREE.IcosahedronGeometry(1, 1), far = new THREE.IcosahedronGeometry(1, 0); for (const g of [bush, far]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.62 * noise(x * 1.9 + 7, z * 1.9 + y * 2.3 + 5); p.setXYZ(i, x * k, y * k, z * k); g.attributes.normal.setXYZ(i, x, y, z); } }
  const crown = (() => { const v = [], P = new THREE.BufferGeometry(); for (let i = 0; i < 9; i++) { const t = i / 9 * 6.2832, c = Math.cos(t), s = Math.sin(t), w = 0.17; v.push(0, 0, 0, c * 0.62 - s * w, 0.2, s * 0.62 + c * w, c * 0.62 + s * w, 0.2, s * 0.62 - c * w, c * 0.62 - s * w, 0.2, s * 0.62 + c * w, c * 1.08, -0.22, s * 1.08, c * 0.62 + s * w, 0.2, s * 0.62 - c * w); } P.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); P.computeVertexNormals(); return P; })();
  const close = t => Math.hypot(t[0] - 50, t[1] + 200) < 620; plant(bush, trees.filter(close), 0.62, 0.62, 0.7, green); plant(far, trees.filter(t => !close(t)), 0.62, 0.68, 0.76, green); plant(crown, palms, 1.75, 0.62, 0.62, green, new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide })); plant(new THREE.CylinderGeometry(0.05, 0.075, 1, 5, 1, true), palms, 0.85, 1, 1.85, [lin('#6b543a')]);
  const P = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.82, 1, 1, 10), new THREE.MeshStandardMaterial({ roughness: 1, color: '#6d3f22' }), cols.length); cols.forEach(([x, z, y, h, w], i) => { o.position.set(x, y + h / 2, z); o.rotation.set(0, 0, 0); o.scale.set(w, h, w); o.updateMatrix(); P.setMatrixAt(i, o.matrix); }); P.castShadow = true; P.computeBoundingSphere(); out.push(P);
  out.stats = Object.fromEntries([...Object.entries(groups), ...Object.entries(teeth), ['trees', trees], ['palms', palms]].map(([k, v]) => [k, v.length])); return out;
}
