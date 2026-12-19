(function () {
  "use strict";
  const D = window.DASH_DATA;
  if (!D) { document.body.innerHTML = "<p style='padding:2rem'>数据脚本 data.js 未加载。</p>"; return; }
  const P = D.meta.platforms;
  const G = D.meta.genres;
const COLORS = { "豆包": "#4ea3df", "DeepSeek": "#ffb24a", "千问": "#a48df5", "智谱": "#ff708f", "Kimi": "#3dd5b1" };
  const GROUPS = ["按要点写作G", "轻度润色P", "AI改写RA", "本人改写RH", "手写原稿H"];
const GCOLOR = { "按要点写作G": "#4ea3df", "轻度润色P": "#ffb24a", "AI改写RA": "#a48df5", "本人改写RH": "#ff708f", "手写原稿H": "#3dd5b1" };
  const GLABEL = { "按要点写作G": "G 按要点写作", "轻度润色P": "P 轻度润色", "AI改写RA": "RA AI改写", "本人改写RH": "RH 本人改写", "手写原稿H": "H 手写原稿" };
  const GSHORT = { "按要点写作G": "G", "轻度润色P": "P", "AI改写RA": "RA", "本人改写RH": "RH", "手写原稿H": "H" };
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const sum = a => a.reduce((x, y) => x + y, 0);
  const mean = a => a.length ? sum(a) / a.length : NaN;
  // Match Python's round-half-to-even formatting used in the report and workbook,
  // so an exact decimal tie such as 95.625 displays consistently as 95.62.
  const f = (x, d = 2) => {
    const n = Number(x), sign = n < 0 ? -1 : 1, scale = Math.pow(10, d);
    const y = Math.abs(n) * scale, lo = Math.floor(y), frac = y - lo;
    const r = Math.abs(frac - 0.5) < 1e-9 ? (lo % 2 === 0 ? lo : lo + 1) : Math.round(y);
    return (sign * r / scale).toLocaleString("zh-CN", { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const pct = (x, d = 2) => (100 * x).toFixed(d) + "%";
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
  const svgNS = 'xmlns="http://www.w3.org/2000/svg"';
  function hexToRgb(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mixColor(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")"; }
  function safeDiv(a, b) { return b ? a / b : 0; }

  // ---------- shared tooltip ----------
  const tip = $("#tip");
  function moveTip(ev) {
    tip.style.display = "block";
    const r = tip.getBoundingClientRect();
    let x = ev.clientX + 16, y = ev.clientY + 15;
    if (x + r.width > window.innerWidth - 10) x = ev.clientX - r.width - 14;
    if (y + r.height > window.innerHeight - 10) y = ev.clientY - r.height - 14;
    tip.style.left = Math.max(8, x) + "px"; tip.style.top = Math.max(8, y) + "px";
  }
  function showTip(ev) { tip.innerHTML = ev.currentTarget.getAttribute("data-tip") || ""; moveTip(ev); }
  function hideTip() { tip.style.display = "none"; }
  function bindTips(root) {
    (root || document).querySelectorAll("[data-tip]").forEach(el => {
      el.addEventListener("mouseenter", showTip); el.addEventListener("mousemove", moveTip); el.addEventListener("mouseleave", hideTip);
      el.addEventListener("focus", ev => { tip.innerHTML = el.getAttribute("data-tip") || ""; const r = el.getBoundingClientRect(); moveTip({ clientX: r.right, clientY: r.bottom }); });
      el.addEventListener("blur", hideTip);
    });
  }
  function tiptext(title, rows) { return "<b>" + esc(title) + "</b><br>" + rows.map(r => esc(r)).join("<br>"); }

  // ---------- navigation ----------
  const VIEWS = ["overview", "quality", "relation", "rewrite", "classifier", "arith", "external", "diagnostics", "robustness"];
  function showView(name, updateHash) {
    if (!VIEWS.includes(name)) name = "overview";
    $$(".tabbtn").forEach(b => { const on = b.dataset.view === name; b.classList.toggle("active", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + name));
    hideTip();
    if (updateHash !== false) { try { history.replaceState(null, "", "#" + name); } catch (_) { location.hash = name; } }
  }
  $$(".tabbtn").forEach(b => b.addEventListener("click", () => { showView(b.dataset.view); window.scrollTo({ top: 0, behavior: "smooth" }); }));
  $$("[data-jump]").forEach(b => b.addEventListener("click", () => { showView(b.dataset.jump); window.scrollTo({ top: 0, behavior: "smooth" }); }));
  window.addEventListener("hashchange", () => showView(location.hash.slice(1), false));

  // ---------- overview ----------
  $("#overviewLegend").innerHTML = P.map(p => '<span class="item"><span class="platform-dot" style="background:' + COLORS[p] + '"></span>' + p + "</span>").join("");
  function overall(metric) { return P.map(p => ({ p, value: mean(D.first.filter(r => r.platform === p).map(r => r[metric])) })).sort((a, b) => b.value - a.value); }
  function renderRank(el, arr) {
    const max = Math.max(...arr.map(x => x.value));
    el.innerHTML = arr.map(x => '<div class="rankrow"><span class="p"><span class="platform-dot" style="background:' + COLORS[x.p] + '"></span>' + x.p + '</span><span class="track"><span class="fill" style="display:block;width:' + (x.value / max * 100).toFixed(2) + '%;background:' + COLORS[x.p] + '"></span></span><span class="val">' + f(x.value, 2) + "</span></div>").join("");
  }
  renderRank($("#ovH0"), overall("h0")); renderRank($("#ovQ"), overall("q"));

  // ---------- quality view ----------
  const METRICS = {
    h0: { name: "均衡 H0 · 综合文风指数", short: "H0", decimals: 2, unit: "分（0—100，同文体内相对）" },
    q: { name: "Q · 任务质量", short: "Q", decimals: 2, unit: "分（满分100）" },
    v: { name: "V · 句长方差", short: "V", decimals: 2, unit: "汉字数²（越大句长越参差）" },
    d: { name: "D · 模板密度", short: "D", decimals: 3, unit: "次/句（不是百分比）" },
    s: { name: "S · 信息等级波动", short: "S", decimals: 3, unit: "句间信息等级标准差" }
  };
  const genreSel = $("#genreSel"), metricSel = $("#metricSel");
  genreSel.innerHTML = '<option value="">全部文体（每平台五文体等权）</option>' + G.map(g => '<option value="' + g + '">' + g + "</option>").join("");
  $("#qualityChecks").innerHTML = P.map(p => '<label class="checkchip" style="--c:' + COLORS[p] + '"><input type="checkbox" value="' + p + '" checked>' + p + "</label>").join("");
  function updateQuality() {
    const metric = metricSel.value, genre = genreSel.value, m = METRICS[metric];
    const checked = $$("#qualityChecks input:checked").map(x => x.value);
    const rows = D.first.filter(r => (!genre || r.genre === genre) && checked.includes(r.platform));
    $("#qualityTitle").textContent = m.name + " ｜ " + (genre || "全部文体");
    $("#qualitySubtitle").textContent = (genre ? "固定一个文体：" : "五文体等权：") + m.unit + "。柱高为该指标均值；可切换指标与平台。";
    if (!rows.length) { $("#qualityBars").innerHTML = '<div class="bar-empty">请至少勾选一个平台。</div>'; $("#qualityReadout").innerHTML = ""; $("#qualityNote").textContent = ""; return; }
    const agg = D.aggregates[metric][genre || ""];
    const vals = checked.map(p => ({ p, value: agg[p].value, text: agg[p].text, n: rows.filter(r => r.platform === p).length })).filter(x => Number.isFinite(x.value));
    let domainMax;
    if (metric === "q" || metric === "h0") domainMax = 100;
    else { const rawMax = Math.max(...vals.map(x => x.value)); const pow = Math.pow(10, Math.floor(Math.log10(rawMax)) - 1); domainMax = Math.ceil(rawMax * 1.13 / pow) * pow; }
    $("#qualityBars").innerHTML = '<div class="bars" role="img" aria-label="' + esc(m.short + "均值柱状图") + '">' + vals.map(x => '<div class="barcol" title="' + esc(x.p + "：" + x.text) + '"><span class="vlab">' + x.text + '</span><span class="bar" style="height:' + (x.value / domainMax * 100).toFixed(2) + '%;--c:' + COLORS[x.p] + '"></span></div>').join("") + '</div><div class="barlabels">' + vals.map(x => "<span>" + x.p + "</span>").join("") + "</div>";
    $("#qualityReadout").innerHTML = vals.map(x => '<div class="cell" style="--c:' + COLORS[x.p] + '"><b>' + x.p + '</b><strong>' + x.text + '</strong><small>' + x.n + " 篇有效值</small></div>").join("");
    const notes = { h0: "H0 是三个统计特征的合成相对指数，不是“像人”的概率；只在同一文体内有相对意义。全部文体值是五个文体均值的简单平均。", q: "Q 是研究者依各文体专用量表给出的辅助评价，越高表示任务完成与内容质量越好。Q 仅62份：50首稿+10首轮RA+2篇RH。", v: "V 是句长方差的样本方差：越大表示长短句交替越明显，接近0表示句长接近；不是越大越好或越差。", d: "D 是固定模板词的命中次数÷句数，单位是“次/句”，可以大于1；不是AI概率。", s: "S 衡量句间信息等级/信息密度的波动；全篇同等级时为0，需要结合V、D与任务类型解释。" };
    $("#qualityNote").textContent = notes[metric];
  }
  function drawHeatmap() {
    const html = ['<div class="hh left">文体 ↓　平台 →</div>'].concat(P.map(p => '<div class="hh"><span class="platform-dot" style="background:' + COLORS[p] + '"></span>' + p + "</div>"));
    G.forEach(g => {
      const aggCells = P.map(p => D.aggregates.h0[g][p]), vals = aggCells.map(x => x.value);
      const lo = Math.min(...vals), hi = Math.max(...vals);
      html.push('<div class="rh">' + g + "</div>");
 vals.forEach((v, i) => { const t = (v - lo) / (hi - lo || 1); html.push('<button type="button" class="heatcell" data-g="' + g + '" data-p="' + P[i] + '" style="background:' + mixColor("#153148", "#35c9bd", t) + ';color:' + (t > .62 ? "#051b25" : "#d7f4f5") + '" title="' + esc(g + " · " + P[i] + "：H0=" + aggCells[i].text) + '">' + aggCells[i].text + "<small>点击筛选</small></button>"); });
    });
    $("#heatmap").innerHTML = html.join("");
    $$("#heatmap .heatcell").forEach(btn => btn.addEventListener("click", () => {
      metricSel.value = "h0"; genreSel.value = btn.dataset.g;
      $$("#qualityChecks input").forEach(c => { c.checked = c.value === btn.dataset.p; });
      updateQuality(); document.querySelector("#view-quality .panel").scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }
  metricSel.addEventListener("change", updateQuality); genreSel.addEventListener("change", updateQuality);
  $("#qualityChecks").addEventListener("change", updateQuality);
  $("#qualityReset").addEventListener("click", () => { metricSel.value = "h0"; genreSel.value = ""; $$("#qualityChecks input").forEach(c => c.checked = true); updateQuality(); });
  updateQuality(); drawHeatmap();

  // ---------- H0 x Q scatter ----------
  const CELLS = [];
  G.forEach(g => P.forEach(p => { const rows = D.first.filter(r => r.genre === g && r.platform === p); CELLS.push({ g, p, h: mean(rows.map(r => r.h0)), q: mean(rows.map(r => r.q)), n: rows.length }); }));
  let relPlatform = "全部";
  function marker(g, x, y, color, op, stroke) {
    const a = (op === undefined ? 1 : op), st = stroke || "#fff", sw = stroke ? 1.8 : 1.1;
    if (g === "成长议论文") return '<circle cx="' + x + '" cy="' + y + '" r="6.3" fill="' + color + '" stroke="' + st + '" stroke-width="' + sw + '" opacity="' + a + '"/>';
    if (g === "荷塘散文") return '<rect x="' + (x - 5.8) + '" y="' + (y - 5.8) + '" width="11.6" height="11.6" rx="1.3" fill="' + color + '" stroke="' + st + '" stroke-width="' + sw + '" opacity="' + a + '"/>';
    if (g === "学术背景") return '<polygon points="' + x + "," + (y - 7) + " " + (x + 6.6) + "," + (y + 5.5) + " " + (x - 6.6) + "," + (y + 5.5) + '" fill="' + color + '" stroke="' + st + '" stroke-width="' + sw + '" opacity="' + a + '"/>';
    if (g === "人工智能科普") return '<polygon points="' + x + "," + (y - 7) + " " + (x + 7) + "," + y + " " + x + "," + (y + 7) + " " + (x - 7) + "," + y + '" fill="' + color + '" stroke="' + st + '" stroke-width="' + sw + '" opacity="' + a + '"/>';
    return '<polygon points="' + (x - 6.6) + "," + (y - 5.5) + " " + (x + 6.6) + "," + (y - 5.5) + " " + x + "," + (y + 7) + '" fill="' + color + '" stroke="' + st + '" stroke-width="' + sw + '" opacity="' + a + '"/>';
  }
  function svgLegendMarker(g) { return '<svg viewBox="0 0 20 16" width="19" height="16" aria-hidden="true">' + marker(g, 10, 8, "#647f8c", 1) + "</svg>"; }
  function renderRelation() {
    const W = 880, H = 510, L = 72, R = 25, T = 23, B = 68, iw = W - L - R, ih = H - T - B;
    const xd = [10, 85], yd = [50, 105];
    const sx = v => L + (v - xd[0]) / (xd[1] - xd[0]) * iw, sy = v => T + ih - (v - yd[0]) / (yd[1] - yd[0]) * ih;
    let out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="H0与Q散点图">';
    for (let v = 10; v <= 80; v += 10) out += '<line x1="' + sx(v) + '" y1="' + T + '" x2="' + sx(v) + '" y2="' + (T + ih) + '" class="svg-grid"/><text x="' + sx(v) + '" y="' + (T + ih + 23) + '" text-anchor="middle" class="svg-axis">' + v + "</text>";
    for (let v = 50; v <= 100; v += 10) out += '<line x1="' + L + '" y1="' + sy(v) + '" x2="' + (L + iw) + '" y2="' + sy(v) + '" class="svg-grid"/><text x="' + (L - 12) + '" y="' + (sy(v) + 4) + '" text-anchor="end" class="svg-axis">' + v + "</text>";
    out += '<line x1="' + L + '" y1="' + (T + ih) + '" x2="' + (L + iw) + '" y2="' + (T + ih) + '" class="svg-zero"/><line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (T + ih) + '" class="svg-zero"/>';
    out += '<text x="' + (L + iw / 2) + '" y="' + (H - 13) + '" text-anchor="middle" class="svg-axis" style="font-size:13px;font-weight:700;fill:#2a4d5e">均衡 H0（同一文体内相对指数，0—100）</text><text x="17" y="' + (T + ih / 2) + '" text-anchor="middle" transform="rotate(-90 17 ' + (T + ih / 2) + ')" class="svg-axis" style="font-size:13px;font-weight:700;fill:#2a4d5e">任务质量 Q（满分100）</text>';
    const mx = mean(CELLS.map(c => c.h)), my = mean(CELLS.map(c => c.q));
    const slope = sum(CELLS.map(c => (c.h - mx) * (c.q - my))) / sum(CELLS.map(c => (c.h - mx) ** 2));
    const y1 = my + slope * (xd[0] - mx), y2 = my + slope * (xd[1] - mx);
    out += '<line x1="' + sx(xd[0]) + '" y1="' + sy(y1) + '" x2="' + sx(xd[1]) + '" y2="' + sy(y2) + '" stroke="#708696" stroke-width="1.6" stroke-dasharray="6 6" opacity=".8"/>';
    const ordered = CELLS.slice().sort((a, b) => (a.p === relPlatform ? 1 : 0) - (b.p === relPlatform ? 1 : 0));
    ordered.forEach(c => {
      const on = relPlatform === "全部" || c.p === relPlatform, a = on ? 1 : .14;
      const tipH = tiptext(c.g + " · " + c.p, ["均衡 H0：" + f(c.h, 2) + " 分", "任务质量 Q：" + f(c.q, 2) + " 分", c.n + " 篇首稿的均值；点形=文体，颜色=平台"]);
      out += '<g tabindex="0" class="svg-dot" data-tip="' + esc(tipH) + '" aria-label="' + esc(c.g + c.p) + '">' + marker(c.g, sx(c.h), sy(c.q), COLORS[c.p], a, on ? "#fff" : null) + "</g>";
    });
    out += "</svg>"; $("#relChart").innerHTML = out;
    $("#relSwatches").innerHTML = ['<button type="button" class="swatch' + (relPlatform === "全部" ? " active" : "") + '" data-p="全部" style="--c:#274b5f"><span class="dot" style="background:linear-gradient(135deg,#2f6fa8,#d35e6e,#2f937f)"></span>全部平台</button>'].concat(P.map(p => '<button type="button" class="swatch' + (relPlatform === p ? " active" : "") + '" data-p="' + p + '" style="--c:' + COLORS[p] + '"><span class="dot"></span>' + p + "</button>")).join("");
    $$("#relSwatches .swatch").forEach(b => b.addEventListener("click", () => { relPlatform = b.dataset.p; renderRelation(); }));
    $("#relLegend").innerHTML = G.map(g => '<span class="li">' + svgLegendMarker(g) + g + "</span>").join("") + P.map(p => '<span class="li"><span class="platform-dot" style="background:' + COLORS[p] + '"></span>' + p + "</span>").join("");
    bindTips($("#relation"));
  }
  renderRelation();

  // ---------- RA trajectory ----------
  let raGenre = G[0], raMetric = "v";
  $("#raGenre").innerHTML = '<option value="成长议论文">成长议论文底稿</option><option value="人工智能科普">人工智能科普底稿</option>';
  function ticksNice(min, max, count) {
    const span = Math.max(max - min, 1e-9), raw = span / (count || 5), pow = Math.pow(10, Math.floor(Math.log10(raw))), frac = raw / pow;
    const step = (frac >= 7.5 ? 10 : frac >= 3.5 ? 5 : frac >= 1.5 ? 2 : 1) * pow;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, out = [];
    const n = Math.round((hi - lo) / step);
    for (let i = 0; i <= n; i++) out.push(lo + i * step);
    return { lo, hi, arr: out };
  }
  function renderRA() {
    const rows = STAB_DATA.detail.filter(r => r.primary_include && r.genre === (raGenre === "成长议论文" ? "R" : "P") && Number.isFinite(raMetric === "v" ? r.V : r.D22));
    const valOf = r => raMetric === "v" ? r.V : r.D22;
    const valsAll = rows.map(valOf);
    const domain = ticksNice(Math.min(...valsAll), Math.max(...valsAll), raMetric === "v" ? 6 : 5);
    const W = 880, H = 430, L = 77, R = 33, T = 23, B = 60, iw = W - L - R, ih = H - T - B;
    const sx = r => L + (((r - 1) / 3) * .835 + .0825) * iw, sy = v => T + ih - (v - domain.lo) / (domain.hi - domain.lo) * ih;
    const decimals = raMetric === "v" ? 2 : 3;
    let out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="AI改写四轮轨迹">';
    domain.arr.forEach(v => { out += '<line x1="' + L + '" y1="' + sy(v) + '" x2="' + (L + iw) + '" y2="' + sy(v) + '" class="svg-grid"/><text x="' + (L - 12) + '" y="' + (sy(v) + 4) + '" text-anchor="end" class="svg-axis">' + (raMetric === "d" ? f(v, 2) : f(v, 0)) + "</text>"; });
    [1, 2, 3, 4].forEach(r => { out += '<line x1="' + sx(r) + '" y1="' + T + '" x2="' + sx(r) + '" y2="' + (T + ih) + '" stroke="#e4ebe8" stroke-width="1"/><text x="' + sx(r) + '" y="' + (T + ih + 26) + '" text-anchor="middle" class="svg-axis" style="font-size:13px;font-weight:700;fill:#2a4d5e">第 ' + r + " 轮</text>"; });
    out += '<line x1="' + L + '" y1="' + (T + ih) + '" x2="' + (L + iw) + '" y2="' + (T + ih) + '" class="svg-zero"/><text x="' + (L + iw / 2) + '" y="' + (H - 11) + '" text-anchor="middle" class="svg-axis" style="font-size:13px;font-weight:700;fill:#2a4d5e">' + (raMetric === "v" ? "句长方差 V（汉字数²）" : "模板密度 D（次/句）") + "</text>";
    P.forEach(p => {
 const pts = rows.filter(r => (r.platform === "智谱清言" ? "智谱" : r.platform) === p).sort((a, b) => a.primary_round - b.primary_round);
      if (!pts.length) return;
      out += '<path d="' + pts.map((r, i) => (i ? "L" : "M") + sx(r.primary_round).toFixed(1) + "," + sy(valOf(r)).toFixed(1)).join(" ") + '" fill="none" stroke="' + COLORS[p] + '" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" opacity=".92"/>';
      pts.forEach(r => { const th = tiptext(p + " · 主分析第" + r.primary_round + "轮", ["底稿：" + r.genre_label, (raMetric === "v" ? "V：" : "D：") + f(valOf(r), decimals), "样本编号：" + r.id + (p === "DeepSeek" ? "（官网原始R" + r.round + "）" : ""), r.length_213_287 ? "汉字数：" + r.hanzi_total : "⚠ 超字数上限：" + r.hanzi_total + "字"]); out += '<circle tabindex="0" class="svg-dot" cx="' + sx(r.primary_round) + '" cy="' + sy(valOf(r)) + '" r="' + (r.length_213_287 ? 5.8 : 7.0) + '" fill="' + COLORS[p] + '" stroke="' + (r.length_213_287 ? "#fff" : "#d94b4b") + '" stroke-width="' + (r.length_213_287 ? 1.7 : 2.4) + '" data-tip="' + esc(th) + '"/>'; });
    });
    out += '<text x="' + (L + iw) + '" y="' + (T + 13) + '" text-anchor="end" class="svg-axis" style="fill:#ffb3b3">红圈：超287字上限（仍计入主分析）</text></svg>'; $("#raChart").innerHTML = out;
    $("#raLegend").innerHTML = P.map(p => '<span class="li"><span class="platform-dot" style="background:' + COLORS[p] + ';width:16px;height:4px;border-radius:2px;vertical-align:3px"></span>' + p + "</span>").join("");
    $("#raNote").textContent = (raMetric === "v" ? "V 越大表示该篇内部长短句差异越大。" : "D 是固定模板词命中/句，越高表示套话、连接词或程式化表达越集中。") + " 主分析每格4轮回传（DeepSeek取官网R2—R5，其余R1—R4）。轮间差异仅描述本批实际回传，不构成总体参数区间，也不存在通用“稳定/不稳定”阈值；豆包R4两篇超限、Kimi R4换号见报告4.1。";
    bindTips($("#rewrite"));
  }
  $("#raGenre").addEventListener("change", e => { raGenre = e.target.value; renderRA(); });
  $$("#raMetric button").forEach(b => b.addEventListener("click", () => { raMetric = b.dataset.m; $$("#raMetric button").forEach(x => x.classList.toggle("active", x === b)); renderRA(); }));

  // ---------- task group V-D scatter ----------
  let rwGroup = "全部";
  function rwMarker(group, x, y, color, opacity) {
    const a = opacity === undefined ? 1 : opacity, st = '#fff';
    if (group === "按要点写作G") return '<circle cx="' + x + '" cy="' + y + '" r="5.5" fill="' + color + '" stroke="' + st + '" stroke-width="1" opacity="' + a + '"/>';
    if (group === "轻度润色P") return '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="10" height="10" rx="1.2" fill="' + color + '" stroke="' + st + '" stroke-width="1" opacity="' + a + '"/>';
    if (group === "AI改写RA") return '<polygon points="' + x + "," + (y - 6.7) + " " + (x + 6.7) + "," + y + " " + x + "," + (y + 6.7) + " " + (x - 6.7) + "," + y + '" fill="' + color + '" stroke="' + st + '" stroke-width="1" opacity="' + a + '"/>';
    if (group === "本人改写RH") {
      let pts = []; for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 === 0 ? 7.2 : 3.3; pts.push((x + r * Math.cos(ang)).toFixed(1) + "," + (y + r * Math.sin(ang)).toFixed(1)); }
      return '<polygon points="' + pts.join(" ") + '" fill="' + color + '" stroke="#fff" stroke-width=".8" opacity="' + a + '"/>';
    }
    return '<path d="M' + (x - 6.5) + "," + y + "H" + (x + 6.5) + "M" + x + "," + (y - 6.5) + "V" + (y + 6.5) + '" fill="none" stroke="' + color + '" stroke-width="4.2" stroke-linecap="round" opacity="' + a + '"/>';
  }
  function rwLegendIcon(group) { return '<svg viewBox="0 0 20 18" width="20" height="18" aria-hidden="true">' + rwMarker(group, 10, 9, GCOLOR[group], 1) + "</svg>"; }
  function renderRW() {
    const historical = D.controls.filter(r => r.genre === "成长议论文" && r.group !== "AI改写RA" && Number.isFinite(r.v) && Number.isFinite(r.d));
 const extended = STAB_DATA.detail.filter(r => r.primary_include && r.genre === "R").map(r => ({ id: r.id, group: "AI改写RA", genre: r.genre_label, source: r.platform === "智谱清言" ? "智谱" : r.platform, round: r.primary_round, v: r.V, d: r.D22, s: null, q: null }));
    const rows = historical.concat(extended);
    const W = 880, H = 440, L = 74, R = 23, T = 20, B = 63, iw = W - L - R, ih = H - T - B;
    const sx = v => L + v / 360 * iw, sy = d => T + ih - d / .7 * ih;
    let out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="成长底稿任务组V-D分布散点图">';
    for (let v = 0; v <= 350; v += 50) out += '<line x1="' + sx(v) + '" y1="' + T + '" x2="' + sx(v) + '" y2="' + (T + ih) + '" class="svg-grid"/><text x="' + sx(v) + '" y="' + (T + ih + 23) + '" text-anchor="middle" class="svg-axis">' + v + "</text>";
    for (let k = 0; k <= 7; k++) { const d = k / 10; out += '<line x1="' + L + '" y1="' + sy(d) + '" x2="' + (L + iw) + '" y2="' + sy(d) + '" class="svg-grid"/><text x="' + (L - 12) + '" y="' + (sy(d) + 4) + '" text-anchor="end" class="svg-axis">' + d.toFixed(1) + "</text>"; }
    out += '<line x1="' + L + '" y1="' + (T + ih) + '" x2="' + (L + iw) + '" y2="' + (T + ih) + '" class="svg-zero"/><line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (T + ih) + '" class="svg-zero"/><text x="' + (L + iw / 2) + '" y="' + (H - 14) + '" text-anchor="middle" class="svg-axis" style="font-size:13px;font-weight:700;fill:#2a4d5e">句长方差 V（汉字数平方）</text><text x="17" y="' + (T + ih / 2) + '" text-anchor="middle" transform="rotate(-90 17 ' + (T + ih / 2) + ')" class="svg-axis" style="font-size:13px;font-weight:700;fill:#2a4d5e">模板密度 D（命中 / 句）</text>';
    rows.forEach(r => {
      const on = rwGroup === "全部" || rwGroup === r.group, a = on ? (r.group === "手写原稿H" || r.group === "本人改写RH" ? 1 : .88) : .09;
      const orderLabel = r.group === "AI改写RA" ? "轮次：第" + r.round + "轮" : "篇序：第" + r.round + "篇";
      const t = tiptext((GLABEL[r.group] || r.group) + " · " + r.source, ["句长方差 V：" + f(r.v, 2), "模板密度 D：" + f(r.d, 3), r.round ? orderLabel : "人工参照", "样本：" + r.id]);
      out += '<g tabindex="0" class="svg-dot" data-tip="' + esc(t) + '">' + rwMarker(r.group, sx(r.v), sy(r.d), GCOLOR[r.group] || "#777", a) + "</g>";
    });
    out += "</svg>"; $("#rwChart").innerHTML = out;
    const types = ["全部"].concat(GROUPS);
    $("#rwSwatches").innerHTML = types.map(g => { const c = g === "全部" ? "#264b5d" : GCOLOR[g]; const n = g === "全部" ? rows.length : rows.filter(r => r.group === g).length; return '<button type="button" class="swatch' + (rwGroup === g ? " active" : "") + '" data-g="' + g + '" style="--c:' + c + '">' + (g === "全部" ? "" : rwLegendIcon(g)) + esc(g === "全部" ? "全部" : GLABEL[g]) + " <span class=fade>n=" + n + "</span></button>"; }).join("");
    $$("#rwSwatches .swatch").forEach(b => b.addEventListener("click", () => { rwGroup = b.dataset.g; renderRW(); }));
    $("#rwLegend").innerHTML = GROUPS.map(g => '<span class="li">' + rwLegendIcon(g) + GLABEL[g] + "　n=" + rows.filter(r => r.group === g).length + "</span>").join("");
    bindTips($("#rewrite"));
  }
  renderRA(); renderRW();

  // ---------- classifier / threshold exploration ----------
  let threshold = 0.50;
  const PRED = D.predictions, MET = D.metrics;
  function currentMetrics(thr) {
    let TP = 0, FN = 0, FP = 0, TN = 0;
    PRED.forEach(r => { const pred = r.score >= thr ? 1 : 0; if (r.label === 1) { if (pred === 1) TP++; else FN++; } else { if (pred === 1) FP++; else TN++; } });
    const recall = safeDiv(TP, TP + FN), specificity = safeDiv(TN, TN + FP), precision = safeDiv(TP, TP + FP), accuracy = safeDiv(TP + TN, PRED.length);
    const balanced = (recall + specificity) / 2, f1 = safeDiv(2 * precision * recall, precision + recall);
    return { TP, FN, FP, TN, recall, specificity, precision, accuracy, balanced, f1, auc: MET.roc_auc_ai };
  }
  function renderClassifier() {
    const m = currentMetrics(threshold);
    $("#thresholdVal").textContent = threshold.toFixed(2);
    $("#threshold").value = threshold;
    const cards = [
 { v: pct(m.accuracy), n: "总体判对率", e: "Accuracy", d: "102篇里判对" + (m.TP + m.TN) + "篇", c: "#35d8c5" },
 { v: pct(m.recall), n: "AI文本检出率", e: "Recall / Sensitivity", d: "99篇AI文本中检出" + m.TP + "篇", c: "#65b9fa" },
 { v: pct(m.specificity), n: "人工侧识别率", e: "Specificity", d: "3篇人工侧中识别" + m.TN + "篇", c: "#ffb24a" },
 { v: pct(m.precision), n: "判为AI时准确率", e: "Precision", d: (m.TP + m.FP) + "篇被判AI，其中" + m.TP + "篇真是AI", c: "#ff7894" },
 { v: pct(m.balanced), n: "两类均衡准确率", e: "Balanced accuracy", d: "AI文本检出率与人工侧识别率的平均", c: "#a990ff" },
 { v: f(m.f1, 3), n: "AI文本F1", e: "F1-score", d: "兼顾判为AI时的准确率与AI文本检出率", c: "#3dd5b1" },
 { v: f(m.auc, 3), n: "ROC-AUC（排序能力）", e: "Area under ROC curve", d: "综合所有阈值的排序；0.5相当于乱猜", c: "#ffc266" }
    ];
    $("#metricCards").innerHTML = cards.map(c => '<div class="metric-card" style="--c:' + c.c + '"><div class="metric-val">' + c.v + '</div><div class="metric-name">' + c.n + '</div><div class="metric-en">' + c.e + '</div><div class="metric-desc">' + c.d + "</div></div>").join("");
    $("#matrix").innerHTML = '<tr><th></th><th>模型判为 AI 文本</th><th>模型判为人工侧</th><th>合计</th></tr><tr><td class="rowlab">真实：AI文本组</td><td class="ok">' + m.TP + '</td><td class="err">' + m.FN + '</td><td class="sum">' + (m.TP + m.FN) + '</td></tr><tr><td class="rowlab">真实：人工侧组</td><td class="err">' + m.FP + '</td><td class="ok">' + m.TN + '</td><td class="sum">' + (m.FP + m.TN) + '</td></tr><tr><td class="rowlab">合计</td><td class="sum">' + (m.TP + m.FP) + '</td><td class="sum">' + (m.FN + m.TN) + '</td><td class="sum">' + PRED.length + "</td></tr>";
    $("#matrixRead").textContent = "99篇AI文本：模型检出" + m.TP + "篇，漏判为人工侧" + m.FN + "篇；3篇人工侧：模型识别" + m.TN + "篇，误判为AI " + m.FP + "篇。合计102篇判对" + (m.TP + m.TN) + "篇。";
    // score strip
    const W = 640, H = 276, L = 128, R = 16, T = 22, B = 42, iw = W - L - R, ih = H - T - B;
    const sx = v => L + v * iw, laneAI = T + ih * .33, laneH = T + ih * .79;
    let out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="102篇样本文本被模型判为AI的分数分布">';
    const tx = sx(threshold);
 out += '<rect x="' + L + '" y="' + (T - 2) + '" width="' + (tx - L) + '" height="' + (ih + 2) + '" fill="#4a2c38" opacity=".72"/><rect x="' + tx + '" y="' + (T - 2) + '" width="' + (L + iw - tx) + '" height="' + (ih + 2) + '" fill="#123652" opacity=".76"/>';
 out += '<rect x="' + L + '" y="' + (T - 1) + '" width="' + iw + '" height="' + (laneAI + 24 - T) + '" rx="8" fill="#4ea3df" opacity=".055"/><rect x="' + L + '" y="' + (laneH - 24) + '" width="' + iw + '" height="' + (T + ih - laneH + 27) + '" rx="8" fill="#ffb24a" opacity=".065"/>';
 [0, .2, .4, .6, .8, 1].forEach(v => out += '<line x1="' + sx(v) + '" y1="' + T + '" x2="' + sx(v) + '" y2="' + (T + ih) + '" stroke="#2d465d" stroke-width="1"/><text x="' + sx(v) + '" y="' + (T + ih + 22) + '" text-anchor="middle" class="svg-axis">' + v.toFixed(1) + "</text>");
 out += '<text x="' + (L + iw / 2) + '" y="' + (H - 6) + '" text-anchor="middle" class="svg-axis" style="font-weight:700;fill:#a9c3da">模型输出的“判为 AI”概率分数</text>';
 out += '<text x="' + (L - 10) + '" y="' + (laneAI + 4) + '" text-anchor="end" class="svg-axis" style="font-weight:700;fill:#68bdf6">真实 AI 文本 · 99</text><text x="' + (L - 10) + '" y="' + (laneH + 4) + '" text-anchor="end" class="svg-axis" style="font-weight:700;fill:#ffc56e">真实 人工侧 · 3</text>';
    PRED.forEach((r, i) => {
 const isAI = r.label === 1, cy = (isAI ? laneAI : laneH) + Math.sin((i + 3) * 12.9898) * (isAI ? 18 : 12), cx = sx(r.score), wrong = (r.score >= threshold ? 1 : 0) !== r.label, col = isAI ? "#48a6eb" : "#ffb24a";
      const th = tiptext(r.id, ["真实标签：" + (isAI ? "AI文本" : "人工侧"), "任务/来源：" + r.group, "文风/底稿：" + r.genre, "V=" + f(r.v, 2) + "　D=" + f(r.d, 3), "判为AI的分数：" + r.score.toFixed(4), "当前阈值 " + threshold.toFixed(2) + " → " + (r.score >= threshold ? "判为AI文本" : "判为人工侧") + (wrong ? "（判错）" : "（判对）")]);
      out += '<circle tabindex="0" class="svg-dot" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (wrong ? 4 : 3.5) + '" fill="' + col + '" fill-opacity=".8" stroke="' + (wrong ? "#cb3d4a" : "#fff") + '" stroke-width="' + (wrong ? 1.8 : .8) + '" data-tip="' + esc(th) + '"/>';
    });
 out += '<line x1="' + tx + '" y1="' + (T - 5) + '" x2="' + tx + '" y2="' + (T + ih + 5) + '" stroke="#d7ecf9" stroke-width="1.8" stroke-dasharray="5 4"/><rect x="' + Math.min(Math.max(tx - 45, L), L + iw - 92) + '" y="' + (T - 16) + '" width="94" height="22" rx="6" fill="#173a57" stroke="#4b83a6"/><text x="' + Math.min(Math.max(tx, L + 48), L + iw - 48) + '" y="' + T + '" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="700">阈值 ' + threshold.toFixed(2) + "</text></svg>";
    $("#scoreChart").innerHTML = out;
 $("#scoreLegend").innerHTML = '<span class="li"><span class="platform-dot" style="background:#48a6eb"></span>真实 AI 文本</span><span class="li"><span class="platform-dot" style="background:#ffb24a"></span>真实 人工侧</span><span class="li"><svg width="15" height="15" viewBox="0 0 15 15"><circle cx="7.5" cy="7.5" r="4" fill="#8aa7b9" stroke="#ff708f" stroke-width="1.8"/></svg>当前阈值下判错的样本（红圈）</span><span class="li">浅色竖线 = 当前阈值</span>';
    bindTips($("#classifier"));
  }
  $("#threshold").addEventListener("input", e => { threshold = Number(e.target.value); renderClassifier(); });
  $("#thresholdReset").addEventListener("click", () => { threshold = 0.50; renderClassifier(); });
  renderClassifier();

  // initial hash view, useful for direct links and review screenshots
  showView(location.hash.slice(1) || "overview", false);
})();
