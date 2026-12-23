import * as THREE from 'three';
import { loadEarth, pace, breathe } from './earth.js';
import { makeFlight, viewPose, standPose, blend, pose, clamp, smooth } from './flight.js';
import { steleInPlace, stoneInPlace, objectInPlace, loadStele, ArtifactViewer } from './artifact.js';
import { verses, esvLink, esvNotice } from './verses.js';
import { skyLight, ContactShade } from './light.js';
import sites from './sites/index.js';
import { around, isLand } from './places.js';
import { withPeople } from './population.js';

const $ = id => document.getElementById(id), params = new URLSearchParams(location.search), stage = $('stage'), canvas = $('view');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, D = Math.PI / 180;
const fail = m => { $('loading').classList.remove('done'); $('load-text').textContent = m; };
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, stencil: true, powerPreference: 'high-performance' }); }
catch { fail('This page needs WebGL, which this browser has turned off.'); throw new Error('WebGL unavailable'); }
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.05, 2e8);
// morning sun: azimuth 100°, 38° high. It matches the light baked into the terrain.
const az = 100 * D, al = 38 * D, sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al));
const sun = new THREE.DirectionalLight(0xffecd0, 3.75); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.00004;
scene.add(sun, sun.target); scene.environment = skyLight(renderer, sunDir); scene.environmentIntensity = 0.74; const shadeOver = new ContactShade(renderer), light = !params.has('plain');

const setMode = m => { mode = m; stage.dataset.mode = m; canvas.classList.remove('drag'); };
const STAY = [0, 0], SHIFT = [[0, 0], [0, -24], [0, 24], [-60, 0], [60, 0], [-60, -24], [60, -24], [-60, 24], [60, 24], [0, -46], [0, 46]];
let mode = 'loading', W = 1, H = 1, dirty = true, globe, site = null, now = pose();
const hub = { lon: 5, lat: 24, dist: 1.75e7, vLon: 0, vLat: 0, idle: 9, hover: false, shift: 1 };
const HUB_MIN = 7.5e6, HUB_MAX = 3e7, SPIN = 5;                    // degrees per second

// ---------------------------------------------------------------- sites
const loaded = new Map();
/** each place has one or two eras, each its own landscape and model on the same spot of ground */
const eraOf = (def, id) => def.eras.find(e => e.id === id) ?? def.eras[0];
function prepare(def, eraId) {
  const era = eraOf(def, eraId), id = def.id + '/' + era.id;
  if (!loaded.has(id)) loaded.set(id, (async () => {
    const earth = await loadEarth({ terrain: era.terrain, renderer });
    await breathe(); let model = { group: new THREE.Group(), update() {} };
    try { model = (await era.model(earth.groundAt)); } catch (e) { console.error(id + ': model failed; showing terrain only', e); }
    const s = { def, era, id, earth, model, fly: makeFlight(def.keys), t: 0, group: new THREE.Group() }; s.group.add(earth.group, model.group);
    s.T1 = def.keys.at(-1).t; s.T = s.T1 + def.landing; if (model.clearRadius) earth.setClear(model.clearRadius);
    s.stands = (model.stands ?? [{ id: 'here', name: era.standName ?? 'Stand here', ...(model.stand ?? { x: 0, z: 30, yaw: 0, pitch: 0 }) }]).map(p => ({ ...p, y: p.y ?? earth.groundAt(p.x, p.z) * (model.clearRadius ? 0 : 1) + (p.eye ?? 1.65) }));
    s.captions = [...def.captions, era.caption]; s.labels = [...def.labels.filter(l => (!l.era || l.era === era.id) && !isLand(def, l.text)), ...around(def)].map(l => ({ ...l, max: l.site ? Math.max(l.max, 1.2e7) : l.max, rank: l.site ? 0 : l.rank ?? 1.2, wide: l.text.length * (l.kind === 'land' ? 11.5 : 8) + 14, p: earth.toWorld(l.lon, l.lat, l.h) })).sort((a, b) => a.rank - b.rank);
    s.finds = [];
    for (const h of model.hotspots ?? (model.hotspot ? [{ id: 'stele', ...model.hotspot }] : [])) {
      const data = era.finds?.[h.id]; if (!data) continue; const f = { id: h.id, data }; s.finds.push(f);
      if (data.bin) { f.stele = await loadStele(data, 16); if (model.stone) { f.obj = stoneInPlace(f.stele, model.stone(f.stele.map, h.id)); f.top = h.height / 2 + 0.04; } else { f.obj = steleInPlace(f.stele); f.obj.scale.setScalar(Math.min(h.width / 0.243, h.height / 0.328)); f.obj.userData.size = [0.243, 0.328, 0]; f.top = 0.235; } }
      else { f.object = (await import('./objects.js')).OBJECTS[data.object](); f.obj = objectInPlace(f.object); f.top = f.object.userData.size[1] / 2 + 0.05; }
      f.obj.position.copy(h.position); f.obj.quaternion.copy(h.quaternion); if (f.object?.userData.lies && new THREE.Vector3(0, 0, 1).applyQuaternion(h.quaternion).y < 0.3) f.obj.rotateX(-0.95); s.group.add(f.obj);
      f.s = model.walk?.near(h.position.x, h.position.z); f.from = s.stands.filter(p => Math.hypot(p.x - h.position.x, p.z - h.position.z) < 9);   // the places from which it is close enough to examine
    }
    return s;
  })().catch(e => { loaded.delete(id); throw e; }));
  return loaded.get(id);
}
function show(s) { // put one world on screen: the bare globe or a site
  if (site) scene.remove(site.group); scene.remove(globe.group); site = s; scene.add(s ? s.group : globe.group); $('labels').replaceChildren(); $('hots').replaceChildren();
  if (s) for (const l of s.labels) { l.el = document.createElement('div'); l.el.className = 'label' + (l.site ? ' site' : l.kind ? ' ' + l.kind : ''); l.el.textContent = l.text; $('labels').append(l.el); }
  if (s) for (const f of s.finds) { f.el = document.createElement('button'); f.el.className = 'hot'; f.el.hidden = true; f.el.textContent = 'Examine ' + f.data.short; f.el.onclick = () => openArtifact(f); $('hots').append(f.el); }
}
const within = f => site.model.walk ? Math.abs(along - f.s) < 3.4 : f.from.includes(standing ?? site.stands[0]);

