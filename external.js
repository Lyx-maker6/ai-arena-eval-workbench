/* Public-domain authors · external false-positive stress view.
   Reads only the frozen scoring table exported to window.EXTERNAL_DATA.
   The paper's confirmatory summary is fixed at threshold 0.50; the slider is a
   descriptive "what if scores were cut here" view, never a post-hoc recalibration. */
(function () {
  "use strict";
  const X = window.EXTERNAL_DATA;
  if (!X) return;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const N = X.meta.n_external;
  const base = X.meta.decision_threshold;
  let threshold = base;
  let filter = "all";
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const pct = (x, d = 2) => (100 * x).toFixed(d) + "%";
  const isFlag = r => r.prob >= threshold;

  function bindTip(root) {
    const tip = $("#tip");
    if (!tip) return;
    root.querySelectorAll("[data-tip]").forEach(el => {
      const move = ev => {
        tip.style.display = "block";
        const rr = tip.getBoundingClientRect();
        let x = ev.clientX + 16, y = ev.clientY + 15;
        if (x + rr.width > window.innerWidth - 10) x = ev.clientX - rr.width - 14;
        if (y + rr.height > window.innerHeight - 10) y = ev.clientY - rr.height - 14;
        tip.style.left = Math.max(8, x) + "px"; tip.style.top = Math.max(8, y) + "px";
      };
      el.addEventListener("mouseenter", ev => { tip.innerHTML = el.dataset.tip; move(ev); });
      el.addEventListener("mousemove", move);
      el.addEventListener("mouseleave", () => { tip.style.display = "none"; });
    });
  }

  function renderRows(flagged) {
    const visible = X.rows.filter(r => filter === "all" || (filter === "flag" && isFlag(r)) || (filter === "clear" && !isFlag(r)));
    const host = $("#extRows");
    if (!visible.length) { host.innerHTML = '<div class="ext-empty">当前筛选下没有文本。</div>'; return; }
    host.innerHTML = visible.map(r => {
      const f = isFlag(r);
      const p = Math.max(0, Math.min(100, r.prob * 100));
      const tip = "<b>" + esc(r.id + " · " + r.author + "《" + r.title + "》") + "</b><br>" +
        "规范化正文 " + r.hanzi + " 汉字 / " + r.nSent + " 句<br>" +
        "句长方差 V = " + r.V.toFixed(2) + "；模板密度 D = " + r.D.toFixed(4) + "（22词命中 " + r.hits + " 次）<br>" +
        "冻结逻辑回归 AI 概率 = " + r.prob.toFixed(6) + "<br>" +
        "当前阈值 " + threshold.toFixed(2) + " → " + (f ? "被标为 AI（误报）" : "未被标为 AI（未误报）");
      return '<div class="ext-row ' + (f ? "flag" : "clear") + '" data-id="' + esc(r.id) + '" data-tip="' + esc(tip) + '" tabindex="0">' +
        '<span class="ext-rank">' + String(r.rank).padStart(2, "0") + '</span>' +
        '<span class="ext-work"><b>' + esc(r.author) + '</b><small>《' + esc(r.title) + '》</small></span>' +
        '<span class="ext-track" aria-label="AI概率 ' + r.prob.toFixed(4) + '">' +
          '<span class="ext-cut" style="left:' + (threshold * 100).toFixed(2) + '%"></span>' +
          '<span class="ext-fill" style="width:' + p.toFixed(4) + '%"></span>' +
        '</span>' +
        '<span class="ext-score">' + r.prob.toFixed(3) + '</span>' +
        '<span class="ext-tag ' + (f ? "flag" : "clear") + '">' + (f ? "误报" : "未误报") + '</span>' +
      '</div>';
    }).join("");
    bindTip(host);
  }

  function renderMetrics(flagged) {
    const correct = N - flagged;
    const rate = flagged / N;
    $("#extMetrics").innerHTML =
      '<div class="metric-card" style="--c:#38d8c5"><div class="metric-val">' + threshold.toFixed(2) + '</div><div class="metric-name">当前判别阈值</div><div class="metric-desc">报告冻结值 ' + base.toFixed(2) + '；滑块仅作描述性敏感分析，不是重新校准。</div></div>' +
      '<div class="metric-card" style="--c:#ffbd68"><div class="metric-val">' + flagged + '<small style="font-size:15px;color:#8fa8be"> / ' + N + '</small></div><div class="metric-name">当前被标为 AI（误报）</div><div class="metric-desc">这些全是公版名家纯人工原文；当前分数 ≥ ' + threshold.toFixed(2) + '。</div></div>' +
      '<div class="metric-card" style="--c:#39d9c8"><div class="metric-val">' + correct + '<small style="font-size:15px;color:#8fa8be"> / ' + N + '</small></div><div class="metric-name">当前未被误报</div><div class="metric-desc">分数低于当前阈值；只表示本压力集内未触发高分规则。</div></div>' +
      '<div class="metric-card" style="--c:#ff708f"><div class="metric-val hot">' + pct(rate, 1) + '</div><div class="metric-name">当前标记率</div><div class="metric-desc">' + flagged + '/' + N + '；论文与总表只报告冻结阈值 ' + base.toFixed(2) + ' 的 76.67%。</div></div>';
  }

  function render() {
    const flaggedRows = X.rows.filter(r => r.prob >= threshold);
    const flagged = flaggedRows.length;
    $("#extVal").textContent = threshold.toFixed(2);
    $("#extFlagCount").textContent = flagged;
    $("#extClearCount").textContent = N - flagged;
    renderMetrics(flagged);
    renderRows(flagged);
    $$("#extFilter button").forEach(b => b.classList.toggle("active", b.dataset.extfilter === filter));
    const minP = Math.min(...X.rows.map(r => r.prob)), maxP = Math.max(...X.rows.map(r => r.prob));
    $("#extLiveText").textContent = "当前阈值 " + threshold.toFixed(2) + "：标记 " + flagged + "/" + N + "（" + pct(flagged / N, 1) + "）；仍是同一组30篇公版名家原文，不是新模型或新校准。";
  }

  $("#extThreshold").value = base.toFixed(2);
  $("#extThreshold").addEventListener("input", e => { threshold = Math.round(Number(e.target.value) * 100) / 100; render(); });
  $("#extReset").addEventListener("click", () => { threshold = base; $("#extThreshold").value = base.toFixed(2); filter = "all"; render(); });
  $$("#extFilter button").forEach(b => b.addEventListener("click", () => { filter = b.dataset.extfilter; render(); }));
  $("#extAllCount").textContent = N;

  $("#extAuthors").innerHTML = '<table class="data"><thead><tr><th>作者</th><th>送检</th><th>误报</th><th>组内误报率</th><th>AI 概率中位数</th></tr></thead><tbody>' +
    X.authors.map(a => '<tr><td>' + esc(a.author) + '</td><td>' + a.n + '</td><td' + (a.flagged === 0 ? ' class="zero"' : '') + '>' + a.flagged + '</td><td>' + pct(a.rate, 1) + '<span class="ext-mini-bar"><i style="width:' + (a.rate * 100).toFixed(0) + '%;background:' + (a.flagged === 0 ? '#38d8c5' : '#ff708f') + '"></i></span></td><td>' + a.median.toFixed(3) + '</td></tr>').join("") + '</tbody></table>';

  $("#extBands").innerHTML = X.bands.map(b => '<div class="ext-band"><span class="name">' + esc(b.label) + '</span><span class="bar"><i style="width:' + (b.rate * 100).toFixed(1) + '%;' + (b.rate < 0.7 ? 'background:linear-gradient(90deg,#9f6b38,#ffbd68);' : '') + '"></i></span><span class="figure"><b>' + b.flagged + '/' + b.n + '</b> · ' + pct(b.rate, 1) + '</span></div>').join("");

  $("#extSens").innerHTML = X.thresholds.map(t => '<div class="sc' + (Math.abs(t.threshold - base) < 1e-9 ? ' frozen' : '') + (t.rate < 0.5 ? ' low' : '') + '" title="仅移动分数阈值；模型、特征和外部30篇原文均未改。冻结报告值为0.50。"><span class="t">' + t.threshold.toFixed(2) + '</span><span class="n">' + t.flagged + '/30</span><span class="r">' + pct(t.rate, 1) + ' 误报</span></div>').join("");

  render();
})();
