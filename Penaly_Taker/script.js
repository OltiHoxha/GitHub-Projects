// ===================== PENALTY SHOOTOUT =====================
// Flow of one penalty:  aim -> power -> run (player runs up) -> kick -> shot (ball flies, keeper dives) -> result

// ---------- Constants ----------
const $ = (id) => document.getElementById(id);
const cv = $("game"), ctx = cv.getContext("2d");
const W = 800, H = 500;
const G = { l: 250, r: 550, t: 165, b: 280 };   // goal: left post, right post, crossbar, goal line (screen pixels)
const SPOT = { x: 400, y: 410 };                // penalty spot = where the ball starts
const TOTAL = 5;                                // penalties per game
const RUN = 0.75;                               // seconds of run-up
const RESULT_TIME = 2;                          // seconds the result stays on screen
const ARM = 72, LEG = 42;                       // keeper: hip-to-gloves and hip-to-boots length
const P0 = { x: 325, y: 484 }, P1 = { x: 372, y: 442 };  // player: start spot and kicking spot

// ---------- Small helpers ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeBack = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2); // pop with overshoot
const tri = (x) => { const f = x % 2; return f < 1 ? f : 2 - f; };                        // goes 0 -> 1 -> 0 -> 1 ...
// Distance from point p to the line segment a-b (used to see if the keeper's body is in the way)
function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
// Rounded-rectangle path
function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------- Game state ----------
let state = "idle";          // idle | aim | power | run | kick | shot | result | over
let clock = 0;               // total time, used for idle animations
let shotNo = 0, goals = 0, results = [], games = [];
let aimT = 0, aim = { x: 400, y: 220 }, locked = null;   // moving crosshair and where it was locked
let powerT = 0, power = 0;                               // moving power bar (0 to 1)
let runT = 0, kickT = 0, shotT = 0, outT = 0;            // timers for each phase
let shot = null;                                         // everything about the current shot
let ball = { x: SPOT.x, y: SPOT.y, r: 16, spin: 0, vx: 0, vy: 0 };
let keeperStart = { x: 400, y: 240 };
let confetti = [], cheer = 0, netShake = 0, banner = null;

// Crowd: coloured dots in the stands (made once)
const crowd = [], crowdColors = ["#e63946", "#f1faee", "#ffd166", "#4cc9f0", "#b5179e", "#80ed99"];
for (let r = 0; r < 6; r++)
  for (let x = 6; x < W; x += 13)
    crowd.push({ x: x + (r % 2) * 6, y: 34 + r * 15, c: crowdColors[(Math.random() * 6) | 0], p: Math.random() * 6 });

// ---------- Page (HTML) updates ----------
const dotsEl = $("dots");
for (let i = 0; i < TOTAL; i++) dotsEl.appendChild(document.createElement("span"));
const setHint = (t) => ($("hint").textContent = t);

function updateHud() {
  $("goals").textContent = goals;
  $("shot").textContent = Math.min(shotNo, TOTAL);
  [...dotsEl.children].forEach((d, i) => {
    const r = results[i];
    d.className = r ? (r === "goal" ? "goal" : "miss") : "";
    d.textContent = r ? (r === "goal" ? "✓" : "✕") : "";
  });
}
function updateButtons() {
  const canPlay = state === "idle" || state === "over";
  $("play").disabled = !canPlay;
  $("play").textContent = state === "over" ? "Play again" : "Play";
  $("ovPlay").textContent = $("play").textContent;
}
function showOverlay(title, text) {
  $("ovTitle").textContent = title; $("ovText").textContent = text; $("overlay").hidden = false;
}
function renderGames() {
  $("games").innerHTML = games.map((g, i) => `<li>Game ${i + 1}: <strong>${g}</strong> / ${TOTAL} goals</li>`).join("");
  $("summary").textContent = games.length
    ? `Best: ${Math.max(...games)} / ${TOTAL}  |  Total goals: ${games.reduce((a, b) => a + b, 0)}`
    : "No games played yet.";
}