// ---------------------------------------------------------------- drawing
function paint(p) { renderer.render(scene, camera); if (site && !p.inside && site.model.group.visible && light && !site.model.rooms?.some(r => Math.hypot(camera.position.x - r.x, camera.position.z - r.z) < 9)) shadeOver.draw(site.model.group, camera, p.dist, site.earth); }
let shade = 0, shadowKey = '', arrived = 0, tock = 0; const v3 = new THREE.Vector3(), fwd = new THREE.Vector3();
function draw(p, life = 0) {
  now = p; const e = site?.earth ?? globe, near = p.dist < 14000;
  camera.position.copy(p.pos); camera.quaternion.copy(p.quat); camera.fov = W / H < 0.8 ? p.fov * (p.dist < 100 ? 1.12 : 1.36) : p.fov;
  const off = mode === 'hub' || hub.shift > 0.001 ? hub.shift : 0;
  if (off) camera.setViewOffset(W, H, W > 760 ? -W * 0.15 * off : 0, W > 760 ? 0 : H * 0.17 * off, W, H); else camera.clearViewOffset();
  camera.updateProjectionMatrix(); e.update(camera, { dist: p.dist, lon: p.lon });
  const dark = p.dark ?? 0; if (dark !== shade) $('dark').style.opacity = shade = dark;
  sun.castShadow = !!site && near && !p.inside;
  if (site) {
    site.model.group.visible = near; if (site.model.clearRadius) site.earth.setClear(near ? site.model.clearRadius : 0); if (site.model.walk) site.earth.group.visible = !p.inside; if (near) site.model.update(life, camera, !!p.inside); for (const f of site.finds) { f.obj.visible = near; const h = f.obj.userData.halo; h.material.uniforms.t.value = life; h.visible = (mode === 'stand' || mode === 'moving' || mode === 'flight') && p.dist < 200 && within(f); }
    // tight shadows around someone standing, wide ones from the air
    const small = site.model.clearRadius && site.model.clearRadius < 80, k = clamp((Math.log(Math.max(p.dist, 60)) - Math.log(60)) / Math.log(6)), wide = site.model.wideShadows && p.dist > 200 ? Math.min(1700, 380 * 1.4 ** Math.max(0, Math.ceil(Math.log(p.dist / 420) / Math.log(1.4)))) : 0, size = small ? 75 : wide || 95 + 205 * k, c = sun.shadow.camera, st = standing ?? site.stands[0];
    sun.target.position.set(st.x * (1 - k) * (small ? 0 : 0.85), 0, st.z * (1 - k) * (small ? 0 : 0.85)); sun.position.copy(sunDir).multiplyScalar(900 + wide).add(sun.target.position); sun.target.updateMatrixWorld();
    if (c.right !== size) { Object.assign(c, { left: -size, right: size, top: size, bottom: -size, near: wide ? 100 : 300, far: wide ? 1700 + 2.6 * wide : 1600 }); c.updateProjectionMatrix(); sun.shadow.normalBias = size / 2400; }
    // the sun stands still, so where nothing walks, shadows are redrawn only when the area they cover changes
    const key = near && `${site.id} ${size.toFixed(1)} ${sun.target.position.x.toFixed(1)} ${sun.target.position.z.toFixed(1)}`; if (key && key !== shadowKey) { shadowKey = key; renderer.shadowMap.needsUpdate = true; }
    if (near && site.era.movingShadows && ++tock % 2 === 0) renderer.shadowMap.needsUpdate = true;   // people and animals walk about
  }
  camera.getWorldDirection(fwd); camera.updateMatrixWorld();
  if (site) shadeOver.spare(mode === 'stand' || mode === 'moving' ? site.finds.filter(within).map(f => { const c = f.obj.getWorldPosition(new THREE.Vector3()), q = project(c); return q && { x: q.x / W, y: 1 - q.y / H, r: Math.min(0.5, (f.top + 0.16) * 1.7 / (2 * camera.position.distanceTo(c) * Math.tan(camera.fov * D / 2))) }; }).filter(Boolean).slice(0, 3) : []);
  paint(p);
  if (site) { // names: greater places first; a name that would lie on another waits, and one already showing keeps its place
    const d = Math.log(p.dist), took = [], up = camera.position.distanceTo(site.earth.center), sees = Math.sqrt(Math.max(0, up * up - 6371000 ** 2)) + 6e4, still = mode === 'stand' || mode === 'hub';
    for (const l of site.labels) {
      const land = l.kind === 'land', o = still ? 0 : smooth(Math.log(l.min), Math.log(l.min) + 0.18, d) * (1 - smooth(Math.log(l.max) - 0.18, Math.log(l.max), d)); let q = o > 0.01 && (!l.far || camera.position.distanceTo(l.p) < sees) ? project(l.p) : null;
      if (q && !(q.x > W * 0.02 && q.x < W * 0.94 && q.y > 24 && q.y < H * 0.94)) q = null;
      if (q) { const m = l.on ? 0 : 8, room = ([u, v]) => { const x = q.x + u - (land ? l.wide / 2 : 6), y = q.y + v; return took.some(t => x - m < t[2] && x + l.wide + m > t[0] && y - 11 - m < t[3] && y + 13 + m > t[1]) ? null : l.far && (x < 4 || x + l.wide > W - 4) ? null : [x, y - 11, x + l.wide, y + 13]; };   // the name of a land may shift a little to find room
        let at = l.site || l.off && room(l.off) ? l.off ?? STAY : (land ? p.dist > 1.6e6 ? SHIFT.slice(0, 3) : SHIFT : [STAY]).find(room); if (!at) q = null; else { took.push(room(at) ?? [q.x - 6, q.y - 11, q.x + l.wide, q.y + 13]); l.off = at; } }
      l.on = !!q; const goal = q ? o : 0, was = l.a ?? 0; let a = l.a = was + (goal - was) * 0.14; if (Math.abs(goal - a) > 0.01) dirty = true; else a = l.a = goal; const v = a < 0.01 ? '0' : a.toFixed(2); if (v !== l.v) l.el.style.opacity = l.v = v; const w = q ?? (v !== '0' ? project(l.p) : null); if (w && l.off) { w.x += l.off[0]; w.y += l.off[1]; } if (v === '0' && !q) l.off = null;
      if (w) l.el.style.transform = `translate(${w.x.toFixed(1)}px,${w.y.toFixed(1)}px)${land ? ' translate(-50%,-50%)' : ''}`; else if (v !== '0') l.el.style.opacity = l.v = '0';
    }
  }
  if (site) for (const f of site.finds) {
    const q = mode === 'stand' && within(f) ? project(new THREE.Vector3(0, f.top, 0).applyMatrix4(f.obj.matrixWorld)) : null; f.el.hidden = !(q && q.x > 0 && q.x < W && q.y > 30 && q.y < H - 70);
    if (!f.el.hidden) f.el.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`;
  }
}
function project(p) { v3.copy(p).sub(camera.position); if (v3.dot(fwd) <= 0) return null; v3.copy(p).project(camera); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H }; }
const text = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
function caption(t) {
  const c = site?.captions.find(c => t >= c.from && t < c.to), k = c ? smooth(c.from, c.from + 1.2, t) * (1 - smooth(c.to - 1, c.to, t)) : 0;
  if (c) { text('cap-title', c.title); text('cap-sub', c.sub); } $('caption').style.opacity = k;
}

// ---------------------------------------------------------------- globe menu
const markers = sites.map(def => {
  const b = document.createElement('button'); b.className = 'marker'; b.textContent = def.name; $('markers').append(b);
  const li = document.createElement('li'), l = document.createElement('button'), nm = document.createElement('b'), kd = document.createElement('span'); nm.textContent = def.name; kd.textContent = def.kind; l.append(nm, kd); li.append(l); $('places').append(li);
  const ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'g'), line = document.createElementNS(ns, 'line'), dot = document.createElementNS(ns, 'circle'), ring = document.createElementNS(ns, 'circle'); dot.setAttribute('r', 3.5); ring.setAttribute('class', 'ring'); ring.setAttribute('r', 7); g.append(line, dot, ring); $('leaders').append(g);
  const m = { def, b, l, g, line, dot, ring, on: false, x: 0, y: 0, vis: false }, mark = on => { hub.hover = on; b.classList.toggle('on', on); l.classList.toggle('on', on); };
  for (const x of [b, l]) { x.onclick = () => go(def); x.onpointerenter = x.onfocus = () => { mark(true); prepare(def).catch(() => {}); }; x.onpointerleave = x.onblur = () => mark(false); }
  return m;
});
function drawMarkers() {
  const sides = [[], []];
  for (const m of markers) {
    const p = globe.toWorld(m.def.lon, m.def.lat, 0), n = p.clone().sub(globe.center).normalize(), f = n.dot(v3.copy(camera.position).sub(p).normalize()), q = project(p), o = q ? smooth(0.06, 0.24, f) : 0;
    m.vis = o > 0.4; m.g.style.opacity = o; m.b.style.opacity = o; m.b.style.pointerEvents = m.vis ? '' : 'none'; m.b.tabIndex = -1; if (!q) continue; m.x = q.x; m.y = q.y;
    const [dx, dy] = m.def.tag, wide = m.b.offsetWidth, bx = dx < 0 ? Math.max(q.x + dx, wide + 6) : Math.min(q.x + dx, W - wide - 6), by = q.y + dy; m.bx = bx; m.by = by; m.high ??= m.b.offsetHeight; if (o > 0) sides[+(dx > 0)].push(m); }
  // names on one side never cover each other: push them apart, keeping their order
  for (const c of sides) { c.sort((a, b) => a.by - b.by); for (let i = 0; i < 12; i++) for (let j = 1; j < c.length; j++) { const gap = (c[j].high + c[j - 1].high) / 2 + 3 - (c[j].by - c[j - 1].by); if (gap > 0) { c[j].by += gap / 2; c[j - 1].by -= gap / 2; } } }
  for (const m of [...sides[0], ...sides[1]]) { const q = m, { bx, by } = m; m.b.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px) translate(${m.def.tag[0] < 0 ? -100 : 0}%,-50%)`;
    m.line.setAttribute('x1', q.x); m.line.setAttribute('y1', q.y); m.line.setAttribute('x2', bx); m.line.setAttribute('y2', by); for (const c of [m.dot, m.ring]) { c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); }
  }
}
const hubView = () => ({ lon: hub.lon, lat: hub.lat, h: 0, dist: hub.dist, heading: 0, pitch: 90 });

