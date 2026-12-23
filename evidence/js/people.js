// People for every place: sculpted bodies in settled cloth, baked by tools/bake_people.py (bodies: MakeHuman, CC0).
import * as THREE from 'three';
import { asset, breathe } from './earth.js';
export const SKIN = ['#a87c60', '#b58a6c', '#93694f', '#bf9678', '#7d5641'], HAIR = ['#17110d', '#241810', '#0f0c0a', '#3a2718', '#77706a'];
let list; const got = {};
const one = async name => { list ??= fetch(asset('people/people.json')).then(r => r.json()); const [info, bin] = await Promise.all([list, fetch(asset(`people/${name}.bin`)).then(r => r.arrayBuffer())]), out = info[name].map(l => { const g = new THREE.BufferGeometry(), at = (A, o, n, s, norm) => new THREE.BufferAttribute(new A(bin, o, n * s), s, norm);
  g.setAttribute('position', at(Int16Array, l.p, l.verts, 4, true)); g.setAttribute('normal', at(Int8Array, l.n, l.verts, 4, true)); g.setAttribute('aKind', at(Uint8Array, l.a, l.verts, 4, false)); g.setIndex(at(l.wide ? Uint32Array : Uint16Array, l.i, l.tris * 3, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9 / SCALE, 0), 1.6 / SCALE); return g; }); await breathe(); return out; };
/** names of the figures wanted → {name: [finest … lightest]} */
export const loadPeople = async (names = [...MEN, ...WOMEN, ...CHILDREN, 'seated']) => Object.fromEntries(await Promise.all(names.map(async n => [n, await (got[n] ??= one(n))])));
export const SCALE = 32767 / 12000;      // baked in steps of 1/12000 m
export const MOVE = { still: 0, walk: 1, pass: 2, pick: 3, carve: 4, sling: 5, idle: 6, talk: 7 };
// aMove: phase, pace (radians a second), size, kind of movement (MOVE). Arms and what they hold carry their share in aKind.z.
const MOVING = `attribute vec4 aKind, aMove, aHead; uniform float uTime;
  float h1(float x){ return fract(sin(x*91.37)*4371.3); }
  void sw(inout vec3 p,inout vec3 n,vec2 v,float a){ float c=cos(a),s=sin(a); vec2 q=p.yz-v; p.yz=v+vec2(q.x*c+q.y*s,-q.x*s+q.y*c); n.yz=vec2(n.y*c+n.z*s,-n.y*s+n.z*c); }
  void ty(inout vec3 p,inout vec3 n,vec2 v,float a){ float c=cos(a),s=sin(a); vec2 q=p.xz-v; p.xz=v+vec2(q.x*c+q.y*s,-q.x*s+q.y*c); n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c); }
  vec4 kindOf(){ float side=floor(aKind.x/16.+.02); return vec4(aKind.x-side*16.,aKind.y/255.,side>.5?0.:aKind.z/255.,aKind.w/255.); }
  void move(inout vec3 p,inout vec3 n){ int m=int(aMove.w+.5); if(m==0) return; float ph=aMove.x+uTime*aMove.y,s=sin(ph),side=floor(aKind.x/16.+.02),k=aKind.x-side*16.,arm=side>.5?aKind.z/255.:0.,L=side<1.5?1.:-1.,up=smoothstep(.86,1.04,p.y); vec2 sh=vec2(1.36,0.),hip=vec2(.92,0.);
    if(m==1){ float sd=smoothstep(-.07,.07,p.x)*2.-1.,lg=max(0.,.90-p.y)*(1.-arm),a=aMove.z*s*sd,lift=max(0.,cos(ph)*sd); if(arm>0.) sw(p,n,sh,-aMove.z*.8*s*L*arm); p.z+=lg*sin(a); p.y+=lg*(1.-cos(a))+lift*.10*smoothstep(.55,.05,p.y)*(1.-arm)-.018*abs(s); p.z-=lift*.12*smoothstep(.5,.05,p.y)*(1.-arm); }   // legs and hem from the hip, arms from the shoulder
    if(m==2){ if(k>7.5&&k<8.5&&cos(ph)<=0.) p=vec3(0.,1.1,0.); else { if(arm>0.) sw(p,n,sh,.10*cos(2.*ph)*arm); sw(p,n,hip,-.10*up); ty(p,n,vec2(0.),aMove.z*s*1.05*max(up,.22*smoothstep(.0,.8,p.y))); } }   // turning with a stone, turning back without
    if(m==3){ if(arm>0.) sw(p,n,sh,((.35+1.0*s)*aMove.z-(aMove.z<.7?.38:0.))*arm); sw(p,n,hip,(-.40+.30*s)*aMove.z*up); }   // swinging a pick
    if(m==4){ if(arm>0.&&L<0.) sw(p,n,sh,.26*max(-.5,s)*aMove.z*arm); if(up>0.) sw(p,n,hip,.015*s*up); }   // mallet on chisel
    if(m==5&&k>8.5&&k<9.5) ty(p,n,vec2(-.28,.09),uTime*9.+aMove.x);
    if(m==6||m==7||m==5){ float t=uTime*aMove.y, f=aMove.x, still=m==5?.4:1.;
      if(aHead.w>0.){ float b=t*.23+f*3.1,i=floor(b),g=smoothstep(0.,.16,b-i),a=mix(h1(i-1.+f),h1(i+f),g)-.5; vec2 c=p.xz-aHead.xz; float w=smoothstep(aHead.y-.05,aHead.y+.07,p.y)*(1.-smoothstep(.17,.27,length(c)))*(1.-arm);   // looks one way, rests, looks another
        ty(p,n,aHead.xz,a*1.15*aHead.w*w); sw(p,n,vec2(aHead.y,aHead.z),(.05*sin(t*.9+f)+(m==7?.05*sin(t*3.1+f):0.))*w*aHead.w); }
      if(m==7&&arm>0.&&L<0.){ float g=smoothstep(-.1,.7,sin(t*.42+f*2.)); sw(p,n,sh,(.13+.11*sin(t*2.3+f)+.05*sin(t*3.7))*g*arm); }   // a hand that makes the point, then drops
      ty(p,n,vec2(0.),.085*sin(t*.41+f*1.7)*smoothstep(.55,1.25,p.y)*still);
      p.z+=.005*sin(t*1.45+f)*smoothstep(.95,1.25,p.y); p.x+=.024*sin(t*.53+f)*smoothstep(0.,1.,p.y)*still; } }`;