// ---------- Game flow ----------
function startGame() {
  if (state !== "idle" && state !== "over") return;
  goals = 0; shotNo = 0; results = []; confetti = [];
  $("overlay").hidden = true;
  nextShot();
}
function resetGame() {            // abandons the current game (it is not saved in "Your games")
  state = "idle"; goals = 0; shotNo = 0; results = []; confetti = []; shot = null; banner = null;
  resetBall(); updateHud(); updateButtons(); setHint("");
  showOverlay("Penalty Shootout", "5 penalties. Click to lock your aim, then click again to set the power. Too much power and it flies over the bar!");
}
function nextShot() {
  shotNo++; state = "aim";
  aimT = Math.random() * 6; runT = kickT = shotT = outT = 0; power = 0; locked = null; shot = null; banner = null;
  resetBall(); updateHud(); updateButtons();
  setHint("Click (or press Space) to lock your aim.");
}
function resetBall() { ball = { x: SPOT.x, y: SPOT.y, r: 16, spin: 0, vx: 0, vy: 0 }; }
function endGame() {
  state = "over"; games.push(goals); renderGames(); updateButtons(); setHint("");
  const rating = ["Unlucky!", "Unlucky!", "Keep practising.", "Not bad!", "Superb!", "Perfect score!"][goals];
  showOverlay("Full time!", `You scored ${goals} out of ${TOTAL}. ${rating}`);
}

// One click (or Space) does the next step: lock aim -> lock power and shoot
function action() {
  if (state === "aim") {
    locked = { x: aim.x, y: aim.y }; state = "power"; powerT = 0; power = 0;
    setHint("Now click again to set the power and shoot!");
  } else if (state === "power") takeShot();
}

// Work out the whole shot (where the ball ends up, what the keeper does, and the result)
function takeShot() {
  const p = power;
  const T = { x: locked.x + rnd(-5, 5), y: locked.y + rnd(-5, 5) };    // small human error
  if (p > 0.88) T.y -= ((p - 0.88) / 0.12) * 65;                       // blasted it: ball climbs over the bar

  // Keeper picks a random side (left / middle / right) and a random height to dive to
  const side = [-1, 0, 1][(Math.random() * 3) | 0];
  const K = { x: side ? 400 + side * rnd(85, 125) : 400 + rnd(-18, 18), y: side ? rnd(185, 262) : rnd(180, 250) };
  if (p < 0.25 && Math.random() < 0.6) {                               // a weak shot gives him time to read it
    K.x = clamp(T.x + rnd(-20, 20), 275, 525); K.y = clamp(T.y + rnd(-15, 15), 185, 262);
  }
  const ang = clamp((K.x - 400) / 110, -1, 1) * 1.2;                   // how far his body tilts
  const D = { x: K.x - ARM * Math.sin(ang), y: Math.min(K.y + ARM * Math.cos(ang), 244) };  // hip at the end of the dive
  const Hd = { x: D.x + ARM * Math.sin(ang), y: D.y - ARM * Math.cos(ang) };                // gloves
  const F = { x: D.x - LEG * Math.sin(ang), y: D.y + LEG * Math.cos(ang) };                 // boots
  const rad = clamp(20 + (0.5 - p) * 16, 14, 28);                      // weaker shot = easier to reach

  let outcome, miss = "";
  if (T.x > G.l + 6 && T.x < G.r - 6 && T.y > G.t + 6 && T.y < G.b) {
    // On target: saved if the keeper's body or gloves are in the way
    outcome = Math.min(distSeg(T, D, Hd), distSeg(T, D, F)) < rad ? "save" : "goal";
  } else if (((Math.abs(T.x - G.l) <= 6 || Math.abs(T.x - G.r) <= 6) && T.y > G.t - 6 && T.y < G.b) ||
             (Math.abs(T.y - G.t) <= 6 && T.x >= G.l - 6 && T.x <= G.r + 6)) {
    outcome = "post";
  } else {
    outcome = "miss"; miss = T.y < G.t - 6 ? "Over the bar!" : "Wide!";
  }
  shot = { T, D, ang, outcome, miss, dur: Math.max(0.42, 1 - 0.55 * p) };   // stronger = faster ball
  state = "run"; runT = 0;
  setHint("");
}

// The foot hits the ball: ball launches and the keeper dives at the same moment
function launch() {
  state = "shot"; shotT = 0;
  keeperStart = { x: 400 + Math.sin(clock * 2.2) * 10, y: 240 };
}
// Ball reaches the goal: decide what happens
function arrive() {
  state = "result"; outT = 0;
  const o = shot.outcome, T = shot.T;
  results.push(o);
  if (o === "goal") { goals++; cheer = 1; netShake = 1; spawnConfetti(); }
  ball.x = T.x; ball.y = T.y;
  if (o === "save") { ball.vx = rnd(-130, 130); ball.vy = -190; }
  if (o === "post") { ball.vx = (T.x < 400 ? 1 : -1) * rnd(60, 140); ball.vy = -120; }
  const text = { goal: "GOAL!", save: "SAVED!", post: "OFF THE POST!", miss: "MISSED!" }[o];
  const color = { goal: "#ffd23f", save: "#4cc9f0", post: "#ff9f1c", miss: "#ff6b6b" }[o];
  banner = { text, color };
  setHint({ goal: "Goal! What a strike.", save: "Saved! The keeper guessed right.",
            post: "Off the post! So close.", miss: shot.miss }[o]);
  updateHud();
}

