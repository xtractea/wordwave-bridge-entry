// main.js — Wordwave Bridge on screen: the canyon, the planks, the timer
// and the typing. The constraints themselves live in rules.js.

import {
  WAVE, TIME_LIMIT, ROPES, makeRandom, firstPlank, nextPlank,
  plankProblem, plankScore, rerollCargo,
} from "./rules.js";

const el = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

let random, plank, placed, used, score, streak, bestStreak, ropes, timeLeft, timer, over;

function newRun(seed) {
  random = makeRandom(seed);
  placed = [];
  used = new Set();
  score = 0;
  streak = 0;
  bestStreak = 0;
  ropes = ROPES;
  timeLeft = TIME_LIMIT;
  over = false;
  plank = firstPlank(random);
  el("word").value = "";
  say("The first plank waits. Mind the wave!", "");
  draw();
}

function say(text, kind) {
  const feedback = el("feedback");
  feedback.textContent = text;
  feedback.className = kind;
}

function draw() {
  el("score").textContent = score;
  el("time").textContent = timeLeft;
  el("streak").textContent = streak;
  el("rope").textContent = `Rope −20 (${ropes} left)`;
  el("rope").disabled = over || ropes === 0;
  el("place").disabled = over;
  el("word").disabled = over;

  const bridge = el("bridge");
  bridge.innerHTML = "";
  WAVE.forEach((length, i) => {
    const div = document.createElement("div");
    div.className = "plank" + (i < placed.length ? "" : i === placed.length && !over ? " next" : " empty");
    div.style.marginBottom = `${(length - 3) * 17}px`;
    div.textContent = placed[i] || length;
    bridge.appendChild(div);
  });
  const progress = placed.length / WAVE.length;
  el("walker").style.left = `${70 + progress * 780}px`;
  el("walker").style.bottom = `${168 + (WAVE[Math.min(placed.length, WAVE.length - 1)] - 3) * 17}px`;

  if (over) {
    el("plankinfo").innerHTML = placed.length === WAVE.length
      ? `🏆 <b>You crossed!</b> Score ${score}, best streak ${bestStreak}.`
      : `🌊 <b>The wave wins this time.</b> ${placed.length} of 12 planks, score ${score}.`;
    el("slots").innerHTML = "";
  } else {
    el("plankinfo").innerHTML =
      `Plank ${placed.length + 1} of 12 · <b>${plank.length} letters</b> · ` +
      `starts with <b>${plank.start.toUpperCase()}</b> · cargo <b>${plank.cargo.toUpperCase()}</b>`;
    const typed = el("word").value.toLowerCase();
    el("slots").innerHTML = "";
    for (let i = 0; i < plank.length; i++) {
      const slot = document.createElement("div");
      slot.className = "slot" + (i === 0 ? " fixed" : "");
      slot.textContent = typed[i] || (i === 0 ? plank.start : "·");
      if (typed[i] === plank.cargo) slot.className += " cargo";
      el("slots").appendChild(slot);
    }
  }

  const preview = el("wavepreview");
  preview.innerHTML = "";
  WAVE.forEach((length, i) => {
    const bar = document.createElement("div");
    bar.className = "wavebar" + (i < placed.length ? " done" : i === placed.length && !over ? " now" : "");
    bar.style.height = `${14 + length * 6}px`;
    bar.textContent = length;
    preview.appendChild(bar);
  });
}

function place() {
  if (over) return;
  const word = el("word").value.trim().toLowerCase();
  const problem = plankProblem(word, plank, used);
  if (problem) {
    streak = 0;
    timeLeft = Math.max(0, timeLeft - 3);
    say(`${problem} (−3s)`, "bad");
    el("word").classList.remove("shake");
    void el("word").offsetWidth;
    el("word").classList.add("shake");
    if (timeLeft === 0) finish();
    draw();
    return;
  }
  const points = plankScore(word, streak);
  score += points;
  streak += 1;
  bestStreak = Math.max(bestStreak, streak);
  placed.push(word);
  used.add(word);
  el("word").value = "";
  if (placed.length === WAVE.length) {
    score += timeLeft * 2;
    say(`The last plank holds! +${points}, plus ${timeLeft * 2} for the time to spare.`, "good");
    finish();
  } else {
    plank = nextPlank(placed.length, word, random);
    say(`"${word.toUpperCase()}" holds! +${points}. Next plank: ${plank.length} letters from ${plank.start.toUpperCase()}.`, "good");
  }
  draw();
  el("word").focus();
}

function finish() {
  over = true;
  clearInterval(timer);
  draw();
}

function tick() {
  if (over || shot) return;
  timeLeft -= 1;
  if (timeLeft <= 0) {
    timeLeft = 0;
    say("Time! The river takes the unfinished bridge.", "bad");
    finish();
    return;
  }
  draw();
}

el("place").addEventListener("click", place);
el("word").addEventListener("input", draw);
el("word").addEventListener("keydown", (event) => {
  if (event.key === "Enter") place();
});
el("rope").addEventListener("click", () => {
  if (over || ropes === 0) return;
  ropes -= 1;
  score = Math.max(0, score - 20);
  plank = rerollCargo(plank, random);
  say(`The rope swings a new cargo aboard: ${plank.cargo.toUpperCase()}.`, "");
  draw();
  el("word").focus();
});
el("restart").addEventListener("click", () => {
  clearInterval(timer);
  newRun((Math.random() * 1e9) | 0);
  timer = setInterval(tick, 1000);
  el("word").focus();
});

// Screenshot states: ?shot=start|play|end renders a fixed, honest mid-game
// moment (the same code paths a player reaches) for the entry screenshots.
function demoState() {
  newRun(7);
  if (shot === "start") return;
  const demoWords = ["sun", "nest", "tiger", "rabbit", "tree", "edge"];
  for (const word of demoWords) {
    placed.push(word);
    used.add(word);
    score += plankScore(word, streak);
    streak += 1;
    bestStreak = streak;
  }
  timeLeft = 54;
  if (shot === "play") {
    plank = { length: WAVE[placed.length], start: "e", cargo: "a" };
    el("word").value = "ear";
    say('"EDGE" holds! Next plank: 3 letters from E, cargo A.', "good");
    draw();
  } else if (shot === "end") {
    const rest = ["ear", "rose", "east", "turtle", "eagle", "echo"];
    for (const word of rest) {
      placed.push(word);
      used.add(word);
      score += plankScore(word, streak);
      streak += 1;
      bestStreak = streak;
    }
    score += timeLeft * 2;
    say("The last plank holds! The canyon is crossed.", "good");
    finish();
  }
}

if (shot) {
  demoState();
} else {
  newRun((Math.random() * 1e9) | 0);
  timer = setInterval(tick, 1000);
  el("word").focus();
}
