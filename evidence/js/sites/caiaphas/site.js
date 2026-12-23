// Everything specific to the Caiaphas tomb, on the ridge south of the Old City of Jerusalem. Only today is shown.
import finds from './finds.js';
export default {
  id: 'caiaphas', name: 'Caiaphas Tomb', kind: 'The high priest’s family grave', lon: 35.22861, lat: 31.75861, tag: [-46, 12],
  eras: [
    { id: 'today', name: 'Today', when: 'the tomb in the Peace Forest', terrain: 'caiaphas/terrain.json', finds, model: async ground => (await import('./today.js')).build({ ground }),
      caption: { from: 38, to: 1e9, title: 'The Caiaphas tomb', sub: 'Jerusalem · A family grave in the rock south of the city' },
      about: `<p><b>The place.</b> A family tomb cut into soft limestone, on a slope about two kilometers south of the Temple Mount. In the time of Jesus the hills around Jerusalem were full of such tombs. Builders broke into this one by accident in 1990.</p>
        <p><b>Evidence.</b> The ossuary is shown in photographs. The tomb had four burial slots, each about 1.8 meters deep and 45 centimeters wide and high. About a dozen bone boxes lay in it, most of them moved or broken by robbers. Woods, roads and paths come from a modern map.</p>
        <p><b>Debated.</b> Whether this is the family of the high priest Caiaphas. Most scholars accept it as likely. Some doubt the reading of the name.</p>
        <p><b>Conjecture.</b> We could not read the full excavation report. The size of the room, the pit in its floor, the walls the slots open from, the door and the court outside follow other Jerusalem tombs of the same type, not a plan of this one. The other boxes are shown plain. The ossuary stands on a bench so that you can see it. It was found in one of the slots and is now in a museum.</p>
        <p><b>Left out.</b> The houses nearby, and the present state of the tomb, which we could not confirm.</p>
        <p><b>Sources.</b> Woods, roads and paths © OpenStreetMap contributors (ODbL). For the tomb, see the links under Facts.</p>` },
  ],
  keys: [
    { t: 0, lon: 35.2, lat: 31.5, h: 0, dist: 8.0e6, heading: 0, pitch: 90 }, { t: 7, lon: 35.24, lat: 31.74, h: 700, dist: 5.0e5, heading: 3, pitch: 86 }, { t: 15, lon: 35.234, lat: 31.764, h: 730, dist: 1.5e4, heading: 14, pitch: 42 },
    { t: 23, lon: 35.2315, lat: 31.7635, h: 720, dist: 3000, heading: -12, pitch: 26 }, { t: 30, lon: 35.2290, lat: 31.7588, h: 728, dist: 520, heading: -52, pitch: 28 }, { t: 37, lon: 35.22868, lat: 31.75858, h: 727, dist: 95, heading: -72, pitch: 26 },
  ],
  landing: 5, labels: [
    { text: 'Mediterranean Sea', lon: 33.2, lat: 32.6, h: 0, min: 3e5, max: 5e6 }, { text: 'Dead Sea', lon: 35.48, lat: 31.55, h: -430, min: 3e4, max: 8e5 }, { text: 'Jericho', lon: 35.444, lat: 31.871, h: -250, min: 2.5e4, max: 6e5, rank: 2 }, { text: 'Bethlehem', lon: 35.207, lat: 31.704, h: 770, min: 5e3, max: 2.5e5, rank: 2 },
    { text: 'Jerusalem', lon: 35.2300, lat: 31.7780, h: 760, min: 1.6e4, max: 7e6, rank: 1 }, { text: 'Temple Mount', lon: 35.2354, lat: 31.7780, h: 745, min: 900, max: 1.6e4, rank: 1 }, { text: 'City of David', lon: 35.2358, lat: 31.7728, h: 690, min: 900, max: 7000, rank: 2 }, { text: 'Mount of Olives', lon: 35.2445, lat: 31.7785, h: 810, min: 900, max: 9000, rank: 2 },
    { text: 'Hinnom Valley', lon: 35.2300, lat: 31.7683, h: 660, min: 700, max: 5000, rank: 2 }, { text: 'Caiaphas tomb', lon: 35.22861, lat: 31.75861, h: 735, min: 120, max: 1.6e4, site: true },
  ],
  captions: [{ from: 16, to: 24, title: 'Jerusalem', sub: 'Here the high priest Caiaphas questioned Jesus' }, { from: 26, to: 36, title: 'A tomb south of the city', sub: 'Found by accident in 1990' }],
};
