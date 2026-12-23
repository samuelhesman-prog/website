// Everything specific to Qumran. Only today is shown; the scrolls are laid out in the caves where they were found.
import finds from './finds.js';
const at = (text, x, z, h, min, max) => ({ text, lon: 35.4592 + x / (111195 * Math.cos(31.7414 * Math.PI / 180)), lat: 31.7414 - z / 111195, h: -328.5 + h, min, max });
export default {
  id: 'qumran', name: 'Qumran', kind: 'The Dead Sea Scrolls', lon: 35.4592, lat: 31.7414, tag: [46, 46],
  eras: [
    { id: 'today', name: 'Today', when: 'the ruins and the caves', terrain: 'qumran/terrain.json', finds, model: async ground => (await import('./today.js')).build({ ground }),
      overviews: [{ name: 'Sea', lon: 35.4590, lat: 31.7480, h: -330, dist: 3000, heading: 128, pitch: 19 }],
      caption: { from: 36, to: 1e9, title: 'Qumran', sub: 'By the Dead Sea · Choose a scroll to visit its cave' },
      about: `<p><b>The place.</b> A small settlement stood on this terrace above the Dead Sea from about 100 BCE until Roman soldiers destroyed it about 68 CE. Between 1947 and 1956, pieces of some 900 scrolls were found in eleven caves around it. About a quarter of them are books of the Hebrew Bible.</p>
        <p><b>Evidence.</b> The scrolls are shown in photographs of the originals. The walls of the ruins and the edges of the cliffs come from a modern map, and the great cliff from measured heights.</p>
        <p><b>Debated.</b> Who lived here, and whose scrolls these were. Many scholars connect both with the Essenes, a strict Jewish group known from Josephus. Others separate the scrolls from the settlement.</p>
        <p><b>Conjecture.</b> The caves are empty now, and the originals are in Jerusalem and Amman. We laid the scrolls out where they were found, with cloths, jars and lamps of our own. Cave 1 follows its reported size, 8 by 4 meters and up to 2 meters wide; here it is a little wider. The insides of Caves 4 and 11 are free inventions, and all three may stand a hundred meters or more from their true spots. The heights of walls and the depth of the gullies are estimated.</p>
        <p><b>Left out.</b> The visitor center, roofs, paths and signs.</p>
        <p><b>Sources.</b> Walls and cliff edges © OpenStreetMap contributors (ODbL). For the history of the settlement: D. Mizzi and J. Magness, “Was Qumran Abandoned at the End of the First Century BCE?”, <a href="https://doi.org/10.1353/jbl.2016.0015">Journal of Biblical Literature 135 (2016), 301–320</a>.</p>` },
  ],
  keys: [
    { t: 0, lon: 35.2, lat: 31.5, h: 0, dist: 8.0e6, heading: 0, pitch: 90 }, { t: 6, lon: 35.45, lat: 31.65, h: 0, dist: 8.0e5, heading: -4, pitch: 86 }, { t: 13, lon: 35.47, lat: 31.735, h: -300, dist: 4.6e4, heading: -50, pitch: 34 },
    { t: 20, lon: 35.458, lat: 31.746, h: -300, dist: 6200, heading: -72, pitch: 20 }, { t: 28, lon: 35.4582, lat: 31.7418, h: -330, dist: 1150, heading: -78, pitch: 22 }, { t: 35, lon: 35.4585, lat: 31.7409, h: -332, dist: 360, heading: -66, pitch: 30 }, { t: 40, lon: 35.45855, lat: 31.74075, h: -334, dist: 230, heading: -70, pitch: 33 },
  ],
  landing: 5, labels: [
    { text: 'Dead Sea', lon: 35.50, lat: 31.55, h: -430, min: 1.2e4, max: 8e5 }, { text: 'Jerusalem', lon: 35.2358, lat: 31.7722, h: 750, min: 2.5e4, max: 7e6, rank: 1 }, { text: 'Jericho', lon: 35.444, lat: 31.871, h: -250, min: 1.2e4, max: 6e5, rank: 2 },
    { text: 'Bethlehem', lon: 35.207, lat: 31.704, h: 770, min: 1.2e4, max: 2e5, rank: 2 }, { text: 'Mediterranean Sea', lon: 33.2, lat: 32.6, h: 0, min: 3e5, max: 5e6 }, { text: 'Judean Wilderness', lon: 35.36, lat: 31.70, h: 200, min: 6e3, max: 1.2e5, kind: 'land' },
    { text: 'Qumran', lon: 35.4588, lat: 31.7410, h: -320, min: 1900, max: 6e6, site: true },
    at('Cave 1', -214, -1230, 62, 420, 7000), at('Cave 11', 36, -1900, 80, 420, 7000), at('Cave 4', -106, 92, -8, 60, 1700), at('Ruins of the settlement', -18, 24, 5, 90, 1700), at('Wadi Qumran', -190, 215, -30, 200, 1500),
  ],
  captions: [{ from: 14, to: 24, title: 'The Dead Sea Scrolls', sub: 'Eleven caves in the cliffs beside the lowest lake on earth' }, { from: 26, to: 35, title: 'Qumran', sub: 'A settlement on a terrace, with caves cut into its edge' }],
};
