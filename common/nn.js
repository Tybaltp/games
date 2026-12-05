// Shared by the pages whose computer has a neural network (Volo, Ayu, Slither…), loaded in the search worker by the
// page's /*NN*/ block (importScripts, before the first search). NNSession(bytes, dims, outs) picks how the network is
// computed and gives {ort, sess, ep}: sess.run(feeds) as onnxruntime-web's, returning the outputs `outs` only.
//
// Why (20.11.2026): a level is a number of visits, never a time, so a faster device plays the same moves sooner.
// The order tried: WebGPU, then WASM (several threads when the page is cross-origin isolated, which GitHub Pages is
// not: one thread there). WebGL is not tried: onnxruntime-web's WebGL backend cannot run these networks (no ReduceSum
// at opset 17, measured on Chrome, 20.11.2026). A short test on a control input (pseudo-random planes, the same every
// time): WebGPU is kept only if its outputs match WASM's (|a-b| ≤ 1e-3 + 1e-2·|a|) and it answers at least 10 % faster;
// any failure (no adapter, an error, a mismatch, a lost device later) leaves WASM, with nothing shown to the player.
// Without WebGPU in the browser nothing changes from before: ort.wasm.min.js, one thread.
//
// Batches (04.12.2026, v2): NNSession(bytes, dims, outs, {lots: true}), for a page with a batched setting (only then:
// without it, everything is as in v1, step by step). sess.lot(x, n, B) evaluates n positions at once (x: Float32Array
// of at least B positions, the first n filled; outputs as sess.run's, rows 0 to n-1 valid). sess.run is as before. When
// WebGPU's outputs matched WASM's on the control input (even if slower on one position), that session is kept (a few
// MB of the graphics card's memory: the weights and the buffers of a batch), and the first call for a B
// calibrates: a control batch of B positions, one WASM call (reference, ms per position), 3 WebGPU warm-up calls, the
// outputs compared row by row, then the median of 5 WebGPU calls. Each call then goes to WebGPU when its B-row call is
// at least 10 % faster than n positions on WASM (the tensor always padded to B rows: one shape), else to WASM on n rows;
// both times follow the real calls. An error, a lost device or a call far too slow: WASM for that call and from then on.
// Two settings for one level (05.12.2026, v3): await sess.lotFaster(B, simsLot, sims, j) says whether a level's batched
// setting (simsLot simulations, batches of B) should replace its plain one (sims, one position at a time): only when
// the WebGPU session matched WASM on the control input and on a B-row batch (calibrated as above), and the batched move
// is expected at least 10 % shorter: simsLot·j + ⌈simsLot/B⌉ B-row calls on WebGPU against sims·j + sims calls on the
// lane sess.run uses, j being the search's own time per simulation (ms, measured by the page; the network apart).
// Without WebGPU, or after any failure: false, and the level plays as before. sess.gpuOk(): the WebGPU session is still
// there (a device lost since: false).
// Diagnostics: self.NN_TEST.lots[B], self.NN_STATS (calls, positions, ms per lane); self.NN_FORCE = 'wasm' (as without
// WebGPU) or 'webgpu' (whenever its outputs match), for the benches only. onnxruntime-web is loaded once per worker.
(function () {
const ORT = 'onnxruntime-web@1.20.1';
const CDN = ['https://cdn.jsdelivr.net/npm/' + ORT + '/dist/', 'https://unpkg.com/' + ORT + '/dist/'];
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
async function hasGPU() {
  try { return !!(typeof navigator !== 'undefined' && navigator.gpu && await navigator.gpu.requestAdapter()); }
  catch (e) { return false; }
}
function control(dims) {   // the control input: planes of 0 and 1, from a fixed seed
  const n = dims.reduce((a, b) => a * b, 1), x = new Float32Array(n); let s = 12345;
  for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; x[i] = s < 0x26666666 ? 1 : 0; }   // ~30 % ones
  return x;
}
const same = (A, B, outs) => outs.every(k => { const a = A[k].data, b = B[k] && B[k].data; if (!b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!(Math.abs(a[i] - b[i]) <= 1e-3 + 1e-2 * Math.abs(a[i]))) return false; return true; });
// the largest gap between two outputs, for the diagnostics: {k, i, a, b}
function gap(A, B, outs) { let w = null, d = -1;
  for (const k of outs) { const a = A[k].data, b = B[k] && B[k].data; if (!b || a.length !== b.length) return {k, len: [a.length, b && b.length]};
    for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]) / (1e-3 + 1e-2 * Math.abs(a[i])); if (!(e <= d)) { d = e; w = {k, i, a: a[i], b: b[i]}; } } }
  return w; }