// ---------- Update (runs every frame) ----------
function update(dt) {
  clock += dt; cheer = Math.max(0, cheer - dt * 0.6); netShake = Math.max(0, netShake - dt * 2.5);
  confetti.forEach((c) => { c.vy += 500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += dt * 8; });
  confetti = confetti.filter((c) => c.y < H + 20);

  if (state === "aim") {                       // crosshair sweeps left-right AND up-down
    aimT += dt;
    aim.x = 400 + 190 * Math.sin(aimT * 2.3);
    aim.y = 207 + 66 * Math.sin(aimT * 1.6 + 1);
  } else if (state === "power") {              // power bar fills and empties
    powerT += dt; power = tri(powerT * 0.75);
  } else if (state === "run") {
    runT += dt; if (runT >= RUN) { state = "kick"; kickT = 0; }
  } else if (state === "kick") {
    kickT += dt; if (kickT >= 0.16) launch();
  } else if (state === "shot") {
    kickT += dt; shotT += dt;
    const t = Math.min(1, shotT / shot.dur);
    ball.x = lerp(SPOT.x, shot.T.x, t);
    ball.y = lerp(SPOT.y, shot.T.y, t) - Math.sin(Math.PI * t) * (18 + 40 * power);   // little arc
    ball.r = lerp(16, 7, t); ball.spin += 0.4;
    if (shotT >= shot.dur) arrive();
  } else if (state === "result") {
    kickT += dt; outT += dt; ball.spin += 0.3;
    const o = shot.outcome;
    if (o === "goal") {                         // ball settles in the net
      const q = easeOut(Math.min(1, outT / 0.4));
      ball.x = shot.T.x + (shot.T.x - 400) * 0.12 * q; ball.y = shot.T.y + 14 * q; ball.r = 7 - 1.5 * q;
    } else if (o === "miss") {                  // ball keeps flying past the goal
      const t = 1 + outT / shot.dur;
      ball.x = lerp(SPOT.x, shot.T.x, t); ball.y = lerp(SPOT.y, shot.T.y, t); ball.r = Math.max(2, lerp(16, 7, t));
    } else {                                    // save / post: ball bounces away
      ball.vy += 520 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.y > 285 && ball.vy > 0) { ball.y = 285; ball.vy *= -0.45; }
      ball.r = Math.min(14, 7 + outT * 5);
    }
    if (outT > RESULT_TIME) shotNo < TOTAL ? nextShot() : endGame();
  }
}

// ---------- Drawing ----------
const sc = (y) => 0.18 + (0.82 * (y - 140)) / 360;   // perspective: how big things look at screen height y

