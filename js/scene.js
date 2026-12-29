/* SoulBloom — living grass and flowing water.
   Two small shaders: the painted meadow (static/img/meadow) bends in travelling gusts and parts around the
   pointer; the stream under it flows, glints and mirrors the meadow.
   All drawing happens in a WORKER (its own processor thread, through OffscreenCanvas), so it keeps moving
   while the page scrolls and can never hold the scrolling up. The page itself only says "you are on screen",
   "your size is", "the pointer is here". If a device is too slow it lowers its own sharpness by itself.
   Browsers without OffscreenCanvas run the same code in the page. No WebGL: the still pictures stay. */
const VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const GRASS = `precision highp float;varying vec2 v;uniform sampler2D s;uniform vec2 cov,m;uniform float t,amp,ph,asp,mv;
void main(){
  float h=v.y*cov.y, x=v.x*asp;
  float gust=.5+.5*sin(x*1.15-t*.62+ph+sin(x*.43+t*.21)*1.3);
  float d=(.35+.9*gust)*sin(t*.9+x*2.1+ph)*.6+gust*.55+sin(t*2.1+x*17.+ph*3.)*.10+sin(t*1.55+x*41.)*.05;
  float dx=x-m.x*asp, near=exp(-dx*dx*7.)*mv;
  d=d*amp+sign(dx)*near*.028*(1.-.4*amp);
  float k=pow(clamp(h,0.,1.),1.7);
  vec2 uv=vec2((v.x-.5)*cov.x*.965+.5-d*k*.021*cov.x*(2.6/max(asp,1.4)), h+abs(d)*k*.012);
  vec4 c=texture2D(s,uv);
  c.rgb*=1.+(gust-.45)*.16*k;
  gl_FragColor=c;
}`;
const WATER = `precision highp float;varying vec2 v;uniform sampler2D s;uniform vec2 z,map;uniform float t,rh,bank;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  float x=v.x*z.x,y=(1.-v.y)*z.y;
  float shore=9.+.9*sin(x*.013+t*.9)+.6*sin(x*.031-t*1.3);           // nearly straight, gently lapping
  float d=y-mix(0.,shore,bank), k=1.+max(d,0.)*.012, e=max(d,0.)/k;
  // long, flat ripples: three sheets sliding with the current at different speeds, so the
  // pattern keeps re-forming instead of travelling as one picture
  float a=n(vec2((x+t*46.)*.0105/k, e*.34-t*.55));
  float b=n(vec2((x+t*17.)*.019/k+7., e*.62+t*.75));
  float g=n(vec2((x+t*78.)*.0065/k+31., e*.95-t*1.1));
  float w=a*.45+b*.33+g*.22-.5;
  vec3 sky=mix(vec3(.820,.800,.925),vec3(.945,.930,.985),smoothstep(0.,z.y*.75,d));
  sky=mix(sky,vec3(.865,.925,.895),.35*n(vec2(x*.0022+3.,d*.01)));
  vec3 c=sky+w*vec3(.10,.10,.06);
  if(bank>.5){
    vec2 q=vec2((x+w*(3.+d*.10)-z.x*.5)*map.x+map.y, d/rh+.03+w*(.03+.10*d/rh));
    float j=.006+.02*d/rh;
#ifdef LITE
    vec4 r=(texture2D(s,q+vec2(j*.1,j*.5))+texture2D(s,q-vec2(j*.1,j*.5)))*.5;
#else
    vec4 r=(texture2D(s,q)*2.+texture2D(s,q+vec2(0.,j))+texture2D(s,q-vec2(0.,j))+texture2D(s,q+vec2(j*.16,j*.5))+texture2D(s,q-vec2(j*.16,j*.5)))/6.;
#endif
    float m=step(q.y,1.)*mix(.86,.30,smoothstep(0.,rh*.72,d));
    c=mix(c,r.rgb/max(r.a,.001)*.80+vec3(.15,.14,.20),r.a*m);
    c*=1.-.42*exp(-max(d,0.)/5.);                               // shade under the bank
    c+=.13*smoothstep(2.,0.,abs(d-4.-sin(t*1.1+x*.02)))*smoothstep(.4,.9,n(vec2((x+t*40.)*.018,t*.4))); // lapping line
  }
  c+=smoothstep(.50,.85,a*b*1.15+g*.28)*(.30-.16*smoothstep(0.,z.y*.6,d));  // glints come and go where sheets meet
  float al=bank>.5?smoothstep(-.8,1.4,d):smoothstep(0.,50.,y+4.*sin(x*.008+t*.3));
  al*=1.-smoothstep(z.y-56.,z.y-4.,y+3.*sin(x*.0075+t*.3));
  c=min(c,1.);gl_FragColor=vec4(c*al,al);
}`;

