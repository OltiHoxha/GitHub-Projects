// ---------- DATA ----------
// The 3 risk levels: label, colour, and the lowest/highest points you can get.
const RISKS = [
  { label: "Low risk",  color: "#2ecc71", min: -1, max: 3 },
  { label: "Mid risk",  color: "#ff9f1a", min: -3, max: 5 },
  { label: "High risk", color: "#ff4d4d", min: -7, max: 10 },
];
const TOTAL_ROUNDS = 3;
// Real players and their positions. Each game picks from this list at random.
const PLAYERS = [
 ["Lionel Messi", "Forward"], ["Cristiano Ronaldo", "Forward"], ["Kylian Mbappé", "Forward"],
  ["Erling Haaland", "Striker"], ["Harry Kane", "Striker"], ["Robert Lewandowski", "Striker"],
  ["Lautaro Martínez", "Striker"], ["Son Heung-min", "Forward"], ["Antoine Griezmann", "Forward"],
  ["Ousmane Dembélé", "Forward"], ["Mohamed Salah", "Winger"], ["Vinícius Júnior", "Winger"],
  ["Lamine Yamal", "Winger"], ["Bukayo Saka", "Winger"], ["Raphinha", "Winger"],
  ["Kevin De Bruyne", "Midfielder"], ["Jude Bellingham", "Midfielder"], ["Luka Modrić", "Midfielder"],
  ["Rodri", "Midfielder"], ["Phil Foden", "Midfielder"], ["Pedri", "Midfielder"],
  ["Virgil van Dijk", "Defender"], ["Rúben Dias", "Defender"], ["Achraf Hakimi", "Defender"],
  ["Thibaut Courtois", "Goalkeeper"], ["Alisson Becker", "Goalkeeper"], ["Victor Osimhen", "Striker"], ["Alexander Isak", "Striker"], ["Darwin Núñez", "Striker"],
  ["Julián Álvarez", "Striker"], ["Rasmus Højlund", "Striker"], ["Marcus Thuram", "Striker"],
  ["Dušan Vlahović", "Striker"], ["Ollie Watkins", "Striker"], ["Viktor Gyökeres", "Striker"],
  ["Karim Benzema", "Striker"], ["Luis Suárez", "Striker"],  ["Neymar", "Forward"], ["Paulo Dybala", "Forward"], ["Cody Gakpo", "Forward"],
  ["Kai Havertz", "Forward"], ["João Félix", "Forward"], ["Randal Kolo Muani", "Forward"], ["Rafael Leão", "Winger"], ["Khvicha Kvaratskhelia", "Winger"], ["Leroy Sané", "Winger"],
  ["Kingsley Coman", "Winger"], ["Jérémy Doku", "Winger"], ["Rodrygo", "Winger"],
  ["Marcus Rashford", "Winger"], ["Gabriel Martinelli", "Winger"], ["Luis Díaz", "Winger"],
  ["Michael Olise", "Winger"], ["Nico Williams", "Winger"], ["Alejandro Garnacho", "Winger"],
  ["Federico Chiesa", "Winger"], ["Ángel Di María", "Winger"],   ["Jamal Musiala", "Midfielder"], ["Florian Wirtz", "Midfielder"], ["Bernardo Silva", "Midfielder"],
  ["Martin Ødegaard", "Midfielder"], ["Declan Rice", "Midfielder"], ["Federico Valverde", "Midfielder"],
  ["Toni Kroos", "Midfielder"], ["Casemiro", "Midfielder"], ["Bruno Fernandes", "Midfielder"],
  ["Enzo Fernández", "Midfielder"], ["Alexis Mac Allister", "Midfielder"], ["Frenkie de Jong", "Midfielder"],
  ["Gavi", "Midfielder"], ["Nicolò Barella", "Midfielder"], ["Sandro Tonali", "Midfielder"],
  ["Joshua Kimmich", "Midfielder"], ["İlkay Gündoğan", "Midfielder"], ["N'Golo Kanté", "Midfielder"],
  ["Eduardo Camavinga", "Midfielder"], ["Aurélien Tchouaméni", "Midfielder"], ["Cole Palmer", "Midfielder"], ["Trent Alexander-Arnold", "Defender"], ["Alphonso Davies", "Defender"], ["Theo Hernández", "Defender"],
  ["Marquinhos", "Defender"], ["William Saliba", "Defender"], ["Gabriel Magalhães", "Defender"],
  ["Antonio Rüdiger", "Defender"], ["Joško Gvardiol", "Defender"], ["Reece James", "Defender"],
  ["Dani Carvajal", "Defender"], ["Kyle Walker", "Defender"], ["John Stones", "Defender"],
  ["Ronald Araújo", "Defender"], ["Jules Koundé", "Defender"], ["Pau Cubarsí", "Defender"],
  ["Sergio Ramos", "Defender"],   ["Gianluigi Donnarumma", "Goalkeeper"], ["Manuel Neuer", "Goalkeeper"], ["Marc-André ter Stegen", "Goalkeeper"],
  ["Emiliano Martínez", "Goalkeeper"], ["Jan Oblak", "Goalkeeper"], ["Mike Maignan", "Goalkeeper"]
];

