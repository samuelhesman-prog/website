// Everything specific to Delphi.
import finds from './finds.js';
const at = (text, x, z, h, min, max, more) => ({ text, lon: 22.50118 + x / (111195 * Math.cos(38.48235 * Math.PI / 180)), lat: 38.48235 - z / 111195, h: 599.4 + h, min, max, ...more }), then = { era: 'then' };
const sources = '<p><b>Sources.</b> Building outlines: © OpenStreetMap contributors (ODbL), with a plan of the sanctuary by Tomisti (CC BY-SA 4.0, Wikimedia Commons). They agree to about 3–5 m.</p>';
export default {
  id: 'delphi', name: 'Delphi', kind: 'The letter that helps date Paul, 52 CE', lon: 22.50118, lat: 38.48235, tag: [-46, -36],
  eras: [
    { id: 'then', name: 'Then', when: 'about 52 CE', terrain: 'delphi/terrain-then.json', movingShadows: true, model: async ground => (await import('./then.js')).build({ ground }), overviews: [{ name: 'The whole sanctuary', lon: 22.5013, lat: 38.4822, h: 590, dist: 420, heading: 335, pitch: 40 }],
      caption: { from: 34, to: 1e9, title: 'Delphi', sub: 'About 52 CE · The sanctuary of Apollo when Claudius’s letter was put up · Reconstruction' },
      about: `<p><b>The moment.</b> Delphi in the year of Claudius’s letter. Its oracle had been famous for centuries, but the emperor had heard that the town was short of citizens.</p>
        <p><b>Evidence.</b> The temple, altar, treasuries, stoas, theatre, stadium and Sacred Way stand where their remains were excavated. The temple measured about 60 by 24 m, with 6 by 15 Doric columns. The dark altar was a gift from Chios. The serpent column marked the Greek victory over Persia; its golden tripod had been taken four centuries earlier. The stadium has earth banks, because its stone seats came in the 2nd century CE.</p>
        <p><b>Debated.</b> Sources disagree on the date of the Roman market square at the entrance, from the 1st century BCE to late antiquity. It is left out here.</p>
        <p><b>Conjecture.</b> The town’s houses, the trees and people, every statue, most colours, the heights of the small buildings, and the look of the theatre’s stage. The slopes come from coarse height data and were smoothed by hand into terraces.</p>
        <p><b>Left out.</b> The gymnasium and the sanctuary of Athena, farther east.</p>${sources}` },
    { id: 'today', name: 'Today', when: 'the ruins on Parnassus', terrain: 'delphi/terrain.json', finds, model: async ground => (await import('./today.js')).build({ ground }), overviews: [{ name: 'The whole sanctuary', lon: 22.5013, lat: 38.4822, h: 590, dist: 420, heading: 335, pitch: 40 }],
      caption: { from: 34, to: 1e9, title: 'Delphi today', sub: 'Phocis, Greece · Choose what glows to look closer' },
      about: `<p><b>What you see.</b> The sanctuary as an open ruin. A few temple columns have been put up again, the Treasury of the Athenians was rebuilt in 1903–1906, and the altar has been partly restored. It is modelled by hand and is not a scan: outlines are good to a few metres, and the heights of ruined walls, loose blocks and plants are invented.</p>
        <p><b>The inscription.</b> The pieces are in the Delphi Archaeological Museum, not outside. The one naming Gallio is set on a block beside the temple because the French publication lists the letter among the inscriptions of the temple terrace and the area north of it. We do not know which wall carried it.</p>
        <p><b>Left out.</b> Visitors, ropes, signs, the museum and the modern town.</p>${sources}` },
  ],
  keys: [
    { t: 0, lon: 23.5, lat: 37.5, h: 0, dist: 8.0e6, heading: 0, pitch: 90 }, { t: 6, lon: 22.8, lat: 38.2, h: 0, dist: 7.0e5, heading: 0, pitch: 84 }, { t: 13, lon: 22.52, lat: 38.45, h: 300, dist: 4.2e4, heading: 345, pitch: 38 },
    { t: 19, lon: 22.503, lat: 38.479, h: 520, dist: 6500, heading: 335, pitch: 24 }, { t: 27, lon: 22.5014, lat: 38.4822, h: 590, dist: 1100, heading: 330, pitch: 28 }, { t: 34, lon: 22.5013, lat: 38.4823, h: 592, dist: 400, heading: 338, pitch: 33 }, { t: 41, lon: 22.50125, lat: 38.48232, h: 594, dist: 250, heading: 345, pitch: 33 },
  ],
  landing: 5,
  labels: [
    { text: 'Mediterranean Sea', lon: 19, lat: 35, h: 0, min: 9e5, max: 6e6 }, { text: 'Italy', lon: 14, lat: 42, h: 0, min: 9e5, max: 6e6 }, { text: 'Aegean Sea', lon: 25, lat: 38.4, h: 0, min: 4e5, max: 3e6 }, { text: 'Jerusalem', lon: 35.2358, lat: 31.7722, h: 690, min: 9e5, max: 6e6 },
    { text: 'Athens', lon: 23.7262, lat: 37.9717, h: 150, min: 6e4, max: 1.6e6 }, { text: 'Corinth', lon: 22.879, lat: 37.906, h: 90, min: 6e4, max: 1.6e6 }, { text: 'Gulf of Corinth', lon: 22.6, lat: 38.2, h: 0, min: 2e4, max: 5e5 }, { text: 'Mount Parnassus', lon: 22.6217, lat: 38.5358, h: 2457, min: 5000, max: 2e5 },
    { text: 'Delphi', lon: 22.50118, lat: 38.48235, h: 625, min: 2500, max: 6e6, site: true },
    at('Temple of Apollo', -2, 8, 20, 180, 1500), at('Theatre', -60, -28, 38, 180, 1500), at('Stadium', -284, -31, 60, 330, 2200), at('Sacred Way', 58, 69, -24, 180, 900), at('Treasury of the Athenians', 7, 59, -12, 180, 600), at('Altar', 33, -23, 5, 180, 520), at('West Stoa', -95, 48, 12, 260, 900), at('Stoa of Attalus', 48, -66, 14, 260, 900), at('The town', 175, 120, -38, 330, 1500, then),
  ],
  captions: [{ from: 14, to: 24, title: 'Delphi', sub: 'On the slopes of Parnassus, across the gulf from Corinth, where Paul met Gallio' }, { from: 26, to: 33.5, title: 'The sanctuary of Apollo', sub: 'Its inscriptions were cut on walls, bases and columns all over the hillside' }],
};
