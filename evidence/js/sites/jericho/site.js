// Everything specific to Jericho.
import finds from './finds.js';
export default {
  id: 'jericho', name: 'Jericho', kind: 'The walled city, then and today',
  lon: 35.444, lat: 31.871, tag: [46, 44],            // tag = where the globe label sits, in pixels from its dot
  eras: [
    { id: 'then', name: 'Then', when: 'about 1650–1550 BCE', terrain: 'terrain.json', movingShadows: true,
      model: async ground => (await import('./city.js')).buildJericho({ ground }),
      caption: { from: 45, to: 1e9, title: 'Jericho', sub: 'Tell es-Sultan · Middle Bronze Age, about 1650–1550 BCE · Reconstruction' },
      about: `<p><b>Terrain.</b> Measured elevation at true vertical scale. Modern towns, roads and fields have been removed from the Jordan Valley. The Dead Sea is drawn at 370 m below sea level, its published Middle Bronze Age high (Kagan et al., <i>Radiocarbon</i>, 2015).</p>
      <p><b>City.</b> Jericho as it may have looked about 1650–1550 BCE: a stone revetment at the base, a plastered rampart, a mudbrick wall on the crest, and the spring inside the walls (Nigro 2016). Wall heights follow the early German excavations as summarised by Kennedy (2023).</p>
      <p><b>Conjecture.</b> The gates, towers, exact line of the outer wall, street plan, houses, market stall, fields, planting, animals, people and their dress are imagined. The Jordan follows the valley floor, but its bends and width are stylised.</p>`, },
    { id: 'today', name: 'Today', when: 'the excavated mound', terrain: 'jericho-today/terrain.json', finds,
      model: async ground => (await import('./today.js')).build({ ground }),
      caption: { from: 45, to: 1e9, title: 'Jericho today', sub: 'Tell es-Sultan as excavated · Choose what glows' },
      about: `<p><b>What you see.</b> The mound of Tell es-Sultan as it stands today, modelled by hand from measured elevation, satellite imagery and visitors’ photographs. It is not a survey: positions and sizes are approximate.</p>
        <p><b>The finds.</b> Each object was reported from this site in peer-reviewed work, linked in its Facts. They are shown near where they were found, though the storerooms and the tomb have since been partly backfilled and the originals are no longer in the ground.</p>
        <p><b>Liberties.</b> The slope of fallen bricks is shown at the south end, beside the wall visitors can see. The published section comes from Trench I, on the west. The storerooms, tomb lining, paths, roads and modern buildings are approximate.</p>
        <p><b>Dates.</b> Most archaeologists date the city’s destruction to the 16th century BCE. Kennedy (2023) argues for about 1400 BCE. The Facts give both.</p>` },
  ],
  // t seconds · lon/lat/h point looked at (h = metres above sea level) · dist camera distance (m)
  // heading compass direction the camera faces · pitch degrees below horizontal (90 = straight down)
  keys: [
    { t: 0,  lon: 34.6,   lat: 31.8,    h: 0,    dist: 8.0e6, heading: 0,   pitch: 90 },
    { t: 6,  lon: 35.45,  lat: 32.25,   h: 0,    dist: 9.5e5, heading: 6,   pitch: 88 },
    { t: 14, lon: 35.57,  lat: 32.64,   h: -210, dist: 6.5e4, heading: 172, pitch: 36 },
    { t: 19, lon: 35.555, lat: 32.42,   h: -230, dist: 2.0e4, heading: 186, pitch: 14 },
    { t: 31, lon: 35.51,  lat: 31.99,   h: -280, dist: 1.0e4, heading: 206, pitch: 13 },
    { t: 37, lon: 35.450, lat: 31.873,  h: -212, dist: 3800,  heading: 262, pitch: 16 },
    { t: 44, lon: 35.4442,lat: 31.8710, h: -203, dist: 950,   heading: 288, pitch: 20 },
    { t: 50, lon: 35.4444,lat: 31.8709, h: -199, dist: 540,   heading: 300, pitch: 17 },
    { t: 59, lon: 35.4444,lat: 31.8708, h: -199, dist: 455,   heading: 322, pitch: 14 },
  ],
  landing: 6,                                         // seconds from the aerial view down to eye level
  // place names, shown while the camera distance is within [min, max]
  labels: [
    { text: 'Mediterranean Sea', lon: 32.2, lat: 33.4, h: 0, min: 6e5, max: 5e6 },
    { text: 'Egypt', lon: 30.6, lat: 28.6, h: 0, min: 9e5, max: 5e6 },
    { text: 'Mesopotamia', lon: 43.5, lat: 33.4, h: 0, min: 1.1e6, max: 5e6 },
    { text: 'Sea of Galilee', lon: 35.59, lat: 32.82, h: -205, min: 4.5e4, max: 9e5 },
    { text: 'Dead Sea', lon: 35.49, lat: 31.55, h: -360, min: 9e3, max: 9e5 },
    { text: 'Jordan River', lon: 35.56, lat: 32.25, h: -260, min: 1.2e4, max: 2.6e5 },
    { text: 'Jericho', lon: 35.444, lat: 31.871, h: -175, min: 1500, max: 6e5, site: true },
  ],
  captions: [
    { from: 15.5, to: 24, title: 'The Jordan Valley', sub: 'Real terrain, true vertical scale' },
    { from: 25, to: 34, title: 'Toward the Dead Sea', sub: 'The lowest land on Earth' },
  ],
};