function drawBackground() {
  let g = ctx.createLinearGradient(0, 0, 0, 140);    // night sky
  g.addColorStop(0, "#070d24"); g.addColorStop(1, "#2a4a9a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 150);
  [[90, 20], [710, 20]].forEach(([x, y]) => {         // floodlights
    const r = ctx.createRadialGradient(x, y, 2, x, y, 150);
    r.addColorStop(0, "rgba(255,255,230,.85)"); r.addColorStop(1, "rgba(255,255,230,0)");
    ctx.fillStyle = r; ctx.fillRect(x - 150, y - 150, 300, 300);
  });
  ctx.fillStyle = "#10142e"; ctx.fillRect(0, 22, W, 100);   // stands
  crowd.forEach((c) => {                                    // crowd bobs, and jumps when you score
    ctx.fillStyle = c.c; ctx.beginPath();
    ctx.arc(c.x, c.y + Math.sin(clock * (3 + cheer * 6) + c.p) * (1.2 + 5 * cheer), 4.5, 0, 7); ctx.fill();
  });
  ["#e63946", "#ffd166", "#06d6a0", "#4361ee"].forEach((c, i) => {   // advertising boards
    for (let x = i * 100; x < W; x += 400) { ctx.fillStyle = c; ctx.fillRect(x, 120, 100, 20); }
  });
  ctx.fillStyle = "#2f8f46"; ctx.fillRect(0, 140, W, H - 140);       // pitch
  for (let i = -8; i < 8; i++) {                                     // mown stripes, narrowing toward the horizon
    if (i % 2) continue;
    const a = i * 110 - 55, b = a + 110;
    ctx.fillStyle = "#36a04f"; ctx.beginPath();
    ctx.moveTo(400 + a * sc(140), 140); ctx.lineTo(400 + b * sc(140), 140);
    ctx.lineTo(400 + b, H); ctx.lineTo(400 + a, H); ctx.fill();
  }
  g = ctx.createLinearGradient(0, 140, 0, 260);                      // far grass is darker
  g.addColorStop(0, "rgba(0,0,0,.3)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 140, W, 120);
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.fillRect(0, G.b - 1, W, 3);                                    // goal line
  ctx.fillRect(0, 349, W, 3);                                        // six-yard line
  ctx.beginPath(); ctx.ellipse(SPOT.x, SPOT.y + 12, 7, 3, 0, 0, 7); ctx.fill();   // penalty spot
}

function drawNet() {
  ctx.save();
  ctx.translate(Math.sin(clock * 55) * 3 * netShake, 0);             // net shakes after a goal
  const bl = 268, br = 532, bt = 162, bb = 263;                      // back of the net (further away = smaller)
  ctx.fillStyle = "rgba(8,10,25,.4)"; ctx.fillRect(bl, bt, br - bl, bb - bt);
  ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = bl; x <= br; x += 16.5) { ctx.moveTo(x, bt); ctx.lineTo(x, bb); }
  for (let y = bt; y <= bb; y += 12.6) { ctx.moveTo(bl, y); ctx.lineTo(br, y); }
  [[G.l, G.t, bl, bt], [G.r, G.t, br, bt], [G.l, G.b, bl, bb], [G.r, G.b, br, bb]]
    .forEach(([x1, y1, x2, y2]) => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); });
  ctx.stroke(); ctx.restore();
}

function drawFrame() {            // posts and crossbar
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 8; ctx.lineCap = "square"; ctx.lineJoin = "miter";
  ctx.beginPath(); ctx.moveTo(G.l, G.b); ctx.lineTo(G.l, G.t); ctx.lineTo(G.r, G.t); ctx.lineTo(G.r, G.b); ctx.stroke();
}

function drawBall() {
  const b = ball;
  let gy = state === "shot" ? lerp(SPOT.y, G.b, Math.min(1, shotT / shot.dur)) : state === "result" ? null : b.y + b.r * 0.85;
  if (gy !== null) { ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(b.x, gy, b.r * 1.1, b.r * 0.35, 0, 0, 7); ctx.fill(); }
  const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r);
  g.addColorStop(0, "#fff"); g.addColorStop(1, "#c9ced6");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
  ctx.fillStyle = "#1d2330";                                          // black patches spin with the ball
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * b.r * 0.58, b.y + Math.sin(a) * b.r * 0.58, b.r * 0.24, 0, 7); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.26, 0, 7); ctx.fill();
  ctx.strokeStyle = "#555"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.stroke();
}

