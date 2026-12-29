/* Prepares the lights for home-grains.js. Runs on its own processor thread (as a worker), so the page never waits for it;
   very old browsers call build() on the page instead. Each light is 14 numbers, explained in home-grains.js. */
/* two people, drawn as outlines: x to the right (the way they look), y down, about 1 = the height of a head */
const HIM = [[.5,.02],[.66,.045],[.78,.12],[.84,.22],[.85,.29],[.838,.345],[.875,.41],[.925,.468],[.915,.5],[.868,.512],[.882,.545],[.892,.568],[.868,.584],[.885,.606],[.87,.64],[.856,.662],[.872,.7],[.846,.748],[.77,.77],[.66,.772],[.6,.81],[.595,.9],[.66,.975],[.82,1.06],[.93,1.2],[.98,1.4],[-.5,1.4],[-.36,1.14],[-.08,1.02],[.14,.95],[.23,.84],[.17,.69],[.08,.53],[.06,.36],[.12,.2],[.27,.07],[.5,.02]];
const HER = HIM.slice(0, 29).concat([[.14,.95],[.25,.85],[.21,.73],[.11,.61],[.055,.48],[.06,.35],[.1,.25],[.02,.24],[-.07,.17],[-.085,.06],[-.02,-.035],[.09,-.06],[.19,-.015],[.235,.07],[.36,.028],[.5,.02]]);
const EDGE = [[740,484],[743,303],[783,191],[895,105],[1015,69],[1127,45],[1188,62],[1213,131],[1284,217],[1273,269],[1187,284],[1102,293],[1050,363],[955,424],[843,415],[757,471]];
const F = 14, rnd = Math.random;
const sheet = (w, h) => { let c; if (typeof OffscreenCanvas !== "undefined") c = new OffscreenCanvas(w, h); else { c = document.createElement("canvas"); c.width = w; c.height = h; } return c.getContext("2d", { willReadFrequently: true }); };
const curve = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = (m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t); o.push([f(0), f(1)]); } } return o; };
const love = () => { let x, y, a, b; do { x = rnd() * 2.2 - 1.1; y = rnd() * 2.1 - 1; a = Math.abs(x) / 2; b = (y + 1.1) / 2; } while (a + b > 1 ? Math.hypot(a - .25, b - .75) > .33 : a > b - .04); return [x, y, .8]; };   // inside a heart
const mixed = (o) => { for (let i = o.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; } return o; };       // so that any part of the list is a fair sample
const K = 300, OX = .62, W = 510, H = 450;                                                  // small drawing used to ask "is this point inside the person?"
function person(P, EACH) {
  const Q = curve(P, 14), x = sheet(W, H); x.beginPath(); Q.forEach(([a, b]) => x.lineTo((a + OX) * K, (b + .1) * K)); x.fill(); const px = x.getImageData(0, 0, W, H).data;
  const inside = (a, b) => { const X = (a + OX) * K | 0, Y = (b + .1) * K | 0; return X >= 0 && Y >= 0 && X < W && Y < H && px[(Y * W + X) * 4 + 3] > 128; }, o = [];
  while (o.length < EACH * .4) { const a = Q[rnd() * Q.length | 0], r = Math.pow(rnd(), 2.3) * .085, h = rnd() * 6.283, X = a[0] + Math.cos(h) * r, Y = a[1] + Math.sin(h) * r; if (Y < 1.38 && (r < .004 || inside(X, Y))) o.push([X, Y, .95]); }
  while (o.length < EACH) { const X = -.5 + rnd() * 1.5, Y = -.08 + rnd() * 1.48; if (inside(X, Y) && rnd() < .13 + .6 * Math.max(0, X)) o.push([X, Y, .5]); }
  return mixed(o);
}
let T = null;                                                                               // the two people, kept for when the screen is turned
export function build(cut, EACH, FLOW, RED) {
  const MANY = EACH * 2 + FLOW, N = MANY + 1 + RED, data = new Float32Array(N * F), x = sheet(560, 460); T ||= [person(HIM, EACH), person(HER, EACH)];
  x.drawImage(cut, 0, 0, 560, 460); const px = x.getImageData(0, 0, 560, 460).data;           // the flower's own colours
  x.clearRect(0, 0, 560, 460); x.beginPath(); EDGE.forEach(([a, b]) => x.lineTo(a - 735, b - 40)); x.fill(); const m = x.getImageData(0, 0, 560, 460).data;
  for (let i = 0, k = 0; i < N; i++, k += F) {
    let X, Y, j; do { X = rnd() * 559 | 0; Y = rnd() * 459 | 0; j = (Y * 560 + X) * 4; } while (m[j + 3] < 128);
    const who = i < EACH * 2 ? i % 2 : i < MANY ? 2 : i === MANY ? 4 : 3, g = who < 2 ? T[who][i >> 1] : who === 2 ? [rnd(), rnd() * 2 - 1, .8] : who === 4 ? [0, 0, 1] : love();
    data[k] = 735 + X + rnd(); data[k + 1] = 40 + Y + rnd(); data[k + 2] = g[0]; data[k + 3] = g[1]; data[k + 4] = rnd(); data[k + 5] = rnd(); data[k + 6] = rnd(); data[k + 7] = rnd(); data[k + 8] = who; data[k + 9] = g[2]; data[k + 10] = px[j] / 255; data[k + 11] = px[j + 1] / 255; data[k + 12] = px[j + 2] / 255; data[k + 13] = 1;
  }
  return data;
}
if (typeof document === "undefined") self.onmessage = (e) => { const { cut, n, id } = e.data; try { const d = build(cut, ...n); cut.close(); postMessage({ id, d }, [d.buffer]); } catch (x) { postMessage({ id }); } };
