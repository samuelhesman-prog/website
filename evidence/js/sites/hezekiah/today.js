// Hezekiah's Tunnel as it can be walked today: knee-deep water from the Gihon Spring, a torch in the hand, and daylight at the Siloam end.
import * as THREE from 'three';
import { asset } from '../../earth.js';
import * as T from './tunnel.js';
import { route, modernCity } from './surface.js';
export async function build({ ground }) {
  const group = new THREE.Group(), below = new THREE.Group(), above = new THREE.Group(); group.add(below, above);
  const rock = T.rockMaterial(), wall = T.passage(rock), line = route(ground, false); below.add(wall, T.water(), ...T.ends(rock)); above.add(line, ...await modernCity(ground, await (await fetch(asset('hezekiah/buildings.json'))).json()));
  const L = T.walk.length, F = T.FIND_S, out = T.path.dir(F), side = T.SIDE, r = T.right(F).multiplyScalar(side), w = T.half(F, side);
  // daylight from the Siloam end, and one small lamp on the inscription's wall so that it can be found
  const lamps = [{ s: L, p: T.place(L - 0.3, 0, 2.6), color: [3.0, 2.8, 2.45], reach: 13, steady: true }, { s: L, p: T.place(L - 1.2, 0, 1.2), color: [0.7, 0.65, 0.55], reach: 8, steady: true }, { s: F, p: T.place(F - 0.35, -side * 0.12, 1.75), color: [0.62, 0.46, 0.27], reach: 3.2, steady: true }, { s: 1, p: T.place(1.2, 0, 1.9), color: [0.8, 0.62, 0.4], reach: 6, steady: true }];
  // the stone's face looks across the passage, away from its wall
  const pos = T.place(F, side * (w - 0.012), 1.04), face = r.clone().negate(), quaternion = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0).cross(face), new THREE.Vector3(0, 1, 0), face));
  const find = { ...T.stand(F - 0.72), id: 'inscription', name: 'The inscription', fov: 62 }, aim = pos.clone().sub(new THREE.Vector3(find.x, find.y, find.z)); find.yaw = Math.atan2(aim.x, -aim.z) * 180 / Math.PI + side * 4; find.pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) * 180 / Math.PI + 5;
  return {
    group, walk: { ...T.walk, limits: () => [1.6, L - 2.2] },
    stands: [find, { ...T.stand(T.path.meet + 2.2, 0, -5), id: 'meet', name: 'Meeting point', fov: 66 }, { ...T.stand(5, 0, -7), id: 'spring', name: 'The spring', fov: 66 }],
    hotspots: [{ id: 'inscription', position: pos, quaternion, width: 0.72, height: 0.332 }],
    stone: map => ({ front: T.propMaterial({ map }), body: T.propMaterial({ colour: 'vec3(.55,.44,.31)' }) }),
    update(t, camera, inside) {
      below.visible = inside; above.visible = !inside; line.userData.tick(t); if (!inside) return;
      const s = T.path.near(camera.position.x, camera.position.z); T.light.uTime.value = t; T.light.uAge.value = 1; T.light.uBeam.value = 1; T.light.uHand.value.set(1, 0.93, 0.80, 1.55); T.light.uEye.value.copy(camera.position); camera.getWorldDirection(T.light.uDir.value); T.useLamps(lamps, s, t); wall.userData.window(s);
    },
  };
}
