// Delphi: the lie of the land and a small kit of Greek building parts, shared by the ancient and the modern view.
//
// [S] outlines and places of the buildings: OpenStreetMap (ODbL); enclosure wall, theatre centre and smaller things: plan by Tomisti (CC BY-SA 4.0), laid over it (they agree to about 3-5 m)
// [S] temple 60.32 x 23.82 m, 6 x 15 Doric columns; theatre about 35 rows    [C] exact heights of terraces (the free height data is coarse), all heights of small buildings
import { statue } from '../../people.js';
import * as THREE from 'three';
import { photos, SURFACE, TILT } from '../../surfaces.js';
import { breathe, loadTexture } from '../../earth.js';
import { NOISE, noise } from '../hezekiah/tunnel.js';

export const R = 400, T = -2.5;                                     // reach of the hand-made ground; height of the temple terrace
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
/** drawing (pixels) -> metres */
export const px = (u, v) => [0.136777 * u + 0.078854 * v - 172.794, -0.078854 * u + 0.136777 * v - 5.906];
export const RECT = { // four corners in metres
  temple: [[-15.2, 36.8], [29.5, -2], [12.6, -21.3], [-32.1, 17.5]], altar: [[32.1, -25.8], [29.7, -23.7], [33.1, -19.7], [35.6, -21.8]],
  athens: [[2, 58], [9.9, 54.4], [12.5, 60.1], [4.6, 63.7]], siphnos: [[24.7, 84.4], [31.9, 82.3], [30.6, 77.6], [23.4, 79.7]], sikyon: [[37.9, 75.6], [45.9, 74.3], [46.7, 79.4], [38.7, 80.6]],
  thebes: [[-1.2, 100.1], [8.8, 94.6], [5.7, 88.9], [-4.3, 94.3]], boeotia: [[1.1, 79.6], [3.9, 83.1], [9.5, 78.7], [6.7, 75.1]], megara: [[20.2, 69.2], [21.9, 73.6], [29.5, 70.7], [27.7, 66.2]],
  potidaea: [[-1.1, 74.6], [4.7, 70.4], [1.3, 65.7], [-4.5, 69.8]], knidos: [[43, 64.6], [49, 62.1], [46.3, 55.5], [40.2, 57.9]], corinth: [[61.2, 17.1], [64.9, 14.9], [58.9, 4.9], [55.2, 7.1]],
  cyrene: [[82.9, 18.4], [87.4, 16.1], [83.9, 9.3], [79.4, 11.6]], akanthos: [[37.1, -41.3], [40.3, -44.2], [35.3, -49.6], [32.1, -46.7]], council: [[11.7, 45.2], [11.7, 51], [23.7, 50.9], [23.7, 45.1]],
  prytaneion: [[77.4, 6.2], [85.2, 1.8], [82, -3.8], [74.2, 0.7]], lesche: [[-22.4, -77.3], [-18.1, -71.8], [-5, -82], [-9.4, -87.5]], daochos: [[4.7, -44.8], [7.5, -41.3], [16.1, -48.2], [13.3, -51.7]],
  stoaAthens: [[31.5, 14.1], [33.7, 16.6], [49.2, 3.7], [47, 1.1]], stoaAttalos: [[32.7, -65.6], [36.4, -55.8], [64.2, -66.1], [60.4, -76]], stoaWest: [[-127.6, 57.9], [-70.7, 25.8], [-63, 39.4], [-119.9, 71.5]],
  sparta: [[81.4, 58.3], [96.5, 47.2], [93.4, 42.9], [78.2, 54]], marathon: [[91.7, 64], [107.2, 55], [106.2, 53.2], [90.7, 62.3]], taras: [[54.7, 77.5], [64, 75.4], [63.2, 71.8], [53.9, 73.9]],
  bull: [[97.1, 45.2], [98.8, 47.8], [102.8, 45.2], [101.1, 42.6]], naxos: [[22.2, 33.1], [24.4, 31.3], [22, 28.5], [19.8, 30.4]], neoptolemos: [[23, -48.4], [31.4, -54.9], [27, -60.7], [18.5, -54.2]],
  dionysos: [[-20.6, -40], [-14.5, -44.5], [-19.5, -51.5], [-25.6, -47]],
};
/** centre, length u, width v and turn of a rectangle; its +u end points toward "to" */
export function rect(q, to) {
  const c = [0, 1].map(k => q.reduce((s, p) => s + p[k], 0) / 4), e = [[q[1][0] - q[0][0], q[1][1] - q[0][1]], [q[2][0] - q[1][0], q[2][1] - q[1][1]]], l = e.map(p => Math.hypot(...p)); let k = l[0] > l[1] ? 0 : 1, d = e[k].map(x => x / l[k]);
  if (to && d[0] * (to[0] - c[0]) + d[1] * (to[1] - c[1]) < 0) d = d.map(x => -x); return { x: c[0], z: c[1], u: l[k], v: l[1 - k], ry: Math.atan2(-d[1], d[0]) };
}
export const local = (o, u, v) => [o.x + Math.cos(o.ry) * u + Math.sin(o.ry) * v, o.z - Math.sin(o.ry) * u + Math.cos(o.ry) * v];
export const into = (o, x, z) => { const a = x - o.x, b = z - o.z, c = Math.cos(o.ry), s = Math.sin(o.ry); return [a * c - b * s, a * s + b * c]; };
export const TEMPLE = { ...rect(RECT.temple, [60, -50]), u: 60.32, v: 23.82 };
export const THEATRE = { x: -52.5, z: -15, y: 18, ry: 0, up: Math.atan2(-0.866, -0.5), r0: 9.3, rows: 35, tread: 0.76, rise: 0.37 };
export const STADIUM = { x: -284, z: -31.5, u: 178, v: 27, ry: Math.atan2(96.6, 155.5) };
export const WAY = [[128, 38], [114, 44], [98.3, 53.1], [84.2, 61.1], [70.6, 66.6], [54.4, 69.9], [37.6, 72.9], [26.9, 76.1], [19.3, 76.9], [15.5, 73.5], [15.7, 68.5], [18.1, 64.1], [27.1, 52], [36.5, 36.9], [42.4, 24.9], [46.5, 16.5], [54.5, 6.8], [57, -4], [53, -15], [45, -24], [39.5, -27]];
export const WALL = [[1348, 1155], [1372, 860], [1372, 500], [1372, 330], [1367, 47], [1180, 52], [807, 88]].map(p => px(...p)), WALL2 = [[527, 400], [540, 760], [557, 1110], [810, 1135], [990, 1210], [1260, 1272], [1343, 1267], [1346, 1215]].map(p => px(...p));
export const inWalls = (x, z) => { const P = [...WALL, ...WALL2]; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
export const toLine = (L, x, z) => { let m = [1e9, 0]; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), h = Math.hypot(x - a - u * t, z - b - v * t); if (h < m[0]) m = [h, i - 1 + t]; } return m; };

