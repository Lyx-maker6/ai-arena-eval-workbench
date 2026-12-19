/* AI ARENA · 扩展实验05 决策稳健性审计
   数据均来自 10_扩展实验/05_决策代价与稳健性审计/结果；此脚本只读、不访问网络。 */
(function () {
  "use strict";
  const D = window.ROBUSTNESS_DATA;
  if (!D) return;
  const $ = id => document.getElementById(id);
  const fx = (x, n = 2) => Number(x).toFixed(n);
  const pct = (x, n = 1) => (100 * x).toFixed(n) + "%";
  const sgn = (x, n = 4) => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(n);

  // ── ① 阈值代价：同一条分数，只换工作点 ─────────────────────────────
  const T = D.threshold;
  const primaryIndex = T.findIndex(r => r["是否原冻结主口径"] === true);
  const tSlider = $("rbThresholdSlider");
  const thresholdTableRows = () => Array.from(document.querySelectorAll("#rbTBody tr"));
  tSlider.max = T.length - 1;
  tSlider.value = primaryIndex;

  function renderThreshold(i) {
    const r = T[i];
    const t = r["阈值"];
    tSlider.value = i;
    $("rbTSliderValue").textContent = fx(t, 2);
    $("rbTState").textContent = r["是否原冻结主口径"] ? "原冻结主口径" : (t > D.meta.primary ? "试探性收紧 · 未回调" : "试探性放宽 · 未回调");
    $("rbTRecall").textContent = pct(r["内部AI召回率"]);
    $("rbTRecallCount").textContent = r["内部AI检出数"] + "/" + r["内部AI总数"] + " 检出 · 漏检" + r["内部AI漏检数"] + "篇";
    $("rbTExtern").textContent = r["外部被误报篇数"] + " / " + r["外部总篇数"];
    $("rbTExternRate").textContent = pct(r["外部误报率"]);
    $("rbTFN").textContent = r["内部AI漏检数"] + " 篇 AI 漏检";
    $("rbTSpec").textContent = r["内部人工侧正确拒绝数"] + "/" + r["内部人工侧总数"] + " · " + pct(r["内部人工侧特异度"]);
    $("rbTBalance").textContent = pct(r["内部平衡准确率"]);
    $("rbTPrecision").textContent = pct(r["内部AI精确率"]);
    $("rbTF1").textContent = fx(r["内部AI_F1"], 3);
    $("rbTRecallBar").style.width = (100 * r["内部AI召回率"]).toFixed(2) + "%";
    $("rbTSpecBar").style.width = (100 * r["内部人工侧特异度"]).toFixed(2) + "%";
    $("rbTBalanceBar").style.width = (100 * r["内部平衡准确率"]).toFixed(2) + "%";
    $("rbTExternBar").style.width = (100 * r["外部误报率"]).toFixed(2) + "%";
    $("rbTRecallBarText").textContent = pct(r["内部AI召回率"]);
    $("rbTSpecBarText").textContent = pct(r["内部人工侧特异度"]);
    $("rbTBalanceBarText").textContent = pct(r["内部平衡准确率"]);
    $("rbTExternBarText").textContent = pct(r["外部误报率"]);
    $("rbTExternClear").textContent = r["外部未被误报篇数"] + "/30 未被误报";
    let note;
    if (r["是否原冻结主口径"]) {
      note = "原冻结口径 <strong>0.50</strong>：内部 AI 召回 <strong>61.6%</strong>（61/99，漏检38篇），人工侧特异度66.7%（2/3），平衡准确率64.1%；外部名家仍被误报 <strong>23/30（76.7%）</strong>。这是主报告唯一正式口径。";
    } else if (t > D.meta.primary) {
      note = "收紧到 <strong>" + fx(t, 2) + "</strong>：外部误报降到 <strong>" + r["外部被误报篇数"] + "/30（" + pct(r["外部误报率"]) + "）</strong>，但内部 AI 召回降到 <strong>" + pct(r["内部AI召回率"]) + "</strong>（" + r["内部AI检出数"] + "/99），漏检由38篇增至 <strong>" + r["内部AI漏检数"] + "</strong> 篇。人工侧特异度是" + pct(r["内部人工侧特异度"]) + "；更保守是把错误从误报换到漏检，不是修复模型。";
    } else {
      note = "放宽到 <strong>" + fx(t, 2) + "</strong>：内部 AI 召回升至 <strong>" + pct(r["内部AI召回率"]) + "</strong>（" + r["内部AI检出数"] + "/99），但人工侧特异度仅 <strong>" + pct(r["内部人工侧特异度"]) + "</strong>（" + r["内部人工侧正确拒绝数"] + "/3），平衡准确率" + pct(r["内部平衡准确率"]) + "；外部误报为 <strong>" + r["外部被误报篇数"] + "/30（" + pct(r["外部误报率"]) + "）</strong>。放宽同样不是修复。";
    }
    $("rbTNarrative").innerHTML = note;
    thresholdTableRows().forEach((tr, j) => tr.classList.toggle("rb-on", j === i));
  }
  $("rbTBody").innerHTML = T.slice(9).map((r, k) => {
    const i = k + 9, t = r["阈值"];
    return '<tr data-i="' + i + '" class="' + (r["是否原冻结主口径"] ? "rb-frozen" : "") + '" tabindex="0">' +
      '<td>' + fx(t, 2) + '</td><td>' + r["内部AI检出数"] + '/99</td><td class="' + (r["内部AI召回率"] >= .6 ? "good" : "warn") + '">' + pct(r["内部AI召回率"]) + '</td><td>' + r["内部AI漏检数"] + '</td><td>' + r["内部人工侧正确拒绝数"] + '/3 · ' + pct(r["内部人工侧特异度"]) + '</td><td>' + pct(r["内部平衡准确率"]) + '</td><td class="' + (r["外部误报率"] >= .9 ? "bad" : r["外部误报率"] >= .5 ? "warn" : "good") + '"><b>' + r["外部被误报篇数"] + '/30</b> · ' + pct(r["外部误报率"]) + '</td></tr>';
  }).join("");
  tSlider.addEventListener("input", () => renderThreshold(Number(tSlider.value)));
  thresholdTableRows().forEach(tr => {
    tr.addEventListener("click", () => renderThreshold(Number(tr.dataset.i)));
    tr.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); renderThreshold(Number(tr.dataset.i)); } });
  });
  renderThreshold(primaryIndex);

  // ── ② 简单基线：同训练标签、同留一、同阈值、同外部 ───────────────
  const B = D.baselines;
  const P = D.baseline_parameters;
  const baseNotes = {
    "仅总字数 L": "仅总字数 L：外部30/30全部被标为AI，内部只召回10.1%的AI（漏掉89篇）；内部AUC=0.384，低于固定学习方向的随机线0.5。它不能当解释V的可靠替身。",
    "仅句数 N": "仅句数 N：外部同样30/30全部误报，内部只召回11.1%、AUC=0.256。只数多少句，连内部AI排序方向都接近反向。",
    "仅平均句长 M": "仅平均句长 M：AUC=0.519仅略高于随机，外部误报8/30（26.7%，内部召回58.6%）；比纯字数略好，但仍明显弱于V。",
    "仅 D（模板密度）": "仅 D（模板密度）：AUC=0.451、AI召回42.4%（漏掉57/99），外部误报4/30只是大量放过AI换来的，不能包装成更安全的检测器。",
    "仅 V（句长方差）": "仅 V（句长方差）：AUC=0.791是六模型最高，与V+D的内部汇总指标相同但逐篇有6/102硬判不同；外部误报却达25/30（83.3%），比V+D多E03、E04两篇。高AUC不等于外部稳健。",
    "V + D（原冻结）": "V+D 原冻结：唯一预先分析的主模型。内部AUC=0.737，外部误报23/30（76.7%）；V标准化系数约2.369、D约0.237，V主导但两者仍不足以支撑外部稳健。",
    "V + L（增量对照）": "在仅V上追加总字数L：内部汇总指标与仅V完全一致，外部仍25/30；全量标准化系数 L=−0.0127，几乎为零。",
    "V + D + L（增量对照）": "在V+D上追加总字数L：汇总与V+D一致，外部23/30；L标准化系数仅+0.0151（V约2.367、D约0.237），同样没有实质增量。"
  };
  let baseIndex = B.findIndex(x => x["模型"] === "V + D（原冻结）");
  const baseRows = () => Array.from(document.querySelectorAll("#rbBaselineRows .rb-baseline-row"));
  function renderBaseline(i) {
    baseIndex = i;
    const r = B[i], nm = r["模型"], pm = P[nm] || {};
    baseRows().forEach((b, j) => {
      b.classList.toggle("on", j === i);
      b.setAttribute("aria-pressed", j === i ? "true" : "false");
    });
    $("rbBaseDetail").innerHTML = '<div class="rb-model-card"><div class="name">' + nm + '<small>特征列：' + (r["特征列"] || "—") + '　·　' + (r["特征说明"] || "") + '</small></div><div class="coef">标准化系数：' + (pm.standardized_coef || []).map((c, j) => (pm.features[j] || "") + ' ' + sgn(c)).join("　·　") + '　｜　截距 ' + sgn(pm.intercept || 0) + '</div><p>' + (baseNotes[nm] || "") + '</p></div>' +
      '<div class="rb-metrics"><div class="mc"><span>内部留一 ROC-AUC</span><b>' + fx(r["内部留一_AUC"], 3) + '</b></div><div class="mc"><span>内部 AI 召回率</span><b>' + pct(r["内部留一_AI召回率"]) + '</b></div><div class="mc"><span>内部人工侧特异度</span><b>' + pct(r["内部留一_人工侧特异度"]) + '</b></div><div class="mc bad"><span>外部名家误报 · ' + pct(r["外部误报率"]) + '</span><b>' + r["外部误报数"] + '/30</b></div></div>';
  }
  $("rbBaselineRows").innerHTML = B.map((r, i) => {
    const nm = r["模型"], main = nm === "V + D（原冻结）", aux = nm.indexOf("增量") >= 0, tag = main ? "主模型" : aux ? "增量" : "对照", cls = main ? "is-main" : aux ? "is-aux" : "";
    return '<button type="button" class="rb-baseline-row ' + cls + '" data-i="' + i + '" aria-pressed="false"><span class="mname">' + nm + '<span class="tag">' + tag + '</span></span><span class="rb-bar" title="内部留一 AUC"><i style="display:block;width:' + (100 * r["内部留一_AUC"]).toFixed(2) + '%"></i></span><span class="v">AUC ' + fx(r["内部留一_AUC"], 3) + '</span><span class="rb-bar ext" title="外部误报率"><i style="display:block;width:' + (100 * r["外部误报率"]).toFixed(2) + '%"></i></span><span class="v">外误报 ' + r["外部误报数"] + '/30 · ' + pct(r["外部误报率"]) + '</span></button>';
  }).join("");
  baseRows().forEach(b => b.addEventListener("click", () => renderBaseline(Number(b.dataset.i))));
  renderBaseline(baseIndex);

  // ── ③ 标点剂量：21档 × 2,000次随机嵌套替换 ─────────────────────────
  const Z = D.dose;
  const dSlider = $("rbDoseSlider");
  let doseIndex = 10; // k = 72, the near-half example used in the brief
  dSlider.max = Z.length - 1;
  const NS = "http://www.w3.org/2000/svg";
  function rgba(hex, a) {
    const v = hex.replace("#", "");
    return "rgba(" + parseInt(v.slice(0, 2), 16) + "," + parseInt(v.slice(2, 4), 16) + "," + parseInt(v.slice(4, 6), 16) + "," + a + ")";
  }
  function chartSVG(values, lows, highs, o) {
    const W = 900, H = 292, L = 58, R = 24, T = 24, B = 43;
    const x = i => L + i * (W - L - R) / (values.length - 1);
    const y = v => T + (o.yMax - v) * (H - T - B) / (o.yMax - o.yMin);
    let parts = [];
    (o.ticks || []).forEach(v => {
      parts.push('<line class="gridline" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '"/>');
      parts.push('<text class="tick" x="' + (L - 8) + '" y="' + (y(v) + 3.6).toFixed(1) + '" text-anchor="end">' + v + '</text>');
    });
    parts.push('<line class="axis" x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>');
    [0, 5, 10, 15, 20].forEach(i => {
      parts.push('<text class="xlabel" x="' + x(i).toFixed(1) + '" y="' + (H - B + 18) + '" text-anchor="middle">k=' + Z[i]["替换分号数k"] + '</text>');
    });
    parts.push('<text class="xlabel" x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle">每轮从145个分号随机抽取 k 个 → 全角逗号（R=' + D.meta.dose_R + ' 次随机嵌套替换）</text>');
    const poly = highs.map((v, i) => x(i).toFixed(1) + "," + y(v).toFixed(1)).concat(lows.slice().reverse().map((v, k) => x(values.length - 1 - k).toFixed(1) + "," + y(v).toFixed(1)));
    parts.push('<polygon points="' + poly.join(" ") + '" fill="' + rgba(o.color, .15) + '"/>');
    parts.push('<polyline class="line" points="' + values.map((v, i) => x(i).toFixed(1) + "," + y(v).toFixed(1)).join(" ") + '" stroke="' + o.color + '"/>');
    values.forEach((v, i) => { if (i !== doseIndex) parts.push('<circle class="dot" cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="2.6" fill="' + o.color + '"/>'); });
    const sx = x(doseIndex).toFixed(1), sy = y(values[doseIndex]).toFixed(1);
    parts.push('<line class="seline" x1="' + sx + '" x2="' + sx + '" y1="' + T + '" y2="' + (H - B) + '"/>');
    parts.push('<circle class="seldot" cx="' + sx + '" cy="' + sy + '" r="5.4" fill="' + o.color + '"/>');
    const anchor = doseIndex > 12 ? "end" : "start", dx = doseIndex > 12 ? -9 : 9;
    // Both curves rise to the right: the lower-right side is clear on the left half, and the upper-left side on the right half.
    const dy = doseIndex > 12 ? -10 : 19;
    parts.push('<text class="endlabel" x="' + (Number(sx) + dx).toFixed(1) + '" y="' + (Number(sy) + dy).toFixed(1) + '" text-anchor="' + anchor + '" fill="' + o.color + '">' + o.selectedFmt(values[doseIndex]) + '</text>');
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + o.aria + '">' + parts.join("") + '</svg>';
  }
  function renderDose(i) {
    doseIndex = i;
    dSlider.value = i;
    const r = Z[i], k = r["替换分号数k"], ratio = r["替换分号数k"] / D.meta.semicolons_total;
    $("rbDK").innerHTML = k + ' <small>/145 处分号</small>';
    $("rbDShare").innerHTML = '占全部分号 <b>' + pct(ratio) + '</b>　·　剂量档 <b>' + (i + 1) + '/21</b>';
    $("rbDSliderValue").textContent = k + ' / 145';
    $("rbDMean").innerHTML = fx(r["误报篇数均值"], 2) + ' <small>/30</small>';
    $("rbDBand").innerHTML = '模拟95%区间 <b>' + r["误报篇数_2.5分位"] + '—' + r["误报篇数_97.5分位"] + ' 篇</b><br>均值误报率 <b>' + pct(r["误报率均值"]) + '</b>　·　SD ' + fx(r["误报篇数标准差"], 3);
    $("rbDV").textContent = fx(r["中位V_各重复均值"], 2);
    $("rbDVInterval").innerHTML = '中位V_各重复均值；模拟95%区间 <b>' + fx(r["中位V_2.5分位"], 2) + '—' + fx(r["中位V_97.5分位"], 2) + '</b>';
    $("rbDP").textContent = fx(r["中位AI概率_各重复均值"], 4);
    $("rbDPS").innerHTML = '各重复中位概率再取均值；原始基线 <b>0.8646</b>';
    let txt;
    if (k === 0) {
      txt = '<strong>k=0 · 原始压力集：</strong>平均误报 <strong>23.00/30（76.7%）</strong>，中位V=203.19、中位AI概率=0.8646。这里没有替换任何分号，是后续剂量的共同起点。';
    } else {
      txt = '<strong>k=' + k + '（占全部分号' + pct(ratio) + '）：</strong>经 ' + D.meta.dose_R.toLocaleString("en-US") + ' 次随机嵌套替换，平均误报 <strong>' + fx(r["误报篇数均值"], 2) + '/30（' + pct(r["误报率均值"]) + '）</strong>，模拟95%区间为 <strong>' + r["误报篇数_2.5分位"] + '—' + r["误报篇数_97.5分位"] + '篇</strong>；中位V均值由203.19升至 <strong>' + fx(r["中位V_各重复均值"], 2) + '</strong>，中位AI概率均值 <strong>' + fx(r["中位AI概率_各重复均值"], 4) + '</strong>。' + (k === 145 ? '此档就是全量替换，均值28.00/30与确定性反事实一致。' : '这是模拟随机性的区间，不是总体置信区间，也不是新的独立文本。');
    }
    $("rbDNarrative").innerHTML = txt;
    $("rbDChartFlags").innerHTML = chartSVG(Z.map(d => d["误报篇数均值"]), Z.map(d => d["误报篇数_2.5分位"]), Z.map(d => d["误报篇数_97.5分位"]), { color: "#ff7894", yMin: 22.2, yMax: 29.2, ticks: [23, 24, 25, 26, 27, 28, 29], selectedFmt: v => "均值 " + fx(v, 2), aria: "随机替换分号剂量与平均误报篇数" });
    $("rbDChartV").innerHTML = chartSVG(Z.map(d => d["中位V_各重复均值"]), Z.map(d => d["中位V_2.5分位"]), Z.map(d => d["中位V_97.5分位"]), { color: "#39d9c8", yMin: 190, yMax: 330, ticks: [200, 240, 280, 320], selectedFmt: v => "中位V均值 " + fx(v, 2), aria: "随机替换分号剂量与中位V" });
  }
  dSlider.addEventListener("input", () => renderDose(Number(dSlider.value)));
  renderDose(doseIndex);
})();