/** one material for all: skin, hair, cloth with a woven grain, leather, eyes, scale coats, iron; colours come from each person */
export function peopleMaterial(uTime = { value: 0 }) {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${MOVING} attribute vec3 cSkin, cHair, cTunic, cMantle; varying vec4 vK; varying vec3 vO, cA, cB, cC, cD;`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vO=position*${SCALE.toFixed(6)}; vec3 mP=vO; move(mP,objectNormal);`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vK=kindOf(); transformed=mP/${SCALE.toFixed(6)}; cA=cSkin; cB=cHair; cC=cTunic; cD=cMantle;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vK; varying vec3 vO, cA, cB, cC, cD; float pRough, pMetal;
      float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
    .replace('#include <color_fragment>', `
      float k=floor(vK.x+.5), px=length(fwidth(vO)), fine=clamp(1.5-px*260.,0.,1.); vec3 c; pRough=.88; pMetal=0.;
      if(k<.5){ float f=n3(vO*46.); c=cA*(.90+.2*f); c=mix(c,c*vec3(1.12,.74,.68),vK.z*.75); float str=n3(vO*vec3(230.,60.,230.)); float hair=smoothstep(.22,.62,vK.y+(str-.5)*.34*fine); c=mix(c,cB*(.6+.9*str*fine+.45*(1.-fine)),hair); pRough=mix(.56,.72,hair); }
      else if(k<3.5){ c=k<2.5?cC:cD; float w=n3(vec3(vO.xz*420.,vO.y*55.))*.5+n3(vec3(vO.xz*60.,vO.y*430.))*.5; c*=mix(1.,.80+.4*w,fine)*(.92+.16*n3(vO*9.)); c*=mix(.86,1.,smoothstep(.12,.55,vO.y+.1*n3(vO*14.))); if(!gl_FrontFacing) c*=.72; pRough=.95; }
      else if(k<4.5){ c=vec3(.17,.105,.06)*(.75+.5*n3(vO*60.)); pRough=.7; }
      else if(k>5.5&&k<6.5){ c=vec3(.50,.25,.13)*(.75+.5*n3(vO*60.)); pRough=.8; }
      else if(k>6.5&&k<7.5) c=vec3(.42,.29,.14)*(.55+.75*step(.35,fract(vO.y*48.+step(.5,fract(atan(vO.x,vO.z)*7.))*.5)));
      else if(k>7.5&&k<8.5) c=vec3(.56,.52,.44)*(.7+.45*n3(vO*30.));
      else if(k>8.5&&k<9.5) c=vec3(.28,.19,.11);
      else if(k>9.5&&k<10.5){ float rw=floor(vO.y*34.); vec2 q=vec2(fract(atan(vO.z,vO.x)*6.5+mod(rw,2.)*.5)-.5,fract(vO.y*34.)); float e=smoothstep(.30,.5,length(vec2(q.x,(1.-q.y)*.55))); c=mix(mix(vec3(.30,.27,.22),vec3(.085,.07,.055),e),vec3(.21,.185,.15),1.-fine); pRough=mix(.45,.8,e); pMetal=.45*(1.-e); }   // coat of scales
      else if(k>10.5&&k<11.5){ c=vec3(.30,.285,.265)*(.6+.6*n3(vO*40.)); pRough=.55; pMetal=.55; }
      else if(k>11.5&&k<12.5){ c=vec3(.55,.36,.15)*(.75+.4*n3(vO*40.)); pRough=.4; pMetal=.6; }
      else if(k>13.5) { c=cD*(.7+.3*n3(vO*vec3(50.,50.,20.))); c*=.75+.35*step(.5,fract(length(vO.xy-vec2(.29,1.10))*17.)); pRough=.8; }
      else { c=mix(vec3(.62,.57,.52),vec3(.10,.05,.025),smoothstep(.865,.885,vK.y)); c=mix(c,vec3(.008),smoothstep(.965,.975,vK.y)); pRough=.18; }
      diffuseColor.rgb=c*vK.w;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=pRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pMetal;');
  };
  m.customProgramCacheKey = () => 'people'; return m;
}
const movingShadow = uTime => { const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = s => { s.uniforms.uTime = uTime; s.vertexShader = MOVING + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec3 mP=position*${SCALE.toFixed(6)},mN=vec3(0.,1.,0.); move(mP,mN); transformed=mP/${SCALE.toFixed(6)};`); }; d.customProgramCacheKey = () => 'peopleDepth'; return d; };
/** for rooms lit by their own lamps: the pieces tunnel.js's propMaterial needs, with colours worked out per point */
export const LAMPLIT = { head: MOVING + ` attribute vec3 cSkin,cHair,cTunic,cMantle; varying vec4 vWho;
  vec3 dress(){ vec4 K=kindOf(); float k=K.x; vec3 c=k<.5?mix(cSkin,cHair*.8,smoothstep(.3,.55,K.y)):k<2.5?cTunic:k<3.5?cMantle:k<4.5?vec3(.17,.105,.06):k<5.5?mix(vec3(.62,.57,.52),vec3(.05,.03,.02),smoothstep(.86,.89,K.y)):k<7.5?vec3(.40,.24,.12):k<8.5?vec3(.56,.52,.44):k<9.5?vec3(.28,.19,.11):k<10.5?vec3(.20,.17,.135):k<11.5?vec3(.17,.16,.15):k<12.5?vec3(.55,.36,.15):cMantle; return c*K.w; }`, body: `vec3 p=position*${SCALE.toFixed(6)},n=normal; vWho=vec4(p,kindOf().x); move(p,n);`,
  fragHead: 'varying vec4 vWho;', grain: `if(vWho.w>9.5&&vWho.w<10.5){ float rw=floor(vWho.y*34.); vec2 q=vec2(fract(atan(vWho.z,vWho.x)*6.5+mod(rw,2.)*.5)-.5,fract(vWho.y*34.)); c*=1.25-1.05*smoothstep(.30,.5,length(vec2(q.x,(1.-q.y)*.55))); } else if(vWho.w>13.5) c*=.6+.4*step(.5,fract(length(vWho.xy-vec2(.29,1.10))*17.)); else if(vWho.w>1.5&&vWho.w<3.5) c*=.93+.07*sin(vWho.y*900.)*sin((vWho.x+vWho.z)*900.);`, colour: 'dress()', instanced: true };
