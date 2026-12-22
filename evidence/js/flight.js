// Camera poses and keyframed flights. A "view" is a point looked at plus distance, heading and pitch.
import * as THREE from 'three';
const D = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const pose = () => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 38, dist: 1e7, lon: 0 });

/** monotone cubic interpolation: smooth, and never overshoots a keyframe */
function curve(ts, vs) {
  const n = ts.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue;
    const a = ts[i] - ts[i - 1], b = ts[i + 1] - ts[i], w1 = 2 * b + a, w2 = b + 2 * a;
    m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  }
  return t => {
    if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], s = (t - ts[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * vs[i] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * vs[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}
export function makeFlight(keys) {
  const ts = keys.map(k => k.t), c = {};
  for (const f of ['lon', 'lat', 'h', 'heading', 'pitch']) c[f] = curve(ts, keys.map(k => k[f]));
  c.dist = curve(ts, keys.map(k => Math.log(k.dist)));
  return t => ({ lon: c.lon(t), lat: c.lat(t), h: c.h(t), heading: c.heading(t), pitch: c.pitch(t), dist: Math.exp(c.dist(t)) });
}
const m4 = new THREE.Matrix4();
/** pose for a view of the Earth */
export function viewPose(earth, v, out = pose()) {
  const p = clamp(v.pitch, 4, 90) * D, hd = v.heading * D, f = earth.localFrame(v.lon, v.lat), target = earth.toWorld(v.lon, v.lat, v.h ?? 0);
  const H = f.n.clone().multiplyScalar(Math.cos(hd)).addScaledVector(f.e, Math.sin(hd));
  const back = H.clone().multiplyScalar(-Math.cos(p)).addScaledVector(f.u, Math.sin(p)), up = H.clone().multiplyScalar(Math.sin(p)).addScaledVector(f.u, Math.cos(p));
  out.pos.copy(target).addScaledVector(back, v.dist);
  out.quat.setFromRotationMatrix(m4.makeBasis(new THREE.Vector3().crossVectors(up, back), up, back));
  if (v.dist < 5000) out.pos.y = Math.max(out.pos.y, earth.groundAt(out.pos.x, out.pos.z) + 6);
  out.dist = v.dist; out.lon = v.lon; out.fov = v.fov ?? 38; return out;
}
/** pose for someone standing at a spot: yaw is a compass direction, pitch is up or down */
export function standPose(s, out = pose()) {
  out.pos.set(s.x, s.y, s.z); out.quat.setFromEuler(new THREE.Euler(s.pitch * D, -s.yaw * D, 0, 'YXZ'));
  out.fov = s.fov ?? 60; out.dist = 60; out.inside = s.inside; return out;
}
export function blend(a, b, e, out = pose()) {
  out.pos.lerpVectors(a.pos, b.pos, e); out.quat.slerpQuaternions(a.quat, b.quat, e);
  out.fov = a.fov + (b.fov - a.fov) * e; out.dist = Math.exp(Math.log(a.dist) * (1 - e) + Math.log(b.dist) * e); out.lon = a.lon + (b.lon - a.lon) * e; return out;
}
