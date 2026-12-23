// Everything specific to Tel Dan and its stele.
import stele from './stele-data.js';
export default {
  id: 'tel-dan', name: 'Tel Dan', kind: 'The “House of David” inscription',
  lon: 35.6525, lat: 33.2469, tag: [46, -34],
  eras: [
    { id: 'today', name: 'Today', when: 'as excavated', terrain: 'tel-dan/terrain.json', standName: 'In the plaza', finds: { stele },
      model: async ground => (await import('./gate.js')).buildSite({ ground }),
      caption: { from: 26, to: 1e9, title: 'Tel Dan', sub: 'The gate plaza of the Iron Age city, as excavated' },
      about: `<p><b>The findspot.</b> The largest piece of the stele was noticed on 21 July 1993 by Gila Cook, built into the southern end of a wall on the eastern edge of the paved plaza. Avraham Biran had to kneel to see the writing, because of the angle of the sun.</p>
      <p><b>What you see.</b> The gate area as an excavated ruin, modelled by hand from photographs. It is not a survey: positions and sizes are approximate. The stone's height in the wall and the direction it faced are not given in the accounts used, so both are assumed. So are the wall's exact line, length and stonework, the plaza outline, the outer gate, and the trees.</p>
      <p><b>Sources.</b> Biran, <i>New Encyclopedia of Archaeological Excavations</i>; Cook's account (Nelson Glueck School of Biblical Archaeology); Biran and Naveh, <i>Israel Exploration Journal</i> 43 (1993) and 45 (1995).</p>`, },
  ],
  keys: [
    { t: 0,  lon: 34.6,   lat: 31.8,    h: 0,   dist: 8.0e6, heading: 0,   pitch: 90 },
    { t: 6,  lon: 35.5,   lat: 32.95,   h: 0,   dist: 8.0e5, heading: 6,   pitch: 86 },
    { t: 13, lon: 35.62,  lat: 33.12,   h: 100, dist: 6.0e4, heading: 18,  pitch: 32 },
    { t: 19, lon: 35.638, lat: 33.215,  h: 130, dist: 1.3e4, heading: 26,  pitch: 13 },
    { t: 25, lon: 35.652, lat: 33.2466, h: 185, dist: 1700,  heading: 8,   pitch: 16 },
    { t: 30, lon: 35.6525,lat: 33.2469, h: 188, dist: 190,   heading: 354, pitch: 26 },
    { t: 34, lon: 35.6525,lat: 33.2469, h: 188, dist: 85,    heading: 346, pitch: 27 },
  ],
  landing: 5,
  labels: [
    { text: 'Mediterranean Sea', lon: 33.2, lat: 33.7, h: 0, min: 6e5, max: 5e6 },
    { text: 'Egypt', lon: 30.6, lat: 28.6, h: 0, min: 9e5, max: 5e6 },
    { text: 'Damascus', lon: 36.3, lat: 33.51, h: 690, min: 4e4, max: 1.2e6 },
    { text: 'Jerusalem', lon: 35.235, lat: 31.778, h: 750, min: 2e5, max: 1.2e6 },
    { text: 'Sea of Galilee', lon: 35.59, lat: 32.82, h: -205, min: 4e4, max: 9e5 },
    { text: 'Mount Hermon', lon: 35.857, lat: 33.416, h: 2820, min: 5e3, max: 4e5 },
    { text: 'Tel Dan', lon: 35.6525, lat: 33.2485, h: 205, min: 900, max: 6e5, site: true },
  ],
  captions: [
    { from: 14, to: 22, title: 'The Hula Valley', sub: 'North toward Mount Hermon and the sources of the Jordan' },
  ],
};