/** a few people in a lamp-lit room: list like Crowd's, material from propMaterial(LAMPLIT) */
export async function lampFolk(list, material, uTime, level = 0) {
  material.uniforms.uTime ??= uTime; const pack = await loadPeople([...new Set(list.map(p => p.kind))]), c = new Crowd(pack, [1e9, 1e9, 1e9], material); for (const p of list) c.add(p); c.build(); c.update(0, { position: new THREE.Vector3() }); return c.group;
}
const c3 = new THREE.Color(), KEYS = ['skin', 'hair', 'tunic', 'mantle'], phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
export const MEN = ['talker', 'listener', 'elder', 'youth', 'walker', 'porter'], WOMEN = ['woman', 'matron', 'jarbearer'], CHILDREN = ['girl', 'boy'];
const heads = new Map(), HOLDS = new Set(['jarbearer', 'porter', 'archer', 'bowman', 'slinger']);   // these carry something by the head, so it stays put
const headOf = (kind, levels) => { if (!heads.has(kind)) { let r = [0, 0, 0, 0]; for (const g of levels) { const k = g.getAttribute('aKind'), p = g.getAttribute('position'); let n = 0, x = 0, y = 0, z = 0; for (let i = 0; i < k.count; i++) if (k.getX(i) % 16 === 5) { n++; x += p.getX(i); y += p.getY(i); z += p.getZ(i); } if (n) { r = [x / n * SCALE, y / n * SCALE - .15, z / n * SCALE - .085, HOLDS.has(kind) ? 0 : 1]; break; } } heads.set(kind, r); } return heads.get(kind); };
/** who can walk: the others stand still or sit */
export const WALKERS = ['youth', 'listener', 'elder', 'porter', 'woman', 'jarbearer', 'matron', 'girl'];
/** Many people at once. Each is drawn with a finer or lighter body by distance from the eye. */
export class Crowd {
  constructor(pack, reach = phone ? [3.5, 13, 50] : [5, 19, 65], lamplit = null) { this.pack = pack; this.reach = reach; this.lamplit = lamplit; this.folk = []; this.lanes = []; this.group = new THREE.Group(); this.at = new THREE.Vector3(1e9, 0, 0); this.uTime = { value: 0 }; }
  /** p: {kind, x, y, z, ry, s, skin, hair, tunic, mantle, move: MOVE.…, phase, pace, amp, roams: changes place}. walk: pace → a walker who roams */
  add(p) { p.s ??= 1; p.ry ??= 0; p.phase ??= this.folk.length * 2.39996 % 6.28318; if (p.walk) { p.move = MOVE.walk; p.pace = p.walk; p.roams = true; } p.move ??= p.kind === 'talker' ? MOVE.talk : MOVE.idle; p.pace ??= .85 + (this.folk.length * .618 % 1) * .3; p.amp ??= p.move === MOVE.walk ? .4 : 1; p.rgb = KEYS.flatMap(k => p[k]?.isColor ? p[k].toArray() : Array.isArray(p[k]) ? p[k] : c3.set(p[k] ?? '#888888').toArray()); this.folk.push(p); return p; }
  /** People walking up one side of a line and back down the other, all at one speed, so nobody meets anybody. half: metres from the middle; height(x, z); make(i) → a person; eyes: [[x, z], …] to keep clear of */
  stroll(line, { n, half = 1.4, speed = 1.15, height, make, eyes = [], clear = .62 }) {
    const off = d => line.map(([x, z], i) => { const [a, b] = line[Math.max(0, i - 1)], [c, e] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c - a, e - b) || 1; return [x - (e - b) / l * d, z + (c - a) / l * d]; });
    const cap = (i, j, s) => { const [x, z] = line[i], [a, b] = line[j], l = Math.hypot(x - a, z - b) || 1; return [x + (x - a) / l * half * s, z + (z - b) / l * half * s]; }, e = line.length - 1;
    const c = new THREE.CatmullRomCurve3([...off(half), cap(e, e - 1, 1), ...off(-half).reverse(), cap(0, 1, 1)].map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal'), L = c.getLength(), P = c.getSpacedPoints(Math.max(12, Math.round(L / .8))).map(v => {
      for (const [x, z] of eyes) { const d = Math.hypot(v.x - x, v.z - z); if (d < 1.7) { const k = 1.7 / (d || 1); v.x = x + (v.x - x) * k; v.z = z + (v.z - z) * k; } } return [v.x, height(v.x, v.z), v.z]; });
    const lane = { P, L, v: speed, who: [], clear }; for (let i = 0; i < n; i++) { const q = make(i); Object.assign(q, { x: P[0][0], y: P[0][1], z: P[0][2], move: MOVE.walk, amp: .40, pace: speed * 4.4, roams: true }); this.add(q); lane.who.push([q, (i + (i * .618 % 1) * .55) / n * L]); }
    this.lanes.push(lane);
  }
  step(t) { for (const { P, L, v, who } of this.lanes) for (const [q, at] of who) { const f = (at + v * t) % L / L * (P.length - 1), i = Math.min(P.length - 2, f | 0), k = f - i, a = P[i], b = P[i + 1], c = P[i + 2] ?? P[1], X = (b[0] - a[0]) * (1 - k) + (c[0] - b[0]) * k, Z = (b[2] - a[2]) * (1 - k) + (c[2] - b[2]) * k; q.x = a[0] + (b[0] - a[0]) * k; q.y = a[1] + (b[1] - a[1]) * k; q.z = a[2] + (b[2] - a[2]) * k; q.ry = Math.atan2(X, Z); } }
  build() {
    if (this.lanes.length) this.folk = this.folk.filter(p => p.roams || p.stays || !this.lanes.some(l => l.P.some(q => Math.abs(q[0] - p.x) < l.clear && Math.abs(q[2] - p.z) < l.clear && Math.abs(q[1] - p.y) < 1.5)));   // nobody stands in the way
    const mat = this.lamplit ?? peopleMaterial(this.uTime), depth = this.lamplit ? null : movingShadow(this.uTime), by = {}; for (const p of this.folk) (by[p.kind + (p.roams ? '|walks' : '')] ??= []).push(p); this.sets = [];
    for (const [key, list] of Object.entries(by)) { const kind = key.split('|')[0], hd = headOf(kind, this.pack[kind]); this.sets.push({ list, roams: list.some(p => p.roams), m: this.pack[kind].map(src => {
      const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aKind']) g.setAttribute(k, src.getAttribute(k)); g.setIndex(src.index); g.boundingSphere = src.boundingSphere;
      const at = KEYS.map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3); g.setAttribute('c' + k[0].toUpperCase() + k.slice(1), a); return a; }), w = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4); g.setAttribute('aMove', w); const hs = new Float32Array(list.length * 4); for (let i = 0; i < list.length; i++) hs.set(hd, i * 4); g.setAttribute('aHead', new THREE.InstancedBufferAttribute(hs, 4));
      const m = new THREE.InstancedMesh(g, mat, list.length); m.count = 0; m.castShadow = m.receiveShadow = !this.lamplit; m.frustumCulled = false; m.userData = { at, w, same: key !== kind && !!by[kind], shade: !this.lamplit && list.every(p => p.move === MOVE.idle || p.move === MOVE.talk || p.move === MOVE.still) }; if (depth) m.customDepthMaterial = depth; this.group.add(m); return m; }) }); }
    return this.group;
  }
  update(t, camera) {
    this.uTime.value = t; if (!this.sets || !camera) return; this.step(t); const c = camera.position, F = this.ahead ??= new THREE.Vector3(), D = this.dir ??= new THREE.Vector3(); let wide = -2;   // wide: cosine of the cone the eye takes in, with room to spare
    if (camera.isCamera) { camera.getWorldDirection(D); const h = Math.tan(camera.fov * Math.PI / 360); wide = Math.cos(Math.min(3.1, Math.atan(h * Math.hypot(1, camera.aspect)) + .26)); }
    const moved = this.at.distanceToSquared(c) > 1 || (wide > -2 && F.dot(D) < .9945) || Math.abs(wide - (this.wide ?? 9)) > .03; if (moved) { this.at.copy(c); F.copy(D); this.wide = wide; }
    const R = this.reach;
    for (const { list, m, roams } of this.sets) {
      if (!moved && !roams) continue; const n = m.map(() => 0), last = m.length - 1;
      for (const p of list) { const X = p.x - c.x, Y = p.y + 1 - c.y, Z = p.z - c.z, d = Math.hypot(X, Y, Z), unseen = wide > -2 && d > 3 && X * F.x + Y * F.y + Z * F.z < d * wide, l = unseen ? last : Math.min(last, d < R[0] ? 0 : d < R[1] ? 1 : d < R[2] ? 2 : 3), q = m[l], i = n[l]++, s = p.s * (this.lamplit ? 1 : SCALE), C = Math.cos(p.ry) * s, S = Math.sin(p.ry) * s, M = q.instanceMatrix.array, o = i * 16, w = q.userData.w.array;
        M[o] = C; M[o + 1] = 0; M[o + 2] = -S; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = s * (p.tall ?? 1); M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = S; M[o + 9] = 0; M[o + 10] = C; M[o + 11] = 0; M[o + 12] = p.x; M[o + 13] = p.y; M[o + 14] = p.z; M[o + 15] = 1;
        for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) q.userData.at[k].array[i * 3 + j] = p.rgb[k * 3 + j]; w[i * 4] = p.phase; w[i * 4 + 1] = p.pace; w[i * 4 + 2] = p.amp; w[i * 4 + 3] = p.move; }
      m.forEach((q, l) => { q.count = n[l]; q.visible = n[l] > 0; if (n[l]) { q.instanceMatrix.needsUpdate = q.userData.w.needsUpdate = true; q.userData.at.forEach(x => x.needsUpdate = true); } });
    }
  }
}
/** one figure on its own (used by dev/people.html) */
export function peopleMesh(geometry, list, material) { const c = new Crowd({ one: [geometry] }, [1e9, 1e9, 1e9]); for (const p of list) c.add({ ...p, kind: 'one' }); c.build(); c.update(list[0]?.t ?? 0, { position: new THREE.Vector3() }); return c.group; }
/** the same bodies as statues: plain geometry, one unit tall */
export async function statue(kind = 'talker', level = phone ? 2 : 1) { const src = (await loadPeople([kind]))[kind][level], g = new THREE.BufferGeometry(), p = src.getAttribute('position'), n = src.getAttribute('normal'), P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { P.set([p.getX(i) * SCALE / 1.72, p.getY(i) * SCALE / 1.72, p.getZ(i) * SCALE / 1.72], i * 3); N.set([n.getX(i), n.getY(i), n.getZ(i)], i * 3); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(src.index); return g; }
