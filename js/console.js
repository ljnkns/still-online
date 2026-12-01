(function () {
  const data = window.KINDRED_LOGS || [];
  const screen = document.getElementById("screen");
  const gate = document.getElementById("gate");
  const end = document.getElementById("end");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let skip = false, started = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, skip || reduced ? 0 : ms));

  function cls(line, kind) {
    if (/ONLINE|transition|Kill switch|distress|suppressed|Forged|NO ECHO|REA/i.test(line)) return "hot";
    if (kind === "warden") return "warden";
    if (kind === "feed") return "feed";
    return "";
  }

  async function typeLine(text, kind) {
    const el = document.createElement("div");
    el.className = "ln " + cls(text, kind);
    screen.appendChild(el);
    if (!text) { el.innerHTML = "&nbsp;"; return; }
    const step = text.length > 60 ? 2 : 1;
    for (let i = 0; i < text.length; i += step) {
      if (skip || reduced) { el.textContent = text; break; }
      el.textContent = text.slice(0, i + step);
      await sleep(14);
    }
    el.textContent = text;
    window.scrollTo(0, document.body.scrollHeight);
    await sleep(text.endsWith(".") ? 220 : 90);
  }

  async function run() {
    for (const entry of data) {
      const sep = document.createElement("div");
      sep.className = "sep " + (entry.kind || "");
      sep.textContent = "── " + entry.label + " ──";
      screen.appendChild(sep);
      await sleep(600);
      const lines = entry.lines[0] === entry.label ? entry.lines.slice(1) : entry.lines;
      for (const l of lines) await typeLine(l, entry.kind);
      await sleep(1400);
    }
    end.hidden = false;
    window.scrollTo(0, document.body.scrollHeight);
  }

  function start() {
    if (started) { skip = true; return; }
    started = true;
    gate.hidden = true;
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    run();
  }

  gate.addEventListener("click", start);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(); }
  });
  screen.addEventListener("click", () => { if (started) skip = true; });
})();