/* ------------------------------------------------ the drawing (runs in the worker) */
function painter(kind, cv, say, lite) {
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, (lite ? "#define LITE\n" : "") + (kind === "grass" ? GRASS : WATER)));
  gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  if (kind === "grass") { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  const U = {}; ["cov", "m", "t", "amp", "ph", "asp", "mv", "z", "map", "rh", "bank"].forEach((n) => (U[n] = gl.getUniformLocation(pr, n)));

  let pics = [], g = null, on = false, raf = 0, prev = 0, t = 0, q = 1, slow = 0, frames = 0, told = false;
  let mx = 0.5, tx = 0.5, mv = 0, tv = 0;
  const load = async (urls) => {
    const maps = await Promise.all(urls.map((u) => fetch(u).then((r) => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: "flipY", premultiplyAlpha: "premultiply" }))));
    pics.forEach((p) => gl.deleteTexture(p.tex));
    pics = maps.map((im) => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
      const p = { tex, r: im.width / im.height }; im.close(); return p;
    });
    size();
  };
  const draw = () => {
    if (!pics.length || !g) return;
    gl.uniform1f(U.t, t);
    if (kind === "water") { gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else {
      mx += (tx - mx) * 0.08; mv += (tv - mv) * 0.05;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.asp, g.w / g.h); gl.uniform2f(U.m, mx, 0); gl.uniform1f(U.mv, mv);
      pics.forEach((p, i) => {
        const r = g.w / g.h / p.r;                              // same framing as object-fit: cover, bottom
        gl.uniform2f(U.cov, Math.min(1, r), Math.min(1, 1 / r));
        gl.uniform1f(U.amp, i === pics.length - 1 ? 1 : 0.65); gl.uniform1f(U.ph, i * 1.7);
        gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    }
    if (!told) { told = true; say("ready"); }
  };
  const size = () => {
    if (!g || !pics.length) return;
    const d = Math.min(g.dpr, lite ? 1 : kind === "grass" ? 1.5 : 1.25) * q;
    const W = Math.max(1, Math.round(g.w * d)), H = Math.max(1, Math.round(g.h * d));
    if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H; gl.viewport(0, 0, W, H);
    if (kind === "water") {
      gl.uniform2f(U.z, g.w, g.h); gl.uniform1f(U.rh, g.gh * 0.62); gl.uniform1f(U.bank, g.bank ? 1 : 0);
      gl.uniform2f(U.map, 1 / Math.max(g.w, g.gh * pics[0].r), g.small ? 0.456 : 0.5);
    }
    draw();
  };
  const gap = lite ? 30 : 14;                                   // phones 30 pictures a second, computers 60
  const loop = (now) => {
    raf = on ? requestAnimationFrame(loop) : 0;
    const dt = now - prev; if (dt < gap) return;
    prev = now; if (dt > 400) return;                            // just woken up
    t = (t + dt / 1000) % 3600; draw();
    if (++frames > 40) { slow += (dt > gap + 14 ? 1 : 0); if (frames > 100) { if (slow > 35 && q > 0.5) { q *= 0.75; size(); } frames = 0; slow = 0; } }
  };
  return (m) => {
    if (m.urls) load(m.urls).catch(() => {});
    if (m.geo) { g = m.geo; size(); }
    if ("on" in m) { on = m.on; if (on && !raf) raf = requestAnimationFrame(loop); }
    if ("x" in m) { tx = m.x; tv = m.near; }
  };
}

if (typeof document === "undefined") {
  const all = {};
  onmessage = ({ data: d }) => {
    if (d.cv) all[d.id] = painter(d.kind, d.cv, (w) => postMessage({ id: d.id, say: w }), d.lite);
    else if (all[d.id]) all[d.id](d);
  };
}

/* ------------------------------------------------ the page side */
let worker = null, tried = false, ids = 0;
const hear = {};
function thread() {
  if (tried) return worker; tried = true;
  if (!("OffscreenCanvas" in window) || !HTMLCanvasElement.prototype.transferControlToOffscreen) return null;
  try { if (!new OffscreenCanvas(1, 1).getContext("webgl")) return null; worker = new Worker(import.meta.url, { type: "module" }); worker.onmessage = ({ data: d }) => hear[d.id] && hear[d.id](d.say); } catch (e) { worker = null; }
  return worker;
}
function stage(kind, box, cls, ready) {
  const cv = document.createElement("canvas"); if (cls) cv.className = cls;
  const lite = matchMedia("(max-width:820px),(pointer:coarse) and (max-width:1180px)").matches, w = thread(), id = ++ids;
  let live = false;
  const say = () => { live = true; box.classList.add("is-live"); };
  let send;
  if (w) { hear[id] = say; const off = cv.transferControlToOffscreen(); w.postMessage({ id, kind, lite, cv: off }, [off]); send = (m) => w.postMessage({ id, ...m }); }
  else { send = painter(kind, cv, say, lite); if (!send) return null; }
  ready(cv);
  let seen = false;
  const wake = () => send({ on: seen && !document.hidden });
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; wake(); }, { rootMargin: "80px 0px" }).observe(box);
  document.addEventListener("visibilitychange", wake);
  return { send, get live() { return live && seen; } };
}

