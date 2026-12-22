// Everything specific to Nineveh: the Lachish room in Sennacherib's palace.
import finds from './finds.js';
export default {
  id: 'nineveh', name: 'Nineveh', kind: 'Sennacherib’s palace, about 700 BCE, and today', lon: 43.15123, lat: 36.35706, tag: [16, -76],
  eras: [
    { id: 'then', name: 'Then', when: 'about 700–690 BCE', terrain: 'nineveh/terrain-then.json',
      overviews: [{ name: 'The whole city', lon: 43.1590, lat: 36.3585, h: 238, dist: 4300, heading: 14, pitch: 40 }],
      model: async ground => (await import('./then.js')).build({ ground }),
      caption: { from: 35, to: 1e9, title: 'The Lachish room', sub: 'About 700–690 BCE · Reconstruction around the real reliefs' },
      about: `<p><b>The moment.</b> Sennacherib called this his Palace without Rival. Deep inside it, one room was lined with a single story: the capture of Lachish in Judah in 701 BCE. Carvers are finishing the last wall by lamplight.</p>
        <p><b>Evidence.</b> The reliefs are the real ones, from photographs of the slabs in the British Museum. The room’s size, its place, the line of three doorways leading to it, and the order of the scenes follow Layard’s plan and notes. You enter facing the siege, and the king sits on the right.</p>
        <p><b>Debated.</b> Whether the reliefs were painted all over, in part, or hardly at all. They are left plain here. Layard called the beasts in the last doorway bulls. John Russell’s study of his notes shows that they were lions.</p>
        <p><b>Not known.</b> The south wall, on your left, was never drawn, so it is shown unfinished. That is our solution, not a finding. Slabs that are lost or broken at the top are filled with plain stone.</p>
        <p><b>Conjecture.</b> The bulls and lions are modelled for this site after Assyrian examples. Ceilings, painted borders, floors, lamps, dress and people are imagined.</p>
        <p><b>The palace from above: evidence.</b> The courts, halls and entrances in the west half follow Layard’s 1853 plan. <a href="https://oracc.museum.upenn.edu/rinap/rinap3/rinap31introduction/buildingactivitiesatnineveh/index.html" target="_blank" rel="noopener">Sennacherib’s own texts</a> describe walls banded with glazed brick, colossal bulls, columns on bronze lions, and a palace of about 503 by 242 m. A carved slab from Nineveh (British Museum 124938) shows the same picture: rows of battlements, and columns standing on lions.</p>
        <p><b>The city: evidence.</b> The inner wall was mud brick, about 15 m thick and close to 25 m high. A low stone wall ran in front of it, with a ditch some 80 m out. The gates in the north and east, the Royal Road, the plaza, large houses near the Mashki Gate, a crafts quarter in the northwest and open ground in the northeast come from excavation and survey. They are gathered in <a href="https://scholarlypublications.universiteitleiden.nl/handle/1887/138401" target="_blank" rel="noopener">Aris Politopoulos’s study of Assyria’s capitals</a>. The Ishtar and Nabu temples are where they were dug.</p>
        <p><b>The city: debated.</b> The names and places of several gates. Where the Tigris ran. Whether the ditch held water. Where the ziggurat stood, since its remains are not securely identified.</p>
        <p><b>The city: conjecture.</b> Every single house, garden, tree, boat and person. All streets south of the Khosr. The palace’s east court beyond the throne-room front, and its northwest living quarters. The ziggurat’s size and painted stages, which borrow from Khorsabad. The older palace in the north and the arsenal on Nebi Yunus. All building heights except the city wall’s. Places are good to about 50 m.</p>` },
    { id: 'today', name: 'Today', when: 'Kuyunjik, in Mosul', terrain: 'nineveh/terrain.json', finds, model: async ground => (await import('./today.js')).build({ ground }),
      caption: { from: 35, to: 1e9, title: 'Kuyunjik today', sub: 'Mosul, Iraq · Choose what glows to look closer' },
      about: `<p><b>What you see.</b> The mound of Kuyunjik, inside modern Mosul, in spring. The room is shown as an open pit with stumps of its wall slabs. This is an aid to the eye: Layard reached it by tunnels, and it does not look like this now. The place is good to perhaps 20 m.</p>
        <p><b>The finds</b> are not here. The king’s slab is in London. The prism is in Chicago, and where it was dug up is unknown. They are set in the room because their story belongs to it.</p>
        <p><b>Damage and repair.</b> In 2016 the so-called Islamic State destroyed parts of Nineveh’s walls and gates. In 2022 an Iraqi and American team restoring the Mashki Gate <a href="https://www.penn.museum/about/press-room/press-releases/preserving-assyria" target="_blank" rel="noopener">uncovered carved slabs from Sennacherib’s time</a>, reused in the gate.</p>
        <p><b>Conjecture.</b> The pit’s shape, the broken slabs, the grass and the flowers are modelled by hand.</p>` },
  ],
  keys: [
    { t: 0,  lon: 38.5,   lat: 34.2,   h: 0,   dist: 8.0e6, heading: 0,   pitch: 90 },
    { t: 6,  lon: 42.6,   lat: 36.1,   h: 0,   dist: 9.0e5, heading: 4,   pitch: 84 },
    { t: 13, lon: 43.10,  lat: 36.34,  h: 250, dist: 7.0e4, heading: 30,  pitch: 40 },
    { t: 20, lon: 43.155, lat: 36.355, h: 235, dist: 9500,  heading: 38,  pitch: 27 },
    { t: 28, lon: 43.153, lat: 36.358, h: 240, dist: 2300,  heading: 20,  pitch: 30 },
    { t: 35, lon: 43.1516,lat: 36.3572,h: 240, dist: 620,   heading: 5,   pitch: 34 },
    { t: 42, lon: 43.1513,lat: 36.3571,h: 240, dist: 300,   heading: 352, pitch: 38 },
  ],
  landing: 5,
  labels: [
    { text: 'Mediterranean Sea', lon: 33.5, lat: 34.0, h: 0, min: 6e5, max: 6e6 }, { text: 'Persian Gulf', lon: 50.5, lat: 27.8, h: 0, min: 9e5, max: 6e6 }, { text: 'Jerusalem', lon: 35.2358, lat: 31.7722, h: 690, min: 5e5, max: 6e6 }, { text: 'Babylon', lon: 44.42, lat: 32.54, h: 30, min: 5e5, max: 4e6 },
    { text: 'Nergal Gate', lon: 43.14920, lat: 36.37201, h: 266, min: 800, max: 9000, era: 'then' }, { text: 'Adad Gate', lon: 43.15578, lat: 36.37533, h: 266, min: 900, max: 9000, era: 'then' }, { text: 'Mashki Gate', lon: 43.14737, lat: 36.36313, h: 266, min: 700, max: 7000, era: 'then' }, { text: 'Shamash Gate', lon: 43.17564, lat: 36.35008, h: 266, min: 1100, max: 9000, era: 'then' }, { text: 'Royal Road', lon: 43.15134, lat: 36.36920, h: 242, min: 700, max: 4500, era: 'then' }, { text: 'Temple of Ishtar', lon: 43.15278, lat: 36.35967, h: 252, min: 260, max: 1900, era: 'then' }, { text: 'Temple of Nabu', lon: 43.15197, lat: 36.36041, h: 250, min: 260, max: 1500, era: 'then' }, { text: 'Ziggurat', lon: 43.15197, lat: 36.35891, h: 278, min: 260, max: 1500, era: 'then' }, { text: 'Khosr', lon: 43.16005, lat: 36.35841, h: 240, min: 900, max: 8000, era: 'then' }, { text: 'Arsenal (Nebi Yunus)', lon: 43.16095, lat: 36.34825, h: 254, min: 1000, max: 9000, era: 'then' }, 
    { text: 'Nineveh', lon: 43.158, lat: 36.360, h: 260, min: 5000, max: 6e6, site: true }, { text: 'Tigris', lon: 43.1455, lat: 36.3555, h: 215, min: 3500, max: 6e4, era: 'then' }, { text: 'Tigris', lon: 43.133, lat: 36.357, h: 215, min: 3500, max: 6e4, era: 'today' }, { text: 'Kuyunjik', lon: 43.1532, lat: 36.3603, h: 262, min: 900, max: 7000, era: 'today' }, { text: 'Kuyunjik, the citadel', lon: 43.1532, lat: 36.3603, h: 262, min: 1900, max: 7000, era: 'then' }, { text: 'Sennacherib’s palace', lon: 43.1512, lat: 36.3571, h: 262, min: 260, max: 3500 },
  ],
  captions: [ { from: 14, to: 25, title: 'Nineveh', sub: 'Capital of Assyria under Sennacherib, on the east bank of the Tigris' }, { from: 27, to: 34.5, title: 'The citadel', sub: 'The palace stood on the southwest side of the mound of Kuyunjik' } ],
};
