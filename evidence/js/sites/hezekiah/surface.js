// What lies above the tunnel: the line of its course drawn on the ground, and the city on the ridge, then or now.
import * as THREE from 'three';
import { path, noise } from './tunnel.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), rng = a => () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** the course drawn on the ground. "then" tells the story: two crews set out, meet, and the water runs. */
export function route(ground, then) {
  const pos = [], at = [], idx = [], n = path.n, k = 3; for (let i = 0, r = 0; i <= n; i += k, r++) { const p = path.P[i], t = path.T[i]; for (const u of [-1, 1]) { const x = p.x - t.z * u * 5, z = p.z + t.x * u * 5; pos.push(x, ground(p.x, p.z) + 3, z); at.push(i / n, u); } if (r) idx.push(r * 2 - 2, r * 2 - 1, r * 2 + 1, r * 2 - 2, r * 2 + 1, r * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx);
  const U = { t: { value: 0 }, M: { value: path.meet / path.length }, L: { value: path.length }, then: { value: then ? 1 : 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec2 at; varying vec2 q; void main(){ q=at; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 q; uniform float t,M,L,then; void main(){ float e=abs(q.y),core=smoothstep(.42,.28,e),glow=exp(-e*e*5.)*.45*(1.-smoothstep(.8,1.,e)); vec3 lamp=vec3(1.,.62,.18),blue=vec3(.24,.66,.98);
      float c=mod(t,19.),dig=min(c/8.,1.),run=clamp((c-9.2)/4.5,0.,1.),a=q.x*L,m=M*L; float from=q.x<M?a:L-a,all=q.x<M?m:L-m,done=dig*all;
      float cut=smoothstep(done+1.,done-1.,from),head=exp(-abs(from-done)*.10)*step(c,8.6),wet=smoothstep(run*(L+20.),run*(L+20.)-14.,a)*step(.001,run); float flash=exp(-pow((a-m)/16.,2.))*smoothstep(7.8,8.2,c)*smoothstep(10.2,8.4,c);
      if(then<.5){ cut=1.; head=0.; wet=1.; flash=0.; }
      vec3 k=mix(lamp,blue,wet); float flow=.78+.22*sin(a*.16-t*3.4); float o=core*mix(.20,.92,cut)+glow*cut; k=mix(k*mix(1.,flow,wet),vec3(1.,.93,.72),clamp(head*.9+flash,0.,1.)); o=max(o,(head+flash)*(1.-smoothstep(.5,1.,e))); if(then>.5) o*=1.-smoothstep(18.,19.,c)*.75;
      gl_FragColor=vec4(k,clamp(o,0.,1.)); 
      #include <colorspace_fragment>
    }` })); m.renderOrder = 15; m.frustumCulled = false; m.userData.tick = x => { U.t.value = x; }; return m;
}

class Solid { // flat-shaded walls and roofs in one mesh
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, k) { this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.c.push(...k); }
  quad(a, b, c, d, k, lo = k) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (const x of [lo, lo, k, lo, k, k]) this.c.push(...x); }
  mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, shadowSide: THREE.BackSide })); m.castShadow = m.receiveShadow = true; return m; }
}
const tone = (c, k) => c.map(v => v * k), lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function prism(S, poly, y0, y1, wall, roof, parapet = 0) { // poly: [[x,z],...]
  const n = poly.length, area = poly.reduce((a, p, i) => a + p[0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * p[1], 0), q = area > 0 ? poly : [...poly].reverse(), lo = tone(wall, 0.72);
  for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; S.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], wall, lo); }
  const pts = q.map(p => new THREE.Vector2(p[0], p[1])); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) S.tri([q[a][0], y1 - parapet, q[a][1]], [q[c][0], y1 - parapet, q[c][1]], [q[b][0], y1 - parapet, q[b][1]], roof);
}
const inside = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };

// The southeastern hill about 700 BCE. The line of the eastern wall is approximate; houses, lanes and heights are invented. [C]
const WALL = [[74, -262], [88, -190], [97, -135], [82, -80], [62, -20], [44, 40], [18, 110], [-18, 172], [-62, 214], [-108, 226], [-142, 200], [-146, 158]];
const CITY = [...WALL, [-128, 118], [-96, 52], [-74, -24], [-56, -104], [-42, -186], [-36, -262]];
export function ancientCity(ground) {
  const S = new Solid(), r = rng(5), mud = ['#b79c74', '#c2a983', '#a98d66', '#cbb591'].map(lin), stone = lin('#b3a184');
  for (let gz = -258; gz < 222; gz += 9.4) for (let gx = -230; gx < 100; gx += 9.8) {
    const x = gx + (noise(gx * 0.05, gz * 0.05) - 0.5) * 9, z = gz + (noise(gx * 0.05 + 40, gz * 0.05) - 0.5) * 9; if (!inside(CITY, x, z)) { let k = 0; for (let e = 10; e < 90 && !k; e += 10) if (inside(CITY, x + e, z)) k = e; if (!k || z > 150 || r() < 0.25 + k / 95) continue; } else if (r() < 0.10) continue; if (Math.hypot(x + 122, z - 158) < 17) continue; let near = 1e9; WALL.forEach((w, i) => { const e = WALL[i + 1]; if (!e) return; const dx = e[0] - w[0], dz = e[1] - w[1], t = Math.max(0, Math.min(1, ((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz))); near = Math.min(near, Math.hypot(x - w[0] - dx * t, z - w[1] - dz * t)); }); if (near < 8) continue;
    const a = Math.atan2(ground(x, z + 6) - ground(x, z - 6), ground(x + 6, z) - ground(x - 6, z)) + (r() - 0.5) * 0.3, w = 6 + r() * 2.6, d = 5.6 + r() * 2.6, c = Math.cos(a), s = Math.sin(a), B = (u, v, ow, od) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = u + i * ow / 2, q = v + j * od / 2; return [x + p * c - q * s, z + p * s + q * c]; });
    const P = B(0, 0, w, d), lo = Math.min(...P.map(p => ground(...p))), hi = Math.max(...P.map(p => ground(...p))), h = hi + 2.5 + r() * 0.7, k = tone(mud[r() * 4 | 0], 0.85 + r() * 0.3); prism(S, P, lo - 1, h, k, tone(k, 0.86), 0.45);
    if (r() < 0.45) prism(S, B(w * 0.2, 0, w * 0.55, d * 0.94), h - 0.4, h + 2.3, k, tone(k, 0.9), 0.4);
  }
  // the wall: short straight lengths that step down with the slope, and towers
  WALL.slice(1).forEach((b, i) => { const a = WALL[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 9), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let j = 0; j < n; j++) { const p = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], u = p(j / n), v = p((j + 1) / n), q = [[u, 1], [v, 1], [v, -1], [u, -1]].map(([e, sd]) => [e[0] - t[1] * sd * 2.2, e[1] + t[0] * sd * 2.2]), g = q.map(e => ground(...e)); prism(S, q, Math.min(...g) - 1.5, Math.max(...g) + 5.2, tone(stone, 0.95 + r() * 0.08), tone(stone, 0.9)); }
    const g = ground(...a), T = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [a[0] + t[0] * u * 4 - t[1] * v * 4, a[1] + t[1] * u * 4 + t[0] * v * 4]); prism(S, T, g - 4, g + 8, stone, tone(stone, 0.85), 0.8); });
  // the towers that guarded the spring [S: excavated by Reich and Shukron]; size simplified
  { const g = ground(104, -115), T = [[92, -128], [116, -126], [115, -103], [91, -105]]; prism(S, T, g - 5, g + 7, tone(stone, 1.05), tone(stone, 0.85), 0.9); }
  const out = [S.mesh(), pool(ground)]; return out;
}
function pool(ground) { const m = new THREE.Mesh(new THREE.PlaneGeometry(20, 15), new THREE.MeshStandardMaterial({ color: 0x2d5d63, roughness: 0.15 })); m.rotation.x = -Math.PI / 2; m.position.set(-122, ground(-122, 158) + 0.9, 158); return m; }

/** today's buildings: true footprints from OpenStreetMap, plain blocks with guessed heights */
export function modernCity(ground, data) {
  const S = new Solid(), r = rng(8), wall = ['#d9ceb6', '#cfc2a6', '#e2d9c5', '#c6b899'].map(lin), out = [];
  for (const [dome, h0, c] of data) {
    const P = []; for (let i = 0; i < c.length; i += 2) P.push([c[i] / 10, c[i + 1] / 10]); const g = P.map(p => ground(...p)), lo = Math.min(...g), hi = Math.max(...g), k = tone(wall[r() * 4 | 0], 0.86 + r() * 0.2), h = dome ? 10 : h0 || 3.4 + (r() * 3 | 0) * 2.9;
    prism(S, P, lo - 1, hi + h, dome ? lin('#4f7f9a') : k, dome ? lin('#8a8f90') : tone(k, 0.80 + r() * 0.2), dome ? 0 : 0.5);
    if (dome) { const x = P.reduce((a, p) => a + p[0], 0) / P.length, z = P.reduce((a, p) => a + p[1], 0) / P.length, d = new THREE.Mesh(new THREE.SphereGeometry(10.5, 32, 16, 0, 6.2832, 0, 1.75), new THREE.MeshStandardMaterial({ color: 0xd9a12c, roughness: 0.35, metalness: 0.45 })); d.scale.y = 1.12; d.position.set(x, hi + h + 6, z); const dr = new THREE.Mesh(new THREE.CylinderGeometry(10.3, 10.3, 7, 32), new THREE.MeshStandardMaterial({ color: 0x3f7088, roughness: 0.8 })); dr.position.set(x, hi + h + 2, z); d.castShadow = dr.castShadow = true; out.push(d, dr); }
  }
  out.push(S.mesh()); return out;
}