/** the shaped ground: terraces, road, theatre hollow and stadium cut into the real slope */
export function land(ground) {
  const terrace = { x: 5.5, z: 6.5, u: 77, v: 42, ry: TEMPLE.ry }, forecourt = { x: 33, z: -17, u: 24, v: 26, ry: TEMPLE.ry }, halos = { x: 33, z: 36, u: 30, v: 20, ry: TEMPLE.ry }, pads = [];
  const pad = (o, y, soft, grow = 0.8) => pads.push({ ...o, y, soft, grow, reach: Math.hypot(o.u, o.v) / 2 + soft + grow });
  const out = (o, x, z, g = 0) => { const [u, v] = into(o, x, z); return Math.hypot(Math.max(0, Math.abs(u) - o.u / 2 - g), Math.max(0, Math.abs(v) - o.v / 2 - g)); };
  pad(halos, T - 7, 11); const yOf = {};
  for (const [k, q] of Object.entries(RECT)) { if (['temple', 'altar', 'stoaAthens', 'naxos', 'daochos'].includes(k)) continue; const o = rect(q); yOf[k] = ground(o.x, o.z); if (['council'].includes(k)) yOf[k] = T - 8.2; pad(o, yOf[k], k.startsWith('stoa') || k === 'lesche' ? 4.5 : 2.6, 1); }
  pad(STADIUM, (yOf.stadium = ground(STADIUM.x, STADIUM.z) + 1), 16, 3);
  const base = (x, z) => { let h = ground(x, z); for (const p of pads) { if (Math.abs(x - p.x) > p.reach || Math.abs(z - p.z) > p.reach) continue; h = mix(h, p.y, 1 - smooth(0, p.soft, out(p, x, z, p.grow))); } return h; };
  const way = WAY.map(([x, z]) => base(x, z)); way.splice(-3, 3, T - 1.6, T - 0.4, T); way[17] = T - 3.4; way[16] = T - 5.4; way[15] = T - 6.6; way[14] = T - 7; for (let n = 0; n < 6; n++) for (let i = 1; i < 14; i++) way[i] = (way[i - 1] + way[i] * 2 + way[i + 1]) / 4;
  function height(x, z) {
    let h = base(x, z); if (Math.hypot(x, z) > R - 2) return ground(x, z);
    const t = Math.min(out(terrace, x, z), out(forecourt, x, z)); if (t < 14) { const [, v] = into(TEMPLE, x, z); h = mix(h, T, 1 - smooth(0, v < 0 ? 2.2 : 1.2, t)); }
    const [d, s] = toLine(WAY, x, z), i = Math.min(WAY.length - 2, s | 0), y = mix(way[i], way[i + 1], s - i); if (d < 7) h = mix(h, y, 1 - smooth(2.1, 5.5, d));
    const a = x - THEATRE.x, b = z - THEATRE.z, r = Math.hypot(a, b); if (r < 60) { const up = Math.cos(Math.atan2(b, a) - THEATRE.up), bowl = THEATRE.y + Math.max(0, r - THEATRE.r0) * 0.47 * smooth(-0.35, -0.1, up) - 0.7; h = mix(h, bowl, 1 - smooth(37.5, 47, r)); if (up < -0.1) h = Math.min(h, mix(THEATRE.y, h, smooth(15, 30, r))); }
    return mix(h, ground(x, z), smooth(R - 40, R - 4, Math.hypot(x, z)));
  }
  return { height, yOf, way, terrace, forecourt, halos };
}
/** ground mesh: the terrain picture itself, tinted where people walk */
export async function groundMesh(L, meta, tint, { bare = false } = {}) {
  const S = 420, rad = [0]; let r = 1; while (r < R + 3) { rad.push(r); r += r < 135 ? 1.15 : Math.min(7, (r - 135) * 0.05 + 1.15); }
  const n = rad.length * S, p = new Float32Array(n * 3), uv = new Float32Array(n * 2), c = new Float32Array(n * 3), ix = [], lv = meta.levels.at(-1), q = lv.rect, D = Math.PI / 180, mx = lon => (lon + 180) / 360, my = lat => (1 - Math.asinh(Math.tan(lat * D)) / Math.PI) / 2;
  for (let j = 0; j < rad.length; j++) { await breathe(); for (let i = 0; i < S; i++) {
    const a = i / S * 6.28318531, x = Math.cos(a) * rad[j], z = Math.sin(a) * rad[j], k = j * S + i, col = tint(x, z); p.set([x, L.height(x, z), z], k * 3); c.set(col, k * 3);
    uv.set([(mx(meta.lon + x / (6371000 * Math.cos(meta.lat * D)) / D) - q[0]) / (q[2] - q[0]), 1 - (my(meta.lat - z / 6371000 / D) - q[1]) / (q[3] - q[1])], k * 2);
    if (j) { const e = (i + 1) % S, m = k - S, m2 = (j - 1) * S + e, k2 = j * S + e; ix.push(m, k2, k, m, m2, k2); }
  } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(S * 5) < 0) { g.setIndex(ix.reverse()); g.computeVertexNormals(); }
  const N = g.attributes.normal; for (let k = 0; k < n; k++) { const e = smooth(R - 60, R - 5, rad[k / S | 0]) * 0.9 + 0.1, v = new THREE.Vector3(N.getX(k), N.getY(k), N.getZ(k)).lerp(new THREE.Vector3(0, 1, 0), e).normalize(); N.setXYZ(k, v.x, v.y, v.z); }
  const m = new THREE.MeshStandardMaterial({ map: await loadTexture(lv.img, 8), vertexColors: true, roughness: 1 }), PH = await photos('soil', 'rock', 'grass');
  m.onBeforeCompile = s => { Object.assign(s.uniforms, PH);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG,vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position; vU=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG,vU; ${NOISE} ${SURFACE(['soil','rock','grass'])}`).replace('#include <normal_fragment_maps>', TILT('mat3(viewMatrix)')).replace('#include <color_fragment>', `
      { float st=smoothstep(.80,.62,normalize(vU).y); vec2 w=vec2(vG.x-vG.z,vG.y*1.6); float ro=n2(w*.35)*.45+n2(w*1.3)*.35+n2(w*5.+vG.x)*.2; vec3 rock=mix(vec3(.30,.245,.165),vec3(.47,.41,.31),ro); ${bare ? 'rock=mix(vec3(.40,.315,.205),vec3(.66,.555,.40),ro); rock*=.86+.22*n2(vec2(vG.x*.15+vG.z*.15,vG.y*2.2));' : 'rock=mix(rock,vec3(.17,.19,.09),smoothstep(.55,.7,n2(vG.xz*.5+vG.y*.3))*.7);'} diffuseColor.rgb=mix(diffuseColor.rgb,rock,st*.9);
        float d=max(length(fwidth(vG.xz)),.004); float fine=(n2(vG.xz*1.3)-.5)*.35*(1.-smoothstep(.3,1.,d))+(n2(vG.xz*6.)-.5)*.35*(1.-smoothstep(.05,.2,d))+(n2(vG.xz*37.)-.5)*.35*(1.-smoothstep(.008,.035,d)); diffuseColor.rgb*=1.+fine*.5; float walk=smoothstep(1.12,1.4,vColor.r); diffuseColor.rgb*=mix(mix(flat2(uS_grass,vG.xz,3.1,1.0),flat2(uS_soil,vG.xz,3.4,.95),walk),1.,st); if(st>.01) diffuseColor.rgb*=mix(1.,wrap3(uS_rock,vG,normalize(vU),9.,1.1),st); }
      #include <color_fragment>`)
      // far off and at its rim the ground turns into the plain terrain picture around it, haze included
      .replace('#include <opaque_fragment>', `{ float far=length(vViewPosition), k=max(smoothstep(600.,2600.,far),smoothstep(${(R - 70).toFixed(1)},${(R - 4).toFixed(1)},length(vG.xz))); outgoingLight=mix(outgoingLight,texture2D(map,vMapUv).rgb,k); outgoingLight=mix(outgoingLight,vec3(.55,.66,.78),1.-exp(-far/120000.)); }
      #include <opaque_fragment>`);
  };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = 'ground'; return o;
}

