// Everything specific to Hezekiah's Tunnel, Jerusalem.
import finds from './finds.js';
export default {
  id: 'hezekiah', name: 'Hezekiah’s Tunnel', kind: 'Jerusalem’s water, about 700 BCE, and today',
  lon: 35.2358, lat: 31.7722, tag: [-46, -36],
  eras: [
    { id: 'then', name: 'Then', when: 'about 700 BCE', terrain: 'hezekiah/terrain-then.json',
      model: async ground => (await import('./then.js')).build({ ground }),
      caption: { from: 34, to: 1e9, title: 'Pick against pick', sub: 'About 700 BCE · Two crews break through, deep under Jerusalem · Reconstruction' },
      about: `<p><b>The moment.</b> Two crews dug toward each other, one from the Gihon Spring and one from the pool. The Siloam Inscription tells how they heard each other’s voices with three cubits of rock left, then met, pick against pick. You see the last rock giving way.</p>
        <p><b>Evidence.</b> The tunnel is real and can still be walked. Its course is traced from the survey of Warren and Conder (1884). It is about 533 m long and about 0.6 m wide. Near the meeting point it winds, and some cuts lead nowhere, as the crews corrected their line.</p>
        <p><b>Debated.</b> How the crews found each other: by sound from the surface, by voices and blows through the rock, or by following a natural crack. The usual date is the reign of Hezekiah. Reich and Shukron argue for some decades earlier.</p>
        <p><b>Conjecture.</b> The number of workers, their dress, tools, lamps and baskets, the exact place and shape of the last hole, and the depth of the false cuts.</p>
        <p><b>From above.</b> Only the southeastern hill is drawn. The temple, the palace and the western quarter are left out. The houses are invented and the line of the wall is approximate. The glowing line shows the two crews setting out, meeting, and the water running. The surface view is not a survey.</p>` },
    { id: 'today', name: 'Today', when: 'a walk through the water', terrain: 'hezekiah/terrain.json', finds,
      model: async ground => (await import('./today.js')).build({ ground }),
      caption: { from: 34, to: 1e9, title: 'Hezekiah’s Tunnel today', sub: 'City of David, Jerusalem · Choose what glows, or hold the arrows to walk' },
      about: `<p><b>What you see.</b> The tunnel as visitors walk it, with water still running from the Gihon Spring to Siloam. It is modelled by hand from the 1884 survey, published dimensions and visitors’ photographs. It is not a scan: the bends are good to a few metres, and the surface of the rock is imitated.</p>
        <p><b>The inscription.</b> It is shown where it was found in 1880, about 6 m in from the Siloam end, on the eastern wall. Its height on the wall is raised for viewing, and the passage is slightly widened there. The original was cut out in 1890 and is now in Istanbul.</p>
        <p><b>The pick marks</b> slant one way in the northern half and the other way in the southern half, because the crews worked toward each other. The strokes here are imitated, not recorded.</p>
        <p><b>From above.</b> The blue line is the tunnel’s course under the modern neighbourhood. Buildings have their true footprints, but their heights are guessed.</p>` },
  ],
  keys: [
    { t: 0,  lon: 34.8,   lat: 31.9,    h: 0,   dist: 8.0e6, heading: 0,   pitch: 90 },
    { t: 6,  lon: 35.15,  lat: 31.85,   h: 0,   dist: 7.0e5, heading: 2,   pitch: 86 },
    { t: 13, lon: 35.21,  lat: 31.78,   h: 600, dist: 4.5e4, heading: 330, pitch: 36 },
    { t: 19, lon: 35.232, lat: 31.773,  h: 680, dist: 9000,  heading: 318, pitch: 24 },
    { t: 27, lon: 35.2356,lat: 31.7724, h: 665, dist: 1500,  heading: 328, pitch: 30 },
    { t: 34, lon: 35.2357,lat: 31.7722, h: 662, dist: 720,   heading: 340, pitch: 38 },
    { t: 41, lon: 35.2357,lat: 31.7721, h: 660, dist: 590,   heading: 350, pitch: 40 },
  ],
  landing: 5,
  labels: [
    { text: 'Mediterranean Sea', lon: 32.8, lat: 33.2, h: 0, min: 6e5, max: 5e6 },
    { text: 'Egypt', lon: 30.6, lat: 28.6, h: 0, min: 9e5, max: 5e6 },
    { text: 'Assyria', lon: 43.15, lat: 36.36, h: 0, min: 1.1e6, max: 5e6 },
    { text: 'Dead Sea', lon: 35.49, lat: 31.55, h: -400, min: 2e4, max: 9e5 },
    { text: 'Lachish', lon: 34.8487, lat: 31.565, h: 250, min: 4e4, max: 4e5 },
    { text: 'Bethlehem', lon: 35.20, lat: 31.704, h: 770, min: 1e4, max: 1.2e5 },
    { text: 'Mount of Olives', lon: 35.2435, lat: 31.7782, h: 805, min: 1200, max: 2.5e4 },
    { text: 'Jerusalem', lon: 35.2358, lat: 31.7722, h: 690, min: 2500, max: 6e5, site: true },
    { text: 'Gihon Spring', lon: 35.23683, lat: 31.773235, h: 655, min: 250, max: 2200 },
    { text: 'Pool of Siloam', lon: 35.2346, lat: 31.77085, h: 645, min: 250, max: 2200 },
  ],
  captions: [
    { from: 14, to: 24, title: 'Jerusalem', sub: 'Its main spring, the Gihon, lay low on the eastern slope' },
    { from: 26, to: 33.5, title: 'The City of David', sub: 'The line shows the tunnel’s course, deep under the ridge' },
  ],
};
