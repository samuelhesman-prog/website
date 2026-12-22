// Finds shown in the present-day view of Lachish. Each needs a date, a verse, and at least one peer-reviewed article reporting it as found here.
const ussishkin = { text: 'D. Ussishkin, “Sennacherib’s Campaign in Judah: The Conquest of Lachish,” Journal for Semitics 24/2 (2015), 719–758', url: 'https://doi.org/10.25159/1013-8471/3477' };
const garfinkel = { text: 'Y. Garfinkel, J. W. Carroll, M. Pytlik and M. Mumcuoglu, “Constructing the Assyrian Siege Ramp at Lachish,” Oxford Journal of Archaeology 40/4 (2021), 417–439', url: 'https://doi.org/10.1111/ojoa.12231' };
const vaknin = { text: 'Y. Vaknin and others, “Archaeomagnetic Dating of the Outer Revetment Wall at Tel Lachish,” Tel Aviv (2024)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11090153/' };
export default {
  arrowheads: {
    object: 'arrowheads', short: 'the arrowheads', title: 'Arrowheads of the Siege', date: '701 BCE', verse: '2 Kings 18:13–14',
    meta: 'Iron · Southwest corner, Tel Lachish',
    facts: [
      ['Why they matter', 'Excavators counted 859 arrowheads in this one corner, where the Assyrian ramp met the wall. Few ancient battles have left so dense a trace.'],
      ['Who shot them', 'Mostly, it seems, Assyrian archers aiming at the defenders on top of the wall. Many lay in burnt brick debris in front of it.'],
      ['Bent by the blow', 'Many are bent, a sign that they struck the wall hard. Almost all are iron. A few are bronze or carved bone, and some kept the ashes of their wooden shafts.'],
      ['The biblical link', 'Kings reports that Sennacherib took the fortified cities of Judah, and places him at Lachish when Hezekiah sent word to him. Sennacherib’s own palace reliefs, now in the British Museum, show the siege.'],
      ['About this model', 'A reconstruction guided by photographs of arrowheads from Lachish. It does not copy five particular pieces.'],
    ],
    essays: [{ ...ussishkin, note: 'By the site’s excavator. Free to read.' }, { ...vaknin, note: 'Peer-reviewed and free to read. Gives the count of 859.' }],
    credit: 'Model made for this site. Findspots after Ussishkin and Gottlieb.',
  },
  chain: {
    object: 'chain', short: 'the iron chain', title: 'The Iron Chain', date: '701 BCE', verse: '2 Chronicles 32:9',
    meta: 'Iron, 37 cm along its links · In front of the outer revetment, Tel Lachish',
    facts: [
      ['What it is', 'Four long, narrow iron links, found in burnt brick debris in front of the outer revetment, where the ramp met the wall.'],
      ['What it was for', 'Its excavator, David Ussishkin, suggests a defender’s trick: lower the chain below the battering ram, catch its shaft, and haul it upward. Others think that chains held the ram itself.'],
      ['A picture to compare', 'An older Assyrian relief shows defenders catching a ram with a chain in just this way.'],
      ['The biblical link', 'Chronicles describes Sennacherib himself at Lachish with his forces while his servants went to Jerusalem.'],
      ['About this model', 'A reconstruction. The length and number of links are published, and its hooked shape, rusted solid, follows the excavation photograph. The thickness, back and colour are illustrative.'],
    ],
    essays: [{ ...ussishkin, note: 'Describes the chain and explains the theory. Free to read.' }, { ...garfinkel, note: 'On how the ramp was built. The publisher may ask for access.' }],
    credit: 'Model made for this site from the published description.',
  },
  slingstones: {
    object: 'slingstones', short: 'the sling stones', title: 'Sling Stones', date: '701 BCE', verse: '2 Chronicles 26:14',
    meta: 'Limestone and flint · Tel Lachish',
    facts: [
      ['What they are', 'Round balls of limestone or flint, shaped like tennis balls. Each weighs about 250 grams or more.'],
      ['Who threw them', 'Both sides. The Assyrian reliefs of Lachish show slingers among the attackers, and defenders hurling stones from the walls.'],
      ['The biblical link', 'Chronicles lists sling stones among the arms that King Uzziah had issued to Judah’s army, two generations before this siege.'],
      ['About this model', 'A reconstruction guided by photographs of sling stones from Lachish in museum displays.'],
    ],
    essays: [{ ...ussishkin, note: 'By the site’s excavator. Free to read.' }, { ...garfinkel, note: 'Lists sling stones among the finds at the top of the ramp.' }],
    credit: 'Model made for this site. Weight and shape after Ussishkin.',
  },
};
