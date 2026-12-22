// Close-up models of the artifacts: OBJECTS.<name>() returns a THREE.Group in metres at true size,
// centred on the origin, front toward +z, up +y, userData.size = [w, h, d]. Nothing is built until called.
// Surfaces are solid 3D noise worked out in the shader, so they stay sharp however far a visitor zooms in.
// Things that lie flat (arrowheads, chain, scarab) show their upper side to +z; userData.lies = true.
//
// DIMENSIONS   [S] sourced   [P] judged from a photograph   [C] conjectural
// Ussishkin 2015 = "Sennacherib's campaign in Judah: the conquest of Lachish", Journal for Semitics 24/2, pp. 728-729, figs 19-20
export const DIMENSIONS = {
  bricks: { brick: [0.38, 0.26, 0.12] },            // [C] no published size found for this wall. That they are red and fallen is [S] (Kennedy 2023, after Kenyon); number and arrangement [C]
  grain: { bodyRadius: 0.21, height: 0.655, wall: 0.009, // [C] sizes; [P] ovoid jar, broken shoulder (Garstang's photograph of the jars in the burnt layer)
    grain: [0.0066, 0.0031, 0.0026] },              // [C] typical charred barley; that the grain was barley is [S] (Kennedy 2023, citing Kenyon and Garstang)
  scarab: { size: [0.0126, 0.018, 0.0081] },        // [P] scaled from the published drawing of TS.99.G.500 (Nigro 2016, fig. 20); details of the back [C]
  arrowheads: { lengths: [0.062, 0.060, 0.080, 0.066, 0.055] }, // [C] lengths within 5-8 cm; [P] shapes (Ussishkin 2015 fig. 20B; British Museum display); iron, varied, many bent [S] (Ussishkin 2015)
  slingstones: { radii: [0.0335, 0.033, 0.034, 0.0325, 0.0335, 0.032] }, // [S] round, the shape of tennis balls, flint or limestone, about 250 g or more (Ussishkin 2015); [C] these exact sizes, 6.4-6.8 cm
  chain: { links: 4, total: 0.37,                   // [S] four long, narrow links, 37 cm (Ussishkin 2015); "each about 10 cm" (his report, quoted by Yadin, BAR 10:4, 1984)
    linkLength: 0.1105, bar: 0.012, width: 0.031 }, // [P] with their crust, scaled from fig. 19 so that the whole is 37 cm; the pose follows the same photograph. Depth, back [C]
};
import * as THREE from 'three';

const { sin, cos, abs, min, max, sqrt, PI, floor, hypot, atan2, pow, exp } = Math;
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// value noise, -1..1
const TAB = new Float32Array(4096); { const r = rng(7); for (let i = 0; i < 4096; i++) TAB[i] = r() * 2 - 1; }
const hs = (x, y, z) => TAB[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 5 & 4095];
function vn(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z); x -= i; y -= j; z -= k; x *= x * (3 - 2 * x); y *= y * (3 - 2 * y); z *= z * (3 - 2 * z);
  const a = hs(i, j, k), b = hs(i + 1, j, k), c = hs(i, j + 1, k), d = hs(i + 1, j + 1, k), e = hs(i, j, k + 1), f = hs(i + 1, j, k + 1), g = hs(i, j + 1, k + 1), h = hs(i + 1, j + 1, k + 1);
  const p = a + (b - a) * x, q = c + (d - c) * x, r = e + (f - e) * x, s = g + (h - g) * x, u = p + (q - p) * y; return u + (r + (s - r) * y - u) * z;
}
const fbm = (x, y, z, n = 4) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * vn(x, y, z); x = x * 2.03 + 5.1; y = y * 2.03 + 3.7; z = z * 2.03 + 9.2; a *= 0.5; } return s; };

// ---------------------------------------------------------------- geometry
// A part is { pos, idx, s }: s holds four numbers per vertex for the shader, the last being openness to the light.
const part = (pos, idx, s) => ({ pos: new Float32Array(pos), idx, s: new Float32Array(s) });
/** closed box grid with shared corners; f(x,y,z in -1..1, out, s) places each vertex */
function boxGrid(nx, ny, nz, f) {
  const pos = [], idx = [], S = [], key = new Map(), o = [0, 0, 0], s = [0, 0, 0, 1];
  const v = (i, j, k) => { const q = i + 512 * (j + 512 * k); let n = key.get(q); if (n === undefined) { n = pos.length / 3; key.set(q, n); s[0] = s[1] = s[2] = 0; s[3] = 1; f(i / nx * 2 - 1, j / ny * 2 - 1, k / nz * 2 - 1, o, s); pos.push(o[0], o[1], o[2]); S.push(s[0], s[1], s[2], s[3]); } return n; };
  const face = (a, b, at, flip) => { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const p = at(i, j), q = at(i + 1, j), r = at(i + 1, j + 1), t = at(i, j + 1); flip ? idx.push(p, r, q, p, t, r) : idx.push(p, q, r, p, r, t); } };
  face(nx, ny, (i, j) => v(i, j, nz)); face(nx, ny, (i, j) => v(i, j, 0), 1); face(ny, nz, (i, j) => v(nx, i, j)); face(ny, nz, (i, j) => v(0, i, j), 1); face(nz, nx, (i, j) => v(j, ny, i)); face(nz, nx, (i, j) => v(j, 0, i), 1);
  return part(pos, idx, S);
}
/** surface wrapped round in u; rows 0..nv in v. loop closes v as well. f(u,v in 0..1, out, s) */
function wrap(nu, nv, f, { loop = false, flip = false } = {}) {
  const rows = loop ? nv : nv + 1, pos = new Float32Array(nu * rows * 3), S = new Float32Array(nu * rows * 4), idx = [], o = [0, 0, 0], s = [0, 0, 0, 1];
  for (let j = 0, n = 0; j < rows; j++) for (let i = 0; i < nu; i++, n++) { s[0] = s[1] = s[2] = 0; s[3] = 1; f(i / nu, j / nv, o, s); pos.set(o, n * 3); S.set(s, n * 4); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const i2 = (i + 1) % nu, j2 = (j + 1) % rows, a = j * nu + i, b = j * nu + i2, c = j2 * nu + i2, d = j2 * nu + i; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); }
  return { pos, idx, s: S };
}
/** join parts; each may carry m (Matrix4). The shader keeps the part's own coordinates (aP, aN) so marks belong to the piece, unless p.whole. */
function join(parts, ao) {
  let nv = 0, ni = 0; for (const p of parts) { nv += p.pos.length / 3; ni += p.idx.length; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), L = new Float32Array(nv * 3), LN = new Float32Array(nv * 3), S = new Float32Array(nv * 4), I = new Uint32Array(ni); let v = 0, i = 0;
  for (const p of parts) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos.slice(), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(p.idx), 1)); g.computeVertexNormals();
    L.set(p.pos, v * 3); LN.set(g.attributes.normal.array, v * 3); if (p.m) g.applyMatrix4(p.m); P.set(g.attributes.position.array, v * 3); if (p.whole) L.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); S.set(p.s, v * 4);
    if (ao) for (let k = 0, n = p.pos.length / 3; k < n; k++) { const a = (v + k) * 3; S[(v + k) * 4 + 3] *= ao(P[a], P[a + 1], P[a + 2], N[a], N[a + 1], N[a + 2], p); }
    for (let k = 0; k < p.idx.length; k++) I[i + k] = p.idx[k] + v; v += p.pos.length / 3; i += p.idx.length;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aP', new THREE.BufferAttribute(L, 3)); g.setAttribute('aN', new THREE.BufferAttribute(LN, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}
/** openness to the light at a point, from a distance function to everything else */
const open = (d, reach) => (x, y, z, a, b, c, p) => { let o = 1; for (let k = 1; k <= 3; k++) { const r = reach * k / 3; o *= cl(0.42 + 0.58 * d(x + a * r, y + b * r, z + c * r, p) / r); } return o; };
const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
/** centre on the origin and record the size */
function finish(group, extra) {
  const b = new THREE.Box3(); for (const m of group.children) { m.castShadow = m.receiveShadow = true; if (!m.isInstancedMesh) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); } }
  const c = b.getCenter(new THREE.Vector3()); for (const m of group.children) m.position.sub(c);
  group.userData = { size: b.getSize(new THREE.Vector3()).toArray(), ...extra }; return group;
}