// ---------------------------------------------------------------- moving between places
let playing = false, t = 0, standing = null, look = { yaw: 0, pitch: 0, fov: 60 }, orbit = { heading: 0, pitch: 0, zoom: 1 }, high = 0, life = 0, glide = null, seq = 0;
// ---- getting a place onto the graphics card, a little in each frame, while something else is on screen
const jobs = [];
function work() { const a = performance.now(); let n = 0; while (jobs.length && n++ < 4 && performance.now() - a < 3) jobs.shift()(); dirty = true; }
const job = f => new Promise((ok, no) => jobs.push(() => { try { ok(f()); } catch (e) { no(e); } }));
function warm(s) {
  return s.warming ??= (async () => {
    const meshes = [], maps = new Set(); s.group.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; meshes.push(o); for (const m of [o.material].flat()) for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map(u => u?.value)].flat()) if (v?.isTexture && !v.isRenderTargetTexture && v.image) maps.add(v); });
    await Promise.all([...maps].map(t => t.image.decode?.().catch(() => {})));
    const lit = f => { const was = sun.castShadow; sun.castShadow = true; try { return f(); } finally { sun.castShadow = was; } };
    const fresh = meshes.filter(o => !o.userData.same);   // a walker's body is the same as that of someone standing, so it is ready already
    for (const t of maps) await job(() => renderer.initTexture(t));
    for (const o of fresh) await job(() => lit(() => renderer.compile(o, camera, scene)));
    await lit(() => renderer.compileAsync(s.group, camera, scene));
    for (const o of fresh) await job(() => lit(() => {   // draw it once into a corner; the real picture is drawn over it in the same frame
      const up = [], cull = o.frustumCulled, on = s.group.parent; for (let q = o; q; q = q.parent) { up.push([q, q.visible]); q.visible = true; if (q === s.group) break; }
      for (const q of meshes) q.layers.set(q === o ? 0 : 7); o.frustumCulled = false; const others = [globe.group, site?.group].filter(g => g && g !== s.group).map(g => [g, g.visible]); for (const [g] of others) g.visible = false; if (!on) scene.add(s.group);
      try { renderer.shadowMap.needsUpdate = true; renderer.setViewport(0, 0, 4, 4); renderer.render(scene, camera); } finally { renderer.setViewport(0, 0, W, H); if (!on) scene.remove(s.group); for (const [g, v] of others) g.visible = v; for (const [q, v] of up) q.visible = v; for (const q of meshes) q.layers.set(0); o.frustumCulled = cull; shadowKey = ''; }
    }));
    s.warm = true; return s;
  })();
}
let speedUp = 1;   // the flight's clock starts at the pace the globe was turning with
async function go(def) {
  if (mode !== 'hub') return; const my = ++seq; setMode('leaving'); hub.hover = false; pace.slice = 6;
  const a = { ...hub }, start = def.keys[0], fly = makeFlight(def.keys), dl = ((start.lon - a.lon + 540) % 360) - 180, dur = calm ? 0.001 : 2.2 + Math.abs(dl) * 0.014, next = fly(0.02);
  let ready = null, err = null, u = 0, rate = 0.35, prev = performance.now(); prepare(def).then(warm).then(s => ready = s, e => err = e);
  const slope = (x, y) => (y - x) / 0.02 * dur, ease = (from, to, m) => { const q = u * u, c = q * u; return from + (to - from) * (3 * q - 2 * c) + (c - q) * m; };   // arrives with the speed at which the flight sets off
  glide = time => { // turn the globe to face the place while its landscape loads; if that takes long, slow down but never stand still
    const dt = Math.min(0.05, (time - prev) / 1000); prev = time; const want = ready ? 1 : clamp((0.985 - u) / 0.45); rate += (want - rate) * (1 - Math.exp(-dt * 5)); u = Math.min(ready ? 1 : 0.985, u + dt / dur * rate);
    hub.lon = ease(a.lon, a.lon + dl, slope(start.lon, next.lon)); hub.lat = ease(a.lat, start.lat, slope(start.lat, next.lat)); hub.dist = Math.exp(ease(Math.log(a.dist), Math.log(start.dist), slope(Math.log(start.dist), Math.log(next.dist)))); hub.shift = 1 - u * u * (3 - 2 * u); draw(viewPose(globe, hubView()));
    const wait = $('wait'); if (!ready && u > 0.9) wait.textContent = `Loading ${def.name}…`; wait.style.opacity = ready || err ? 0 : smooth(0.9, 0.97, u);
    if (err) { console.error(err); glide = null; hub.shift = 1; setMode('hub'); $('hub').querySelector('p').textContent = `${def.name} could not load. Check your connection and choose it again.`; return; }
    if (u === 1 && ready && my === seq) { glide = null; hub.shift = 0; speedUp = rate; enter(ready, 0); }
  };
}
function enter(s, at = 0, play = true) {
  show(s); standing = s.stands[0]; along = standing.s ?? 0; walkUI(); t = at; setMode('flight'); $('seek').max = s.T; $('about-body').innerHTML = withPeople(s.def, s.era.about); eraButtons(); $('home').hidden = false;
  stands(s); setPlaying(play); dirty = true;
  if (!s.warm) { s.warm = true; draw(flightPose(s.T1)); draw(flightPose(s.T)); draw(flightPose(t)); }   // prepare the scene now, so the flight does not hitch when it appears
}
function stands(s) {
  const box = $('views'); box.replaceChildren(); const mk = (label, f) => { const b = document.createElement('button'); b.textContent = label; b.onclick = f; box.append(b); return b; };
  s.buttons = s.stands.map(p => { const b = mk(p.name, () => toStand(p)); b.classList.toggle('has', s.finds.some(f => f.from.includes(p))); return b; }); s.buttons.push(mk('View from above', () => toAbove())); (s.era.overviews ?? []).forEach((v, i) => s.buttons.push(mk(v.name, () => toAbove(i + 1))));
}
// ---------------------------------------------------------------- then and today
function eraButtons() {
  $('eras').replaceChildren(...site.def.eras.map(e => {
    const b = document.createElement('button'), sm = document.createElement('small'), n = Object.keys(e.finds ?? {}).length; b.textContent = e.name; sm.textContent = e.when + (n ? ` · ${n} ${n > 1 ? 'finds' : 'find'}` : ''); b.append(sm);
    b.setAttribute('aria-pressed', e === site.era); b.onclick = () => switchEra(e.id); b.onpointerenter = () => prepare(site.def, e.id).catch(() => {}); return b;
  }));
}
let switching = false;
async function switchEra(id) {
  if (switching || glide || !['stand', 'above'].includes(mode) || site.era.id === id) return; switching = true; const def = site.def, b = $('eras').children[def.eras.findIndex(e => e.id === id)].querySelector('small'), was = b.textContent; b.textContent = 'Loading…';
  let s = null; try { await new Promise(r => setTimeout(r, 30)); s = await warm(await prepare(def, id)); } catch (e) { console.error(e); b.textContent = 'Could not load. Try again.'; } finally { switching = false; }
  if (!s) return; if (site?.def !== def || glide || !['stand', 'above'].includes(mode)) { b.textContent = was; return; }
  // hold the old picture over the new scene and let it fade: from above, the same ground then changes in place
  const f = $('fade'); draw(mode === 'above' ? abovePose() : herePose(), life); f.width = canvas.width; f.height = canvas.height; f.getContext('2d').drawImage(canvas, 0, 0); f.classList.remove('out'); f.hidden = false;
  closePanels(); show(s); if (!s.era.overviews?.[high - 1]) high = 0; standing = s.stands[0]; along = standing.s ?? 0; walkUI(); t = s.T; $('about-body').innerHTML = withPeople(s.def, s.era.about); eraButtons(); stands(s); caption(s.T); arrived = life;
  if (mode === 'stand') Object.assign(look, { yaw: standing.yaw, pitch: standing.pitch, fov: standing.fov ?? 60 });
  markView(mode === 'above' ? s.stands.length + high : 0); draw(mode === 'above' ? abovePose() : herePose(), life); s.warm = true;
  requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('out'))); setTimeout(() => { if (f.classList.contains('out')) f.hidden = true; }, calm ? 60 : 1500);
}
const markView = i => site.buttons.forEach((b, j) => { b.setAttribute('aria-pressed', i === j); b.hidden = mode === 'flight'; });
const abovePose = () => { const v = site.era.overviews?.[high - 1] ?? site.fly(site.T1);   // high: 0 for the end of the flight, 1 and up for a place's own wider views
  const zoomFit = 1 + Math.max(0, Math.min(1.1, 1.5 / (W / H) - 1)) * (W / H < 1.3 ? 1 : 0); return viewPose(site.earth, { ...v, heading: v.heading + orbit.heading, pitch: v.pitch + orbit.pitch, dist: v.dist * orbit.zoom * zoomFit }); };
