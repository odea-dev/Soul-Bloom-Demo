/* Stones in water. The surface is a small real water simulation: waves leave the tapped stone, pass between the others and bounce off them, and bend the view of the sand below.
   It only runs while the section is on screen and the water is moving. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  document.querySelectorAll("[data-stones]").forEach((box) => {
    const pool = box.querySelector(".stn__pool"), cv = box.querySelector("canvas"), btns = [...box.querySelectorAll(".stn__row button")];
    const say = box.querySelector("[data-say]"), acts = box.querySelector("[data-acts]"), bk = acts.querySelector("[data-book]"), lk = acts.querySelector("[data-more]"), hello = say.textContent;
    let on = -1, seen = false;

    const choose = (i) => {
      const b = btns[i], off = i === on; on = off ? -1 : i;          // tap the same stone again to go back
      btns.forEach((x, k) => x.setAttribute("aria-pressed", k === on));
      box.classList.toggle("is-chosen", !off); acts.inert = off; say.textContent = off ? hello : b.dataset.msg;
      if (!off) { bk.dataset.book = b.dataset.svc; bk.querySelector("span").textContent = b.dataset.name ? (bk.dataset.for || "Book") + " " + b.dataset.name : bk.dataset.any || "Book a session"; lk.hidden = !b.dataset.url; if (b.dataset.url) lk.href = b.dataset.url; }
      water.from(i, off ? 0.5 : 1);
    };

    /* where each stone lies, in basin pixels: centre and half sizes */
    const place = () => { const p = pool.getBoundingClientRect(); return btns.map((b) => { const r = b.querySelector("img").getBoundingClientRect(), s = r.width / b.querySelector("img").offsetWidth || 1, w = r.width / s, h = r.height / s, cx = r.left - p.left + r.width * 0.463, cy = r.top - p.top + r.height * 0.474; return [cx, cy, w * 0.36, h * 0.41]; }); };

    /* the message always keeps room for the longest one, so the page never jumps when another stone is chosen */
    let wide = 0; const room = () => {
      const w = say.clientWidth; if (!w || w === wide) return; wide = w; const t = say.cloneNode(); t.removeAttribute("data-say"); t.removeAttribute("aria-live"); t.setAttribute("aria-hidden", "true"); t.style.cssText = `position:absolute;visibility:hidden;min-height:0;width:${w}px`; say.after(t);
      say.style.minHeight = Math.max(...[hello, ...btns.map((b) => b.dataset.msg)].map((m) => { t.textContent = m; return t.offsetHeight; })) + "px"; t.remove();
    };
    new IntersectionObserver((e, ob) => { if (!e.some((x) => x.isIntersecting)) return; ob.disconnect(); room(); new ResizeObserver(room).observe(say); document.fonts && document.fonts.ready.then(() => { wide = 0; room(); }); }, { rootMargin: "700px" }).observe(pool);

    const water = calm ? { from() {}, drop() {}, live() {} } : make() || rings();
    btns.forEach((b, i) => b.addEventListener("click", () => choose(i)));
    pool.addEventListener("pointerdown", (e) => { if (e.target.closest("button,a")) return; const r = pool.getBoundingClientRect(); water.drop(e.clientX - r.left, e.clientY - r.top); });
    new IntersectionObserver((en) => { const s = en[0].isIntersecting; water.live(s); if (s && !seen) { seen = true; setTimeout(() => on < 0 && water.from(Math.min(3, btns.length - 1), 0.7), 500); } }, { threshold: 0.25 }).observe(pool);

    function rings() {                                              // very old phones: three soft rings instead
      const go = (x, y, w, h, n) => { for (let i = 0; i < n; i++) { const s = document.createElement("span"); s.className = "stn__ring"; s.style.cssText = `left:${x - w}px;top:${y - h}px;width:${w * 2}px;height:${h * 2}px`; pool.append(s); s.animate([{ transform: "scale(1)", opacity: 0.9 }, { transform: "scale(2.6)", opacity: 0 }], { duration: 2600, delay: i * 420, easing: "ease-out", fill: "backwards" }).onfinish = () => s.remove(); } };
      return { from: (i) => go(...place()[i], 4), drop: (x, y) => go(x, y, 16, 16, 2), live() {} };
    }

    function make() {
      const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" }); if (!gl) return null;
      if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;
      const V = "#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}", H = "#version 300 es\nprecision highp float;in vec2 u;out vec4 o;uniform sampler2D w,m;uniform vec2 px;";
      const prog = (f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, H + f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(P, q); } gl.bindAttribLocation(P, 0, "p"); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null; const L = {}; for (const n of ["w", "m", "px", "a", "b", "n", "s", "c"]) L[n] = gl.getUniformLocation(P, n); return { P, L }; };
      // one step of the water: r = height, g = height before. A stone (mask) is a wall: the wave turns back from it.
      const step = prog(`uniform vec4 a,b;float g(vec2 d,float h){vec2 q=u+d*px;return texture(m,q).r>.5?h:texture(w,q).r;}
void main(){vec2 c=texture(w,u).rg;float s=g(vec2(1,0),c.r)+g(vec2(-1,0),c.r)+g(vec2(0,1),c.r)+g(vec2(0,-1),c.r)-4.*c.r;float h=(2.*c.r-c.g+.13*s);h=mix(h,c.r,.0016)*.9945;
vec2 e=min(u,1.-u)/px;h*=1.-.05*(1.-smoothstep(0.,12.,min(e.x,e.y)));
vec2 q=(u/px-a.xy)/a.zw;float d=(length(q)-1.)*min(a.z,a.w);h+=b.x*exp(-d*d/5.);o=vec4(texture(m,u).r>.5?0.:h,c.r,0.,1.);}`);
      const draw = prog(`uniform sampler2D s;uniform vec4 c;uniform float n;uniform vec4 a;float h(vec2 d){return texture(w,u+d*px).r;}
void main(){float l=h(vec2(-1,0)),r=h(vec2(1,0)),d=h(vec2(0,-1)),t=h(vec2(0,1)),z=h(vec2(0));vec2 g=vec2(r-l,t-d);float k=l+r+t+d-4.*z;
float f=-k*3.4,q=dot(g,vec2(-.62,.78))*.55;   // f: light gathered under a crest, q: the side that faces the window
float w1=1.-exp(-max(0.,f-.05)*9.),d1=.27*(1.-exp(-max(0.,-f*.9-q)*4.5));vec2 v=u+g*a.z/a.xy;
vec3 C=texture(s,.5+(v-.5)*c.xy).rgb;C=mix(C,vec3(.40,.37,.49),d1);C=mix(C,vec3(1.),w1*.9);   // the sand, seen through the bent surface
float A=n*clamp(min(u.y,1.-u.y)/.24,0.,1.);o=vec4(C*A,A);}`);
      if (!step || !draw) return null;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
      const A = [0, 1].map(() => ({ t: tex(gl.LINEAR), f: gl.createFramebuffer() })), mask = tex(gl.NEAREST), sand = tex(gl.LINEAR);
      let sandy = 0, asp = 1; const floor = () => { const u = getComputedStyle(pool.querySelector(".stn__floor")).backgroundImage.slice(5, -2), im = new Image(); if (u === sandy) return; sandy = u; im.onload = async () => { if (im.decode) await im.decode().catch(() => {}); if (window.SB && SB.quiet) await new Promise((r) => SB.quiet(r, 2500)); asp = im.naturalWidth / im.naturalHeight; gl.bindTexture(gl.TEXTURE_2D, sand); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); wet = true; wake(); }; im.src = u; };
      const BEND = 240; let born = 0, nap = 0, wet = false, W = 0, Hh = 0, cell = 3, cur = 0, spots = [], ok = true, dirty = true, live = false, raf = 0, last = 0, bank = 0, until = 0, hum = 0, now = 0; const src = [];
      const size = () => {
        const w = pool.clientWidth, h = pool.clientHeight; if (!w) return; floor(); cell = Math.max(w < 700 ? 2.2 : 3, w / 560); W = Math.round(w / cell); Hh = Math.round(h / cell);
        const d = Math.min(devicePixelRatio || 1, w < 700 ? 2 : 1.35); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
        for (const a of A) { gl.bindTexture(gl.TEXTURE_2D, a.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, W, Hh, 0, gl.RG, gl.HALF_FLOAT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a.t, 0); ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
        spots = place().map(([x, y, a, b]) => [x / cell, Hh - y / cell, a / cell, b / cell]);
        const px = new Uint8Array(W * Hh); for (const [x, y, a, b] of spots) for (let j = Math.max(0, Math.floor(y - b)); j <= Math.min(Hh - 1, y + b); j++) for (let i = Math.max(0, Math.floor(x - a)); i <= Math.min(W - 1, x + a); i++) if (((i + 0.5 - x) / a) ** 2 + ((j + 0.5 - y) / b) ** 2 < 0.9) px[j * W + i] = 255;
        gl.bindTexture(gl.TEXTURE_2D, mask); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, W, Hh, 0, gl.RED, gl.UNSIGNED_BYTE, px); dirty = false; src.length = 0;
      };
      floor();
      const pass = (p, a) => { gl.useProgram(p.P); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(p.L.w, 0); gl.uniform1i(p.L.m, 1); gl.uniform2f(p.L.px, 1 / W, 1 / Hh); };
      const T = 1 / 120, EVERY = 9;                                   // seconds between the soft waves of a chosen stone
      const frame = (ms) => {
        raf = 0; const dt = last ? Math.min(0.05, (ms - last) / 1000) : 1 / 60; last = ms; bank += dt;
        if (on >= 0 && now >= hum) { hum = now + EVERY; src.push({ s: spots[on], t: 0, n: 3, a: 0.62 }); until = Math.max(until, now + 7.5); }   // the chosen stone sends one soft wave again
        let k = 0;
        while (bank >= T && k++ < 5) {
          bank -= T; now += T; const e = src[0]; let v = 0;
          if (e) { const P = 0.23; v = Math.sin((e.t / P) * 2 * Math.PI) * e.a * 0.044 * Math.sin(Math.min(1, e.t / (P * e.n)) * Math.PI) ** 0.6; e.t += T; if (e.t >= P * e.n) src.shift(); }
          const a = A[cur], b = A[1 - cur]; pass(step, a); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, W, Hh); gl.uniform4f(step.L.a, ...(e ? e.s : [-99, -99, 1, 1])); gl.uniform4f(step.L.b, v || 0, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); cur = 1 - cur;
        }
        if (k > 5) bank = 0;
        pass(draw, A[cur]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, sand); gl.uniform1i(draw.L.s, 2); const va = cv.width / cv.height; gl.uniform4f(draw.L.c, Math.min(1, va / asp), Math.min(1, asp / va), 0, 0); gl.uniform4f(draw.L.a, W * cell, Hh * cell, BEND, 0); gl.uniform1f(draw.L.n, Math.min(1, Math.max(0, (until - now) / 1.4), (now - born) / 0.25)); gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (live && now < until) raf = requestAnimationFrame(frame); else { last = 0; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (now >= until) for (const a of A) { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.clear(gl.COLOR_BUFFER_BIT); } rest(); }
      };
      // between two waves the water is still and nothing is drawn: a timer wakes it for the next one
      const rest = () => { clearTimeout(nap); if (live && on >= 0 && now >= until) { const gap = Math.max(0, hum - now) * 1000; nap = setTimeout(() => { if (!live || on < 0 || raf) return; now = Math.max(now, hum); born = now; until = now + 7.5; wake(); }, gap); } };
      const wake = () => { if (live && wet && !raf && now < until) { last = 0; raf = requestAnimationFrame(frame); } };
      const add = (s, n, a) => { if (dirty) size(); if (!ok || !W) return; src.length = Math.min(src.length, 1); if (src[0]) src[0].t = Math.max(src[0].t, 0.23 * src[0].n - 0.02); src.push({ s, t: 0, n, a }); if (now >= until) born = now; until = now + 8; hum = now + EVERY; wake(); };
      // if the section changes its size just after a tap (a longer message), the water is laid out again and the same wave starts afresh
      new ResizeObserver(() => { if (pool.clientWidth === cv.offsetWidth && Math.round(pool.clientHeight / cell) === Hh && W) return; dirty = true; if (raf) { size(); if (tapped && performance.now() - tapped.t < 1500) add(tapped.i < 0 ? tapped.at() : spots[tapped.i], ...tapped.w); } }).observe(pool);
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(raf); live = false; ok = false; cv.hidden = true; });
      let tapped = null;
      return { from(i, a) { if (dirty) size(); tapped = { i, w: [5, a], t: performance.now() }; add(spots[i], 5, a); }, drop(x, y) { if (dirty) size(); const at = () => [x / cell, Hh - y / cell, 2.4, 2.4]; tapped = { i: -1, at, w: [2, 1.3], t: performance.now() }; add(at(), 2, 1.3); }, live(s) { live = s; if (s) { wake(); if (!raf) rest(); } } };
    }
  });
})();