export const K = { PLAIN: 0, ASHLAR: 1, ROOF: 2, POLY: 3, FRIEZE: 4, PAVE: 5, METAL: 6, STUCCO: 7, DOOR: 8 };
async function skin(turn = 0.7147) {
  const TC = Math.cos(turn).toFixed(4), TS = Math.sin(turn).toFixed(4);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92 }), P = await photos('plaster', 'tiles', 'blocks', 'rock');
  m.onBeforeCompile = s => { Object.assign(s.uniforms, P);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying vec3 vL,vS,vF,vW; varying float vK; varying mat3 vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vM=normalMatrix*mat3(instanceMatrix[0].xyz/vS.x,instanceMatrix[1].xyz/vS.y,instanceMatrix[2].xyz/vS.z); vL=position*vS; vF=normal; vK=aK; vW=(instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL,vS,vF,vW; varying float vK; varying mat3 vM; ${NOISE} ${SURFACE(['plaster','tiles','blocks','rock'])}
      float ln(float x,float w,float p){ return 1.-smoothstep(w,w+p,abs(x)); }
      vec2 cell2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 c=diffuseColor.rgb,f=abs(vF); int k=int(vK+.5); float p=max(length(fwidth(vW))*.7,.002); bool top=f.y>.6; float u=f.x>f.z?vL.z:vL.x, y=vL.y;
        vec3 q=vW+vW.yzx*.37; float g=n2(q.xz*.8+q.y)*.5+n2(q.xy*4.1)*.3+n2(q.zy*17.)*.2*(1.-smoothstep(.02,.08,p));
        if(k!=6&&k!=8) c*=.80+.38*g;
        if(k!=6&&k!=8&&k!=2) c*=1.-.13*smoothstep(.5,.8,n2(vec2((vW.x+vW.z)*1.9,vW.y*.22)))*(top?.3:1.);
        if(k==1&&!top){ float r=floor(vW.y/.5), a=abs(fract(vW.y/.5)-.5)*.5, b=abs(fract(u/1.3+r*.5)-.5)*1.3; c*=1.-.42*max(ln(a-.25,.007,p),ln(b-.65,.007,p))*(1.-smoothstep(.1,.45,p)); c*=.93+.14*n2(vec2(r*3.1,floor(u/1.3+r*.5)*5.3)); }
        if(k==3&&!top){ vec2 w=vec2(u,vW.y)/1.05,i=floor(w); float a=9.,b=9.,id=0.; for(int e=-1;e<2;e++)for(int o=-1;o<2;o++){ vec2 t=i+vec2(o,e),h=cell2(t); float d=length(t+h*.8+.1-w); if(d<a){b=a;a=d;id=h.x;}else if(d<b)b=d; } c*=(.86+.26*id)*(1.-.5*(1.-smoothstep(.015,.05+p*2.,b-a))*(1.-smoothstep(.15,.6,p))); }
        if(k==2){ float across=vL.x, w=1.-smoothstep(.12,.4,p); float r=(f.y>.2?vL.z:vL.y)*1.05; vec3 q=texture2D(uS_tiles,vec2(across,r*sign(vF.z+.001))/7.6+vW.zx*0.).xyz; gTilt+=1.1*vec3(q.x*2.-1.,0.,-(q.y*2.-1.)*sign(vF.z+.001)); c*=.50+1.0*q.z; c=mix(c,c*vec3(.86,.93,1.),smoothstep(.55,.35,q.z)*.6); c*=.90+.2*n2(floor(vec2(across/.9,r/1.7))*3.3); }
        if(k==4&&!top){ float P=vS.y*1.43, x=abs(fract(u/P+.5)-.5)*P, tw=vS.y*.30; float w=1.-smoothstep(.2,.8,p); if(x<tw&&y<vS.y*.36&&y>-vS.y*.5) c=mix(c,vec3(.055,.10,.22),.85*w)*(1.-.35*w*ln(abs(x-tw*.45)-.0,tw*.10,p)); else c=mix(c,vec3(.66,.60,.50)*(.8+.3*g),.5*w); if(y<-vS.y*.44) c=mix(c,vec3(.36,.07,.05),.8*w); }
        if(k==5){ vec2 t=vW.xz*mat2(${TC},-${TS},${TS},${TC})/vec2(1.5,1.1); t.x+=.5*floor(t.y); vec2 e=abs(fract(t)-.5); c*=1.-.35*max(ln(e.x-.5,.012,p),ln(e.y-.5,.014,p))*(1.-smoothstep(.1,.5,p)); c*=.90+.2*n2(floor(t)*4.7); }
        if(k==7) c*=1.-.25*(1.-smoothstep(.0,.9,vL.y+vS.y*.5));
        if(k==8){ c*=1.-.5*max(ln(abs(u),.015,p),ln(abs(fract(y/.9)-.5)*.9-.45,.02,p)); }
        vec3 o=vL+fract(vS.zxy*3.71)*5.; if(k==0||k==1||k==4||k==5) c*=face3(uS_blocks,o,vF,k==5?2.6:7.3,k==0?.22:.30)*face3(uS_plaster,o,vF,.9,.35); if(k==3) c*=face3(uS_rock,o,vF,2.4,.55); if(k==7) c*=face3(uS_plaster,o,vF,1.7,.8);
        diffuseColor.rgb=c; }`)
      .replace('#include <normal_fragment_maps>', TILT('vM')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(int(vK+.5)==6) roughnessFactor=.42;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(int(vK+.5)==6) metalnessFactor=.45;');
  };
  return m;
}
const lathe = (P, n, flute = 0) => { const g = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), n); if (flute) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), t = Math.atan2(z, x), k = 1 - flute * Math.abs(Math.sin(t * 10)); a.setX(i, x * k); a.setZ(i, z * k); } g.computeVertexNormals(); } return g; };
const SHAPES = {
  box: () => new THREE.BoxGeometry(1, 1, 1), column: () => lathe([[0.5, 0], [0.497, 0.2], [0.482, 0.45], [0.452, 0.7], [0.405, 1]], 80, 0.055), shaft: () => lathe([[0.5, 0], [0.49, 0.4], [0.42, 1]], 18), drum: () => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 26); g.translate(0, 0.5, 0); return g; },
  jar: () => lathe([[0.06, 0], [0.2, 0.05], [0.42, 0.3], [0.5, 0.55], [0.42, 0.72], [0.2, 0.84], [0.17, 0.93], [0.24, 1], [0.15, 0.99]], 14),
  echinus: () => lathe([[0.36, 0], [0.39, 0.18], [0.47, 0.55], [0.5, 0.85], [0.48, 1]], 26), gable: () => { const g = new THREE.BufferGeometry(), a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 1, 0], d = [-0.5, 1, 0], e = [-0.5, 0, -0.5], f = [0.5, 0, -0.5]; g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, f, e, d, f, d, c, b, f, c, e, a, d, a, e, f, a, f, b].flat(), 3)); g.computeVertexNormals(); return g; },
  disc: () => { const g = new THREE.SphereGeometry(0.5, 16, 8); return g; },
  crown: () => { const g = new THREE.IcosahedronGeometry(0.5, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(a, i), k = 0.78 + 0.5 * noise(v.x * 5 + v.y * 3 + 7, v.z * 5 - v.y * 4 + 3); a.setXYZ(i, v.x * k, v.y * k, v.z * k); v.normalize(); v.y = v.y * 0.8 + 0.25; v.normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); } return g; },
  cypress: () => lathe([[0.02, 0], [0.3, 0.07], [0.48, 0.25], [0.5, 0.42], [0.36, 0.7], [0.15, 0.92], [0, 1]], 9),
  person: () => statue(), personFar: () => statue('talker', 2),
};
export const lin = h => new THREE.Color(h);
export class Kit {
  constructor(seed = 5) { this.l = {}; let a = seed; this.r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; this.rr = (p, q) => p + this.r() * (q - p); }
  /** y is the foot of the thing, whatever its shape */
  add(s, x, y, z, w, h, d, ry, c, k = 0, tone = 1, rx = 0, rz = 0) { (this.l[s] ??= []).push([x, s === 'box' || s === 'disc' || s === 'crown' ? y + h / 2 : y, z, w, h, d, ry, c, k, tone, rx, rz]); }
  box(...a) { this.add('box', ...a); }
  /** a paved area of any outline, its top at y */
  slab(pts, y, c, kind = K.PAVE, deep = 0.6, tone = 1) { (this.slabs ??= []).push({ pts, y, deep, c, kind, tone }); }
  /** the same inside a turned frame o */
  at(o, s, u, y, v, w, h, d, c, k, tone, turn = 0) { const [x, z] = local(o, u, v); this.add(s, x, y, z, w, h, d, o.ry + turn, c, k, tone); }
  /** eyes: [x, z] of the places people stand; statues far from all of them are drawn lighter */
  async meshes(eyes = [], turn) {
    const all = this.l.person ?? [], near = e => eyes.some(q => Math.hypot(q[0] - e[0], q[1] - e[2]) < 20); this.l.person = all.filter(near); this.l.personFar = all.filter(e => !near(e)); for (const s of ['person', 'personFar']) if (!this.l[s].length) delete this.l[s];
    const mat = await skin(turn), out = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(); mat.side = THREE.DoubleSide; const front = await skin(turn);
    for (const [s, L] of Object.entries(this.l)) { await breathe(); const g = await SHAPES[s](), m = new THREE.InstancedMesh(g, s === 'gable' ? front : front, L.length), k = new Float32Array(L.length); L.forEach((e, i) => { M.compose(P.set(e[0], e[1], e[2]), Q.setFromEuler(E.set(e[10], e[6], e[11], 'YXZ')), S.set(e[3], e[4], e[5])); m.setMatrixAt(i, M); m.setColorAt(i, C.copy(e[7]).multiplyScalar(e[9])); k[i] = e[8]; }); g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 1)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = s; out.push(m); }
    for (const { pts, y, deep, c, kind, tone } of this.slabs ?? []) { const q = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), { depth: deep, bevelEnabled: false }); q.rotateX(-Math.PI / 2); q.translate(0, y - deep, 0); q.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array([kind]), 1)); const m = new THREE.InstancedMesh(q, front, 1); m.setMatrixAt(0, M.identity()); m.setColorAt(0, C.copy(c).multiplyScalar(tone)); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.name = 'slab'; out.push(m); }
    mat.dispose(); return out;
  }
}
/** a Doric column with capital: foot y, lower thickness t, full height h */
export function doric(k, o, u, y, v, t, h, c, fluted = true) { const e = t * 0.42, a = t * 0.24; k.at(o, fluted ? 'column' : 'shaft', u, y, v, t, h - e - a, t, c, 0); k.at(o, 'echinus', u, y + h - e - a, v, t * 1.28, e, t * 1.28, c, 0); k.at(o, 'box', u, y + h - a, v, t * 1.32, a, t * 1.32, c, 0); }
/** steps: outer size u x v at the foot, ending at height y */
export function steps(k, o, u, v, y, n, rise, run, c, deep = 6) { for (let i = 0; i < n; i++) k.at(o, 'box', 0, i ? y - rise * (n - i) : y - rise * n - deep, 0, u - 2 * run * i, rise + (i ? 0 : deep), v - 2 * run * i, c, i ? 0 : K.ASHLAR, 1 + i * 0.015); }
/** roof with pediments over a block u x v; y = top of the frieze */
export function roof(k, o, u, v, y, pitch, tile, trim, paint) {
  const h = v / 2 * pitch, q = Math.max(0.12, v * 0.018); k.at(o, 'box', 0, y, 0, u + q * 5, q * 1.6, v + q * 5, trim, 0); k.at(o, 'gable', 0, y + q * 1.6, 0, u + q * 0.4, h * 0.94, v + q * 2, paint, 0, 1); k.at(o, 'gable', 0, y + q * 2.1, 0, u - v * 0.05, h + q * 0.9, v + q * 5.4, tile, K.ROOF);
  const l = Math.hypot(v / 2 + q * 2.6, h), a = Math.atan2(h, v / 2); for (const e of [-1, 1]) for (const s of [-1, 1]) { const [x, z] = local(o, e * (u / 2 + q * 0.9), s * (v / 4 + q)); k.add('box', x, y + q * 1.8 + h / 2 - q * 0.4, z, q * 3.4, q * 1.5, l + q, o.ry, trim, 0, 1.02, s * a); }
}
/** a treasury: small gabled building with two columns between its side walls; the front is at +u */
export function treasury(k, q, y, to, c, { h = 4.6, tile = lin('#a9714e'), paint = lin('#2d4a78'), ionic = false, plain = false } = {}) {
  const o = rect(q, to), u = o.u - 0.8, v = o.v - 0.8, w = 0.45, d = v - 2 * w; steps(k, o, o.u, o.v, y + 0.75, 3, 0.25, 0.22, c); const f = y + 0.75, L = u - 1.0, B = v - 0.9, por = Math.min(2.2, L * 0.32);
  for (const e of [-1, 1]) k.at(o, 'box', 0, f, e * (B / 2 - w / 2), L, h, w, c, K.ASHLAR); k.at(o, 'box', -L / 2 + w / 2, f, 0, w, h, B, c, K.ASHLAR); k.at(o, 'box', L / 2 - por, f, 0, w, h, B - w, c, K.ASHLAR, 0.97); k.at(o, 'box', L / 2 - por + w * 0.52, f, 0, 0.06, h * 0.72, B * 0.28, lin('#3a2414'), K.DOOR);
  if (!plain) for (const e of [-1, 1]) doric(k, o, L / 2 - 0.35, f, e * B * 0.155, B * 0.12, h, c, !ionic);
  k.at(o, 'box', 0, f + h, 0, L + 0.15, h * 0.12, B + 0.15, c, 0); k.at(o, 'box', 0, f + h * 1.12, 0, L + 0.12, h * 0.13, B + 0.12, c, K.FRIEZE); roof(k, o, L + 0.15, B + 0.15, f + h * 1.25, 0.27, tile, c, paint); return { o, f, L, B, h };
}
/** a stoa: long hall, open with columns toward "to" (a point); wall behind */
export function stoa(k, q, y, to, c, { h = 5, step = 3, tile = lin('#a9714e'), t = 0.62, fluted = true, ground = 0.6 } = {}) {
  const o = rect(q), [, v] = into(o, ...to), s = Math.sign(v), w = 0.6; steps(k, o, o.u, o.v, y + ground, 2, 0.3, 0.3, c); const f = y + ground, L = o.u - 1, B = o.v - 1;
  k.at(o, 'box', 0, f, -s * (B / 2 - w / 2), L, h, w, c, K.ASHLAR); for (const e of [-1, 1]) k.at(o, 'box', e * (L / 2 - w / 2), f, 0, w, h, B - 0.6, c, K.ASHLAR); const n = Math.max(2, Math.round((L - 3) / step)); for (let i = 0; i <= n; i++) doric(k, o, -L / 2 + 1.4 + (L - 2.8) * i / n, f, s * (B / 2 - 0.5), t, h, c, fluted);
  k.at(o, 'box', 0, f + h, 0, L + 0.1, h * 0.12, B + 0.1, c, 0); k.at(o, 'box', 0, f + h * 1.12, 0, L + 0.06, h * 0.12, B + 0.06, c, K.FRIEZE); roof(k, o, L + 0.1, B + 0.1, f + h * 1.24, 0.30, tile, c, c); return { o, f, s };
}
/** a wall that follows the ground */
export function wallAlong(k, L, H, pts, h, t, c, kind, skip = () => false, drop = 3) { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [d, e] = pts[i], l = Math.hypot(d - a, e - b), n = Math.max(1, Math.round(l / 4)), ry = Math.atan2(-(e - b), d - a); for (let j = 0; j < n; j++) { const x = a + (d - a) * (j + 0.5) / n, z = b + (e - b) * (j + 0.5) / n; if (skip(x, z, i, j)) continue; const g = Math.max(H(x + Math.sin(ry), z + Math.cos(ry)), H(x - Math.sin(ry), z - Math.cos(ry))), hh = typeof h === 'function' ? h(x, z) : h; k.box(x, g - drop, z, l / n + 0.06, hh + drop, t, ry, c, kind); } } }
/** the seats of the theatre as one stepped surface */
export async function seats(color, worn = 0, th = THEATRE) {
  const { x, y, z, up, r0, rows, tread, rise, gap = 27, half = 100, drop = 14, step = 0.5 } = th, A = half * Math.PI / 180, N = 120, p = [], ix = [], prof = [[r0 + 0.2, 0]]; let r = r0 + 1.1, h = 0.35; prof.push([r, 0]); for (let i = 0; i < rows; i++) { if (i === gap) { prof.push([r, h], [r + 1.6, h]); r += 1.6; h += step; } prof.push([r, h]); r += tread; prof.push([r, h]); h += rise; } prof.push([r, h + 1], [r + 0.9, h + 1], [r + 0.9, h - drop]);
  for (let j = 0; j <= N; j++) { if (j % 12 === 0) await breathe(); const a = up - A + 2 * A * j / N, c = Math.cos(a), s = Math.sin(a); prof.forEach(([q, g], i) => { const lift = worn * (noise(i * 0.8, j * 0.35) - 0.5) * 0.35; p.push(x + c * q, y + g + lift, z + s * q); }); }
  const n = prof.length; for (let j = 0; j < N; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g0.setIndex(ix); const g = g0.toNonIndexed(); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide }), PH = await photos('blocks'); m.onBeforeCompile = s => { Object.assign(s.uniforms, PH); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG; ${NOISE} ${SURFACE(['blocks'])}`).replace('#include <color_fragment>', `#include <color_fragment>
    diffuseColor.rgb*=flat2(uS_blocks,vG.xz+vG.y,2.7,.5); { vec2 q=vG.xz-vec2(${x.toFixed(2)},${z.toFixed(2)}); float a=atan(q.y,q.x)-(${up.toFixed(4)}); a=mod(a+3.14159,6.28318)-3.14159; float r=length(q), st=.4488, d=abs(fract(a/st)-.5)*st*r; float p=max(length(fwidth(q)),.004); diffuseColor.rgb*=.78+.42*(n2(q*.9)*.5+n2(q*5.)*.5); if(r>${(r0 + 1.1).toFixed(2)}&&d<.42) diffuseColor.rgb*=.80; float b=abs(fract(a*r0_(r)/1.2)-.5)*1.2; diffuseColor.rgb*=1.-.3*(1.-smoothstep(.0,.012+p,.6-b))*(1.-smoothstep(.08,.3,p)); }`).replace('void main() {', 'float r0_(float r){ return floor(r); }\nvoid main() {'); };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = 'seats'; return { mesh: o, top: r, high: h };
}
export { smooth, mix, noise };