// Keeper: idle sway, then dives toward his random target when the shot is taken
function keeperPose() {
  if (state === "shot" || state === "result") {
    const e = state === "result" ? 1 : easeOut(clamp(shotT / (shot.dur * 0.92), 0, 1));
    return { x: lerp(keeperStart.x, shot.D.x, e), y: lerp(keeperStart.y, shot.D.y, e) - Math.sin(Math.PI * e) * 12, ang: shot.ang * e, up: e };
  }
  return { x: 400 + Math.sin(clock * 2.2) * 10, y: 240, ang: 0, up: 0 };
}
function drawKeeper() {
  const k = keeperPose();
  ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath();
  ctx.ellipse(k.x + k.ang * 20, G.b + 2, 26 + Math.abs(k.ang) * 20, 6, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.ang); ctx.lineCap = "round";
  ctx.strokeStyle = "#1b1b1b"; ctx.lineWidth = 13;                    // legs
  ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-9, LEG); ctx.moveTo(7, 0); ctx.lineTo(9, LEG); ctx.stroke();
  ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(-9, LEG + 3, 8, 4, 0, 0, 7); ctx.ellipse(9, LEG + 3, 8, 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffbe0b"; rr(-17, -46, 34, 48, 8); ctx.fill();    // shirt
  ctx.fillStyle = "#fb8500"; ctx.fillRect(-17, -22, 34, 6);
  ctx.fillStyle = "#e0ac80"; ctx.beginPath(); ctx.arc(0, -58, 10, 0, 7); ctx.fill();   // head
  ctx.fillStyle = "#2b1d12"; ctx.beginPath(); ctx.arc(0, -60, 10.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(-3.5, -57, 1.4, 0, 7); ctx.arc(3.5, -57, 1.4, 0, 7); ctx.fill();
  [-1, 1].forEach((s) => {                                            // arms: bent at the sides -> stretched up
    const hx = lerp(s * 30, s * 8, k.up), hy = lerp(-20, -ARM, k.up);
    ctx.strokeStyle = "#ffbe0b"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(s * 17, -40); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = "#57cc99"; ctx.beginPath(); ctx.arc(hx, hy, 7.5, 0, 7); ctx.fill();   // gloves
    ctx.strokeStyle = "#1b6b4a"; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.restore();
}

// Player seen from behind: stands, runs up, winds the leg back, kicks
function drawPlayer() {
  let x = P0.x, y = P0.y, ph = 0, mode = "stand", bk = 0, kk = 0;
  if (state === "run") {
    const u = clamp(runT / RUN, 0, 1);
    x = lerp(P0.x, P1.x, u); y = lerp(P0.y, P1.y, u); ph = u * 17;
    if (u < 0.78) mode = "run"; else { mode = "wind"; bk = (u - 0.78) / 0.22; }
  } else if (state === "kick" || state === "shot" || state === "result") {
    x = P1.x; y = P1.y; mode = "kick"; kk = smooth(clamp(kickT / 0.22, 0, 1));
  }
  const bob = mode === "run" ? Math.abs(Math.sin(ph)) * 3 : mode === "stand" ? Math.sin(clock * 2) * 0.8 : 0;
  const hip = y - 62 - bob, sh = hip - 56;
  let fl = { x: x - 9, y }, fr = { x: x + 9, y }, hl = { x: x - 28, y: sh + 40 }, hr = { x: x + 28, y: sh + 40 };
  if (mode === "run") {
    const a = Math.sin(ph), b = -a;
    fl.y = y - a * 10 - Math.max(0, a) * 6; fr.y = y - b * 10 - Math.max(0, b) * 6;
    hl.y = sh + 38 + a * 10; hr.y = sh + 38 - a * 10;
  } else if (mode === "wind") {
    fr = { x: x + 4, y: y + 22 * bk }; hl = { x: x - 34, y: sh + 30 }; hr = { x: x + 26, y: sh + 44 };
  } else if (mode === "kick") {
    fr = { x: lerp(x + 4, x + 28, kk), y: lerp(y + 22, y - 34, kk) }; hl = { x: x - 46, y: sh + 16 }; hr = { x: x + 22, y: sh + 46 };
  }
  ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(x, y + 4, 36, 8, 0, 0, 7); ctx.fill();
  ctx.lineCap = "round";
  [[-8, fl], [8, fr]].forEach(([dx, f]) => {                          // legs: white shorts, red socks, black boots
    const hx = x + dx, hy = hip + 8, kx = lerp(hx, f.x, 0.5), ky = lerp(hy, f.y, 0.5);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = "#d62839"; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(f.x, f.y); ctx.stroke();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(f.x, f.y + 2, 8, 4.5, 0, 0, 7); ctx.fill();
  });
  ctx.fillStyle = "#fff"; ctx.fillRect(x - 17, hip - 2, 34, 20);      // shorts
  ctx.fillStyle = "#d62839"; ctx.beginPath();                          // shirt
  ctx.moveTo(x - 22, sh); ctx.lineTo(x + 22, sh); ctx.lineTo(x + 16, hip + 2); ctx.lineTo(x - 16, hip + 2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "bold 26px Arial"; ctx.textAlign = "center"; ctx.fillText("10", x, sh + 34);
  [[-22, hl], [22, hr]].forEach(([dx, h]) => {                        // arms: red sleeve, skin forearm
    const sx = x + dx, sy = sh + 4, mx = lerp(sx, h.x, 0.45), my = lerp(sy, h.y, 0.45);
    ctx.strokeStyle = "#d62839"; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mx, my); ctx.stroke();
    ctx.strokeStyle = "#d9a066"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(h.x, h.y); ctx.stroke();
  });
  ctx.fillStyle = "#d9a066"; ctx.fillRect(x - 5, sh - 9, 10, 11);      // neck
  ctx.beginPath(); ctx.arc(x - 13, sh - 17, 3.5, 0, 7); ctx.arc(x + 13, sh - 17, 3.5, 0, 7); ctx.fill();   // ears
  ctx.fillStyle = "#1e140d"; ctx.beginPath(); ctx.arc(x, sh - 18, 14, 0, 7); ctx.fill();                    // back of head (hair)
}

function reticle(x, y, color, alpha, pulse) {      // aiming crosshair
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3; ctx.lineCap = "round";
  const r = 16 + pulse;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.beginPath();
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => { ctx.moveTo(x + dx * (r - 6), y + dy * (r - 6)); ctx.lineTo(x + dx * (r + 9), y + dy * (r + 9)); });
  ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); ctx.restore();
}

function drawPower() {
  if (!["power", "run", "kick", "shot"].includes(state)) return;
  const x = 738, y = 250, w = 24, h = 210;
  ctx.save(); ctx.globalAlpha = state === "shot" ? Math.max(0, 1 - shotT / shot.dur) : 1;
  ctx.fillStyle = "rgba(0,0,0,.55)"; rr(x - 8, y - 28, w + 16, h + 56, 10); ctx.fill();
  const g = ctx.createLinearGradient(0, y + h, 0, y);
  g.addColorStop(0, "#2ecc71"); g.addColorStop(0.6, "#f1c40f"); g.addColorStop(1, "#e74c3c");
  ctx.fillStyle = "#222"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = g; ctx.fillRect(x, y + h * (1 - power), w, h * power);
  ctx.fillStyle = "#fff"; ctx.fillRect(x - 6, y + h * (1 - power) - 2, w + 12, 4);
  ctx.font = "bold 13px Arial"; ctx.textAlign = "center";
  ctx.fillText("POWER", x + w / 2, y - 10); ctx.fillText(Math.round(power * 100) + "%", x + w / 2, y + h + 20);
  ctx.restore();
}

function drawBanner() {
  if (state !== "result" || !banner) return;
  const s = easeBack(Math.min(1, outT / 0.35));
  ctx.save(); ctx.translate(400, 350); ctx.rotate(-0.06); ctx.scale(s, s);
  ctx.font = `900 ${banner.text.length > 8 ? 62 : 96}px Impact, "Arial Black", sans-serif`;
  ctx.textAlign = "center"; ctx.lineJoin = "round"; ctx.lineWidth = 10; ctx.strokeStyle = "#000"; ctx.strokeText(banner.text, 0, 0);
  ctx.fillStyle = banner.color; ctx.fillText(banner.text, 0, 0); ctx.restore();
}

function spawnConfetti() {
  for (let i = 0; i < 70; i++)
    confetti.push({ x: rnd(250, 550), y: rnd(120, 200), vx: rnd(-160, 160), vy: rnd(-260, -60),
      c: ["#ffd23f", "#ff6b6b", "#4cc9f0", "#80ed99", "#fff"][i % 5], a: rnd(0, 6), s: rnd(4, 8) });
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawBackground(); drawNet();
  const ballBehind = state === "result" && shot && shot.outcome === "goal";   // goals end up behind the keeper
  if (ballBehind) drawBall();
  drawKeeper();
  if (!ballBehind) drawBall();
  drawFrame(); drawPlayer();
  if (state === "aim") reticle(aim.x, aim.y, "#fff", 1, Math.sin(clock * 8) * 2);
  else if (locked && ["power", "run", "kick"].includes(state)) reticle(locked.x, locked.y, "#ffd23f", 1, 0);
  else if (locked && state === "shot") reticle(locked.x, locked.y, "#ffd23f", Math.max(0, 1 - shotT / shot.dur), 0);
  drawPower(); drawBanner();
  confetti.forEach((c) => { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.fillStyle = c.c; ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2); ctx.restore(); });
}

// ---------- Main loop and controls ----------
let last = performance.now();
function frame(now) {
  update(Math.min(0.05, (now - last) / 1000)); last = now;
  draw(); requestAnimationFrame(frame);
}

cv.addEventListener("pointerdown", action);                           // click / tap the pitch
window.addEventListener("keydown", (e) => { if (e.code === "Space") { e.preventDefault(); action(); } });
window.addEventListener("keyup", (e) => { if (e.code === "Space") e.preventDefault(); });
$("play").onclick = (e) => { e.currentTarget.blur(); startGame(); };
$("ovPlay").onclick = (e) => { e.currentTarget.blur(); startGame(); };
$("reset").onclick = (e) => { e.currentTarget.blur(); resetGame(); };

renderGames(); resetGame();
requestAnimationFrame(frame);