const herePose = () => standPose({ ...standing, yaw: look.yaw, pitch: look.pitch, fov: look.fov });
function flightPose(x) {
  if (x <= site.T1) { const v = site.fly(x); if (W / H < 1.3) v.dist *= 1 + smooth(site.T1 * 0.8, site.T1, x) * Math.min(1.1, 1.5 / (W / H) - 1); return viewPose(site.earth, v); }
  const s = site.stands[0], e = clamp((x - site.T1) / site.def.landing); if (site.model.walk) return descend(flightPose(site.T1), s, e); const k = e * e * e * (e * (e * 6 - 15) + 10); return blend(flightPose(site.T1), standPose({ ...s, fov: s.fov ?? 60 }), k);
}
const seek = x => { t = clamp(x, 0, site.T); dirty = true; };
function setPlaying(p) { playing = p; text('play', p ? 'Pause' : 'Play'); if (site) markView(-1); }
function arrive() { standing = site.stands[0]; along = standing.s ?? 0; Object.assign(look, { yaw: standing.yaw, pitch: standing.pitch, fov: standing.fov ?? 60 }); playing = false; arrived = life; setMode('stand'); markView(0); dirty = true; }
function travel(to, after, here = {}, there = {}) { const rooms = here.room !== there.room, from = { ...now, pos: now.pos.clone(), quat: now.quat.clone() }, t0 = performance.now(), dur = calm ? 1 : rooms ? 1700 : 2600; glide = time => { const u = clamp((time - t0) / dur), e = u * u * u * (u * (u * 6 - 15) + 10); draw(rooms ? { ...(u < 0.5 ? from : to), dark: smooth(0, 0.42, u) * (1 - smooth(0.58, 1, u)) } : blend(from, to, e), life); if (u === 1) { glide = null; after(); } }; }
function toStand(p) { if (glide || switching) return; if (site.model.walk) return walkTo(p); const was = mode === 'above' ? {} : standing; standing = p; Object.assign(look, { yaw: p.yaw, pitch: p.pitch, fov: p.fov ?? 60 }); setMode('moving'); travel(herePose(), () => { setMode('stand'); markView(site.stands.indexOf(p)); }, was, p); markView(site.stands.indexOf(p)); }
function toAbove(i = 0) { if (glide || switching) return; const wasUp = mode === 'above'; high = i; Object.assign(orbit, { heading: 0, pitch: 0, zoom: 1 }); setMode('moving'); if (now.inside) { const top = surfacePose(standing), here = herePose(), up = abovePose(); run(3400, u => cut(u, () => here, v => blend(top, up, v * v * (3 - 2 * v))), () => { setMode('above'); markView(site.stands.length + high); }); } else travel(abovePose(), () => { setMode('above'); markView(site.stands.length + high); }, wasUp ? {} : standing); markView(site.stands.length + high); }
function home() {
  if (glide || switching || !site) return; closePanels(); setMode('leaving'); const under = now.inside, from = under ? surfacePose(standing) : { ...now, pos: now.pos.clone(), quat: now.quat.clone() }, d = site.def, t0 = performance.now(), dur = calm ? 1 : 4200, d0 = Math.max(from.dist, 150), lon0 = from.dist > 3e4 ? from.lon : d.lon;
  glide = time => {
    const u = clamp((time - t0) / dur), e = u * u * (3 - 2 * u), dist = Math.exp(Math.log(d0) * (1 - e) + Math.log(1.75e7) * e); hub.shift = smooth(0.7, 1, u);
    const up = viewPose(site.earth, { lon: lon0, lat: d.lat, h: site.earth.meta.h0, dist, heading: 0, pitch: 90 }); const p = u < 0.4 ? blend(from, up, smooth(0, 0.4, u)) : up; if (under) p.dark = 1 - smooth(0, 0.16, u); draw(p, life);
    if (u === 1) { glide = null; Object.assign(hub, { lon: lon0, lat: d.lat, dist: 1.75e7, vLon: 0, vLat: 0, idle: 0, shift: 1 }); show(null); setMode('hub'); $('caption').style.opacity = 0; }
  };
}

