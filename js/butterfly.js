/* SoulBloom — "Bloom", one realistic 3D butterfly that travels with the reader. This file is its flight.

   Why it stays smooth: nothing here runs on every frame.
   • Four times a second or less, plan() works out the next second or so of flight in one go (about a millisecond).
   • The path is handed to the browser as an ordinary animation, which the graphics chip carries on its own.
   • The wing poses go to a background worker (butterfly-body.js), which draws them on its own.
   So the butterfly keeps gliding even while the page itself is busy. When the reader scrolls, it simply plans again,
   starting from exactly where it is.

   Between pages: the last picture and place are remembered. base.html shows them at once on the next page, and the
   living butterfly takes over from there.

   Seats: each section gets one "perch" — an explicit [data-perch], else the top edge of a card in that section, else a
   little flower we plant in the section. It picks the perch nearest the middle of the screen, glides in and sits (wings
   slowly basking). Between seats it flutters beside the reader. Hover near it and it startles, then returns.
*/
export default async function initButterfly(threeUrl, bodyUrl) {
  if (window.__sbButterfly) return;
  window.__sbButterfly = true;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SIZE = 300, MS = 1000 / 60;
  let VW = innerWidth, VH = innerHeight; addEventListener("resize", () => { VW = innerWidth; VH = innerHeight; }, { passive: true });   // asking the browser for these is slow while it is busy
  const still = document.getElementById("bf-still"); let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem("sb-bf") || "null"); } catch (e) {}
  if (saved && Date.now() - saved.at > 18e5) saved = null;

  // first visit: wait until nobody is scrolling and the browser has nothing better to do
  let lastMove = 0; addEventListener("scroll", () => { lastMove = performance.now(); }, { passive: true });
  const rest = (quiet) => new Promise((ok) => {
    const look = () => {
      if (document.hidden || performance.now() - lastMove < quiet) return setTimeout(look, 200);
      window.requestIdleCallback ? requestIdleCallback(() => ok(), { timeout: 1000 }) : setTimeout(ok, 30);
    };
    look();
  });
  const giveUp = () => { rail.remove(); if (still) still.remove(); document.documentElement.classList.remove("has-bf3d"); };

  // sitting: part of the page, so it scrolls together with its perch at no cost. Flying: pinned to the screen, so it travels with the reader
  const host = document.createElement("div");
  host.className = "bf3d"; host.setAttribute("aria-hidden", "true"); host.style.visibility = "hidden";
  host.innerHTML = '<span class="bf3d__shadow"></span><canvas class="bf3d__cv" width="300" height="300"></canvas>';
  // a seat may be inside something that stays in view while the page scrolls (position: sticky). This rail copies that thing's track, so the browser holds the butterfly in step with it
  const rail = document.createElement("div"), hold = document.createElement("div");
  rail.style.cssText = "position:absolute;left:0;top:0;width:100%;height:0;pointer-events:none"; hold.style.pointerEvents = "none"; rail.append(hold); hold.append(host);
  const canvas = host.querySelector("canvas");

  /* ----------------------------------------------------------------- perches */
  const CARD_SEL = ".svc:not(.svc--help), .fcard, .ev, .price-card, .post, .vcard:not(.vcard--more), .stat, .tl__card, .faq__it";
  const flowerPic = new URL("../img/calla/nest.webp", import.meta.url).href;   // a small cluster of callas to land on where a section has nothing else
  const perches = [];
  function buildPerches() {
    perches.length = 0;
    let k = 0;
    document.querySelectorAll("main > *").forEach((sec) => {
      if (sec.offsetHeight < 240 || sec.matches(".hero--calla")) return;
      // skip hidden perches, and ones inside a row that slides sideways
      let el = [...sec.querySelectorAll("[data-perch]")].find((e) => { const row = e.closest("[data-notes]"); return e.getClientRects().length && !(row && getComputedStyle(row).overflowX === "auto"); }) || null, kind = "flower", scale = 0;
      if (el) { kind = el.dataset.perch || "flower"; scale = parseFloat(el.dataset.perchScale) || 0; }
      else {
        const cards = [...sec.querySelectorAll(CARD_SEL)].filter((c) => c.offsetWidth > 110 && !c.closest(".tcar") && !(c.closest(".ev-grid--row") && getComputedStyle(c.parentNode).overflowX === "auto"));
        if (cards.length) { el = cards[Math.min(cards.length - 1, k % 2)]; kind = "card"; }
        else {
          // never in empty air: on something solid, else growing from the foot of the section
          const solid = [[".tcar__stage", "edge"], [".collage", "photo"], [small() ? ".none" : ".signs li", "item"], [".contact__form", "edge"], [".hero__grass", "grass"]].map(([q, how]) => [sec.querySelector(q), how]).find(([e]) => e && e.offsetWidth);
          let [wrap, how] = solid || [sec, "foot"]; if (how === "grass") wrap = sec; if (sec.matches(".stats-sec")) wrap = sec.querySelector(":scope > .wrap") || sec, how = "edge";
          const f = document.createElement("span");
          f.className = `perch-flower perch-flower--${k % 2 ? "l" : "r"} perch-flower--${how}`;
          f.setAttribute("aria-hidden", "true");
          f.innerHTML = `<img src="${flowerPic}" alt="" width="360" height="165"><b class="pf__perch"></b>`;
          wrap.appendChild(f);
          el = f.querySelector(".pf__perch");
        }
      }
      perches.push({ el, kind, scale, host: el.closest(".perch-flower, .cl") || el, y: 0 });
      sec.querySelectorAll("[data-perch-more]").forEach((e) => perches.push({ el: e, kind: e.dataset.perchMore, scale: parseFloat(e.dataset.perchScale) || 0, host: e, y: 0 }));
      k++;
    });
    const seat = document.querySelector(":is(.ftr,.gf) [data-perch]"), end = seat ? null : document.querySelector(":is(.ftr,.gf) .btn");
    if (seat) perches.push({ el: seat, kind: "flower", scale: small() ? 0.5 : 0.4, host: seat, y: 0 });
    else if (end && end.offsetWidth) perches.push({ el: end, kind: "card", scale: small() ? 0.5 : 0.4, host: end, y: 0 });
    if (window.SB && SB.collect) SB.collect();
    cache();
  }
  // p.r and p.y are where the seat lies when nothing sticks; slide() is how far it has been carried down by now
  const slide = (p, sy) => (p && p.st ? Math.max(0, Math.min(p.st.room, sy + p.st.top - p.st.y0)) : 0);
  function cache() { perches.forEach((p) => {
    const box = p.el.closest(".meet__side"), cs = box && getComputedStyle(box); p.st = null;
    if (box && cs.position === "sticky") { const a = box.parentElement.getBoundingClientRect(), h = box.offsetHeight; p.st = { top: parseFloat(cs.top) || 0, y0: a.top + scrollY, len: a.height, h, room: Math.max(0, a.height - h) }; }
    const r = p.el.getBoundingClientRect(), top = r.top + scrollY - slide(p, scrollY); p.y = top + (p.kind === "card" ? 0 : r.height / 2); p.r = { left: r.left, top, width: r.width, height: r.height }; }); }
  // every position below is a page position; SY is the scroll offset
  let moved = -1e9, SY = scrollY, clock = 0;
  const OY = () => SY, now = () => clock;                        // the clock of the moment being planned
  const small = () => VW < 700;
  const flyScale = () => (small() ? 0.2 : 0.33);
  const perchScale = (p) => p.scale ? p.scale * (small() ? 0.5 : 0.78) : (p.kind === "card" ? (small() ? 0.24 : 0.31) : (small() ? 0.23 : 0.29));
  function perchPoint(p) {
    // use the remembered spot; measure again only while the page is at rest
    const now = performance.now();
    if (!p.r || (now - moved > 160 && now - (p.m || 0) > 400)) {
      const q = p.el.getBoundingClientRect(); p.r = { left: q.left, top: q.top + scrollY - slide(p, scrollY), width: q.width, height: q.height }; p.m = now;
    }
    const r = p.r;
    if (!r.width && !r.height && p.kind === "card") return null;
    const s = perchScale(p);
    if (p.kind === "card") return { x: r.left + r.width * 0.8, y: r.top - 12 * s, s };
    return { x: r.left + r.width / 2, y: r.top + slide(p, SY) + r.height / 2 - 34 * s, s };
  }

  /* ------------------------------------------------------------- flight state */
  const P = { x: VW + 140, y: OY() - 120 }, V = { x: -190, y: 120 };
  let state = "fly", cur = null, heading = -0.9, pitch = -0.55, bank = 0, yaw = 0.5, theta = 0, flex = 0, phase = 0, scale = flyScale(), landedAt = 0, poseT = 0, pose = 0;
  let restH = 0.2, t = 0, startleUntil = 0, startleT = null, glideUntil = 0, nextGlide = 2, amp = 1, jink = 0, jinkTo = 0, nextJink = 0;
  const seed = Math.random() * 10;
  let pointer = { x: -999, y: -999 };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") pointer = { x: e.clientX, y: e.clientY }; }, { passive: true });

  function choose() {
    const H = VH, sy = SY;
    if (t < startleUntil && startleT) return { x: startleT.x, y: startleT.y, s: scale, perch: null };
    // keep the current perch while it is still comfortably on screen (hysteresis)
    if (cur) { const y = cur.y + slide(cur, sy) - sy; if (y > H * 0.04 && y < H * 0.95) { const pt = perchPoint(cur); if (pt) return { ...pt, perch: cur }; } }
    let best = null, bd = 1e9;
    perches.forEach((p) => { const y = p.y + slide(p, sy) - sy; if (y < H * 0.12 || y > H * 0.86) return; const d = Math.abs(y - H * 0.45); if (d < bd) { bd = d; best = p; } });
    if (best) { const pt = perchPoint(best); if (pt) return { ...pt, perch: best }; }
    // escort: flutter alongside the reader
    const side = cur && perches.indexOf(cur) % 2 ? 0.12 : 0.88;
    return { x: VW * (small() ? (side < 0.5 ? 0.09 : 0.92) : side), y: OY() + H * 0.3 + Math.sin(t * 0.7) * 40, s: flyScale(), perch: null };
  }

  const angDiff = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  function step(dt) {
    t += dt;
    const T = choose();
    if (state === "landed") {
      const d0 = Math.hypot(pointer.x - P.x, pointer.y + OY() - P.y);
      if (!reduce && d0 < 90 * scale + 20 && t > startleUntil + 1.5) {
        startleUntil = t + 1.3; startleT = { x: P.x + (Math.random() - 0.5) * 320, y: Math.max(OY() + 60, P.y - 140 - Math.random() * 80) };
      }
      if (T.perch !== cur || t < startleUntil) { state = "fly"; V.x = (Math.random() - 0.5) * 90; V.y = -120; if (T.perch !== cur) cur = null; }
      else { const k = Math.min(1, dt * 9); P.x += (T.x - P.x) * k; P.y += (T.y - P.y) * k; } // rides the page; this only follows the flower's sway
    }
    if (state === "fly" && now() - moved > 400 && T.perch && (T.y < SY - 120 || T.y > SY + VH + 120)) { // its seat is out of view: be sitting there already when the reader scrolls back
      P.x = T.x; P.y = T.y; V.x = V.y = 0; scale = T.s; state = "landed"; cur = T.perch; landedAt = t - 1; poseT = t + 3; pose = 1; return;
    }
    if (state === "fly" && now() - moved < 1200) {              // a quick flick must not leave it behind: it darts back into view
      const lo = SY + 70, hi = SY + VH - 70, k = Math.min(1, dt * 6);
      if (P.y < lo) P.y += (lo - P.y) * k; else if (P.y > hi) P.y += (hi - P.y) * k;
    }
    if (state === "fly") P.y = Math.max(SY - 130, Math.min(SY + VH + 130, P.y));
    const dx = T.x - P.x, dy = T.y - P.y, dist = Math.hypot(dx, dy);
    if (state === "fly") {
      if (reduce && T.perch) { P.x = T.x; P.y = T.y; state = "landed"; cur = T.perch; }
      else {
        const maxS = small() ? 120 : 165, freq0 = 19;
        const arrive = Math.min(maxS, dist * 0.85 + 16);
        const ux = dx / (dist || 1), uy = dy / (dist || 1);
        const near = Math.max(T.perch ? 0 : 0.35, Math.min(1, dist / 160));
        // a butterfly never flies straight: a slow weave, plus sudden small side-slips
        if (t > nextJink) { jinkTo = Math.random() * 2 - 1; nextJink = t + 1.1 + Math.random() * 1.5; }
        jink += (jinkTo - jink) * Math.min(1, dt * 1.6);
        const wob = (Math.sin(t * 0.8 + seed) * 34 + Math.sin(t * 1.5 + seed * 2) * 12 + jink * 38) * near;
        const tx = ux * arrive - uy * wob, ty = uy * arrive + ux * wob + (Math.sin(t * 1.1 + seed) * 18 + jink * 12 + (t < glideUntil ? 20 : -5)) * near;   // it sinks a little when it glides and climbs again when it beats
        const k = Math.min(1, dt * (dist < 70 ? 3.2 : 1.5));
        V.x += (tx - V.x) * k; V.y += (ty - V.y) * k;
        P.x += V.x * dt; P.y += V.y * dt + Math.cos(phase) * 4 * scale / 0.35 * amp * near * freq0 * dt;   // each down-stroke lifts the whole body
        if (t > 3) P.x += (Math.max(36, Math.min(VW - 36, P.x)) - P.x) * Math.min(1, dt * 7);   // never drifts past the side of the screen
        if (T.perch && t >= startleUntil && dist < 4 && Math.hypot(V.x, V.y) < 110) {
          state = "landed"; cur = T.perch; restH = (Math.random() - 0.5) * 0.7; landedAt = t; poseT = t + 3.5 + Math.random() * 2; pose = 1; P.x = T.x; P.y = T.y;
        }
      }
    }
    // orientation
    const speed = Math.hypot(V.x, V.y);
    const wantH = state === "fly" && speed > 40 ? -Math.atan2(V.x, -V.y) : state === "landed" ? restH : heading;
    const dh = angDiff(wantH - heading);
    heading += dh * Math.min(1, dt * (state === "fly" ? 1.9 : 1.4));
    bank += ((state === "fly" ? Math.max(-0.7, Math.min(0.7, -dh * 1.1)) : 0) - bank) * Math.min(1, dt * 3);
    pitch += ((state === "landed" ? (pose ? -0.78 : -0.5) : -0.62 + Math.max(-0.25, Math.min(0.25, V.y / 1400))) - pitch) * Math.min(1, dt * 4);
    // 3/4 view: turn the body so the camera sees depth (side when resting, angled when flying)
    yaw += ((state === "landed" ? (pose ? 0.42 : 1.12) + 0.1 * Math.sin(t * 0.3 + seed) : 0.42 * Math.sign(Math.sin(heading) || 1)) - yaw) * Math.min(1, dt * 2.5);
    scale += ((state === "fly" && dist > 220 ? flyScale() : T.s) - scale) * Math.min(1, dt * 3);
    // wings
    let want;
    if (reduce) want = 0.55;
    else if (state === "landed") {
      if (t > poseT) { pose = pose ? 0 : 1; poseT = t + (pose ? 4.5 + Math.random() * 3 : 2.2 + Math.random() * 1.6); }
      const settle = Math.min(1, (t - landedAt) / 0.6);
      want = pose ? 0.32 + 0.24 * Math.sin(t * 0.85 + seed) : 1.45 + 0.05 * Math.sin(t * 2.1 + seed);
      want = want * settle + 1.0 * (1 - settle) + 0.025 * Math.sin(t * 19);
    }
    else {
      if (t > nextGlide && dist > 200) { glideUntil = t + 0.8 + Math.random() * 0.7; nextGlide = t + 2.2 + Math.random() * 1.8; }
      // quick beats, faster when climbing, fast and shallow just before landing; the down-stroke is quicker than the up-stroke. Gliding: wings held in a shallow V
      const gliding = t < glideUntil, freq = gliding ? 0.7 : 3 + Math.max(-0.4, Math.min(0.6, -V.y / 200)) + 0.25 * Math.sin(t * 0.9 + seed);
      phase += dt * freq * Math.PI * 2; amp += ((gliding ? 0.05 : dist < 60 ? 0.72 : 1) - amp) * Math.min(1, dt * 4);
      want = 0.4 + 0.98 * amp * Math.sin(phase + 0.45 * Math.sin(phase));
    }
    const prev = theta;
    theta += (want - theta) * Math.min(1, dt * (state === "landed" ? 2.2 : 26));
    // wings bend against the stroke (tips lag), visible 3D flex
    flex += (Math.max(-1, Math.min(1, -(theta - prev) / Math.max(dt, 1e-3) / 20)) - flex) * Math.min(1, dt * 18);
  }


  /* ------------------------------------------------------------------ planning */
  const take = () => ({ x: P.x, y: P.y, vx: V.x, vy: V.y, state, cur, heading, pitch, bank, yaw, theta, flex, phase, scale, landedAt, poseT, pose, restH, t, startleUntil, startleT, glideUntil, nextGlide, amp, jink, jinkTo, nextJink });
  const give = (o) => { P.x = o.x; P.y = o.y; V.x = o.vx; V.y = o.vy; ({ state, cur, heading, pitch, bank, yaw, theta, flex, phase, scale, landedAt, poseT, pose, restH, t, startleUntil, startleT, glideUntil, nextGlide, amp, jink, jinkTo, nextJink } = o); };
  const poseOf = (o) => [o.pitch, o.bank + o.yaw, o.heading, o.theta, o.flex, o.phase, o.t, o.state === "landed" ? 1 : 0];
  let film = null, filmAt = 0, filmSY = 0, timers = [], again = 0, lastPlan = -1e9, anim = null, seat = null, send = () => {}, redraw = null, alive = false;
  const at = () => Math.max(0, Math.min(film.length - 1, Math.floor((performance.now() - filmAt) / MS)));

  // film[a..b] is all sitting or all flying: hand that stretch to the browser as one animation
  let railed = null;
  function show(a, b) {
    const sit = film[a].state === "landed", st = sit && film[a].cur ? film[a].cur.st : null, from = st ? st.y0 + slide(film[a].cur, filmSY) : sit ? 0 : filmSY, frames = [];
    for (let i = a; i <= b; i += i + 2 > b && i !== b ? b - i : 2) { const o = film[i]; frames.push({ transform: `translate3d(${(o.x - SIZE / 2).toFixed(2)}px,${(o.y - from - SIZE / 2).toFixed(2)}px,0) scale(${o.scale.toFixed(4)})`, offset: b > a ? (i - a) / (b - a) : 0 }); }
    if (frames.length === 1) frames.push({ ...frames[0], offset: 1 });
    const old = anim;
    if (st !== railed) { railed = st; rail.style.top = st ? st.y0 + "px" : "0"; rail.style.height = st ? st.len + "px" : "0"; hold.style.cssText = "pointer-events:none" + (st ? `;position:sticky;top:${st.top}px;height:${st.h}px;z-index:${getComputedStyle(host).zIndex}` : ""); }
    host.classList.toggle("is-landed", sit);
    anim = host.animate(frames, { duration: Math.max(1, (b - a) * MS), fill: "both", easing: "linear" }); anim.startTime = filmAt + a * MS;
    if (old) old.cancel();
    const s = sit ? film[a].cur : null; if (s !== seat) { if (seat) seat.host.classList.remove("is-visited"); if (s) s.host.classList.add("is-visited"); seat = s; }
  }

  function plan() {
    clearTimeout(again); timers.forEach(clearTimeout); timers = []; lastPlan = performance.now();
    if (film) { const i = at(); give(film[i]); filmAt = i === film.length - 1 ? lastPlan : filmAt + i * MS; } else filmAt = lastPlan;
    if (state === "fly") { const d = SY - filmSY; P.y += d; V.y -= Math.max(-160, Math.min(160, d * 0.35)); }   // the page moved, the butterfly did not: it only leans into it
    else if (cur) P.y += slide(cur, SY) - slide(cur, filmSY);      // carried along with its seat
    filmSY = SY; clock = filmAt;
    const n = lastPlan - moved < 200 ? 50 : state === "landed" ? 130 : 75;   // while scrolling, plan less far: it changes again at once
    film = [take()];
    for (let i = 0; i < n; i++) { clock += MS; step(1 / 60); film.push(take()); }
    let a = 0; for (let i = 1; i <= n + 1; i++) if (i > n || film[i].state !== film[a].state) { const x = a, y = i > n ? n : i - 1; a ? timers.push(setTimeout(show, filmAt + a * MS - performance.now(), x, y)) : show(x, y); a = i; }
    // two parts meet without a gap: the first pose of the next stretch is where the last one ended
    const poses = new Float32Array(film.length * 8); film.forEach((o, i) => poses.set(poseOf(o), i * 8));
    const y = film[0].y - SY, hidden = film[0].state === "landed" && film[n].state === "landed" && (y < -160 || y > VH + 160);
    send({ poses, at: performance.timeOrigin + filmAt, step: MS, hidden });
    if (!document.hidden) again = setTimeout(plan, n * MS * 0.6);
  }
  const soon = (gap) => { if (!alive) return; const w = lastPlan + gap - performance.now(); if (w <= 0) plan(); else { clearTimeout(again); again = setTimeout(plan, w); } };
  addEventListener("scroll", () => { SY = window.SBY ? SBY.y : scrollY; moved = performance.now(); soon(110); }, { passive: true });
  addEventListener("pointermove", (e) => {
    if (!alive || e.pointerType === "touch" || !film) return; const o = film[at()];
    if (o.state === "landed" && Math.hypot(e.clientX - o.x, e.clientY + SY - o.y) < 90 * o.scale + 20) soon(150);
  }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) soon(0); });
  addEventListener("pageshow", (e) => { if (e.persisted) { SY = scrollY; soon(0); } });      // came back with the back button: it carries on
  addEventListener("pagehide", () => {
    if (!alive) return;
    try {
      const o = film[at()], c = document.createElement("canvas"); if (redraw) redraw(poseOf(o)); c.width = c.height = SIZE; c.getContext("2d").drawImage(host.querySelector("canvas"), 0, 0);
      const { heading, pitch, bank, yaw, theta, phase, scale } = o;
      sessionStorage.setItem("sb-bf", JSON.stringify({ x: o.x, y: o.y - (o.state === "landed" ? SY : filmSY), heading, pitch, bank, yaw, theta, phase, scale, pic: c.toDataURL("image/webp", 0.86), at: Date.now() }));
    } catch (e) {}
  });

  /* -------------------------------------------------------------------- start */
  if (saved) {
    P.x = Math.min(VW - 40, Math.max(40, saved.x)); P.y = SY + Math.min(VH - 40, Math.max(40, saved.y)); V.x = V.y = 0;
    heading = saved.heading || 0; pitch = saved.pitch ?? pitch; bank = saved.bank || 0; yaw = saved.yaw ?? yaw; theta = saved.theta || 0; phase = saved.phase || 0; scale = saved.scale || scale;
  } else await rest(500);
  document.body.appendChild(rail);
  const first = poseOf(take()), base = new URL("../img/butterfly/", import.meta.url).href, abs = (u) => new URL(u, location.href).href;
  const onPage = async () => {                                   // older browsers: same butterfly, drawn by the page itself
    const m = await import(bodyUrl), fresh = canvas.cloneNode(); canvas.replaceWith(fresh); const gl = m.openCanvas(fresh); if (!gl) return false;
    await rest(400); const [THREE, PIC] = await Promise.all([import(threeUrl), m.loadPictures(base, false)]);
    await rest(400); const render = await m.createBody(THREE, fresh, gl, PIC, SIZE); render(first); send = m.player(render); redraw = render; return true;
  };
  const inWorker = () => new Promise((ok) => {
    let w; try { w = new Worker(bodyUrl, { type: "module" }); } catch (e) { return ok(false); }
    const no = () => { w.terminate(); ok(false); }, slow = setTimeout(no, 15000);
    w.onerror = () => { clearTimeout(slow); no(); };
    w.onmessage = (e) => { clearTimeout(slow); if (e.data !== "ready") return no(); send = (p) => w.postMessage(p, [p.poses.buffer]); ok(true); };
    const off = canvas.transferControlToOffscreen(); w.postMessage({ canvas: off, three: abs(threeUrl), base, size: SIZE, first }, [off]);
  });
  let ok = false;
  try { ok = canvas.transferControlToOffscreen && window.Worker ? await inWorker() : false; if (!ok) ok = await onPage(); } catch (e) { ok = false; }
  if (!ok) return giveUp();

  // the first time, let the loader finish so the entrance is seen
  const loader = document.getElementById("loader");
  if (!saved && loader) for (let n = 0; n < 45 && !loader.classList.contains("is-done"); n++) await new Promise((r) => setTimeout(r, 100));
  if (!saved && window.SB && SB.quiet) await new Promise((r) => SB.quiet(r, 9000));   // its seats are measured while the page rests, never in the middle of a scroll
  SY = scrollY; filmSY = SY; if (saved) P.y = SY + Math.min(VH - 40, Math.max(40, saved.y));
  buildPerches();
  if (reduce && perches[0]) { const pt = perchPoint(perches[0]); if (pt) { P.x = pt.x; P.y = pt.y; } }
  alive = true; plan();
  document.documentElement.classList.add("has-bf3d"); host.style.visibility = ""; if (still) still.remove();
  // seats move only when the page itself changes size (window resized, an answer opened)
  let ct, bw = 0, bh = 0; const settle = () => { if (performance.now() - moved < 700 || (window.SB && SB.flying)) { ct = setTimeout(settle, 200); return; } cache(); };   // never in the middle of a scroll
  new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; if (Math.abs(w - bw) + Math.abs(h - bh) < 3) return; bw = w; bh = h; clearTimeout(ct); ct = setTimeout(settle, 350); }).observe(document.body);
  addEventListener("load", cache, { once: true });

  // small inspection hook, used by the tests
  window.SBButterfly = { get state() { const o = film[at()]; return { state: o.state, x: Math.round(o.x), y: Math.round(o.y - (o.state === "landed" ? SY : filmSY)), scale: +o.scale.toFixed(2), perch: o.cur ? perches.indexOf(o.cur) : -1, perches: perches.length }; } };
}
