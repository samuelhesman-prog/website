// Everything specific to Corinth.
import finds from './finds.js';
import { verses } from '../../verses.js';
const at = (text, x, z, h, min, max, more) => ({ text, lon: 22.8798 + x / (111195 * Math.cos(37.9055 * Math.PI / 180)), lat: 37.9055 - z / 111195, h: 79.1 + h, min, max, ...more }), then = { era: 'then' }, today = { era: 'today' };
const sources = '<p><b>Sources.</b> Outlines: a plan of the excavations by Tomisti (CC BY-SA 4.0, Wikimedia Commons), laid over © OpenStreetMap contributors (ODbL). They agree to about 3–5 m round the forum and about 10 m at the edges. History of the buildings: the excavators, the American School of Classical Studies at Athens.</p>';
const wide = [{ name: 'Theatre side', lon: 22.8790, lat: 37.9060, h: 78, dist: 620, heading: 172, pitch: 40 }, { name: 'Whole city', lon: 22.8790, lat: 37.9015, h: 110, dist: 1900, heading: 192, pitch: 15 }];
export default {
  id: 'corinth', name: 'Corinth', kind: 'The tribunal and the name Erastus', lon: 22.8798, lat: 37.9055, tag: [26, -92],
  eras: [
    { id: 'then', name: 'Then', when: 'about 51 CE', terrain: 'corinth/terrain-then.json', movingShadows: true, model: async ground => (await import('./then.js')).build({ ground }), overviews: wide,
      caption: { from: 34, to: 1e9, title: 'Corinth', sub: 'About 51 CE · Paul’s case comes before Gallio · Reconstruction' },
      about: `<p><b>The moment.</b> Paul has been in Corinth for many months. His opponents bring him before the governor, Gallio, who refuses to hear the case (Acts 18:12–17). In this scene Paul is about to speak.</p>
        <blockquote class="scripture">${verses['Acts 18:12–17']} <cite>(Acts 18:12–17, ESV)</cite></blockquote>
        <p><b>Evidence.</b> The city was refounded as a Roman colony in 44 BCE. The forum, the speaker’s platform with shops beside it, the South Stoa, the Julian Basilica, the old Temple of Apollo, the road north to the harbour of Lechaion, the fountain of Peirene and the theatre all stand where their remains were excavated.</p>
        <p><b>Debated.</b> Acts says “the tribunal”, in Greek <i>bema</i>. Many identify it with this platform, but the text does not say where in the city it was. The governor may have heard cases elsewhere, such as in a basilica. The date rests on the letter from Delphi that names Gallio.</p>
        <p><b>Conjecture.</b> Every person and what they wear, the statues, most colours, the heights of buildings, the trees, and all the houses, which are laid out on an invented grid. The arch over the road and the front of Peirene were rebuilt more than once; their look in these exact years is our simplification.</p>
        <p><b>Left out.</b> The Odeion, the South Basilica and the shops west of the platform, because the excavators date them later than Paul. No inscription is shown in the square by the theatre.</p>${sources}` },
    { id: 'today', name: 'Today', when: 'the ruins below Acrocorinth', terrain: 'corinth/terrain.json', finds, model: async ground => (await import('./today.js')).build({ ground }), overviews: wide.slice(0, 1),
      caption: { from: 34, to: 1e9, title: 'Corinth today', sub: 'Peloponnese, Greece · Choose what glows to look closer' },
      about: `<p><b>What you see.</b> The excavated centre of the Roman city. Seven columns of the Temple of Apollo still stand after about 2,500 years. The lower courses of the speaker’s platform are visible in the middle of the forum.</p>
        <p><b>The inscription.</b> It lies in the open, in a small paved square beside the theatre, some 250 m from the platform. One slab was found there in place. Exactly where in the square it lies, and which way it faces, is our estimate.</p>
        <p><b>How it was made.</b> The ruins are modelled by hand and are not a scan. Outlines are good to a few metres. The heights of broken walls, loose blocks and plants are invented.</p>
        <p><b>Left out.</b> Visitors, fences, the museum and the modern village.</p>${sources}` },
  ],
  keys: [
    { t: 0, lon: 23.5, lat: 37.5, h: 0, dist: 8.0e6, heading: 0, pitch: 90 }, { t: 6, lon: 22.9, lat: 38.0, h: 0, dist: 7.0e5, heading: 0, pitch: 84 }, { t: 13, lon: 22.90, lat: 37.915, h: 60, dist: 4.2e4, heading: 200, pitch: 36 },
    { t: 19, lon: 22.880, lat: 37.903, h: 90, dist: 6500, heading: 190, pitch: 22 }, { t: 27, lon: 22.8796, lat: 37.9056, h: 82, dist: 1300, heading: 180, pitch: 27 }, { t: 34, lon: 22.8799, lat: 37.9054, h: 82, dist: 520, heading: 176, pitch: 32 }, { t: 41, lon: 22.8800, lat: 37.9053, h: 82, dist: 300, heading: 172, pitch: 33 },
  ],
  landing: 5, labels: [
    { text: 'Mediterranean Sea', lon: 19, lat: 35, h: 0, min: 9e5, max: 6e6 }, { text: 'Italy', lon: 14, lat: 42, h: 0, min: 9e5, max: 6e6 }, { text: 'Aegean Sea', lon: 25, lat: 38.4, h: 0, min: 4e5, max: 3e6 }, { text: 'Jerusalem', lon: 35.2358, lat: 31.7722, h: 690, min: 9e5, max: 6e6 },
    { text: 'Athens', lon: 23.7262, lat: 37.9717, h: 150, min: 6e4, max: 1.6e6 }, { text: 'Delphi', lon: 22.5012, lat: 38.4824, h: 600, min: 6e4, max: 1.6e6 }, { text: 'Gulf of Corinth', lon: 22.75, lat: 38.05, h: 0, min: 1.2e4, max: 5e5 }, { text: 'Lechaion (north harbour)', lon: 22.8885, lat: 37.9335, h: 5, min: 2200, max: 5e4 }, { text: 'Cenchreae (east harbour)', lon: 22.9925, lat: 37.8850, h: 5, min: 6000, max: 9e4 }, { text: 'Isthmus', lon: 22.985, lat: 37.93, h: 50, min: 1.2e4, max: 2e5 },
    { text: 'Acrocorinth', lon: 22.8760, lat: 37.8916, h: 589, min: 700, max: 4e4 }, { text: 'Corinth', lon: 22.8798, lat: 37.9055, h: 112, min: 2500, max: 6e6, site: true },
    at('Tribunal (bema)', 42.1, 43.4, 9, 120, 1000), at('Forum', -5, 25, 4, 180, 1300), at('South Stoa', 40, 78, 16, 180, 1300), at('Julian Basilica', 117, -9, 16, 180, 1000), at('Temple of Apollo', -52, -58, 21, 150, 1700), at('Lechaion Road', 40, -100, 5, 180, 1300), at('Peirene', 66, -30, 6, 150, 700), at('Theatre', -251, -125, 8, 180, 2000), at('Temple E', -166, 69, 20, 240, 1100), at('Glauke', -153, -2, 12, 200, 700), at('Erastus inscription', -204, -182, -4, 180, 1100, today), at('Paved square', -206, -181, -4, 200, 800, then), at('Babbius Monument', -57, 24, 14, 150, 520, then), at('Odeion', -218, -45, 6, 240, 900, today),
  ],
  captions: [{ from: 14, to: 24, title: 'Corinth', sub: 'A Roman colony between two seas, on the road joining north and south Greece' }, { from: 26, to: 33.5, title: 'The forum', sub: 'Paul lived and worked here for a year and a half (Acts 18:11)' }],
};
