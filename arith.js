(function () {
  "use strict";
  const A = window.ARITH_DATA;
  if (!A) return;
  A.colors = { "豆包": "#4ea3df", "DeepSeek": "#ffb24a", "千问": "#a48df5", "智谱": "#ff708f", "Kimi": "#3dd5b1" };
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const pct = x => (100 * x).toFixed(2) + "%";
  const fields = ["n", "lengths", "hanzi_total", "V", "hits", "hit_total", "D"];
  const fname = { n: "n 句数", lengths: "句长列表", hanzi_total: "汉字总数", V: "方差 V", hits: "命中词次", hit_total: "命中总数", D: "模板密度 D" };
  const tint = (c, v, lo = 0.04, hi = 0.88) => {
    const c2 = c.replace("#", ""), r = parseInt(c2.slice(0, 2), 16), g = parseInt(c2.slice(2, 4), 16), b = parseInt(c2.slice(4, 6), 16);
    return "rgba(" + r + "," + g + "," + b + "," + (lo + (hi - lo) * Math.max(0, Math.min(1, v))).toFixed(3) + ")";
  };
  const serial = rows => rows.map(r => r.platform + "-R" + r.replicate);
  const byRun = {};
  A.rows.forEach(r => { const k = r.platform + "-R" + r.replicate; (byRun[k] = byRun[k] || []).push(r); });
  const T = A.total;

  // Top-line counters: every number comes from the real scored returns.
  $("#arithStats").innerHTML =
    '<div class="stat" style="--c:#39d9c8"><div class="num">' + pct(T.field_accuracy_pct / 100) + '</div><div class="label">七字段绝对正确率</div><div class="desc">' + T.field_correct + ' / ' + T.field_total + ' 个字段与冻结金标一致；五平台共15份有效回传。</div></div>' +
    '<div class="stat" style="--c:#67b7ff"><div class="num">' + T.passages_all_fields_correct + '<small>/ ' + T.passages + ' 段</small></div><div class="label">七字段全部正确</div><div class="desc">每份回传计算A、B、C三篇；任一段七字段全对才计入。</div></div>' +
    '<div class="stat" style="--c:#ffc066"><div class="num">' + T.strict_schema_passages + '<small>/ ' + T.passages + ' 段</small></div><div class="label">严格结构合规</div><div class="desc">含字段类型、len(lengths)=n、hits只列正次数；格式合规不等于算对。</div></div>' +
    '<div class="stat" style="--c:#a18dff"><div class="num">' + T.internal_consistency.V_arithmetic + '<small>/ ' + T.passages + ' 段</small></div><div class="label">V能按自报句长复算</div><div class="desc">用模型自己写出的lengths算样本方差；自洽不等于分割与计数正确。</div></div>';

  // Platform horizontal bars: absolute field correctness, no composite ranking claim.
  $("#arithRank").innerHTML = A.porder.map(p => {
    const s = A.summary[p];
    return '<div class="rankrow"><span class="p"><span class="platform-dot" style="background:' + A.colors[p] + '"></span>' + p + '</span><span class="track"><span class="fill" style="display:block;width:' + s.field_accuracy_pct + '%;background:' + A.colors[p] + '"></span></span><span class="val">' + s.field_accuracy_pct.toFixed(2) + '% · ' + s.field_correct + '/63</span></div>';
  }).join("");

  // Heat table: each platform x field, count of nine passages correct.
  let heat = '<table class="data arith-heat"><thead><tr><th>平台</th>' + fields.map(k => '<th title="' + fname[k] + '">' + fname[k] + '</th>').join("") + '</tr></thead><tbody>';
  A.porder.forEach(p => {
    const s = A.summary[p].by_field;
    heat += '<tr><td>' + p + '</td>' + fields.map(k => {
      const t = s[k] / 9;
      return '<td style="background:' + tint(A.colors[p], t, .12, .88) + ';color:' + (t > .55 ? "#071620" : "#e2f0fb") + ';border-color:#0d1828" title="' + p + " · " + fname[k] + "：" + s[k] + '/9">' + s[k] + "/9</td>";
    }).join("") + '</tr>';
  });
  $("#arithHeat").innerHTML = heat + "</tbody></table>";
  $("#arithGradation").innerHTML = [0, 1, 2, 3, 4].map(i => '<i style="background:rgba(78,163,223,' + (.12 + .76 * i / 4) + ')"></i>').join("");

  // Response browser: buttons show exact hits; detail contrasts each reported value with gold.
  let buttons = '<div class="arith-resp-grid">';
  A.porder.forEach(p => {
    buttons += '<div class="arith-resp-col"><div class="arith-resp-head"><span class="platform-dot" style="background:' + A.colors[p] + '"></span>' + p + "</div>";
    for (let rep = 1; rep <= 3; rep++) {
      const rr = byRun[p + "-R" + rep] || [], acc = rr.reduce((s, r) => s + r.fields_correct_count, 0) / 21;
      buttons += '<button type="button" class="arith-run-btn" data-run="' + p + '-R' + rep + '" style="background:' + tint(A.colors[p], acc, .10, .42) + '"><span><b>R' + rep + '</b>　<small>' + rr.filter(r => r.all_fields_correct).length + '/3段全对</small></span><span class="arith-run-score">' + acc.toFixed(2) + '</span></button>';
    }
    buttons += "</div>";
  });
  $("#arithResponses").innerHTML = buttons + "</div>";
  const fmt = (k, v) => k === "lengths" ? "[" + (v || []).join(", ") + "]" : k === "hits" ? "{" + Object.entries(v || {}).map(([a, b]) => a + ":" + b).join(", ") + "}" : String(v);
  function renderRun(key) {
    const [platform, r] = key.split("-"), rows = byRun[key] || [], rep = r.slice(1), acc = rows.reduce((s, x) => s + x.fields_correct_count, 0);
    const allOk = rows.every(x => x.all_fields_correct), schema = rows.every(x => x.schema_compliant);
    document.querySelectorAll(".arith-run-btn").forEach(b => b.classList.toggle("active", b.dataset.run === key));
    let h = '<div class="arith-detail-head"><b><span class="platform-dot" style="display:inline-block;background:' + A.colors[platform] + '"></span> ' + platform + ' · 第' + rep + '次独立新会话</b><span>七字段绝对正确 ' + acc + '/21 · 三文段全对 ' + (allOk ? "是" : "否") + ' · 严格结构合规 ' + (schema ? "3/3" : "未全满足") + '</span></div><div class="arith-cases">';
    rows.forEach(x => {
      const g = A.gold[x.passage], title = x.passage === "A" ? "A · 成长议论文首稿" : x.passage === "B" ? "B · AI科普首稿" : "C · 荷塘散文首稿";
      h += '<article class="arith-case"><h4>' + title + '<span class="' + (x.all_fields_correct ? "" : "partial") + '">' + (x.all_fields_correct ? "七字段全对" : x.fields_correct_count + "/7 正确") + '</span></h4><table><thead><tr><th>字段</th><th>模型回传</th><th>冻结金标</th><th>判定</th></tr></thead><tbody>';
      fields.forEach(k => {
        const ok = x[k + "_correct"], val = fmt(k, x["raw_" + k]);
        h += '<tr><td>' + fname[k] + '</td><td class="mono">' + esc(val) + '</td><td class="mono">' + esc(fmt(k, g[k])) + '</td><td><span class="' + (ok ? "arith-ok" : "arith-bad") + '">' + (ok ? "✓" : "✗") + "</span></td></tr>";
      });
      h += "</tbody></table></article>";
    });
    h += '</div><div class="arith-internal">';
    rows.forEach(x => {
      const marks = [["hanzi_sum_consistent", "汉字总数=自报句长之和"], ["V_arithmetic_consistent", "V=自报句长样本方差"], ["hit_total_consistent", "命中总数=自报正整数命中之和"], ["D_arithmetic_consistent", "D=自报命中总数÷n"]];
      h += '<span class="' + (x.V_arithmetic_consistent && x.hanzi_sum_consistent && x.D_arithmetic_consistent && x.hit_total_consistent ? "" : "bad") + '">' + x.passage + '段内部复算：' + marks.map(m => (x[m[0]] ? "✓" : "✗") + m[1]).join("；") + "</span>";
    });
    h += "</div>";
    $("#arithDetail").innerHTML = h;
  }
  document.querySelectorAll(".arith-run-btn").forEach(b => b.addEventListener("click", () => renderRun(b.dataset.run)));
  renderRun("DeepSeek-R1");
})();
