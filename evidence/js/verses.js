// The Bible verses shown with each find, from the English Standard Version (wording supplied from Logos, 2025 text).
// If a line is left empty (''), the page shows the reference and a link only.
export const verses = {
  // Jericho
  'Joshua 6:20': 'So the people shouted, and the trumpets were blown. As soon as the people heard the sound of the trumpet, the people shouted a great shout, and the wall fell down flat, so that the people went up into the city, every man straight before him, and they captured the city.',
  'Joshua 6:24': 'And they burned the city with fire, and everything in it. Only the silver and gold, and the vessels of bronze and of iron, they put into the treasury of the house of the LORD.',
  'Joshua 2:3': 'Then the king of Jericho sent to Rahab, saying, “Bring out the men who have come to you, who entered your house, for they have come to search out all the land.”',
  // Lachish
  '2 Kings 18:13–14': 'In the fourteenth year of King Hezekiah, Sennacherib king of Assyria came up against all the fortified cities of Judah and took them. And Hezekiah king of Judah sent to the king of Assyria at Lachish, saying, “I have done wrong; withdraw from me. Whatever you impose on me I will bear.” And the king of Assyria required of Hezekiah king of Judah three hundred talents of silver and thirty talents of gold.',
  '2 Chronicles 32:9': 'After this, Sennacherib king of Assyria, who was besieging Lachish with all his forces, sent his servants to Jerusalem to Hezekiah king of Judah and to all the people of Judah who were in Jerusalem, saying,',
  '2 Chronicles 26:14': 'And Uzziah prepared for all the army shields, spears, helmets, coats of mail, bows, and stones for slinging.',
  // Hezekiah's Tunnel
  '2 Kings 20:20': 'The rest of the deeds of Hezekiah and all his might and how he made the pool and the conduit and brought water into the city, are they not written in the Book of the Chronicles of the Kings of Judah?',
  // Delphi
  'Acts 18:12': 'But when Gallio was proconsul of Achaia, the Jews made a united attack on Paul and brought him before the tribunal,',
  // Corinth
  'Romans 16:23': 'Gaius, who is host to me and to the whole church, greets you. Erastus, the city treasurer, and our brother Quartus, greet you.',
  'Acts 18:12–17': 'But when Gallio was proconsul of Achaia, the Jews made a united attack on Paul and brought him before the tribunal, saying, “This man is persuading people to worship God contrary to the law.” But when Paul was about to open his mouth, Gallio said to the Jews, “If it were a matter of wrongdoing or vicious crime, O Jews, I would have reason to accept your complaint. But since it is a matter of questions about words and names and your own law, see to it yourselves. I refuse to be a judge of these things.” And he drove them from the tribunal. And they all seized Sosthenes, the ruler of the synagogue, and beat him in front of the tribunal. But Gallio paid no attention to any of this.',
  // Gath
  '1 Samuel 17:4': 'And there came out from the camp of the Philistines a champion named Goliath of Gath, whose height was six cubits and a span.',
  // Caesarea
  'Luke 3:1': 'In the fifteenth year of the reign of Tiberius Caesar, Pontius Pilate being governor of Judea, and Herod being tetrarch of Galilee, and his brother Philip tetrarch of the region of Ituraea and Trachonitis, and Lysanias tetrarch of Abilene,',
  // Qumran
  'Isaiah 40:8': 'The grass withers, the flower fades, but the word of our God will stand forever.',
  'Isaiah 53:5': 'But he was pierced for our transgressions; he was crushed for our iniquities; upon him was the chastisement that brought us peace, and with his wounds we are healed.',
  'Psalm 145:13': 'Your kingdom is an everlasting kingdom, and your dominion endures throughout all generations. [The LORD is faithful in all his words and kind in all his works.]',
  'Habakkuk 2:4': 'Behold, his soul is puffed up; it is not upright within him, but the righteous shall live by his faith.',
  'Deuteronomy 18:18': 'I will raise up for them a prophet like you from among their brothers. And I will put my words in his mouth, and he shall speak to them all that I command him.',
  // The Caiaphas tomb
  'John 18:24': 'Annas then sent him bound to Caiaphas the high priest.',
  // Tel Dan
  '2 Kings 8:28': 'He went with Joram the son of Ahab to make war against Hazael king of Syria at Ramoth-gilead, and the Syrians wounded Joram.',
};
export const esvLink = ref => 'https://www.esv.org/' + ref.replace(/ /g, '+').replace('–', '-') + '/';
// Crossway's required wording (crossway.org/permissions, checked 22 December 2026); shown in the About panel
export const esvNotice = 'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. ESV Text Edition: 2025. The ESV text may not be quoted in any publication made available to the public by a Creative Commons license. The ESV may not be translated in whole or in part into any other language. Used by permission. All rights reserved.';