// ---------------------------------------------------------------- shading
const LIB = `
varying vec3 vP,vNl; varying vec4 vS; float fw;
uint hsh(ivec3 i){ uvec3 u=uvec3(i)*uvec3(1597334673u,3812015801u,2798796415u); uint h=u.x^u.y^u.z; h=(h^(h>>15))*2246822519u; h=(h^(h>>13))*3266489917u; return h^(h>>16); }
vec3 h3(ivec3 i){ uint h=hsh(i); return vec3(h&1023u,(h>>10)&1023u,(h>>20)&1023u)/1023.; }
#define GR(x,y,z) dot(h3(i+ivec3(x,y,z))*2.-1.,f-vec3(x,y,z))
float gn(vec3 p){ vec3 b=floor(p),f=p-b,u=f*f*f*(f*(f*6.-15.)+10.); ivec3 i=ivec3(b);
  return mix(mix(mix(GR(0,0,0),GR(1,0,0),u.x),mix(GR(0,1,0),GR(1,1,0),u.x),u.y),mix(mix(GR(0,0,1),GR(1,0,1),u.x),mix(GR(0,1,1),GR(1,1,1),u.x),u.y),u.z); }
// how much of a detail of this frequency (per metre) the screen can still show
float fl(float f){ return 1.-smoothstep(.22,.6,fw*f); }
float fb(vec3 p,float f,int n){ float s=0.,a=.5; for(int i=0;i<n;i++){ float w=fl(f); if(w<=0.) break; s+=a*w*gn(p*f+float(i)*17.3); f*=2.07; a*=.5; p=p.yzx; } return s; }
// nearest scattered point: distance (in cells) and a random number for that point
vec2 wo(vec3 p){ vec3 b=floor(p-.5); vec2 r=vec2(9.,0.); for(int i=0;i<8;i++){ ivec3 c=ivec3(b)+ivec3(i&1,(i>>1)&1,i>>2); vec3 h=h3(c); float d=length(vec3(c)+.15+.7*h-p); if(d<r.x) r=vec2(d,fract(h.x*7.13+h.y*3.7)); } return r; }
float sat(float x){ return clamp(x,0.,1.); }
`;
// H(p,s) = height of the surface in metres; C = colour (linear) and roughness
const SURF = {
  brick: `
// chopped straw: grooves left by stalks pressed into the mud, seen flat on each face
vec4 straw(vec2 q,float c,int l){ vec2 b=floor(q/c); vec4 r=vec4(9.,0.,0.,0.); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec3 k=ivec3(ivec2(b)+ivec2(i,j),l); vec3 h=h3(k),g=h3(k+77); vec2 o=(vec2(k.xy)+h.xy)*c,d=vec2(cos(h.z*6.283),sin(h.z*6.283)),n=vec2(-d.y,d.x),v=q-o; float L=c*(.16+.42*g.x),t=clamp(dot(v,d),-L,L); v-=d*t+n*(.06*c*(t*t)/(L*L)*(g.y-.5)*4.); float w=c*(.020+.032*g.z)*(1.-.45*abs(t)/L); float x=length(v)/w; if(g.y>.34&&x<r.x) r=vec4(x,g.x,dot(v,n)/w,t/c); } return r; }
vec2 pj(vec3 p){ vec3 a=abs(vNl); return a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy+3.:p.xy+7.; }
float grit(vec3 p,out float id){ vec2 g=wo(p*vec3(150.,190.,170.)); id=g.y; float r=.10+.24*fract(id*37.)+gn(p*420.)*.22+gn(p*1300.)*.05; return smoothstep(r+.03,r-.05,g.x)*step(.80,g.y); }
float crack(vec3 p){ float w=smoothstep(.10,.34,gn(p*9.+5.)); return (1.-smoothstep(.0,.022,abs(gn(p*13.+vec3(gn(p*45.),gn(p*50.+3.),0.)*.22))))*w; }
vec4 A,B; float gGrit,gId,gCrack;
float H(vec3 p,vec4 s){ p+=s.x; vec2 q=pj(p); vec4 a=straw(q,.024,1),b=straw(q,.0115,2); A=a; B=b; gGrit=grit(p,gId); gCrack=crack(p);
  float h=fb(p,55.,9)*mix(.0042,.0085,s.y); h-=.0011*sqrt(max(0.,1.-a.x*a.x))*fl(700.)*step(.2,a.y); h-=.0006*sqrt(max(0.,1.-b.x*b.x))*fl(1500.); h+=.0009*gGrit; h-=.0028*gCrack; vec2 v=wo(p*300.); return h-.0010*smoothstep(.12,-.12,v.x-.12-.22*fract(v.y*41.)-gn(p*700.)*.28)*step(.66,v.y)*fl(300.); }
void C(vec3 p,vec4 s,float h,inout vec3 c,inout float ro){ p+=s.x; float a=fb(p,14.,5)*1.8+.5,b=fb(p+4.,120.,7)*1.9+.5,g=fb(p,1400.,5)*2.+.5;
  c=mix(vec3(.265,.140,.085),vec3(.315,.108,.058),sat(smoothstep(.25,.8,a)*.55+s.z*.7-.1)); c=mix(c,vec3(.40,.225,.130),smoothstep(.55,.9,b)*.5); c*=.62+.38*b+.45*g;
  float m=gGrit; c=mix(c,gId>.92?vec3(.55,.47,.36):vec3(.20,.13,.085),m*.85);
  float k=max(step(A.x,1.)*step(.2,A.y),step(B.x,1.)*fl(1500.)),pale=max(step(A.x,1.)*step(.70,A.y),step(B.x,1.)*step(.74,B.y)),fib=.75+.5*gn(vec3(A.z*5.,A.w*3.,1.)); c=mix(c,c*.42,k*.8); c=mix(c,vec3(.44,.32,.17)*fib,pale*.7*fl(500.));
  float dust=smoothstep(.50,.90,fb(p+9.,20.,7)*1.9+.42+.28*vNl.y*.0); c=mix(c,vec3(.47,.335,.225)*(.6+.35*b+.35*g),dust*.55*(1.-.6*s.y));   // pale weathered skin
  c*=1.-.72*gCrack; c*=clamp(1.+h*110.,.45,1.25); ro=.96; }`,
  bed: `
// a heap of barley: each cell holds one grain, two layers deep. height, id, along, across
vec4 gr(vec2 p){ vec4 r=vec4(-.0009,0.,0.,0.); const float c=.0040; for(int l=0;l<2;l++){ vec2 q=p/c+float(l)*vec2(.47,.61),b=floor(q); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec3 k=ivec3(ivec2(b)+ivec2(i,j),l+40); vec3 h=h3(k),g=h3(k+31); vec2 d=(q-vec2(k.xy)-.5-(h.xy-.5)*.8)*c; float a=h.z*6.283; d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a)); float u=d.x/(.0033*(.85+.3*g.x)); if(abs(u)<1.){ float w=.00155*(.85+.3*g.y)*pow(1.-u*u,.52),v=d.y/w; if(abs(v)<1.){ float z=g.z*.0011+float(l)*.0002+w*.85*sqrt(1.-v*v)-.00005*cos(v*11.)*(1.-u*u); if(g.x>.55) z-=.00045*exp(-v*v*40.)*(1.-u*u); if(z>r.x) r=vec4(z,.05+.95*g.y,u,v); } } } } return r; }
float msk(vec3 p,vec4 s){ return smoothstep(.42,.58,s.y+fb(p+2.,60.,4)*.9*step(.001,s.y)*step(s.y,.999)); }
vec4 gG; float gM;
float H(vec3 p,vec4 s){ float h=fb(p,70.,9)*.0055; vec2 v=wo(p*210.); h+=.0016*sqrt(max(0.,1.-v.x*v.x*7.))*step(.6,v.y)*fl(210.);
  #ifdef GRAINS
  gG=gr(p.xz); gM=msk(p,s); h=mix(h,gG.x+fb(p,2600.,4)*.00012,gM*fl(330.));
  #endif
  return h; }
void C(vec3 p,vec4 s,float h,inout vec3 c,inout float ro){ float a=fb(p,22.,6)*1.8+.5,b=fb(p+3.,300.,7)*1.9+.5;
  #ifdef GRAINS
  c=mix(vec3(.205,.118,.068),vec3(.31,.20,.125),a)*(.5+b);
  #else
  c=mix(vec3(.27,.125,.070),vec3(.36,.205,.122),a)*(.5+b);
  #endif
  c=mix(c,vec3(.03,.026,.023)*(.5+b),smoothstep(.45,.85,a*.5+s.z)); c=mix(c,vec3(.36,.33,.30),smoothstep(.72,.9,b+s.z*.12)*.5*step(0.,s.z)); c*=clamp(1.+h*120.,.4,1.25); ro=.97;
  #ifdef GRAINS
  float m=gM; vec4 g=gG; float n=fb(p,2600.,5)*2.+.5; vec3 k=mix(vec3(.012,.0105,.010),vec3(.050,.036,.027),g.y*.55+n*.35); k=mix(k,vec3(.15,.13,.115),smoothstep(.75,1.1,n)*.45); k*=g.y>0.?.28+.85*smoothstep(-.0002,.0024,g.x):.12; k=mix(vec3(.017,.0145,.013),k,fl(330.)); c=mix(c,k,m); ro=mix(ro,.62+.25*n,m);
  #endif
  }`,
  grain: `
float H(vec3 p,vec4 s){ float u=p.x/.0033,a=atan(p.y,p.z),t=1.-u*u; vec3 q=p+s.x*.1; return fl(1400.)*t*(.00005*cos(a*7.)-.00042*exp(-pow((abs(a)-3.1416)*3.2,2.)))+fb(q*vec3(.45,1.,1.),1500.,6)*.00026-.00012*smoothstep(.35,.1,wo(q*1900.).x)*fl(1900.); }
void C(vec3 p,vec4 s,float h,inout vec3 c,inout float ro){ vec3 q=p+s.x*.1; float n=fb(q,1100.,6)*2.+.5,a=atan(p.y,p.z); c=mix(vec3(.013,.0112,.0105),vec3(.058,.040,.029),s.y*.6+n*.35); c=mix(c,vec3(.17,.148,.128),smoothstep(.72,1.05,n+s.z*.12)*.55); c*=1.-.6*exp(-pow((abs(a)-3.1416)*3.2,2.))*fl(900.); c*=clamp(1.+h*2500.,.4,1.4); c*=1.45; ro=.55+.3*n; }`,
  pot: `
float seam(vec3 p,float t0,float y0,float y1,float k){ float t=atan(p.x,p.z)-t0-k*(p.y-y0)-gn(vec3(p.y*16.,t0,1.))*.16-gn(vec3(p.y*70.,t0,3.))*.03; return (1.-smoothstep(.0006,.0014,abs(t)*length(p.xz)))*smoothstep(y0-.01,y0,p.y)*smoothstep(y1+.01,y1,p.y); }
float cr(vec3 p){ return max(max(seam(p,.42,.12,.50,-.5),seam(p,-.75,.20,.60,.7)),max(seam(p,2.6,.1,.56,.4),seam(p,-2.2,.28,.62,-.6))); }
float gCr;
float H(vec3 p,vec4 s){ gCr=cr(p); float t=atan(p.x,p.z),r=length(p.xz); float h=.00020*gn(vec3(t*1.5,p.y*260.,r*9.))*fl(260.)+.00009*gn(vec3(t*3.,p.y*900.,2.))*fl(900.); h*=1.-s.z; vec2 g=wo(p*330.); h+=.00035*smoothstep(.3,.15,g.x)*(step(.82,g.y)-1.6*step(g.y,.13))*fl(330.); return h+fb(p,240.,8)*mix(.00075,.0032,s.z)-.0012*gCr*(1.-s.z); }
void C(vec3 p,vec4 s,float h,inout vec3 c,inout float ro){ float a=fb(p,9.,5)*1.9+.5,b=fb(p+3.,75.,7)*1.9+.5,g=fb(p,1300.,6)*2.+.5; c=mix(vec3(.47,.285,.185),vec3(.56,.395,.262),smoothstep(.2,.8,a*.6+b*.4)); c=mix(c,vec3(.45,.215,.130),smoothstep(.62,.95,fb(p+8.,13.,4)*1.8+.5)*.6); c*=.74+.24*b+.28*g;
  vec2 k=wo(p*330.); float grit=smoothstep(.3,.2,k.x)*fl(330.); c=mix(c,k.y>.91?vec3(.68,.63,.55):vec3(.13,.09,.07),grit*step(.82,k.y)*.8); c*=1.-.5*grit*step(k.y,.13);
  c=mix(c,vec3(.115,.085,.070)*(.7+.5*g),s.z*smoothstep(.12,.32,s.y)*smoothstep(.92,.7,s.y)*.85);
  float t=atan(p.x,p.z); float bu=fb(p+21.,6.5,6)*2.1+.40+.32*smoothstep(-.3,1.1,sin(t+.35))*smoothstep(.12,.5,p.y)+.30*smoothstep(.13,.03,p.y)+.5*s.y*(1.-s.z); float x=smoothstep(.40,.95,bu+(b-.5)*.3); c=mix(c,c*vec3(.50,.40,.34),smoothstep(.22,.6,bu+(b-.5)*.25)*.75); c=mix(c,vec3(.022,.018,.016)*(.6+.8*g),x*.92);
  float d=smoothstep(.66,.9,fb(p+31.,30.,6)*1.8+.42); c=mix(c,vec3(.36,.27,.185)*(.6+.6*g),d*.5); c*=1.-.8*gCr*(1.-s.z); c*=clamp(1.+h*420.,.55,1.2); ro=.86+.1*g; }`,
  // s.y: 0-1 limestone tint, 2 = flint. s.z: iron staining
  stone: `
float H(vec3 p,vec4 s){ p+=s.x; float fli=step(1.5,s.y),sc=gn(p*34.)+.5; vec2 a=wo(p*250.),b=wo(p*560.+3.),c=wo(p*1500.+7.); a.x+=gn(p*650.)*.22; b.x+=gn(p*1500.)*.22; c.x+=gn(p*4200.)*.30-.10+.3*fract(c.y*43.); float d1=smoothstep(.62,.05,a.x),d2=smoothstep(.6,.05,b.x); float h=-.00050*d1*step(.35,a.y)*fl(250.)-.00030*d2*step(.3,b.y)*fl(560.)-.00022*smoothstep(.34,.1,c.x)*step(.72,c.y)*fl(1500.); h*=mix(.45,1.3,sat(sc))*mix(1.,.55,fli);
  // small ring cracks, the mark of battered flint
  if(fli>.5&&b.y>.80) h-=.00012*(1.-smoothstep(.0,.07,abs(b.x-.33)))*fl(1800.);
  vec3 q=p*vec3(60.,190.,110.); h-=.0007*(1.-smoothstep(.0,.06,abs(gn(q))))*smoothstep(.24,.42,gn(p*48.+9.))*fl(500.)*(1.-fli); return h+fb(p,130.,9)*mix(.0019,.0010,fli)+fb(p+1.,1100.,5)*.00022; }
void C(vec3 p,vec4 s,float h,inout vec3 c,inout float ro){ p+=s.x; float a=fb(p,24.,6)*1.9+.5,b=fb(p+5.,210.,7)*1.9+.5,g=fb(p,2400.,5)*2.+.5; vec2 k=wo(p*1500.+7.); k.x+=gn(p*4200.)*.30-.10+.3*fract(k.y*43.);
  if(s.y>1.5){ float band=gn(vec3(length(p-s.x+vec3(.02,.01,.03))*230.+gn(p*40.)*3.,1.,1.))+.5; c=mix(vec3(.105,.080,.062),vec3(.235,.185,.140),band*.6+b*.4); c=mix(c,vec3(.48,.42,.33),smoothstep(.56,.76,fb(p+3.,16.,6)*1.9+.42)); c*=.68+.35*b+.3*g; c=mix(c,vec3(.36,.32,.27),smoothstep(-.00012,-.0004,h)*.35); ro=.66+.25*b; }
  else { c=mix(vec3(.56,.49,.375),vec3(.40,.355,.29),s.y); c=mix(c,vec3(.70,.645,.53),smoothstep(.45,.95,a)*.7); c=mix(c,vec3(.38,.215,.105),smoothstep(.72,.95,fb(p+8.,30.,6)*1.8+.42+s.z*.12)*.6); c=mix(c,vec3(.24,.225,.205),smoothstep(.58,.92,fb(p+15.,19.,5)*1.8+.45)*.55); c*=.72+.25*b+.32*g; ro=.93; c*=clamp(1.+h*620.,.42,1.28); }
  c*=1.-.62*smoothstep(.34,.12,k.x)*step(.72,k.y)*fl(1500.); }`,
  scarab: `
// s.x: 0 back, 1 sides, 2 underside; s.y: leg relief; s.z: distance out from the middle (0..1), or how deep in the hole
float ln(float d,float w){ return exp(-d*d/(w*w)); }
float cut(vec3 p,vec4 s){ vec2 q=vec2(abs(p.x),p.y)*1000.; float back=1.-smoothstep(.3,.7,s.x),g=0.;
  float el=1.75+.10*q.x-.030*q.x*q.x, pr=6.05-.055*q.x*q.x;                       // edge of the wing cases; edge of the neck shield
  g=max(g,ln(q.y-el,.12)*step(q.x,6.6)); g=max(g,ln(q.x,.105)*step(q.y,el)); g=max(g,.45*ln(q.x-.42,.07)*smoothstep(el-.05,el-.7,q.y));
  g=max(g,ln(q.y-pr,.12)*smoothstep(4.9,3.9,q.x));
  g=max(g,.8*ln((s.z-.895)*7.,.10)*step(q.y,el-.1)); g=max(g,.7*ln((s.z-.90)*7.,.09)*smoothstep(el+.1,el+.4,q.y)*step(q.y,pr-.2));
  vec2 v=q-vec2(4.35,el-.15); float tri=max(abs(v.x)*1.5-v.y*.55-1.05,max(v.y,-v.y-1.15)); g=max(g,smoothstep(.06,-.06,tri));   // notch at the shoulder of each wing case
  g=max(g,.9*ln(q.y-7.55+.10*q.x*q.x,.10)*smoothstep(2.15,1.85,q.x)); g=max(g,.8*ln(q.x-(2.15-.18*(q.y-6.2)),.09)*smoothstep(pr-.02,pr+.05,q.y)*smoothstep(8.5,7.6,q.y)); // plates of the head
  g=max(g,.6*ln(q.x-.75-(q.y-8.)*.25,.07)*smoothstep(7.6,8.1,q.y));
  return g*back; }
uniform sampler2D tBase; float gBase;   // the engraved underside, see engraving()
float gCut;
float H(vec3 p,vec4 s){ vec2 q=p.xy*1000.; gCut=cut(p,s); gBase=texture2D(tBase,vec2(q.y/20.,q.x/14.)+.5+vec2(gn(p*700.),gn(p*700.+5.))*.006+vec2(gn(p*2600.),gn(p*2600.+5.))*.0022).r*(.86+.5*gn(p*330.+2.))*smoothstep(1.96,1.995,s.x); float h=-.00017*gCut-.00050*gBase; gCut=max(gCut,.85*smoothstep(.12,.8,gBase)); h+=.000022*sin(q.x*9.+gn(p*900.)*1.2)*(1.-smoothstep(.2,.5,s.x))*smoothstep(1.4,.6,q.y)*fl(3000.);
  float side=smoothstep(.5,.9,s.x)*(1.-smoothstep(1.1,1.5,s.x)); h-=.00005*side*s.y*smoothstep(-.0030,-.0027,p.z)*smoothstep(.2,.8,sin(q.y*7.+p.z*2300.+gn(p*700.)*2.))*fl(2500.);   // short cuts along the legs
  float pl=1.-smoothstep(1.2,1.9,s.x),scr=1.-smoothstep(.0,.05,abs(gn(p*vec3(520.,130.,260.)))); h-=pl*.000014*scr*smoothstep(.1,.4,gn(p*400.))*fl(3000.); vec2 w=wo(p*2600.); h-=pl*.000085*smoothstep(.36,.12,w.x+gn(p*5200.)*.25)*step(.86,w.y)*fl(2600.); vec2 z=wo(p*420.); h-=pl*.00010*smoothstep(.40,.26,z.x+gn(p*1100.)*.30+gn(p*4000.)*.08)*step(.80,z.y); return h+fb(p,700.,7)*.00017; }
float craze(vec3 p){ return (1.-smoothstep(.0,.035,abs(gn(p*620.+gn(p*1900.)*.2))))*smoothstep(.0,.25,gn(p*300.+3.))*fl(4000.); }
void C(vec3 p,vec4 s,float h,inout vec3 c,inout float ro){ float k=gCut,a=fb(p,150.,5)*1.9+.5,b=fb(p+.3,520.,6)*1.9+.5,g=fb(p+.7,6000.,5)*2.+.5; vec2 z=wo(p*420.); float pl=1.-smoothstep(1.2,1.9,s.x),chip=pl*smoothstep(.40,.30,z.x+gn(p*1100.)*.30+gn(p*4000.)*.08)*step(.80,z.y);
  vec3 body=mix(vec3(.60,.525,.385),vec3(.46,.365,.235),smoothstep(.3,.9,b)); vec3 gl=mix(vec3(.47,.50,.325),vec3(.33,.40,.255),smoothstep(.35,.9,a)); float glz=sat(smoothstep(.30,.72,a*.65+b*.35)+k*.5)*(1.-chip); c=mix(body,gl,glz*.80); c=mix(c,mix(vec3(.40,.50,.33),vec3(.30,.43,.29),b),smoothstep(1.9,2.,s.x)*(.45+.4*a)*(1.-.5*k));
  c=mix(c,vec3(.27,.165,.080),smoothstep(.62,.95,fb(p+.9,230.,6)*1.8+.45)*.55); c*=.86+.22*g; c=mix(c,vec3(.115,.075,.042),sat(k*.80+pl*craze(p)*.42)); float side=smoothstep(.5,.9,s.x)*(1.-smoothstep(1.1,1.4,s.x)); c*=mix(vec3(1.),vec3(.55,.46,.36),side*(1.-s.y)*.6);
  c*=clamp(1.+h*2600.,.5,1.15); ro=mix(.62,.30,glz)+k*.3+.12*g; c*=mix(1.,.06,smoothstep(.9,1.,s.x)*(1.-smoothstep(1.,1.05,s.x))*smoothstep(.0,.35,s.z)); }`,
  // s.y: how orange; s.z: how much earth still clings
  rust: `
float plate(vec3 p,out float e){ float n=fb(p,110.,8)*2.6,k=smoothstep(-.12,.18,gn(p*75.+8.)),q=n*2.4+.5,f=fract(q); e=mix(1.,smoothstep(.0,.10,f),k); return mix(n,(floor(q)+smoothstep(.0,.12,f)+f*.25)/2.4,k); }
float gE;
float H(vec3 p,vec4 s){ p+=s.x*.37; float h=plate(p,gE)*.0010; vec2 b=wo(p*420.); b.x+=gn(p*900.)*.16; h+=step(.70,b.y)*.00050*sqrt(max(0.,1.-b.x*b.x*4.6))*fl(300.); vec2 k=wo(p*1500.); h-=.00016*smoothstep(.45,.1,k.x+gn(p*2600.)*.3)*step(.45,k.y)*fl(1500.); return h+fb(p,500.,7)*.00075; }
void C(vec3 p,vec4 s,float h,inout vec3 c,inout float ro){ p+=s.x*.37; float e=gE,a=fb(p,70.,5)*1.9+.5,b=fb(p+3.,160.,6)*1.9+.5,g=fb(p+7.,900.,5)*2.+.5;
  c=mix(vec3(.040,.018,.011),vec3(.135,.046,.020),smoothstep(.2,.75,a*.6+g*.4)); c=mix(c,vec3(.33,.120,.030),smoothstep(.60,.86,b*.7+g*.3+s.y*.12)*.85); c=mix(c,vec3(.52,.235,.050),smoothstep(.70,.86,b*.55+g*.45+s.y*.05)*.8);
  c=mix(c,vec3(.026,.018,.016),smoothstep(.62,.30,b)*smoothstep(.4,.7,g)*.6);
  float soil=smoothstep(.66,.95,fb(p+11.,110.,8)*1.8+.42+s.z*.24+h*90.); c=mix(c,vec3(.36,.235,.125)*(.55+.4*g+.3*b),soil*.80); c*=mix(.55,1.05,e)*(.92+.66*g); ro=mix(.72,.95,sat(max(soil,g))); }`,
};
const cache = {};
function material(kind, defines = {}) {
  const id = kind + JSON.stringify(defines); if (cache[id]) return cache[id];
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.defines = { ...m.defines, ...defines }; m.customProgramCacheKey = () => 'obj-' + id;
  m.onBeforeCompile = sh => {
    if (kind === 'scarab') sh.uniforms.tBase = { value: engraving() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP,aN; attribute vec4 aS; varying vec3 vP,vNl; varying vec4 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aP; vNl=aN; vS=aS;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LIB + SURF[kind])
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 oX=dFdx(vP),oY=dFdy(vP); fw=max(length(oX),length(oY)); float oH=H(vP,vS); vec3 oC=vec3(.5); float oR=.9; C(vP,vS,oH,oC,oR); diffuseColor.rgb*=max(oC,vec3(.004));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*oR,.2,1.);')
      // tilt the normal by the slope of the height (screen differences: one evaluation of H per pixel, whose results C can reuse)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sX=dFdx(-vViewPosition),sY=dFdy(-vViewPosition); float k=length(sX)/max(length(oX),1e-9); float hx=dFdx(oH)*k,hy=dFdy(oH)*k;
        vec3 R1=cross(sY,normal),R2=cross(normal,sX); float d=dot(sX,R1); vec3 gd=sign(d)*(hx*R1+hy*R2); float ad=abs(d); gd*=min(1.,2.2*ad/max(length(gd),1e-20)); normal=normalize(ad*normal-gd); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ float o=clamp(vS.w,0.,1.); reflectedLight.indirectDiffuse*=o; reflectedLight.indirectSpecular*=o; o=mix(.5,1.,o); reflectedLight.directDiffuse*=o; reflectedLight.directSpecular*=o; }');
  };
  return cache[id] = m;
}
const mesh = (g, kind, d) => new THREE.Mesh(g, material(kind, d));

