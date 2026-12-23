// Everything specific to Gath (Tell es-Safi). Only the excavated mound of today is shown.
import finds from './finds.js';
const at = (text, x, z, h, min, max) => ({ text, lon: 34.85081 + x / (111195 * Math.cos(31.70377 * Math.PI / 180)), lat: 31.70377 - z / 111195, h: 176.3 + h, min, max });
export default {
  id: 'gath', name: 'Gath', kind: 'Two names like Goliath, in his home city', lon: 34.85081, lat: 31.70377, tag: [-46, 46],
  eras: [
    { id: 'today', name: 'Today', when: 'the dig at Tell es-Safi', terrain: 'gath/terrain.json', finds, model: async ground => (await import('./today.js')).build({ ground }),
      overviews: [{ name: 'The whole mound', lon: 34.8492, lat: 31.7030, h: 190, dist: 1250, heading: 205, pitch: 24 }],
      caption: { from: 34, to: 1e9, title: 'Gath', sub: 'Tell es-Safi, Israel · Choose what glows to look closer' },
      about: `<p><b>The place.</b> Tell es-Safi is widely accepted as Gath of the Philistines, the home of Goliath (1 Samuel 17:4). It stands where the Elah Valley opens onto the coastal plain. Excavations led by Aren Maeir began in 1996.</p>
        <p><b>Evidence.</b> In the 10th and 9th centuries BCE this was one of the largest cities in the land. A thick layer of destruction in the later 9th century BCE is usually linked with Hazael of Damascus, who took Gath (2 Kings 12:17).</p>
        <p><b>Debated.</b> What the names on the sherd are, and where they come from. The panel beside the sherd gives both sides.</p>
        <p><b>Conjecture.</b> The shape of the hill comes from measured heights. The dig areas are placed by eye from an aerial map, to about 20 m. Every trench, wall, stone and tree is invented in the style of the site. We place the sherd in Area A, near the end of the northeast ridge; no source we could read names the spot, so that is our estimate. It was lifted in 2005 and is not there today.</p>
        <p><b>Sources.</b> The excavators’ website and publications; Maeir and others, <i>BASOR</i> 351 (2008).</p>` },
  ],
  keys: [
    { t: 0, lon: 34.6, lat: 31.6, h: 0, dist: 8.0e6, heading: 0, pitch: 90 }, { t: 6, lon: 34.95, lat: 31.75, h: 0, dist: 8.0e5, heading: 4, pitch: 86 }, { t: 13, lon: 34.90, lat: 31.71, h: 150, dist: 5.2e4, heading: 60, pitch: 34 },
    { t: 19, lon: 34.858, lat: 31.704, h: 180, dist: 9000, heading: 110, pitch: 20 }, { t: 27, lon: 34.8498, lat: 31.7032, h: 185, dist: 1500, heading: 185, pitch: 22 }, { t: 34, lon: 34.8506, lat: 31.7036, h: 178, dist: 330, heading: 205, pitch: 30 }, { t: 40, lon: 34.8508, lat: 31.70375, h: 176, dist: 105, heading: 212, pitch: 33 },
  ],
  landing: 5, labels: [
    { text: 'Mediterranean Sea', lon: 33.2, lat: 33.0, h: 0, min: 3e5, max: 5e6 }, { text: 'Dead Sea', lon: 35.48, lat: 31.5, h: -430, min: 4e4, max: 6e5 }, { text: 'Jerusalem', lon: 35.2358, lat: 31.7722, h: 750, min: 2.5e4, max: 7e6, rank: 1 },
    { text: 'Bethlehem', lon: 35.203, lat: 31.705, h: 770, min: 2e4, max: 3e5, rank: 2.5 }, { text: 'Elah Valley', lon: 34.957, lat: 31.690, h: 260, min: 5000, max: 1.5e5 }, { text: 'Azekah', lon: 34.9357, lat: 31.7003, h: 340, min: 4000, max: 1e5 }, { text: 'Socoh', lon: 34.9735, lat: 31.6825, h: 340, min: 5000, max: 1e5, rank: 2.5 }, { text: 'Ekron', lon: 34.85, lat: 31.779, h: 90, min: 1e4, max: 3e5, rank: 2 },
    { text: 'Gath', lon: 34.8488, lat: 31.7030, h: 225, min: 1700, max: 6e6, site: true },
    at('Summit', -305, 170, 38, 250, 2200), at('White cliffs', -235, -100, 14, 220, 2000), at('Area A', 0, 0, 5, 90, 1300), at('Area E', 37, 27, 5, 90, 600), at('Lower city', -60, -330, -38, 350, 2600),
  ],
  captions: [{ from: 14, to: 23, title: 'Philistia', sub: 'Where the Elah Valley meets the coastal plain, below the hills of Judah' }, { from: 25, to: 33, title: 'Tell es-Safi', sub: 'A long white-cliffed mound. Its lower city spread to the north' }],
};
