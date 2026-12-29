/* SoulBloom — booking popup (service → time slot → details → confirm) + event RSVP */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const modal = $("#book");
  const services = JSON.parse(($("#sb-services") || {}).textContent || "[]");
  const byId = Object.fromEntries(services.map((s) => [String(s.id), s]));
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const csrf = () => (document.cookie.match(/csrftoken=([^;]+)/) || [])[1] || ($("[name=csrfmiddlewaretoken]") || {}).value || "";
  let lastFocus = null;

  /* ---------- generic modal open/close ---------- */
  function openModal(m) {
    lastFocus = document.activeElement;
    m.classList.add("is-open"); m.setAttribute("aria-hidden", "false");
    document.documentElement.style.overflow = "hidden";
    setTimeout(() => { const f = $("input:not([type=hidden]):not(.hp),button:not([data-close])", $(".modal__panel", m)); f && f.focus({ preventScroll: true }); }, 350);
  }
  function closeModal(m) {
    m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true");
    document.documentElement.style.overflow = "";
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  $$(".modal").forEach((m) => {
    m.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeModal(m); });
    m.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal(m);
      if (e.key === "Tab") { // focus trap
        const f = $$("a[href],button:not([disabled]),input:not([type=hidden]):not(.hp),select,textarea", m).filter((x) => x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  });

  if (!modal) return;
  const form = $("[data-book-form]", modal);
  const steps = $$(".step", form);
  const state = { step: 1, service: null, date: null, slot: null, slotLabel: "" };

  function go(n) {
    state.step = n;
    steps.forEach((s) => s.classList.toggle("is-on", +s.dataset.step === n));
    $$("[data-dot]", modal).forEach((d) => { const k = +d.dataset.dot; d.classList.toggle("is-on", k === n); d.classList.toggle("is-done", k < n); });
    $("[data-progress]", modal).style.width = Math.min(n, 4) * 25 + "%";
    $(".modal__panel", modal).scrollTop = 0;
    if (n === 2) loadDays();
    if (n === 4) review();
    summary();
  }

  function summary() {
    const box = $("[data-summary]", modal), s = byId[state.service];
    box.hidden = !s;
    if (!s) return;
    $("[data-sum-service]", box).textContent = s.title;
    $("[data-sum-when]", box).textContent = state.slot ? `${fmtDate(state.date)} · ${state.slotLabel}` : `${s.duration} min session`;
    $("[data-sum-price]", box).textContent = inr(s.price) + " " + (s.note || "");
  }

  function selectService(id, silent) {
    id = String(id || "");
    if (!byId[id]) return;
    if (state.service !== id) { state.slot = null; state.date = null; $("[data-field-slot]", form).value = ""; }
    state.service = id;
    $("[data-field-service]", form).value = id;
    const r = $(`input[name=svc_choice][value="${id}"]`, form); if (r) r.checked = true;
    $("[data-step='1'] [data-next]", form).disabled = false;
    // session modes allowed by the service
    const mode = byId[id].mode;
    $$("input[name=mode]", form).forEach((m) => { m.disabled = (mode === "online" && m.value === "in_person") || (mode === "in_person" && m.value === "online"); if (m.disabled && m.checked) { m.checked = false; } });
    if (!$("input[name=mode]:checked", form)) { const first = $("input[name=mode]:not(:disabled)", form); first && (first.checked = true); }
    // partner field relevant for couple services
    const t = (byId[id].title + byId[id].name).toLowerCase();
    $("[data-partner]", form).style.display = /couple|marri|relation|premarital|marital/.test(t) ? "" : "none";
    if (!silent) summary();
  }

  /* open from any [data-book] button anywhere on the site */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-book]"); if (!b) return;
    if (b.closest("#book")) return;
    e.preventDefault();
    const current = document.body.dataset.currentService;
    const id = b.dataset.book || current || "";
    if (state.step === 5) reset();
    if (id && byId[id]) { selectService(id); go(2); /* service pre-selected; 'Back' lets them change it */ }
    else go(1);
    openModal(modal);
  });
  form.addEventListener("change", (e) => {
    if (e.target.name === "svc_choice") selectService(e.target.value);
  });
  $$("[data-next]", form).forEach((b) => b.addEventListener("click", () => {
    if (state.step === 3 && !validateDetails()) return;
    go(state.step + 1);
  }));
  $$("[data-back]", form).forEach((b) => b.addEventListener("click", () => go(state.step - 1)));

  /* ---------- Step 2: dates & slots ---------- */
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parseD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fmtDate = (s) => { if (!s) return ""; const d = parseD(s); return `${dayNames[d.getDay()]}, ${d.getDate()} ${mon[d.getMonth()]}`; };
  let daysFor = null;
  async function loadDays() {
    const box = $("[data-dates]", form);
    if (daysFor === state.service && box.children.length > 1) return;
    daysFor = state.service;
    box.innerHTML = '<div class="skeleton-row"></div>';
    $("[data-slots]", form).innerHTML = '<p class="muted">Choose a date to see open times.</p>';
    try {
      const r = await fetch(`/api/booking/days/?service=${state.service}`); const d = await r.json();
      box.innerHTML = "";
      let firstOpen = null;
      d.days.forEach((day) => {
        const dt = parseD(day.date);
        const b = document.createElement("button"); b.type = "button"; b.className = "date"; b.dataset.date = day.date; b.disabled = !day.count;
        b.innerHTML = `<small>${dayNames[dt.getDay()]}</small><strong>${dt.getDate()}</strong><small>${mon[dt.getMonth()]}</small><em>${day.count ? day.count + " open" : "—"}</em>`;
        b.setAttribute("aria-label", `${fmtDate(day.date)}, ${day.count} times available`);
        box.appendChild(b);
        if (day.count && !firstOpen) firstOpen = b;
      });
      const pick = state.date && box.querySelector(`[data-date="${state.date}"]:not(:disabled)`) || firstOpen;
      if (pick) pickDate(pick); else $("[data-slots]", form).innerHTML = '<p class="muted">No open times right now — WhatsApp us and we\'ll find one for you.</p>';
    } catch (e) { box.innerHTML = '<p class="form-err">Could not load dates. Please try again.</p>'; daysFor = null; }
  }
  $("[data-dates]", form).addEventListener("click", (e) => { const b = e.target.closest(".date"); if (b) pickDate(b); });
  async function pickDate(b) {
    $$(".date", form).forEach((x) => x.classList.toggle("is-on", x === b));
    b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    if (state.date !== b.dataset.date) { state.slot = null; $("[data-step='2'] [data-next]", form).disabled = true; }
    state.date = b.dataset.date;
    const box = $("[data-slots]", form); box.innerHTML = '<div class="skeleton-row"></div>';
    const r = await fetch(`/api/booking/slots/?service=${state.service}&date=${state.date}`); const d = await r.json();
    if (!d.slots || !d.slots.length) { box.innerHTML = '<p class="muted">This day just filled up — try another.</p>'; return; }
    const groups = {};
    d.slots.forEach((s) => (groups[s.period] = groups[s.period] || []).push(s));
    box.innerHTML = Object.entries(groups).map(([g, list]) => `<div class="slots__grp"><h4>${g}</h4><div class="slots__list">${list.map((s) =>
      `<button type="button" class="slot${state.slot === s.value ? " is-on" : ""}" data-v="${s.value}">${s.label}</button>`).join("")}</div></div>`).join("");
    summary();
  }
  $("[data-slots]", form).addEventListener("click", (e) => {
    const b = e.target.closest(".slot"); if (!b) return;
    $$(".slot", form).forEach((x) => x.classList.toggle("is-on", x === b));
    state.slot = b.dataset.v; state.slotLabel = b.textContent;
    $("[data-field-slot]", form).value = state.slot;
    $("[data-step='2'] [data-next]", form).disabled = false;
    summary();
  });

  /* ---------- Step 3: details ---------- */
  function validateDetails() {
    let ok = true, msg = "";
    $$(".fld", $("[data-step='3']", form)).forEach((f) => f.classList.remove("is-err"));
    const need = [["name", (v) => v.trim().length > 1, "Please tell us your name."], ["phone", (v) => v.replace(/\D/g, "").length >= 8, "Please add a valid phone number."],
      ["email", (v) => /^\S+@\S+\.\S+$/.test(v), "Please add a valid email."]];
    need.forEach(([n, test, m]) => { const el = form.elements[n]; if (!test(el.value)) { ok = false; msg = msg || m; el.closest(".fld").classList.add("is-err"); } });
    if (ok && !form.elements.consent.checked) { ok = false; msg = "Please tick the privacy note to continue."; }
    $("[data-err]", form).textContent = msg;
    if (!ok) { const bad = $(".is-err input", form); bad && bad.focus(); }
    return ok;
  }

  /* ---------- Step 4: review & submit ---------- */
  function review() {
    const s = byId[state.service], f = form.elements;
    const rows = [["Support", s.title], ["When", `${fmtDate(state.date)} · ${state.slotLabel} IST`], ["Format", f.mode.value === "in_person" ? "In person" : "Online video"],
      ["Duration", s.duration + " minutes"], ["Fee", inr(s.price) + " " + (s.note || "")], ["Name", f.name.value], ["Contact", `${f.phone.value} · ${f.email.value}`]];
    if (f.partner_name.value) rows.push(["Partner", f.partner_name.value]);
    $("[data-review]", form).innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${String(v).replace(/</g, "&lt;")}</dd>`).join("");
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (state.step !== 4) return;
    const btn = $("[data-submit]", form), err = $("[data-err-final]", form);
    btn.disabled = true; err.textContent = ""; btn.querySelector("span").textContent = "Booking…";
    try {
      const r = await fetch("/api/booking/book/", { method: "POST", body: new FormData(form), headers: { "X-CSRFToken": csrf() } });
      const d = await r.json();
      if (!d.ok) {
        err.textContent = d.error;
        if (d.field === "slot") { daysFor = null; setTimeout(() => go(2), 1200); }
      } else {
        $("[data-done-ref]", form).textContent = d.reference;
        $("[data-done-when]", form).textContent = `${d.service} · ${d.when}`;
        $("[data-done-h]", form).textContent = d.heading; $("[data-done-msg]", form).textContent = d.message;
        $("[data-gcal]", form).href = d.gcal;
        go(5); window.SB && window.SB.burst && window.SB.burst($(".done__bloom", form));
        window.gtag && gtag("event", "generate_lead", { event_category: "booking", event_label: d.service, value: byId[state.service].price, currency: "INR" });
        window.dataLayer && dataLayer.push({ event: "booking_submitted", service: d.service });
      }
    } catch (x) { err.textContent = "Network hiccup — please try again or WhatsApp us."; }
    btn.disabled = false; btn.querySelector("span").textContent = btn.dataset.say || "Confirm booking";
  });

  function reset() {
    form.reset(); Object.assign(state, { step: 1, service: null, date: null, slot: null }); daysFor = null;
    $("[data-dates]", form).innerHTML = ""; $("[data-step='1'] [data-next]", form).disabled = true;
  }

  // deep link: /?book=ID or #book
  const q = new URLSearchParams(location.search).get("book");
  if (q !== null || location.hash === "#book") setTimeout(() => { if (byId[q]) selectService(q); go(1); openModal(modal); }, 600);

  /* ---------- Event RSVP ---------- */
  const rs = $("#rsvp");
  if (rs) {
    const f = $("[data-rsvp-form]", rs), done = $("[data-rsvp-done]", rs);
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-rsvp]"); if (!b) return;
      $("[data-rsvp-id]", rs).value = b.dataset.rsvp; $("[data-rsvp-title]", rs).textContent = b.dataset.title;
      $("[data-rsvp-when]", rs).textContent = b.dataset.when; $("[data-rsvp-cat]", rs).textContent = b.dataset.cat;
      f.hidden = false; done.hidden = true; $("[data-err]", f).textContent = "";
      openModal(rs);
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const r = await fetch("/api/events/rsvp/", { method: "POST", body: new FormData(f), headers: { "X-CSRFToken": csrf() } });
      const d = await r.json();
      if (!d.ok) { $("[data-err]", f).textContent = d.error; return; }
      f.reset(); f.hidden = true; done.hidden = false; $("[data-rsvp-msg]", rs).textContent = d.message;
      window.SB && window.SB.burst && window.SB.burst(done);
    });
  }
})();