// ---------------------------------------------------------------- the objects
/** The underside of scarab TS.99.G.500, redrawn for this site groove by groove after the excavators' published figure
 *  (Nigro 2016, fig. 20). x runs along the scarab (-1..1), y across it. Each entry: width, then points. */
const GROOVES = [
  [.060, -.84,.41, -.60,.33, -.42,.19, -.22,.11, -.02,.20, .08,.42, .18,.60, .33,.665, .49,.64, .62,.54, .725,.37, .70,.22, .60,.17],   // tail, back, crown and muzzle
  [.042, -.87,.31, -.70,.22, -.59,.11, -.46,.06], [.036, -.91,-.05, -.76,.04, -.62,.05], [.062, -.58,.03, -.70,-.10, -.78,-.26, -.83,-.43],   // tail and rump
  [.055, -.46,.0, -.42,-.12, -.46,-.25, -.56,-.36, -.69,-.39], [.060, -.38,-.22, -.18,-.27, .0,-.355, .08,-.395, .24,-.285, .45,-.235, .66,-.22, .82,-.20],   // haunch, belly and foreleg
  [.044, -.50,-.42, -.30,-.46, -.12,-.51], [.046, -.77,-.47, -.50,-.575, -.18,-.655], [.042, -.18,-.655, -.20,-.89], [.042, -.13,-.55, -.09,-.89],   // hind leg and foot
  [.056, .0,-.89, .12,-.67, .28,-.525, .50,-.465, .65,-.51, .79,-.60], [.052, .13,-.89, .24,-.71, .40,-.615, .58,-.63, .73,-.67],   // the hill
  [.046, .58,-.01, .70,-.065, .93,-.11], [.050, .55,.23, .575,.08, .55,-.03], [.046, .16,.365, .32,.31, .44,.17, .50,.0, .52,-.10],   // chest, beard, edge of the mane
  [.040, .18,.42, .28,.55, .42,.595], [.040, .37,.48, .50,.49], [.034, .53,.355, .67,.31], [.042, .08,.20, .14,.06, .21,-.05], [.044, .26,-.095, .12,-.18, .04,-.30],   // ear, eye, mouth, shoulder
  ...[0, 1, 2, 3, 4, 5].map(i => [.018, .175 + i * .042, .175 - i * .052, .265 + i * .040, .285 - i * .058]),   // hair of the mane
  [.018, -.30,-.06, -.29,-.19], [.018, -.17,-.02, -.26,-.13], [.018, -.09,-.12, -.15,-.23], [.018, .09,.0, .0,-.12, -.02,-.20],   // flank
  [.044, -.67,.49, -.59,.61, -.43,.70, -.26,.68, -.11,.63], [.030, -.11,.63, -.05,.70, -.022,.81], [.032, -.022,.81, .015,.62, -.01,.47, -.05,.38], [.040, -.64,.47, -.42,.445, -.26,.48, -.16,.55], [.030, -.16,.55, -.05,.39],   // the sign above the back
  [.026, -.52,.385, -.38,.32, -.26,.26, -.14,.31, -.05,.38], [.020, -.46,.48, -.455,.57], [.020, -.27,.40, -.21,.28], [.020, -.20,.45, -.13,.33], [.022, -.12,.59, -.07,.47],
];
let engraved;
function engraving() {
  if (engraved) return engraved; const w = 1024, h = 716, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), X = a => (a + 1) / 2 * w, Y = b => (1 - b) / 2 * h;
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round'; x.globalCompositeOperation = 'lighten';
  // points along each cut, with its half-width: hand-cut lines thin out at their ends and waver a little on the way
  const cuts = GROOVES.map(([k, ...p], id) => {
    const n = p.length / 2, at = j => [X(p[2 * cl(j, 0, n - 1)]), Y(p[2 * cl(j, 0, n - 1) + 1])], out = [];
    for (let j = 0; j < n - 1; j++) { const [a, b, c2, d] = [at(j - 1), at(j), at(j + 1), at(j + 2)], N = Math.ceil(hypot(c2[0] - b[0], c2[1] - b[1]) / 3); for (let m = 0; m <= N; m++) { const t = m / N, f = e => .5 * (2 * b[e] + (c2[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c2[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c2[e] + d[e]) * t * t * t); out.push([f(0), f(1)]); } }
    const e = Math.min(14, out.length * .3); return out.map(([a, b], m) => [a, b, k * w / 4 * (.42 + .58 * Math.sqrt(min(1, (min(m, out.length - 1 - m) + 1) / e))) * (1 + .13 * Math.sin(m * .11 + id * 2.1) + .07 * Math.sin(m * .31 + id))]);
  });
  for (let i = 0; i < 9; i++) { // each groove is cut deeper toward its middle
    const q = (i + 1) / 9, g = Math.round(255 * Math.sin(q * PI / 2)), k = 1.4 - q; x.strokeStyle = x.fillStyle = `rgb(${g},${g},${g})`;
    x.lineWidth = .040 * w / 2 * k + 3; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 * .925, h / 2 * .915, 0, 0, 7); x.stroke();
    for (const cut of cuts) { x.beginPath(); for (const [a, b, r] of cut) { x.moveTo(a + r * k + 1, b); x.arc(a, b, r * k + 1, 0, 7); } x.fill(); }
  }
  engraved = new THREE.CanvasTexture(c); engraved.anisotropy = 8; return engraved;
}
/** Fallen red mudbricks, unburnt: the published account is of fallen red bricks outside the stone revetment. */
function bricks() {
  const [BL, BW, BH] = DIMENSIONS.bricks.brick, r = rng(5), G = new THREE.Group();
  // length, x, y, z, turn about x, y, z, redness, broken ends (left, right)
  const list = [[BL, -.145, .072, -.075, .02, .16, -.02, .3, 0, 0], [.235, .195, .070, -.050, -.03, -.42, .03, .8, 1, 0], [.35, .005, .193, -.075, .06, -.22, .035, .6, 0, 1], [.25, .060, .122, .118, 1.02, .20, .10, .2, 1, 0],
    [.215, -.085, .322, -.075, -.16, .55, .19, .9, 0, 1], [.165, -.235, .066, .120, .10, .75, -.10, .5, 1, 1], [.13, .270, .058, .125, -.12, -.6, .22, .1, 1, 1]];
  const parts = list.map(([L, x, y, z, a, b, c, red, bl, br], n) => {
    const hx = L / 2, hy = BH / 2, hz = (n > 4 ? .17 : BW) / 2, st = .0074, sd = n * 7.3 + 1, R = .013;
    const p = boxGrid(Math.round(L / st), Math.round(BH / st), Math.round(hz * 2 / st), (u, v, w, o, s) => {
      let X = u * hx, Y = v * hy, Z = w * hz; const ex = hx - abs(X), ey = hy - abs(Y), ez = hz - abs(Z), brk = u < 0 ? bl : br, cap = brk && ex < 1e-6;
      // rounded, slightly slumped faces
      const ix = cl(X, brk ? -hx : R - hx, brk ? hx : hx - R), iy = cl(Y, R - hy, hy - R), iz = cl(Z, R - hz, hz - R), dx = X - ix, dy = Y - iy, dz = Z - iz, d = hypot(dx, dy, dz) || 1, k = max(abs(dx), abs(dy), abs(dz)) / d;
      X = ix + dx * k; Y = iy + dy * k; Z = iz + dz * k;
      const e2 = ex + ey + ez - max(ex, ey, ez) - min(ex, ey, ez), edge = exp(-e2 / .017); // distance to the nearest edge
      const lump = fbm(X * 22 + sd, Y * 22, Z * 22 + sd, 4) * .010, chip = max(0, fbm(X * 17 - sd, Y * 17 + 4, Z * 17, 3) + .10) * .075 * edge, q = 1 / (hypot(X / hx, Y / hy, Z / hz) || 1);
      X -= X / hx * q * chip * .55; Y -= Y / hy * q * chip * .5; Z -= Z / hz * q * chip * .7; if (abs(v) > .99) Y += lump; if (abs(w) > .99) Z += lump * .7; if (abs(u) > .99 && !brk) X += lump * .7;
      if (brk) X += pow(abs(u), 5) * (vn(Y * 13 + sd, Z * 10, u + sd) * .034 + vn(Y * 34, Z * 31 + sd, 2) * .013 + fbm(Y * 85, Z * 85, sd, 3) * .010 + Z * (n % 2 ? .28 : -.22) + Y * .3);
      o[0] = X; o[1] = Y; o[2] = Z; s[0] = sd; s[1] = cap ? 1 : brk ? sm(.97, 1, abs(u)) * .6 : edge * .35; s[2] = red; s[3] = 1;
    });
    p.m = M(x, y, z, a, b, c); p.inv = p.m.clone().invert(); p.h = [hx, hy, hz]; return p;
  });
  const E = (p, x, y, z) => { const e = p.inv.elements, a = abs(e[0] * x + e[4] * y + e[8] * z + e[12]) - p.h[0], b = abs(e[1] * x + e[5] * y + e[9] * z + e[13]) - p.h[1], c = abs(e[2] * x + e[6] * y + e[10] * z + e[14]) - p.h[2]; return sqrt(max(a, 0) ** 2 + max(b, 0) ** 2 + max(c, 0) ** 2) + min(max(a, b, c), 0); };
  const gy = (x, z) => { const q = hypot(x / .345, z / .225); return .034 * (1 - sm(.35, 1.0, q)) + (.012 + .012 * fbm(x * 14, 3, z * 14, 4)) * (1 - sm(.7, 1, q)); };
  const occ = open((x, y, z, me) => { let d = y - .02; for (const p of parts) if (p !== me) d = min(d, E(p, x, y, z)); return d; }, .05), occB = open((x, y, z) => { let d = .05; for (const p of parts) d = min(d, E(p, x, y, z)); return d; }, .05);
  G.add(mesh(join(parts, occ), 'brick'));
  const earth = wrap(110, 26, (u, v, o, s) => { const t = u * 2 * PI, R = pow(v, .8), k = 1 + .09 * fbm(cos(t) * 2 + 9, sin(t) * 2, 1, 3), x = cos(t) * .345 * R, z = sin(t) * .222 * R; o[0] = x * k; o[2] = z * k; o[1] = v === 1 ? -.004 : gy(x, z); s[2] = -1; });
  G.add(mesh(join([earth], occB), 'bed'));
  const crumbs = []; for (let i = 0; i < 125; i++) {
    const t = r() * 6.283, q = sqrt(r()) * .93, x = cos(t) * .33 * q, z = sin(t) * .21 * q, k = .0035 + pow(r(), 3) * .017, sd = r() * 50, y = gy(x, z) + k * .35, red = r();
    if (parts.some(p => E(p, x, y, z) < k * .3)) continue; const n = k > .010 ? 5 : 3;
    const c = boxGrid(n, n, n, (a, b2, c2, o, s) => { const l = hypot(a, b2, c2), m = max(abs(a), abs(b2), abs(c2)), f = k * (m / l * .5 + .5) * (1 + .55 * vn(a * 1.6 + sd, b2 * 1.6, c2 * 1.6)); o[0] = a / m * f * .72; o[1] = b2 / m * f * .55; o[2] = c2 / m * f * .66; s[0] = sd; s[1] = .8; s[2] = red; }); c.m = M(x, y, z, r(), r() * 6, r()); crumbs.push(c);
  }
  G.add(mesh(join(crumbs, occB), 'brick')); return finish(G);
}

