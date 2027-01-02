# Dropped ideas, kept in full

Plans the owner looked at and turned down. They are kept because the thinking may help later. **Don't build
or offer these again unless the owner raises them.** The one-line list of everything turned down or on hold is at
the end of `docs/todo.md`; the old phone-only table is in `docs/phone-table/`.

## Lanes: DISCONTINUED (owner, 19 Dec), kept as a reference

The owner picked lanes, saw this plan, then dropped the idea. Not to be built or offered again
unless the owner raises it.


**The rule, in one sentence:** "A character can only block attackers in its own lane." The
Frontline becomes three lanes (left, middle, right), up to 2 characters in each, facing straight
across. Blocking, Towers and everything else stay. The owner wants it easy for a brand-new player.

**Owner's decisions needed before building** (Claude's suggestion in brackets; nothing assumed):
1. What happens when a card puts a character on a full lane or a full side: Herd, Simple Farmer,
   Rise from the Dead, Reanimate, stolen characters (Orangutan, The Man Ape, Plaguemancer...)?
   (Suggest: you pick a lane with room; if all are full it fails, as it does today when full.)
2. Challenge (6 cards): pull an enemy from any lane, or only its own? (Suggest: only its own
   lane, so the one-sentence rule has no exceptions.)
3. The big shard: which lane does it land in, and who can attack it? (Suggest: the middle lane,
   attacked only by characters there. The middle becomes the lane worth fighting for.)
4. Can a character change lanes? (Suggest: not at first, so the choice matters. A later skill
   could allow it.)
5. Tower: it can block two attackers, and a lane holds only two enemies, so one Tower can lock a
   lane. Keep, or change? (Suggest: keep and watch the win rates.)
6. Is 2 a lane the right number, and is there a lanes-off option (early campaign, a setting)?
   (Suggest: 2; lanes on everywhere, with the tutorial teaching them.)

**Problems Claude can see coming:**
- **Going first gets stronger.** Empty lanes mean more unblocked hits, so games get faster; the
  first player already wins 59%. Measure win rates in every step, before switching lanes on.
- **The computer has to learn where to put things.** If it places badly, lanes feel pointless.
  This is the biggest job, and it also triples the choices the computer thinks through, which
  can slow its turns on phones (speed budget).
- **Every character play needs a lane.** One more decision on every turn: dragging can show the
  three lanes; tapping to play needs a lane pick. The phone table must fit 3 lanes of 2.
- **The block screen** (changed in Updates 69 and 70, the touchiest part on phones) must show only
  the legal blockers for each attacker, and say why the others can't block.
- **Recorded matches and bug-report replays** from before lanes won't replay; the play
  fingerprint changes; a match saved in the middle needs a safe default lane.
- **Everything that explains the rules changes:** tutorial, Rules guide, Almanac, words table,
  hints, campaign champions' lines, screen tests and picture comparison.
- **Two players on one device:** each player must see "their left" the same way when the
  device is passed. Play a Friend isn't built yet, so it can be designed with lanes from the start.
- New design space later, not needed now: lane words for cards ("allies in this lane").

**Building order (Claude's plan):**
1. Rules only, behind a switch that is off: lanes, 2 a lane, blocking in lane, the decisions
   above; tests for each; play unchanged while the switch is off.
2. The computer: where to place, attack and block with lanes. Win rates and first-player rate
   with lanes on vs off.
3. The screen: desktop and phone table, playing into a lane, the block screen; screenshots.
   Look options from the look-advisor first if the owner wants a say on how lanes look.
4. Tutorial, guide, words; switch lanes on; a balance pass; the owner plays it.

## Classes: REMOVED (owner, 2 Jan), kept as a reference

Until Update 136 a character also had one or two **classes**, a label for what it does, in a square badge: Warrior, Mage, Scout, Guardian,
Worker, Student, Master and Fighter. Only four cards used them (Sensei, 5th Degree Master, Fight Choreographer and Dojo), and the Scree had
none. They were one more thing to learn, so they went, and those four cards now help the Martial Artist tribe. The labels each card
had, and the eight badge drawings, are in the game's history at commit `8fc8482` (`data/cards.csv`, `js/art-badges.js`), and in
the hidden "OLD – Classes" column of the card sheet.
