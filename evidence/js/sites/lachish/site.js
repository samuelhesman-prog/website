// Everything specific to Lachish.
import finds from './finds.js';
export default {
  id: 'lachish', name: 'Lachish', kind: 'The Assyrian siege, 701 BCE, and today',
  lon: 34.8487, lat: 31.565, tag: [-46, 40],
  eras: [
    { id: 'then', name: 'Then', when: '701 BCE', terrain: 'lachish/terrain-then.json', movingShadows: true,
      model: async ground => (await import('./then.js')).build({ ground }),
      caption: { from: 34, to: 1e9, title: 'Lachish under siege', sub: '701 BCE · Sennacherib’s army builds its ramp · Reconstruction' },
      about: `<p><b>The moment.</b> King Sennacherib of Assyria besieged Lachish in 701 BCE. His army raised a ramp of loose stones against the southwest corner, to bring battering rams up to the wall. It is shown part-built.</p>
        <p><b>Evidence.</b> The ramp, the walls, the gate and the palace-fort were excavated. The Assyrians carved the siege on the walls of Sennacherib’s palace at Nineveh. City plan after Ussishkin (2015); method of building after Garfinkel and others (2021).</p>
        <p><b>Debated.</b> Whether the lower wall was a second city wall or only a support for the slope, and whether the ramp was heaped from the bottom up or built forward from a quarry. The Then view follows the second proposal: about 80 m long, narrow, passed forward stone by stone. The Today view follows Ussishkin’s plan of the remains, which is shorter and wider.</p>
        <p><b>Conjecture.</b> Houses, streets, wall heights, the camp, the number of people, and their exact dress and equipment are imagined, with the reliefs as a guide.</p>` },
    { id: 'today', name: 'Today', when: 'the mound and ramp', terrain: 'lachish/terrain.json', finds,
      model: async ground => (await import('./today.js')).build({ ground }),
      caption: { from: 34, to: 1e9, title: 'Lachish today', sub: 'Tel Lachish · The oldest known siege ramp · Choose what glows' },
      about: `<p><b>What you see.</b> The mound as it stands today, modelled by hand from measured elevation, satellite imagery and visitors’ photographs. It is not a survey: positions and sizes are approximate.</p>
        <p><b>The finds.</b> Each was reported from the siege level in peer-reviewed work, linked in its Facts. They are laid out here for viewing near the corner where the fighting took place. The originals are no longer in the ground.</p>
        <p><b>Left out.</b> The modern village and farm buildings to the southwest are not shown. Fields, vineyards and woods are placed by eye.</p>` },
  ],
  keys: [
    { t: 0,  lon: 34.6,   lat: 31.8,    h: 0,   dist: 8.0e6, heading: 0,  pitch: 90 },
    { t: 6,  lon: 34.85,  lat: 31.75,   h: 0,   dist: 7.0e5, heading: 4,  pitch: 86 },
    { t: 13, lon: 34.80,  lat: 31.62,   h: 150, dist: 5.5e4, heading: 60, pitch: 32 },
    { t: 19, lon: 34.825, lat: 31.560,  h: 210, dist: 1.2e4, heading: 62, pitch: 14 },
    { t: 27, lon: 34.8472,lat: 31.5640, h: 250, dist: 1900,  heading: 48, pitch: 17 },
    { t: 34, lon: 34.8478,lat: 31.5643, h: 255, dist: 560,   heading: 34, pitch: 21 },
    { t: 40, lon: 34.8479,lat: 31.5643, h: 255, dist: 430,   heading: 22, pitch: 20 },
  ],
  landing: 6,
  labels: [
    { text: 'Mediterranean Sea', lon: 32.8, lat: 33.2, h: 0, min: 6e5, max: 5e6 },
    { text: 'Egypt', lon: 30.6, lat: 28.6, h: 0, min: 9e5, max: 5e6 },
    { text: 'Assyria', lon: 43.15, lat: 36.36, h: 0, min: 1.1e6, max: 5e6 },
    { text: 'Jerusalem', lon: 35.235, lat: 31.778, h: 750, min: 2.5e4, max: 9e5 },
    { text: 'Dead Sea', lon: 35.49, lat: 31.55, h: -400, min: 4e4, max: 9e5 },
    { text: 'Hebron', lon: 35.10, lat: 31.53, h: 930, min: 1e4, max: 2e5 },
    { text: 'Lachish', lon: 34.8487, lat: 31.565, h: 300, min: 1500, max: 6e5, site: true },
  ],
  captions: [
    { from: 14, to: 23, title: 'The Shephelah', sub: 'The low hills that guard the road up to Jerusalem' },
  ],
};