/** Broken, scorched storage jar of charred barley. The jar's exact profile, its handles and the line of the break are conjectural. */
function grain() {
  const G = new THREE.Group(), r = rng(11), T = DIMENSIONS.grain.wall;
  const pts = [[0, 0], [.045, .006], [.085, .030], [.125, .080], [.165, .160], [.195, .260], [.210, .360], [.207, .430], [.185, .495], [.140, .545], [.097, .572], [.074, .592], [.067, .615], [.070, .636], [.079, .648], [.081, .655]];
  const prof = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 14; k++) { const t = k / 14, a = pts[max(i - 1, 0)], b = pts[i], c = pts[i + 1], d = pts[min(i + 2, pts.length - 1)], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); prof.push([max(0, f(0)), max(0, f(1))]); } prof.push(pts.at(-1));
  const len = [0]; for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const at = s => { let a = 0, b = len.length - 1; while (b - a > 1) { const m = a + b >> 1; len[m] <= s ? a = m : b = m; } const t = cl((s - len[a]) / (len[b] - len[a])), p = prof[a], q = prof[b], dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy); return [p[0] + dx * t, p[1] + dy * t, dy / l, -dx / l]; };
  const sOf = y => { let i = 1; while (i < prof.length - 1 && prof[i][1] < y) i++; return mix(len[i - 1], len[i], cl((y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]))); };
  // height of the break round the jar (degrees from the front, height)
  const br = [[-180, .7], [-128, .7], [-121, .583], [-104, .566], [-96, .528], [-82, .541], [-70, .505], [-60, .47], [-51, .405], [-38, .372], [-22, .386], [-9, .345], [6, .352], [17, .338], [30, .371], [41, .362], [52, .428], [64, .455], [71, .512], [88, .530], [99, .561], [112, .548], [124, .600], [133, .7], [181, .7]];
  const cut = t => { const d = t * 180 / PI; let i = 1; while (br[i][0] < d) i++; const a = br[i - 1], b = br[i]; return min(.655, mix(a[1], b[1], (d - a[0]) / (b[0] - a[0])) + fbm(d * .16, 3, 1, 3) * .012); };
  const NU = 184, sc = [], S0 = sOf(.27), full = len.at(-1); for (let i = 0; i < NU; i++) sc.push(sOf(cut((i / NU) * 2 * PI - PI)));
  const nO = 56, nE = 4, nI = 22, NV = nO + nE + nI;
  const wob = (t, y) => 1 + .012 * sin(t * 2 + 1) * sm(.1, .3, y) + .010 * vn(cos(t) * 2, y * 9, sin(t) * 2);
  const jar = wrap(NU, NV, (u, v, o, s) => {
    const t = u * 2 * PI - PI, j = Math.round(v * NV), c = sc[Math.round(u * NU) % NU]; let q, inn = 0; if (j <= nO) q = c * pow(j / nO, .92); else if (j <= nO + nE) { q = c; inn = (j - nO) / nE; } else { q = mix(c, S0, (j - nO - nE) / nI); inn = 1; }
    const e = j > nO && j < nO + nE, p = at(q), atRim = q > full - .002, w = T * (1 + .25 * sm(full - .03, full, q)) * inn, lift = atRim ? sin(inn * PI) * .004 : e ? fbm(t * 40, inn * 5, q * 90, 3) * .004 : 0;
    const R = max(0, p[0] - p[2] * w) * wob(t, p[1]); o[0] = sin(t) * R; o[1] = p[1] - p[3] * w + lift; o[2] = cos(t) * R; s[1] = inn; s[2] = (j >= nO && j <= nO + nE && !atRim) ? 1 : 0; s[3] = inn === 1 ? mix(.35, 1, sm(.02, .16, o[1] - .40)) : 1;
  });
  const pots = [jar];
  for (const sg of [-1, 1]) pots.push(wrap(18, 40, (u, v, o, s) => { // loop handle at each side
    const a = v * PI, cx = .199 + sin(a) * .041, cy = mix(.462, .358, v) + .006 * sin(a * 2), nx = sin(a), ny = cos(a) * .8, l = hypot(nx, ny), q = u * 2 * PI, root = pow(abs(cos(a)), 6), w = .0135 * (1 + .35 * root), h = .0065 * (1 + .5 * root), k = 1 + .05 * vn(cos(q) + 7, v * 9, sin(q)); o[0] = sg * (cx + nx / l * cos(q) * h * k); o[1] = cy + ny / l * cos(q) * h * k; o[2] = sin(q) * w * k; s[3] = cos(q) < 0 ? .62 : 1;
  }, { flip: sg > 0 }));
  const gy = (x, z) => { const q = hypot(x, z) / .245; return .052 * (1 - sm(.3, 1, q)) + .006 * fbm(x * 20, 1, z * 20, 4) * (1 - sm(.8, 1, q)) + .026 * exp(-((x + .02) ** 2 + (z - .165) ** 2) / .0026) * (1 - sm(.9, 1, q)); };
  // three sherds of the lost shoulder
  [[-.150, .150, .5, .046, .034, 9], [.128, .172, 2.1, .036, .042, 4], [.190, .070, 3.9, .026, .030, 6]].forEach(([x, z, yaw, a, b, sd], i) => {
    const p = boxGrid(16, 2, 14, (u, v, w, o, s) => { const t = atan2(w, u), m = max(abs(u), abs(w)), R = (1 + .32 * vn(cos(t) * 1.7 + sd, sin(t) * 1.7, sd) + .06 * vn(t * 5, sd, 2)), X = u * R * a, Z = w * R * b; o[0] = X; o[2] = Z; o[1] = v * T * .5 - (X * X + Z * Z) * 2.4 * (i === 1 ? -1 : 1); s[1] = .5 - v * .5; s[2] = m > .99 ? 1 : 0; });
    p.m = M(x, gy(x, z) + .010, z, .16 * (i - 1), yaw, .12); pots.push(p);
  });
  const occJ = open((x, y, z) => y - gy(x, z) + .006, .035);
  G.add(mesh(join(pots, (x, y, z, a, b, c, p) => y < .16 ? occJ(x, y, z, a, b, c, p) : 1), 'pot'));
  const heap = (x, z) => .392 - .26 * z + .012 * fbm(x * 12, 5, z * 12, 3) - max(0, hypot(x, z) - .15) ** 2;
  const mound = wrap(96, 24, (u, v, o, s) => { const t = u * 2 * PI, R = v * .203, x = sin(t) * R, z = cos(t) * R; o[0] = x; o[1] = heap(x, z); o[2] = z; s[1] = 1; s[3] = mix(1, .45, sm(.80, 1, v)) * mix(.6, 1, sm(-.17, -.02, z)); }, { flip: true });
  const foot = wrap(110, 28, (u, v, o, s) => { const t = u * 2 * PI, k = 1 + .06 * vn(cos(t) * 3, 4, sin(t) * 3), R = v * .245, x = sin(t) * R, z = cos(t) * R; o[0] = x * k; o[1] = v === 1 ? -.003 : gy(x, z); o[2] = z * k; s[1] = cl(1.25 * exp(-((x + .02) ** 2 + (z - .165) ** 2) / .0036), 0, .998); s[2] = .22 + .2 * vn(x * 12, 8, z * 12); s[3] = mix(.35, 1, sm(.105, .19, R)); }, { flip: true });
  G.add(mesh(join([mound, foot]), 'bed', { GRAINS: 1 }));
  // single grains lying on the heap and at the foot
  const A = DIMENSIONS.grain.grain, one = wrap(7, 5, (u, v, o) => { const x = -cos(v * PI), q = pow(max(0, 1 - x * x), .55), a = u * 2 * PI; o[0] = x * A[0] / 2; o[1] = sin(a) * q * A[1] / 2; o[2] = cos(a) * q * A[2] / 2 * (cos(a) < 0 ? .88 : 1); }, { flip: true });
  const seeds = [], up = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Quaternion(), X = new THREE.Quaternion(), add = (x, y, z, nx, ny, nz, tilt) => { n.set(nx, ny, nz).normalize(); Q.setFromUnitVectors(up, n); Y.setFromAxisAngle(up, r() * 6.283); X.setFromEuler(new THREE.Euler((r() < .4 ? PI : 0) + (r() - .5) * 1.4, (r() - .5) * tilt, 0)); seeds.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.multiply(Y).multiply(X), new THREE.Vector3(1, 1, 1).multiplyScalar(.86 + r() * .28))); };
  const slope = (f, x, z) => { const e = .004; return [-(f(x + e, z) - f(x - e, z)) / (2 * e), 1, -(f(x, z + e) - f(x, z - e)) / (2 * e)]; };
  for (let i = 0; i < 640; i++) { const t = r() * 6.283, R = sqrt(r()) * .194, x = sin(t) * R, z = cos(t) * R; add(x, heap(x, z) + .0016 + r() * .0012, z, ...slope(heap, x, z), .9); }
  for (let i = 0; i < 330; i++) { const w = i < 230 ? .034 : .075, x = -.02 + (r() + r() + r() - 1.5) * w * 1.5, z = .168 + (r() + r() + r() - 1.5) * w; if (hypot(x, z) > .236 || hypot(x, z) < .10) continue; add(x, gy(x, z) + .0013 + r() * .001, z, ...slope(gy, x, z), .5); }
  const og = join([one]); og.deleteAttribute('aS'); const sd = new Float32Array(seeds.length * 4); for (let i = 0; i < seeds.length; i++) sd.set([r() * 40, r(), r(), .92], i * 4); og.setAttribute('aS', new THREE.InstancedBufferAttribute(sd, 4));
  const im = new THREE.InstancedMesh(og, material('grain'), seeds.length); seeds.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; G.add(im); return finish(G);
}

