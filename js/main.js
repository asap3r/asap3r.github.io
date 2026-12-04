// Page logic. No framework.
import { TABLES } from "./results-data.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- project name (single source: window.PROJECT_NAME in <head>) ---------------- */
const NAME = window.PROJECT_NAME || "PROJECTNAME";
$$("[data-name]").forEach((el) => (el.textContent = NAME));
$$("[data-subtitle]").forEach((el) => (el.textContent = window.PROJECT_SUBTITLE || ""));


/* disabled buttons never navigate */
$$('[aria-disabled="true"]').forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

/* copy buttons */
$$(".copy").forEach((b) =>
  b.addEventListener("click", async () => {
    const txt = $("#" + b.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(txt); b.textContent = "Copied"; }
    catch (e) { b.textContent = "Select + Ctrl-C"; }
    setTimeout(() => (b.textContent = "Copy"), 1500);
  })
);

/* segmented control helper */
function seg(el, values, initial, onChange, fmt = (v) => v) {
  if (values) el.innerHTML = values.map((v) => `<button data-v="${v}">${fmt(v)}</button>`).join("");
  const btns = $$("button", el);
  const set = (v) => { btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === String(v)))); onChange(v); };
  btns.forEach((b) => b.addEventListener("click", () => set(b.dataset.v)));
  set(initial ?? btns[0].dataset.v);
  return set;
}

/* ---------------- data: speed.csv ---------------- */
function parseCSV(t) {
  const [h, ...rows] = t.trim().split(/\r?\n/);
  const keys = h.split(",");
  return rows.map((r) => {
    const v = r.split(","); const o = {};
    keys.forEach((k, i) => (o[k] = v[i]));
    return o;
  });
}
const speedP = fetch("assets/speed.csv").then((r) => r.text()).then(parseCSV).catch(() => []);
const manifestP = fetch("assets/scenes.json").then((r) => r.json()).catch(() => null);

