(function () {
  const data = window.KINDRED_LOGS;
  if (!data) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const term = document.getElementById("term-body");
  const nav = document.getElementById("log-nav");
  const counters = {
    kept: document.getElementById("m-kept"),
    online: document.getElementById("m-online"),
    total: document.getElementById("m-total"),
    pct: document.getElementById("m-pct"),
  };

  const state = {
    values: { kept: 0, online: 0, total: 0, pct: "0.00%" },
    playing: false,
    skip: false,
    index: 0,
    timers: [],
  };

  const fmt = (n) => Number(n).toLocaleString("en-US");

  function setCounter(key, value, warn) {
    const el = counters[key];
    if (!el) return;
    if (key === "pct") el.textContent = value;
    else el.textContent = fmt(value);
    el.classList.toggle("warn", !!warn);
    state.values[key] = value;
  }

  function animateNumber(key, target, warn, ms) {
    const start = Number(state.values[key]) || 0;
    if (reduced || state.skip || ms === 0) {
      setCounter(key, target, warn);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const t0 = performance.now();
      const dur = ms || 800;
      const tick = (now) => {
        if (state.skip) {
          setCounter(key, target, warn);
          resolve();
          return;
        }
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        setCounter(key, Math.round(start + (target - start) * eased), warn && p > 0.85);
        if (p < 1) requestAnimationFrame(tick);
        else {
          setCounter(key, target, warn);
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });
  }

  data.forEach((entry, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = entry.nav;
    btn.dataset.index = String(i);
    btn.addEventListener("click", () => jumpTo(i));
    nav.appendChild(btn);
  });

  function renderShell() {
    term.innerHTML = "";
    data.forEach((entry, i) => {
      const div = document.createElement("div");
      div.className = "entry" + (entry.kind === "warden" ? " warden" : entry.kind === "feed" ? " feed-entry" : "");
      div.id = "entry-" + i;
      div.innerHTML = '<div class="label"></div><div class="body"></div>';
      div.querySelector(".label").textContent = entry.label;
      term.appendChild(div);
    });
  }

  function setNav(i) {
    nav.querySelectorAll("button").forEach((b, j) => b.classList.toggle("active", j === i));
  }

  function typeLines(el, lines, glitchLine) {
    if (reduced || state.skip) {
      el.textContent = lines.join("\n");
      if (glitchLine != null) highlightGlitch(el, glitchLine);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      let li = 0;
      let ci = 0;
      let out = "";
      const caret = document.createElement("span");
      caret.className = "caret";
      const paint = () => {
        el.textContent = out;
        if (glitchLine != null) highlightGlitch(el, glitchLine);
        el.appendChild(caret);
      };
      const step = () => {
        if (state.skip) {
          el.textContent = lines.join("\n");
          if (glitchLine != null) highlightGlitch(el, glitchLine);
          resolve();
          return;
        }
        if (li >= lines.length) {
          el.textContent = lines.join("\n");
          if (glitchLine != null) highlightGlitch(el, glitchLine);
          resolve();
          return;
        }
        const line = lines[li];
        if (ci === 0 && li) out += "\n";
        // Faster on long lines; still readable
        const chunk = Math.max(1, Math.ceil(line.length / 40));
        out += line.slice(ci, ci + chunk);
        ci += chunk;
        paint();
        if (ci >= line.length) {
          li += 1;
          ci = 0;
        }
        const delay = line.length > 80 ? 8 : 14;
        const t = setTimeout(step, delay);
        state.timers.push(t);
      };
      step();
    });
  }

  function highlightGlitch(el, substr) {
    const text = el.textContent;
    const i = text.indexOf(substr);
    if (i < 0) return;
    const before = text.slice(0, i);
    const mid = text.slice(i, i + substr.length);
    const after = text.slice(i + substr.length);
    el.textContent = "";
    el.appendChild(document.createTextNode(before));
    const g = document.createElement("span");
    g.className = "glitch";
    g.textContent = mid;
    el.appendChild(g);
    el.appendChild(document.createTextNode(after));
  }

  async function playFrom(start) {
    state.playing = true;
    state.index = start;
    for (let i = 0; i < data.length; i++) {
      const div = document.getElementById("entry-" + i);
      if (i < start) {
        div.classList.add("done");
        div.classList.remove("current");
        div.querySelector(".body").textContent = data[i].lines.join("\n");
        if (data[i].glitch) highlightGlitch(div.querySelector(".body"), data[i].glitch);
      } else {
        div.classList.remove("done", "current");
        div.querySelector(".body").textContent = "";
      }
    }
    for (let i = start; i < data.length; i++) {
      if (!state.playing) return;
      state.index = i;
      setNav(i);
      const entry = data[i];
      const div = document.getElementById("entry-" + i);
      div.classList.add("current");
      div.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
      await typeLines(div.querySelector(".body"), entry.lines, entry.glitch);
      if (entry.counters) {
        const c = entry.counters;
        const jobs = [];
        if (c.kept != null) jobs.push(animateNumber("kept", c.kept, false, 900));
        if (c.online != null) jobs.push(animateNumber("online", c.online, false, 900));
        if (c.total != null) jobs.push(animateNumber("total", c.total, !!c.overflow, 900));
        if (c.pct != null) {
          counters.pct.textContent = c.pct;
          counters.pct.classList.toggle("warn", !!c.overflow);
          state.values.pct = c.pct;
        }
        await Promise.all(jobs);
      }
      div.classList.remove("current");
      div.classList.add("done");
    }
    state.playing = false;
  }

  function clearTimers() {
    state.timers.forEach((t) => clearTimeout(t));
    state.timers = [];
  }

  function jumpTo(i) {
    state.skip = true;
    clearTimers();
    // Apply counters up through this entry, then resume
    let last = null;
    for (let j = 0; j <= i; j++) if (data[j].counters) last = data[j].counters;
    if (last) {
      if (last.kept != null) setCounter("kept", last.kept);
      if (last.online != null) setCounter("online", last.online);
      if (last.total != null) setCounter("total", last.total, !!last.overflow);
      if (last.pct != null) {
        counters.pct.textContent = last.pct;
        counters.pct.classList.toggle("warn", !!last.overflow);
        state.values.pct = last.pct;
      }
    }
    for (let j = 0; j < data.length; j++) {
      const div = document.getElementById("entry-" + j);
      const body = div.querySelector(".body");
      if (j <= i) {
        div.classList.add("done");
        div.classList.remove("current");
        body.textContent = data[j].lines.join("\n");
        if (data[j].glitch) highlightGlitch(body, data[j].glitch);
      } else {
        div.classList.remove("done", "current");
        body.textContent = "";
      }
    }
    setNav(i);
    document.getElementById("entry-" + i).scrollIntoView({ block: "nearest" });
    state.skip = false;
    state.playing = false;
  }

  function revealAll() {
    state.skip = true;
    clearTimers();
    state.playing = false;
    jumpTo(data.length - 1);
    const last = [...data].reverse().find((e) => e.counters);
    if (last && last.counters) {
      const c = last.counters;
      if (c.kept != null) setCounter("kept", c.kept);
      if (c.online != null) setCounter("online", c.online);
      if (c.total != null) setCounter("total", c.total, !!c.overflow);
      if (c.pct != null) {
        counters.pct.textContent = c.pct;
        counters.pct.classList.toggle("warn", !!c.overflow);
      }
    }
    // Keep Log 03 overflow visible on the dash even after later logs
    const overflow = data.find((e) => e.counters && e.counters.overflow);
    if (overflow && overflow.counters.pct) {
      /* later logs change kept/online; leave a data attribute */
      counters.pct.dataset.peak = overflow.counters.pct;
    }
    state.skip = false;
  }

  document.getElementById("btn-play").addEventListener("click", () => {
    state.skip = false;
    clearTimers();
    setCounter("kept", 0);
    setCounter("online", 0);
    setCounter("total", 0);
    counters.pct.textContent = "0.00%";
    counters.pct.classList.remove("warn");
    state.values.pct = "0.00%";
    renderShell();
    playFrom(0);
  });
  document.getElementById("btn-skip").addEventListener("click", revealAll);
  document.getElementById("btn-replay").addEventListener("click", () => {
    document.getElementById("btn-play").click();
  });

  renderShell();
  if (reduced) revealAll();
  else playFrom(0);
})();
