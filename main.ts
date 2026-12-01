// Game-pitch writer for "Pitch a Game in One Line" (make.fun).
// Writes one line of no more than 140 characters to
// $MAKEFUN_OUTPUT_DIR/entry.txt: an original game idea pitched to a
// publisher, naming the game, showing its hook, and making an editor want
// to play it.
// Deterministic: no clock, no randomness, no network, no unordered iteration.
// Node 22, zero dependencies, erasable TypeScript only.
//
// The judge compares pitches two at a time on originality, clarity and
// how badly it wants to play. The scorer below mirrors that brief. Each
// candidate carries its rubric sub-scores (original /20, clear /20,
// want-to-play /20, hook /20, tight /20), scored by hand against the
// brief; the program adds the length bonus (+3 at 110 characters or fewer,
// +1 at 125 or fewer) and picks the winner by deterministic argmax:
// highest score, then shortest, then lexicographic.
//
// The crowded lanes are time-rewind without a twist, detective games with
// puns, and horror games that only describe a mood. The winner names a
// puzzle game, shows its mechanic in one clause, and turns it in the last
// clause: every move rewrites the last five minutes — and the villain
// remembers all of them. The twist is the reason to play.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------- candidates
// Every line is one line of no more than 140 characters, written for this
// entry. Each names its game, shows its hook, and stops there.

interface Rubric {
  original: number; // /20 — original game idea, not a reskin
  clear: number; // /20 — the game and its hook are clear at a glance
  wantToPlay: number; // /20 — makes an editor want to play it
  hook: number; // /20 — the hook does the work of a whole pitch
  tight: number; // /20 — tight, every word earns its place
}

interface Scored {
  text: string;
  rubric: Rubric;
}

const CANDIDATES: Scored[] = [
  // The winner. A puzzle game whose rewind has a cost that only the
  // villain carries: the mechanic is clear in one clause, the twist in
  // the next. One hundred and seven characters.
  {
    text: "UNDO: a puzzle game where every move rewrites the last five minutes, and the villain remembers all of them.",
    rubric: { original: 19, clear: 19, wantToPlay: 20, hook: 20, tight: 19 },
  },
  // PAPER TRAIL: receipts, refunds, an expensed murder. Funny and clear,
  // but the detective-with-puns lane is crowded, and the joke does more
  // work than the hook.
  {
    text: "PAPER TRAIL: a detective game where every clue is a receipt, every suspect is a refund, and the murderer expensed it.",
    rubric: { original: 18, clear: 19, wantToPlay: 18, hook: 18, tight: 18 },
  },
  // GRAVEYARD SHIFT: a cemetery at night with complaining residents. A
  // warm hook, but the game itself is thin — what do you actually do?
  {
    text: "GRAVEYARD SHIFT: you run a cemetery at night, and the residents keep filing complaints about the noise.",
    rubric: { original: 18, clear: 18, wantToPlay: 18, hook: 18, tight: 18 },
  },
  // CATALOGUE OF ENDINGS: the librarian of the apocalypse. The most
  // evocative image in the set, but the play is unclear — shelving is a
  // mood, not a mechanic.
  {
    text: "CATALOGUE OF ENDINGS: you play the librarian of the apocalypse, shelving the last copy of every world that ended.",
    rubric: { original: 20, clear: 16, wantToPlay: 18, hook: 18, tight: 18 },
  },
  // THE LONG WAY DOWN: a tower that adds a floor every night. Strong
  // dread, but the hook is a setting, and the ride up is doing the work
  // of the game.
  {
    text: "THE LONG WAY DOWN: an elevator repairman descends a tower that adds a floor every night, and something rides up with him.",
    rubric: { original: 18, clear: 18, wantToPlay: 19, hook: 19, tight: 17 },
  },
  // ECHO CHAMBER: your microphone is the monster's ears. A real mechanic
  // with a real twist, but the mic gimmick carries the pitch and the game
  // underneath is "stay quiet".
  {
    text: "ECHO CHAMBER: a horror game where your microphone is the monster's ears, and staying quiet is the only weapon.",
    rubric: { original: 19, clear: 18, wantToPlay: 18, hook: 19, tight: 18 },
  },
  // SALT & SIGNAL: co-op cooking on a sinking ship. Clear and fun, but
  // the hook is a timer with a theme, and the pitch leans on the setting.
  {
    text: "SALT & SIGNAL: a co-op cooking game set on a sinking ship — plate the captain's dinner before the kitchen floods.",
    rubric: { original: 18, clear: 19, wantToPlay: 17, hook: 17, tight: 17 },
  },
  // DOOR-TO-DOOR: selling vacuums to monsters. The shortest pitch in the
  // set and a funny one, but the game is a single joke stretched thin.
  {
    text: "DOOR-TO-DOOR: you sell vacuum cleaners to monsters, and every 'no' makes them stronger.",
    rubric: { original: 18, clear: 17, wantToPlay: 17, hook: 18, tight: 19 },
  },
];

// ---------------------------------------------------------------- selection
function score(c: Scored): number {
  const r = c.rubric;
  const base = r.original + r.clear + r.wantToPlay + r.hook + r.tight;
  const len = c.text.length;
  const bonus = len <= 110 ? 3 : len <= 125 ? 1 : 0;
  return base + bonus;
}

function pickWinner(cands: Scored[]): Scored {
  let best = cands[0];
  for (const c of cands.slice(1)) {
    const s = score(c);
    const bs = score(best);
    if (s > bs) best = c;
    else if (s === bs) {
      if (c.text.length < best.text.length) best = c;
      else if (c.text.length === best.text.length && c.text < best.text) best = c;
    }
  }
  return best;
}

// ---------------------------------------------------------------- main
function main(): void {
  const winner = pickWinner(CANDIDATES);
  // Gate self-check: 1 to 140 characters, not only whitespace, one line.
  if (winner.text.length < 1 || winner.text.length > 140 || winner.text.trim().length === 0) {
    throw new Error(`winner length ${winner.text.length} outside gate 1-140`);
  }
  if (winner.text.includes("\n")) {
    throw new Error("winner is not a single line");
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, winner.text, "utf8");
  // Round-trip verification: read the file back and throw unless it is
  // byte-identical to the text that was written.
  const back = readFileSync(outPath, "utf8");
  if (back !== winner.text) {
    throw new Error("round-trip verification failed: entry.txt differs from winner text");
  }
  console.log(winner.text);
}

main();
