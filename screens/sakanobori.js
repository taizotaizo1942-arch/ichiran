"use strict";
// 画面「遡り」— 遡りの一覧（スマホのアプリ 第1世代 2026-11-28）。名前・題・数字はここに書かない（すべて暗号の束の中から読む）
(() => {
  const LS = { long: "0", check: "未", liver: "全員", q: "", sort: "倍率" };
  let root = null, ctx = null, shown = 80;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (s) => { const x = parseFloat(String(s).replace(/,/g, "")); return isNaN(x) ? 0 : x; };
  const vidOf = (u) => { const m = /(?:youtu\.be\/|[?&]v=|\/live\/|\/shorts\/)([0-9A-Za-z_-]{11})/.exec(u || ""); return m ? m[1] : ""; };
  const man = (n) => n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1) + "万" : String(Math.round(n));
  try { Object.assign(LS, JSON.parse(localStorage.getItem("遡りの絞り") || "{}")); } catch (e) {}
  const save = () => { try { localStorage.setItem("遡りの絞り", JSON.stringify(LS)); } catch (e) {} };

  const CSS = `
  .sk .bar{display:flex;gap:6px;overflow-x:auto;padding:6px 0;scrollbar-width:none}
  .sk .bar::-webkit-scrollbar{display:none}
  .sk .chip{flex:none;padding:6px 12px;border-radius:999px;border:1px solid var(--line);background:var(--card);font-size:14px;color:var(--sub)}
  .sk .chip.on{background:var(--pink);color:#2a1020;border-color:var(--pink);font-weight:700}
  .sk .find{display:flex;gap:6px;margin-top:4px}
  .sk .find input{flex:1;min-width:0;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card)}
  .sk .find select{padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--card)}
  .sk .count{font-size:13px;color:var(--sub);margin:8px 0 4px}
  .sk .row{display:flex;gap:10px;padding:12px 0;border-bottom:1px solid var(--line)}
  .sk .row.done{opacity:.5}
  .sk .ck{flex:none;width:44px;height:44px;border-radius:12px;border:2px solid var(--line);background:none;font-size:20px;color:var(--green)}
  .sk .row.done .ck{border-color:var(--green)}
  .sk .body{flex:1;min-width:0}
  .sk .t{color:var(--fg);text-decoration:none;font-weight:600;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  .sk .meta{font-size:13px;color:var(--sub);margin-top:4px}
  .sk .meta b{color:var(--yellow);font-weight:700}
  .sk .meta .z{color:var(--green);font-weight:700}
  .sk .warn{font-size:12px;color:var(--red);margin-top:4px}
  .sk .more{width:100%;margin:14px 0;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--card)}
  `;

  function data() {
    const b = ctx.bundle();
    if (!b) return null;
    const col = {}; b["列"].forEach((c, i) => (col[c] = i));
    return { b, col };
  }
  function draw() {
    const d = data();
    const s = ctx.status();
    const when = d ? new Date(d.b["いつの数字"]) : null;
    const old = when && (Date.now() - when.getTime()) > ctx.oldDays * 86400000;
    const stamp = when ? (when.getMonth() + 1) + "月" + when.getDate() + "日 " + when.getHours() + "時の数字" : "数字がまだありません";
    let h = '<style>' + CSS + '</style><div class="sk"><div class="head">' +
      '<div class="stamp' + (old ? " old" : "") + '">' + stamp + (old ? "（新しくなっていません）" : "") + (ctx.online() ? "" : "・つながっていない（控えを出しています）") + "</div>" +
      '<div class="sync">PC に届いた印 ' + s.reached + "・まだ届いていない印 " + (s.notyet + s.unsent) +
      (s.unsent ? "（うち送っていない " + s.unsent + "）" : "") + (s.err ? "・" + s.err : "") + "</div>";
    if (!d) { root.innerHTML = h + "</div></div>"; return; }
    const lv = Array.from(new Set(d.b["行"].map((r) => r[d.col["ライバー"]]))).filter(Boolean);
    const chip = (k, v, label) => '<button class="chip' + (LS[k] === v ? " on" : "") + '" data-k="' + k + '" data-v="' + esc(v) + '">' + esc(label || v) + "</button>";
    h += '<div class="bar">' + chip("long", "0", "長尺0本") + chip("long", "2", "2本以下") + chip("long", "全部", "全部") +
      chip("check", "未", "未チェック") + chip("check", "済", "済み") + chip("check", "両方", "両方") + "</div>";
    h += '<div class="bar">' + chip("liver", "全員") + lv.map((x) => chip("liver", x)).join("") + "</div>";
    h += '<div class="find"><input id="skq" type="search" placeholder="題で探す" value="' + esc(LS.q) + '"><select id="sks">' +
      [["倍率", "倍率の高い順"], ["再生数", "再生数の多い順"], ["新しい", "配信日の新しい順"], ["古い", "配信日の古い順"]]
        .map(([v, t]) => '<option value="' + v + '"' + (LS.sort === v ? " selected" : "") + ">" + t + "</option>").join("") + "</select></div></div>";
    const rows = pick(d);
    h += '<div class="count">' + rows.length + " 本</div>";
    const m = ctx.marks();
    h += rows.slice(0, shown).map((r) => {
      const c = d.col, vid = vidOf(r[c["URL"]]), done = m[vid] && m[vid][0] === "済";
      const lo = num(r[c["長尺の切り抜き（公式のほか）"]]), off = num(r[c["長尺の切り抜き（公式）"]]), sh = num(r[c["ショートの切り抜き"]]);
      const warn = r[c["印"]] || "";
      return '<div class="row' + (done ? " done" : "") + '"><button class="ck" data-id="' + vid + '">' + (done ? "✓" : "") + "</button>" +
        '<div class="body"><a class="t" href="' + esc(r[c["URL"]]) + '" target="_blank" rel="noopener">' + esc(r[c["配信タイトル"]]) + "</a>" +
        '<div class="meta">' + esc(r[c["ライバー"]]) + "・" + esc(r[c["配信日"]]) + "・" + esc(r[c["長さ"]]) + "<br>" +
        "再生 " + man(num(r[c["再生数"]])) + "・倍率 <b>" + esc(r[c["倍率"]] || "－") + "</b>・長尺 " + (lo === 0 ? '<span class="z">0</span>' : lo) +
        (off ? "（公式 " + off + "）" : "") + "・ショート " + sh + "</div>" +
        (warn ? '<div class="warn">' + esc(warn.slice(0, 80)) + "</div>" : "") + "</div></div>";
    }).join("");
    if (rows.length > shown) h += '<button class="more" id="skmore">もっと出す（残り ' + (rows.length - shown) + " 本）</button>";
    root.innerHTML = h + "</div>";
    root.querySelectorAll(".chip").forEach((b) => (b.onclick = () => { LS[b.dataset.k] = b.dataset.v; shown = 80; save(); draw(); }));
    root.querySelectorAll(".ck").forEach((b) => (b.onclick = () => {
      if (!b.dataset.id) return;
      const cur = ctx.marks()[b.dataset.id];
      ctx.mark(b.dataset.id, cur && cur[0] === "済" ? "外した" : "済");
      draw();
    }));
    const q = root.querySelector("#skq");
    q.oninput = () => { LS.q = q.value; shown = 80; save(); clearTimeout(q._t); q._t = setTimeout(() => { draw(); const n = root.querySelector("#skq"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    root.querySelector("#sks").onchange = (e) => { LS.sort = e.target.value; save(); draw(); };
    const mo = root.querySelector("#skmore"); if (mo) mo.onclick = () => { shown += 120; draw(); };
  }
  function pick(d) {
    const c = d.col, m = ctx.marks(), q = LS.q.trim().toLowerCase();
    let rows = d.b["行"].filter((r) => {
      const lo = num(r[c["長尺の切り抜き（公式のほか）"]]);
      if (LS.long === "0" && lo !== 0) return false;
      if (LS.long === "2" && lo > 2) return false;
      const vid = vidOf(r[c["URL"]]), done = m[vid] && m[vid][0] === "済";
      if (LS.check === "未" && done) return false;
      if (LS.check === "済" && !done) return false;
      if (LS.liver !== "全員" && r[c["ライバー"]] !== LS.liver) return false;
      if (q && String(r[c["配信タイトル"]]).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    const key = { 倍率: (r) => -num(r[c["倍率"]]), 再生数: (r) => -num(r[c["再生数"]]), 新しい: (r) => -Date.parse(r[c["配信日"]]) || 0, 古い: (r) => Date.parse(r[c["配信日"]]) || 0 }[LS.sort] || ((r) => 0);
    return rows.map((r) => [key(r), r]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  App.screen("sakanobori", {
    draw: (el, c) => { root = el; ctx = c; shown = 80; draw(); },
    refresh: () => { if (root && ctx) { const y = window.scrollY; draw(); window.scrollTo(0, y); } },
  });
})();
