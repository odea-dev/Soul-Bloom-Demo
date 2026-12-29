/* The open book. The turning page is one sheet of paper that never stretches: it is only bent. The bend starts at the corner that already lies lifted,
   rolls over towards the spine, and the free edge then swings across and lies down. Turning back is the same movement in reverse.
   Drawn with WebGL on one canvas; nothing is drawn while the page rests. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, small = matchMedia("(max-width:760px)"), MS = 1700;
  const SX = 1431 / 2880, SW = 966 / 2880, SY = 80 / 1620, SH = 1360 / 1620, BOT = 1354 / 1360;      // where the right sheet lies in the photo
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  document.querySelectorAll("[data-turnbook]").forEach((bk) => {
    const view = bk.querySelector(".bk__view"), stage = bk.querySelector(".bk__stage"), cv = bk.querySelector("canvas"), photo = bk.querySelector(".bk__photo"), items = [...bk.querySelectorAll(".bk__item")], tabs = [...bk.querySelectorAll(".bk__tab")];
    let now = 0, raf = 0, done = null, P = null; if (!items.length) return;
    const only = (s, i) => items.forEach((it, k) => it.classList.toggle("on-" + s, k === i));

    const go = (i) => {
      i = (i + items.length) % items.length; if (done) done(); if (i === now) return;
      const from = now, n = items.length, fwd = n > 2 && from === n - 1 && i === 0 ? true : n > 2 && from === 0 && i === n - 1 ? false : i > from; now = i;
      tabs.forEach((t, k) => t.setAttribute("aria-pressed", k === i)); items.forEach((a, k) => { a.inert = k !== i; });
      const end = () => { cancelAnimationFrame(raf); raf = 0; done = null; only("l", i); only("r", i); if (P) { P.rest(1); P.soon(i); } };
      if (calm || !P || !P.ok()) return end();
      P.load(fwd ? from : i, fwd ? i : from); P.turn(fwd ? 0 : 1);
      if (fwd) { only("r", i); only("l", from); } else { only("l", i); only("r", from); }
      done = end; let t0 = 0;
      const step = (ms) => { t0 ||= ms; const t = Math.min(1, (ms - t0) / MS); if (t < 1) { P.turn(fwd ? t : 1 - t); raf = requestAnimationFrame(step); } else end(); };
      raf = requestAnimationFrame(step);
    };
    tabs.forEach((t, i) => t.addEventListener("click", () => go(i)));
    bk.querySelectorAll("[data-turn]").forEach((b) => b.addEventListener("click", () => go(now + +b.dataset.turn)));
    let x = 0, y = 0;                                               // a sideways swipe turns the page too
    stage.addEventListener("touchstart", (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 44 && Math.abs(dx) > 1.6 * Math.abs(dy)) go(now + (dx < 0 ? 1 : -1)); }, { passive: true });

    const plain = () => { P = null; cv.hidden = true; photo.srcset = ""; photo.src = photo.dataset.plain; };   // no WebGL: the photo with its own lifted corner
    const img = (u) => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = u; });
    new IntersectionObserver((en, ob) => { if (!en[0].isIntersecting) return; ob.disconnect();
      Promise.all([img(cv.dataset.front), img(cv.dataset.back), document.fonts.ready]).then(async ([f, b]) => {
        await new Promise((r) => (window.SB && SB.quiet ? SB.quiet(r, 5000) : r()));               // set up in a quiet moment, never in the middle of a scroll
        P = paper(f, b); if (!P) return plain(); P.rest(1); P.soon(0); cv.classList.add("is-on"); }).catch((e) => { console.warn("book:", e); plain(); });
    }, { rootMargin: "90% 0px" }).observe(stage);

    /* a gentle greeting: the corner lifts a little more under the mouse */
    let lift = 1, want = 1, lr = 0; const ease = () => { lr = 0; if (raf || !P) { lift = want = 1; return; } lift += (want - lift) * 0.14; if (Math.abs(want - lift) < 0.004) lift = want; P.rest(lift); if (lift !== want) lr = requestAnimationFrame(ease); };
    const curl = bk.querySelector(".bk__curl--r"); if (!calm) for (const [e, v] of [["pointerenter", 1.16], ["pointerleave", 1]]) curl.addEventListener(e, (p) => { if (p.pointerType !== "mouse") return; want = v; lr ||= requestAnimationFrame(ease); });

    function paper(imF, imB) {
      const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, preserveDrawingBuffer: false }); if (!gl) return null;
      const make = (v, f, names) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, "#version 300 es\nprecision highp float;" + s); gl.compileShader(q); gl.attachShader(p, q); } gl.bindAttribLocation(p, 0, "a"); gl.bindAttribLocation(p, 1, "b"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn("book:", gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s))); return null; } const L = {}; for (const n of names) L[n] = gl.getUniformLocation(p, n); return { p, L }; };
      const VS = "in vec4 a;in vec4 b;out vec4 n;out vec3 q;uniform vec4 vp;uniform vec3 eye;uniform vec2 sun;void main(){vec2 p=a.xy+sun*a.z;float w=sun.x>0.?1.:(eye.z-a.z)/eye.z;vec2 s=eye.xy*w+(p-eye.xy);s=(s-vp.xy*w)/vp.zw;gl_Position=vec4(s.x*2.-w,w-s.y*2.,-a.z/eye.z*.5*w,w);n=b;q=vec3(a.w,0.,a.z);}";
      const sheet = make("uniform vec2 wh;in vec2 uv;out vec2 t;" + VS.replace("n=b;", "n=b;t=uv;"), `in vec4 n;in vec3 q;in vec2 t;out vec4 o;uniform sampler2D f,k;uniform float rest;
void main(){bool front=n.z>0.;if(rest>.5&&q.x<=0.)discard;vec4 c=front?texture(f,t):texture(k,vec2(1.-t.x,t.y));if(c.a<.02)discard;
vec3 m=normalize(front?n.xyz:-n.xyz);float d=dot(m,vec3(-.42,-.46,.78))/.78;                       // light from the upper left, as in the photo
float s=front?mix(.80,1.,clamp(d,0.,1.))+.05*clamp(d-1.,0.,1.):mix(.83,1.,smoothstep(-.6,1.,d));
o=vec4(min(c.rgb/max(c.a,.01)*mix(vec3(.93,.915,.965),vec3(1.),s)*s,1.)*c.a,c.a);}`, ["vp", "eye", "sun", "f", "k", "rest"]);
      const mask = make(VS, "in vec4 n;in vec3 q;out vec4 o;uniform float w;void main(){float z=q.z/w;o=vec4(smoothstep(.0,.05,z)*(1.-.5*smoothstep(.1,1.,z)));}", ["vp", "eye", "sun", "w"]);
      const soft = make("in vec4 a;out vec2 u;void main(){u=a.xy*.5+.5;gl_Position=vec4(a.xy,0.,1.);}", "in vec2 u;out vec4 o;uniform sampler2D f;uniform vec2 r;void main(){float s=texture(f,u).r*2.;for(int i=0;i<8;i++){float g=float(i)*.7854;vec2 d=vec2(cos(g),sin(g));s+=texture(f,u+d*r*.45).r*1.4+texture(f,u+d*r).r*.7;}s=s/18.8*.36;o=vec4(vec3(.17,.125,.21)*s,s);}", ["f", "r"]);
      if (!sheet || !mask || !soft) return null;
      gl.useProgram(sheet.p); const uvLoc = gl.getAttribLocation(sheet.p, "uv");
      const NX = 44, NY = 60, N = (NX + 1) * (NY + 1), V = new Float32Array(N * 8), UV = new Float32Array(N * 2), I = new Uint16Array(NX * NY * 6);
      for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { UV[k++] = i / NX; UV[k++] = j / NY; }
      for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; I.set([a, c, b, b, c, d], k); k += 6; }
      const buf = () => gl.createBuffer(), vb = buf(), ub = buf(), ib = buf(), qb = buf();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V.byteLength, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, ub); gl.bufferData(gl.ARRAY_BUFFER, UV, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, 3, -1, 0, 1, -1, 3, 0, 1]), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
      const tex = (mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v); return t; };
      const T = { f: tex(1), b: tex(1), pf: tex(1), pb: tex(1) }, st = tex(0), fb = gl.createFramebuffer();
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const put = (t, src) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); };
      put(T.pf, imF); put(T.pb, imB);
      let good = true, G = null, key = "", sig = "", idle = 0; const have = {};
      const measure = () => {
        const s = stage.getBoundingClientRect(), v = view.getBoundingClientRect(), k = `${s.width}|${s.height}|${v.width}`; if (k === sig) return; sig = k; key = ""; for (const n in have) delete have[n];
        const x0 = Math.max(0, v.left - s.left), x1 = Math.min(s.width, v.right - s.left), y0 = -0.16 * s.height, y1 = 1.07 * s.height, d = Math.min(devicePixelRatio || 1, small.matches ? 2 : 1.6);
        G = { w: SW * s.width, h: SH * s.height, sx: SX * s.width, sy: SY * s.height, vp: [x0, y0, x1 - x0, y1 - y0], eye: [0.496 * s.width, 0.42 * s.height, Math.max(2.1 * s.width * 0.6, 3.4 * SW * s.width)], d }; G.H = G.h * BOT / G.w;
        cv.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`; cv.width = Math.round((x1 - x0) * d); cv.height = Math.round((y1 - y0) * d);
        G.mw = Math.round(cv.width / 5); G.mh = Math.round(cv.height / 5); gl.bindTexture(gl.TEXTURE_2D, st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, G.mw, G.mh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, st, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      };

      /* the page's own words, drawn on a picture of its paper exactly where they stand */
      const page = (i, left) => {
        const id = (left ? "l" : "r") + i; if (have[id]) return have[id];
        const c = document.createElement("canvas"), d = Math.min(2.5, Math.max(1.6, (devicePixelRatio || 1) * 1.15)); c.width = Math.round(G.w * d); c.height = Math.round(G.h * d); const g = c.getContext("2d"), s = stage.getBoundingClientRect(), ox = s.left + G.sx - (left ? G.w : 0), oy = s.top + G.sy;
        g.drawImage(left ? imB : imF, 0, 0, c.width, c.height); g.scale(d, d); g.textBaseline = "alphabetic";
        const el = small.matches ? (left ? null : items[i]) : items[i].querySelector(left ? ".bk__p--l" : ".bk__p--r"); if (!el) return (have[id] = c);
        for (const b of el.querySelectorAll(".btn")) { const r = b.getBoundingClientRect(), q = getComputedStyle(b); g.fillStyle = q.backgroundColor; g.beginPath(); g.roundRect(r.left - ox, r.top - oy, r.width, r.height, Math.min(r.height / 2, parseFloat(q.borderTopLeftRadius) || 0)); g.fill();
          const v = b.querySelector("svg"), u = v && document.querySelector(v.querySelector("use")?.getAttribute("href") || "#-"); if (u) { const z = v.getBoundingClientRect(), n = getComputedStyle(v), vb2 = (u.getAttribute("viewBox") || "0 0 24 24").split(" "); g.save(); g.translate(z.left - ox, z.top - oy); g.scale(z.width / vb2[2], z.height / vb2[3]); g.strokeStyle = q.color; g.lineWidth = parseFloat(n.strokeWidth) || 1.6; g.lineCap = g.lineJoin = "round"; for (const pa of u.querySelectorAll("path")) g.stroke(new Path2D(pa.getAttribute("d"))); g.restore(); } }
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), R = document.createRange();
        for (let n; (n = w.nextNode()); ) { const e = n.parentElement, q = getComputedStyle(e); if (q.display === "none" || !e.getClientRects().length) continue; const fs = parseFloat(q.fontSize), base = /opsz/.test(q.fontVariationSettings) ? 13 : fs, z = fs / base; g.fillStyle = q.color;   // drawn at 13 and enlarged: that keeps the letters' own shape
          for (const m of n.data.matchAll(/\S+/g)) { R.setStart(n, m.index); R.setEnd(n, m.index + m[0].length); const r = R.getBoundingClientRect(); if (!r.width) continue; g.save(); g.font = `${q.fontWeight} ${base}px ${q.fontFamily}`; const t = g.measureText(m[0]); g.translate(r.left - ox, r.top - oy + (r.height - (t.fontBoundingBoxAscent + t.fontBoundingBoxDescent) * z) / 2 + t.fontBoundingBoxAscent * z); g.scale(r.width / t.width, z); g.fillText(m[0], 0, 0); g.restore(); } }
        return (have[id] = c);
      };
      const load = (front, back) => { measure(); const k = front + ">" + (small.matches ? "" : back); if (k === key) return; key = k; put(T.f, page(front, false)); put(T.b, page(back, true)); };

      /* bend the sheet. g: where the fold meets the bottom edge (1 the corner, 0 the spine), fi: how slanted the fold is, R: how tight the roll is,
         A: how far it bends over, lag: the free edge trails behind in the air. Lengths along the paper stay true. */
      const K = 90, cx = new Float32Array(K + 1), cz = new Float32Array(K + 1), ca = new Float32Array(K + 1);
      const bend = (g, fi, R, A, lag) => {
        const co = Math.cos(fi), si = Math.sin(fi), s = G.H * si + g * co, um = Math.max(0.001, co + G.H * si - s), u1 = Math.min(um, A * R), du = Math.max(1e-6, (um - u1) / K); let X = R * Math.sin(u1 / R), Z = R * (1 - Math.cos(u1 / R));   // first a round roll, then the free part
        for (let i = 0; i <= K; i++) { const a = Math.max(0, u1 / R - lag * i * du); ca[i] = a; cx[i] = X; cz[i] = Z; X += Math.cos(a) * du; Z += Math.sin(a) * du; }
        for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k += 8) {
          const px = i / NX, py = (j / NY) * (G.H / BOT), u = px * co + py * si - s; let ex = px, ey = py, z = 0, a = 0;
          if (u > 0 && u <= u1) { a = u / R; const x2 = R * Math.sin(a) - u; z = R * (1 - Math.cos(a)); ex += co * x2; ey += si * x2; }
          else if (u > 0) { const q = Math.min(K, (u - u1) / du), n = Math.min(K - 1, q | 0), r = q - n, x2 = mix(cx[n], cx[n + 1], r) - u; z = mix(cz[n], cz[n + 1], r); a = mix(ca[n], ca[n + 1], r); ex += co * x2; ey += si * x2; }
          V[k] = G.sx + ex * G.w; V[k + 1] = G.sy + ey * G.w; V[k + 2] = Math.max(0, z) * G.w; V[k + 3] = u; V[k + 4] = -Math.sin(a) * co; V[k + 5] = -Math.sin(a) * si; V[k + 6] = Math.cos(a); V[k + 7] = 0;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW);
      };
      const FI = 0.67, G0 = 0.5, R0 = 0.165;                        // the lifted corner at rest
      const corner = (l) => bend(1 - l * (1 - G0), FI, R0, 3, 0);
      const swing = (e) => bend(G0 * (1 - ss(0, 0.66, e)), FI * (1 - ss(0.04, 0.72, e)), mix(mix(R0, 0.25, ss(0, 0.4, e)), 0.0012, ss(0.5, 1, e)), mix(mix(3, 1.75, ss(0, 0.5, e)), Math.PI, ss(0.46, 1, e)), 0.5 * ss(0.4, 0.66, e) * (1 - ss(0.74, 1, e)));
      const attr = (p) => { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); if (p === sheet) { gl.bindBuffer(gl.ARRAY_BUFFER, ub); gl.enableVertexAttribArray(uvLoc); gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0); } else if (uvLoc > 1) gl.disableVertexAttribArray(uvLoc); };
      const use = (p, c) => { gl.useProgram(p.p); attr(p); gl.uniform4f(p.L.vp, ...G.vp); gl.uniform3f(p.L.eye, ...G.eye); gl.uniform2f(p.L.sun, c ? 0.42 : 0, c ? 0.46 : 0); };
      const tris = () => gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0);
      const shade = (shape) => { shape(); use(mask, 1); gl.uniform1f(mask.L.w, G.w); tris(); };
      const show = (shape, rest, F, B) => { shape(); use(sheet, 0); gl.uniform1f(sheet.L.rest, rest); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(sheet.L.f, 0); gl.uniform1i(sheet.L.k, 1); tris(); };
      const draw = (parts) => {                                     // parts: [shape, only its lifted piece, front, back]
        if (!good) return; measure();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, G.mw, G.mh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); for (const p of parts) shade(p[0]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(soft.p); if (uvLoc > 1) gl.disableVertexAttribArray(uvLoc); gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, st); gl.uniform1i(soft.L.f, 0); gl.uniform2f(soft.L.r, 0.055 * G.w / G.vp[2], 0.055 * G.w / G.vp[3]); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); for (const p of parts) show(...p);
      };
      const rest = (l) => draw([[() => corner(l), 1, T.pf, T.pb]]);
      const turn = (t) => { const e = mix(t, ss(0, 1, t), 0.75), l = ss(0.74, 1, e), a = [[() => swing(e), 0, T.f, T.b]]; if (l > 0.001) a.unshift([() => corner(l), 1, T.pf, T.pb]); draw(a); };
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); good = false; if (done) done(); plain(); });
      new ResizeObserver(() => { if (done) done(); else if (P) { rest(1); soon(now); } }).observe(stage);
      const soon = (i) => { clearTimeout(idle); idle = setTimeout(() => { if (!done && good) load(i, (i + 1) % items.length); }, 120); };   // the next page is made ready while you read
      return { ok: () => good, load, turn, rest, soon };
    }
  });
})();