/** Egyptian scarab, back toward +z, head up.
 *  Worked out at 14 x 20 x 9 mm, then brought to the size of the real one. */
function scarab() {
  const K = 0.9, [W, L, D] = DIMENSIONS.scarab.size.map(v => v * 1000 / K), G = new THREE.Group(), z0 = -D / 2, zp = z0 + 1.35, ze = zp + 2.55, top = D / 2; // millimetres
  const oval = (c, s) => pow(pow(abs(c) / (W / 2), 2.25) + pow(abs(s) / (L / 2), 2.25), -1 / 2.25);
  const g = (a, b) => exp(-a * a / (b * b)), nT = 84, nS = 38, nP = 8, nB = 14, NV = nT + nS + nP + nB, NU = 372;
  const seg = (x, y, a, b, c, d) => { const u = c - a, v = d - b, t = cl(((x - a) * u + (y - b) * v) / (u * u + v * v)); return hypot(x - a - u * t, y - b - v * t); };
  // legs in the side band: distance along the outline (mm, 0 = middle of the side, + toward the head) and height 0..2.55
  const legs = [[[1.6, 2.3], [4.2, 1.35], [6.6, 1.9], [9.1, .55]], [[.4, 2.4], [-1.5, 1.25], [.9, .35]], [[-2.2, 2.4], [-5.0, 1.5], [-3.4, .4]], [[-5.0, 1.5], [-8.6, .5]]];
  const p = wrap(NU, NV, (u, v, o, s) => {
    const j = Math.round(v * NV), t = u * 2 * PI, a = t + .30 * sin(2 * t), c = cos(a), n = sin(a), Rp = oval(c, n), dg = a * 180 / PI, off = min(abs(dg - 90), 90), teeth = .16 * cos(off / 21 * PI * 5) * sm(21, 15, off);
    const Rd = Rp * (.965 - .10 * g(off - 34, 8) + .012 * g(off, 14)) + teeth; let R, z;
    if (j <= nT) { // the back
      const q = j / nT, rho = 1 - pow(1 - q, 1.75); R = Rd * rho; const x = c * R, y = n * R, x2 = abs(x), el = 1.75 + .10 * x2 - .03 * x2 * x2, pr = 6.05 - .055 * x2 * x2; const h = pow(max(0, 1 - pow(rho, 2.5)), .56);
      z = ze + (top - ze) * h * (1 - .10 * sm(2, 7.5, y) - .04 * sm(-3, -8, y)); const m = sm(0, .25, h); // parts step down toward the head
      z -= m * (.16 * sm(el - .25, el + .15, y) * sm(el + 1.6, el, y) + .42 * sm(pr - .25, pr + .12, y) + .10 * g(x, .35) * sm(el + .1, el - .3, y));
      z += m * (.36 * g(x2 - 2.75, .55) * g(y - 6.75, .6) - .22 * sm(7.5, 7.9, y + .1 * x2 * x2)); s[0] = 0; s[2] = rho; s[3] = mix(1, .8, sm(.93, 1, rho));
    } else if (j <= nT + nS) { // the sides, legs in relief; the drilled hole comes out at head and tail
      const q = (j - nT) / nS, h = (1 - q) * 2.55; z = zp + h; const side = c < 0 ? PI - a : a, d = (side > PI ? side - 2 * PI : side) * 8.6, in_ = sm(0, .12, q) * sm(1, .90, q), end = sm(9.6, 11.2, abs(d));
      let l = 9; for (const g2 of legs) for (let k = 0; k < g2.length - 1; k++) l = min(l, seg(d, h, ...g2[k], ...g2[k + 1]) + .05 * k); const leg = sm(.46, .26, l), hole = hypot((abs(a - PI / 2) < 1 ? a - PI / 2 : a - 1.5 * PI) * L / 2, h - 1.28), H = abs(n) > .8 ? sm(.80, .66, hole) : 0;
      R = mix(Rd, Rp * .955, q) - in_ * (1.15 * (1 - leg) * (1 - .72 * end) + .22 * leg) - H * 3.4; s[0] = 1; s[1] = max(leg, end); s[2] = H; s[3] = mix(1, mix(.42, 1, max(leg, end * .8)), in_) * (1 - .9 * H);
    } else if (j <= nT + nS + nP) { const q = (j - nT - nS) / nP; R = Rp * .955 + Rp * .045 * pow(sin(min(q * PI, PI / 2)), .6) - .10 * sm(.75, 1, q); z = mix(zp, z0, sm(0, 1, q)); s[0] = 1; s[1] = 1; } // edge of the base
    else { const q = (j - nT - nS - nP) / nB; R = (Rp - .10) * (1 - q); z = z0; s[0] = 2; s[2] = 1 - q; }
    const w = s[0] === 1 && s[2] > 0 ? 0 : .05 * fbm(c * R * .5, n * R * .5, z * .5, 3); o[0] = c * R / 1000; o[1] = n * R / 1000; o[2] = (z + (s[0] === 2 ? w * .3 : w)) / 1000;
  }, { flip: true });
  const all = join([p]); all.scale(K, K, K); G.add(mesh(all, 'scarab')); return finish(G, { lies: true });
}