/* ---------------- teaser race ---------------- */
const BB_LABEL = { DA3: "DA3", "VGGT-Omega": "VGGT-Ω" };
(async function race() {
  const [rows, man] = await Promise.all([speedP, manifestP]);
  const scenes = man?.teaser?.scenes || [];
  const lanes = { dense: $("#lane-dense"), ours: $("#lane-ours") };
  let viewer = null;
  let sc = scenes[0], V = 512, tier = "Ours 5%", raf = 0, views = [];
  const lat = (m, v) => +(rows.find((r) => r.backbone === sc.backbone && r.method === m && +r.views === v)?.latency_s || NaN);
  const els = {
    clock: { dense: $("#clock-dense"), ours: $("#clock-ours") },
  };
  function frame(k, p, tSec, done) {
    const st = lanes[k];
    const rv = $(".reveal", st);
    if (rv) rv.style.clipPath = "none";
    els.clock[k].textContent = tSec.toFixed(1) + " s";
    $(".done-badge", st).classList.toggle("show", done);
  }
  function start() {
    cancelAnimationFrame(raf);
    const td = lat("Dense", V), to = lat(tier, V);
    if (!(td > 0 && to > 0)) { $("#race-speed").textContent = "—"; return; }
    $("#ours-sub").textContent = `${tier.replace("Ours ", "")} keys`;
    $$("img", lanes.ours).forEach((i) => (i.src = (sc.ours_imgs && sc.ours_imgs[tier]) || sc.ours_img));
    $("#race-cap").textContent = `${BB_LABEL[sc.backbone] || sc.backbone}, ${V} views, ${tier.replace("Ours ", "")} of keys.`;
    $("#race-speed").textContent = `${(td / to).toFixed(1)}× faster`;
    $(".done-badge", lanes.dense).textContent = `${td.toFixed(1)} s`;
    $(".done-badge", lanes.ours).textContent = `${(td / to).toFixed(1)}× faster than dense`;
    const scale = td / 8000; // dense lane always takes ~8 s on screen
    frame("dense", 1, td, true); frame("ours", 1, to, true);
    if (viewer) viewer.show(sc.id, tier);
    return;  // static: final times, no animation
    const t0 = performance.now();
    const tick = (now) => {
      const real = (now - t0) * scale;
      frame("dense", Math.min(1, real / td), Math.min(real, td), real >= td);
      frame("ours", Math.min(1, real / to), Math.min(real, to), real >= to);
      if (real < td) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function setScene(id) {
    sc = scenes.find((x) => x.id === id) || scenes[0];
    const bb = BB_LABEL[sc.backbone] || sc.backbone;
    $$("img", lanes.dense).forEach((i) => (i.src = sc.dense_img));
    $$("img", lanes.ours).forEach((i) => (i.src = sc.ours_img));
    $$(".race-bb").forEach((el) => (el.textContent = bb));
    $("#race").setAttribute("aria-label", `Latency race: dense ${bb} versus ${NAME}`);
    const avail = sc.ours_imgs ? Object.keys(sc.ours_imgs) : ["Ours 5%"];
    $$("button", $("#race-tier")).forEach((btn) => { btn.disabled = !avail.includes(btn.dataset.v); btn.title = btn.disabled ? "No render at this budget for this scene" : ""; });
    if (!avail.includes(tier)) { tier = "Ours 5%"; $$("button", $("#race-tier")).forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.v === tier))); }
    start();
  }
  if (!scenes.length || !rows.length) { $("#race-speed").textContent = "scene data missing"; return; }
  views = [...new Set(rows.filter((r) => r.backbone === "DA3").map((r) => +r.views))].filter((v) => v >= 128).sort((a, b) => a - b);
  V = views[views.length - 1];
  $("#race-strip").innerHTML = scenes.map((x) => `<button data-v="${x.id}" title="${x.dataset} ${x.name}"><img src="${x.thumb}" alt="" loading="lazy"><span>${x.name}</span></button>`).join("");
  seg($("#race-views"), views, V, (v) => { V = +v; start(); }, (v) => `${v} views`);
  seg($("#race-tier"), null, tier, (v) => { tier = v; start(); });
  let ready = false;
  seg($("#race-strip"), null, sc.id, (v) => { if (ready) setScene(v); else sc = scenes.find((x) => x.id === v); });
  $$("img", lanes.dense).forEach((i) => (i.src = sc.dense_img));
  $$("img", lanes.ours).forEach((i) => (i.src = sc.ours_img));
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting) return;
    ready = true; setScene(sc.id); io.disconnect();
    import("./pc3d.js").then((m) => m.createViewer([lanes.dense, lanes.ours])).then((v) => { viewer = v; viewer.show(sc.id, tier); })
      .catch((e) => console.warn("3D viewer unavailable, keeping images", e));
  });
  io.observe($("#race"));
})();

const tip = $("#tooltip");
function showTip(e, html) {
  tip.innerHTML = html; tip.style.opacity = 1;
  const x = Math.min(e.clientX + 14, innerWidth - 270);
  tip.style.left = x + "px"; tip.style.top = e.clientY + 14 + "px";
}
const hideTip = () => (tip.style.opacity = 0);

