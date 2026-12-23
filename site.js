(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, save = navigator.connection && navigator.connection.saveData;

  /* first screen: the blow plays once, then the gloves hang and sway for ever */
  const hero = $(".hero"), film = $(".film"), vi = $(".v-in"), vl = $(".v-loop"), tall = matchMedia("(max-aspect-ratio: 1/1)"); let seen = true, stage = 0;
  const src = n => `film/${tall.matches ? "p" : "d"}-${n}.mp4`, quiet = () => { film.classList.remove("wait"); stage = 3; };
  const sway = () => { stage = 2; vl.currentTime = 0; const p = vl.play(); if (p) p.then(() => vl.classList.add("on")).catch(() => {}); };
  if (!save) {
    vl.preload = "auto"; vl.src = src("loop");
    if (calm) vl.addEventListener("canplay", () => stage === 0 && sway(), { once: true });
    else {
      film.classList.add("wait"); vi.poster = `img/first-${tall.matches ? "p" : "d"}.webp`; vi.classList.add("on"); vi.preload = "auto"; vi.src = src("in"); stage = 1;
      vi.addEventListener("ended", () => { sway(); setTimeout(() => film.classList.remove("wait"), 300); }); vi.addEventListener("error", () => { vi.classList.remove("on"); quiet(); });
      const p = vi.play(); if (p) p.catch(() => { vi.classList.remove("on"); quiet(); });
      setTimeout(() => { if (stage === 1 && vi.currentTime < .05) { vi.classList.remove("on"); quiet(); } }, 6000);      // a very slow network: the finished picture instead of waiting
    }
    tall.addEventListener("change", () => { vi.classList.remove("on"); vi.pause(); film.classList.remove("wait"); vl.classList.remove("on"); vl.src = src("loop"); vl.addEventListener("canplay", sway, { once: true }); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && seen && stage === 2) vl.play().catch(() => {}); });
  }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (stage === 2) seen ? vl.play().catch(() => {}) : vl.pause(); }, { rootMargin: "60px" }).observe(hero);

  /* header, dock */
  new IntersectionObserver(([e]) => root.classList.toggle("past", !e.isIntersecting), { rootMargin: "-14% 0px 0px" }).observe(hero);
  new IntersectionObserver(([e]) => root.classList.toggle("end", e.isIntersecting), { rootMargin: "0px 0px -45%" }).observe($(".place"));

  /* things come in once */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12%" }); $$("[data-in]").forEach(e => e.closest(".place") || io.observe(e));
  const ip = new IntersectionObserver(([e]) => { if (e.isIntersecting) { ip.disconnect(); $$(".place [data-in]").forEach((x, i) => setTimeout(() => x.classList.add("in"), i * 110)); } }, { rootMargin: "0px 0px -45%" }); ip.observe($(".place"));

  /* prices */
  const tabs = $$(".tabs button"), pick = (b, f) => {
    const k = b.id.slice(4); tabs.forEach(t => { const on = t === b; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; }); $$(".panel").forEach(p => p.classList.toggle("on", p.id === "p-" + k));
    $$(".side").forEach(s => $$("img", s).forEach(i => { const on = i.dataset.k === k; i.classList.toggle("was", !on && i.classList.contains("on")); i.classList.toggle("on", on); })); if (f) b.focus();
  };
  tabs.forEach((b, i) => { b.onclick = () => pick(b); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } }; });

  /* works: the row starts in the middle and drifts by itself until it is touched */
  const band = $(".band"); let on = false, held = 0, pos = 0, dir = 1, raf = 0, last = 0;
  const mid = () => { const c = band.querySelectorAll("li")[4]; pos = c.offsetLeft - band.offsetLeft + c.offsetWidth / 2 - band.clientWidth / 2; band.scrollLeft = pos; }; mid(); addEventListener("load", mid, { once: true });
  const drift = t => { raf = 0; const dt = Math.min(50, t - last); last = t; if (!held && !calm) { pos += dir * dt * .026; const m = band.scrollWidth - band.clientWidth; if (pos > m || pos < 0) { dir = -dir; pos = Math.max(0, Math.min(m, pos)); } band.scrollLeft = pos; } else pos = band.scrollLeft; if (on) raf = requestAnimationFrame(drift); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(drift); } }).observe(band);
  let let_ = 0; const hold = () => { held = 1; clearTimeout(let_); }, free = () => { clearTimeout(let_); let_ = setTimeout(() => { pos = band.scrollLeft; held = 0; }, 2200); };
  band.addEventListener("touchstart", hold, { passive: true }); band.addEventListener("touchend", free, { passive: true }); band.addEventListener("wheel", e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { hold(); free(); } }, { passive: true }); band.addEventListener("focus", hold); band.addEventListener("blur", free);
  let x0 = null, s0 = 0, v = 0, xl = 0; band.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.button) return; hold(); x0 = xl = e.clientX; s0 = band.scrollLeft; v = 0; band.setPointerCapture(e.pointerId); band.classList.add("drag"); });
  band.addEventListener("pointermove", e => { if (x0 === null) return; band.scrollLeft = s0 - (e.clientX - x0); v = .7 * v + .3 * (xl - e.clientX); xl = e.clientX; });
  const up = () => { if (x0 === null) return; x0 = null; band.classList.remove("drag"); const go = () => { if (Math.abs(v) < .3 || x0 !== null) return free(); band.scrollLeft += v; v *= .94; requestAnimationFrame(go); }; go(); }; band.addEventListener("pointerup", up); band.addEventListener("pointercancel", up);

  /* ropes of the ring: three strings, they answer to the cursor, the finger and the scroll */
  const cv = $(".ropes"), g = cv.getContext("2d"), N = 64, R = [0, 1, 2].map(() => ({ y: new Float32Array(N), v: new Float32Array(N) })); let W = 0, H = 0, D = 1, run = false, idle = 0, rr = 0;
  const COL = [["#3a1b0c", "#b3683c", "#f0be98"], ["#54402c", "#dcc6a6", "#fff6e6"], ["#3a1b0c", "#b3683c", "#f0be98"]];
  const size = () => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; draw(); };
  const yy = k => H * (.22 + .28 * k);
  function draw() {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); const th = Math.max(13, Math.min(25, W * .0155)), post = Math.max(26, W * .036), X = i => i / (N - 1) * W;
    const path = (r, y, o) => { g.beginPath(); g.moveTo(0, y + r[0] + o); for (let i = 1; i < N - 1; i++) { const a = X(i), b = X(i + 1); g.quadraticCurveTo(a, y + r[i] + o, (a + b) / 2, y + (r[i] + r[i + 1]) / 2 + o); } g.lineTo(W, y + r[N - 1] + o); };
    R.forEach((r, k) => { const y = yy(k); g.lineCap = "round"; path(r.y, y, th * 1.5); g.strokeStyle = "rgba(0,0,0,.34)"; g.lineWidth = th * 1.2; g.stroke(); });
    for (const q of [.31, .69]) { const i = Math.round(q * (N - 1)), x = q * W, w = th * .62; g.beginPath(); g.moveTo(x, yy(0) + R[0].y[i]); g.lineTo(x, yy(1) + R[1].y[i]); g.lineTo(x, yy(2) + R[2].y[i]); g.strokeStyle = "#0b0705"; g.lineWidth = w + 3; g.stroke(); g.strokeStyle = "#3b2a20"; g.lineWidth = w; g.stroke(); }
    R.forEach((r, k) => { const y = yy(k), c = COL[k]; path(r.y, y, 0); g.strokeStyle = c[0]; g.lineWidth = th; g.stroke(); path(r.y, y, -th * .10); g.strokeStyle = c[1]; g.lineWidth = th * .66; g.stroke(); path(r.y, y, -th * .24); g.strokeStyle = c[2]; g.globalAlpha = .62; g.lineWidth = th * .16; g.stroke(); g.globalAlpha = 1; });
    for (const q of [.31, .69]) R.forEach((r, k) => { const i = Math.round(q * (N - 1)), x = q * W, y = yy(k) + r.y[i], w = th * .9; g.fillStyle = "#120b08"; g.beginPath(); g.roundRect(x - w / 2, y - th * .72, w, th * 1.44, 3); g.fill(); g.fillStyle = "rgba(255,225,200,.16)"; g.fillRect(x - w / 2 + 2, y - th * .5, w - 4, th * .22); });
    for (const s of [0, 1]) { const x = s ? W - post : 0, l = g.createLinearGradient(x, 0, x + post, 0); [[0, "#0a0604"], [s ? .3 : .7, "#4a2a1a"], [s ? .42 : .58, "#8a5232"], [1, "#0a0604"]].sort((a, b) => a[0] - b[0]).forEach(([o, c]) => l.addColorStop(o, c)); g.fillStyle = l; g.beginPath(); g.roundRect(x - (s ? 0 : 12), H * .06, post + 12, H * .88, 12); g.fill(); g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 2; for (const q of [.36, .64]) { g.beginPath(); g.moveTo(x, H * q); g.lineTo(x + post, H * q); g.stroke(); } }
  }
  function step() {
    rr = 0; let e = 0;
    for (let s = 0; s < 3; s++) R.forEach((r, k) => { for (let i = 1; i < N - 1; i++) r.v[i] = (r.v[i] + .23 * (r.y[i - 1] + r.y[i + 1] - 2 * r.y[i]) - .0016 * r.y[i]) * .9942; for (let i = 1; i < N - 1; i++) r.y[i] += r.v[i]; });
    R.forEach(r => { for (let i = 0; i < N; i++) e = Math.max(e, Math.abs(r.y[i]), Math.abs(r.v[i]) * 8); }); draw(); if (run && e > .12) rr = requestAnimationFrame(step); else idle = 1;
  }
  const wake = () => { if (run && !rr) rr = requestAnimationFrame(step); };
  const hit = (k, x, p, w = 3.2) => { const c = x * (N - 1); for (let i = 1; i < N - 1; i++) R[k].v[i] += 1.55 * p * Math.exp(-(((i - c) / w) ** 2)); wake(); };
  let py = null, px = 0; const move = e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = e.clientY - b.top; if (py !== null) R.forEach((r, k) => { const i = Math.max(1, Math.min(N - 2, Math.round(x * (N - 1)))), q = yy(k) + r.y[i]; if ((py - q) * (y - q) <= 0 && py !== y) hit(k, x, Math.max(-5, Math.min(5, (y - py) * .34)), 2.4); }); py = y; px = x; };
  cv.addEventListener("pointermove", move); cv.addEventListener("pointerleave", () => py = null); cv.addEventListener("pointerdown", e => { py = null; move(e); const b = cv.getBoundingClientRect(), y = e.clientY - b.top; const k = [0, 1, 2].sort((a, c) => Math.abs(yy(a) - y) - Math.abs(yy(c) - y))[0]; hit(k, (e.clientX - b.left) / b.width, y < yy(k) ? 5 : -5, 2.6); });
  let sy = scrollY; addEventListener("scroll", () => { if (!run || calm) { sy = scrollY; return; } const d = scrollY - sy; sy = scrollY; if (Math.abs(d) > 3) R.forEach((r, k) => hit(k, .5, -Math.max(-1, Math.min(1, d * .012)) * (1 - .15 * k), 17)); }, { passive: true });
  new IntersectionObserver(([e]) => { const was = run; run = e.isIntersecting; if (run && !was) { calm ? draw() : [0, 1, 2].forEach(k => setTimeout(() => hit(k, .5, k % 2 ? -2.6 : 2.6, 6), k * 90)); } }, { threshold: .35 }).observe(cv);
  new ResizeObserver(size).observe(cv); size();

  /* the front of the house comes a little closer while you scroll */
  const fac = $(".fac img"), pl = $(".place"); if (!calm && fac.animate && "ViewTimeline" in window) fac.animate({ transform: ["scale(1.07)", "scale(1)"] }, { timeline: new ViewTimeline({ subject: pl }), fill: "both", rangeStart: "entry 0%", rangeEnd: "contain 100%" });
})();
