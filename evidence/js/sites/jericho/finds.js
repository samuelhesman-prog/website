// Finds shown in the present-day view of Jericho. Each needs a date, a verse, and at least one peer-reviewed article reporting it as found here.
const kennedy = { text: 'T. Kennedy, “The Bronze Age Destruction of Jericho, Archaeology, and the Book of Joshua,” Religions 14/6 (2023), 796', url: 'https://www.mdpi.com/2077-1444/14/6/796' };
const bruins = { text: 'H. J. Bruins and J. van der Plicht, “Tell es-Sultan (Jericho): Radiocarbon Results of Short-Lived Cereal and Multiyear Charcoal Samples from the End of the Middle Bronze Age,” Radiocarbon 37/2 (1995), 213–220', url: 'https://repository.arizona.edu/handle/10150/653465' };
const date = ['The debated date', 'Kathleen Kenyon, the Italian-Palestinian expedition and the radiocarbon dates place this destruction in the 16th century BCE or slightly earlier. Kennedy argues from pottery and scarabs for about 1400 BCE, nearer the date many conservative scholars give Joshua.'];
export default {
  bricks: {
    object: 'bricks', short: 'the fallen bricks', title: 'Bricks of the Fallen Wall', date: 'Wall of about 1650–1550 BCE', verse: 'Joshua 6:20',
    meta: 'Mudbrick · Outside the stone revetment, Tell es-Sultan',
    facts: [
      ['Which way did it fall?', 'Outward. Excavators found red mudbricks heaped at the outer foot of the stone retaining wall. They came from the mudbrick wall that stood above it. The heap lay around most of the city, and formed a slope up against the stonework.'],
      ['The biblical link', 'Joshua describes the wall falling and the attackers going up into the city. Kennedy argues that the heap of bricks would have made just such a ramp.'],
      ['What brought it down', 'The excavators suggested an earthquake. Others, among them Lorenzo Nigro, attribute the city’s end to an enemy attack. The evidence does not settle the matter.'],
      ['And the fire?', 'The wall fell first and the fire followed. The burning is recorded inside the city: blackened walls and floors, fallen timbers and burnt debris. The bricks shown here are therefore red, not charred.'],
      date,
      ['About this model', 'A reconstruction, not a scan. Brick size, breakage and arrangement are illustrative. The best published section of the fallen bricks comes from Trench I, on the west side of the mound.'],
    ],
    essays: [{ ...kennedy, note: 'Peer-reviewed and free to read. Collects the excavators’ reports of the collapse, with a section drawing.' }],
    credit: 'Model made for this site from published descriptions and the Trench I section.',
  },
  grain: {
    object: 'grain', short: 'the burnt grain', title: 'Jar of Burnt Grain', date: 'About 1550 BCE', verse: 'Joshua 6:24',
    meta: 'Charred barley in a clay storage jar · Destruction layer, Tell es-Sultan',
    facts: [
      ['Why it matters', 'Many storage jars full of barley burned along with the city. Grain was valuable, yet nobody had eaten it or carried it away.'],
      ['A short siege', 'A long siege would have emptied the jars. Full ones suggest that the city fell quickly, and soon after the spring harvest.'],
      ['The biblical link', 'Joshua places the crossing of the Jordan at harvest time (3:15), the siege at seven days, and says the city was burned with what was in it, apart from metals set aside.'],
      ['How it is dated', 'Six samples of charred cereal from the destruction were radiocarbon dated. The results point to the late 17th or 16th century BCE. Grain lives a single season, so it dates the event more closely than old timber can.'],
      date,
      ['About this model', 'A reconstruction guided by John Garstang’s photograph of the jars in the ground. The jar’s exact shape and breakage are illustrative.'],
    ],
    essays: [{ ...bruins, note: 'The radiocarbon study of the grain itself.' }, { ...kennedy, note: 'On the jars, the harvest and the length of the siege. Free to read.' }],
    credit: 'Model made for this site from published photographs and descriptions.',
  },
  scarab: {
    object: 'scarab', underside: true, short: 'the scarab', title: 'The “Ruha” Scarab', date: 'About 1800 BCE', verse: 'Joshua 2:3',
    meta: 'Egyptian scarab, no. TS.99.G.500 · Tomb D.641, beneath the palace on Spring Hill',
    facts: [
      ['Why it matters', 'Its hieroglyphs have been read as naming an “Administrator of Jericho”, with the city written <b>Ruha</b>. If that is right, it is the city’s own Canaanite name, close to the biblical <i>Yericho</i> and the modern Arabic <i>Ariha</i>.'],
      ['What it says', 'The underside shows a crouching lion and the sun rising over a hill. The excavator reads these as <i>rw</i> and <i>ha</i>, together <b>Ruha</b>. Two more signs, <i>adj</i> and <i>mer</i>, give a well-known Egyptian title, “administrator of canals”.'],
      ['Who wore it', 'A girl of about nine or ten, buried with an adult woman in a mudbrick tomb set between the foundation walls of the palace. This scarab lay on her chest. A second one was set in her bronze ring.'],
      ['What is uncertain', 'The excavator, Lorenzo Nigro, calls it a possible identification. Kennedy likewise says that the name “may” be attested, and links it to a Semitic word for the moon.'],
      ['The biblical link', 'The scarab does not mention any biblical event. Its interest is the name, and the picture of a city with its own ruler, such as the king of Jericho in Joshua 2.'],
      ['About this model', 'A reconstruction, not a scan. The signs were redrawn for this site from the excavators’ published photograph and drawing, and the size is scaled from the same figure. For exact study, use the original: figure 20 in Nigro’s article. Fine details of the back are illustrative.'],
    ],
    essays: [
      { text: 'L. Nigro, “Tell es-Sultan 2015: A Pilot Project for Archaeology in Palestine,” Near Eastern Archaeology 79/1 (2016), 4–17', url: 'https://iris.uniroma1.it/bitstream/11573/896220/1/Nigro_Tell-es-Sultan_2016.pdf', note: 'The excavator’s report, with a photograph and drawing of the inscription (figure 20). Free to read (PDF).' },
      { text: 'P. Bohström, “5,000-Year-Old Cosmetics, Jewelry Show Rise of Ancient Jericho,” National Geographic, 19 December 2017', url: 'https://www.nationalgeographic.com/news/2017/12/jericho-ancient-archaeology-egypt-bible/', note: 'A news report, not peer-reviewed. The excavator explains each sign and describes the burial.' },
      { ...kennedy, note: 'Mentions the scarab and the reading of the name. Free to read.' }],
    credit: 'Model made for this site. Inscription redrawn after Nigro 2016, fig. 20. Tomb and date after Nigro and the site signboard.',
  },
};
