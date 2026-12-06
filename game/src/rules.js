// rules.js — the wave, the plank constraints and the scoring for
// Wordwave Bridge. A plank holds when the word fits it exactly: the wave
// sets the length, the last plank sets the first letter, and every plank
// carries one cargo letter that must appear somewhere in the word.

export const WAVE = [3, 4, 5, 6, 5, 4, 3, 4, 5, 6, 5, 4];
export const TIME_LIMIT = 90;
export const ROPES = 2;

const CARGO = "aeiorstnl";
const STARTS = "bcdfghklmnprstvw";
const VOWELS = "aeiou";
const RARE = { j: 8, q: 10, x: 8, z: 10, k: 5, v: 5, y: 4, f: 4, w: 4, b: 3, g: 3, p: 3 };

/** A small deterministic random source so screenshot states repeat. */
export function makeRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** The first plank of a run: a fair start letter and a cargo letter. */
export function firstPlank(random) {
  return {
    length: WAVE[0],
    start: STARTS[Math.floor(random() * STARTS.length)],
    cargo: CARGO[Math.floor(random() * CARGO.length)],
  };
}

/** The plank after a placed word: length rides the wave, start chains on. */
export function nextPlank(index, previousWord, random) {
  return {
    length: WAVE[index],
    start: previousWord[previousWord.length - 1],
    cargo: CARGO[Math.floor(random() * CARGO.length)],
  };
}

/** Why a word does not fit the plank, or null when it holds. */
export function plankProblem(word, plank, used) {
  if (!/^[a-z]+$/.test(word)) return "Letters only, no spaces.";
  if (word.length !== plank.length)
    return `This plank is ${plank.length} letters long — yours is ${word.length}.`;
  if (word[0] !== plank.start)
    return `It must start with ${plank.start.toUpperCase()}, the last letter of the plank before.`;
  if (!word.includes(plank.cargo))
    return `The cargo letter ${plank.cargo.toUpperCase()} must ride somewhere in the word.`;
  if (![...word].some((letter) => VOWELS.includes(letter)))
    return "Every plank word needs a vowel to sing.";
  if (used.has(word)) return "That word already holds a plank — find another.";
  const counts = {};
  for (const letter of word) counts[letter] = (counts[letter] || 0) + 1;
  if (Object.values(counts).some((n) => n > 2))
    return "No letter may appear more than twice on one plank.";
  return null;
}

/** Points for a placed word: length, rare letters and the streak. */
export function plankScore(word, streak) {
  let points = word.length * 10;
  for (const letter of word) points += RARE[letter] || 0;
  return points + streak * 5;
}

/** A fresh cargo letter for the rope button, never the same one twice. */
export function rerollCargo(plank, random) {
  let cargo = plank.cargo;
  while (cargo === plank.cargo) cargo = CARGO[Math.floor(random() * CARGO.length)];
  return { ...plank, cargo };
}
