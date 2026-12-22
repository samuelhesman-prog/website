// The inscription. {…} marks letters that survive on the stone; everything outside braces is restored by Biran and Naveh (1995).
export default {
  title: 'The Tel Dan Stele',
  short: 'the stele', verse: '2 Kings 8:28',
  date: '9th century BCE',
  meta: 'Basalt · Old Aramaic · Israel Museum, Jerusalem',
  bin: 'tel-dan/stele.bin', json: 'tel-dan/stele.json', img: 'tel-dan/stele.jpg', buttons: ['text', 'house', 'sharp', 'join'],
  // consonants, right to left; dots are the word dividers cut in the stone
  lines: [
    ['[א]{מר·ע}[…]{וגזר}[…]', '[…] and cut […]'],
    ['[…]{·אבי·יסק}[·עלוה·בה]{תלחמה·בא}[…]', '[…] my father went up [against him when he] fought at […]'],
    ['{וישכב·אבי·יהך·אל}[·אבהו]{ה·ויעל·מלכי}[·יש]', 'and my father lay down; he went to his [fathers]. And the king of I[s-]'],
    ['{ראל·קדם·בארק·אבי}[·ו]{המלך·הדד}[·]{א}[יתי]', 'rael had earlier entered my father’s land. [And] Hadad made me king,'],
    ['{אנה·ויהך·הדד·קדמי}[·ו]{אפק·מן·שבע}[ת…]', 'and Hadad went before me, [and] I went out from the seven […]'],
    ['{י·מלכי·ואקתל·מל}[כן·שב]{ען·אסרי·א}[לפי·ר]', 'of my kingdom, and I killed [seve]nty ki[ngs], who harnessed th[ousands of cha-]'],
    ['{כב·ואלפי·פרש·}[קתלת·אית·יהו]{רם·בר·}[אחאב·]', 'riots and thousands of horsemen. [I killed Jeho]ram son of [Ahab],'],
    ['{מלך·ישראל·וקתל}[ת·אית·אחז]{יהו·בר}[·יהורם·מל]', 'king of Israel, and [I] killed [Ahaz]iahu son of [Jehoram, kin-]'],
    ['{ך·ביתדוד·ואשם·}[אית·קרית·הם·חרבת·ואהפך·א]', 'g of the House of David. And I made [their towns ruins and turned]'],
    ['{ית·ארק·הם·ל}[ישמן…]', 'their land into [desolation …]'],
    ['{אחרן·ולה}[… ויהוא·מ]', 'other […] [and Jehu ru-]'],
    ['{לך·על·יש}[ראל… ואשם·]', 'led over Is[rael … and I laid]'],
    ['{מצר·ע}[ל…]', 'siege against […]'],
  ],
  facts: [
    ['Why it matters', 'Line 9 has the letters <b>ביתדוד</b>, read by most scholars as “House of David”. If so, it is the earliest known mention of David’s dynasty outside the Bible.'],
    ['Who speaks', 'A king of Aram boasting of victories over Israel and Judah. Most scholars identify him as Hazael of Damascus; others have proposed Ben-Hadad III or, from a different reading, Jehu of Israel.'],
    ['The biblical link', '“He” in this verse is Ahaziah, king of Judah. Syria is the Aram of the inscription. The stele appears to name the same two kings, from the other side. The Bible credits their deaths to Jehu (2 Kings 9), while here the Aramean king claims them.'],
    ['Script and language', 'Old Aramaic, written right to left in the letters shared by Phoenician, Aramaic and early Hebrew scribes. Dots separate the words.'],
    ['How it was found', 'The stele had been broken up and reused as building stone. Fragment A was found in July 1993, and the two smaller pieces, B1 and B2, in June 1994.'],
    ['What is debated', 'There is no word divider between <i>byt</i> and <i>dwd</i>, so a minority read a place name or something else. How the B fragments sit beside A is also disputed. This display follows Biran and Naveh.'],
    ['About this model', 'The writing is a photograph of the original stone, not a redrawing. The thickness, sides and back are estimated, because the photograph does not show them. Scale is set from a published height of 32 cm. “Sharpen” changes contrast only.'],
  ],
  // every artifact needs at least one scholarly article
  essays: [{ text: 'A. Biran and J. Naveh, “The Tel Dan Inscription: A New Fragment,” Israel Exploration Journal 45 (1995), 1–18', url: 'https://www.jstor.org/stable/27926361', note: 'The excavators’ publication of the full text. JSTOR may ask you to sign in.' }],
  credit: 'Photograph: Gary Todd, CC0, via Wikimedia Commons. Text and restorations: Biran and Naveh (1995).',
};