async function timed(s, feed, outs, n) {   // ms per call, after 3 warm-up calls
  for (let i = 0; i < 3; i++) await s.run(feed(), outs);
  const t = now(); for (let i = 0; i < n; i++) await s.run(feed(), outs); return (now() - t) / n;
}
let loaded = null;   // onnxruntime-web, once per worker (Volo makes one session per board size): {ort, dir, gpu}
function loadOrt() {
  if (!loaded) loaded = (async () => {
    const gpu = self.NN_FORCE !== 'wasm' && await hasGPU();
    let dir = null;
    for (const d of CDN) { try { importScripts(d + (gpu ? 'ort.webgpu.min.js' : 'ort.wasm.min.js')); dir = d; break; } catch (e) {} }
    if (!dir) throw new Error('onnxruntime-web unavailable');
    return {ort: self.ort, dir, gpu};
  })().catch(e => { loaded = null; throw e; });
  return loaded;
}
const median = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const stat = (k, n, ms) => { const S = self.NN_STATS = self.NN_STATS || {}, e = S[k] = S[k] || {calls: 0, pos: 0, ms: 0}; e.calls++; e.pos += n; e.ms += ms; };
self.NNSession = async function (bytes, dims, outs, o) {
  const lots = !!(o && o.lots);
  const {ort, dir, gpu} = await loadOrt(), hc = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 1;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, hc - 1)) : 1;
  ort.env.wasm.wasmPaths = dir;
  const opts = ep => ({executionProviders: [ep], graphOptimizationLevel: 'all'});
  const cpu = await ort.InferenceSession.create(bytes, opts('wasm'));
  const wrap = (s, ep) => ({ep, run: f => s.run(f, outs)});
  let best = wrap(cpu, 'wasm' + (ort.env.wasm.numThreads > 1 ? '-' + ort.env.wasm.numThreads : ''));
  let G = null, lost = false;   // the WebGPU session, kept when its outputs matched WASM's on the control input
  let tOne = 0;   // ms per call of one position on the lane sess.run uses (measured with WebGPU's test only)
  const rest = dims.slice(1), SZ = rest.reduce((a, b) => a * b, 1);
  const force = self.NN_FORCE;
  if (gpu) {
    let g = null;
    try {
      const x = control(dims), feed = () => ({x: new ort.Tensor('float32', x, dims)});
      const ref = await cpu.run(feed(), outs);
      g = await ort.InferenceSession.create(bytes, opts('webgpu'));
      // onnxruntime-web 1.20.1, WebGPU (measured 04.12.2026 on Volo's network, Chromium): the shapes of a worker's first
      // WebGPU call stay in its compiled programs; if that call is on one position, every later batch has wrong policies
      // from its second row on (in any session of the worker; right again in 1.23.2). A first call on two positions
      // leaves every later call right, one position or a batch. Hence this call, made before any other (batches only).
      if (lots) await g.run({x: new ort.Tensor('float32', new Float32Array(2 * SZ), [2, ...rest])}, outs);
      if (same(ref, await g.run(feed(), outs), outs)) {
        const tc = await timed(cpu, feed, outs, 12), tg = await timed(g, feed, outs, 12);
        self.NN_TEST = {wasm: tc, webgpu: tg, lots: (self.NN_TEST && self.NN_TEST.lots) || {}};
        if (lots || tg < .9 * tc || force === 'webgpu') { G = g; g = null; tOne = tc; }   // no batches: kept only if used, as in v1
        if (tg < .9 * tc || force === 'webgpu') { tOne = tg;
          // a lost GPU device (or any error) later: WASM from then on, and the call is made again there
          best = {ep: 'webgpu', run: f => lost ? cpu.run(f, outs) : G.run(f, outs).catch(() => { lost = true; best.ep = 'wasm'; return cpu.run(f, outs); })};
        }
      } else self.NN_TEST = {mismatch: true};
    } catch (e) { self.NN_TEST = {error: String(e && e.message || e)}; }
    if (g) try { g.release(); } catch (e) {}
  }
  self.NN_EP = best.ep;
  // ----- batches -----
  let tw = 0;   // WASM, ms per position (0: not measured yet)
  const cal = {};   // B -> promise of {tg (ms per B-row WebGPU call) | null}
  // tw follows the full WASM calls only (a small call costs more per position: the partial batches stay on WASM)
  const onCpu = async (x, n, B) => { const t = now(), o = await cpu.run({x: new ort.Tensor('float32', x.subarray(0, n * SZ), [n, ...rest])}, outs), ms = now() - t;
    if (n === B) tw = tw ? .8 * tw + .2 * ms / n : ms / n; stat('wasm', n, ms); return o; };
  function calibrate(B) {
    return (async () => {
      const x = control([B, ...rest]), T = self.NN_TEST = self.NN_TEST || {}, L = T.lots = T.lots || {};
      let t = now(); const ref = await cpu.run({x: new ort.Tensor('float32', x, [B, ...rest])}, outs); tw = (now() - t) / B;
      if (!G || lost) { L[B] = {wasm: tw, webgpu: null}; return {tg: null}; }
      try {
        const feed = () => ({x: new ort.Tensor('float32', x, [B, ...rest])});
        let o = null; for (let i = 0; i < 3; i++) o = await G.run(feed(), outs);
        if (!same(ref, o, outs)) { L[B] = {wasm: tw, webgpu: null, mismatch: gap(ref, o, outs)}; return {tg: null}; }
        const ts = []; for (let i = 0; i < 5; i++) { t = now(); await G.run(feed(), outs); ts.push(now() - t); }
        L[B] = {wasm: tw, webgpu: median(ts) / B, same: true}; return {tg: median(ts)};
      } catch (e) { L[B] = {wasm: tw, webgpu: null, error: String(e && e.message || e)}; return {tg: null}; }
    })();
  }
  best.lot = async (x, n, B) => {
    if (!lots || !G || lost || B < 2) return onCpu(x, n, B);
    const c = await (cal[B] = cal[B] || calibrate(B));
    if (c.tg === null || lost || !(force === 'webgpu' || c.tg < .9 * n * tw)) return onCpu(x, n, B);
    const t = now(); let timer = null;
    try {
      const o = await Promise.race([G.run({x: new ort.Tensor('float32', x.subarray(0, B * SZ), [B, ...rest])}, outs),
        new Promise((_, no) => { timer = setTimeout(() => no(new Error('too slow')), Math.max(2000, 20 * c.tg)); })]);
      const ms = now() - t; c.tg = .8 * c.tg + .2 * ms; stat('webgpu', n, ms); return o;
    } catch (e) { lost = true; best.ep = 'wasm'; self.NN_EP = 'wasm'; return onCpu(x, n, B); }
    finally { clearTimeout(timer); }
  };
  best.lotFaster = async (B, simsLot, sims, j) => {
    if (!lots || !G || lost || !(B >= 2)) return false;
    const c = await (cal[B] = cal[B] || calibrate(B));
    if (c.tg === null || lost) return false;
    j = j > 0 ? j : 0;
    return force === 'webgpu' || simsLot * j + Math.ceil(simsLot / B) * c.tg < .9 * sims * (j + tOne);
  };
  best.gpuOk = () => !!G && !lost;
  return {ort, sess: best, ep: best.ep};
};
})();
