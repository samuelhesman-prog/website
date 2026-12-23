// The sanctuary of Apollo as it stands today: foundations, a rebuilt treasury, and a few columns put up again.
// [S] places and outlines as in kit.js; which things stand again: temple columns at the east end, the Athenian treasury, the altar of the Chians, three slim columns of the stoa    [C] heights of ruined walls, loose blocks, plants
// DIDACTIC [C]: the piece with Gallio's name is in the Delphi Archaeological Museum. It stands on a block beside the temple here, on the terrace the letter belongs to; the exact wall is not known to us.
import * as THREE from 'three';
import { plant } from '../../trees.js';
import { breathe, asset } from '../../earth.js';
import * as D from './kit.js';
const { K, lin, local, rect, RECT, px, T } = D;
export async function build({ ground }) {
  const L = D.land(ground), H = L.height, k = new D.Kit(77), { r, rr } = k, group = new THREE.Group(), meta = await (await fetch(asset('delphi/terrain.json'))).json(), Y = L.yOf;
  const lime = lin('#a9a293'), poros = lin('#b3a68c'), white = lin('#cdc4b0'), dark = lin('#565b61'), grey = lin('#8f897c');
  const F = local(D.TEMPLE, 13, 16.2), seat = local(D.TEMPLE, 12.7, 18.1), clear = (x, z) => Math.hypot(x - F[0], z - F[1]) > 3.4 && Math.hypot(x - 24.5, z - 56) > 6;
  const block = (x, z, s = rr(0.4, 1.1), y = H(x, z)) => clear(x, z) && k.box(x, y - 0.1, z, s * rr(1, 1.8), s * rr(0.45, 0.8), s, r() * 3.2, r() < 0.5 ? lime : poros, 0, rr(0.85, 1.12), rr(-0.08, 0.08), rr(-0.08, 0.08));
  // ---- the temple: platform, paving, columns put up again at the east end
  { const o = D.TEMPLE, y = T + 1.35, U = 58.2, V = 21.7, t = 1.75; D.steps(k, o, o.u, o.v, y - 0.02, 3, 0.45, 0.42, poros, 7); k.at(o, 'box', 0, y - 0.3, 0, U, 0.3, V, lime, K.PAVE);
    for (const e of [-1, 1]) for (let i = 0; i < 13; i++) if (r() < 0.8) k.at(o, 'box', -18 + i * 3.1, y - 0.05, e * 5.4, 2.9, rr(0.25, 0.9), 1, poros, K.ASHLAR); for (const u of [-16, 14]) k.at(o, 'box', u, y - 0.05, 0, 1, 0.5, 9.6, poros, K.ASHLAR);
    const full = 10.6, stump = (u, v, f) => { if (f > 0.99) D.doric(k, o, u, y, v, t, full, poros); else { const n = Math.max(1, Math.round(f * 12)); for (let i = 0; i < n; i++) k.at(o, 'drum', u + rr(-0.02, 0.02), y + i * 0.8, v + rr(-0.02, 0.02), t * (1 - i * 0.0145), 0.79, t * (1 - i * 0.0145), poros, 0, rr(0.86, 1.1), r() * 3); } };
    const E = U / 2 - 1.05, W = V / 2 - 1.05; stump(E, -W, 0.55); stump(E, -W + 3.92, 1); stump(E, -W + 7.84, 0.75); stump(E, -W + 11.76, 0.84); stump(E, W - 3.92, 0.42); stump(E, W, 0.17); stump(E - 4, W, 0.6); for (let i = 2; i < 13; i++) if (r() < 0.3) stump(E - i * 4.01, W, 0.09);
    for (let i = 0; i < 7; i++) k.at(o, 'box', o.u / 2 + 6.2 - i * 0.9, T - 1, 0, 0.95, 1 + 0.19 * (i + 1), 4.2, lime); for (let i = 0; i < 9; i++) { const [x, z] = local(o, rr(-26, 24), rr(13.4, 15)); if (clear(x, z)) k.add('drum', x, H(x, z) - 0.1, z, t, rr(0.5, 0.8), t, r() * 3, poros, 0, rr(0.85, 1.1)); } }
  await breathe();
  // ---- altar, polygonal wall, stoa of the Athenians
  { const o = { ...rect(RECT.altar), u: 8.6, v: 5.1 }; o.ry = D.TEMPLE.ry + Math.PI / 2; for (let i = 0; i < 3; i++) k.at(o, 'box', 0, T - 1.5, 0, 9.4 - i * 0.6, 1.8 + i * 0.28, 5.8 - i * 0.6, i ? dark : white); k.at(o, 'box', -1.6, T, 0, 4.8, 3.4, 3, dark, K.ASHLAR); k.at(o, 'box', 2.2, T, 0, 2.9, 1.9, 3, dark, K.ASHLAR); k.at(o, 'box', -1.6, T + 3.4, 0, 5.1, 0.35, 3.4, white); }
  const TT = L.terrace, edge = (u, v) => local(TT, u, v), S0 = edge(-38, 21.3), S1 = edge(30.5, 21.3); D.wallAlong(k, L, () => T - 0.02, [S0, S1], 0.25, 1.3, lime, K.POLY, () => false, 11); D.wallAlong(k, L, () => T, [edge(-38.8, 21), edge(-38.8, -20)], 0.2, 1.1, lime, K.POLY, () => false, 9); D.wallAlong(k, L, H, [edge(-38, -23.2), edge(36, -23.2)], 0.3, 1.2, grey, K.ASHLAR, () => r() < 0.12, 9);
  { const [x, z] = edge(14, 24.4), o = { x, z, ry: TT.ry }, y = T - 6; for (let i = 0; i < 3; i++) k.at(o, 'box', 0, y - 3 + i * 0.28, 0.4 - i * 0.2, 28 - i * 0.6, 3, 4.8 - i * 0.6, lime); for (const i of [2, 3, 5]) D.doric(k, o, -12.6 + i * 3.6, y + 0.56, 1.5, 0.42, 3.3, white); k.at(o, 'drum', -12.6, y + 0.56, 1.5, 0.42, 0.9, 0.42, white); }
  // ---- the rebuilt treasury of the Athenians; footings of everything else
  D.treasury(k, RECT.athens, Y.athens, [20, 50], white, { h: 5, tile: white, paint: white });
  for (const [n, q] of Object.entries(RECT)) { if (['temple', 'altar', 'athens', 'stoaAthens', 'naxos'].includes(n)) continue; const o = rect(q), y = Y[n] ?? H(o.x, o.z), big = o.u > 20, h = () => rr(0.25, ['sikyon', 'thebes', 'siphnos', 'council'].includes(n) ? 1.3 : 0.8); k.at(o, 'box', 0, y - 3, 0, o.u, 3.2, o.v, lime, K.ASHLAR); const m = Math.max(2, Math.round(o.u / 2.2)), w = Math.max(2, Math.round(o.v / 2.2)); for (let i = 0; i < m; i++) for (const e of [-1, 1]) if (r() < 0.78) k.at(o, 'box', -o.u / 2 + o.u * (i + 0.5) / m, y, e * (o.v / 2 - 0.35), o.u / m, h() * (big && e > 0 ? 2.2 : 1), 0.6, lime, K.ASHLAR, rr(0.9, 1.08)); for (let i = 0; i < w; i++) for (const e of [-1, 1]) if (r() < 0.7) k.at(o, 'box', e * (o.u / 2 - 0.35), y, -o.v / 2 + o.v * (i + 0.5) / w, 0.6, h(), o.v / w, lime, K.ASHLAR, rr(0.9, 1.08)); }
  await breathe();
  // ---- half-round bases by the road, pillars, serpent column
  for (const [cx, cz, s] of [[69.5, 61.5, -1], [73, 73, 1]]) { const y = H(cx, cz), a0 = Math.atan2(11.5, 3.5) + (s < 0 ? Math.PI : 0); for (let i = 0; i < 11; i++) { const a = a0 - 1.45 + 2.9 * i / 10; k.box(cx + Math.cos(a) * 6, y - 2, cz + Math.sin(a) * 6, 1.1, 2.2 + r() * 0.9, 1.9, -a, lime, K.ASHLAR); } }
  { const p = (u, v, h, w = 1.9) => { const [x, z] = px(u, v), y = H(x, z); k.box(x, y - 1.5, z, w + 1, 2.3, w + 1.4, D.TEMPLE.ry, lime, K.ASHLAR); if (h) k.box(x, y + 0.8, z, w, h, w * 1.3, D.TEMPLE.ry, white, K.ASHLAR); }; p(1145, 462, 7.6); p(1118, 640, 1.2); p(1303, 552, 2.4, 3); p(1108, 470, 0); p(1190, 455, 0.8);
    const [x, z] = px(1275, 585), y = H(x, z); k.add('drum', x, y - 1, z, 2.4, 1.7, 2.4, 0, lime); for (let i = 0; i < 29; i++) k.add('disc', x, y + 0.7 + i * 0.18, z, 0.62 - i * 0.006, 0.26, 0.62 - i * 0.006, i, lin('#4f6a58'), 0, 0.8 + (i % 2) * 0.3, 0.18, 0.1); const [nx, nz] = [22.1, 30.8]; k.add('drum', nx, H(nx, nz) - 1, nz, 2.2, 1.7, 2.2, 0, lime); }
  // ---- theatre and stadium, both well preserved
  group.add((await D.seats(lin('#b9b2a2'), 0.5)).mesh);
  { const o = { x: D.THEATRE.x, z: D.THEATRE.z, ry: Math.atan2(0.866, -0.5) }, y = D.THEATRE.y; k.at(o, 'drum', 0, y - 0.6, 0, 2 * D.THEATRE.r0 + 1, 0.62, 2 * D.THEATRE.r0 + 1, lime, K.PAVE); for (const v of [-6, 0, 6]) for (const u of [-12, -18]) if (r() < 0.85) k.at(o, 'box', u, y - 5, v, 0.9, 5 + rr(0.3, 1.1), 5.4, lime, K.ASHLAR); }
  { const o = D.STADIUM, y = Y.stadium; const [, a] = local(o, 0, 14), [, b] = local(o, 0, -14), s = a < b ? 1 : -1; for (let i = 0; i < 12; i++) k.at(o, 'box', 0, y - 3, s * (13.6 + i * 0.78), o.u - 12, 3.4 + i * 0.38, 0.8, lime, 0, 0.92 + (i % 2) * 0.08); for (let i = 0; i < 6; i++) k.at(o, 'box', 0, y - 6, -s * (13.6 + i * 0.78), o.u - 12, 6.4 + i * 0.38, 0.8, lime, 0, 0.92 + (i % 2) * 0.08); for (const e of [-1, 1]) k.at(o, 'box', e * (o.u / 2 - 6), y - 0.3, 0, 0.7, 0.36, 24, white); for (let i = 0; i < 4; i++) k.at(o, 'box', o.u / 2 - 1, y - 0.5, -6 + i * 4, 1.4, i % 3 ? 4.2 : 3, 1.2, lime, K.ASHLAR); }
  const door = (x, z) => D.toLine(D.WAY, x, z)[0] < 4.2 || r() < 0.15; D.wallAlong(k, L, H, D.WALL, () => rr(0.4, 1.6), 1.1, lime, K.POLY, door, 5); D.wallAlong(k, L, H, D.WALL2, () => rr(0.6, 2.4), 1.1, lime, K.ASHLAR, door, 5);
  await breathe();
  // ---- fallen blocks, cypresses, pines, scrub
  const built = (x, z, m) => Object.values(RECT).some(q => { const o = rect(q); return Math.hypot(x - o.x, z - o.z) < o.u / 2 + m; }) || Math.hypot(x - D.THEATRE.x, z - D.THEATRE.z) < 42;
  for (let i = 0; i < 1300; i++) { const x = rr(-70, 125), z = rr(-85, 110); if (!D.inWalls(x, z) || D.toLine(D.WAY, x, z)[0] < 2.6 || Math.hypot(x - D.THEATRE.x, z - D.THEATRE.z) < 40 || Math.hypot(x - D.TEMPLE.x, z - D.TEMPLE.z) < 16) continue; const u = D.toLine([local(D.TEMPLE, -30, 0), local(D.TEMPLE, 30, 0)], x, z)[0]; if (u < 14 || D.toLine([local(D.TEMPLE, -5, 19), local(D.TEMPLE, 25, 19)], x, z)[0] < 1.4) continue; block(x, z, rr(0.3, 1)); }
  const trees = [];
  for (let i = 0; i < 2300; i++) { if (i % 100 === 0) await breathe(); const x = rr(-385, 385), z = rr(-385, 385), w = D.inWalls(x, z); if (Math.hypot(x, z) > 385 || built(x, z, 3) || r() < D.smooth(170, 390, Math.hypot(x, z)) * 0.9 || D.toLine(D.WAY, x, z)[0] < 4 || (w && r() < 0.9) || !clear(x, z) || D.toLine([S0, S1], x, z)[0] < 9 || D.toLine([local(D.STADIUM, -92, 0), local(D.STADIUM, 92, 0)], x, z)[0] < 27 || D.noise(x * 0.018 + 9, z * 0.018 + 4) * 0.7 + D.noise(x * 0.07, z * 0.07 + 8) * 0.3 < 0.45) continue; const y = H(x, z), s = rr(2.6, 6); trees.push(r() < 0.25 ? { kind: 'cypress', x, y, z, h: s * 2.1 } : { kind: z > 60 ? 'olive' : r() < 0.5 ? 'pine' : 'oak', x, y, z, h: s * 1.2, tone: rr(0.85, 1.15) }); }
  // ---- the block that carries the find
  { const y = H(...F); k.box(F[0], y - 0.3, F[1], 0.62, 1.32, 0.36, D.TEMPLE.ry, lime, K.PLAIN, 1.05); }
  const grove = await plant(trees, { eyes: [[0, 0]], near: [70, 380] }); group.add(grove);
  group.add(await D.groundMesh(L, meta, (x, z) => { const a = 1 - D.smooth(1.9, 3.2, D.toLine(D.WAY, x, z)[0]), t = Math.max(a, D.inWalls(x, z) ? 0.35 * D.noise(x * 0.3, z * 0.3) : 0); const n = D.noise(x * 0.05 + 3, z * 0.05) * 0.6 + D.noise(x * 0.21, z * 0.21 + 7) * 0.4, g = D.smooth(0.30, 0.70, n) * (1 - a), f = D.smooth(385, 230, Math.hypot(x, z)), c = [D.mix(D.mix(0.86, 0.70, g), 1.2, t), D.mix(D.mix(0.98, 0.92, g), 1.34, t), D.mix(D.mix(1.08, 0.84, g), 1.6, t)]; return c.map(v => D.mix(1, v, f)); }), ...await k.meshes());
  const lean = 0.09, position = new THREE.Vector3(F[0], H(...F) + 1.02 + 0.161, F[1]), quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean, D.TEMPLE.ry, 0, 'YXZ'));
  const to = (x, z, y, X, Z, Yy) => { const dx = X - x, dz = Z - z; return { x, z, y, yaw: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, pitch: Math.atan2(Yy - y, Math.hypot(dx, dz)) * 180 / Math.PI }; };
  const e = local(D.TEMPLE, 45, -9.5), w = [24.5, 56], a = D.THEATRE.up + 0.28, q = D.THEATRE.r0 + 1.1 + 24 * D.THEATRE.tread + 0.4, th = [D.THEATRE.x + Math.cos(a) * q, D.THEATRE.z + Math.sin(a) * q], c = local(D.TEMPLE, 30, 3);
  return {
    group, update(t) { grove.userData.tick(t); }, clearRadius: D.R, wideShadows: true,
    stands: [{ id: 'letter', name: 'The letter', ...to(...seat, H(...seat) + 1.6, F[0], F[1], position.y + 0.12), fov: 56 }, { id: 'temple', name: 'The temple of Apollo', ...to(...e, Math.max(T, H(...e)) + 1.7, ...c, T + 5), fov: 70 }, { id: 'way', name: 'The Sacred Way', ...to(...w, H(...w) + 1.7, 7, 60, H(7, 60) + 3), fov: 66 }, { id: 'theatre', name: 'The theatre', ...to(...th, D.THEATRE.y + 0.35 + 24 * D.THEATRE.rise + 1.7, 5, 20, 5), fov: 66 }],
    hotspots: [{ id: 'letter', position, quaternion, width: 0.30, height: 0.322 }],
    stone: map => ({ front: new THREE.MeshStandardMaterial({ map, roughness: 0.95, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.15 }), body: new THREE.MeshStandardMaterial({ color: 0x8d7f70, roughness: 1 }) }),
  };
}