// ---------------------------------------------------------------- places underground, where one walks along a passage
let along = 0, stride = 0, speed = 0, held = 0, trod = 0;
const wrap = a => ((a + 540) % 360 + 360) % 360 - 180;
const run = (ms, path, after) => { const t0 = performance.now(), dur = calm ? 1 : ms; glide = time => { const u = clamp((time - t0) / dur); draw(path(u), life); if (u === 1) { glide = null; after(); } }; };
/** two moves joined by darkness */
const cut = (u, a, b) => { const p = u < 0.5 ? a(u * 2) : b(u * 2 - 1); return { ...p, dark: u < 0.5 ? smooth(0.45, 0.95, u * 2) : 1 - smooth(0.05, 0.6, u * 2 - 1) }; };
const surfacePose = p => standPose({ x: p.x, y: site.earth.groundAt(p.x, p.z) + 22, z: p.z + 6, yaw: 0, pitch: -72, fov: 50 });
const walkPose = (s, turn, pitch, fov) => { const w = site.model.walk, at = w.at(s); return standPose({ ...at, yaw: w.yaw(s) + turn, pitch, fov }); };
/** walk the last few metres up to a stand */
const approach = (p, v) => { const w = site.model.walk, turn = wrap(p.yaw - w.yaw(p.s)), back = (Math.abs(turn) < 90 ? 1 : -1) * 3.2 * (1 - v) ** 2, [lo, hi] = w.limits(p.s), s = clamp(p.s - back, lo, hi); return walkPose(s, turn * (Math.abs(turn) < 90 ? smooth(0.1, 1, v) : 1), p.pitch, p.fov ?? 60); };
const descend = (from, p, u) => cut(u, v => blend(from, surfacePose(p), v * v), v => approach(p, v));
function walkTo(p) {
  const from = { ...now, pos: now.pos.clone(), quat: now.quat.clone() }, i = site.stands.indexOf(p), w = site.model.walk, s0 = along, t0 = wrap(look.yaw - w.yaw(s0)), t1 = wrap(p.yaw - w.yaw(p.s)), l = { ...look }, d = p.s - s0, [lo, hi] = w.limits(s0), direct = from.inside && Math.abs(d) < 14 && p.s >= lo && p.s <= hi;
  setMode('moving'); markView(i); const done = () => { standing = p; along = p.s; speed = 0; Object.assign(look, { yaw: p.yaw, pitch: p.pitch, fov: p.fov ?? 60 }); setMode('stand'); markView(i); };
  if (direct) run(1300 + Math.abs(d) * 260, u => { const e = u * u * (3 - 2 * u); return walkPose(s0 + d * e, t0 + wrap(t1 - t0) * e, l.pitch + (p.pitch - l.pitch) * e, l.fov + ((p.fov ?? 60) - l.fov) * e); }, done);
  else if (from.inside) run(4200, u => cut(u, v => walkPose(clamp(s0 + Math.sign(d) * 3 * v * v, lo, hi), t0, l.pitch, l.fov), v => approach(p, v)), done);
  else run(4600, u => descend(from, p, u), done);
}
function step(dt) {
  held = stride ? held + dt : 0; speed += (stride * (1.5 + 1.7 * smooth(2.5, 6, held)) - speed) * (1 - Math.exp(-dt * 5)); if (Math.abs(speed) < 0.01) { speed = 0; return; }
  const w = site.model.walk, y0 = w.yaw(along), turn = wrap(look.yaw - y0), ahead = Math.abs(turn) < 90 ? 1 : -1, [lo, hi] = w.limits(along), s = clamp(along + speed * ahead * dt, lo, hi); trod += Math.abs(s - along); if (s === along) { speed = 0; return; }
  along = s; let to = turn; if (!P.size) to += wrap((ahead > 0 ? 0 : 180) - turn) * (1 - Math.exp(-dt * 1.3)); look.yaw = w.yaw(s) + to; standing = { ...w.at(s), yaw: look.yaw, pitch: look.pitch }; if (!calm) standing.y += Math.sin(trod * 4.2) * 0.012; markView(site.stands.findIndex(p => Math.abs(p.s - s) < 1.2));
}
const walkUI = () => { $('walk').hidden = !site.model.walk; stride = speed = 0; };