export default function initScenes() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const dpr = () => devicePixelRatio || 1;

  const grass = document.querySelector(".hero__grass");
  if (grass) {
    const imgs = [...grass.querySelectorAll(".meadow__l")], strip = grass.querySelector(".plants--grass");
    const one = !imgs.length && strip && (getComputedStyle(strip).backgroundImage.match(/url\("?([^")]+)/) || [])[1];
    const urls = () => imgs.length ? imgs.map((i) => i.currentSrc || i.src) : [one];
    if (imgs.length || one) {
      const s = stage("grass", grass, "meadow__cv", (cv) => grass.appendChild(cv));
      if (s) {
        s.send({ urls: urls() });
        imgs.forEach((i) => { let was = i.currentSrc; i.addEventListener("load", () => { if (i.currentSrc !== was) { was = i.currentSrc; s.send({ urls: urls() }); } }); });
        new ResizeObserver(() => s.send({ geo: { w: grass.clientWidth, h: grass.clientHeight, dpr: dpr() } })).observe(grass);
        if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", (e) => {
          if (!s.live || e.pointerType === "touch") return;
          const b = grass.getBoundingClientRect(); s.send({ x: e.clientX / innerWidth, near: e.clientY > b.top - 40 && e.clientY < b.bottom ? 1 : 0 });
        }, { passive: true });
      }
    }
  }

  document.querySelectorAll("[data-stream]").forEach((box) => {
    // a banner meadow directly above? then this is its bank, and the water mirrors what stands there
    let prev = box.closest(".sec").previousElementSibling;
    if (prev && prev.id === "main-next") prev = prev.previousElementSibling;
    const bank = prev && prev.querySelector(".hero__grass");
    const s = stage("water", box, "", (cv) => box.prepend(cv));
    if (!s) return;
    s.send({ urls: [new URL(box.dataset.stream, location.href).href] });
    new ResizeObserver(() => {
      const h = box.clientHeight;
      s.send({ geo: { w: box.clientWidth, h, dpr: dpr(), bank: !!bank, gh: bank ? bank.clientHeight : h, small: !!bank && /-m\./.test((bank.querySelector(".meadow__l") || {}).currentSrc || "") } });
    }).observe(box);
  });
}
