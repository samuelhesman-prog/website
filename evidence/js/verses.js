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
  // Tel Dan
  '2 Kings 8:28': 'He went with Joram the son of Ahab to make war against Hazael king of Syria at Ramoth-gilead, and the Syrians wounded Joram.',
};
export const esvLink = ref => 'https://www.esv.org/' + ref.replace(/ /g, '+').replace('–', '-') + '/';
// Crossway's required wording (crossway.org/permissions, checked 22 December 2026); shown in the About panel
export const esvNotice = 'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. ESV Text Edition: 2025. The ESV text may not be quoted in any publication made available to the public by a Creative Commons license. The ESV may not be translated in whole or in part into any other language. Used by permission. All rights reserved.';