// ---------------------------------------------------------------- the object up close
let viewer = null, still = 0, found = null;
function openArtifact(f = site?.finds.find(within)) {
  if (mode !== 'stand' || switching || !f) return; const o = f.obj, half = o.userData.size[1] / 2, c = project(o.getWorldPosition(new THREE.Vector3())); if (!c) return; found = f; describe(f);
  // how large the object looks from here, from its distance (a tilted object would mislead if measured on screen)
  const size = half * 2 * o.scale.x / (2 * camera.position.distanceTo(o.getWorldPosition(new THREE.Vector3())) * Math.tan(camera.fov * D / 2)), turned = camera.quaternion.clone().invert().multiply(o.getWorldQuaternion(new THREE.Quaternion()));
  o.visible = false; still = 4; for (const x of site.finds) x.el.hidden = true; paint(now);       // the object leaves its place
  setMode('artifact'); $('artifact').hidden = false; viewer ??= new ArtifactViewer($('object')); viewer.load(site.id + '/' + f.id, f); viewer.resize(W, H, devicePixelRatio); insets();
  viewer.start({ x: c.x / W, y: c.y / H, size, quat: turned }); for (const b of ['obj-sharp', 'obj-orig']) $(b).setAttribute('aria-pressed', false); $('obj-join').setAttribute('aria-pressed', true); $('object').focus({ preventScroll: true });
  $('obj-turn').hidden = !f.data.underside; $('obj-turn').setAttribute('aria-pressed', false); if (f.data.underside) setTimeout(() => { if (mode === 'artifact' && found === f && !viewer.goal.yaw && !viewer.goal.pitch) turnOver(true); }, calm ? 0 : 1900);
  if (f.data.buttons?.includes('join')) setTimeout(() => { if (mode === 'artifact' && found === f) viewer.join(true); }, calm ? 0 : 1500);
}
function closeArtifact() { if (mode !== 'artifact') return; closePanels(); $('obj-title').parentElement.style.opacity = ''; setMode('stand'); viewer.stop(() => { $('artifact').hidden = true; dirty = true; canvas.focus({ preventScroll: true }); }); }
function insets() { if (!viewer) return; const open = !$('text-panel').hidden || !$('facts-panel').hidden; viewer.setInset(W > 760 ? { l: 0, r: open ? Math.min(490, W * 0.42 + 20) / W : 0, t: 0.02, b: 0.09, ...(!open && found?.data.aside ? { l: found.data.aside } : {}) } : { l: 0, r: 0, t: 0.12, b: open ? 0.60 : 0.18 }); $('obj-hint').hidden = open; $('obj-title').parentElement.style.opacity = open ? 0 : 1; }
function panel(id, on) { for (const p of ['text-panel', 'facts-panel']) { const v = p === id && on; $(p).hidden = !v; $(p === 'text-panel' ? 'obj-text' : 'obj-facts').setAttribute('aria-pressed', v); } if (id !== 'text-panel' || !on) pick(null); insets(); }
function closePanels() { $('about').hidden = true; $('about-btn').setAttribute('aria-expanded', false); if (viewer) panel('', false); }
let picked = null;
function pick(n, zoom) { picked = n; viewer?.showLine(n, zoom); [...$('lines').querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === n)); }
const textNote = $('text-note').textContent;
/** fill the header and panels for one find */
function describe({ data: d }) {
  $('lines').replaceChildren(); $('facts').replaceChildren(); $('essays').replaceChildren(); $('verse').replaceChildren(); (d.lines ?? []).forEach(([he, en], i) => {
  const li = document.createElement('li'), b = document.createElement('button'); b.setAttribute('aria-pressed', false);
  const n = Object.assign(document.createElement('span'), { className: 'n', textContent: i + (d.first ?? 1) }), h = Object.assign(document.createElement('span'), { className: 'h', lang: d.lang ?? 'arc' }), e = Object.assign(document.createElement('span'), { className: 'e', textContent: en });
  he.split(/(\{.*?\})/).filter(Boolean).forEach(p => p[0] === '{' ? h.append(Object.assign(document.createElement('b'), { textContent: p.slice(1, -1) })) : h.append(p));
  // long lines may wrap, but only at the stone's own word dividers
  const nodes = [], tw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); while (tw.nextNode()) nodes.push(tw.currentNode);
  for (const x of nodes) x.replaceWith(...x.data.split(/(?<=·)/).flatMap(w => w.endsWith('·') ? [w, document.createElement('wbr')] : [w]));
  b.append(n, h, e); li.append(b); $('lines').append(li); b.onclick = () => { !$('obj-join').hidden && $('obj-join').getAttribute('aria-pressed') === 'false' && toggleJoin(); pick(picked === i + 1 ? null : i + 1, d.zoom); };
  });
  for (const b of ['text', 'house', 'sharp', 'join', 'orig']) $('obj-' + b).hidden = !d.buttons?.includes(b);
  for (const [q, a] of d.facts) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = q; dd.innerHTML = a; $('facts').append(dt, dd); }
