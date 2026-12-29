/* SoulBloom — interactions. No libraries. The browser scrolls the page natively. Movement uses element.animate /
   CSS on transform and opacity, which the graphics chip plays by itself; heavy drawing lives in scene.js (its own
   processor thread). Please keep it that way: that is what keeps the site smooth. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canMove = !reduce && !!Element.prototype.animate;
  if (!canMove || !("IntersectionObserver" in window)) root.classList.add("no-anim");
  const OUT = "cubic-bezier(.16,.84,.3,1)";
  // fade and rise into place once; afterwards the element is back to plain CSS
  const rise = (el, { y = 22, d = 650, wait = 0, from = {} } = {}) => {
    if (!el) return;
    if (canMove) el.animate([{ opacity: 0, transform: `translateY(${y}px)`, ...from }, { opacity: 1, transform: "none" }], { duration: d, delay: wait, easing: OUT, fill: "backwards" });
    el.style.opacity = "";
  };
  window.SB = window.SB || {};

  /* ---------- Only what is near the screen costs anything ----------
     Sections out of view are skipped by the browser (content-visibility), with their real height reserved so the
     page never jumps. Their looping layers pause too. */
  const hdr0 = $("[data-header]"), zones = $$("main > *, .ftr, .gf"), later = zones.slice(3);
  if ("IntersectionObserver" in window) {
    const PARTS = ".lf,.tree__crown,.tree__blossom,.tree__heart,.tuft,.mini-flower,.doll,.doll__head,.doll__eyes,.wave-arm,.float-heart,.kite,.calm__aura,.calm__body,.sparkles circle,.bfly__wing,.pf__leaf,.bloom-word,.lg-flower,.lg-heart,.hf__eye,.blob-mask,.orb__fallback";   // repainted: hold still while the page moves
    const LAYERS = "[data-float],.meet__wreath,.flow__fl,.bz__idle,.faq-art__vine,.bz-sc__motes i,.cta__vine,.cta__fly i,.ftr__mist,.bz-sc__cloud,.bz-sc__stars--2,.scr__wave i,.scr__breath i,.scr__duo .ic,.decor--blobs span,.orb__ring,.bscene__ring,.mscene__glow,.mscene__cloud,.mscene__sway,.mscene__star,.hero__field img,.cl,.bscene__pollen i,.cta__glow,.bubble,.stream__track,.stream__w,.stream__f,.stream__petals i,.tmarq__track,.msc span,.nums__light,.hrt__opt,.notes__vine,.nt__sway,.perch-flower img,.bz-seat__f,.scroll-cue span";   // moved by the graphics chip: never stop on screen
    const parts = new Map(), layers = new Map(), inView = new Set(), top = hdr0 ? $$(PARTS, hdr0) : [];
    const hold = (els, on) => (els || []).forEach((e) => e.classList.toggle("hold", on));
    let moving = false, timer;
    const collect = () => zones.forEach((z) => { parts.set(z, $$(PARTS, z)); layers.set(z, $$(LAYERS, z)); const off = !inView.has(z); hold(layers.get(z), off); hold(parts.get(z), off || moving); });
    collect(); window.SB.collect = collect;                    // butterfly.js plants flowers later and calls this again
    const zio = new IntersectionObserver((ents) => ents.forEach((en) => {
      const z = en.target, on = en.isIntersecting; on ? inView.add(z) : inView.delete(z);
      hold(layers.get(z), !on); hold(parts.get(z), !on || moving);
    }), { rootMargin: "100px 0px" });
    zones.forEach((z) => zio.observe(z));
    const move = (on) => { moving = on; hold(top, on); inView.forEach((z) => hold(parts.get(z), on)); };
    window.addEventListener("scroll", () => { if (!moving) requestAnimationFrame(() => moving && move(true)); moving = true; clearTimeout(timer); timer = setTimeout(() => move(false), 160); }, { passive: true });
  }
  const river = $("main > .marquee-sec"), bank = river && zones[zones.indexOf(river) - 1], hero = bank && (bank.id === "main-next" ? bank.previousElementSibling : bank);
  if (hero && hero.classList.contains("hero")) hero.classList.add("hero--bank");
  let shelvedAt = 0;
  const shelve = () => {
    shelvedAt = innerWidth; later.forEach((z) => z.classList.remove("is-shelved"));
    const hs = later.map((z) => { const c = getComputedStyle(z); return z.offsetHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - parseFloat(c.borderTopWidth) - parseFloat(c.borderBottomWidth); });
    later.forEach((z, i) => { if (hs[i] > 0) { z.style.setProperty("contain-intrinsic-height", `auto ${hs[i].toFixed(2)}px`); z.classList.add("is-shelved"); } });
  };
  // the same for one section at a time, each in its own quiet moment
  const shelveOne = (i) => {
    const z = later[i]; if (!z) { document.body.classList.add("is-measured"); shelvedAt = innerWidth; return; }
    if (!z.classList.contains("is-shelved")) {
      z.classList.add("is-open"); const c = getComputedStyle(z), h = z.offsetHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - parseFloat(c.borderTopWidth) - parseFloat(c.borderBottomWidth);
      if (h > 0) { z.style.setProperty("contain-intrinsic-height", `auto ${h.toFixed(2)}px`); z.classList.add("is-shelved"); } z.classList.remove("is-open");
    }
    window.SB.quiet(() => shelveOne(i + 1), 20000);
  };
  if (window.CSS && CSS.supports("content-visibility", "auto")) {
    let rt, first = root.classList.contains("lazy"); const later1 = () => window.SB.quiet(shelve, 20000), go = () => { clearTimeout(rt); rt = setTimeout(() => { if (first) { first = false; window.SB.quiet(() => shelveOne(0), 20000); } else later1(); }, 400); };
    if (document.fonts) document.fonts.addEventListener("loadingdone", () => document.readyState === "complete" && shelvedAt && go());   // lettering arrived: lines may wrap differently
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
    window.addEventListener("resize", () => { if (innerWidth === shelvedAt || !shelvedAt) return; clearTimeout(rt); rt = setTimeout(shelve, 250); }, { passive: true });
  }

  /* ---------- In-page links (the browser itself does the smooth scrolling) ---------- */
  const scrollTo = (target) => window.scrollTo({ top: typeof target === "number" ? target : target.getBoundingClientRect().top + window.scrollY - 80, behavior: reduce ? "auto" : "smooth" });
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const el = document.getElementById(id.slice(1));
    if (el) { e.preventDefault(); scrollTo(el); }
  }));

  /* ---------- Loader ---------- */
  const loader = $("#loader");
  const seen = root.classList.contains("seen");
  /* heavy preparation waits for a quiet moment: after the opening, never in the middle of a scroll. One job at a time. */
  const jobs = []; let lastScroll = -1e9, busy = false;
  window.addEventListener("scroll", () => { lastScroll = performance.now(); }, { passive: true });
  // while the logo is showing the page may work as hard as it likes (the logo plays by itself); while it opens, nothing; afterwards only when the reader rests and no lights are flying
  let openedAt = seen || !loader ? 0 : Infinity;
  const nextJob = () => {
    if (!jobs.length) { busy = false; return; } busy = true;
    const now = performance.now(), j = jobs[0], hidden = openedAt === Infinity && !loader.classList.contains("is-leaving") && !loader.classList.contains("is-fading"); if (openedAt < now && !j.t) j.t = now;
    if (!hidden && (openedAt > now || ((now - lastScroll < 600 || window.SB.flying) && now - j.t < j.max))) { setTimeout(nextJob, 80); return; }
    jobs.shift(); const go = () => { try { j.fn(); } finally { setTimeout(nextJob, 60); } };
    window.requestIdleCallback ? requestIdleCallback(go, { timeout: 500 }) : setTimeout(go, 30);
  };
  window.SB.quiet = (fn, max = 3000) => { jobs.push({ fn, max }); if (!busy) nextJob(); };

  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  async function finishLoader() {
    const done = () => { openedAt = performance.now() + 900; if (loader) loader.classList.add("is-done"); root.classList.remove("logo-arriving"); };
    if (seen || !loader || loader.classList.contains("is-done")) { done(); introHero(); return; }
    // open when the logo has finished, the banner picture is ready to show and the page has nothing left to do
    const pic = $(".hero img"), last = $(".ldl__heart", loader), film = last && last.getAnimations ? last.getAnimations()[0] : null;
    await Promise.all([reduce ? pause(500) : film ? film.finished.catch(() => {}) : pause(1950), Promise.race([Promise.all([pic && pic.decode ? pic.decode().catch(() => {}) : 0, window.SBGrains]), pause(2600)])]);
    await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 700 }) : setTimeout(r, 50)));
    if (loader.classList.contains("is-done")) { done(); introHero(); return; }
    const from = loader.querySelector("[data-loader-logo]"), to = $(".hdr .logo .lgx");
    const a = from && from.getBoundingClientRect(), b = to && to.getBoundingClientRect();
    if (reduce || !a || !a.width || !b || !b.width || b.top < 0 || !from.animate) {
      loader.classList.add("is-fading"); setTimeout(done, 600); introHero(); return;
    }
    // the finished logo glides into its place in the header while the page opens behind it
    root.classList.add("logo-arriving"); loader.classList.add("is-leaving");
    from.animate([{ transform: "none" }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }],
      { duration: 1000, easing: "cubic-bezier(.6,0,.16,1)", fill: "forwards" }).finished.then(() => setTimeout(done, $(".loader__door", loader).offsetWidth ? 500 : 60), done);
    introHero(380);                                            // the words are held back from the first moment, so they never flash
  }
  if (document.readyState !== "loading") finishLoader(); else document.addEventListener("DOMContentLoaded", finishLoader, { once: true });
  setTimeout(() => loader && loader.classList.add("is-done"), 9000); // hard cap for slow networks

  /* ---------- Split text ---------- */
  function splitWords(el) {
    if (el.dataset.splitDone) return;
    const walk = (node) => {
      const out = [];
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { out.push(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            const i = document.createElement("span"); i.textContent = part; w.appendChild(i); out.push(w);
          });
        } else if (n.nodeType === 1) {
          const w = document.createElement("span"); w.className = "w";
          const i = document.createElement("span"); i.appendChild(n); w.appendChild(i); out.push(w);
        }
      });
      node.textContent = ""; out.forEach((o) => node.appendChild(o));
    };
    walk(el); el.dataset.splitDone = "1";
  }

  /* ---------- Hero intro ---------- */
  let heroPlayed = false;
  function introHero(lead = 0) {
    if (heroPlayed) return; heroPlayed = true;
    document.dispatchEvent(new Event("sb:hero"));
    if (!canMove) return;
    $$('[data-split="hero"]').forEach((h) => {
      splitWords(h);
      $$(".w>span", h).forEach((x, i) => x.animate([{ transform: "translateY(110%) rotate(4deg)" }, { transform: "none" }], { duration: 1200, delay: lead + 50 + i * 60, easing: OUT, fill: "backwards" }));
    });
    $$("[data-hero-in]").forEach((e, i) => { rise(e, { wait: lead + 250 + i * 70, d: 800 }); e.style.opacity = 1; });
    $$("[data-hero-visual]").forEach((e) => rise(e, { y: 0, wait: lead + 120, d: 1000, from: { transform: "scale(.94)" } }));
    $$(".hero__float").forEach((e, i) => e.animate([{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: lead + 800 + i * 120, easing: "cubic-bezier(.3,1.6,.5,1)", fill: "backwards" }));
  }

  /* ---------- Scroll reveals ---------- */
  if (!root.classList.contains("no-anim")) {
    // the browser tells us once when something comes into view
    const jobs = new Map();
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting && en.boundingClientRect.top > 0) return;
      io.unobserve(en.target); const past = !en.isIntersecting; (jobs.get(en.target) || []).forEach((f) => f(past)); jobs.delete(en.target);
    }), { rootMargin: "0px 0px -4% 0px" });
    const seenOnce = (el, f) => { if (!el) return; if (!jobs.has(el)) { jobs.set(el, []); io.observe(el); } jobs.get(el).push(f); };
    // already on screen: leave it alone. Whole sections are asked first, and everything is measured before anything changes, so the page is laid out once, not again and again
    const edge = innerHeight * 0.96, low = new Set(zones.filter((z) => z.getBoundingClientRect().top > edge));
    const deep = new Map($$("[data-split],[data-reveal],[data-stagger],[data-bubbles]").map((el) => { const z = el.closest("main > *, .ftr, .gf"); return [el, z && low.has(z) ? true : el.getBoundingClientRect().top > edge]; })), below = (el) => deep.get(el);
    const bring = (el, i, from, d) => { el.style.opacity = ""; el.animate([{ opacity: 0, ...from }, { opacity: 1, transform: "none" }], { duration: d, delay: i * 70, easing: OUT, fill: "backwards" }); };
    const job = (trigger, els, from, d) => {
      els = els.filter(Boolean); if (!els.length || !below(trigger)) return;
      els.forEach((e) => (e.style.opacity = 0));
      seenOnce(trigger, (past) => els.forEach((e, i) => (past ? (e.style.opacity = "") : bring(e, Math.min(i, 9), from, d))));
    };
    // headings: word by word; cards: one after another, tipping up; everything else: a soft rise
    $$("[data-split]:not([data-split='hero'])").forEach((h) => {
      if (!below(h)) return; splitWords(h); const ws = $$(".w>span", h); h.style.opacity = 0;
      seenOnce(h, (past) => { h.style.opacity = ""; if (!past) ws.forEach((w, i) => w.animate([{ transform: "translateY(115%) rotate(3deg)" }, { transform: "none" }], { duration: 1000, delay: Math.min(i, 14) * 45, easing: OUT, fill: "backwards" })); });
    });
    $$("[data-reveal]").forEach((el) => job(el, [el], { transform: "translateY(40px)" }, 1000));
    $$("[data-stagger]").forEach((g) => job(g, [...g.children], { transform: "perspective(900px) translateY(50px) rotateX(-12deg)" }, 950));
    $$("[data-bubbles]").forEach((g) => job(g, [...g.children], { transform: "scale(.3)" }, 750));
    $$(".divider, .sec").forEach((d) => seenOnce(d, () => d.classList.add("is-in")));
  } else {
    $$(".divider, .sec").forEach((d) => d.classList.add("is-in"));
  }

  /* ---------- Tied to the scroll position (played by the browser itself, no script while scrolling) ---------- */
  if (canMove && "ScrollTimeline" in window) {
    const timeline = new ScrollTimeline({ source: root, axis: "block" }), line = $(".scroll-vine span");
    if (line) line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { timeline, fill: "both" });
    let running = [];
    const drift = () => {
      running.forEach((a) => a.cancel()); const max = root.scrollHeight - innerHeight;
      running = $$("[data-parallax]").map((el) => {
        const r = el.getBoundingClientRect(), top = r.top + scrollY, a = Math.max(0, top - innerHeight), b = Math.min(max, top + r.height);
        if (b <= a) return null;
        return el.animate([{ translate: "0 0" }, { translate: `0 ${(-r.height * parseFloat(el.dataset.parallax || 0.1)).toFixed(1)}px` }], { timeline, rangeStart: CSS.px(a), rangeEnd: CSS.px(b), fill: "both" });
      }).filter(Boolean);
    };
    const ready = () => setTimeout(drift, 900); document.readyState === "complete" ? ready() : window.addEventListener("load", ready, { once: true });
    let dw = innerWidth, dt; window.addEventListener("resize", () => { if (innerWidth === dw) return; dw = innerWidth; clearTimeout(dt); dt = setTimeout(drift, 500); }, { passive: true });
  }

  /* ---------- Mouse only: pointer friend, buttons that lean to the pointer, cards that tilt ---------- */
  if (canMove && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    const cur = $(".cursor"), dot = $(".cursor__dot"), ring = $(".cursor__ring");
    if (cur) {
      let mx = 0, my = 0, rx = 0, ry = 0, raf = 0, hov = false;
      const loop = () => {
        rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2; dot.style.transform = `translate(${mx}px,${my}px)`; ring.style.transform = `translate(${rx.toFixed(1)}px,${ry.toFixed(1)}px)`;
        raf = Math.abs(mx - rx) + Math.abs(my - ry) > 0.3 ? requestAnimationFrame(loop) : 0;
      };
      window.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return; mx = e.clientX; my = e.clientY;
        if (!cur.classList.contains("is-on")) { rx = mx; ry = my; cur.classList.add("is-on"); }
        if (!raf) raf = requestAnimationFrame(loop);
      }, { passive: true });
      document.addEventListener("pointerover", (e) => { const h = !!e.target.closest("a,button,label,[data-tilt],summary"); if (h !== hov) cur.classList.toggle("is-hover", (hov = h)); }, { passive: true });
    }
    // measured once when the pointer enters, then only written to: no layout work while it moves
    const follow = (el, move, leave) => {
      let r = null, raf = 0, ev;
      el.addEventListener("pointerenter", () => { r = el.getBoundingClientRect(); });
      el.addEventListener("pointermove", (e) => { ev = e; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (r) { const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height; el.style.setProperty("--mx", x * 100 + "%"); el.style.setProperty("--my", y * 100 + "%"); move && move(x - 0.5, y - 0.5, r); } }); }, { passive: true });
      el.addEventListener("pointerleave", () => { r = null; leave && leave(); });
    };
    $$("[data-magnetic], .btn").forEach((b) => b.hasAttribute("data-magnetic") ? follow(b, (x, y, r) => (b.style.translate = `${(x * r.width * 0.25).toFixed(1)}px ${(y * r.height * 0.35).toFixed(1)}px`), () => (b.style.translate = "")) : follow(b));
    $$("[data-tilt]").forEach((c) => follow(c, (x, y) => (c.style.transform = `perspective(900px) rotateY(${(x * 10).toFixed(1)}deg) rotateX(${(-y * 10).toFixed(1)}deg)`), () => (c.style.transform = "")));
  }

  /* ---------- Counters ---------- */
  const counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return; io.unobserve(en.target);
      const el = en.target, end = parseInt(el.dataset.count, 10) || 0;
      if (reduce) { el.textContent = end.toLocaleString("en-IN"); return; }
      const t0 = performance.now(), tick = (now) => { const k = Math.min(1, (now - t0) / 1400); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString("en-IN"); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: 0.4 });
    counters.forEach((c) => { c.textContent = "0"; io.observe(c); });
  }

  /* ---------- Numbers: digits roll into place, once ---------- */
  $$("[data-nums]").forEach((g) => {
    $$("[data-roll]", g).forEach((n) => {
      const txt = Number(n.dataset.roll).toLocaleString("en-IN"), all = txt + (n.dataset.suffix || "");
      if (reduce || !("IntersectionObserver" in window)) { n.textContent = all; return; }
      let d = 0;
      n.innerHTML = `<span class="sr-only">${all.replace(/</g, "&lt;")}</span><span class="odo" aria-hidden="true">` + [...txt].map((c) => /\d/.test(c)
        ? `<span class="odo__d"><span style="--v:${10 + +c};--j:${d++}">${"01234567890123456789".split("").map((x) => `<b>${x}</b>`).join("")}</span></span>` : `<i>${c}</i>`).join("") + "</span>";
      if (n.dataset.suffix) { const e = document.createElement("i"); e.className = "odo__s"; e.textContent = n.dataset.suffix; n.lastElementChild.append(e); }
    });
    if (reduce || !("IntersectionObserver" in window)) return;
    g.classList.add("is-wait");
    new IntersectionObserver((en, io) => {
      if (!en[0].isIntersecting) return; io.disconnect();
      getComputedStyle($(".nums__row", g)).opacity;          // off-screen sections are not drawn: settle the start first
      requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove("is-wait")));
    }, { threshold: 0.3 }).observe($(".nums__row", g));
  });

  /* ---------- Header behaviour ---------- */
  const hdr = $("[data-header]");
  let lastY = 0, turned = -1e4;
  const strip = $(".announce");                                 // the bar leaves a little after this strip (180px), and returns when scrolling up
  let stripH = 0; const measure = () => { stripH = strip ? strip.offsetHeight : 0; }; measure(); window.addEventListener("resize", measure, { passive: true });
  const toTop = $("[data-top]");
  const bookbar = $("[data-bookbar]");
  let top = window.scrollY;                                    // read once, when the scroll happens: asking later makes the browser lay the page out again
  const onScroll = () => {
    const y = top;
    if (hdr) {
      hdr.classList.toggle("is-scrolled", y > 20);
      if (document.body.classList.contains("menu-open") || y <= stripH + 180 || performance.now() - turned < 500) hdr.classList.remove("is-hidden");
      else if (Math.abs(y - lastY) > 6) hdr.classList.toggle("is-hidden", y > lastY);   // ignore tiny jitters of the finger
    }
    toTop && toTop.classList.toggle("is-on", y > 900);
    if (bookbar) { const on = y > 700; bookbar.classList.toggle("is-on", on); document.body.classList.toggle("has-bookbar", on); }
    if (Math.abs(y - lastY) > 6) lastY = y;
  };
  let due = 0; window.addEventListener("scroll", () => { top = window.scrollY; if (!due) due = requestAnimationFrame(() => { due = 0; onScroll(); }); }, { passive: true }); onScroll();
  matchMedia("(orientation:portrait)").addEventListener("change", () => { turned = performance.now(); hdr && hdr.classList.remove("is-hidden"); });   // the page shifts when a phone is turned: that is not scrolling
  toTop && toTop.addEventListener("click", () => scrollTo(0));

  /* ---------- Services panel in the top menu: Esc puts it away ---------- */
  $$(".has-kids").forEach((li) => {
    const shut = (on) => li.classList.toggle("is-shut", on);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && li.matches(":hover,:focus-within")) { shut(true); if (li.contains(document.activeElement)) $(".nav__link", li).focus(); } });
    li.addEventListener("click", (e) => e.target.closest("[data-book]") && shut(true));
    li.addEventListener("pointerleave", () => shut(false)); li.addEventListener("focusout", (e) => li.contains(e.relatedTarget) || shut(false));
  });

  /* ---------- Mobile menu: its own layer with its own logo and close button ---------- */
  const burger = $("[data-burger]"), mnav = $("#mnav");
  if (burger && mnav) {
    const body = document.body, isOpen = () => body.classList.contains("menu-open");
    const setMenu = (open, focus) => {
      if (open === isOpen()) return;
      if (open) {
        const b = burger.getBoundingClientRect();               // the menu grows out of the button
        mnav.style.setProperty("--ox", b.left + b.width / 2 + "px"); mnav.style.setProperty("--oy", b.top + b.height / 2 + "px");
        mnav.scrollTop = 0;
      }
      body.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", open); mnav.setAttribute("aria-hidden", !open);
      root.style.overflow = open ? "hidden" : "";
      if (hdr) hdr.classList.remove("is-hidden");
      if (focus !== false) (open ? $("[data-menu-close]", mnav) : burger).focus({ preventScroll: true });
    };
    burger.addEventListener("click", () => setMenu(!isOpen()));
    $("[data-menu-close]", mnav).addEventListener("click", () => setMenu(false));
    mnav.addEventListener("click", (e) => {
      const k = e.target.closest("[data-kids]");
      if (k) { const box = document.getElementById(k.getAttribute("aria-controls")), o = box.hidden; box.hidden = !o; k.setAttribute("aria-expanded", o); return; }
      if (e.target.closest("a")) setMenu(false, false);
    });
    $$("[data-book]", mnav).forEach((b) => b.addEventListener("click", () => setMenu(false, false), true)); // close first, then the booking window opens
    document.addEventListener("keydown", (e) => {
      if (!isOpen()) return;
      if (e.key === "Escape") return setMenu(false);
      if (e.key !== "Tab") return;
      const f = $$("a,button", mnav).filter((x) => x.offsetParent), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    matchMedia("(min-width:1101px)").addEventListener("change", (e) => e.matches && setMenu(false, false)); // phone turned, window widened
    window.addEventListener("pageshow", (e) => e.persisted && setMenu(false, false));                      // came back with the back button
  }

  /* ---------- Testimonial 3D carousel ----------
     Follows a finger, a held mouse, or two fingers sideways on a touchpad; a double tap or a tap on a side card also moves it. */
  $$("[data-tcar]").forEach((car) => {
    const items = $$("[data-tcar-item]", car), dots = $("[data-tcar-dots]", car), stage = $("[data-tcar-stage]", car), n = items.length;
    if (!n) return;
    let i = 0, timer, at = 0, raf = 0;
    items.forEach((_, k) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Story " + (k + 1)); b.onclick = () => { go(k); auto(); }; dots.appendChild(b); });
    // p may lie between two cards while they are being moved by hand
    const place = (p) => items.forEach((it, k) => {
      let d = (((k - p) % n) + n) % n; if (d > n / 2) d -= n;
      const ad = Math.abs(d);
      it.style.transform = `translateX(calc(-50% + ${(d * 84).toFixed(2)}%)) translateZ(${(-ad * 180).toFixed(1)}px) rotateY(${(-d * 22).toFixed(2)}deg)`;
      it.style.opacity = Math.max(0, ad > 2 ? 0.24 - (ad - 2) * 0.6 : 1 - ad * 0.38).toFixed(3);
      it.style.zIndex = 10 - Math.round(ad);
    });
    const go = (to) => {
      i = ((to % n) + n) % n; at = i; cancelAnimationFrame(raf); raf = 0; car.classList.remove("is-drag"); place(i);
      items.forEach((it, k) => it.setAttribute("aria-hidden", k !== i));
      $$("button", dots).forEach((b, k) => b.classList.toggle("is-on", k === i));
    };
    const stop = () => clearInterval(timer);
    const auto = () => { stop(); if (!reduce && !car.matches(":hover")) timer = setInterval(() => go(i + 1), 6000); };
    const follow = (p) => { at = p; car.classList.add("is-drag"); if (!raf) raf = requestAnimationFrame(() => { raf = 0; place(at); }); };
    const step = () => items[0].offsetWidth * 0.84;            // how far apart two cards are
    $("[data-tcar-prev]", car).onclick = () => { go(i - 1); auto(); };
    $("[data-tcar-next]", car).onclick = () => { go(i + 1); auto(); };

    let down = null, tap = 0;
    stage.addEventListener("pointerdown", (e) => { if (e.button) return; stop(); down = { id: e.pointerId, x: e.clientX, t: performance.now(), from: i, moved: false }; });
    window.addEventListener("pointermove", (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      if (!down.moved && Math.abs(dx) < 6) return;
      down.moved = true; follow(down.from - Math.max(-1.6, Math.min(1.6, dx / step())));
    }, { passive: true });
    const up = (e) => {
      if (!down || e.pointerId !== down.id) return;
      const d = down, dx = e.clientX - d.x, now = performance.now(); down = null;
      if (d.moved) {
        const quick = now - d.t < 300 && Math.abs(dx) > 30;    // a flick is enough
        let to = Math.round(at); if (to === d.from && (quick || Math.abs(dx) > 60)) to += dx < 0 ? 1 : -1;
        go(e.type === "pointercancel" ? d.from : to);
      } else if (e.type === "pointerup") {
        const r = items[i].getBoundingClientRect(), side = e.clientX < r.left ? -1 : e.clientX > r.right ? 1 : 0;
        if (side) go(i + side);
        else if (now - tap < 360) { tap = 0; go(i + (e.clientX < r.left + r.width / 2 ? -1 : 1)); }
        else tap = now;
      }
      auto();
    };
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);

    let rest;
    stage.addEventListener("wheel", (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || down) return;
      stop(); follow(at + Math.max(-0.35, Math.min(0.35, e.deltaX * (e.deltaMode ? 24 : 1) / step())));
      clearTimeout(rest); rest = setTimeout(() => { const from = i, lean = at - from; go(Math.abs(lean) > 0.12 && Math.abs(lean) < 0.5 ? from + Math.sign(lean) : Math.round(at)); auto(); }, 130);
    }, { passive: true });
    // while the pointer is on the cards, two fingers sideways must not make the browser go "back"
    car.addEventListener("mouseenter", () => { stop(); root.style.overscrollBehaviorX = "none"; });
    car.addEventListener("mouseleave", () => { root.style.overscrollBehaviorX = ""; if (!down) auto(); });
    // the row is only as tall as the longest story, so no empty gap above the arrows
    let wide = 0;
    const fit = () => { wide = innerWidth; const h = Math.max(...items.map((it) => it.offsetHeight)); if (h > 80) stage.style.height = h + 14 + "px"; };
    fit(); if (document.fonts) document.fonts.ready.then(fit);
    window.addEventListener("resize", () => { if (innerWidth !== wide) fit(); }, { passive: true });
    go(0); auto();
  });

  /* ---------- Video carousel + YouTube facade ---------- */
  $$(".video-sec").forEach((sec) => {
    const track = $("[data-vtrack]", sec); if (!track) return;
    const step = () => (track.querySelector(".vcard")?.getBoundingClientRect().width || 400) + 22;
    $("[data-vnext]", sec)?.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
    $("[data-vprev]", sec)?.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-yt]"); if (!b || !b.dataset.yt) return;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0&modestbranding=1`;
    f.title = b.getAttribute("aria-label") || "YouTube video"; f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"; f.allowFullscreen = true;
    b.replaceChildren(f); b.removeAttribute("data-yt");
  });

  /* ---------- FAQ: one answer at a time ----------
     The open answer closes while the next one opens, on the same clock, so the list never jumps.
     The list also keeps room for its longest answer: the page below stays still. */
  $$("[data-faq]").forEach((list) => {
    const its = $$(".faq__it", list), body = (d) => $(".faq__a", d), MS = 420, now = new Map();
    const move = (d, open) => {
      const a = body(d), was = d.open ? a.offsetHeight : 0;
      if (now.has(d)) now.get(d).cancel();
      d.classList.toggle("is-closing", !open);
      if (!canMove) { d.open = open; d.classList.remove("is-closing"); return; }
      d.open = true; const to = open ? a.offsetHeight : 0; a.style.overflow = "hidden";
      const an = a.animate([{ height: was + "px", opacity: open ? 0.2 : 1 }, { height: to + "px", opacity: open ? 1 : 0 }], { duration: MS, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" });
      now.set(d, an);
      an.onfinish = () => { if (now.get(d) !== an) return; if (!open) d.open = false; an.cancel(); now.delete(d); a.style.overflow = ""; d.classList.remove("is-closing"); };
    };
    const isOpen = (d) => d.open && !d.classList.contains("is-closing");
    its.forEach((d) => $("summary", d).addEventListener("click", (e) => {
      e.preventDefault(); const open = !isOpen(d);
      its.forEach((o) => { if (o !== d && isOpen(o)) move(o, false); });
      move(d, open);
    }));
    let width = 0;
    const room = () => {
      if (now.size || !its.length) return;
      width = list.offsetWidth; const was = its.map((d) => d.open);
      list.style.minHeight = ""; its.forEach((d) => { d.open = true; });
      const hs = its.map((d) => body(d).offsetHeight), all = list.offsetHeight;
      its.forEach((d, n) => { d.open = was[n]; });
      list.style.minHeight = Math.ceil(all - hs.reduce((x, y) => x + y, 0) + Math.max(...hs)) + "px";
    };
    room(); if (document.fonts) document.fonts.ready.then(room);
    let t, win = innerWidth; addEventListener("resize", () => { if (innerWidth === win) return; win = innerWidth; clearTimeout(t); t = setTimeout(() => { if (list.offsetWidth !== width) room(); }, 200); });
  });

  /* ---------- Events filter ---------- */
  $$("[data-filter]").forEach((bar) => {
    const grid = bar.parentElement.querySelector(".ev-grid");
    bar.addEventListener("click", (e) => {
      const c = e.target.closest(".chip"); if (!c) return;
      $$(".chip", bar).forEach((x) => x.classList.toggle("is-on", x === c));
      const f = c.dataset.f;
      $$(".ev", grid).forEach((ev) => {
        const show = f === "all" || ev.dataset.cat === f;
        if (show && ev.classList.contains("is-hide")) { ev.classList.remove("is-hide"); rise(ev, { d: 450 }); }
        else if (!show) ev.classList.add("is-hide");
      });
    });
  });

  /* ---------- Hanging notes: turn over, one at a time ---------- */
  $$("[data-notes]").forEach((line) => {
    const notes = $$(".nt", line);
    const set = (n, open, focus) => {
      const front = $(".nt__front", n), back = $(".nt__back", n);
      n.classList.toggle("is-open", open); front.setAttribute("aria-expanded", open); front.inert = open; back.inert = !open;
      if (focus) (open ? $(".nt__reply", n) : front).focus({ preventScroll: true });
    };
    notes.forEach((n) => {
      $(".nt__front", n).addEventListener("click", () => {
        notes.forEach((o) => o !== n && o.classList.contains("is-open") && set(o, false));
        set(n, true, true);
        if (getComputedStyle(line).overflowX === "auto") line.scrollTo({ left: n.offsetLeft + n.offsetWidth / 2 - line.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
      });
      $(".nt__close", n).addEventListener("click", () => set(n, false, true));
      n.addEventListener("keydown", (e) => { if (e.key === "Escape" && n.classList.contains("is-open")) set(n, false, true); });
    });
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => line.classList.toggle("is-live", en[0].isIntersecting)).observe(line);
  });

  /* ---------- Services window: a name opens its photo and words ---------- */
  $$("[data-help]").forEach((hc) => {
    const row = $("[data-help-row]", hc), card = $("[data-help-card]", hc), btns = $$(".hc__b", hc), pics = $$(".hc__im", hc), panes = $$(".hc__pane", hc);
    let now = 0, wait = 0, x0 = 0, y0 = 0;
    const show = (i, glide) => {
      now = (i + btns.length) % btns.length;
      btns.forEach((b, k) => b.setAttribute("aria-pressed", k === now)); pics.forEach((p, k) => p.classList.toggle("is-on", k === now));
      panes.forEach((p, k) => { p.classList.toggle("is-on", k === now); p.inert = k !== now; });
      if (glide && row.scrollWidth > row.clientWidth) { const b = btns[now].parentElement; row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" }); }
    };
    if (!btns.length) return;
    btns.forEach((b, i) => {
      b.addEventListener("click", () => { clearTimeout(wait); show(i, true); });
      b.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse" || row.scrollWidth > row.clientWidth) return; clearTimeout(wait); wait = setTimeout(() => show(i), 170); });
      b.addEventListener("pointerleave", () => clearTimeout(wait));
    });
    card.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    card.addEventListener("touchend", (e) => {            // a sideways swipe on the card = next or previous
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(dy)) show(now + (dx < 0 ? 1 : -1), true);
    }, { passive: true });
    show(0);
  });

  $$("[data-mood]").forEach((m) => {
    const acts = $("[data-mood-out]", m), msg = $("[data-mood-msg]", m), bk = $("[data-mood-book]", m), lk = $("[data-mood-link]", m);
    const heart = $("[data-mood-heart]", m), opts = $$(".hrt__opt", m), faces = $$(".hf", heart), hello = m.dataset.hello, world = $(".msc", m.closest(".sec") || document);
    const hop = () => { heart.classList.remove("is-hop"); void heart.offsetWidth; heart.classList.add("is-hop"); };
    heart.addEventListener("animationend", (e) => { if (e.animationName === "hbHop") heart.classList.remove("is-hop"); });
    const show = (o) => {                                   // o = the feeling that was tapped, or null for the happy hello
      const was = o && o.getAttribute("aria-pressed") === "true"; if (was) o = null;   // tap again to go back
      opts.forEach((x) => x.setAttribute("aria-pressed", x === o));
      const f = o ? o.dataset.face : "happy"; faces.forEach((g) => g.classList.toggle("is-on", g.dataset.face === f));
      if (o) m.dataset.moodIs = o.dataset.kind; else delete m.dataset.moodIs;
      msg.textContent = o ? o.dataset.msg : hello; acts.hidden = !o;
      if (o) {
        bk.dataset.book = o.dataset.svc || ""; bk.querySelector("span").textContent = o.dataset.svcName ? "Book " + o.dataset.svcName : "Book a session";
        lk.hidden = !o.dataset.svcUrl; if (o.dataset.svcUrl) lk.href = o.dataset.svcUrl;
      }
      hop();
    };
    opts.forEach((o) => o.addEventListener("click", () => show(o)));
    heart.addEventListener("click", () => {                 // a hug: hop and a few little hearts
      hop(); if (reduce || !heart.animate) return;
      for (let i = 0; i < 7; i++) {
        const h = document.createElement("span"); h.className = "hrt__pop";
        h.innerHTML = `<svg viewBox="0 0 300 280"><path d="M150 262C120 236 28 184 24 106C21 58 56 28 94 30C122 31 141 48 150 66C159 48 178 31 206 30C244 28 279 58 276 106C272 184 180 236 150 262Z" fill="${["#F2669B", "#C58BF0", "#F9A8C9"][i % 3]}"/></svg>`;
        heart.appendChild(h); const a = (-160 + i * 23 + Math.random() * 12) * Math.PI / 180, d = 120 + Math.random() * 50;
        h.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(1.15) rotate(${(i - 3) * 14}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${Math.cos(a) * d * 1.1}px,${Math.sin(a) * d * 1.1 + 26}px) scale(.8)`, opacity: 0 }], { duration: 1300, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => h.remove();
      }
    });
    let live = false;
    if (matchMedia("(hover:hover)").matches && !reduce) addEventListener("pointermove", (e) => {   // eyes follow the cursor
      if (!live) return; const r = heart.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height * 0.5, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / 260);
      heart.style.setProperty("--ex", `${((dx / l) * 6 * k).toFixed(1)}px`); heart.style.setProperty("--ey", `${((dy / l) * 5 * k).toFixed(1)}px`);
    }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { live = en[0].isIntersecting; m.classList.toggle("is-live", live); }).observe(heart); else m.classList.add("is-live");
    if (world && "IntersectionObserver" in window) new IntersectionObserver((en) => world.classList.toggle("is-live", en[0].isIntersecting)).observe(world);
  });

  /* ---------- Meet your counsellor: she steps in once; with a mouse, she and the flowers shift a little for depth ---------- */
  $$("[data-meet]").forEach((m) => {
    if (reduce || !("IntersectionObserver" in window)) return;
    m.classList.add("is-wait");
    new IntersectionObserver((en, io) => { if (!en[0].isIntersecting) return; io.disconnect(); getComputedStyle(m).opacity; requestAnimationFrame(() => requestAnimationFrame(() => m.classList.remove("is-wait"))); }, { threshold: 0.28 }).observe(m);
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    let to = 0, at = 0, raf = 0;
    const her = $(".meet__her", m), grass = $(".meet__moon--front", m);
    const go = () => { at += (to - at) * 0.08; if (her) her.style.translate = `${(at * 4).toFixed(2)}px 0`; if (grass) grass.style.translate = `${(at * -6).toFixed(2)}px 0`; raf = Math.abs(to - at) > 0.004 ? requestAnimationFrame(go) : 0; };
    const sec = m.closest(".sec") || m;
    sec.addEventListener("pointermove", (e) => { to = (e.clientX / innerWidth - 0.5) * 2; if (!raf) raf = requestAnimationFrame(go); }, { passive: true });
    sec.addEventListener("pointerleave", () => { to = 0; if (!raf) raf = requestAnimationFrame(go); });
  });

  /* ---------- How it works: the phone follows the steps. Point at a step, or tap it, to see its screen at once ---------- */
  $$("[data-flow]").forEach((f) => {
    const steps = $$(".flow__step", f), scr = $$(".scr", f), STAY = 4200;
    let at = 0, seen = false, held = false, timer = 0;
    const show = (n) => {
      if (n !== at) { at = n; steps.forEach((s, i) => s.classList.toggle("is-on", i === n)); scr.forEach((s, i) => { s.classList.toggle("is-on", i === n); s.classList.toggle("is-past", i < n); }); }
      play();
    };
    const play = () => {
      clearTimeout(timer);
      const go = seen && !held && !reduce && steps.length > 1;
      f.classList.toggle("is-playing", go);
      if (go) timer = setTimeout(() => show((at + 1) % steps.length), STAY);
    };
    steps.forEach((s, i) => {
      s.addEventListener("click", () => { held = true; show(i); const r = $(".ph", f).getBoundingClientRect(); if (r.bottom < innerHeight * 0.4) scrollTo(r.top + window.scrollY - 84); clearTimeout(timer); timer = setTimeout(() => { held = s.matches(":hover") && matchMedia("(hover:hover)").matches; play(); }, 9000); });
      s.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; held = true; show(i); });
      s.addEventListener("pointerleave", (e) => { if (e.pointerType !== "mouse") return; held = false; play(); });
    });
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { const on = en[en.length - 1].isIntersecting; if (on !== seen) { seen = on; play(); } }, { threshold: 0.2 }).observe(f);
  });

  /* ---------- Breathe with the bloom: about a minute, whichever rhythm is chosen ---------- */
  $$("[data-breath]").forEach((b) => {
    const q = (n) => $(`[data-breath-${n}]`, b), stage = q("stage"), btn = q("btn"), count = q("count"), word = q("word"), say = q("say"), dot = q("dot"), arcs = q("arcs"), marks = q("rounds"), done = q("done"), live = q("live"), air = $(".bz__air", b);
    const petals = $$("[data-breath-petals]", b), radios = $$("input", b), play = count.innerHTML, how = say.textContent, NS = "http://www.w3.org/2000/svg";
    const LOW = [0.6, 0.67, 0.8], TURN = [-34, 26, -20];
    let run = 0, turning = null, phases = [], rounds = 3;
    const nap = (ms) => new Promise((r) => setTimeout(r, ms));
    const near = $$("[data-breath-near]", b), motes = q("motes");   // the garden breathes too
    const setup = () => {
      b.dataset.feel = radios.find((r) => r.checked).value;           // the CSS paints the matching sky
      const [i, h, o, k] = b.dataset.feel.split("-").map(Number);
      phases = [["in", i, "Breathe in", "in"], ["hold", h, "Hold", "hold"], ["out", o, "Breathe out", "out"], ["low", k, "Hold", "hold"]].filter((p) => p[1]);
      const total = phases.reduce((n, p) => n + p[1], 0); rounds = Math.max(3, Math.round(60 / total));
      let from = 0; arcs.replaceChildren(...phases.map((p) => {
        const c = document.createElementNS(NS, "circle"), len = (p[1] / total) * 360 - 7;   // a small gap between the parts
        c.setAttribute("cx", 100); c.setAttribute("cy", 100); c.setAttribute("r", 95); c.setAttribute("pathLength", 360);
        c.style.cssText = `--c:var(--${p[3]});stroke-dasharray:${len} 360;stroke-dashoffset:${-from - 3.5}`; from += len + 7; return c;
      }));
      marks.replaceChildren(...Array.from({ length: rounds }, () => document.createElement("i")));
    };
    const bloom = (open, sec) => {
      if (reduce) return;
      const t = `transform ${sec}s cubic-bezier(.45,.05,.55,.95)`;
      petals.forEach((p, n) => { p.style.transition = t; p.style.transform = open ? "scale(1.02) rotate(0deg)" : `scale(${LOW[n]}) rotate(${TURN[n]}deg)`; });
      air.style.transition = t; air.style.transform = `scale(${open ? 1.1 : 0.72})`;
      near.forEach((g) => { g.style.transition = t; g.style.transform = open ? `translateY(-${g.dataset.breathNear}px) scale(1.025)` : ""; });
      motes.style.transition = t; motes.style.transform = open ? "translateY(-46px)" : "";
    };
    const rest = () => { petals.forEach((p) => { p.style.transition = "transform 1.4s ease-in-out"; p.style.transform = ""; }); air.style.transition = "transform 1.4s ease-in-out"; air.style.transform = ""; [...near, motes].forEach((g) => { g.style.transition = "transform 1.4s ease-in-out"; g.style.transform = ""; }); };
    const stop = (finished) => {
      run++; if (turning) turning.cancel(); turning = null;
      b.classList.remove("is-on"); b.classList.toggle("is-done", !!finished); done.hidden = !finished;
      count.innerHTML = play; word.textContent = finished ? "Once more" : "Tap to start"; btn.setAttribute("aria-label", "Start breathing"); say.textContent = how; rest();
      if (!finished) $$("i", marks).forEach((m) => m.classList.remove("is-full"));
    };
    const petalsFly = () => { if (canMove) for (let n = 0; n < 12; n++) { const f = document.createElement("i"), a = n * 30; f.className = "bz__fly"; stage.append(f); f.animate([{ opacity: 0, transform: `rotate(${a}deg) translateY(-60px) scale(.4)` }, { opacity: 1, offset: 0.25 }, { opacity: 0, transform: `rotate(${a + 40}deg) translateY(-${stage.offsetWidth * 0.56}px) scale(1)` }], { duration: 2400, delay: (n % 4) * 90, easing: OUT }).onfinish = () => f.remove(); } };
    const start = async () => {
      const me = ++run, on = () => me === run;
      setup(); b.classList.remove("is-done"); done.hidden = true; b.classList.add("is-on"); btn.setAttribute("aria-label", "Stop breathing exercise");
      const r = stage.getBoundingClientRect(), shift = r.top - Math.max(84, (innerHeight - r.height) / 2);   // the flower always comes to the middle of the screen
      if (Math.abs(shift) > 8) window.scrollTo({ top: scrollY + shift, behavior: reduce ? "auto" : "smooth" });
      say.textContent = "Sit comfortably and relax your shoulders"; count.textContent = "…"; word.textContent = "Get ready"; live.textContent = "Get ready"; bloom(false, 2.4); await nap(2600);
      for (let n = 0; n < rounds && on(); n++) {
        say.textContent = `Round ${n + 1} of ${rounds}. Tap the flower to stop`;
        const total = phases.reduce((t, p) => t + p[1], 0);
        turning = canMove ? dot.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: total * 1000 }) : null;
        const t0 = performance.now(); let t = 0;
        for (let k = 0; k < phases.length && on(); k++) {
          const [kind, sec, text] = phases[k];
          word.textContent = live.textContent = text; [...arcs.children].forEach((c, x) => c.classList.toggle("is-now", x === k));
          if (kind === "in") bloom(true, sec); if (kind === "out") bloom(false, sec);
          if (navigator.vibrate && matchMedia("(pointer:coarse)").matches) navigator.vibrate(kind === "in" ? 40 : 18);
          for (let left = sec; left > 0; left--) { count.textContent = left; t++; await nap(t0 + t * 1000 - performance.now()); if (!on()) return; }
        }
        if (on()) marks.children[n].classList.add("is-full");
      }
      if (on()) { live.textContent = $("p", done).textContent; stop(true); petalsFly(); const low = done.getBoundingClientRect().bottom - innerHeight + (innerWidth < 900 ? 150 : 40); if (low > 0) window.scrollTo({ top: scrollY + low, behavior: reduce ? "auto" : "smooth" }); }
    };
    btn.addEventListener("click", () => (b.classList.contains("is-on") ? stop(false) : start()));
    radios.forEach((r) => r.addEventListener("change", () => { if (b.classList.contains("is-on")) start(); else { stop(false); setup(); } }));
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { if (!en[en.length - 1].isIntersecting && b.classList.contains("is-on")) stop(false); }).observe(stage);   // walked away: end quietly
    setup();
  });

  /* ---------- Little letters: the letter rises out of its envelope when the reader arrives ---------- */
  if (canMove && "IntersectionObserver" in window) $$(".news").forEach((n) => {
    if (n.getBoundingClientRect().top < innerHeight) return;
    n.classList.add("is-tucked");
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); n.classList.remove("is-tucked"); } }, { threshold: 0.45 }); io.observe(n);
  });

  /* ---------- AJAX forms (contact, newsletter) ---------- */
  const csrf = () => (document.cookie.match(/csrftoken=([^;]+)/) || [])[1] || ($("[name=csrfmiddlewaretoken]") || {}).value || "";
  window.SB.csrf = csrf;
  $$("form[data-ajax]").forEach((f) => f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("[data-msg]", f) || f.parentElement.querySelector("[data-msg]");
    const btn = $("button[type=submit]", f); btn.disabled = true;
    try {
      const r = await fetch(f.dataset.ajax, { method: "POST", body: new FormData(f), headers: { "X-CSRFToken": csrf() } });
      const d = await r.json();
      msg.textContent = d.ok ? d.message : d.error; msg.style.color = d.ok ? "" : "#B0405A";
      if (d.ok) { f.reset(); const n = f.closest(".news"); if (n) n.classList.add("is-sent"); window.SB.burst && window.SB.burst(btn); }
    } catch (err) { msg.textContent = "Something went wrong — please WhatsApp us instead."; }
    btn.disabled = false;
  }));

  /* ---------- Petal burst (celebration) ---------- */
  window.SB.burst = (el) => {
    if (!canMove) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let k = 0; k < 18; k++) {
      const p = document.createElement("span"); p.className = "petal-burst";
      p.style.background = ["#C9B8F5", "#9F86E0", "#A9D3B1", "#F6C9B5", "#E8C27A"][k % 5];
      p.style.left = cx + "px"; p.style.top = cy + "px"; document.body.appendChild(p);
      const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 160, x = Math.cos(a) * d, y = Math.sin(a) * d - 60, q = Math.random() * 540;
      p.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x}px,${y}px) rotate(${q}deg)`, opacity: 1, offset: 0.45, easing: "ease-in" }, { transform: `translate(${x}px,${y + 160}px) rotate(${q + 60}deg)`, opacity: 0 }], { duration: 1900, easing: OUT }).onfinish = () => p.remove();
    }
  };

  /* ---------- Instant navigation: prefetch on hover/touch where Speculation Rules are unsupported ---------- */
  if (false) {
    const done = new Set();
    const warm = (e) => {
      const a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.search || done.has(u.pathname) || /^\/(admin|django-admin|api|documents)\//.test(u.pathname)) return;
      done.add(u.pathname);
      const l = document.createElement("link"); l.rel = "prefetch"; l.href = u.pathname; document.head.appendChild(l);
    };
    document.addEventListener("pointerover", warm, { passive: true });
    document.addEventListener("touchstart", warm, { passive: true });
  }
})();
