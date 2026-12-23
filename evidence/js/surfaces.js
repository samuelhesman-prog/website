// Shared surfaces: real photographs of stone, plaster, tiles and soil (Poly Haven, CC0), packed by tools/pack_surfaces.py.
// Each picture holds slope (red, green) and light-and-shade (blue, mean one half); colour stays with the place that uses it.
import * as THREE from 'three';
import { asset } from './earth.js';
const got = {};
export const photo = name => got[name] ??= new THREE.TextureLoader().loadAsync(asset(`surf/${name}.jpg`)).then(t => { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; });
/** names → uniforms uS_name */
export const photos = async (...names) => Object.fromEntries(await Promise.all(names.map(async n => ['uS_' + n, { value: await photo(n) }])));
/** for the fragment shader. gTilt gathers the slope in the space of the point that was passed in; read it back after the normal is known */
export const SURFACE = names => `${names.map(n => `uniform sampler2D uS_${n};`).join(' ')}
  vec3 gTilt=vec3(0.);
  // photo m wrapped round a solid: p in metres, n the face direction, s metres across one picture, k how rough; gives shade around 1
  float wrap3(sampler2D m,vec3 p,vec3 n,float s,float k){ vec3 w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z+1e-5; vec3 x=texture2D(m,p.zy/s).xyz,y=texture2D(m,p.xz/s).xyz,z=texture2D(m,p.xy/s).xyz; vec3 a=x*2.-1.,b=y*2.-1.,c=z*2.-1.;
    gTilt+=k*(vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,-b.y)*w.y+vec3(c.xy,0.)*w.z); return 1.+k*1.5*(x.z*w.x+y.z*w.y+z.z*w.z-.5); }
  // the same for flat-sided things, reading only the side one looks at
  float face3(sampler2D m,vec3 p,vec3 n,float s,float k){ vec3 f=abs(n); vec2 u; bool X=f.x>f.y&&f.x>f.z,Y=!X&&f.y>f.z; u=X?p.zy:Y?p.xz:p.xy; vec3 a=texture2D(m,u/s).xyz; vec2 t=a.xy*2.-1.; gTilt+=k*(X?vec3(0.,t.y,t.x):Y?vec3(t.x,0.,-t.y):vec3(t,0.)); return 1.+k*1.5*(a.z-.5); }
  // the same laid flat on the ground, read twice so that the repeat does not show
  float flat2(sampler2D m,vec2 p,float s,float k){ vec3 a=texture2D(m,p/s).xyz,b=texture2D(m,mat2(.8,-.6,.6,.8)*p/(s*4.7)+.37).xyz; vec2 t=a.xy*2.-1.; gTilt+=k*vec3(t.x,0.,-t.y); return 1.+k*(1.3*(a.z-.5)+1.1*(b.z-.5)); }`;
/** put after normal_fragment_maps: toView turns the tilt into the camera's space */
export const TILT = toView => `#include <normal_fragment_maps>\nnormal=normalize(normal+(${toView})*gTilt*.9);`;