/** Five iron arrowheads side by side, points up, seen from above; two are bent, as many were. The selection is conjectural. */
function arrowheads() {
  const G = new THREE.Group(), LEN = DIMENSIONS.arrowheads.lengths;
  // width, thickness, share of the length that is tang, where the blade is widest, point broken off, orange, soil, lean, [where bent, sideways, forward]
  const kind = [[.0160, .0062, .33, .40, 0, .4, .1, .05], [.0165, .0072, .28, .45, .05, 0, .8, -.04, [.27, -.55, .10]], [.0145, .0082, .26, .42, 0, .5, .45, .02], [.0200, .0060, .33, .30, .03, 1, 0, -.05], [.0145, .0066, .26, .46, .02, .6, .7, .04, [.68, .42, .50]]];
  const parts = kind.map(([w, th, tang, wide, blunt, orange, soil, lean, bent], n) => {
    const L = LEN[n], sd = n * 11.7 + 2, p = wrap(52, 158, (u, v, o, s) => {
      const t = u * 2 * PI, c = cos(t), i = sin(t), end = v === 0 || v === 1, y = v * L; let hw, ht;
      if (v < tang) { const q = v / tang; hw = mix(.0017, .0035, pow(q, .8)); ht = mix(.0015, .0029, q); const m = sm(.80, 1, q); hw = mix(hw, w * .5 * .62, m * m); ht = mix(ht, th * .5 * .92, m); }
      else { const q = (v - tang) / (1 - tang) * (1 - blunt), b = q < wide ? mix(.62, 1, sin(q / wide * PI / 2)) : pow(cos((q - wide) / (1 - wide) * PI / 2), .86); hw = w * .5 * b; ht = th * .5 * (.25 + .75 * pow(b, .7)) * (1 - .15 * q); }
      const cap = min(1, sqrt(max(0, 1 - pow(max(0, 1 - min(v, 1 - v) * L / .0016), 2)))); hw *= cap; ht *= cap;
      const k = 1 / pow(pow(abs(c), 1.35) + pow(abs(i), 1.35), 1 / 1.35), bl = sm(tang - .03, tang + .05, v);  // blade has a lozenge section with a low midrib
      let x = c * mix(1, k, bl) * hw, z = i * mix(1, k, bl) * ht, Y = y; const f = 170, a = fbm(x * f + sd, y * f, z * f + sd, 4), b = vn(x * 60 + sd, y * 75, z * 60), pl = floor((vn(x * 130, y * 130 + sd, z * 130) * 1.2 + 1) * 2.5) / 2.5 - .8, amp = end ? 0 : cap * (n === 3 ? .55 : 1), dsp = amp * (a * .0017 + b * .0009 + pl * .00055), nl = hypot(c * ht, i * hw) || 1;
      x += c * ht / nl * dsp * 1.1; z += i * hw / nl * dsp; x += .0012 * vn(y * 30, sd, 1);
      if (bent) { const yb = bent[0] * L, sg = bent[0] < .5 ? -1 : 1, d = y - yb, g = sm(-.005, .006, d * sg), q = hypot(bent[1], bent[2]), A = q * g; Y = yb + d * cos(A); x += d * sg * sin(A) * bent[1] / q; z += d * sg * sin(A) * bent[2] / q; }
      o[0] = x; o[1] = Y - L / 2; o[2] = z; s[0] = sd; s[1] = orange; s[2] = soil;
    }, { flip: true });
    p.m = M((n - 2) * .0685, (L - .08) * .28, 0, 0, n * 1.0 % .3 - .1, lean * 1.6); return p;
  });
  G.add(mesh(join(parts), 'rust')); return finish(G, { lies: true });
}

