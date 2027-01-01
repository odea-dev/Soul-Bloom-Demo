/* The morning table and the quiet corner. The first thing is chosen from the start and plays when it comes into view; the others play when they are touched. Nothing runs off screen. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, $ = (q, r) => r.querySelector(q), $$ = (q, r) => [...r.querySelectorAll(q)], mouse = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const live = (el, f) => new IntersectionObserver((e) => { const on = e[e.length - 1].isIntersecting; el.classList.toggle("is-live", on); f && f(on); }, { rootMargin: "60px" }).observe(el);
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

  /* ---- table ---- */
  $$("[data-touch]", document).forEach((sec) => {
    const items = $$("[data-obj]", sec), tip = [821, 909], timer = new Map(), move = new Map();
    items.forEach((li) => {
      const ink = $("[data-ink]", li), pen = $("[data-pencil]", li), clock = $(".hx-clock", li), plant = $("[data-plant]", li); move.set(li, () => {});
      if (ink) {
        const len = ink.getTotalLength(); ink.style.strokeDasharray = len + " " + len; ink.style.strokeDashoffset = calm ? 0 : len;
        move.set(li, () => {
          if (calm) return; const at = (x, y) => { pen.style.transform = `translate(${((x - tip[0]) / 294) * 100}%,${((y - tip[1]) / 400) * 100}%)`; }, a = ink.getPointAtLength(0), b = ink.getPointAtLength(len), t0 = performance.now(); ink.style.opacity = 0;
          const go = (now) => {
            const t = now - t0;
            if (t < 420) { const k = ease(t / 420); at(tip[0] + (a.x - tip[0]) * k, tip[1] + (a.y - tip[1]) * k); }
            else if (t < 2120) { const k = (t - 420) / 1700, p = ink.getPointAtLength(len * k); ink.style.opacity = 1; ink.style.strokeDashoffset = len * (1 - k); at(p.x, p.y); }
            else { const k = Math.min(1, (t - 2120) / 520), e = ease(k); ink.style.strokeDashoffset = 0; at(b.x + (tip[0] - b.x) * e, b.y + (tip[1] - b.y) * e); if (k === 1) { pen.style.transform = ""; return; } }
            requestAnimationFrame(go);
          }; ink.style.strokeDashoffset = len; requestAnimationFrame(go);
        });
      }
      if (clock) { let hour = 230, minute = 240; const hands = () => { $("[data-hand=h]", clock).style.setProperty("--a", hour + "deg"); $("[data-hand=m]", clock).style.setProperty("--a", minute + "deg"); }; hands();
        move.set(li, () => { minute += 720; hour += 60; hands(); clock.classList.remove("is-ring"); clock.offsetWidth; clock.classList.add("is-ring"); }); }
      if (plant) { let size = 1; if (!calm) { size = 0.7; plant.style.setProperty("--g", size); }
        move.set(li, () => { size = size >= 1.3 ? 0.55 : size >= 1 ? 1.32 : 1; plant.style.setProperty("--g", size); if (size < 1) setTimeout(() => { size = 1; plant.style.setProperty("--g", 1); }, 700); }); }
    });
    const hold = { book: 2700, clock: 2300, tea: 4300, plant: 1700 };
    const play = (li) => {
      items.forEach((i) => { i.classList.toggle("is-on", i === li); $(".hx-hit", i).setAttribute("aria-pressed", i === li); });
      if (timer.has(li)) return; li.classList.add("is-up"); move.get(li)();
      timer.set(li, setTimeout(() => { timer.delete(li); li.classList.remove("is-up"); }, hold[li.dataset.obj] || 1500));
    };
    const seen = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; seen.disconnect(); setTimeout(() => items[0].classList.contains("is-on") && play(items[0]), 350); }, { threshold: 0.7 });
    if (items[0]) seen.observe($(".hx-hit", items[0]));
    items.forEach((li) => { li.addEventListener("click", () => play(li)); if (mouse) li.addEventListener("pointerenter", () => play(li)); });
    live(sec);
    /* lavender moves aside when the pointer comes close */
    const lav = $$("[data-lav]", sec);
    if (mouse && !calm && lav.length) {
      let last = null, tick = 0;
      sec.addEventListener("pointermove", (e) => { last = e; if (tick) return; tick = requestAnimationFrame(() => { tick = 0; const box = lav[0].offsetParent?.getBoundingClientRect(); if (!box) return; const W = 1200;
        lav.forEach((l) => { const x = last.clientX - box.left - l.offsetLeft - l.offsetWidth / 2, y = last.clientY - box.top - l.offsetTop - l.offsetHeight / 2, d = Math.hypot(x, y) || 1, k = Math.max(0, 1 - d / (W * 0.085));
          if (!k && !l.on) return; l.on = k > 0; l.style.translate = `${((-x / d) * k * W * 0.032).toFixed(1)}px ${((-y / d) * k * W * 0.032).toFixed(1)}px`; l.style.rotate = (x > 0 ? -1 : 1) * k * 24 + "deg"; }); }); }, { passive: true });
      sec.addEventListener("pointerleave", () => lav.forEach((l) => { l.style.translate = l.style.rotate = ""; }));
    }
  });

  /* ---- quiet corner ---- */
  $$("[data-room]", document).forEach((sec) => {
    const dots = $$("[data-dot]", sec), cards = $$("[data-card]", sec), says = $$("[data-say]", sec), step = $("[data-step]", sec), lamp = $("[data-lamp]", sec), room = { gust: 0 };
    const small = JSON.parse(sec.dataset.room || "[]"), lampSay = [lamp.dataset.on, lamp.dataset.off];
    let now = 0, k = 0;
    const show = (n) => {
      if (n === 3 && now !== 3 && small.length) step.textContent = small[k++ % small.length]; if (n === 2) room.gust = 1; now = n;
      [[dots, "dot"], [cards, "card"], [says, "say"]].forEach(([a, d]) => a.forEach((e) => e.classList.toggle("is-on", +e.dataset[d] === n)));
      sec.classList.toggle("on-1", n === 1); sec.classList.toggle("on-2", n === 2);
    };
    const pick = (n) => { if (n !== now || n === 2) show(n); }; show(1);
    [...dots, ...cards].forEach((e) => { const n = +(e.dataset.dot || e.dataset.card); e.addEventListener("click", () => pick(n)); if (mouse) e.addEventListener("pointerenter", () => { if (n !== now) pick(n); }); });
    lamp.addEventListener("click", () => { const on = sec.classList.toggle("is-lit"); lamp.setAttribute("aria-pressed", on); $("span", lamp).textContent = lampSay[+on]; });
    let wake = null; live(sec, (on) => { room.on = on; wake && on && wake(); });

    /* a soft breeze in the leaves and the curtain: one small picture, bent by the graphics card */
    const cv = $("[data-breeze]", sec); if (calm || !cv) return;
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = src; });
    const near = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; near.disconnect(); Promise.all([load(cv.dataset.photo), load(cv.dataset.map)]).then(([a, b]) => {
      const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}"));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, "precision highp float;varying vec2 v;uniform sampler2D P,M;uniform float t,g;void main(){vec2 w=texture2D(M,v).rg;float s=sin(t*1.15+v.y*8.+v.x*5.)+.45*sin(t*2.4+v.x*15.+v.y*4.);float q=t*7.;vec2 d=vec2(s*(.0055+g*.0145)+g*.005*sin(q+v.y*22.),(.5*s+.4*sin(t*1.7+v.x*19.))*(.0022+g*.004))*w.r;d.x+=w.g*(sin(t*.75+v.y*3.+v.x*9.)*(.006+g*.007)+.0025*sin(t*1.6+v.x*40.));vec3 c=texture2D(P,v-d).rgb;float e=smoothstep(0.,.03,min(min(v.x,1.-v.x),1.-v.y));gl_FragColor=vec4(c,1.)*e;}"));
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "a"); const l = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      [a, b].forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach((x) => gl.texParameteri(gl.TEXTURE_2D, x[0], x[1])); });
      const u = (n) => gl.getUniformLocation(p, n), ut = u("t"), ug = u("g"); gl.uniform1i(u("P"), 0); gl.uniform1i(u("M"), 1);
      const fit = () => { const r = Math.min(devicePixelRatio || 1, 2), w = Math.min(736, Math.round(cv.offsetWidth * r)), h = Math.min(1030, Math.round(cv.offsetHeight * r)); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } }; new ResizeObserver(fit).observe(cv); fit();
      let run = 0, t = 0, was = 0, g = 0, lost = false; cv.addEventListener("webglcontextlost", () => { lost = true; cv.style.display = "none"; });
      const draw = (n) => { if (!room.on || lost) { run = 0; return; } const dt = Math.min(0.05, (n - was) / 1000 || 0); was = n; t += dt * (1 + g * 0.9); room.gust = Math.max(0, room.gust - dt / 3.2); g += (room.gust - g) * Math.min(1, dt * 3); gl.uniform1f(ut, t); gl.uniform1f(ug, g); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); requestAnimationFrame(draw); };
      wake = () => { if (!run) { run = 1; was = 0; requestAnimationFrame(draw); } }; if (room.on) wake();
    }).catch(() => {}); }, { rootMargin: "500px" }); near.observe(sec);
  });

  /* ---- the wishing branch: tags hang on strings and swing like small pendulums ---- */
  $$("[data-wish]", document).forEach((sec) => {
    const tags = $$("[data-tag]", sec), says = $$("[data-wish-say] figure", sec), roll = $("[data-wish-scroll]", sec), box = $(".hx-wb__b", sec), P = tags.map((el, i) => ({ el, a: 0, v: 0, f: i * 1.7, x: 0 }));
    let now = 0, on = false, run = 0, was = 0, t = 0;
    const petals = (el) => { if (calm) return; for (let i = 0; i < 3; i++) { const p = new Image(); p.src = "img/grow/petal.webp"; p.className = "hx-petal"; p.alt = ""; p.style.left = el.offsetLeft + Math.random() * el.offsetWidth + "px"; p.style.top = el.offsetTop - 6 + "px"; box.append(p);
      const d = (Math.random() - 0.35) * 90, h = box.offsetHeight * 0.62, r = Math.random() * 200; p.animate([{ transform: `rotate(${r}deg) scale(.6)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${d}px,${h * 0.5}px) rotate(${r + 110}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${d * 0.3}px,${h}px) rotate(${r + 210}deg)`, opacity: 0 }], { duration: 2300 + i * 350, delay: i * 130, easing: "ease-in-out", fill: "both" }).onfinish = () => p.remove(); } };
    const show = (n, soft) => {
      now = (n + says.length) % says.length; says.forEach((s, i) => s.classList.toggle("is-on", i === now)); tags.forEach((b, i) => { b.classList.toggle("is-on", i === now); b.setAttribute("aria-pressed", i === now); });
      const g = tags[now]; if (!g) return; P[now].v += now % 2 ? -75 : 75; petals(g);
      if (!soft && roll.scrollWidth > roll.clientWidth + 4) roll.scrollTo({ left: g.offsetLeft + g.offsetWidth * 0.46 - roll.clientWidth / 2, behavior: calm ? "auto" : "smooth" });
    };
    tags.forEach((b, i) => b.addEventListener("click", () => (i === now ? ((P[i].v += 70), petals(b)) : show(i))));
    $$("[data-wish-go]", sec).forEach((b) => b.addEventListener("click", () => show(now + +b.dataset.wishGo)));
    const say = $("[data-wish-say]", sec); let x0 = null, y0 = 0; say.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; }); addEventListener("pointerup", (e) => { if (x0 === null) return; const d = e.clientX - x0, u = Math.abs(e.clientY - y0); x0 = null; if (Math.abs(d) > 42 && Math.abs(d) > u * 1.4 && !String(getSelection())) show(now + (d < 0 ? 1 : -1)); }); addEventListener("pointercancel", (e) => { if (x0 !== null && e.pointerType === "touch") x0 = null; });
    /* the stories slide by themselves: one every 6.5 s while the section is on screen, and they wait while somebody is reading, touching or has pressed pause */
    const pb = $("[data-wish-pause]", sec), ring = $("[data-wish-ring]", sec); let halt = calm, over = false, seen = false, wait = 0, spent = 0, last = 0;
    const mark = () => { sec.classList.toggle("is-paused", halt); pb.setAttribute("aria-label", halt ? "Play the stories" : "Pause the stories"); };
    if (pb) {
      mark(); pb.addEventListener("click", () => { halt = !halt; over = false; wait = 0; mark(); if (!halt) show(now + 1); spent = 0; ring.style.strokeDashoffset = 100; });
      const hold = (ms) => { wait = performance.now() + ms; spent = 0; };
      const area = [box, $("[data-wish-say]", sec)]; if (mouse) area.forEach((el) => { el.addEventListener("pointerenter", () => { over = true; }); el.addEventListener("pointerleave", () => { over = false; }); });
      sec.addEventListener("pointerdown", (e) => { if (!pb.contains(e.target)) hold(9000); }); sec.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible") && !pb.contains(e.target)) hold(12000); });
      new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; }, { threshold: 0.35 }).observe(box);
      setInterval(() => { const n = performance.now(), dt = Math.min(400, n - last); last = n; if (halt || over || !seen || document.hidden || n < wait) return; spent += dt; if (spent > 6500) { spent = 0; show(now + 1); } ring.style.strokeDashoffset = 100 - (spent / 6500) * 100; }, 200);
    }
    if (calm) return;
    const push = (f) => { P.forEach((p) => { p.v = Math.max(-150, Math.min(150, p.v + f)); }); };
    if (mouse) box.addEventListener("pointermove", (e) => { const l = box.getBoundingClientRect().left; P.forEach((p) => { const d = Math.abs(e.clientX - l - p.el.offsetLeft - p.el.offsetWidth * 0.46); if (d < 60) p.v = Math.max(-120, Math.min(120, p.v + e.movementX * 1.5 * (1 - d / 60))); }); }, { passive: true });
    let left = 0; roll.addEventListener("scroll", () => { push((roll.scrollLeft - left) * 0.8); left = roll.scrollLeft; }, { passive: true });
    let top = scrollY; addEventListener("scroll", () => { if (on) push(Math.max(-5, Math.min(5, (scrollY - top) * 0.09))); top = scrollY; }, { passive: true });
    const step = (n) => { if (!on) { run = 0; return; } const dt = Math.min(0.033, (n - was) / 1000 || 0); was = n; t += dt; P.forEach((p) => { const rest = Math.sin(t * 0.9 + p.f) * 1.1; p.v += (-15 * (p.a - rest) - 1.35 * p.v) * dt; p.a += p.v * dt; if (Math.abs(p.a - p.x) > 0.01) { p.x = p.a; p.el.style.transform = `rotate(${p.a.toFixed(2)}deg)`; } }); requestAnimationFrame(step); };
    live(sec, (y) => { on = y; if (y && !run) { run = 1; was = 0; requestAnimationFrame(step); } });
    const hi = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; hi.disconnect(); P.forEach((p, i) => setTimeout(() => { p.v += i % 2 ? -38 : 38; }, i * 90)); petals(tags[0]); }, { threshold: 0.6 }); if (tags[0]) hi.observe(box);
  });

  /* ---- paper invitations: they are laid on the table one by one, and a tap anywhere on the paper opens the booking ---- */
  $$("[data-invites]", document).forEach((sec) => {
    live(sec); const cards = $$(".hx-card", sec);
    cards.forEach((c) => { const b = $("[data-rsvp]", c); if (!b) return; c.addEventListener("click", (e) => { if (e.target.closest("button,a") || String(getSelection())) return; c.classList.add("is-up"); setTimeout(() => { c.classList.remove("is-up"); b.click(); }, calm ? 0 : 380); }); });
    if (calm || !cards.length) return; cards.forEach((c) => { c.style.opacity = 0; });
    const io = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; io.disconnect(); cards.forEach((c, i) => { c.style.opacity = ""; c.animate([{ opacity: 0, transform: `translateY(70px) rotate(${i % 2 ? 5 : -5}deg) scale(1.05)` }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: "none" }], { duration: 1050, delay: Math.min(i, 3) * 170, easing: "cubic-bezier(.2,.8,.25,1)", fill: "backwards" }); }); }, { rootMargin: "0px 0px -12% 0px" }); io.observe($(".hx-inv__row", sec));
  });

  /* ---- the singing bowl: a light goes round the rim, one circle is one breath; the finger makes it sing ---- */
  $$("[data-bowl]", document).forEach((sec) => {
    const q = (n) => $(`[data-bowl-${n}]`, sec), stage = q("stage"), knob = q("knob"), light = q("light"), run = q("run"), rim = q("rim"), word = q("word"), sub = q("sub"), go = q("go"), snd = q("sound"), marks = q("rounds"), done = q("done"), say = q("live"), cv = q("water"), g = ((cv.width = cv.height = 144), cv.getContext("2d")), radios = $$("input", sec), idle = [word.textContent, sub.textContent], S = JSON.parse(sec.dataset.bowl || "{}");
    /* size of every flower, measured from the photo (share of the picture's width) */
    const FL = $$("[data-bowl-flower]", sec).map((el, i) => { const d = [310, 360, 354, 348, 304, 310, 348][i]; el.style.width = (d / 1804) * 100 + "%"; return { el, a: (-91 + i * 51.43) * 0.017453, d: d / 1804, ph: i * 1.7 }; });
    let W = 0, on = false, held = false, seen = false, raf = 0, last = 0, el = 0, base = 0, pos = 0, open = 0.8, orbit = 0, clock = 0, phase = -1, second = -1, round = 0, moved = 0, sang = 0, spin = 0, plan = [], T = 10, rounds = 6, grabbed = 0, free = 0, over = false;
    const TAU = Math.PI * 2, near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const setup = () => { const [i, h, o, k] = radios.find((r) => r.checked).value.split("-").map(Number); plan = [[i, S.breathe_in, S.in_sub, 0, 0.5], [h, S.hold, S.hold_sub, 0.5, 0.5], [o, S.breathe_out, S.out_sub, 0.5, 1], [k || 0, S.hold, S.hold_sub, 1, 1]].filter((p) => p[0]); T = plan.reduce((n, p) => n + p[0], 0); rounds = Math.max(3, Math.round(60 / T)); marks.replaceChildren(...Array.from({ length: rounds }, () => document.createElement("i"))); };
    const size = () => { W = stage.clientWidth; place(); };

    /* the sound is made here, not downloaded: a few soft tones that beat against each other like a real bowl */
    let ac = null, song = null, loud = true; const TONES = [[196, 0.5], [196.9, 0.42], [535, 0.17], [537.2, 0.13], [1010, 0.035]];
    const prep = () => { const C = window.AudioContext || window.webkitAudioContext; if (!C || ac) return; { ac = new C(); song = ac.createGain(); song.gain.value = 0; song.connect(ac.destination); TONES.forEach(([f, v]) => { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f; a.gain.value = v; o.connect(a).connect(song); o.start(); }); } };
    const wake = () => { if (!loud) return; prep(); if (ac && ac.state !== "running") ac.resume(); };
    const volume = (v, t) => { if (ac) song.gain.setTargetAtTime(loud ? v : 0, ac.currentTime, t || 0.35); };
    const chime = (v) => { if (!ac || !loud) return; const n = ac.currentTime, out = ac.createGain(); out.gain.setValueAtTime(0, n); out.gain.linearRampToValueAtTime(v, n + 0.012); out.gain.exponentialRampToValueAtTime(0.0001, n + 4.5); out.connect(ac.destination); TONES.slice(0, 4).forEach(([f, a]) => { const o = ac.createOscillator(), b = ac.createGain(); o.frequency.value = f * 2; b.gain.value = a; o.connect(b).connect(out); o.start(n); o.stop(n + 4.6); }); };

    /* real waves on a small grid: every point is pulled by its neighbours, the bowl's wall sends them back. The browser smooths it to full size */
    const N = 144, C2 = 0.2, pic = g.createImageData(N, N), bowl = new Uint8Array(N * N), fade = new Float32Array(N * N); let now_ = new Float32Array(N * N), old = new Float32Array(N * N), rest = 0, still = 0;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const d = N / 2 - 1.2 - Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5); bowl[y * N + x] = d > 0 ? 1 : 0; fade[y * N + x] = Math.min(1, Math.max(0, d) / 13); }
    const drop = (x, y, s) => { if (calm) return; still = 0; const cx = (x + 0.5) * N, cy = (y + 0.5) * N; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const X = Math.round(cx + i), Y = Math.round(cy + j), k = Y * N + X; if (X > 0 && Y > 0 && X < N && Y < N && bowl[k]) now_[k] -= s * 0.95 * Math.exp(-((X - cx) ** 2 + (Y - cy) ** 2) / 5); } };   // x and y: share of the water's width, the middle is 0
    const rimDrop = (a, s) => drop(Math.sin(a) * 0.44, -Math.cos(a) * 0.44, s);
    const water = (dt) => {
      if (still > 420) return; rest = Math.min(3, rest + dt * 60);
      for (; rest >= 1; rest--) { still++; for (let y = 1; y < N - 1; y++) for (let k = y * N + 1, e = k + N - 2; k < e; k++) if (bowl[k]) { const h = now_[k], l = bowl[k - 1] ? now_[k - 1] : h, r = bowl[k + 1] ? now_[k + 1] : h, u = bowl[k - N] ? now_[k - N] : h, d = bowl[k + N] ? now_[k + N] : h; old[k] = (h * 2 - old[k] + C2 * (l + r + u + d - 4 * h)) * 0.988; } [now_, old] = [old, now_]; }
      const px = pic.data; for (let k = N + 1; k < N * N - N - 1; k++) { if (!bowl[k]) continue; const v = bowl[k + 1] && bowl[k + N] && bowl[k - 1] && bowl[k - N] ? now_[k + 1] - now_[k - 1] + (now_[k + N] - now_[k - N]) * 1.3 : 0, i = k * 4; if (v > 0) { px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = 175 * Math.tanh(v * 6.4) * fade[k]; } else { px[i] = 84; px[i + 1] = 98; px[i + 2] = 96; px[i + 3] = 74 * Math.tanh(-v * 5.6) * fade[k]; } }
      g.putImageData(pic, 0, 0);
    };
    const slope = (x, y) => { const X = Math.round((x / 0.766 + 0.5) * N), Y = Math.round((y / 0.766 + 0.5) * N), k = Y * N + X; return X > 2 && Y > 2 && X < N - 3 && Y < N - 3 ? [now_[k + 2] - now_[k - 2], now_[k + 2 * N] - now_[k - 2 * N]] : [0, 0]; };
    const put = (node, a) => { node.style.transform = `translate(${Math.sin(a) * 0.4277 * W}px,${-Math.cos(a) * 0.4277 * W}px)`; };
    const place = () => {
      put(knob, pos); FL.forEach((f) => {
        const a = f.a + orbit, r = 0.268 * open; let x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (!calm) { x += Math.sin(clock * 0.7 + f.ph) * 0.0028; y += Math.cos(clock * 0.6 + f.ph * 1.3) * 0.0028; const [sx, sy] = slope(x, y); f.x = (f.x || 0) * 0.88 - sx * 0.006; f.y = (f.y || 0) * 0.88 - sy * 0.006; x += f.x; y += f.y; }
        f.el.style.transform = `translate(${(0.4923 + x - f.d / 2) * W}px,${(0.5023 + y - f.d / 2) * W}px) rotate(${calm ? 0 : Math.sin(clock * 0.45 + f.ph) * 3}deg)`;
      });
    };
    const text = (a, b) => { word.textContent = a; sub.textContent = b; };
    const label = (t) => { $("span", go).textContent = t; };
    const stop = (finished) => {
      on = false; held = false; sec.classList.remove("is-on", "is-held"); volume(0, 0.9); over = finished; done.hidden = !finished; label(finished ? S.again : S.start); if (finished) { text(S.done, `${rounds} ${S.done_sub}`); say.textContent = $("p", done).textContent; chime(0.16); for (let k = 0; k < 3; k++) setTimeout(() => drop(0, 0, 1), k * 420); } else { text(...idle); $$("i", marks).forEach((m) => m.classList.remove("is-full")); }
      if (ac) setTimeout(() => { if (!on && ac) ac.suspend(); }, 5200);
    };
    const start = (from, lead) => {
      setup(); wake(); on = true; done.hidden = true; base = from; el = -lead; phase = second = -1; round = 0; sec.classList.add("is-on"); label(S.stop); text(S.ready, S.ready_sub); run.style.strokeDasharray = "0 360"; run.style.transform = `rotate(${(base / TAU) * 360 - 90}deg)`; chime(0.1); rimDrop(from, 0.9);
      if (lead) { const b = stage.getBoundingClientRect(), top = innerWidth < 1000 ? 74 : Math.max(74, (innerHeight - b.height) / 2); if (b.top < 60 || b.bottom > innerHeight - (innerWidth < 1000 ? 150 : 0)) scrollTo({ top: scrollY + b.top - top, behavior: calm ? "auto" : "smooth" }); }
      wakeUp();
    };
    const frame = (now) => {
      raf = 0; const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; clock += dt; let want = 0.8, guide = pos;
      if (on) {
        el += dt; if (el >= 0) {
          const n = Math.floor(el / T); if (n > round) { marks.children[round].classList.add("is-full"); round = n; if (n >= rounds) { stop(true); } else { chime(0.09); } }
          if (on) {
            let t = el % T, k = 0; while (t >= plan[k][0]) { t -= plan[k][0]; k++; } const p = plan[k], left = Math.ceil(p[0] - t), f = p[3] + (p[4] - p[3]) * (t / p[0]); guide = base + f * TAU;
            if (k !== phase) { phase = k; second = -1; sub.textContent = p[2]; say.textContent = p[1]; if (navigator.vibrate && !mouse) navigator.vibrate(p[3] === 0 && p[4] === 0.5 ? 30 : 14); } if (left !== second) { second = left; word.textContent = `${p[1]} ${left}`; }
            const e = p[4] === 0.5 && p[3] === 0 ? t / p[0] : p[4] === 0.5 ? 1 : p[3] === 0.5 ? 1 - t / p[0] : 0; want = 0.74 + 0.32 * (0.5 - Math.cos(e * Math.PI) / 2); orbit += (dt / T) * (TAU / 7) * (p[3] === p[4] ? 0.25 : 1);
            run.style.strokeDasharray = `${f * 360} 360`; put(light, guide); const go2 = p[3] !== p[4];
            if (held) { sang = Math.max(0, sang - dt * 1.6); const ahead = near(pos - guide); if (go2) { const hint = ahead > 0.75 ? S.slower : ahead < -0.9 ? S.follow : p[2]; if (sub.textContent !== hint) sub.textContent = hint; } volume(0.02 + 0.13 * Math.min(1, sang)); } else volume(go2 ? 0.035 + 0.045 * e : 0.03, 0.6);
            if (!held) free = Math.min(1, free + dt * 1.6); spin += dt * (go2 ? 1 : 0.35); if (spin > (held ? 0.5 : 0.95) && (!held || sang > 0.12)) { spin = 0; rimDrop(pos, held ? 0.6 + 0.4 * Math.min(1, sang) : 0.55); }
          }
        }
      }
      if (!on && (spin += dt) > 3.4) { spin = 0; const a = Math.random() * TAU; drop(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.6); }   // now and then the water moves by itself
      if (!held) { const d = near(guide - pos); pos += d * (on ? Math.min(1, 0.06 + free * free) : 1); if (!on) pos += near(-pos) * Math.min(1, dt * 2.4); }
      open += (want - open) * Math.min(1, dt * (on ? 7 : 1.5)); if (!calm) water(dt); else if (!on) open = 0.8; place(); if (on || (seen && !calm)) raf = requestAnimationFrame(frame);
    };
    const wakeUp = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    /* finger or mouse on the rim */
    const angle = (e) => { const b = stage.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height * 0.5015)); };
    const grab = (e) => { if (e.button) return; const a = angle(e); wake(); held = true; grabbed = on ? 0 : performance.now(); moved = a; sang = 0.25; sec.classList.add("is-held"); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} if (!on) start(Math.abs(near(a - pos)) < 0.25 ? 0 : a, 0); pos = a; if (e.pointerType === "mouse") e.preventDefault(); };
    const slide = (e) => { if (!held) return; const a = angle(e); sang = Math.min(1.2, sang + Math.abs(near(a - moved)) * 1.5); moved = pos = a; };
    const let_go = (e) => { if (!held) return; held = false; free = 0; sec.classList.remove("is-held"); if (e.type === "pointercancel" && grabbed && performance.now() - grabbed < 700) stop(false); };
    [knob, rim].forEach((n) => { n.addEventListener("pointerdown", grab); n.addEventListener("pointermove", slide); ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => n.addEventListener(t, let_go)); });
    stage.addEventListener("click", (e) => { if (e.target.closest("[data-bowl-rim],[data-bowl-knob]")) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5; if (Math.hypot(x, y) > 0.5) return; wake(); chime(0.07); drop(x, y, 1); });
    go.addEventListener("click", () => { if (on) stop(false); else { free = 1; start(0, 1.8); } });
    snd.addEventListener("click", () => { loud = !loud; snd.setAttribute("aria-pressed", loud); if (loud) { wake(); chime(0.08); } else volume(0, 0.1); });
    radios.forEach((r) => r.addEventListener("change", () => { if (on) start(0, 1.8); else { if (over) stop(false); setup(); } }));
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sec.classList.toggle("is-live", seen); if (seen) { sec.classList.add("is-set"); wakeUp(); setTimeout(() => { if (seen) prep(); }, 900); } else if (on) stop(false); }).observe(stage);
    new ResizeObserver(size).observe(stage); setup(); size();
  });
})();