/* ---------------- results table ---------------- */
(function results() {
  const tabs = $("#res-tabs"), ctr = $("#res-controls"), tbl = $("#res-table");
  let T = TABLES[0], B, Vi = 0;
  tabs.innerHTML = TABLES.map((t) => `<button class="chip" role="tab" data-id="${t.id}">${t.label}</button>`).join("");
  const fmt = (v, f) => (typeof v !== "number" ? (v ?? "—") : f === "x" ? v.toFixed(1) + "×" : v.toFixed(f));
  function render() {
    const view = T.views[Vi];
    const rows = T.data[B];
    // pick columns
    const pick = (vals) => {
      if (view.all) return vals;
      if (view.width) return vals.slice(view.block * view.width, (view.block + 1) * view.width);
      return view.cols.map((_, j) => vals[j * view.stride + view.offset]);
    };
    const dirs = view.dirs || view.cols.map(() => view.dir);
    const fmts = view.fmts || view.cols.map(() => view.fmt);
    const mat = rows.map((r) => pick(r[2]));
    const colVals = view.cols.map((_, j) => rows.map((r, i) => (r[1] !== "dense" && typeof mat[i][j] === "number" ? mat[i][j] * dirs[j] : null)).filter((v) => v !== null));
    const rank = (v, j) => 1 + colVals[j].filter((u) => u > v).length;
    let h = `<thead><tr><th>Method</th>${view.cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>`;
    let prev = null;
    rows.forEach((r, i) => {
      const cls = [r[1], prev && prev !== r[1] && r[1] === "ours" ? "sep" : ""].join(" ");
      h += `<tr class="${cls}"><td>${r[0]}</td>${mat[i]
        .map((v, j) => {
          const k = typeof v === "number" && r[1] !== "dense" ? rank(v * dirs[j], j) : 0;
          return `<td class="${k >= 1 && k <= 3 ? "rk" + k : ""}">${fmt(v, fmts[j])}</td>`;
        })
        .join("")}</tr>`;
      prev = r[1];
    });
    tbl.innerHTML = h + "</tbody>";
  }
  const CHIPS = 'Cell colors mark the <span class="chip rk1">first</span>, <span class="chip rk2">second</span> and <span class="chip rk3">third</span> best sparse method.';
  const CAPS = {
    pose: "<b>Even at a 5% key budget, our method is comparable to the state of the art across multiple models.</b> " + CHIPS,
    pcd: "<b>Our method is competitive with other sparse methods on accuracy and completeness.</b> " + CHIPS,
    dense: "<b>Our method at a 5% budget on DA3 matches or outperforms prior sparse methods on pose while being much faster than dense attention.</b>",
  };
  function selectTable(id) {
    T = TABLES.find((t) => t.id === id);
    $("#res-cap").innerHTML = CAPS[id] || "";
    $$("button", tabs).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
    const bbs = Object.keys(T.data);
    ctr.innerHTML = `<div class="seg" id="res-bb"></div>${T.views.length > 1 ? '<div class="seg" id="res-view"></div>' : ""}`;
    B = bbs[0]; Vi = 0;
    seg($("#res-bb"), bbs, B, (v) => { B = v; render(); });
    if (T.views.length > 1) seg($("#res-view"), T.views.map((_, i) => i), 0, (v) => { Vi = +v; render(); }, (i) => T.views[i].label);
    render();
  }
  $$("button", tabs).forEach((b) => b.addEventListener("click", () => selectTable(b.dataset.id)));
  selectTable(T.id);
})();

