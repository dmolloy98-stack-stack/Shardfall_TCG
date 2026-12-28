// The small badges on a card, in the same line art: what a character is (tribes, round), what it does
// (classes, square) and the emblem of the world it is from. 24 x 24 each, drawn with few, big shapes:
// on a table card they are about 14 pixels wide. The recipe language is in js/art-kit.js; the badges are
// put together in js/cards.js (tagBadge, medal). A name with no picture shows its first letter.
const TAG_ART = {
  // tribes
  Human: `s b2 M2.5 22Q3 14.5 12 14.5Q21 14.5 21.5 22Z
s h1 o 12 8.5 6 6.6
f d3 M5.6 8Q5.5 1.5 12 1.5Q18.5 1.5 18.4 8Q14 7.5 12.5 4.8Q9.5 7.8 5.6 8Z`,
  Villager: `s h1 o 12 14.5 6.5 7
f k o 9.5 15.5 1.2 1.5
f k o 14.5 15.5 1.2 1.5
s y2 M1.5 12Q5 8.5 6.5 8.5Q6.5 2 12 2Q17.5 2 17.5 8.5Q19 8.5 22.5 12Q12 15 1.5 12Z
i1.3 r2 M7 9.5Q12 11.2 17 9.5`,
  Monkey: `s d2 o 4.5 11.5 3.4 3.6
s d2 o 19.5 11.5 3.4 3.6
s d2 o 12 11.5 8 9
s cr M12 8.5Q7 5.5 6.3 10Q6.3 12.5 8 13.5Q7 19.5 12 19.5Q17 19.5 16 13.5Q17.7 12.5 17.7 10Q17 5.5 12 8.5Z
f k o 9.6 11 1.2 1.5
f k o 14.4 11 1.2 1.5
l.8 M9.5 16Q12 17.8 14.5 16`,
  Scree: `s #f1ecd2 M3 13Q1 8 2 4L6.500 7.500L8 1.500L12 6.500L16 1.500L17.500 7.500L22 4Q23 8 21 13Q21 22 12 22Q3 22 3 13Z
s.8 r3 o 12 14.500 6.4 5
f k o 12 14.500 4.6 3.4
f w M9 11.500L10.200 14L11.300 11.300ZM12.700 11.300L13.800 14L15 11.500ZM10.800 17.800L12 15.600L13.200 17.800Z`,
  Zombie: `s z2 M4 10Q4 2 12 2Q20 2 20 10Q20 14.5 18 16V21.5H6V16Q4 14.5 4 10Z
s.7 w o 8.3 10.5 2.8 3
s.7 w o 16 10.5 2.3 2.5
f k o 8.5 10.8 1.2 1.3
f k o 16 10.8 1 1.2
l.9 M8 17.5H16M10 16V19M13.5 16V19
l.8 M11 4.5L14.5 5.5M12 3.5L13 6.7`,
  Undead: `s s2 M5 22V10Q5 2 12 2Q19 2 19 10V22Z
l1.2 M12 6.5V15M8.5 9.8H15.5
s g3 M1.5 22.5Q4 18.5 8 20.5Q12 18 16 20.5Q20 18.5 22.5 22.5Z`,
  Skeleton: `s w M12 1.8Q21.5 1.8 21.5 10.5Q21.5 15 17.8 16.8V21.8H6.2V16.8Q2.5 15 2.5 10.5Q2.5 1.8 12 1.8Z
f k o 8.2 10.5 2.5 2.9
f k o 15.8 10.5 2.5 2.9
f k M12 13.2l1.5 2.7h-3Z
l.9 M10 18.5V21.5M14 18.5V21.5`,
  Program: `s t2 M3 6H6V3H18V6H21V18H18V21H6V18H3Z
f k M7 9H10V13H7ZM14 9H17V13H14ZM8 15.5H16V17.5H8Z
f t1 M5.5 7H8V5.5H12V4.5H6.8V6.5H5.5Z`,
  Plant: `t2.2 g3 M12 22V11
s g2 M12 13.5Q2 14 2.5 4Q12 3.5 12 13.5Z
s g1 M12 15.5Q12 7 21.5 7Q21.5 16.5 12 15.5Z
l.6 M5 6.5L11 12.5M19 9.5L13 14.5`,
  Goblin: `s g2 M6 9L0.8 5.5Q1 13 6.5 15.5ZM18 9L23.2 5.5Q23 13 17.5 15.5Z
s g1 M12 3Q19.5 3 19 11Q18.5 20.5 12 21.5Q5.5 20.5 5 11Q4.5 3 12 3Z
s.6 y1 o 9 11 2.2 2.4
s.6 y1 o 15 11 2.2 2.4
f k o 9.2 11.3 0.9 1.2
f k o 14.8 11.3 0.9 1.2
s.7 w M8.5 16H15.5L14 18.5L12 16.5L10 18.5Z`,
  Rat: `s s2 o 5 6.5 4 4.2
s s2 o 19 6.5 4 4.2
f p1 o 5 6.5 2 2.2
f p1 o 19 6.5 2 2.2
s s2 M4 11Q5 4.5 12 4.5Q19 4.5 20 11Q19.5 15 14.5 20Q12 22.5 9.5 20Q4.5 15 4 11Z
f k o 8.7 11.5 1.3 1.6
f k o 15.3 11.5 1.3 1.6
s.7 p2 o 12 18.7 2 1.6`,
  "Martial Artist": `s w M2 22V8L8.5 2.5L12 8L15.5 2.5L22 8V22Z
f s1 M17 22V12L20.5 9V22Z
l1 M8.5 2.5L13.5 14M15.5 2.5L10.5 14
s k M2 14H22V18H2Z
s.6 k M10 14H14V22L12 19.5L10 22Z`,
  // classes
  Warrior: `s s1 M12 1L15 5V14.5H9V5Z
f s2 M12 2.5L14 5.5V14H12Z
s y2 M4.5 14H19.5V17.5H4.5Z
s d2 M10.3 17.5H13.7V21H10.3Z
s y2 o 12 21.3 1.8 1.5`,
  Mage: `s v2 M12 1.5Q15 8 19 16.5H5Q9 8 12 1.5Z
s v1 M1.5 18.5Q5 15 12 15Q19 15 22.5 18.5Q18 22 12 22Q6 22 1.5 18.5Z
s.7 y2 M12 7L13.2 9.8L16 11L13.2 12.2L12 15L10.8 12.2L8 11L10.8 9.8Z`,
  Scout: `{ ~12,12,-38
s y2 M-11 -3.5H-5V3.5H-11Z
s d2 M-5 -4.5H3V4.5H-5Z
s y2 M3 -6H9.5V6H3Z
s.8 b1 o 9.5 0 2 6
}`,
  Guardian: `s r2 M12 1.8L21 4.5V11.5Q20.5 19 12 22.5Q3.5 19 3 11.5V4.5Z
f r1 M12 4.2L5 6.3V11.5Q5 13 5.5 14L12 12Z
s.8 y2 M10.2 5.5H13.8V10H18V13.5H13.8V19H10.2V13.5H6V10H10.2Z`,
  Worker: `s s2 M15.5 2Q10.5 3 10.8 8.5L2.5 16.8Q1.5 20.5 4 21.5Q6.5 22.5 7.5 21.2L15.5 13.2Q21.5 13.5 22 8L18 11L13.5 10L13 6Z
f s1 M11.5 9.5L4 17L5 18L12.5 10.5Z`,
  Student: `s b3 M1.5 5H22.5V20.5H1.5Z
s w M12 6.5Q8 3 3 4.5V18Q8 16.5 12 19.5Q16 16.5 21 18V4.5Q16 3 12 6.5Z
l.9 M12 6.5V19.5
l.6 M5.5 8.5L9.5 9M5.5 12L9.5 12.5M14.5 9L18.5 8.5M14.5 12.5L18.5 12`,
  Master: `s y2 M3 19.5L1.5 5.5L7.5 11L12 2.5L16.5 11L22.5 5.5L21 19.5Z
f y1 M4.5 17L3.5 9.5L8 13.5Z
s.8 r2 o 12 15 1.9 2.2`,
  Fighter: `s r2 M4 10Q4 2.5 11 2.5Q20 2.5 20.5 9.5Q20.8 14 18 16.5V18H7V15.5Q4 14 4 10Z
f r1 M6.5 9.5Q6.5 5 11 5Q8.5 7.5 9 11Z
l.9 M10 13.5Q13.5 14.5 14.5 10.5
s w M6.5 17.5H18.5V22H6.5Z`,
};
// The worlds' emblems, by the SymbolKey a world has in data/factions.csv ("none": cards from no world).
// They sit on a round medallion of the world's colour.
const EMBLEM_ART = {
  sprout: `t2 w M12 19.5V11
s w M11.8 13Q4.5 13.5 4.3 6.5Q11.5 6 11.8 13Z
s w M12.2 14.5Q12.5 8.5 19.5 8.7Q19.5 15.5 12.2 14.5Z`,
  paw: `s.9 w M12 11.5Q17.5 12.5 17 17Q16 19.5 12 18.8Q8 19.5 7 17Q6.5 12.5 12 11.5Z
s.9 w o 6 10.8 2 2.5 -20
s.9 w o 18 10.8 2 2.5 20
s.9 w o 9.8 7 1.9 2.5
s.9 w o 14.2 7 1.9 2.5`,
  skull: `s.9 w M12 4.5Q18.8 4.5 18.8 10.8Q18.8 14 16 15.3V18.8H8V15.3Q5.2 14 5.2 10.8Q5.2 4.5 12 4.5Z
f k o 9.3 10.8 1.8 2.1
f k o 14.7 10.8 1.8 2.1
l.7 M10.7 16.5V18.5M13.3 16.5V18.5`,
  swords: `s.8 w M5 5L8 5.5L17.5 15L15 17.5L5.5 8Z
s.8 w M19 5L18.5 8L9 17.5L6.5 15L16 5.5Z
l1.3 M5.5 14L10 18.5M18.5 14L14 18.5`,
  chip: `l1.3 M9 4V7M12 4V7M15 4V7M9 17V20M12 17V20M15 17V20M4 9H7M4 12H7M4 15H7M17 9H20M17 12H20M17 15H20
s.9 w b 6.5 6.5 11 11 1.5
s.8 t2 b 9.8 9.8 4.4 4.4 0.5`,
  none: `s.9 w M12 3.5L18 9L16.5 16.5L12 20.5L7.5 16.5L6 9Z
f s2 M18 9L12 11.5L16.5 16.5ZM12 11.5L7.5 16.5L12 20.5Z
l.6 M6 9L12 11.5L18 9M12 11.5V20.5`,
};
// The picture without its <svg>, to put inside a badge's own.
const badgesMade = new Map();
function badgeArt(table, key) {
  const id = (table === TAG_ART ? "tag " : "emblem ") + key;
  if (!badgesMade.has(id)) badgesMade.set(id, table[key] ? drawArt(table[key], 24, 24, { pen: 0.62, dusk: 0 }).replace(/^<svg[^>]*>|<\/svg>$/g, "") : null);
  return badgesMade.get(id);
}
