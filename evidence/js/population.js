// How many people may have lived in each city at the time its find dates to. Every figure is a modern estimate; the About panel shows this text.
const how = 'Ancient cities left no census for this. Scholars usually multiply the built-up area by a guessed number of people per hectare.';
const P = {
  'tel-dan': `<b>About 3,000 people</b> in the 9th century BCE, the age of the stele. William Dever’s estimate for the 9th and 8th centuries. ${how}`,
  jericho: `<b>Perhaps 1,000 people</b> about 1600 BCE. We found no agreed published figure, so this is our own sum: a mound of about 4 hectares, at the 200 to 250 people per hectare often used for this region. The true number could be half or double.`,
  lachish: `<b>Perhaps 1,600 to 2,000 people</b> in 701 BCE. This is our own sum: about 8 hectares within the walls, at the 200 to 250 people per hectare often used for this region. Refugees and soldiers would have swelled it during the siege.`,
  hezekiah: `<b>About 8,000 people</b> in Jerusalem about 700 BCE, in Hillel Geva’s low estimate. Magen Broshi’s older estimate was about 25,000. They disagree about how much of the walled city was filled with houses, and how densely.`,
  nineveh: `<b>About 100,000 people</b> under Sennacherib, in Mario Liverani’s estimate (2013), within walls enclosing some 7 square kilometres. Others go lower or higher. The book of Jonah gives 120,000 (Jonah 4:11).`,
  delphi: `<b>Perhaps 5,000 people or fewer</b> in 52 CE. The nearest estimate is for the early 4th century BCE: about 1,000 citizens, and perhaps 5,000 people with foreigners and slaves. We found no figure for Paul’s time, but Claudius’s letter itself says the town was short of citizens.`,
  corinth: `<b>About 80,000 people</b> in the city in the 1st century CE, with some 20,000 more in the country around, in Donald Engels’s much-quoted estimate. It is only a guess: a later study of the methods found that they allow anything from 12,000 to 110,000.`,
  gath: `<b>Perhaps 10,000 people</b> in the 9th century BCE, when Gath was one of the largest cities in the land. A published estimate gives 10,000 to 12,500, for a city of roughly 45 to 50 hectares. The sherd may be a little older than that. ${how}`,
  caesarea: `<b>No reliable figure</b> for Pilate’s time. The number often repeated, 125,000 within 3.7 square kilometres, comes from general histories, and we found no study behind it. It is probably too high for a city then only about 40 years old. ${how}`,
  caiaphas: `<b>At most about 20,000 people</b> in Jerusalem before 70 CE, in Hillel Geva’s low estimate. Magen Broshi’s was about 80,000. Both start from the size of the walled city and a guess at how many people lived on each acre.`,
  qumran: `<b>No agreed figure</b>. Between about 100 and 200 people is often repeated, and some scholars argue for far fewer, because the ruins have few rooms to sleep in. We could not trace these numbers to a study we were able to read, so take them as rough guesses.`,
};
/** the About text with the population set in after its opening paragraph */
export function withPeople(def, about) { const p = P[def.id]; if (!p) return about; const i = about.indexOf('<p>', about.indexOf('</p>')), t = `<p><b>How many people?</b> ${p}</p>`; return i < 0 ? about + t : about.slice(0, i) + t + about.slice(i); }