// ---------- GAME STATE ----------
let round = 0;        // current round number (1-3)
let total = 0;        // points added up so far
let history = [];     // one entry per finished round
let players = [];     // the 3 players on screen
let picked = false;   // stops you picking twice in one round
let deck = [];        // shuffled players for this game, so nobody appears twice

// ---------- PAGE ELEMENTS ----------
const $ = (id) => document.getElementById(id);
const startScreen = $("start-screen"), gameScreen = $("game-screen"), endScreen = $("end-screen");
const cardsBox = $("cards"), message = $("message"), nextBtn = $("next-btn");

// ---------- HELPER FUNCTIONS ----------
const pick = (list) => list[Math.floor(Math.random() * list.length)];            // random item
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min; // random whole number, min and max included
const fmt = (n) => (n > 0 ? "+" + n : String(n));                                // 3 -> "+3", -2 -> "-2"
// Shuffle a copy of a list (Fisher-Yates)
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- GAME FLOW ----------
function startRound() {
  round++;
  picked = false;
  message.textContent = "Choose a player:";
  nextBtn.hidden = true;
  $("round-info").textContent = `Round ${round} of ${TOTAL_ROUNDS}`;

  // Take the next 3 players from the shuffled deck, and shuffle the risk levels
  const risks = shuffle(RISKS);
  players = deck.splice(0, 3).map(([name, pos], i) => ({ name, pos, risk: risks[i] }));

  // Build the 3 cards
  cardsBox.innerHTML = players.map((p, i) => `
    <button class="card" data-i="${i}" style="--c:${p.risk.color}">
      <div class="name">${p.name}</div>
      <div class="pos">${p.pos}</div>
      <div class="risk">${p.risk.label}</div>
      <div class="range">${fmt(p.risk.min)} to ${fmt(p.risk.max)} points</div>
    </button>`).join("");
}

// When you click a card
cardsBox.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card || picked) return;      // ignore clicks outside cards or after a pick
  picked = true;

  const p = players[card.dataset.i];
  const points = randInt(p.risk.min, p.risk.max);   // the random result
  total += points;
  history.push({ name: p.name, risk: p.risk.label, points });

  // Show the result: dim the other cards, lock all, add the points badge
  document.querySelectorAll(".card").forEach((c) => { c.disabled = true; if (c !== card) c.classList.add("dim"); });
  card.classList.add("picked");
  card.insertAdjacentHTML("beforeend", `<span class="badge ${points >= 0 ? "good" : "bad"}">${fmt(points)}</span>`);
  message.textContent = `${p.name} scored ${fmt(points)} points!`;

  nextBtn.textContent = round === TOTAL_ROUNDS ? "See final score" : "Next round";
  nextBtn.hidden = false;
});

// Next round button: go on, or finish after round 3
nextBtn.onclick = () => (round < TOTAL_ROUNDS ? startRound() : endGame());

function endGame() {
  gameScreen.hidden = true;
  endScreen.hidden = false;
  $("final-score").textContent = `${fmt(total)} points`;
  $("history").innerHTML = history.map((h, i) =>
    `<li><span>Round ${i + 1}: ${h.name} (${h.risk})</span><strong>${fmt(h.points)}</strong></li>`).join("");
}

// Start button: begin a new game
$("start-btn").onclick = () => {
  round = 0; total = 0; history = [];
  deck = shuffle(PLAYERS);
  startScreen.hidden = true;
  gameScreen.hidden = false;
  startRound();
};

// Reset button: clear everything and go back to the start screen
$("reset-btn").onclick = () => {
  round = 0; total = 0; history = [];
  endScreen.hidden = true;
  startScreen.hidden = false;
};
