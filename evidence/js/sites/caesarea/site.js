// Everything specific to Caesarea Maritima. Only the ruins of today are shown.
import finds from './finds.js';
const at = (text, x, z, h, min, max) => ({ text, lon: 34.8913 + x / (111195 * Math.cos(32.4957 * Math.PI / 180)), lat: 32.4957 - z / 111195, h: 11.5 + h, min, max });
export default {
  id: 'caesarea', name: 'Caesarea', kind: 'Pontius Pilate’s name in stone', lon: 34.8913, lat: 32.4957, tag: [-46, -56],
  eras: [
    { id: 'today', name: 'Today', when: 'the ruins by the sea', terrain: 'caesarea/terrain.json', finds, model: async ground => (await import('./today.js')).build({ ground }),
      overviews: [{ name: 'From the sea', lon: 34.8902, lat: 32.4966, h: 6, dist: 620, heading: 62, pitch: 27 }],
      caption: { from: 34, to: 1e9, title: 'Caesarea', sub: 'Mediterranean coast, Israel · Choose what glows to look closer' },
      about: `<p><b>The place.</b> Herod the Great built this harbor city between about 22 and 10 BCE and named it for Caesar Augustus. After his family lost Judea in 6 CE, the Roman governors lived here. Peter met the centurion Cornelius at Caesarea (Acts 10), and Paul was held here for two years (Acts 23–26).</p>
        <p><b>Evidence.</b> The theater, the hippodrome along the shore and the palace on its shelf of rock all stand where their remains were excavated. The Pilate Stone was found in the theater.</p>
        <p><b>Debated.</b> Which building Pilate’s stone came from. The panel beside the stone gives the main ideas. The rock-cut palace is widely thought to be Herod’s, later used by the governors.</p>
        <p><b>Conjecture.</b> Outlines come from a modern map and are good to a few meters. The heights of the ground and walls, the rooms and stair behind the stage, loose blocks and plants are our own. The seats you see are largely a modern restoration, and the wall round the theater belongs to a fort built centuries after Pilate.</p>
        <p><b>Left out.</b> The harbor and the medieval town to the north, modern buildings, stage equipment and visitors.</p>
        <p><b>Sources.</b> Outlines and shore © OpenStreetMap contributors (ODbL). Photograph of the stone by BRBurton (CC0).</p>` },
  ],
  keys: [
    { t: 0, lon: 34.6, lat: 32.2, h: 0, dist: 8.0e6, heading: 0, pitch: 90 }, { t: 6, lon: 34.95, lat: 32.4, h: 0, dist: 8.0e5, heading: 4, pitch: 86 }, { t: 13, lon: 34.92, lat: 32.50, h: 0, dist: 5.2e4, heading: 50, pitch: 36 },
    { t: 19, lon: 34.893, lat: 32.499, h: 5, dist: 8000, heading: 78, pitch: 24 }, { t: 27, lon: 34.8898, lat: 32.4968, h: 5, dist: 1300, heading: 88, pitch: 26 }, { t: 34, lon: 34.8906, lat: 32.4962, h: 8, dist: 420, heading: 98, pitch: 32 }, { t: 40, lon: 34.8908, lat: 32.49605, h: 9, dist: 190, heading: 106, pitch: 34 },
  ],
  landing: 5, labels: [
    { text: 'Mediterranean Sea', lon: 33.2, lat: 33.0, h: 0, min: 3e5, max: 5e6 }, { text: 'Sea of Galilee', lon: 35.59, lat: 32.82, h: -210, min: 4e4, max: 6e5 }, { text: 'Jerusalem', lon: 35.2358, lat: 31.7722, h: 750, min: 2.5e4, max: 7e6, rank: 1 },
    { text: 'Mount Carmel', lon: 35.02, lat: 32.70, h: 480, min: 1.2e4, max: 3e5 }, { text: 'Joppa', lon: 34.752, lat: 32.054, h: 10, min: 1.5e4, max: 5e5, rank: 2 }, { text: 'Nazareth', lon: 35.303, lat: 32.70, h: 400, min: 1.5e4, max: 5e5, rank: 2 },
    { text: 'Caesarea', lon: 34.8913, lat: 32.4990, h: 30, min: 1700, max: 6e6, site: true },
    at('Theater', -10, -30, 14, 120, 2200), at('Herod’s palace', -150, -150, -4, 150, 2200), at('Hippodrome', -66, -320, 0, 200, 2600), at('Harbor', -120, -760, -4, 500, 4000), at('Stage stair', -46, -48, 2, 60, 420),
  ],
  captions: [{ from: 14, to: 23, title: 'Caesarea Maritima', sub: 'Herod’s harbor city, and the seat of Rome’s governors in Judea' }, { from: 25, to: 33, title: 'The theater', sub: 'It faces the sea, beside the palace on the rocks' }],
};