if (matchMedia('(pointer: coarse)').matches) $('obj-hint').textContent = 'Drag to turn. Pinch to zoom. Two fingers to move.';
  for (const x of d.essays) { const li = document.createElement('li'), a = Object.assign(document.createElement('a'), { textContent: x.text, href: x.url, target: '_blank', rel: 'noopener' }), n = Object.assign(document.createElement('span'), { textContent: x.note }); li.append(a, n); $('essays').append(li); }
  const said = verses[d.verse], p = document.createElement('p'), a = Object.assign(document.createElement('a'), { href: esvLink(d.verse), target: '_blank', rel: 'noopener', textContent: said ? `${d.verse} (ESV)` : `Read ${d.verse} in the ESV` }); p.append(a);
  if (said) $('verse').append(Object.assign(document.createElement('blockquote'), { textContent: said })); $('verse').append(p);
  $('text-title').textContent = d.textTitle ?? 'The inscription'; $('text-note').textContent = d.note ?? textNote; $('obj-title').textContent = d.title; $('obj-date').textContent = `${d.date} (${d.verse.replace(/ /g, '\u00a0')})`; $('obj-meta').textContent = d.meta; $('obj-credit').textContent = $('facts-credit').textContent = d.credit; $('facts-title').textContent = 'About ' + d.short;
}
if (Object.values(verses).some(Boolean)) { $('esv-notice').textContent = esvNotice; $('esv-notice').hidden = false; }
const turnOver = v => { $('obj-turn').setAttribute('aria-pressed', v); viewer.turnOver(v); };
$('obj-turn').onclick = e => turnOver(e.target.getAttribute('aria-pressed') !== 'true');
const toggleJoin = () => { const v = $('obj-join').getAttribute('aria-pressed') !== 'true'; $('obj-join').setAttribute('aria-pressed', v); viewer.join(v); };
$('obj-close').onclick = closeArtifact; $('obj-text').onclick = () => panel('text-panel', $('text-panel').hidden); $('obj-facts').onclick = () => panel('facts-panel', $('facts-panel').hidden);
$('obj-house').onclick = () => { if (picked === 'house') { pick(null); viewer.home(); } else pick('house', true); }; $('obj-home').onclick = () => { pick(null); $('obj-turn').setAttribute('aria-pressed', false); viewer.home(); }; $('obj-join').onclick = toggleJoin;
$('obj-sharp').onclick = e => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); viewer.sharpen(v); };
$('obj-orig').onclick = e => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); viewer.original(v); };
for (const b of document.querySelectorAll('.panel .close')) b.onclick = closePanels;

