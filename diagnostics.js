/* 扩展实验04 · 特征消融与标点反事实。
   数据只来自冻结的102条训练标签、既有的 V+D 参数和同一30篇公版名家原文；
   面板只做探索性诊断，不据外部结果改选特征、改阈值或改写主模型。 */
(function () {
  "use strict";
  const Q = window.DIAGNOSTICS_DATA;
  if (!Q) return;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const pct = (x, d = 2) => (100 * x).toFixed(d) + "%";
  const f = (x, d = 2) => Number(x).toLocaleString("zh-CN", { minimumFractionDigits: d, maximumFractionDigits: d });
  const signed = (x, d = 2) => (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(x).toFixed(d);
  const modelOrder = ["V-only", "D-only", "V+D"];
  const MLABEL = {
    "V-only": { name: "仅 V", hint: "只看句长方差" },
    "D-only": { name: "仅 D", hint: "只看模板密度" },
    "V+D": { name: "V + D（原冻结）", hint: "主口径，不改选" }
  };
  const MODELS = Q.models;
  const VAR = Q.variants;
  const BASE = VAR[0];
  const baseById = {};
  BASE.rows.forEach((r, i) => { baseById[r.id] = Object.assign({ rank: i + 1 }, r); });
  let activeModel = "V+D";
  let activeVar = 0;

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
      el.addEventListener("focus", () => {
        tip.innerHTML = el.dataset.tip; tip.style.display = "block";
        const rr = el.getBoundingClientRect();
        tip.style.left = Math.min(window.innerWidth - tip.getBoundingClientRect().width - 12, rr.left) + "px";
        tip.style.top = Math.max(8, rr.top - tip.getBoundingClientRect().height - 10) + "px";
      });
      el.addEventListener("blur", () => { tip.style.display = "none"; });
    });
  }

  // ---------- 1) 特征消融 ----------
  $("#diagModels").innerHTML = modelOrder.map(id => {
    const m = MODELS[id], ex = m.external_false_positive_stress;
    return '<button type="button" class="segbtn" data-model="' + id + '"><b>' + esc(MLABEL[id].name) + '</b><small>' +
      esc(MLABEL[id].hint) + ' · 外部误报 ' + ex.flagged + '/' + ex.n + '（' + pct(ex.rate, 1) + '）</small></button>';
  }).join("");
  $$("#diagModels .segbtn").forEach(b => b.addEventListener("click", () => { activeModel = b.dataset.model; renderModel(); }));

  function renderModel() {
    const id = activeModel, m = MODELS[id], lo = m.internal_loo, ex = m.external_false_positive_stress;
    $$("#diagModels .segbtn").forEach(b => b.classList.toggle("active", b.dataset.model === id));
    const cells = [
      ["内部准确率", pct(lo.accuracy, 2), ""],
      ["平衡准确率", pct(lo.balanced_accuracy, 2), ""],
      ["AI 召回率", pct(lo.recall_ai, 2), lo.recall_ai < 0.5 ? "hot" : ""],
      ["人工侧特异度", pct(lo.specificity_human_side, 2), ""],
      ["AI 精确率", pct(lo.precision_ai, 2), ""],
      ["F1（AI 正类）", f(lo.f1_ai, 3), ""],
      ["内部 ROC-AUC", f(lo.roc_auc_ai, 3), lo.roc_auc_ai < 0.5 ? "hot" : "good"],
      ["外部 30 篇误报率", pct(ex.rate, 2), ex.rate >= 0.7666667 ? "hot" : "warn"]
    ];
    $("#diagModelMetrics").innerHTML = cells.map(c => '<div class="diag-mcell ' + c[2] + '"><span>' + c[0] + '</span><b>' + c[1] + '</b></div>').join("");
    const zm = m.fullfit_scaler_mean.map((x, i) => 'z' + m.features[i] + ' = (' + m.features[i] + ' − ' + f(x, 4) + ') / ' + f(m.fullfit_scaler_scale[i], 4));
    let lin = f(m.fullfit_intercept, 6);
    m.fullfit_coef.forEach((c, i) => { lin += (c >= 0 ? ' + ' : ' − ') + f(Math.abs(c), 6) + '·z' + m.features[i]; });
    const codes = zm.concat(['logit(p) = ' + lin, 'p ≥ 0.50 → 判为 AI；阈值不随模型对照改变']);
    $("#diagModelFormula").innerHTML = codes.map(c => '<code>' + esc(c) + '</code>').join("");
    $("#diagModelCm").innerHTML = '<span>内部留一混淆矩阵：</span><code>TN=' + lo.TN + '</code><code>FP=' + lo.FP + '</code><code>FN=' + lo.FN + '</code><code>TP=' + lo.TP + '</code><span>全量重拟合训练准确率 </span><code>' + pct(m.fullfit_training_fit_accuracy, 2) + '</code>';
    const narrative = {
      "V-only": "<strong>仅 V：</strong>汇总准确率、AI 召回率、人工侧特异度与 V+D 相同（均判对 63/102，但逐篇有 6/102 硬判不同，错误数相抵），内部 AUC 反而更高（0.791）。然而外部误报 <strong>25/30（83.33%）</strong>，比 V+D 还多错 E03、E04 两篇。内部排序更高并不等于外部更可用，不能据此改选模型。",
      "D-only": "<strong>仅 D：</strong>内部 AI 召回率只有 <strong>42.42%</strong>，漏掉 57 篇 AI；AUC=0.451 低于随机排序。外部误报 4/30（13.33%）的“低”主要来自它很少把文本判为 AI，而不是更懂人类文风。若因外部结果改用仅 D 并只报 13.33%，就是把压力集同时用于选模型和评估，属于选择性报告。",
      "V+D": "<strong>V + D（主口径）：</strong>唯一预先分析的联合冻结模型，标准化权重为 V≈2.369、D≈0.237，V 约为 D 的 10 倍。外部 30 篇中 23 篇被误报（76.67%，Wilson 95% CI 59.07%—88.21%）。V-only 与 D-only 都只是看完外部结果后的探索性分解，不替换主结果、不重训、不改阈值。"
    };
    $("#diagModelNarrative").innerHTML = narrative[id];
    $$("#diagCompare tbody tr").forEach(tr => tr.classList.toggle("rowactive", tr.dataset.model === id));
  }
  $("#diagCompare tbody").innerHTML = modelOrder.map(id => {
    const m = MODELS[id], lo = m.internal_loo, ex = m.external_false_positive_stress;
    return '<tr data-model="' + id + '"><td>' + esc(MLABEL[id].name) + '</td><td>' + pct(lo.accuracy, 2) + '</td><td>' + pct(lo.recall_ai, 2) + '</td><td>' + pct(lo.specificity_human_side, 2) + '</td><td>' + f(lo.roc_auc_ai, 3) + '</td><td>' + ex.flagged + '/' + ex.n + ' · ' + pct(ex.rate, 1) + '</td></tr>';
  }).join("");
  renderModel();

  // ---------- 2) 标点反事实 ----------
  $("#diagVariants").innerHTML = VAR.map((v, i) => '<button type="button" class="segbtn' + (i === 1 ? ' alert' : '') + '" data-variant="' + i + '"><b>' + esc(v.name) + '</b><small>' + (i === 0 ? '冻结基线 · ' : '') + v.flagged + '/' + v.total + ' 误报 · ' + pct(v.rate, i === 0 ? 2 : 1) + '</small></button>').join("");
  $$("#diagVariants .segbtn").forEach(b => b.addEventListener("click", () => { activeVar = Number(b.dataset.variant); renderVariant(); }));

  function renderVariant() {
    const v = VAR[activeVar];
    $$("#diagVariants .segbtn").forEach(b => b.classList.toggle("active", Number(b.dataset.variant) === activeVar));
    $("#diagRule").innerHTML = activeVar === 0 ? '原始冻结结果' : esc(v.rule) + '　' + esc(v.kind);
    $("#diagReplaced").textContent = v.changed.toLocaleString("zh-CN");
    $("#diagAffected").textContent = v.affected;
    $("#diagPunctMetrics").innerHTML =
      '<div class="metric-card" style="--c:#ff708f"><div class="metric-val hot">' + v.flagged + '<small style="font-size:15px;color:#8fa8be"> / ' + v.total + '</small></div><div class="metric-name">被误判为 AI（误报）</div><div class="metric-desc">误报率 <strong>' + pct(v.rate, 2) + '</strong>；Wilson 95% CI ' + pct(v.low, 2) + '—' + pct(v.high, 2) + '。</div></div>' +
      '<div class="metric-card" style="--c:#67b7ff"><div class="metric-val">' + f(v.medV, 2) + '</div><div class="metric-name">句长方差 V 中位数</div><div class="metric-desc">' + (activeVar === 0 ? '原始冻结基线。' : '较原始 ' + f(BASE.medV, 2) + ' → ' + f(v.medV, 2) + '（' + signed(v.medV - BASE.medV, 2) + '）。') + '</div></div>' +
      '<div class="metric-card" style="--c:#39d9c8"><div class="metric-val">' + f(v.medn, 1) + '</div><div class="metric-name">句数中位数</div><div class="metric-desc">' + (activeVar === 0 ? '原始冻结基线。' : '较原始 ' + f(BASE.medn, 1) + ' → ' + f(v.medn, 1) + '（' + signed(v.medn - BASE.medn, 1) + '）。') + '</div></div>' +
      '<div class="metric-card" style="--c:#a48df5"><div class="metric-val">' + f(v.medp, 4) + '</div><div class="metric-name">冻结 AI 概率中位数</div><div class="metric-desc">均值 ' + f(v.meanp, 4) + '；最小 ' + f(v.minp, 4) + '，最大 ' + f(v.maxp, 4) + '。</div></div>';

    const live = $("#diagPunctLive");
    live.className = "callout " + (activeVar === 1 || activeVar === 0 ? "red" : "teal");
    let text;
    if (activeVar === 0) {
      text = "<strong>原始冻结基线：</strong>同一 V+D 模型对30篇公版名家纯人工原文误报 <strong>23/30（76.67%）</strong>，中位 AI 概率0.8646。下面只更换正文原有的全角标点，汉字、词语、语序、段落与冻结模型完全不变。";
    } else if (activeVar === 1) {
      text = "<strong>主反事实：</strong>只把 <strong>" + v.changed + " 处分号换成逗号</strong>（涉及" + v.affected + "篇），误报由23/30升至 <strong>28/30（93.33%）</strong>；原23例误报无一解除，新增 <strong>" + v.new + "</strong>。中位句数38→32，中位V 203.19→311.94，中位AI概率0.8646→0.9764。汉字未增删，变化来自分句边界与句长方差。";
    } else if (activeVar === 2) {
      text = "<strong>等价性检查：</strong>把 <strong>" + v.changed + " 处分号升级为句号</strong>（涉及" + v.affected + "篇）。原始正则把「；」与「。」都当句界，因此30篇的句数、V、D、AI概率与误报标记逐篇<strong>完全一致</strong>，仍为23/30。它支持实现的一致性，也反证主反事实的变化不是随机漂移。";
    } else {
      text = "<strong>探索性反向压力：</strong>把全部 <strong>" + v.changed.toLocaleString("zh-CN") + " 处逗号换成句号</strong>，句数中位120.5、V中位18.49、AI概率中位0.1841，误报 <strong>0/30</strong>、原23例全部解除。但这种碎片化不是自然编辑，不能当作写作建议、规避方法或模型“通过检验”；它只说明分数对句界定义高度敏感。";
    }
    live.innerHTML = text;

    // 保持原始概率排名，当前情形只改变每篇的概率位置和误报状态。
    const ordered = v.rows.slice().sort((a, b) => baseById[a.id].rank - baseById[b.id].rank);
    let nNew = 0, nCleared = 0;
    $("#diagRows").innerHTML = ordered.map(r => {
      const b = baseById[r.id];
      const flag = r.flag === 1;
      const isNew = !b.flag && flag, isCleared = b.flag && !flag;
      if (isNew) nNew += 1; if (isCleared) nCleared += 1;
      const p = Math.max(0, Math.min(100, r.p * 100));
      const tag = isNew ? "新增误报" : isCleared ? "解除误报" : (flag ? "误报" : "未误报");
      const tip = "<b>" + esc(r.id + " · " + r.author + "《" + r.title + "》") + "</b><br>" +
        "情形：" + esc(v.name) + "（" + esc(v.rule) + "）<br>" +
        "汉字 " + r.hanzi + "；句数 " + f(r.n, 0) + "；V=" + f(r.V, 2) + "；D=" + f(r.D, 4) + "；22词命中 " + r.hits + " 次<br>" +
        "当前冻结模型 AI 概率 = " + r.p.toFixed(6) + " → " + (flag ? "被标为AI（误报）" : "未被标为AI") + "<br>" +
        "原始概率 = " + b.p.toFixed(6) + "；变化 " + signed(r.p - b.p, 6) + "；判定变化：" + esc(tag);
      return '<div class="ext-row ' + (flag ? "flag" : "clear") + '" data-id="' + esc(r.id) + '" data-tip="' + esc(tip) + '" tabindex="0">' +
        '<span class="ext-rank">' + String(b.rank).padStart(2, "0") + '</span>' +
        '<span class="ext-work"><b>' + esc(r.author) + '</b><small>《' + esc(r.title) + '》</small></span>' +
        '<span class="ext-track" aria-label="当前AI概率 ' + r.p.toFixed(4) + '"><span class="ext-cut" style="left:50%"></span><span class="ext-fill" style="width:' + p.toFixed(4) + '%"></span></span>' +
        '<span class="ext-score">' + r.p.toFixed(3) + '</span>' +
        '<span class="ext-tag ' + (flag ? "flag" : "clear") + '">' + tag + '</span></div>';
    }).join("");
    bindTip($("#diagRows"));
    $("#diagRowsNote").innerHTML = '<span>对照原始：新增误报 <b>' + nNew + '</b> 篇</span><span>解除原误报 <b>' + nCleared + '</b> 篇</span><span>其余判定不变 <b>' + (30 - nNew - nCleared) + '</b> 篇</span><span>行序沿用原始概率排名，圆点/条形为当前概率；金色虚线为固定阈值0.50。</span>';
    $("#diagDeltaTags").innerHTML = activeVar === 1
      ? '新增误报：<span class="diag-pill">E03 胡适</span><span class="diag-pill">E04 朱自清</span><span class="diag-pill">E12 胡适</span><span class="diag-pill">E13 朱自清</span><span class="diag-pill">E17 许地山</span>'
      : activeVar === 3
        ? '<span class="diag-pill teal">原23例误报全部解除</span><span class="diag-pill teal">原7例未被误报仍保留</span><span class="diag-pill teal">0/30 · 极端碎片化对照</span>'
        : activeVar === 2 ? '<span class="diag-pill teal">逐篇一致：句数 / V / D / AI概率 / 误报标记均不变</span>' : '';
  }
  renderVariant();
})();