/** Six sling stones in a small pile: five of limestone, one of flint. */
function slingstones() {
  const G = new THREE.Group(), R = DIMENSIONS.slingstones.radii, r = rng(23);
  const at = [[-.0345, 0, -.020], [.0335, 0, -.022], [.0005, 0, .0375], [-.0005, .0535, -.0025], [-.0790, 0, .0310], [.0745, 0, .0310]], C = at.map(([x, y, z], i) => [x, y + R[i], z, R[i]]);
  const parts = C.map(([x, y, z, rad], n) => {
    const sd = n * 5.31 + 1, pl = []; for (let i = 0; i < 26; i++) { const a = r() * 6.283, c = r() * 2 - 1, s = sqrt(1 - c * c); pl.push([s * cos(a), c, s * sin(a), i < 14 ? .955 + r() * .03 : .925 + r() * .04]); } // pecked facets and a few knocked chips
    const ax = [1 + (r() - .5) * .07, 1 + (r() - .5) * .08, 1 + (r() - .5) * .07], N = 37, p = boxGrid(N, N, N, (a, b, c, o, s) => {
      a = Math.tan(a * PI / 4); b = Math.tan(b * PI / 4); c = Math.tan(c * PI / 4); const l = hypot(a, b, c); a /= l; b /= l; c /= l; let f = 1 + .055 * vn(a * 1.4 + sd, b * 1.4, c * 1.4);
      for (const h of pl) { const d = a * h[0] + b * h[1] + c * h[2]; if (d > .8) { const e = h[3] / d, k = .012, m = cl(.5 + .5 * (e - f) / k); f = mix(e, f, m) - k * m * (1 - m); } }
      f += .020 * fbm(a * 6 + sd, b * 6, c * 6, 4) - .018 * max(0, vn(a * 9, b * 9 + sd, c * 9) - .45); o[0] = a * rad * f * ax[0]; o[1] = b * rad * f * ax[1]; o[2] = c * rad * f * ax[2]; s[0] = sd; s[1] = [.35, .75, .1, 0, 1, 2][n]; s[2] = [0, .5, 1, 0, .3, .9][n];
    }); p.m = M(x, y, z); return p;
  });
  G.add(mesh(join(parts, open((x, y, z, me) => { let d = .06; for (let i = 0; i < 6; i++) if (parts[i] !== me) d = min(d, hypot(x - C[i][0], y - C[i][1], z - C[i][2]) - C[i][3]); return d; }, .022)), 'stone')); return finish(G);
}

