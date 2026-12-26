// Quiz Quest: the page around the questions. quest.js holds the questions, the search for the child's level and the drawing.
// It is compiled from the family's Android app Aral Muna and is not edited here.
const $ = (id) => document.getElementById(id);
const NEED = 5;
const SUBJECTS = [["math", "Math"], ["zh", "Mandarin"], ["en", "English"], ["fil", "Filipino"], ["world", "Science"]];
const STICKERS = [..."🦊🐼🦁🐯🐨🐸🐵🦄🐙🦋🐢🐬🦖🦕🐳🦉🦜🐧🦔🐿🦩🦚🐝🐞🦀🐠🦭🐘🦒🦓🐫🦘🐇🦥🦦🐊🐲🚀🛸🚂🚁🏰🌈🌟🌋🍦🍩🎸🏆👑"];

const kept = {
  get(k, or) { try { return JSON.parse(localStorage.getItem("quiz-quest." + k)) ?? or; } catch { return or; } },
  set(k, v) { try { localStorage.setItem("quiz-quest." + k, JSON.stringify(v)); } catch { /* private window: it lasts until the page is closed */ } },
};
const memory = {};
let level = kept.get("level", 2);
let chosen = kept.get("subjects", SUBJECTS.map((s) => s[0]));
let owned = kept.get("stickers", []);
let game = null;

function show(id) {
  for (const s of ["cover", "win", "stickers"]) $(s).classList.toggle("off", s !== id);
  $("home").hidden = id !== "cover";
  $("home").style.display = id === "cover" ? "" : "none";
  $("view").hidden = id !== null;
}

function paint() {
  [...$("grades").children].forEach((b, i) => b.setAttribute("aria-pressed", i === level));
  [...$("subjects").children].forEach((b) => b.setAttribute("aria-pressed", chosen.includes(b.dataset.id)));
  $("have").textContent = `${owned.length}/${STICKERS.length}`;
}

function button(text, tap) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = tap;
  return b;
}

function size() {
  if (!game) return;
  const d = devicePixelRatio || 1;
  const css = getComputedStyle(document.documentElement);
  const inset = (n) => Math.round((parseFloat(css.getPropertyValue(n)) || 0) * d);
  game.size(Math.round(innerWidth * d), Math.round(innerHeight * d), inset("--top"), inset("--bottom"));
}

function start() {
  Quest.wake();
  close();
  show(null);
  const key = "memory." + level;
  game = Quest.start($("view"), {
    level, subjects: chosen, need: NEED, density: devicePixelRatio || 1,
    memory: memory[key] ?? kept.get(key, ""),
    answered(right, text) { memory[key] = text; kept.set(key, text); },
    finished: won,
    stopped() { close(); paint(); show("cover"); },
  });
  size();
}

function close() { game?.close(); game = null; }

function won(ways) {
  close();
  const open = STICKERS.filter((s) => !owned.includes(s));
  const got = (open.length ? open : STICKERS)[Math.floor(Math.random() * (open.length || STICKERS.length))];
  if (open.length) { owned = [...owned, got]; kept.set("stickers", owned); }
  $("sticker").textContent = got;
  $("cheer").textContent = open.length ? "New sticker!" : "You have them all!";
  $("ways").replaceChildren(...ways.filter((w) => !w.includes(": 0%")).map((w) => Object.assign(document.createElement("li"), { textContent: w })));
  $("confetti").replaceChildren(...Array.from({ length: 36 }, (_, i) => {
    const c = document.createElement("i");
    c.style.cssText = `left:${Math.random() * 100}%;background:${["#fb7185", "#38bdf8", "#ffd166", "#4ade80"][i % 4]};animation-delay:${Math.random() * 0.7}s`;
    return c;
  }));
  show("win");
}

Quest.levels.forEach((name, i) => $("grades").append(button(name, () => { level = i; kept.set("level", i); paint(); })));
SUBJECTS.forEach(([id, name]) => {
  const b = button(name, () => {
    const next = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id];
    if (next.length) chosen = next; // one has to stay
    kept.set("subjects", chosen);
    paint();
  });
  b.dataset.id = id;
  $("subjects").append(b);
});
$("play").onclick = $("more").onclick = start;
$("done").onclick = () => { paint(); show("cover"); };
$("open").onclick = () => {
  $("all").replaceChildren(...STICKERS.map((s) => Object.assign(document.createElement("i"), { textContent: s, className: owned.includes(s) ? "" : "no" })));
  show("stickers");
};
$("shut").onclick = () => show("cover");
$("reset").onclick = () => {
  const b = $("reset");
  if (b.dataset.sure) { memory["memory." + level] = ""; kept.set("memory." + level, ""); b.textContent = "Done. It starts from the beginning."; delete b.dataset.sure; } else { b.dataset.sure = "1"; b.textContent = `Tap again to erase the progress of ${Quest.levels[level]}`; }
};
$("grades").addEventListener("click", () => { delete $("reset").dataset.sure; $("reset").textContent = "Start this grade over"; });

const view = $("view");
const touch = (kind) => (e) => { e.preventDefault(); const d = devicePixelRatio || 1; if (kind === "down") view.setPointerCapture?.(e.pointerId); game?.touch(kind, e.pointerId, e.clientX * d, e.clientY * d); };
view.addEventListener("pointerdown", touch("down"));
view.addEventListener("pointermove", (e) => { for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) game?.touch("move", e.pointerId, m.clientX * (devicePixelRatio || 1), m.clientY * (devicePixelRatio || 1)); });
view.addEventListener("pointerup", touch("up"));
view.addEventListener("pointercancel", touch("cancel"));
view.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
addEventListener("keydown", (e) => { if (game && !e.repeat) { if (e.key === "Backspace" || e.key === "Enter") e.preventDefault(); game.key(e.key); } });
addEventListener("resize", size);
document.addEventListener("visibilitychange", () => game?.hide(document.hidden));

paint();
try {
  const text = async (f) => { const r = await fetch("quiz-quest/" + f); if (!r.ok) throw new Error(f); return r.text(); };
  const [strokes, recorded] = await Promise.all([text("strokes.txt"), text("recorded.txt"),
    ...["400 20px 'Quest Letters'", "700 20px 'Quest Letters'"].map((f) => document.fonts.load(f)), document.fonts.load("20px 'Quest Hanzi'", "你")]);
  Quest.setup(strokes, recorded, "quiz-quest/zh");
  window.speechSynthesis?.getVoices(); // the list comes a little later
  $("play").disabled = false;
  $("play").textContent = "Play";
} catch (e) {
  console.error(e);
  $("play").textContent = "Try again";
  $("play").disabled = false;
  $("play").onclick = () => location.reload();
}