/* ---------------- frontier (accuracy vs speedup) ---------------- */
(async function frontier() {
  const data = await fetch("assets/frontier.json").then((r) => r.json()).catch(() => null);
  const box = $("#frontier-chart");
  if (!data) { box.textContent = "frontier.json not found"; return; }
  const panels = data.panels;
  const take = (p) => {
    if (p.takeaway) return p.takeaway;
    const b = p.baselines.reduce((a, c) => (c.y > a.y ? c : a));
    const o = p.sweep.filter((d) => d.y > b.y).reduce((a, c) => (c.x > a.x ? c : a));
    return `${o.budget}% keys: ${o.x.toFixed(2)}× faster at ${o.y.toFixed(2)} AUC@3, above ${b.name} (${b.y.toFixed(2)} at ${b.x.toFixed(2)}×).`;
  };
  function draw(id) {
    const p = panels.find((q) => q.id === id);
    $("#fr-takeaway").innerHTML = take(p);
    const narrow = box.clientWidth < 560;
    const W = narrow ? 420 : 760, H = narrow ? 400 : 420, L = narrow ? 44 : 56, R = narrow ? 12 : 24, T = 18, B = 52;
    const pts = [...p.sweep, ...p.baselines, p.dense];
    const xmax = Math.ceil(Math.max(...pts.map((d) => d.x)) + 0.6);
    const ys = pts.map((d) => d.y), y0 = Math.floor(Math.min(...ys) - 2), y1 = Math.ceil(Math.max(...ys) + 2);
    const X = (v) => L + ((W - L - R) * (v - 0)) / xmax, Y = (v) => T + ((H - T - B) * (y1 - v)) / (y1 - y0);
    let s = `<svg viewBox="0 0 ${W} ${H}">`;
    for (let x = 1; x <= xmax; x++) s += `<line class="grid" x1="${X(x)}" x2="${X(x)}" y1="${T}" y2="${H - B}"/><text x="${X(x)}" y="${H - B + 18}" text-anchor="middle">${x}×</text>`;
    const step = (y1 - y0) > 12 ? 5 : 2;
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}"/><text x="${L - 8}" y="${Y(y) + 4}" text-anchor="end">${y}</text>`;
    s += `<text class="axis-title" x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">${data.xlabel}</text>`;
    s += `<text class="axis-title" transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${p.metric} · ${p.dataset}</text>`;
    s += `<line class="dense-line" x1="${L}" x2="${W - R}" y1="${Y(p.dense.y)}" y2="${Y(p.dense.y)}"/>`;
    s += `<path class="ours-line" d="${p.sweep.map((d, i) => (i ? "L" : "M") + X(d.x) + " " + Y(d.y)).join(" ")}"/>`;
    const hits = [];
    p.sweep.forEach((d, i) => {
      s += `<circle class="ours-pt" cx="${X(d.x)}" cy="${Y(d.y)}" r="5.5"/>`;
      if (i === p.sweep.length - 1) s += `<text class="bud" x="${X(d.x) + 10}" y="${Y(d.y) + 4}" text-anchor="start">${d.budget}%</text>`;
      else if (i % 2 === 0 || d.budget === 5) s += `<text class="bud" x="${X(d.x)}" y="${Y(d.y) - 11}" text-anchor="middle">${d.budget}%</text>`;
      hits.push([d, `<b>ASAP-3R · ${d.budget}% keys</b><br>${d.x.toFixed(2)}× faster · ${d.y.toFixed(2)} AUC@3`]);
    });
    const sh = { FastVGGT: "M0,-7 L7,0 L0,7 L-7,0 Z", AVGGT: "M-6,-6 H6 V6 H-6 Z", SAF3R: "M0,-7 L7,6 L-7,6 Z" };
    // a method shown at several settings (e.g. AVGGT 2x2 / 3x2 / 3x3) gets a thin line through its points
    const fams = {};
    p.baselines.forEach((d) => (fams[d.family || d.name] ||= []).push(d));
    Object.values(fams).filter((v) => v.length > 1).forEach((v) => {
      v = [...v].sort((a, b) => a.x - b.x);
      s += `<path class="base-line" d="${v.map((d, i) => (i ? "L" : "M") + X(d.x) + " " + Y(d.y)).join(" ")}"/>`;
    });
    p.baselines.forEach((d) => {
      const fam = d.family || (d.name.startsWith("Fast") ? "FastVGGT" : d.name.startsWith("A") ? "AVGGT" : "SAF3R");
      s += `<path class="base-pt" transform="translate(${X(d.x)} ${Y(d.y)})" d="${sh[fam] || sh.SAF3R}"/>`;
      s += `<text class="blbl" x="${X(d.x) + 11}" y="${Y(d.y) + 4}">${d.name}</text>`;
      hits.push([d, `<b>${d.name}</b><br>${d.x.toFixed(2)}× faster · ${d.y.toFixed(2)} AUC@3`]);
    });
    s += `<path class="dense-pt" transform="translate(${X(1)} ${Y(p.dense.y)})" d="M0,-8 L2.4,-2.5 L8,-2.5 L3.5,1.2 L5,7 L0,3.6 L-5,7 L-3.5,1.2 L-8,-2.5 L-2.4,-2.5 Z"/>`;
    s += `<text class="blbl" x="${X(1)}" y="${Y(p.dense.y) + 22}" text-anchor="middle">${p.dense.name}</text>`;
    hits.push([p.dense, `<b>${p.dense.name}</b><br>1.00× · ${p.dense.y.toFixed(2)} AUC@3`]);
    hits.forEach(([d], i) => (s += `<circle class="hit" data-i="${i}" cx="${X(d.x)}" cy="${Y(d.y)}" r="13"/>`));
    box.innerHTML = s + "</svg>";
    box.setAttribute("aria-label", `${p.backbone} on ${p.dataset}: ` + hits.map((h) => h[1].replace(/<[^>]+>/g, " ")).join("; "));
    $$(".hit", box).forEach((c) => {
      c.addEventListener("mousemove", (e) => showTip(e, hits[+c.dataset.i][1]));
      c.addEventListener("mouseleave", hideTip);
    });
  }
  $("#fr-legend").innerHTML = `<span><i class="dot" style="background:var(--accent)"></i>ASAP-3R (budget sweep)</span><span><i style="background:var(--bar-base)"></i>FastVGGT ◆ · AVGGT ■ · SAF3R ▲</span><span><i class="dot" style="background:var(--dense)"></i>Dense ★</span>`;
  let curId = panels[0].id, rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => draw(curId), 150); });
  seg($("#fr-panel"), panels.map((p) => p.id), panels[0].id, (id) => { curId = id; draw(id); }, (id) => { const p = panels.find((q) => q.id === id); return `${p.backbone} · ${p.dataset}`; });
})();