/** Iron chain, 37 cm, four long narrow links rusted together, posed as in the published photograph (Ussishkin 2015, fig. 19). */
function chain() {
  const { linkLength: LL, bar, width } = DIMENSIONS.chain, G = new THREE.Group(), rb = bar / 2 - .0006, hw = width / 2 - rb, hl = LL / 2 - rb, st = hl - hw, per = 4 * st + 2 * PI * hw, px = .000371; // metres per pixel of the figure
  // middle of each link in the figure (pixels), direction, turn about its own length (0 = seen face on)
  const pose = [[124, 178, 1.948, .22], [212, 58, .03, 1.30], [397, 158, -1.005, -1.28], [512, 320, -.796, .30]].map(([x, y, a, t]) => [(x - 320) * px, (216 - y) * px, a, t]);
  const parts = pose.map(([cx, cy, b, tl], n) => {
    const sd = n * 9.1 + 3, wd = [.22, .66, .30, .74][n], p = wrap(30, 330, (u, v, o, s) => {
      let d = v * per, X, Y, nx, ny; const q = PI * hw; // path of the bar: straight, end, straight, end
      if (d < 2 * st) { X = d - st; Y = -hw; nx = 0; ny = -1; } else if ((d -= 2 * st) < q) { const a = d / hw - PI / 2; nx = cos(a); ny = sin(a); X = st + nx * hw; Y = ny * hw; } else if ((d -= q) < 2 * st) { X = st - d; Y = hw; nx = 0; ny = 1; } else { d -= 2 * st; const a = d / hw + PI / 2; nx = cos(a); ny = sin(a); X = -st + nx * hw; Y = ny * hw; }
      Y *= 1 - .10 * pow(max(0, 1 - (X / st) ** 2), 2); const t = u * 2 * PI, c = cos(t), i = sin(t), f = 130, x = X + nx * c * rb, y = Y + ny * c * rb, z = i * rb, w = (v - wd + 1.5) % 1 - .5;
      const k = rb * .96 + .0010 * exp(-((w * per / .010) ** 2)) + .0036 * fbm(x * f + sd, y * f, z * f, 4) + .0014 * vn(x * 60, y * 60 + sd, z * 60) + .0006 * (floor((vn(x * 150 + sd, y * 150, z * 150) + 1) * 2.5) / 2.5 - .8);
      o[0] = X + nx * c * k; o[1] = Y + ny * c * k; o[2] = i * k; s[0] = 3; s[1] = .15; s[2] = .25;
    }, { loop: true, flip: true });
    p.m = new THREE.Matrix4().makeRotationZ(b).multiply(new THREE.Matrix4().makeRotationX(tl)).setPosition(cx, cy, 0); p.inv = p.m.clone().invert(); p.whole = true; return p;
  });
  // swellings of rust where the links have fused, and at the free end
  const lumps = [[190, 262, .0165, .0215, .0150, 1.9], [340, 62, .0165, .0150, .0155, .2], [447, 243, .0140, .0135, .0145, -.9], [92, 50, .0125, .0110, .0125, .3]].map(([x, y, a, b, c, t], n) => {
    const p = boxGrid(26, 26, 26, (u, v, w, o, s) => { const l = hypot(u, v, w); u /= l; v /= l; w /= l; const k = 1 + .34 * vn(u * 1.7 + n * 7, v * 1.7, w * 1.7) + .34 * fbm(u * 3.4, v * 3.4 + n * 9, w * 3.4, 3); o[0] = u * a * k; o[1] = v * b * k; o[2] = w * c * k; s[0] = 3; s[1] = .15; s[2] = .25; }); p.whole = true;
    p.m = M((x - 320) * px, (216 - y) * px, 0, 0, 0, t); p.c = [(x - 320) * px, (216 - y) * px, min(a, b)]; return p;
  });
  const dist = (x, y, z, me) => { let d = .05; for (const p of parts) if (p !== me) { const e = p.inv.elements, a = e[0] * x + e[4] * y + e[8] * z + e[12], b = e[1] * x + e[5] * y + e[9] * z + e[13], c = e[2] * x + e[6] * y + e[10] * z + e[14]; d = min(d, hypot(hypot(a - cl(a, -st, st), b) - hw, c) - rb); } for (const p of lumps) if (p !== me) d = min(d, hypot(x - p.c[0], y - p.c[1], z) - p.c[2]); return d; };
  G.add(mesh(join([...parts, ...lumps], open(dist, .006)), 'rust')); return finish(G, { lies: true });
}

export const OBJECTS = { bricks, grain, scarab, arrowheads, slingstones, chain };