/* the conversation (FAQ): the tapped question flies from the list into the conversation, three dots, then the answer. The conversation scrolls inside its own window; on phones the page brings that window to the middle of the screen. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  document.querySelectorAll("[data-chat]").forEach((sec) => {
    const wrap = sec.querySelector(".hx-cv__wrap"), log = sec.querySelector(".hx-cv__log"), btns = [...sec.querySelectorAll(".hx-cv__list button")]; if (!btns.length) return; let now = null, fly = null, timers = [];
    const art = (b) => document.getElementById(b.dataset.for);
    const down = (a, smooth) => { const end = log.scrollHeight - log.clientHeight, top = a.offsetTop - 14; log.scrollTo({ top: Math.min(end, top), behavior: smooth && !calm ? "smooth" : "instant" }); };
    const settle = () => { timers.forEach(clearTimeout); timers = []; if (fly) fly.remove(); fly = null; log.querySelectorAll("article").forEach((a) => a.classList.remove("is-wait", "is-typing")); };
    const ask = (b, first) => {
      if (b === now) return; settle(); if (now) { now.classList.remove("is-now"); now.removeAttribute("aria-current"); } now = b; b.classList.add("is-now"); b.setAttribute("aria-current", "true");
      const a = art(b); log.append(a); a.classList.add("is-in"); if (first) return; if (calm) { down(a); return; }
      const from = b.getBoundingClientRect(), o = wrap.getBoundingClientRect(), h = a.querySelector("h3"); a.classList.add("is-wait", "is-typing"); down(a, false);
      const to = h.getBoundingClientRect(); fly = document.createElement("div"); fly.className = "hx-cv__fly"; fly.textContent = h.textContent; const cs = getComputedStyle(h); ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "fontVariationSettings", "padding", "textAlign"].forEach((k) => (fly.style[k] = cs[k])); fly.style.width = Math.ceil(to.width) + 1 + "px"; wrap.append(fly);
      const at = (x, y, s) => `translate3d(${x - o.left}px,${y - o.top}px,0) scale(${s})`, x1 = to.left, y1 = to.top, x0 = from.left, y0 = from.top;
      fly.animate([{ transform: at(x0, y0, 0.96), opacity: 0.2 }, { transform: at(x0 + (x1 - x0) * 0.45, Math.min(y0, y1) + Math.abs(y1 - y0) * 0.35, 1.04), opacity: 1, offset: 0.45 }, { transform: at(x1, y1, 1), opacity: 1 }], { duration: 560, easing: "cubic-bezier(.4,.1,.2,1)", fill: "forwards" });
      timers.push(setTimeout(() => { a.classList.remove("is-wait"); if (fly) fly.remove(); fly = null; }, 560), setTimeout(() => a.classList.remove("is-typing"), 1250));
    };
    /* on phones the conversation sits above the questions: bring it to the middle of the screen, so the answer is always seen */
    const room = sec.querySelector(".hx-cv__room"), see = () => { const r = room.getBoundingClientRect(); if (innerWidth > 900 && r.top > -20 && r.bottom < innerHeight + 60) return; const y = Math.max(0, scrollY + r.top + r.height / 2 - innerHeight / 2); if (Math.abs(y - scrollY) > 6) scrollTo({ top: y, behavior: calm ? "instant" : "smooth" }); };
    btns.forEach((b) => b.addEventListener("click", () => { ask(b); see(); })); sec.classList.add("is-js"); ask(btns[0], true);
    document.fonts && document.fonts.ready.then(() => now && down(art(now))); let w = innerWidth, t; addEventListener("resize", () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(() => now && down(art(now)), 200); });
  });
})();
/* the open door (booking): she lifts off, flies over to him and out through the door. By herself, on a tap, and along with the finger on the slide button. */
(() => {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || !Element.prototype.animate) return;
  document.querySelectorAll("[data-door]").forEach((sec) => {
    const scene = sec.querySelector(".hx-dr__scene"), air = sec.querySelector(".hx-dr__air"), she = sec.querySelector(".hx-dr__she"), slide = sec.querySelector("[data-slide]"); if (!she) return;
    const D = 3000, IN = 0.78, at = (x, y, r, s) => `translate3d(${x}%,${y}%,0) rotate(${r}deg) scale(${s})`; let raf = 0, timer = 0, seen = false, back = null, pass = false;
    const fly = she.animate([{ transform: at(0, 0, 0, 1), easing: "cubic-bezier(.4,0,.5,1)" }, { transform: at(-3, -8, -5, 1), offset: 0.2, easing: "cubic-bezier(.45,0,.65,1)" }, { transform: at(25, -33, 4, 0.62), offset: 0.48, easing: "linear" }, { transform: at(64, -45, 9, 0.27), offset: 0.65, easing: "linear" }, { transform: at(86.7, -27.6, 5, 0.155), offset: IN, opacity: 1, easing: "cubic-bezier(.3,.3,.5,1)" }, { transform: at(89.4, -39, -4, 0.085), offset: 0.93, opacity: 1 }, { transform: at(90, -46, -8, 0.05), opacity: 0 }], { duration: D, fill: "both" });
    fly.pause(); const hover = she.animate([{ translate: "0 0" }, { translate: "0 -1.6%" }], { duration: 1900, direction: "alternate", iterations: Infinity, easing: "ease-in-out" }); hover.pause();
    const watch = () => { air.classList.toggle("is-in", fly.currentTime >= D * IN); raf = fly.playState === "running" ? requestAnimationFrame(watch) : 0; };
    const go = (rate) => { clearTimeout(timer); if (back) { back.cancel(); back = null; } she.classList.add("is-fly"); fly.updatePlaybackRate(rate); fly.play(); if (!raf) raf = requestAnimationFrame(watch); };
    const plan = (ms) => { clearTimeout(timer); if (seen && sec.hasAttribute("data-auto")) timer = setTimeout(() => go(1), ms); };
    fly.onfinish = () => { she.classList.remove("is-fly"); if (fly.playbackRate < 0) { fly.pause(); fly.currentTime = 0; air.classList.remove("is-in"); return plan(9000); }
      timer = setTimeout(() => { fly.pause(); fly.currentTime = 0; air.classList.remove("is-in"); back = she.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: "ease-out" }); plan(9000); }, 1500); };
    she.addEventListener("click", () => { if (fly.playState !== "running") go(1.15); });
    if (slide) {
      const knob = slide.querySelector("i"); let held = false;
      slide.addEventListener("pointermove", () => { if (!slide.classList.contains("is-held")) return; if (!held) { held = true; clearTimeout(timer); if (back) { back.cancel(); back = null; } she.classList.add("is-fly"); fly.pause(); } const p = parseFloat(slide.style.getPropertyValue("--x")) / (slide.clientWidth - knob.offsetWidth - 12) || 0; fly.currentTime = p * D * 0.74; air.classList.remove("is-in"); });
      const end = () => { if (!held) return; held = false; setTimeout(() => { if (!pass) go(-1.8); }, 260); }; slide.addEventListener("pointerup", end); slide.addEventListener("pointercancel", end);
      /* a tap or a full slide: she flies out first, then the booking window opens */
      slide.addEventListener("click", (e) => { if (pass) { pass = false; return; } if (!seen || !e.isTrusted && !held && fly.currentTime < D * 0.3) return; e.preventDefault(); e.stopImmediatePropagation(); const left = fly.currentTime >= D * 0.95 ? 0 : D * 0.95 - fly.currentTime, rate = left > D * 0.5 ? 2.4 : 1.7; pass = true; go(rate); setTimeout(() => slide.click(), Math.max(120, left / rate)); }, true);
    }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; scene.classList.toggle("is-on", seen); if (seen) { hover.play(); if (fly.playState !== "running" && !fly.currentTime) plan(2600); } else { hover.pause(); clearTimeout(timer); if (fly.playState !== "running" && !pass) { fly.pause(); fly.currentTime = 0; air.classList.remove("is-in"); she.classList.remove("is-fly"); } } }, { threshold: 0.35 }).observe(scene);
  });
})();
/* the letter that folds itself (newsletter): the email is written on the letter as it is typed; when it is complete the letter folds in three, slides into the envelope, the flap closes and the seal is pressed. Changing the email opens it again. Joining sends the envelope away. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, small = matchMedia("(max-width:900px)");
  document.querySelectorAll("[data-envelope]").forEach((sec) => {
    const $ = (q) => sec.querySelector(q), stage = $("[data-stage]"), env = $("[data-env]"), form = $("form"), line = $("input[type=email]"), to = sec.querySelectorAll("[data-to]"), says = sec.querySelectorAll("[data-say]");
    /* on phones the envelope sits right above the email box, so it stays in sight over the keyboard */
    const slot = $("[data-slot]"), home = stage.parentElement; const place = () => (small.matches ? slot.append(stage) : home.append(stage)); place(); small.addEventListener("change", place);
    if (!env.animate) return;
    const list = [says[0].textContent, ...[...$("[data-more]").content.querySelectorAll("p")].map((p) => p.textContent)]; let at = 0, idle = 0, tl = null, shut = false;
    const T = 2700, soft = "cubic-bezier(.45,.05,.25,1)", P = sec.querySelectorAll(".hx-ev__p");
    const make = () => { const go = (el, k) => { const a = el.animate(k, { duration: T, fill: "both" }); a.pause(); return a; }, up = small.matches ? "0" : "-15%";
      return [
        go($(".hx-ev__l"), [{ transform: "none", easing: soft }, { transform: "translateY(-12%)", offset: 0.12 }, { transform: "translateY(-12%)", offset: 0.5, easing: "cubic-bezier(.5,0,.3,1)" }, { transform: "translateY(74%)", offset: 0.71 }, { transform: "translateY(74%)" }]),
        go(P[2], [{ transform: "rotateX(0deg)" }, { transform: "rotateX(0deg)", offset: 0.1, easing: soft }, { transform: "translateZ(1px) rotateX(179deg)", offset: 0.31 }, { transform: "translateZ(1px) rotateX(179deg)" }]),
        go(P[0], [{ transform: "rotateX(0deg)" }, { transform: "rotateX(0deg)", offset: 0.28, easing: soft }, { transform: "translateZ(2px) rotateX(-179deg)", offset: 0.5 }, { transform: "translateZ(2px) rotateX(-179deg)" }]),
        go($(".hx-ev__fl"), [{ transform: "rotateX(0deg)", zIndex: 1 }, { transform: "rotateX(0deg)", zIndex: 1, offset: 0.68, easing: "cubic-bezier(.45,0,.55,1)" }, { transform: "rotateX(-180deg)", zIndex: 5, offset: 0.88 }, { transform: "rotateX(-180deg)", zIndex: 5 }]),
        go($(".hx-ev__se"), [{ opacity: 0, transform: "scale(1.9)" }, { opacity: 0, transform: "scale(1.9)", offset: 0.87, easing: "cubic-bezier(.4,0,.3,1)" }, { opacity: 1, transform: "scale(.93)", offset: 0.96 }, { opacity: 1, transform: "none" }]),
        go(env, [{ transform: "none" }, { transform: "none", offset: 0.5, easing: soft }, { transform: `translateY(${up})`, offset: 0.88 }, { transform: `translateY(${up})` }]),
      ]; };
    const run = (close) => { if (shut === close) return tl ? Promise.all(tl.map((a) => a.finished.catch(() => 0))) : Promise.resolve(); shut = close; tl = tl || make(); tl.forEach((a) => { a.updatePlaybackRate(close ? 1 : -1.9); if (calm) a.currentTime = close ? T : 0; else a.play(); }); return Promise.all(tl.map((a) => a.finished.catch(() => 0))); };
    const good = () => line.validity.valid && /\S+@\S+\.\S{2,}$/.test(line.value.trim());
    /* a flower opens with every letter; the first five are there from the start */
    const garden = [...sec.querySelectorAll("[data-garden] b")], bloom = (n) => { const open = 5 + Math.min(garden.length - 5, n); garden.forEach((b, i) => b.classList.toggle("is-in", i < open)); };
    const write = () => { bloom(line.value.trim().length); const v = line.value.trim(); to.forEach((u) => { u.textContent = v; u.style.fontSize = v.length > 21 ? Math.max(0.5, 21 / v.length) + "em" : ""; }); };
    new IntersectionObserver((e, ob) => { if (!e.some((x) => x.isIntersecting)) return; ob.disconnect(); garden.slice(0, 5).forEach((b, i) => setTimeout(() => b.classList.add("is-in"), 200 + i * 130)); }, { threshold: 0.3 }).observe(stage);
    line.addEventListener("input", () => { clearTimeout(idle); write(); if (shut) run(false); if (good()) idle = setTimeout(() => run(true), 900); });
    line.addEventListener("blur", () => { if (good()) { clearTimeout(idle); run(true); } });
    form.addEventListener("submit", () => { clearTimeout(idle); if (good()) run(true); });
    /* the form empties itself once the address is saved: the sealed envelope flies off and a new letter is laid down */
    form.addEventListener("reset", async () => {
      clearTimeout(idle); await run(true); if (!calm) await stage.animate([{ transform: getComputedStyle(stage).transform, opacity: 1 }, { transform: "translate(8%,6%) rotate(-3deg)", opacity: 1, offset: 0.25, easing: "cubic-bezier(.5,0,.8,.6)" }, { transform: "translate(70%,-70%) rotate(14deg) scale(.7)", opacity: 0 }], { duration: 1200, fill: "forwards" }).finished;
      tl.forEach((a) => a.cancel()); tl = null; shut = false; at = (at + 1) % list.length; says.forEach((s) => (s.textContent = list[at])); write();
      stage.getAnimations().forEach((a) => a.cancel()); if (!calm) stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
    });
    small.addEventListener("change", () => { if (tl) { const c = shut; tl.forEach((a) => a.cancel()); tl = null; shut = false; if (c) { run(true); tl.forEach((a) => a.finish()); } } });
  });
})();