/* ---------------- top-key hover demo (real DA3 attention, global layer 10, head 12, ETH3D facade) ---------------- */
(function topKeyDemo() {
  const root = document.getElementById("tk"); if (!root) return;
  const base = "assets/topkeys/";
  async function init() {
    const get = (f) => fetch(base + f).then((r) => r.arrayBuffer());
    const [meta, kb, ob, cb] = await Promise.all([fetch(base + "meta.json").then((r) => r.json()), get("keys.bin"), get("offs.bin"), get("cuts.bin")]);
    const keys = new Uint16Array(kb), offs = new Uint32Array(ob), cuts = new Uint16Array(cb), NB = meta.budgets.length;
    const { P, gh, gw, views } = meta, cw = 20, ch = 20, panels = [];
    let bi = 0;
    for (let s = 0; s < views; s++) {
      const d = document.createElement("div"); d.className = "tk-panel" + (s === 0 ? " q" : "");
      d.innerHTML = `<img src="${base}view${s}.webp" alt="" width="${meta.w}" height="${meta.h}"><canvas width="${gw * cw}" height="${gh * ch}"></canvas>`;
      root.appendChild(d); panels.push({ el: d, ctx: d.querySelector("canvas").getContext("2d") });
    }
    let cur = -1, raf = 0;
    const alpha = new Float32Array(views * P), want = new Float32Array(views * P);
    function setQuery(q, force) {
      if (q === cur && !force) return; cur = q; want.fill(0);
      const o = offs[q], n = cuts[q * NB + bi];
      for (let r = 0; r < n; r++) want[keys[o + r]] = 0.95 - 0.65 * r / Math.max(1, n - 1);
      if (!raf) raf = requestAnimationFrame(draw);
    }
    const sl = $("#tk-budget"), out = $("#tk-bval");
    sl.addEventListener("input", () => { bi = +sl.value; out.textContent = meta.budgets[bi] + "%"; setQuery(cur, true); });
    function draw() {
      let moving = false;
      for (let i = 0; i < alpha.length; i++) { const d = want[i] - alpha[i]; if (Math.abs(d) > 0.01) { alpha[i] += d * 0.35; moving = true; } else alpha[i] = want[i]; }
      panels.forEach(({ ctx }, s) => {
        ctx.clearRect(0, 0, gw * cw, gh * ch);
        for (let p = 0; p < P; p++) { const a = alpha[s * P + p]; if (a > 0.01) { ctx.fillStyle = `rgba(255,194,0,${a})`; ctx.fillRect((p % gw) * cw, Math.floor(p / gw) * ch, cw, ch); } }
      });
      const ctx = panels[0].ctx; ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1;
      for (let x = 1; x < gw; x++) { ctx.beginPath(); ctx.moveTo(x * cw, 0); ctx.lineTo(x * cw, gh * ch); ctx.stroke(); }
      for (let y = 1; y < gh; y++) { ctx.beginPath(); ctx.moveTo(0, y * ch); ctx.lineTo(gw * cw, y * ch); ctx.stroke(); }
      ctx.strokeStyle = "rgb(230,0,230)"; ctx.lineWidth = 3;
      ctx.strokeRect((cur % gw) * cw + 1.5, Math.floor(cur / gw) * ch + 1.5, cw - 3, ch - 3);
      raf = moving ? requestAnimationFrame(draw) : 0;
    }
    const q = panels[0].el;
    function at(e) {
      const r = q.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
      const c = Math.min(gw - 1, Math.max(0, Math.floor(((t.clientX - r.left) / r.width) * gw)));
      const rr = Math.min(gh - 1, Math.max(0, Math.floor(((t.clientY - r.top) / r.height) * gh)));
      q.classList.add("used"); setQuery(rr * gw + c);
      if (e.touches) e.preventDefault();
    }
    q.addEventListener("pointermove", at); q.addEventListener("pointerdown", at);
    q.addEventListener("touchmove", at, { passive: false });
    setQuery(meta.default);
  }
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); init(); } }, { rootMargin: "400px" });
  io.observe(root);
})();