// ---------------------------------------------------------------- input
$('home').onclick = home; $('play').onclick = () => setPlaying(!playing); $('seek').oninput = e => { setPlaying(false); seek(+e.target.value); };
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen?.();
$('about-btn').onclick = () => { const a = $('about'); a.hidden = !a.hidden; $('about-btn').setAttribute('aria-expanded', !a.hidden); };
const P = new Map(); let moved = 0, pinch = 0; const ray = new THREE.Raycaster();
function zoomBy(f) {
  if (mode === 'hub') { hub.dist = clamp(hub.dist * f, HUB_MIN, HUB_MAX); hub.idle = 0; } else if (mode === 'stand') look.fov = clamp(look.fov * f, 18, 80); else if (mode === 'above') orbit.zoom = clamp(orbit.zoom * f, 0.4, 2.5); dirty = true;
}
function turn(dx, dy) {
  if (mode === 'hub') { const k = hub.dist / 6.371e6 * 0.62 * camera.fov / H; hub.lon -= dx * k; hub.lat = clamp(hub.lat + dy * k, -75, 75); hub.vLon = -dx * k * 60; hub.vLat = dy * k * 60; hub.idle = 0; }
  else if (mode === 'stand') { const k = camera.fov / H; look.yaw -= dx * k; look.pitch = clamp(look.pitch + dy * k, -80, 80); }
  else if (mode === 'above') { orbit.heading -= dx * 0.25; orbit.pitch = clamp(orbit.pitch + dy * 0.2, -14, 62); } dirty = true;
}
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = P.size > 1 ? 99 : 0; pinch = 0; hub.vLon = hub.vLat = 0; hub.idle = 0; if (mode !== 'flight') canvas.classList.add('drag'); };
canvas.onpointermove = e => { const p = P.get(e.pointerId); if (!p) { if (mode === 'hub') canvas.style.cursor = near(e) ? 'pointer' : ''; else if (mode === 'stand') canvas.style.cursor = hits(e) ? 'pointer' : ''; return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomBy(pinch / d); pinch = d; } else if (moved > 3) turn(dx, dy); };
canvas.onpointerup = e => { const was = P.delete(e.pointerId); canvas.classList.remove('drag'); pinch = 0; if (!was || moved > 5) return; if (mode === 'hub') { const m = near(e); if (m) go(m.def); } else if (mode === 'stand') { const f = hits(e); if (f) openArtifact(f); } };
canvas.onpointercancel = e => { P.delete(e.pointerId); canvas.classList.remove('drag'); };
canvas.addEventListener('wheel', e => { if (['hub', 'stand', 'above'].includes(mode)) { e.preventDefault(); zoomBy(Math.exp(clamp(e.deltaY, -60, 60) * (e.ctrlKey ? 0.012 : 0.002))); } }, { passive: false });
const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function near(e) { const [x, y] = local(e); let best = null, bd = 30; for (const m of markers) { const d = Math.hypot(m.x - x, m.y - y); if (m.vis && d < bd) { bd = d; best = m; } } return best; }
function hits(e) { const can = site?.finds.filter(within) ?? []; if (!can.length) return null; const [x, y] = local(e); ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera); const f = can.find(f => ray.intersectObjects(f.obj.userData.hit, false).length); if (f) return f;
  return can.find(f => { const q = project(f.obj.getWorldPosition(new THREE.Vector3())); return q && Math.hypot(q.x - x, q.y - y) < 34; }) ?? null; }   // small finds: a near miss counts
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (mode === 'artifact') { if (!$('text-panel').hidden || !$('facts-panel').hidden) panel('', false); else closeArtifact(); } else if (!$('about').hidden) closePanels(); return; }
  if (e.target.closest?.('button,input,a')) return;
  if (mode === 'stand' && site.model.walk && ['ArrowUp', 'ArrowDown', 'w', 's'].includes(e.key)) { e.preventDefault(); stride = e.key === 'ArrowUp' || e.key === 'w' ? 1 : -1; return; }
  if (mode === 'flight' && e.code === 'Space') { e.preventDefault(); setPlaying(!playing); } else if (mode === 'flight' && e.key === 'ArrowRight') seek(t + 2); else if (mode === 'flight' && e.key === 'ArrowLeft') seek(t - 2);
  else if (['hub', 'stand', 'above'].includes(mode)) { const a = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key]; if (a) { e.preventDefault(); turn(...a); hub.vLon = hub.vLat = 0; } else if (e.key === '+' || e.key === '=') zoomBy(0.88); else if (e.key === '-') zoomBy(1 / 0.88); }
});
addEventListener('keyup', e => { if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(e.key)) stride = 0; }); addEventListener('blur', () => { stride = 0; });
for (const [id, d] of [['walk-on', 1], ['walk-back', -1]]) { const b = $(id); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); stride = d; }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { stride = 0; }; b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stride = d; } }; b.onkeyup = () => { stride = 0; }; }
new ResizeObserver(() => { W = stage.clientWidth || 1; H = stage.clientHeight || 1; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6)); renderer.setSize(W, H, false); camera.aspect = W / H; dirty = true; if (mode === 'artifact') { camera.setViewOffset(W, H, 0, 0, W, H); still = 4; }
  if (viewer && mode === 'artifact') { viewer.resize(W, H, devicePixelRatio); insets(); } }).observe(stage);

// ---------------------------------------------------------------- the loop
let prev = performance.now();
function tick(dt) {
  if (mode === 'artifact') { if (still-- > 0) paint(now); return; }   // the background is frozen while the object is examined
  if (jobs.length) work();
  life += dt; if (glide) return glide(performance.now());
  if (mode === 'hub') {
    if (!P.size) { hub.idle += dt; const f = Math.exp(-dt * 3.2); hub.vLon *= f; hub.vLat *= f; hub.lon += hub.vLon * dt; hub.lat = clamp(hub.lat + hub.vLat * dt, -75, 75); if (!calm && !hub.hover) hub.lon += SPIN * dt * smooth(1.2, 3.5, hub.idle); }
    draw(viewPose(globe, hubView())); drawMarkers();
  } else if (mode === 'flight') {
    if (playing) { speedUp += (1 - speedUp) * (1 - Math.exp(-dt * 3)); t += dt * speedUp; dirty = true; if (t >= site.T) { t = site.T; draw(flightPose(t), life); caption(t); arrive(); return; } }
    if (dirty) { dirty = false; draw(flightPose(t), life); caption(t); $('seek').value = t; }
  } else if (mode === 'stand') { if (site.model.walk) step(dt); draw(herePose(), life); if (life - arrived < 9) $('caption').style.opacity = 1 - smooth(5, 7, life - arrived); } else if (mode === 'above') { draw(abovePose(), life); if (life - arrived < 9) $('caption').style.opacity = 1 - smooth(5, 7, life - arrived); }
}
function frame(n) { const dt = Math.min(0.1, (n - prev) / 1000); prev = n; try { tick(dt); } finally { requestAnimationFrame(frame); } }
(async () => {
  globe = await loadEarth({ renderer, onProgress: p => { $('bar').style.width = p * 100 + '%'; } }); show(null); shadeOver.warm(camera);
  const want = sites.find(s => s.id === params.get('site'));
  if (want) { hub.shift = 0; const s = await prepare(want, params.get('era')), at = Number(params.get('t')) || 0; enter(s, Math.min(at, s.T), !params.has('t')); if (params.has('t') && at >= s.T) { draw(flightPose(s.T), 0); caption(s.T); arrive(); } } else setMode('hub');
  pace.slice = 6; $('loading').classList.add('done'); requestAnimationFrame(n => { prev = n; frame(n); });
  window.app = { shadeOver, get along() { return along; }, set stride(v) { stride = v; }, sites, prepare, go, enter, seek, home, openArtifact, closeArtifact, switchEra, toStand, toAbove, renderer, camera, hub, look, tick, flightPose, draw, get mode() { return mode; }, get t() { return t; }, get site() { return site; }, get viewer() { return viewer; } }; // for testing
})().catch(e => { console.error(e); fail('The page could not load. Please refresh it.'); });
