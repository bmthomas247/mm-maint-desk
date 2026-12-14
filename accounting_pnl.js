/* accounting_pnl.js (Brandon 2026-12-03: "look at everything all the way down to a weekly p&l ... maintenance accounting, hk accounting,
   reservationist accounting, vehicle costs, monthly expenses, monthly subscriptions ... budgets for maintenance, hk, leasing and other
   departments ... simple but accurate and super smart"). Tabs inside Accounting: P&L · Budgets · Costs setup.
   Data: acct_pnl / acct_pnl_detail / acct_budget_set / acct_expense_save / acct_people_set / acct_map_set (hub_acct_pnl*.sql),
   all gated by acct_ok() (admins + accountant). Loaded by hub.html after accounting.js; accounting.js calls window.acctPnl.fill(). */
(function(){
const DEPTS = [["housekeeping","Housekeeping","🧺"],["maintenance","Maintenance","🔧"],["reservations","Reservations","📞"],["leasing","Leasing","🔑"],["damage","Damage protection","🛡"],
  ["owners","Owner relations","🤝"],["marketing","Marketing","📣"],["licensing","Licensing","📜"],["vehicles","Vehicles","🚙"],["tech","Tech & subscriptions","💻"],["education","Education & conferences","🎓"],["company","Company / overhead","🏢"],["draw","Owner draw / personal (not in the P&L)","💰"]];
const DN = Object.fromEntries(DEPTS.map(([k, l, i]) => [k, l])), DI = Object.fromEntries(DEPTS.map(([k, l, i]) => [k, i]));
const SRC = { lease:"Lease homes: rent × fee %", card:"Capital One card", track:"Track ledger", owner_bill:"Owner statements (owners paying Moose back)", labor:"Hub clock-ins × cost an hour", receipts:"Crew + HK receipts (Breezeway)", vehicles:"Vehicle service", tools:"Subscriptions (Tools & costs)", manual:"Monthly expenses (typed in)" };
const P = { pre:"13w", from:null, to:null, grain:"week", dept:"", open:{}, cache:{}, det:{}, byear:null };
const H = s => esc(s == null ? "" : String(s));
const err = e => window.niceErr ? niceErr(e) : (e && e.message) || String(e);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const pd = s => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const monday = s => { const d = pd(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const $0 = n => (n == null || isNaN(n)) ? "–" : (n < 0 ? "-" : "") + "$" + Math.round(Math.abs(n)).toLocaleString();
const pct = n => (n == null || !isFinite(n)) ? "–" : (n > 0 ? "+" : "") + Math.round(n) + "%";
const fper = (p, g) => { const d = pd(p); return g === "month" ? d.toLocaleDateString(undefined, { month:"short", year:"2-digit" }) : d.toLocaleDateString(undefined, { month:"short", day:"numeric" }); };
const PRE = {
  "1w": ["This week", () => [monday(today()), today()], "week"],
  "lw": ["Last week", () => { const m = add(monday(today()), -7); return [m, add(m, 6)]; }, "week"],
  "4w": ["Last 4 weeks", () => { const m = add(monday(today()), -28); return [m, add(monday(today()), -1)]; }, "week"],
  "13w": ["Last 13 weeks", () => { const m = add(monday(today()), -91); return [m, add(monday(today()), -1)]; }, "week"],
  "tm": ["This month", () => { const d = new Date(); return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), today()]; }, "week"],
  "lm": ["Last month", () => { const d = new Date(); return [iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)), iso(new Date(d.getFullYear(), d.getMonth(), 0))]; }, "week"],
  "ty": ["This year", () => [new Date().getFullYear() + "-01-01", today()], "month"],
  "12m": ["Last 12 months", () => { const d = new Date(); return [iso(new Date(d.getFullYear() - 1, d.getMonth(), 1)), iso(new Date(d.getFullYear(), d.getMonth(), 0))]; }, "month"] };
try { const s = JSON.parse(localStorage.getItem("mm_pnl") || "{}"); Object.assign(P, { pre:s.pre || "13w", grain:s.grain || "week", dept:s.dept || "" }); if(s.pre === "custom"){ P.from = s.from; P.to = s.to; } } catch(e) {}
const keep = () => { try { localStorage.setItem("mm_pnl", JSON.stringify({ pre:P.pre, grain:P.grain, dept:P.dept, from:P.from, to:P.to })); } catch(e) {} };
function range(){ if(P.pre !== "custom" && PRE[P.pre]){ const [f, t] = PRE[P.pre][1](); P.from = f; P.to = t; } }

function css(){
  if(document.getElementById("pnlcss")) return;
  const s = document.createElement("style"); s.id = "pnlcss";
  s.textContent = `.acct th.dsrt{cursor:pointer;user-select:none} .acct th.dsrt:hover{color:var(--ac-moose)} .acct .pnlg{overflow-x:auto} .acct .pnlg table{min-width:720px} .acct .pnlg td.l,.acct .pnlg th.l{position:sticky;left:0;background:var(--card);z-index:1;min-width:210px}
.acct .pnlg tr.hd td{font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);background:color-mix(in srgb,var(--ac-moose) 6%,var(--card))}
.acct .pnlg tr.hd td.l{background:color-mix(in srgb,var(--ac-moose) 6%,var(--card))}
.acct .pnlg tr.ln{cursor:pointer} .acct .pnlg tr.ln:hover td{background:color-mix(in srgb,var(--ac-moose) 8%,var(--card))}
.acct .pnlg tr.pf td{font-weight:800;border-top:2px solid var(--line);font-size:15px} .acct .pos{color:#2e7d32} .acct .neg{color:#b3261e}
.acct .pnlg td.n{font-variant-numeric:tabular-nums} .acct .pnlg td.tot{font-weight:800;background:color-mix(in srgb,var(--ac-moose) 5%,transparent)}
.acct .sw{font-size:11.5px;color:var(--muted);font-weight:600;display:block}
.acct .dch{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0} .acct .dch button{border-radius:99px;min-height:34px;padding:4px 12px;font-weight:700;font-size:13.5px;border:1px solid var(--line-2,#cfd8cb);background:var(--card);color:var(--ink);width:auto}
.acct .dch button.on{background:var(--ac-forest);border-color:var(--ac-forest);color:#fff}
.acct .bar{height:8px;border-radius:9px;background:#eef2ea;overflow:hidden;margin-top:4px} .acct .bar i{display:block;height:100%;background:var(--ac-green)} .acct .bar i.over{background:#c0392b}
.acct .bud input{width:92px;min-height:32px;border-radius:9px;border:1px solid var(--line-2,#cfd8cb);padding:0 6px;text-align:right;font-size:13.5px}
.acct .bud td{white-space:nowrap} .acct .bud small{display:block;font-size:11.5px;color:var(--muted)}
.acct .frm{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;align-items:end} .acct .frm label{font-size:12.5px;font-weight:700;color:var(--ink-2);display:flex;flex-direction:column;gap:3px}
.acct .frm input:where(:not([type=checkbox],[type=radio])),.acct .frm select,.acct .set input:where(:not([type=checkbox],[type=radio])),.acct .set select{min-height:34px;border-radius:9px;border:1px solid var(--line-2,#cfd8cb);padding:0 8px;font-size:14px;width:100%}
.acct .set td input,.acct .set td select{max-width:180px}
.acct .smart li{margin:5px 0;font-size:14.5px} .acct .det{max-height:360px;overflow:auto;font-size:13px} .acct .det td{padding:5px 6px}`;
  document.head.appendChild(s);
}

async function getPnl(f, t, g){
  const k = `${f}|${t}|${g}`; if(P.cache[k]) return P.cache[k];
  let r = await sb.rpc("acct_pnl", { p_from:f, p_to:t, p_grain:g });
  if(r.error && /57014|timeout|canceling statement/i.test((r.error.code || "") + " " + (r.error.message || ""))) r = await sb.rpc("acct_pnl", { p_from:f, p_to:t, p_grain:g });
  if(r.error) throw r.error;
  return (P.cache[k] = r.data);
}
const deptOk = row => !P.dept || row.dept === P.dept;

// ---------------- P&L ----------------
async function pnlView(v, body){
  range();
  const ctl = `<div class="card noprint"><div class="dates">${Object.entries(PRE).map(([k, [l]]) => `<button type="button" class="chip ${P.pre === k ? "on" : ""}" data-ppre="${k}">${l}</button>`).join("")}
      <span class="sp"></span><label class="note">From <input type="date" id="pnf" value="${P.from}"></label><label class="note">To <input type="date" id="pnt" value="${P.to}"></label></div>
    <div class="dates" style="margin-top:8px"><span class="note"><b>Show by</b></span>${["week","month"].map(g => `<button type="button" class="chip ${P.grain === g ? "on" : ""}" data-pg="${g}">${g === "week" ? "Week" : "Month"}</button>`).join("")}</div>
    <div class="dch"><button type="button" class="${!P.dept ? "on" : ""}" data-pdept="">Whole company</button>${DEPTS.map(([k, l, i]) => `<button type="button" class="${P.dept === k ? "on" : ""}" data-pdept="${k}">${i} ${l}</button>`).join("")}</div></div>`;
  body.innerHTML = ctl + `<div id="pnlh"></div><div id="pnlb"><div class="card note">Adding it all up…</div></div>`;
  healthStrip(body.querySelector("#pnlh"));
  const wire = () => {
    body.querySelectorAll("[data-ppre]").forEach(b => b.onclick = () => { P.pre = b.dataset.ppre; P.grain = PRE[P.pre][2]; P.open = {}; keep(); pnlView(v, body); });
    body.querySelectorAll("[data-pg]").forEach(b => b.onclick = () => { P.grain = b.dataset.pg; keep(); pnlView(v, body); });
    body.querySelectorAll("[data-pdept]").forEach(b => b.onclick = () => { P.dept = b.dataset.pdept; keep(); pnlView(v, body); });
    const dc = () => { const f = body.querySelector("#pnf").value, t = body.querySelector("#pnt").value; if(f && t){ P.pre = "custom"; P.from = f <= t ? f : t; P.to = f <= t ? t : f; keep(); pnlView(v, body); } };
    body.querySelector("#pnf").onchange = dc; body.querySelector("#pnt").onchange = dc; };
  wire();
  let x, ly;
  try { x = await getPnl(P.from, P.to, P.grain); ly = await getPnl(add(P.from, -364), add(P.to, -364), P.grain).catch(() => null); }
  catch(e) { body.querySelector("#pnlb").innerHTML = `<div class="card bad">Couldn't add it up: ${H(err(e))}</div>`; return; }
  if(!body.querySelector("#pnlb")) return;
  const rows = (x.rows || []).filter(deptOk), lyRows = ly ? (ly.rows || []).filter(deptOk) : [];
  const pers = [...new Set(rows.map(r => r.p))].sort();
  const allPers = []; { let d = P.grain === "month" ? P.from.slice(0, 7) + "-01" : monday(P.from); while(d <= P.to){ allPers.push(d); d = P.grain === "month" ? iso(new Date(pd(d).getFullYear(), pd(d).getMonth() + 1, 1)) : add(d, 7); } }
  const cols = allPers.length ? allPers : pers;
  const inc = sum(rows.filter(r => r.amt > 0 || r.kind === "income"), r => r.kind === "income" ? r.amt : 0);
  const cost = -sum(rows.filter(r => r.kind === "cost"), r => r.amt);
  const prof = sum(rows, r => r.amt), lyProf = ly ? sum(lyRows, r => r.amt) : null;
  // budgets: monthly cost budgets spread over the days of the range
  const bud = (x.budgets || []).filter(b => !P.dept || b.dept === P.dept);
  const budFor = (f, t) => { let s = 0; bud.forEach(b => { const m0 = pd(b.month), m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 0); const dim = m1.getDate();
      const a = pd(f) > m0 ? pd(f) : m0, z = pd(t) < m1 ? pd(t) : m1; const n = Math.round((z - a) / 864e5) + 1; if(n > 0) s += Number(b.amt) * n / dim; }); return s; };
  const budTot = budFor(P.from, P.to);
  // lines
  const key = r => `${r.kind}|${r.dept}|${r.line}|${r.src}`;
  const lines = {}; rows.forEach(r => { const k = key(r); (lines[k] = lines[k] || { kind:r.kind, dept:r.dept, line:r.line, src:r.src, by:{}, tot:0 }); lines[k].by[r.p] = (lines[k].by[r.p] || 0) + Number(r.amt); lines[k].tot += Number(r.amt); });
  const lyBy = {}; lyRows.forEach(r => { const k = key(r); lyBy[k] = (lyBy[k] || 0) + Number(r.amt); });
  const L = Object.entries(lines).map(([k, o]) => ({ k, ...o, ly:lyBy[k] ?? null }));
  const perTot = p => sum(rows.filter(r => r.p === p), r => r.amt);
  // smart notes
  const notes = [];
  const ld = x.ledger || {};
  if(!ld.last_day) notes.push(`<span class="bad">Track's ledger hasn't been copied in yet.</span>`);
  else if(ld.first_day > P.from) notes.push(`<span class="warn">Track's ledger in the hub starts ${H(ld.first_day)}; earlier dates show hub costs only.</span>`);
  if((x.no_cost_ext || []).length) notes.push(`<span class="warn">Extended team pay isn't in these numbers yet (${H(x.no_cost_ext.join(", "))}).</span> They're paid outside Moose payroll; type what each costs an hour in <a href="#/accounting/setup">Costs setup</a>.`);
  if((x.no_cost_sal || []).length) notes.push(`<span class="note">Salaried pay is counted in payroll, but it sits on the wrong departments until yearly pay is typed in for ${H(x.no_cost_sal.join(", "))} (<a href="#/accounting/setup">Costs setup</a>).</span>`);
  if((x.no_cost || []).length) notes.push(`<span class="warn">${x.no_cost.length} ${x.no_cost.length === 1 ? "person" : "people"} clocked hours with no cost an hour yet (${H(x.no_cost.join(", "))}), so their pay isn't in these numbers.</span> Set them in <a href="#/accounting/setup">Costs setup</a>.`);
  const jumps = [];
  if(cols.length >= 4){ L.filter(o => o.kind === "cost").forEach(o => { const last = -(o.by[cols[cols.length - 1]] || 0), before = cols.slice(0, -1).map(p => -(o.by[p] || 0)); const avg = before.reduce((a, b) => a + b, 0) / before.length;
      if(avg > 0 && last - avg >= 1000 && last >= avg * 2 && !jumps.some(j => j.line === o.line)) jumps.push({ line:o.line, dept:o.dept, last, avg }); });
    jumps.sort((a, b) => (b.last - b.avg) - (a.last - a.avg));
    const jl = j => `<b>${H(j.line)}</b> (${H(DN[j.dept] || j.dept)}) was ${$0(j.last)} in the last ${P.grain}, ${$0(j.last - j.avg)} more than usual (${$0(j.avg)}).`;
    jumps.slice(0, 3).forEach(j => notes.push(jl(j)));
    if(jumps.length > 3) notes.push(`<details><summary class="note" style="cursor:pointer">${jumps.length - 3} more cost jumps</summary><ul style="margin:4px 0 0;padding-left:18px">${jumps.slice(3).map(j => `<li>${jl(j)}</li>`).join("")}</ul></details>`); }
  if(budTot > 0){ const over = cost - budTot; notes.push(over > 0 ? `<span class="bad">Costs are ${$0(over)} over budget (${$0(cost)} vs ${$0(budTot)}).</span>` : `<span class="ok">Costs are ${$0(-over)} under budget (${$0(cost)} vs ${$0(budTot)}).</span>`); }
  if(P.dept === "damage") notes.push(`🛡 <b>Damage protection:</b> guests pay the Safely damage waiver; Safely bills us for each covered stay. Kim found Safely billed <b>$76,470.14</b> for owner stays, 2nd-home owner stays and leases from Sep 2024 to Oct 2026 ($36,561.33 of it Feb–Oct 2026), which Safely doesn't cover. The refund request is Freshdesk #105001, answer due Dec 11. It isn't counted here until the refund arrives.`);
  if(!P.dept && P.grain === "week" && L.some(o => o.line === "Management commissions")) notes.push(`Track books management commissions when owner statements run, so weeks can look uneven. Months read cleaner.`);
  // department summary (whole company only)
  let depHtml = "";
  if(!P.dept){
    const all = x.rows || [], lyAll = ly ? ly.rows || [] : [];
    const dr = DEPTS.map(([k, l, i]) => { const r = all.filter(z => z.dept === k), q = lyAll.filter(z => z.dept === k);
        const di = sum(r.filter(z => z.kind === "income"), z => z.amt), dc = -sum(r.filter(z => z.kind === "cost"), z => z.amt);
        const b = (x.budgets || []).filter(z => z.dept === k); let bt = 0; b.forEach(z => { const m0 = pd(z.month), m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 0);
          const a = pd(P.from) > m0 ? pd(P.from) : m0, zz = pd(P.to) < m1 ? pd(P.to) : m1; const n = Math.round((zz - a) / 864e5) + 1; if(n > 0) bt += Number(z.amt) * n / m1.getDate(); });
        return { k, l, i, di, dc, p:di - dc, ly:q.length ? sum(q, z => z.amt) : null, bt }; }).filter(d => d.di || d.dc || d.bt);
    const DS = P.dsort || (P.dsort = { k:"", d:1 }); if(DS.k){ const val = d => DS.k === "l" ? d.l : DS.k === "bt" ? (d.bt ? d.dc / d.bt : -1e9) : (d[DS.k] == null ? -1e12 : d[DS.k]);
      dr.sort((x1, x2) => { const p1 = val(x1), p2 = val(x2); return (typeof p1 === "string" ? p1.localeCompare(p2) : p1 - p2) * DS.d; }); }
    const dth = (k, t, n) => `<th class="${n ? "n " : ""}dsrt" data-dsort="${k}" title="Tap to sort">${t}${DS.k === k ? (DS.d > 0 ? " ▲" : " ▼") : ""}</th>`;
    depHtml = `<div class="card"><h3 style="margin-top:0">By department <span class="note" style="text-transform:none;letter-spacing:0">tap one to see its own P&amp;L</span></h3><div class="tw"><table>
      <thead><tr>${dth("l","Department")}${dth("di","Money in",1)}${dth("dc","Costs",1)}${dth("p","Profit",1)}${dth("ly","Same dates last year",1)}${dth("bt","Costs vs budget")}</tr></thead><tbody>
      ${dr.map(d => `<tr class="click" data-pdept="${d.k}"><td>${d.i} <b>${H(d.l)}</b></td><td class="n">${$0(d.di)}</td><td class="n">${$0(d.dc)}</td><td class="n ${d.p >= 0 ? "pos" : "neg"}"><b>${$0(d.p)}</b></td>
        <td class="n">${d.ly == null ? "–" : $0(d.ly)}</td><td>${d.bt ? `${$0(d.dc)} of ${$0(d.bt)}<div class="bar"><i class="${d.dc > d.bt ? "over" : ""}" style="width:${Math.min(100, d.dc / d.bt * 100)}%"></i></div>` : `<span class="note">no budget</span>`}</td></tr>`).join("")}
      <tr class="tot"><td>Whole company</td><td class="n">${$0(inc)}</td><td class="n">${$0(cost)}</td><td class="n ${prof >= 0 ? "pos" : "neg"}">${$0(prof)}</td><td class="n">${lyProf == null ? "–" : $0(lyProf)}</td><td>${budTot ? $0(budTot) + " budget" : ""}</td></tr>
      </tbody></table></div></div>`;
  }
  // the grid
  const grp = (kind, title) => { const ls = L.filter(o => o.kind === kind).sort((a, b) => String(a.line||"").localeCompare(String(b.line||""), undefined, { sensitivity:"base", numeric:true }) || String(a.src||"").localeCompare(String(b.src||""))); if(!ls.length) return "";   // ABC (Brandon 2026-12-10)
    return `<tr class="hd"><td class="l">${title}</td>${cols.map(() => "<td></td>").join("")}<td></td><td></td></tr>` + ls.map(o => {
      const sgn = kind === "cost" ? -1 : 1, op = P.open[o.k];
      return `<tr class="ln" data-pline="${H(o.k)}"><td class="l">${op ? "▾" : "▸"} ${H(o.line)}${P.dept ? "" : ` <span class="pill">${H(DI[o.dept] || "")} ${H(DN[o.dept] || o.dept)}</span>`}<span class="sw">${H(SRC[o.src] || o.src)}</span></td>
        ${cols.map(p => `<td class="n">${o.by[p] ? $0(sgn * o.by[p]) : ""}</td>`).join("")}<td class="n tot">${$0(sgn * o.tot)}</td><td class="n">${o.ly == null ? "–" : $0(sgn * o.ly)}</td></tr>
        ${op ? `<tr class="sub"><td colspan="${cols.length + 3}"><div class="det" id="det_${H(o.k.replace(/[^a-z0-9]/gi, "_"))}">Loading…</div></td></tr>` : ""}`; }).join(""); };
  const sumRow = (label, f, cls) => `<tr class="pf"><td class="l">${label}</td>${cols.map(p => { const n = f(p); return `<td class="n ${cls ? (n >= 0 ? "pos" : "neg") : ""}">${$0(n)}</td>`; }).join("")}`;
  const incP = p => sum(rows.filter(r => r.p === p && r.kind === "income"), r => r.amt), costP = p => -sum(rows.filter(r => r.p === p && r.kind === "cost"), r => r.amt);
  const grid = `<div class="card"><h3 style="margin-top:0">${P.dept ? H(DI[P.dept] + " " + DN[P.dept]) : "Whole company"} P&amp;L by ${P.grain} <span>${window.acctCsvBtn ? "" : ""}<button type="button" class="btn2 noprint" id="pnlcsv">⬇ Download CSV</button></span></h3>
    <div class="pnlg"><table><thead><tr><th class="l">Line</th>${cols.map(p => `<th class="n">${fper(p, P.grain)}</th>`).join("")}<th class="n">Total</th><th class="n">Last year</th></tr></thead><tbody>
    ${grp("income", "Money in")}${sumRow("Total money in", incP)}<td class="n tot">${$0(inc)}</td><td class="n">${ly ? $0(sum(lyRows.filter(r => r.kind === "income"), r => r.amt)) : "–"}</td></tr>
    ${grp("cost", "Costs")}${sumRow("Total costs", costP)}<td class="n tot">${$0(cost)}</td><td class="n">${ly ? $0(-sum(lyRows.filter(r => r.kind === "cost"), r => r.amt)) : "–"}</td></tr>
    ${sumRow("Profit", perTot, 1)}<td class="n tot ${prof >= 0 ? "pos" : "neg"}">${$0(prof)}</td><td class="n">${lyProf == null ? "–" : $0(lyProf)}</td></tr>
    ${budTot ? `<tr><td class="l note">Cost budget</td>${cols.map(p => `<td class="n note">${$0(budFor(p, P.grain === "month" ? iso(new Date(pd(p).getFullYear(), pd(p).getMonth() + 1, 0)) : add(p, 6)))}</td>`).join("")}<td class="n note">${$0(budTot)}</td><td></td></tr>` : ""}
    </tbody></table></div>
    <p class="src">Tap any line to see what's behind it. Costs show as positive numbers. "Last year" = the same dates one year back.</p></div>`;
  const margin = inc ? prof / inc * 100 : null;
  body.querySelector("#pnlb").innerHTML = `<div class="tiles">
      <div class="tile"><b>${$0(inc)}</b><span>Money in</span><small>what Moose keeps, not owner rent</small></div>
      <div class="tile"><b>${$0(cost)}</b><span>Costs</span><small>${budTot ? `budget ${$0(budTot)}` : "no budget yet"}</small></div>
      <div class="tile"><b class="${prof >= 0 ? "pos" : "neg"}">${$0(prof)}</b><span>Profit</span><small>${margin == null ? "" : Math.round(margin) + "% of money in"}</small></div>
      <div class="tile"><b>${lyProf == null ? "–" : pct(lyProf ? (prof - lyProf) / Math.abs(lyProf) * 100 : null)}</b><span>Profit vs last year</span><small>${lyProf == null ? "no data a year back" : "last year " + $0(lyProf)}</small></div></div>
    <div class="card"><h3 style="margin-top:0">What to look at</h3><ul class="smart" style="margin:0;padding-left:20px">${notes.map(n => `<li>${n}</li>`).join("")}</ul></div>
    ${depHtml}${grid}
    <div class="card note"><b>Where the numbers come from.</b> Money in + cleaner, laundry, booking-site and card costs = Track's own ledger (what Track books to Moose's accounts), copied every night.
      Staff pay = hub clock-in hours × each person's cost an hour. Supplies = crew receipts read from Breezeway. Vehicles = Vehicles ▸ Service history. Subscriptions = Tools &amp; costs.
      Capital One business card = every charge, sorted by merchant (tap a line to fix one). On days the card covers, crew receipts, vehicle service and subscriptions are proof for card charges, not extra costs.
      Rent, payroll taxes and other bills paid from the bank = Monthly expenses in Costs setup. Not in here yet: bank account spending, salaried pay without a cost an hour.
      ${ld.read_at ? ` Ledger last copied ${new Date(ld.read_at).toLocaleString()}.` : ""}</div>`;
  wire();
  body.querySelectorAll("#pnlb [data-pdept]").forEach(b => b.onclick = () => { P.dept = b.dataset.pdept; keep(); pnlView(v, body); });
  body.querySelectorAll("[data-dsort]").forEach(t => t.onclick = () => { const k = t.dataset.dsort, D = P.dsort || (P.dsort = { k:"", d:1 }); if(D.k === k) D.d = -D.d; else { D.k = k; D.d = k === "l" ? 1 : -1; } pnlView(v, body); });
  body.querySelectorAll("[data-pline]").forEach(r => r.onclick = () => { const k = r.dataset.pline; P.open[k] = !P.open[k]; pnlView(v, body); });
  body.querySelector("#pnlcsv").onclick = () => { const q = s => { s = s == null ? "" : String(s); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const out = [["Type", "Department", "Line", "Source", ...cols, "Total", "Last year"], ...L.map(o => [o.kind, DN[o.dept] || o.dept, o.line, SRC[o.src] || o.src, ...cols.map(p => (o.by[p] || 0).toFixed(2)), o.tot.toFixed(2), o.ly == null ? "" : o.ly.toFixed(2)])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + out.map(r => r.map(q).join(",")).join("\r\n")], { type:"text/csv" }));
    a.download = `pnl_${P.dept || "company"}_${P.from}_to_${P.to}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500); };
  // details for open lines
  for(const o of L.filter(o => P.open[o.k])){
    const el = body.querySelector("#det_" + o.k.replace(/[^a-z0-9]/gi, "_")); if(!el) continue;
    if(["tools", "manual"].includes(o.src)){ el.innerHTML = o.src === "tools" ? `Monthly price from Reports ▸ Tools &amp; costs, spread over the days.` : `From Monthly expenses in <a href="#/accounting/setup">Costs setup</a>, spread over the days.`; continue; }
    const dk = `${P.from}|${P.to}|${o.k}`;
    if(!P.det[dk]){ const r = ["bank","payroll"].includes(o.src) ? await sb.rpc("acct_pnl_detail_bank", { p_from:P.from, p_to:P.to, p_dept:o.dept, p_line:o.line, p_src:o.src }) : o.src === "card" ? await sb.rpc("acct_pnl_detail_card", { p_from:P.from, p_to:P.to, p_dept:o.dept, p_line:o.line })
        : await sb.rpc("acct_pnl_detail", { p_from:P.from, p_to:P.to, p_dept:o.dept, p_line:o.line, p_src:o.src }); P.det[dk] = r.error ? { e:err(r.error) } : r.data; }
    const d = P.det[dk]; if(d.e){ el.innerHTML = `<span class="bad">${H(d.e)}</span>`; continue; }
    if(o.src === "labor"){ el.innerHTML = `<table><thead><tr><th>Person</th><th class="n">Hours</th><th class="n">Cost</th></tr></thead><tbody>${d.map(z => `<tr><td>${H(z.who)}</td><td class="n">${z.hrs}</td><td class="n">${$0(-z.amt)}</td></tr>`).join("")}</tbody></table>`; continue; }
    if(["bank","payroll"].includes(o.src)){ el.innerHTML = (o.src === "payroll" ? `<p class="note" style="margin-top:0">Real Intuit payroll from the Chase business account (…1895), split across departments by that month's staff hours × cost an hour${""} (salaried people count once their yearly pay is typed in Costs setup). Each line below is the full payment.</p>` : "") + (d.length ? `<table><thead><tr><th>Date</th><th>Account</th><th>Paid to / from</th><th class="n">Amount</th>${o.src === "bank" ? `<th class="noprint">Sort it</th>` : ""}</tr></thead><tbody>${d.map(z => `<tr><td>${H(z.d)}</td><td>…${H(z.acct)}</td><td>${H(z.who)}<span class="sw">${H(String(z.what || "").slice(0, 120))}</span></td><td class="n">${$0(Math.abs(z.amt))}</td>
        ${o.src === "bank" ? `<td class="noprint"><button type="button" class="pen" data-bsort="${H(z.key)}|${H(z.who)}">✎ Sort</button></td>` : ""}</tr>`).join("")}</tbody></table>` : `<span class="note">Nothing to list.</span>`);
      el.querySelectorAll("[data-bsort]").forEach(b => b.onclick = e => { e.stopPropagation(); const i = b.dataset.bsort.indexOf("|"); sortCard(b.dataset.bsort.slice(0, i), b.dataset.bsort.slice(i + 1), () => { P.cache = {}; P.det = {}; pnlView(v, body); }, "acct_bank_set"); });
      continue; }
    if(o.src === "card"){ el.innerHTML = d.length ? `<table><thead><tr><th>Date</th><th>Card</th><th>Where</th><th class="n">Amount</th><th class="noprint">Sort it</th></tr></thead><tbody>${d.map(z => `<tr><td>${H(z.d)}</td><td>${H(z.home)}</td><td>${H(z.who)}<span class="sw">${H(z.what || "")}</span></td><td class="n">${$0(-z.amt)}</td>
        <td class="noprint"><button type="button" class="pen" data-csort="${H(z.key)}|${H(z.who)}">✎ Sort</button></td></tr>`).join("")}</tbody></table>` : `<span class="note">Nothing to list.</span>`;
      el.querySelectorAll("[data-csort]").forEach(b => b.onclick = e => { e.stopPropagation(); const i = b.dataset.csort.indexOf("|"); sortCard(b.dataset.csort.slice(0, i), b.dataset.csort.slice(i + 1), () => { P.cache = {}; P.det = {}; pnlView(v, body); }); });
      continue; }
    el.innerHTML = d.length ? `<table><thead><tr><th>Date</th><th>Home / vehicle</th><th>Who</th><th>What</th><th class="n">Amount</th></tr></thead><tbody>${d.map(z => `<tr><td>${H(z.d)}</td><td>${H(z.home || "")}</td><td>${H(z.who || "")}</td><td>${H(z.what || "")}${z.url ? ` <a href="${H(z.url)}" target="_blank" rel="noopener">receipt ↗</a>` : ""}${z.task ? ` <a href="${H(z.task)}" target="_blank" rel="noopener" title="${H(z.task_name || "")}">Breezeway task ↗</a>` : ""}${z.paid ? `<span class="sw">${H(z.paid)}</span>` : ""}${z.acct ? `<span class="sw">${H(z.acct)}</span>` : ""}</td><td class="n">${$0(o.kind === "cost" ? -z.amt : z.amt)}</td></tr>`).join("")}</tbody></table>${d.length >= 400 ? `<p class="note">First 400 shown.</p>` : ""}` : `<span class="note">Nothing to list.</span>`;
  }
}
const sum = (a, f) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);

// ---------------- Budgets ----------------
async function budView(v, body){
  const y = P.byear || new Date().getFullYear();
  const months = Array.from({ length:12 }, (_, i) => `${y}-${String(i + 1).padStart(2, "0")}-01`);
  body.innerHTML = `<div class="card noprint"><div class="dates"><span class="note"><b>Year</b></span>${[y - 1, y, y + 1].map(z => `<button type="button" class="chip ${z === y ? "on" : ""}" data-by="${z}">${z}</button>`).join("")}</div>
      <p class="note" style="margin:8px 0 0">Type each department's monthly <b>cost budget</b>. Under each box: what it actually cost that month (and last year). Saves as you leave the box.</p></div><div id="budb" class="card note">Loading…</div>`;
  body.querySelectorAll("[data-by]").forEach(b => b.onclick = () => { P.byear = +b.dataset.by; budView(v, body); });
  let cur, prev;
  try { [cur, prev] = await Promise.all([getPnl(`${y}-01-01`, `${y}-12-31` < today() ? `${y}-12-31` : (today() < `${y}-01-01` ? `${y}-01-01` : today()), "month"), getPnl(`${y - 1}-01-01`, `${y - 1}-12-31`, "month")]); }
  catch(e) { body.querySelector("#budb").innerHTML = `<span class="bad">${H(err(e))}</span>`; return; }
  const cost = (x, dept, m) => -sum((x.rows || []).filter(r => r.dept === dept && r.kind === "cost" && r.p === m), r => r.amt);
  const budg = {}; (cur.budgets || []).forEach(b => { if(!b.line) budg[`${b.dept}|${b.month}`] = Number(b.amt); });
  const lm = m => `${y - 1}${m.slice(4)}`;
  const el = body.querySelector("#budb"); el.className = "card bud";
  el.innerHTML = `<div class="tw"><table><thead><tr><th>Department</th>${months.map(m => `<th class="n">${fper(m, "month")}</th>`).join("")}<th class="n">Year</th></tr></thead><tbody>
    ${DEPTS.map(([k, l, i]) => { const yb = months.reduce((s, m) => s + (budg[`${k}|${m}`] || 0), 0), ya = months.reduce((s, m) => s + cost(cur, k, m), 0);
      return `<tr><td>${i} <b>${H(l)}</b><br><button type="button" class="lnk noprint" data-bfill="${k}">Fill from last year</button></td>${months.map(m => { const a = cost(cur, k, m), b = budg[`${k}|${m}`], p = cost(prev, k, lm(m));
        return `<td class="n"><input type="number" min="0" step="50" data-bud="${k}|${m}" value="${b != null ? Math.round(b) : ""}" placeholder="–">
          <small class="${b && a > b ? "bad" : ""}">${a ? "spent " + $0(a) : (m <= today() ? "spent $0" : "")}</small><small>${p ? "last yr " + $0(p) : ""}</small></td>`; }).join("")}
        <td class="n"><b>${$0(yb)}</b><small>spent ${$0(ya)}</small></td></tr>`; }).join("")}
    </tbody></table></div><p class="src">Spent = the same costs the P&amp;L adds up (Track ledger, staff hours, receipts, vehicles, subscriptions, monthly expenses).</p>`;
  el.querySelectorAll("[data-bud]").forEach(i => i.onchange = async () => { const [d, m] = i.dataset.bud.split("|"); const val = i.value === "" ? 0 : Number(i.value);
    const r = await sb.rpc("acct_budget_set", { p_dept:d, p_line:"", p_month:m, p_amount:val }); if(r.error){ await mmAlert("Not saved: " + err(r.error)); return; }
    i.style.borderColor = "var(--ac-green)"; P.cache = {}; });
  el.querySelectorAll("[data-bfill]").forEach(b => b.onclick = async () => { const k = b.dataset.bfill;
    if(!await mmConfirm(`Fill ${DN[k]}'s ${y} budget with what it cost each month of ${y - 1}? Empty months only; you can change any box after.`)) return;
    for(const m of months){ if(budg[`${k}|${m}`] != null) continue; const p = Math.round(cost(prev, k, lm(m))); if(!p) continue;
      const r = await sb.rpc("acct_budget_set", { p_dept:k, p_line:"", p_month:m, p_amount:p }); if(r.error){ await mmAlert("Not saved: " + err(r.error)); break; } }
    P.cache = {}; budView(v, body); });
}

// ---------------- Costs setup ----------------
async function setView(v, body){
  body.innerHTML = `<div id="setb" class="card note">Loading…</div>`;
  const [ex, pe, mp, ls, bo] = await Promise.all([sb.rpc("acct_expenses_list"), sb.rpc("acct_people_list"), sb.rpc("acct_map_list"), sb.rpc("acct_lease_list"), sb.rpc("acct_bonus_list")]);
  const bad = [ex, pe, mp, ls].find(r => r.error); if(bad){ body.innerHTML = `<div class="card bad">${H(err(bad.error))}</div>`; return; }
  const dsel = (val, attr) => `<select ${attr}>${DEPTS.map(([k, l]) => `<option value="${k}" ${val === k ? "selected" : ""}>${H(l)}</option>`).join("")}</select>`;
  const E = ex.data || [], PE = pe.data || [], M = mp.data || [], LS = ls.data || [], BO = bo.data || [];
  const monthly = e => e.every === "month" ? Number(e.amount) : e.every === "year" ? e.amount / 12 : e.every === "week" ? e.amount * 52 / 12 : 0;
  body.innerHTML = `
  <div class="card set"><h3 style="margin-top:0">🧾 Monthly expenses <span class="note" style="text-transform:none;letter-spacing:0">rent, insurance, phones, software… anything not in Track</span></h3>
    <div class="tw"><table><thead><tr><th>What</th><th>Department</th><th class="n">Amount</th><th>How often</th><th>From – to</th><th>Where the number came from</th><th></th></tr></thead><tbody>
    ${E.map(e => `<tr style="${e.off ? "opacity:.5" : ""}"><td><b>${H(e.name)}</b>${e.kind === "income" ? ` <span class="pill">money in</span>` : ""}${e.vendor ? `<span class="sw">${H(e.vendor)}</span>` : ""}</td><td>${H(DN[e.dept] || e.dept)}</td><td class="n">${$0(e.amount)}</td><td>${H(e.every)}${e.every !== "month" && e.every !== "once" ? `<span class="sw">≈ ${$0(monthly(e))} a month</span>` : ""}</td>
      <td>${H(e.starts)}${e.ends ? " – " + H(e.ends) : " –"}</td><td class="note">${H(e.source)}<span class="sw">${H(e.by_name || "")}</span></td><td><button type="button" class="pen" data-exed="${e.id}">✎</button></td></tr>`).join("") || `<tr><td colspan="7" class="note">None yet.</td></tr>`}
    </tbody></table></div>
    <p class="note">Monthly costs: <b>${$0(sum(E.filter(e => !e.off && e.kind !== "income"), monthly))}</b> · money in: <b>${$0(sum(E.filter(e => !e.off && e.kind === "income"), monthly))}</b></p>
    <div class="frm noprint" id="exf" data-id=""><label>What<input id="ex_n" placeholder="Office rent"></label><label>Department${dsel("company", 'id="ex_d"')}</label><label>Money in or cost?<select id="ex_k"><option value="cost">Cost</option><option value="income">Money in</option></select></label>
      <label>Amount<input id="ex_a" type="number" step="0.01"></label><label>How often<select id="ex_e"><option value="month">Every month</option><option value="year">Every year</option><option value="week">Every week</option><option value="once">One time</option></select></label>
      <label>Starts<input id="ex_s" type="date" value="${new Date().getFullYear()}-01-01"></label><label>Ends (blank = still going)<input id="ex_z" type="date"></label>
      <label>Paid to<input id="ex_v" placeholder="Vendor"></label><label>Where the number came from<input id="ex_src" placeholder="Lease page 2 / Visa statement Nov"></label>
      <label class="note"><span><input type="checkbox" id="ex_off" style="width:auto;min-height:0"> Stopped</span></label>
      <button type="button" class="btn2 pri" id="ex_save">Add it</button></div></div>

  <div class="card set"><h3 style="margin-top:0">🔑 Lease homes <span class="note" style="text-transform:none;letter-spacing:0">Track doesn't hold lease rent, so type it here once</span></h3>
    <p class="note">Leasing earns a fee on each home's monthly rent: 10% unless you change it ("Leasing with Advantage Mgmt": "For only 10% of the monthly rent"). The P&amp;L books it as Leasing money in, every day the lease runs.</p>
    <div class="tw"><table><thead><tr><th>Home</th><th>Tenant</th><th>Monthly rent</th><th>Fee %</th><th class="n">Fee a month</th><th>Lease from – to</th><th>Where the rent came from</th><th></th></tr></thead><tbody>
    ${LS.map(l => `<tr style="${l.active ? "" : "opacity:.55"}"><td><b>${H(l.home)}</b>${l.active ? "" : `<span class="sw">not active in Track</span>`}</td><td>${H(l.tenant || "–")}</td>
      <td><input type="number" step="1" min="0" data-lr="${H(l.home)}" value="${l.rent ?? ""}" placeholder="rent" style="max-width:110px"></td>
      <td><input type="number" step="0.5" min="0" max="100" data-lp="${H(l.home)}" value="${l.pct ?? 10}" style="max-width:70px"></td>
      <td class="n">${l.rent ? $0(l.rent * (l.pct ?? 10) / 100) : "–"}</td>
      <td><input type="date" data-ls="${H(l.home)}" value="${l.starts || ""}" style="max-width:140px"> <input type="date" data-le="${H(l.home)}" value="${l.ends || ""}" style="max-width:140px"></td>
      <td><input data-lsrc="${H(l.home)}" value="${H(l.source || "")}" placeholder="Lease agreement / Advantage statement"></td>
      <td><button type="button" class="btn2 sm" data-lsave="${H(l.home)}">Save</button></td></tr>`).join("") || `<tr><td colspan="8" class="note">No lease homes.</td></tr>`}
    </tbody></table></div>
    <p class="note">Lease fees a month: <b>${$0(sum(LS.filter(l => l.rent), l => l.rent * (l.pct ?? 10) / 100))}</b> from ${LS.filter(l => l.rent).length} of ${LS.filter(l => l.active).length} lease homes.</p></div>

  <div class="card set"><h3 style="margin-top:0">👥 Staff cost an hour <span class="note" style="text-transform:none;letter-spacing:0">only admins + the accountant see this</span></h3>
    <p class="note">Hours come from hub clock-ins. Put each person's cost an hour (pay plus payroll taxes if you want the full cost). Salaried people and owners: type <b>yearly pay</b> instead; it is spread over every day and split the way the Split column shows. Blank = left out of the P&amp;L.</p>
    <div class="tw"><table><thead><tr><th>Person</th><th>Department</th><th class="n">Hours, last 30 days</th><th>Cost an hour</th><th>Yearly pay</th><th>Split</th><th>Where it came from</th><th></th></tr></thead><tbody>
    ${PE.map(p => `<tr><td><b>${H(p.name)}</b>${p.salaried ? ` <span class="pill b">salaried</span>` : ""}</td><td>${dsel(p.dept, `data-pd="${p.id}"`)}</td><td class="n">${p.hours30 ?? "–"}</td>
      <td><input type="number" step="0.01" min="0" data-pc="${p.id}" value="${p.cost_hr ?? ""}" placeholder="not set" style="max-width:110px"></td>
      <td><input type="number" step="100" min="0" data-py="${p.id}" value="${p.cost_year ?? ""}" placeholder="${p.salaried ? "not set" : "–"}" style="max-width:120px"></td>
      <td class="note">${(p.split || []).length ? p.split.map(s => `${H(DN[s.dept] || s.dept)} ${Math.round(s.share * 100)}%`).join(", ") : "100% " + H(DN[p.dept] || p.dept)}</td>
      <td><input data-ps="${p.id}" value="${H(p.source || "")}" placeholder="Pay rate sheet"></td><td><button type="button" class="btn2 sm" data-psave="${p.id}">Save</button></td></tr>`).join("")}
    </tbody></table></div></div>

  <div class="card set"><h3 style="margin-top:0">🎁 Bonuses <span class="note" style="text-transform:none;letter-spacing:0">a bonus can count in a different department than the person's pay</span></h3>
    <p class="note" style="margin-top:0">Example: Jeff's pay is Owner relations, his bonus on reservations at the homes he brought in is Reservations. Add it on the day it was paid. If it was paid through payroll, it comes out of the payroll split so it isn't counted twice.</p>
    <div class="frm" id="bof"><label>Person<select id="bo_u">${PE.map(p => `<option value="${p.id}" ${/^jeff/i.test(p.name) ? "selected" : ""}>${H(p.name)}</option>`).join("")}</select></label>
      <label>Paid on<input type="date" id="bo_d"></label><label>Amount<input type="number" step="0.01" min="0" id="bo_a" style="max-width:120px"></label>
      <label>Counts in${dsel("reservations", 'id="bo_dep"')}</label><label>What for<input id="bo_w" placeholder="Reservation bonus, Q4 2026"></label>
      <label>Where the number came from<input id="bo_s" placeholder="Payroll Dec 12 / bonus sheet"></label><button type="button" class="btn2 pri" id="bo_save">Add bonus</button></div>
    ${BO.length ? `<div class="tw"><table><thead><tr><th>Paid on</th><th>Person</th><th class="n">Amount</th><th>Counts in</th><th>What for</th><th>Source</th><th></th></tr></thead><tbody>${BO.map(b => `<tr><td>${H(b.day)}</td><td>${H(b.name)}</td><td class="n">${$0(b.amount)}</td><td>${H(DN[b.dept] || b.dept)}</td><td>${H(b.what || "")}</td><td class="note">${H(b.source)}</td><td><button type="button" class="lnk" data-booff="${b.id}">Take off</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="note">No bonuses yet.</p>`}</div>

  <details class="card set"><summary><b>🏦 Track accounts → P&amp;L lines</b> <span class="note">which Track account shows where (${M.filter(m => m.kind !== "skip").length} counted, ${M.filter(m => m.kind === "skip").length} left out as money that only passes through)</span></summary>
    <div class="tw" style="margin-top:8px"><table><thead><tr><th>Track account</th><th class="n">Last 12 months</th><th>Counts as</th><th>Department</th><th>P&amp;L line</th><th></th></tr></thead><tbody>
    ${M.map(m => `<tr style="${m.active ? "" : "opacity:.55"}"><td>${H(m.code)} ${H(m.name)}<span class="sw">${H(m.category)}${m.active ? "" : " · switched off in Track"}</span></td><td class="n">${m.last12 == null ? "" : $0(m.last12)}</td>
      <td><select data-mk="${m.id}">${["income","cost","skip"].map(k => `<option value="${k}" ${m.kind === k ? "selected" : ""}>${k === "skip" ? "Leave out" : k === "income" ? "Money in" : "Cost"}</option>`).join("")}</select></td>
      <td>${dsel(m.dept || "company", `data-md="${m.id}"`)}</td><td><input data-ml="${m.id}" value="${H(m.line || m.name)}"></td><td><button type="button" class="btn2 sm" data-msave="${m.id}">Save</button></td></tr>`).join("")}
    </tbody></table></div></details>`;
  const go = async (fn, a, b) => { if(b) b.disabled = true; const r = await sb.rpc(fn, a); if(b) b.disabled = false; if(r.error){ await mmAlert("Not saved: " + err(r.error)); return false; } P.cache = {}; return true; };
  body.querySelectorAll("[data-exed]").forEach(b => b.onclick = () => { const e = E.find(z => String(z.id) === b.dataset.exed); if(!e) return; const f = body.querySelector("#exf"); f.dataset.id = e.id;
    const s = (id, v) => body.querySelector(id).value = v ?? ""; s("#ex_n", e.name); s("#ex_d", e.dept); s("#ex_a", e.amount); s("#ex_e", e.every); s("#ex_s", e.starts); s("#ex_z", e.ends); s("#ex_v", e.vendor); s("#ex_src", e.source); s("#ex_k", e.kind || "cost");
    body.querySelector("#ex_off").checked = !!e.off; body.querySelector("#ex_save").textContent = "Save changes"; f.scrollIntoView({ block:"center" }); });
  body.querySelector("#ex_save").onclick = async e => { const g = id => body.querySelector(id).value.trim(); const id = body.querySelector("#exf").dataset.id;
    const p = { name:g("#ex_n"), dept:g("#ex_d"), line:g("#ex_n"), amount:g("#ex_a"), every:g("#ex_e"), starts:g("#ex_s"), ends:g("#ex_z"), vendor:g("#ex_v"), source:g("#ex_src"), kind:g("#ex_k"), off:body.querySelector("#ex_off").checked };
    if(!p.name || !p.amount || !p.source){ await mmAlert("Fill in what it is, the amount and where the number came from."); return; }
    if(await go("acct_expense_save", { p_id:id ? Number(id) : null, p }, e.target)) setView(v, body); };
  body.querySelector("#bo_save").onclick = async e => { const g = id => body.querySelector(id).value.trim();
    if(!g("#bo_d") || !g("#bo_a") || !g("#bo_s")){ await mmAlert("Fill in the day, the amount and where the number came from."); return; }
    if(await go("acct_bonus_save", { p:{ user_id:g("#bo_u"), day:g("#bo_d"), amount:Number(g("#bo_a")), dept:g("#bo_dep"), what:g("#bo_w"), source:g("#bo_s") } }, e.target)) setView(v, body); };
  body.querySelectorAll("[data-booff]").forEach(b => b.onclick = async () => { const x = BO.find(z => String(z.id) === b.dataset.booff); if(!x || !(await mmConfirm(`Take off ${x.name}'s ${$0(x.amount)} bonus?`))) return;
    if(await go("acct_bonus_save", { p:{ ...x, off:true } }, b)) setView(v, body); });
  body.querySelectorAll("[data-psave]").forEach(b => b.onclick = async () => { const id = b.dataset.psave; const c = body.querySelector(`[data-pc="${id}"]`).value, y = body.querySelector(`[data-py="${id}"]`).value;
    if(await go("acct_people_set2", { p_user:id, p_cost:c === "" ? null : Number(c), p_year:y === "" ? null : Number(y), p_dept:body.querySelector(`[data-pd="${id}"]`).value, p_source:body.querySelector(`[data-ps="${id}"]`).value || null }, b)) { b.textContent = "Saved ✓"; } });
  body.querySelectorAll("[data-lsave]").forEach(b => b.onclick = async () => { const h = b.dataset.lsave, q = a => body.querySelector(`[${a}="${CSS.escape(h)}"]`);
    const rent = q("data-lr").value, pct = q("data-lp").value;
    if(rent && !q("data-lsrc").value.trim()){ await mmAlert("Say where the rent number came from."); return; }
    if(await go("acct_lease_set", { p_home:h, p_rent:rent === "" ? null : Number(rent), p_pct:pct === "" ? 10 : Number(pct), p_starts:q("data-ls").value || null, p_ends:q("data-le").value || null, p_source:q("data-lsrc").value || null }, b)) setView(v, body); });
  body.querySelectorAll("[data-msave]").forEach(b => b.onclick = async () => { const id = b.dataset.msave;
    if(await go("acct_map_set", { p_account:Number(id), p_line:body.querySelector(`[data-ml="${id}"]`).value, p_dept:body.querySelector(`[data-md="${id}"]`).value, p_kind:body.querySelector(`[data-mk="${id}"]`).value, p_note:null }, b)) b.textContent = "Saved ✓"; });
}

// ---------------- sort a card charge ----------------
function sortCard(key, merchant, done, rpc){
  const d = document.createElement("div"); d.className = "acdlg";
  const base = String(merchant).replace(/[#*]?\s*\d[\d\-]*.*$/, "").trim() || merchant;
  d.innerHTML = `<div class="box"><h3 style="margin:0 0 8px">Sort this charge</h3><p class="note" style="margin:0 0 10px">${H(merchant)}</p>
    <div class="frm"><label>Department<select id="cs_d">${DEPTS.map(([k, l]) => `<option value="${k}">${H(l)}</option>`).join("")}</select></label>
      <label>P&amp;L line<input id="cs_l" placeholder="Supplies, Fuel, Legal…"></label></div>
    <label class="note" style="display:flex;gap:6px;align-items:center;margin:10px 0"><input type="checkbox" id="cs_all" checked style="width:auto;min-height:0"> Every charge whose name starts with "<b>${H(base)}</b>"</label>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn2" id="cs_x">Cancel</button><button type="button" class="btn2 pri" id="cs_ok">Save</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector("#cs_x").onclick = () => d.remove(); d.onclick = e => { if(e.target === d) d.remove(); };
  d.querySelector("#cs_ok").onclick = async () => { const dept = d.querySelector("#cs_d").value, line = d.querySelector("#cs_l").value.trim();
    if(!line){ await mmAlert("Type the P&L line (what it was for)."); return; }
    const all = d.querySelector("#cs_all").checked;
    const r = await sb.rpc(rpc || "acct_card_set", { p_key:key, p_dept:dept, p_line:line, p_rule:all ? base.replace(/[%_]/g, "") + "%" : null });
    if(r.error){ await mmAlert("Not saved: " + err(r.error)); return; } d.remove(); done && done(); };
}

function explainCard(l, done){   // sort one charge + say what it was (Brandon 2026-12-04: "a shell for the truck")
  const d = document.createElement("div"); d.className = "acdlg";
  const base = String(l.merchant).replace(/[#*]?\s*\d[\d\-]*.*$/, "").trim() || l.merchant;
  d.innerHTML = `<div class="box"><h3 style="margin:0 0 4px">What was this?</h3><p class="note" style="margin:0 0 10px">${H(l.day)} · ${H(l.who || "")} · ${H(l.merchant)} · <b>${$0(l.amt)}</b></p>
    <label>What it was<textarea id="ce_n" rows="2" placeholder="Shell (topper) for the white F-150"></textarea></label>
    <div class="frm" style="margin-top:8px"><label>Department<select id="ce_d">${DEPTS.map(([k, t]) => `<option value="${k}" ${l.dept === k ? "selected" : ""}>${H(t)}</option>`).join("")}</select></label>
      <label>P&amp;L line<input id="ce_l" value="${H(l.line && !/not sorted/i.test(l.line) ? l.line : "")}" placeholder="Truck shell, Fuel, Supplies…"></label>
      <label>Spread the cost over<select id="ce_m"><option value="">this month only</option>${[3,6,12,24,36,60].map(n => `<option value="${n}">${n} months</option>`).join("")}</select></label></div>
    <p class="note" style="margin:6px 0 0">Spread big one-off buys (a truck shell, a yearly policy) so one month's P&amp;L doesn't take the whole hit.</p>
    <label class="note" style="display:flex;gap:6px;align-items:center;margin:10px 0"><input type="checkbox" id="ce_all" style="width:auto;min-height:0"> Also sort every charge whose name starts with "<b>${H(base)}</b>" this way</label>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn2" id="ce_x">Cancel</button><button type="button" class="btn2 pri" id="ce_ok">Save</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector("#ce_x").onclick = () => d.remove(); d.onclick = e => { if(e.target === d) d.remove(); };
  d.querySelector("#ce_ok").onclick = async () => { const note = d.querySelector("#ce_n").value.trim(), line = d.querySelector("#ce_l").value.trim(), m = d.querySelector("#ce_m").value;
    if(!note){ await mmAlert("Say what it was."); return; } if(!line){ await mmAlert("Type the P&L line (what kind of cost it is)."); return; }
    const r = await sb.rpc("acct_card_explain", { p_key:l.key, p_dept:d.querySelector("#ce_d").value, p_line:line, p_note:note, p_months:m ? +m : null,
      p_rule:d.querySelector("#ce_all").checked ? base.replace(/[%_]/g, "") + "%" : null });
    if(r.error){ await mmAlert("Not saved: " + err(r.error)); return; } d.remove(); done && done(); };
}

// ---------------- Card watch ----------------
function csvRows(t){   // keeps every field's text exactly (the line key depends on it)
  const out = []; let row = [], f = "", q = false;
  t = t.replace(/^\uFEFF/, "");
  for(let i = 0; i < t.length; i++){ const c = t[i];
    if(q){ if(c === '"'){ if(t[i + 1] === '"'){ f += '"'; i++; } else q = false; } else f += c; continue; }
    if(c === '"') q = true; else if(c === ","){ row.push(f); f = ""; } else if(c === "\n" || c === "\r"){ if(c === "\r" && t[i + 1] === "\n") i++; row.push(f); out.push(row); row = []; f = ""; } else f += c; }
  if(f !== "" || row.length){ row.push(f); out.push(row); }
  return out.filter(r => r.some(x => x !== ""));
}
const CW = { days:90, all:false, who:"", flag:"", show:"open" };
const FLAGS = { no_shift:["🕒","Not on the clock that day","bought on a day they didn't clock in (or the day before)"],
  personal_type:["🍔","Looks personal","restaurants, entertainment, travel, subscriptions and other personal-type stores"],
  out_of_state:["🗺️","Out of state","bought outside Utah (online stores left out where the statement shows a phone or website)"],
  fuel:["⛽","Fuel to check","over $150 at once, or 3+ fuel stops on one card in a day"],
  no_receipt:["🧾","No receipt in the hub","$75+ at a store with no Breezeway receipt photo of the same amount within 4 days"],
  big_store:["🛒","Big store order","$300+ at Amazon, Walmart, Costco or Target: check what was bought"] };
async function watchView(v, body){
  const to = new Date().toISOString().slice(0, 10), from = add(to, -CW.days);
  body.innerHTML = `<div class="card noprint"><div class="dates"><span class="note"><b>Look back</b></span>${[[30,"30 days"],[90,"90 days"],[180,"6 months"],[365,"12 months"]].map(([n, l]) => `<button type="button" class="chip ${CW.days === n ? "on" : ""}" data-cwd="${n}">${l}</button>`).join("")}
      <span class="sp"></span><label class="btn2" style="cursor:pointer">⬆ Upload Capital One download (.csv)<input type="file" id="cwup" accept=".csv,text/csv" style="display:none"></label>
      <label class="note" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="cwall" ${CW.all ? "checked" : ""} style="width:auto;min-height:0"> Include Brandon's and Kimberley B.'s cards</label></div></div><div id="cwb" class="card note">Checking every charge…</div>`;
  body.querySelectorAll("[data-cwd]").forEach(b => b.onclick = () => { CW.days = +b.dataset.cwd; watchView(v, body); });
  body.querySelector("#cwall").onchange = e => { CW.all = e.target.checked; watchView(v, body); };
  body.querySelector("#cwup").onchange = async e => { const f = e.target.files[0]; if(!f) return;
    const rows = csvRows(await f.text()); const h = rows.shift() || [];
    const ix = n => h.findIndex(c => c.trim().toLowerCase() === n);
    const I = { td:ix("transaction date"), pd:ix("posted date"), card:ix("card no."), desc:ix("description"), cat:ix("category"), debit:ix("debit"), credit:ix("credit") };
    if(Object.values(I).some(i => i < 0)){ await mmAlert("That doesn't look like a Capital One transaction download. In Capital One: Transactions ▸ Download ▸ CSV."); e.target.value = ""; return; }
    const out = rows.filter(r => r.length >= h.length - 1 && r[I.td]).map(r => Object.fromEntries(Object.entries(I).map(([k, i]) => [k, r[i] ?? ""])));
    const rr = await sb.rpc("acct_card_upload", { p_rows:out, p_file:f.name }); e.target.value = "";
    if(rr.error){ await mmAlert("Not loaded: " + err(rr.error)); return; }
    await mmAlert(`Loaded ${rr.data.new} new charge${rr.data.new === 1 ? "" : "s"} (${rr.data.rows} in the file, ${rr.data.from} – ${rr.data.to}). Lines already in the hub were skipped.`);
    P.cache = {}; watchView(v, body); };
  const r = await sb.rpc("acct_card_watch", { p_from:from, p_to:to, p_all:CW.all });
  const el = body.querySelector("#cwb"); if(!el) return;
  if(r.error){ el.innerHTML = `<span class="bad">${H(err(r.error))}</span>`; return; }
  const x = r.data, L = x.lines || [], PPL = (x.people || []).filter(p => p.n);
  const open = l => !l.review;
  const rows = L.filter(l => (!CW.who || l.card === CW.who) && (!CW.flag || l.flags.includes(CW.flag)) && (CW.show === "all" || (CW.show === "open" ? open(l) : l.review === CW.show)));
  const cnt = f => L.filter(l => open(l) && (!CW.who || l.card === CW.who) && l.flags.includes(f)).length;
  el.className = "";
  el.innerHTML = `<div class="tiles">${PPL.map(p => `<button type="button" class="tile${CW.who === p.card ? " on" : ""}" data-cww="${p.card}"><b>${p.flagged}</b><span>${H(p.who)} <span class="note">…${H(p.card)}</span></span>
        <small>to look at · ${p.n} charges · ${$0(p.amt)}${Number(p.personal) ? ` · <span class="bad">${$0(p.personal)} personal</span>` : ""}</small></button>`).join("")}</div>
    <div class="card"><h3 style="margin-top:0">What to check <span class="note" style="text-transform:none;letter-spacing:0">tap a box above for one person</span></h3>
      <div class="seg">${Object.entries(FLAGS).map(([k, [i, l]]) => `<button type="button" class="${CW.flag === k ? "on" : ""}" data-cwf="${k}" title="${H(FLAGS[k][2])}">${i} ${l} (${cnt(k)})</button>`).join("")}</div>
      <div class="seg">${[["open","Not looked at"],["ask","Asked them"],["personal","Personal"],["ok","OK'd"],["all","All"]].map(([k, l]) => `<button type="button" class="${CW.show === k ? "on" : ""}" data-cws="${k}">${l}</button>`).join("")}</div>
      <div class="tw"><table><thead><tr><th>Date</th><th>Who</th><th>Where</th><th class="n">Amount</th><th>Why it's here</th><th class="noprint"></th></tr></thead><tbody>
      ${rows.slice(0, 400).map(l => `<tr><td>${H(l.day)}</td><td>${H(l.who)}</td><td>${H(l.merchant)}<span class="sw">${H(l.place || "")}${l.line ? " · " + H(l.line) : ""}</span></td><td class="n">${$0(l.amt)}</td>
        <td>${l.flags.map(f => `<span class="pill o" title="${H(FLAGS[f] ? FLAGS[f][2] : f)}">${FLAGS[f] ? FLAGS[f][0] + " " + FLAGS[f][1] : H(f)}</span>`).join(" ")}
          ${l.review ? `<div class="note">${l.review === "ok" ? "✓ OK" : l.review === "ask" ? "❓ Asked them" : "💸 Personal"}${l.note ? ": " + H(l.note) : ""} <span class="sw">${H(l.rby || "")} · ${l.rat ? new Date(l.rat).toLocaleDateString() : ""}</span></div>` : ""}</td>
        <td class="noprint" style="white-space:nowrap"><button type="button" class="btn2 sm" data-cwe="${H(l.key)}" title="Sort it and say what it was">🏷 What was it?</button> ${["ok","ask","personal"].map(k => `<button type="button" class="btn2 sm" data-cwr="${H(l.key)}|${k}" title="${k === "ok" ? "This is fine" : k === "ask" ? "Ask them about it" : "Personal: they should pay it back"}">${k === "ok" ? "✓" : k === "ask" ? "❓" : "💸"}</button>`).join(" ")}${l.review ? ` <button type="button" class="lnk" data-cwr="${H(l.key)}|">undo</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="6" class="note">Nothing to check here.</td></tr>`}
      </tbody></table></div>${rows.length > 400 ? `<p class="note">First 400 shown.</p>` : ""}
      <p class="src">Card lines from Capital One (loaded through ${H(x.loaded_to || "–")}). Shift check uses hub clock-ins and Moose Time / Hubstaff days from ${H(x.shift_from || "–")}; people who don't clock in (salaried) aren't shift-checked. Receipt check uses Breezeway receipt photos from ${H(x.rcpt_from || "–")}.
      The hub never contacts anyone: "❓ Ask them" only notes that you will.</p></div>`;
  el.querySelectorAll("[data-cww]").forEach(b => b.onclick = () => { CW.who = CW.who === b.dataset.cww ? "" : b.dataset.cww; watchView(v, body); });
  el.querySelectorAll("[data-cwf]").forEach(b => b.onclick = () => { CW.flag = CW.flag === b.dataset.cwf ? "" : b.dataset.cwf; watchView(v, body); });
  el.querySelectorAll("[data-cws]").forEach(b => b.onclick = () => { CW.show = b.dataset.cws; watchView(v, body); });
  el.querySelectorAll("[data-cwe]").forEach(b => b.onclick = () => { const l = L.find(z => z.key === b.dataset.cwe); if(l) explainCard(l, () => { P.cache = {}; watchView(v, body); }); });
  el.querySelectorAll("[data-cwr]").forEach(b => b.onclick = async () => { const [key, k] = b.dataset.cwr.split("|"); let note = null;
    if(k === "ask" || k === "personal"){ note = await mmAsk(k === "ask" ? "What do you want to ask them?" : "Why is it personal? (amount to pay back, etc.)"); if(!note) return; }
    const rr = await sb.rpc("acct_card_review", { p_key:key, p_review:k || null, p_note:note }); if(rr.error){ await mmAlert("Not saved: " + err(rr.error)); return; }
    watchView(v, body); });
}

// ---------------- Health (are the numbers up to date?) ----------------
async function healthStrip(el){
  const r = await sb.rpc("acct_health"); if(!el || !el.isConnected || r.error) return;
  const h = r.data, t = today(), age = s => s.last ? Math.round((pd(t) - pd(s.last)) / 864e5) : null;
  el.innerHTML = `<div class="card" style="padding:12px 16px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><b style="margin-right:6px">Up to date?</b><button type="button" class="btn2 sm" style="margin-right:6px" onclick="window.acctPnl && acctPnl.update()">📥 Update missing data</button>
    ${h.sources.map(s => { const a = age(s), ok = a != null && a <= s.max_days;
      return `<span class="pill" title="${H(s.how)}" style="background:${ok ? "#e7f3e3" : "#fdecea"};color:${ok ? "#1e5a24" : "#9b1c1c"}">${ok ? "✓" : "⚠"} ${H(s.name)}: ${s.last ? fper(s.last, "day") : "none"}</span>`; }).join("")}</div>
    ${(h.todo || []).length ? `<details style="margin-top:8px"${(h.todo || []).length ? "" : ""}><summary><b>${h.todo.length} thing${h.todo.length === 1 ? "" : "s"} to keep the numbers right</b></summary><ul class="smart" style="margin:6px 0 0;padding-left:20px">
      ${h.todo.map(x => `<li><b>${H(x.what)}</b> <span class="note">${H(x.why)}</span>${x.go ? ` <a href="${H(x.go)}">Fix it →</a>` : ""}</li>`).join("")}</ul></details>` : ""}</div>`;
}

// ---------------- Tech stack pop-up + ZPoint owner advertising ----------------
const TECHCUT = [
  ["Hubstaff", "$362 (Nov 11)", "Cancelled Nov 23; ends Dec 11. Clock-ins, schedules and PTO run in the hub. Make sure no charge comes after Dec 11."],
  ["Key Cafe (cancel)", "$59 (Oct 23)", "Only Pioche Village used it and we let Pioche go. Still being charged."],
  ["Asana", "~$220 a month", "Check lists moved to the hub Nov 9 (Asana project archived). Only a weekly read of old projects and Porsha's HOA project is left."],
  ["Touch Stay / StayFi", "–", "Guest books moved to the hub (Tools ▸ Guest books); Touch Stay paused Nov 1."],
  ["Nextiva (phones)", "~$687 a month", "Calls run through Track Pulse. Check which numbers still ring on Nextiva."],
  ["Matterport", "$8,366 (Feb)", "Yearly 3D tours, booked with Advertising fees like Estabrook photos. Optional in the 2027 terms (\"may be included at MANAGER's discretion\")."],
  ["Elfsight", "$288 (Feb 2026)", "Website widget. Brandon thinks it was cancelled: watch that it doesn't renew in Feb 2027."],
  ["Scribe, TinyPNG", "$596 + $39 (yearly)", "Small yearly tools; check if anyone still uses them before they renew."],
  ["SiriusXM, Scribd", "~$26 + ~$13 a month", "Look personal."],
  ["Autohost", "~$1,080 a month", "KEEP: guest ID + background checks. Counted as a Reservations cost now, not Tech."]
];
async function techStack(){
  let dlg = document.getElementById("techdlg");
  if(!dlg){ dlg = document.createElement("dialog"); dlg.id = "techdlg"; dlg.className = "acct"; dlg.style.cssText = "max-width:980px;width:94vw;border:none;border-radius:16px;padding:0";
    document.body.appendChild(dlg); dlg.addEventListener("click", e => { if(e.target === dlg) dlg.close(); }); }
  dlg.innerHTML = `<div style="padding:18px 20px"><div class="note">Adding it up…</div></div>`; dlg.showModal();
  const r = await sb.rpc("acct_tech_stack");
  if(r.error){ dlg.innerHTML = `<div style="padding:18px 20px" class="bad">${H(err(r.error))}</div>`; return; }
  const T = r.data, C = T.card || [], TL = T.tools || [];
  const onCard = new Set(C.map(c => c.line.toLowerCase()));
  const extra = TL.filter(t => Number(t.monthly) > 0 && !C.some(c => c.line.toLowerCase().includes(String(t.name).toLowerCase().split(" ")[0])));
  const total = sum(C, c => c.monthly) + sum(extra, t => t.monthly);
  dlg.innerHTML = `<div style="padding:18px 20px"><div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0">💻 Tech stack</h3><span class="sp" style="flex:1"></span><button type="button" class="btn2" data-tclose>✕ Close</button></div>
    <div class="tiles" style="margin-top:10px"><div class="tile"><b>${$0(total)}</b><span>A month (average of ${fper(T.from, "month")} – ${fper(T.to, "month")})</span></div>
      <div class="tile"><b>${$0(total * 12)}</b><span>A year at that pace</span></div><div class="tile"><b>${C.length + extra.length}</b><span>Tools</span></div></div>
    <div class="tw"><table><thead><tr><th>Tool</th><th class="n">A month</th><th class="n">This year</th><th>Last charge</th><th>Plan / note</th></tr></thead><tbody>
    ${C.map(c => { const t = TL.find(x => c.line.toLowerCase().includes(String(x.name).toLowerCase().split(" ")[0]));
      return `<tr><td><b>${H(c.line)}</b><span class="sw">${H(c.merchants)}</span></td><td class="n">${$0(c.monthly)}</td><td class="n">${$0(c.ytd)}</td><td>${H(c.last_charge || "–")}</td><td class="note">${t ? H((t.plan || "") + (t.billing ? " · " + t.billing : "")) : ""}</td></tr>`; }).join("")}
    ${extra.map(t => `<tr><td><b>${H(t.name)}</b><span class="sw">from Tools &amp; costs (not found on the card)</span></td><td class="n">${$0(t.monthly)}</td><td class="n">–</td><td>–</td><td class="note">${H((t.plan || "") + " · " + (t.billing || ""))}${t.source ? `<span class="sw">${H(t.source)}</span>` : ""}</td></tr>`).join("")}
    </tbody></table></div>
    ${(T.recent || []).length ? `<p class="note"><b>New on the card in the last 60 days:</b> ${T.recent.map(x => `${H(x.merchant)} (${$0(x.amt)}, since ${H(x.first_seen)})`).join(" · ")}</p>` : ""}
    <h3 style="margin:14px 0 6px">✂️ Could we drop it? <span class="note" style="text-transform:none;letter-spacing:0">Brandon 2026-12-03: "slowly lose our tech stack for the stuff we dont need"</span></h3>
    <div class="tw"><table><thead><tr><th>Tool</th><th class="n">Cost</th><th>Why it might go</th></tr></thead><tbody>
    ${TECHCUT.map(x => `<tr><td><b>${H(x[0])}</b></td><td class="n">${H(x[1])}</td><td>${H(x[2])}</td></tr>`).join("")}</tbody></table></div>
    <p class="src">Card charges sorted to the Tech department (Capital One) + Reports ▸ Tools &amp; costs. Tools paid on your or Kimberley's card that aren't sorted yet don't show here until they're sorted (Card watch ▸ ✎ Sort).</p></div>`;
  dlg.querySelector("[data-tclose]").onclick = () => dlg.close();
}
async function ownerAds(el){
  const r = await sb.rpc("acct_owner_ads"); if(!el || !el.isConnected) return;
  if(r.error){ el.innerHTML = `<span class="bad">${H(err(r.error))}</span>`; return; }
  const A = r.data, CP = A.campaigns || [], cardTot = sum(A.card || [], c => c.amt);
  const homes = CP.flatMap(c => c.homes.map(h => ({ ...h, camp:c.name }))), comm = sum(homes, h => h.commission), fees = sum(homes, h => h.fees);
  el.innerHTML = `<h3 style="margin-top:0">📣 ZPoint owner advertising: did it pay back?</h3>
    <div class="tiles"><div class="tile"><b>${$0(sum(CP, c => c.cost))}</b><span>Campaign cost (OwnerPoint dashboard)</span></div>
      <div class="tile"><b>${$0(cardTot)}</b><span>Paid to ZPoint on the card this year</span></div>
      <div class="tile"><b>${homes.length}</b><span>Homes signed from it</span></div>
      <div class="tile"><b class="pos">${$0(comm + fees)}</b><span>Those homes earned us (last 12 months)</span></div></div>
    <div class="tw"><table><thead><tr><th>Campaign</th><th class="n">Cost</th><th class="n">Inquiries</th><th>Homes signed</th><th class="n">Cost a home</th><th class="n">Earned since (12 mo)</th></tr></thead><tbody>
    ${CP.map(c => `<tr><td><b>${H(c.name)}</b><span class="sw">${H(c.start || "")} – ${H(c.end || "")}</span></td><td class="n">${c.cost ? $0(c.cost) : "–"}</td><td class="n">${c.inquiries ?? "–"}${c.qr ? ` + ${c.qr} QR` : ""}</td>
      <td>${c.homes.map(h => `${H(h.home)}${h.still ? "" : " <span class='warn'>left</span>"}`).join(", ") || "–"}</td><td class="n">${c.cost && c.homes.length ? $0(c.cost / c.homes.length) : "–"}</td>
      <td class="n">${c.homes.length ? $0(sum(c.homes, h => h.commission + h.fees)) : "–"}</td></tr>`).join("")}</tbody></table></div>
    <p class="note">"Earned" = commission plus guest and owner fees Track charged at those homes in the last 12 months (cleaning fees are mostly passed to cleaners). Track's copy for June–September is still loading, so these will rise. Owner inquiries still open: ${A.inquiries?.new ?? 0} new, ${A.inquiries?.contacted ?? 0} contacted, ${A.inquiries?.signed ?? 0} signed.</p>
    <p class="src">OwnerPoint campaign dashboards (read 2026-11-23, Owners ▸ Owner campaigns); Capital One (OWNERPOINT/ANSWERPOINT, CONTACTPOINT); Track ledger by home.</p>`;
}

// ---------------- Upcharges ----------------
const UP = { pre:"ytd" };
const UPRE = { ytd:["This year", () => [new Date().getFullYear() + "-01-01", today()]], q:["Last 3 months", () => [add(today(), -91), today()]],
  m:["Last month", () => { const d = new Date(); return [iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)), iso(new Date(d.getFullYear(), d.getMonth(), 0))]; }] };
async function upView(v, body){
  const [f, t] = UPRE[UP.pre][1]();
  body.innerHTML = `<div class="card noprint"><div class="dates">${Object.entries(UPRE).map(([k, [l]]) => `<button type="button" class="chip ${UP.pre === k ? "on" : ""}" data-upp="${k}">${l}</button>`).join("")}<span class="sp"></span><span class="note">${H(f)} – ${H(t)}</span></div></div><div id="upb" class="card note">Adding it up…</div>`;
  body.querySelectorAll("[data-upp]").forEach(b => b.onclick = () => { UP.pre = b.dataset.upp; upView(v, body); });
  const r = await sb.rpc("acct_upcharges_report", { p_from:f, p_to:t }); const el = body.querySelector("#upb"); if(!el) return;
  if(r.error){ el.innerHTML = `<span class="bad">${H(err(r.error))}</span>`; return; }
  const R = (r.data.rows || []).map(x => { const cost = Number(x.track_cost || 0) + Number(x.card_cost || 0) + Number(x.labor || 0), inc = Number(x.income || 0);
    return { ...x, cost, inc, keep:inc - cost, pct:inc ? (inc - cost) / inc * 100 : null }; });
  const lose = R.filter(x => x.keep < -50), thin = R.filter(x => x.keep >= -50 && x.cost > 0 && x.pct != null && x.pct < 20);
  el.className = "";
  el.innerHTML = `<div class="tiles"><div class="tile"><b>${$0(sum(R, x => x.inc))}</b><span>Charged for these services</span></div><div class="tile"><b>${$0(sum(R, x => x.cost))}</b><span>What they cost us</span></div>
      <div class="tile"><b class="${sum(R, x => x.keep) >= 0 ? "pos" : "neg"}">${$0(sum(R, x => x.keep))}</b><span>We keep</span></div><div class="tile"><b class="${lose.length ? "neg" : "pos"}">${lose.length}</b><span>Services losing money</span></div></div>
    ${lose.length || thin.length ? `<div class="card"><h3 style="margin-top:0">Little wins to look at</h3><ul class="smart" style="margin:0;padding-left:20px">
      ${lose.map(x => `<li><span class="bad">${H(x.name)}: costs ${$0(x.cost)}, we charge ${$0(x.inc)} (${$0(x.keep)}).</span> ${x.note ? `<span class="note">${H(x.note)}</span>` : ""}</li>`).join("")}
      ${thin.map(x => `<li><span class="warn">${H(x.name)}: we keep only ${Math.round(x.pct)}% (${$0(x.keep)}).</span></li>`).join("")}</ul></div>` : ""}
    <div class="card"><h3 style="margin-top:0">📅 Changes coming January 1, 2027</h3><ul class="smart" style="margin:0;padding-left:20px">
      <li><b>Owner linen fees end.</b> All 133 stop Dec 31 (owners paid $39,122 in the last 12 months). Linens move into the guest's cleaning fee (Cheree's 2027 cleaning fee sheet), so the Linen fees line drops and Guest cleaning fees should rise.</li>
      <li><b>2026 owner cleaning credits go out Jan 1:</b> about $52,460 (77 Prime owners with 2+ cleanings, 26 with 1, Bacon). This is a one-time January cost.</li>
      <li><b>One plan at 30% commission.</b> Inclusive Plan owners drop from 40% to 30%; Complete/Core plan fees end; Powers and Spharler stay at 25%.</li>
      <li><b>New Owner Flexibility Fee:</b> $99 a month while an owner's minimum rate is 15%+ over ours, they block too many peak nights, or skip recommended updates (Jeffrey's list due Dec 18).</li>
      <li><b>New recurring rates:</b> gateway $20, trash $65, hot tub $125 a month. Labor rate $65/hour.</li>
      <li><b>Leasing in house</b> under Moose Property Management: we keep the full 10% (Accounting ▸ Leasing).</li></ul>
      <p class="src">Kim's "2027 Terms Rollout Status" (Dropbox 17-Claude Program Builds/Kim's File, Dec 1 2026); Home_Management_2027_Terms_and_Conditions sections 4(a)-(c); owner letter "Winter update and your 2027 Moose Management terms" (Dec 1).</p></div>
    <div class="card"><div class="tw"><table><thead><tr><th>Service</th><th class="n">We charge</th><th class="n">It costs us</th><th class="n">We keep</th><th class="n">Keep %</th><th>Where the numbers come from</th></tr></thead><tbody>
    ${R.map(x => `<tr><td><b>${H(x.name)}</b>${x.note ? `<span class="sw">${H(x.note)}</span>` : ""}</td><td class="n">${$0(x.inc)}</td>
      <td class="n">${$0(x.cost)}${x.labor ? `<span class="sw">incl. staff hours ${$0(x.labor)}</span>` : ""}</td><td class="n ${x.keep >= 0 ? "pos" : "neg"}"><b>${$0(x.keep)}</b></td><td class="n">${x.pct == null ? "–" : Math.round(x.pct) + "%"}</td>
      <td class="note">${x.income_codes.length ? "In: Track " + H(x.income_codes.join(", ")) : ""}${x.cost_codes.length ? " · Out: Track " + H(x.cost_codes.join(", ")) : ""}${x.card_patterns.length ? " · Card: " + H(x.card_patterns.map(p => p.replace(/%/g, "")).join(", ")) : ""}${x.labor_dept ? " · " + H(x.labor_dept) + " clock-ins" : ""}</td></tr>`).join("")}
    </tbody></table></div><p class="src">Track ledger in the hub: ${H(r.data.ledger.first || "–")} – ${H(r.data.ledger.last || "–")}; card: ${H(r.data.card.first || "–")} – ${H(r.data.card.last || "–")}. Charged = Track charges minus voids (Track's "bills" on those accounts pay the money out to Moose, so they're left out).</p></div>
    <div class="card" id="upads"><div class="note">Adding up ZPoint…</div></div>`;
  ownerAds(el.querySelector("#upads"));
}

// ---------------- Leasing ----------------
const LZ = { pre:"ty", show:"" };
const LRATE = 70;   // Advantage's own labor rate to owners (management contract 3.1: "$70 per hour")
const dIn = (s, f, t) => { const a = pd(s < f ? f : s), b = pd(t); return Math.max(0, Math.round((b - a) / 864e5) + 1); };
function leaseFee(h, f, t, deal){   // Moose's money from one home between f and t (both inclusive), by the deal periods
  if(!h.rent) return 0; let tot = 0;
  for(const d of deal){ const a = [f, d.starts, h.starts || "2000-01-01"].sort().pop(), b = [t, d.ends || "9999-12-31", h.ends || "9999-12-31"].sort()[0];
    if(a > b) continue; tot += h.rent * (h.pct || 10) / 100 * 12 / 365 * dIn(a, a, b) * d.moose_share / 100; }
  return tot;
}
async function leaseView(v, body){
  const y = new Date().getFullYear(), f = y + "-01-01", t = today();
  body.innerHTML = `<div id="lzb" class="card note">Adding it up…</div>`;
  let r, pn;
  try { [r, pn] = await Promise.all([sb.rpc("acct_lease_report", { p_from:f, p_to:t }), getPnl(f, t, "year")]); }
  catch(e){ body.querySelector("#lzb").innerHTML = `<span class="bad">${H(err(e))}</span>`; return; }
  if(r.error){ body.querySelector("#lzb").innerHTML = `<span class="bad">${H(err(r.error))}</span>`; return; }
  const el = body.querySelector("#lzb"); if(!el) return; el.className = "";
  const D = r.data, deal = D.deal || [], now = deal.find(d => t >= d.starts && t <= (d.ends || "9999-12-31")) || deal[0], next = deal.find(d => d.starts > t);
  const HM = (D.homes || []).filter(h => h.rent), live = HM.filter(h => !h.ends || h.ends >= t);
  const rentMo = sum(live, h => h.rent), feeMo = sum(live, h => h.rent * (h.pct || 10) / 100);
  const nowMo = feeMo * (now ? now.moose_share : 100) / 100, nextMo = next ? feeMo * next.moose_share / 100 : nowMo;
  const ytdFee = sum(HM, h => leaseFee(h, f, t, deal));
  const LS = D.long_stays || [], lsFee = sum(LS, s => s.fee);
  const leasingRows = (pn.rows || []).filter(x => x.dept === "leasing");
  const labor = -sum(leasingRows.filter(x => x.src === "labor"), x => x.amt), card = -sum(leasingRows.filter(x => x.src === "card"), x => x.amt);
  const W = D.work || [], unb = W.filter(w => !["owner","tenant","courtesy"].includes(w.bill)), unbH = sum(unb, w => w.mins) / 60;
  const insp = W.filter(w => w.dept === "inspection"), inspUnb = insp.filter(w => !["owner","tenant"].includes(w.bill));
  const newLeases = HM.filter(h => h.starts && h.starts >= add(t, -365)).length, renewSoon = live.filter(h => h.ends && h.ends <= add(t, 120));
  // quarters: what our model says Advantage should have paid vs what they did
  const Q = {}; for(const p of D.payouts || []) Q[p.quarter] = p;
  const qs = []; for(let yy = 2026; yy <= y; yy++) for(let q = 1; q <= 4; q++){ const qf = `${yy}-${String(q * 3 - 2).padStart(2, "0")}-01`; if(qf > t) break;
    const qt = add(iso(new Date(yy, q * 3, 1)), -1), key = `${yy} Q${q}`; qs.push({ key, exp:sum(HM, h => leaseFee(h, qf, qt, deal)), ls:sum(LS.filter(s => s.departure >= qf && s.departure <= qt), s => s.fee), p:Q[key] }); }
  // money on the table (each with where the number comes from)
  const IDEAS = [
    { t:"Bring leasing in house (January)", amt:(nextMo - nowMo) * 12 + lsFee, how:`We keep the whole 10% instead of half: +${$0(nextMo - nowMo)} a month on today's ${live.length} leases, and the $100 Advantage fee on 30+ night stays stops (${$0(lsFee)} so far this year).`, src:"Brandon 2026-12-03; Advantage pay-outs + Kim's long-stay report", done:true },
    { t:"Charge a leasing fee on each new lease", amt:newLeases * 500, how:`${newLeases} lease${newLeases === 1 ? "" : "s"} started in the last 12 months and we charged nothing for finding the tenant. Utah managers charge a flat $450–$765 or 35% of a month's rent ($500 minimum). Sized at $500 each.`, src:"KNK Property Management, Property Alliance, Key Property Solutions pricing pages; bestutahrealestate.com (Nov 2026)" },
    { t:"Charge a renewal fee", amt:live.length * 200, how:`Every lease renews or ends once a year (${live.length} today; ${renewSoon.length} end in the next 4 months). Market $150–$250 a renewal; sized at $200.`, src:"Ziprent ($250), Key Property Solutions ($150), TurboTenant Utah guide (25–50% of a month's rent)" },
    { t:"Bill crew work at lease homes", amt:unbH * LRATE, how:`${unb.length} Breezeway jobs and cleans at lease homes this year aren't marked for the owner or the tenant (${unbH.toFixed(1)} timed hours; ${unb.filter(w => !w.mins).length} had no timer). Billed at Advantage's own $${LRATE}/hour.`, src:"Breezeway tasks at L- homes; Advantage contract 3.1 labor rate" },
    { t:"Bill the twice-a-year inspections", amt:live.length * 2 * LRATE, how:`The owner contract says semi-annual inspections are at owner cost ($${LRATE}/hour). We did ${insp.length} inspection${insp.length === 1 ? "" : "s"} this year and billed ${insp.length - inspUnb.length}. Sized at 2 × 1 hour × ${live.length} homes.`, src:"Advantage contract 1.2 C ('Semi-annual inspections will be completed at owner cost of $70/hour')" },
    { t:"Keep the late fees", amt:null, how:"Advantage's contract takes 10% of rents AND all late fees. Once Moose PM collects rent in Buildium, set a late fee in each lease (Utah lets it be in the lease) and it stays with us.", src:"Advantage contract 3.1; Buildium late fee settings" },
    { t:"New-owner setup fee", amt:null, how:"Advantage charges owners a one-time $50 setup fee and bills photos to the owner. We do the walk-through, photos and listing. A $250 setup fee is normal (Evolve charges $250).", src:"Advantage contract 3.6; Pyper to Jackie Allen 2026-12-02 (photos billed through Advantage)" } ];
  const tot = sum(IDEAS.filter(i => i.amt && !i.done), i => i.amt);
  el.innerHTML = `<div class="tiles"><div class="tile"><b>${live.length}</b><span>Lease homes with a lease today</span></div>
      <div class="tile"><b>${$0(rentMo)}</b><span>Rent a month</span></div>
      <div class="tile"><b>${$0(nowMo)}</b><span>Ours a month now (${now ? now.moose_share * 10 / 100 : 10}% of rent)</span></div>
      <div class="tile"><b class="pos">${$0(nextMo)}</b><span>Ours a month ${next ? "from " + pd(next.starts).toLocaleDateString(undefined, { month:"long", year:"numeric" }) : ""} (10%)</span></div>
      <div class="tile"><b>${$0(ytdFee - lsFee - labor - card)}</b><span>Leasing kept this year after costs</span></div></div>

    <div class="card"><h3 style="margin-top:0">How the money moves</h3><div class="frm" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));align-items:start">
      ${deal.map(d => `<div class="card" style="margin:0"><b>${d.ends ? "Now – " + fper(d.ends, "day") + ", " + pd(d.ends).getFullYear() : "From " + fper(d.starts, "day") + ", " + pd(d.starts).getFullYear()}: ${H(d.who_collects)} collects the rent</b>
        <p style="margin:6px 0">${H(d.note)}</p><p class="note" style="margin:0">Moose keeps ${d.moose_share}% of the fee${d.long_stay_fee ? ` · we pay $${d.long_stay_fee} per 30+ night guest stay` : ""}</p><p class="src">${H(d.source)}</p></div>`).join("")}
    </div></div>

    <div class="card"><h3 style="margin-top:0">💡 Money on the table <span class="note" style="text-transform:none;letter-spacing:0">about ${$0(tot)} a year on top of moving in house</span></h3>
      <div class="tw"><table><thead><tr><th>Idea</th><th class="n">A year</th><th>Why</th></tr></thead><tbody>
      ${IDEAS.map(i => `<tr><td><b>${H(i.t)}</b>${i.done ? ` <span class="pill">happening in January</span>` : ""}</td><td class="n"><b>${i.amt ? $0(i.amt) : "–"}</b></td><td>${H(i.how)}<span class="sw">Source: ${H(i.src)}</span></td></tr>`).join("")}
      </tbody></table></div>
      <p class="note">What we charge owners is right where the market is: 10% of rent, against 8–12% for Park City / Utah managers (condos often higher). The money is in the fees around it, not the percent.</p>
      <p class="src">Market: <a href="https://golocalvr.com/blog/park-city-property-management-cost-2026" target="_blank" rel="noopener">Go Local VR</a> · <a href="https://parkerproperties.com/blog/park-city-property-management-effortless-ownership" target="_blank" rel="noopener">Parker Properties</a> · <a href="https://www.knkpropertymanagement.com/long-term-rental-management-heber-park-city" target="_blank" rel="noopener">KNK</a> · <a href="https://keypropertysolutions.com/pricing" target="_blank" rel="noopener">Key Property Solutions</a> · <a href="https://ziprent.com/utah-property-management-fees/" target="_blank" rel="noopener">Ziprent</a> · <a href="https://www.turbotenant.com/property-management/fees-utah/" target="_blank" rel="noopener">TurboTenant</a> · <a href="https://bestutahrealestate.com/news/7-top-salt-lake-property-managers-to-shortlist-in-2026" target="_blank" rel="noopener">Best Utah Real Estate</a></p></div>

    <div class="card"><h3 style="margin-top:0">🏠 Each lease home</h3><div class="tw"><table><thead><tr><th>Home</th><th>Tenant</th><th class="n">Rent</th><th>Lease</th><th class="n">Ours now</th><th class="n">Ours from Jan</th><th class="n">This year</th></tr></thead><tbody>
      ${(D.homes || []).map(h => { const left = h.ends ? Math.round((pd(h.ends) - pd(t)) / 864e5) : null;
        return `<tr><td><b>${H(h.home)}</b></td><td>${H(h.tenant || "–")}</td><td class="n">${h.rent ? $0(h.rent) : `<span class="warn">no rent</span>`}</td>
        <td>${h.starts ? fper(h.starts, "day") + " " + pd(h.starts).getFullYear() + " – " + (h.ends ? fper(h.ends, "day") + " " + pd(h.ends).getFullYear() : "") : "–"}${left != null && left >= 0 && left <= 120 ? ` <span class="pill">ends in ${left} days</span>` : ""}</td>
        <td class="n">${h.rent ? $0(h.rent * (h.pct || 10) / 100 * (now ? now.moose_share : 100) / 100) : "–"}</td><td class="n">${h.rent ? $0(h.rent * (h.pct || 10) / 100 * (next ? next.moose_share : 100) / 100) : "–"}</td>
        <td class="n">${$0(leaseFee(h, f, t, deal))}</td></tr>`; }).join("")}
      </tbody></table></div><p class="note">Rents come from Buildium's rent roll (Accounting ▸ Costs setup ▸ Lease homes). A home with no rent counts as $0 until it's typed in.</p></div>

    <div class="card"><h3 style="margin-top:0">💵 What Advantage paid us, against what we expect</h3><div class="tw"><table><thead><tr><th>Quarter</th><th class="n">We expect</th><th class="n">30+ night fees owed</th><th class="n">Paid</th><th>Note</th></tr></thead><tbody>
      ${qs.map(q => `<tr><td>${H(q.key)}</td><td class="n">${$0(q.exp)}</td><td class="n">${q.ls ? "-" + $0(q.ls) : "–"}</td><td class="n">${q.p ? $0(q.p.amount) : `<span class="warn">not recorded</span>`}</td>
        <td class="note">${q.p ? H((q.p.long_stay_minus ? "Advantage took off $" + q.p.long_stay_minus + " for long stays. " : (q.ls ? "No long-stay fees taken off yet. " : "")) + (q.p.note || "")) : ""}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="note">"We expect" = only the homes in the rent list, so quarters with leases that have since ended run low. Advantage pays about a quarter late.</p>
      <form class="frm noprint" id="lzpf"><label>Quarter<input id="lz_q" placeholder="2026 Q4"></label><label>Paid on<input type="date" id="lz_d"></label><label>Amount<input type="number" step="0.01" id="lz_a"></label>
        <label>Long stays taken off<input type="number" step="1" id="lz_m" value="0"></label><label>Where it came from<input id="lz_s" placeholder="Advantage email date / bank deposit"></label><button class="btn2">Add a pay-out</button></form></div>

    <div class="card"><h3 style="margin-top:0">🛏 Guest stays of 30+ nights (Advantage gets $100 each until January)</h3>
      <p class="note">${LS.length} this year = ${$0(lsFee)}. Kim's Q2 report counted 5 ($500), which Advantage took off the Q2 pay-out.</p>
      <div class="tw det"><table><thead><tr><th>Check-out</th><th>Home</th><th class="n">Nights</th><th>Booked on</th><th class="n">Fee</th></tr></thead><tbody>
      ${LS.slice().reverse().map(s => `<tr><td>${H(s.departure)}</td><td>${H(s.home)}</td><td class="n">${s.nights}</td><td>${H(s.channel || "")}</td><td class="n">${s.fee ? $0(s.fee) : "–"}</td></tr>`).join("") || `<tr><td colspan="5" class="note">None.</td></tr>`}
      </tbody></table></div></div>

    <div class="card"><h3 style="margin-top:0">🔧 Work at lease homes this year</h3>
      <div class="dch">${[["", "All " + W.length], ["un", "Not billed " + unb.length], ["owner", "Billed to owner " + W.filter(w => w.bill === "owner").length], ["tenant", "Billed to tenant " + W.filter(w => w.bill === "tenant").length]].map(([k, l]) => `<button type="button" data-lzs="${k}" class="${LZ.show === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="tw det"><table><thead><tr><th>Done</th><th>Home</th><th>Job</th><th class="n">Timer</th><th>Billed to</th></tr></thead><tbody>
      ${W.filter(w => !LZ.show || (LZ.show === "un" ? unb.includes(w) : w.bill === LZ.show)).slice(0, 300).map(w => `<tr><td>${H(w.done)}</td><td>${H(w.home)}</td><td>${H(w.name)}<span class="sw">${H(w.dept)}</span></td><td class="n">${w.mins ? (w.mins / 60).toFixed(1) + " h" : "–"}</td><td>${w.bill === "owner" ? "Owner" : w.bill === "tenant" ? "Tenant" : `<span class="warn">not yet</span>`}</td></tr>`).join("")}
      </tbody></table></div><p class="note">Bill these in Maintenance ▸ Expenses &amp; Time (Bill to: Owner or Lease tenant). Until January the bill goes to Advantage, who charges the owner or tenant.</p></div>

    <div class="card"><h3 style="margin-top:0">🧾 What leasing costs us this year</h3><div class="tw"><table><tbody>
      <tr><td>Staff time (leasing team clock-ins)</td><td class="n">${$0(labor)}</td></tr>
      ${leasingRows.filter(x => x.src === "card").map(x => `<tr><td>${H(x.line)} (card)</td><td class="n">${$0(-x.amt)}</td></tr>`).join("")}
      <tr><td>Advantage $100 per 30+ night stay</td><td class="n">${$0(lsFee)}</td></tr>
      <tr><td><b>Lease fees earned (our share)</b></td><td class="n"><b>${$0(ytdFee)}</b></td></tr></tbody></table></div>
      <p class="note">From January we also do what Advantage did: collect rent, keep the trust account, send owner statements and 1099s, handle late notices and evictions. Buildium is about $178 a month (Dec 2026 invoice). Utah needs a licensed property manager or broker for this (R162-2f-401j).</p>
      <p class="src">Buildium invoice INV03027131 (13-Vendors/Buildium); <a href="https://www.law.cornell.edu/regulations/utah/Utah-Admin-Code-R162-2f-401j" target="_blank" rel="noopener">Utah Admin. Code R162-2f-401j</a></p></div>`;
  el.querySelectorAll("[data-lzs]").forEach(b => b.onclick = () => { LZ.show = b.dataset.lzs; leaseView(v, body); });
  el.querySelector("#lzpf").onsubmit = async e => { e.preventDefault(); const g = id => el.querySelector(id).value;
    if(!g("#lz_q") || !g("#lz_a") || !g("#lz_s").trim()){ await mmAlert("Fill in the quarter, the amount and where it came from."); return; }
    const rr = await sb.rpc("acct_lease_payout_add", { p_quarter:g("#lz_q").trim(), p_paid_on:g("#lz_d") || null, p_amount:Number(g("#lz_a")), p_minus:Number(g("#lz_m") || 0), p_note:null, p_source:g("#lz_s").trim() });
    if(rr.error){ await mmAlert("Not saved: " + err(rr.error)); return; } leaseView(v, body); };
}

// ---------------- 🧾 Invoice check (Brandon 2026-12-04: Safely + "all other invoices and stuff with other vendors") ----------------
const INV = { open:null, data:null, pre:null };
const FLAG = { owner_stay:["Owner stay","Owner stays shouldn't be billed"], bad_type:["Lease / 2nd home","This kind of stay shouldn't be billed"],
  cancelled:["Cancelled","The stay was cancelled in Track"], not_found:["Not in Track","No Track reservation with this number"],
  billed_twice:["Billed twice","The same reservation is on another invoice from this vendor"], bad_home:["Lease / 2nd-home unit","This home shouldn't be billed"],
  inactive_home:["Home not active","This home isn't active with Moose"], other_home:["Wrong home","The invoice home doesn't match Track's"] };
function invLoadXlsx(){ return window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script");
  s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.onload = ok; s.onerror = () => no(new Error("Couldn't load the spreadsheet reader")); document.head.appendChild(s); }); }
const invGuess = (hdr, re) => hdr.findIndex(h => re.test(String(h || "")));
async function invRead(file){
  await invLoadXlsx();
  const wb = XLSX.read(await file.arrayBuffer(), { type:"array", cellDates:false, raw:/\.csv$/i.test(file.name) });
  let best = null;
  for(const name of wb.SheetNames){ const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header:1, raw:false, defval:"", dateNF:"yyyy-mm-dd" });
    const sh = rows.findIndex(r => String(r[0]).trim() === "Reservation ID");
    if(sh >= 0){   // Safely-style file: every section's rows, cancelled ones as credits
      const hdr = [...rows[sh], "Section"], ci = rows[sh].findIndex(c => String(c).trim() === "Cost"); let sec = "NEW", out = [];
      rows.forEach(r => { const a = String(r[0]).trim(); if(/^(NEW|MODIFIED|CANCELLED) RESERVATIONS/.test(a)) sec = a.split(" ")[0];
        else if(/^\d+$/.test(a)){ const x = [...r, sec]; if(sec === "CANCELLED" && ci >= 0) x[ci] = "-" + String(x[ci]).replace(/^-/, ""); out.push(x); } });
      const fee = rows.find(r => r.some(c => String(c).trim() === "Policy Administration Fee"));
      if(fee){ const v = fee[fee.findIndex(c => String(c).trim() === "Policy Administration Fee") + 2]; if(v) { const x = hdr.map(() => ""); x[ci] = v; x[hdr.length - 1] = "Policy Administration Fee"; out.push(x); } }
      if(out.length && (!best || out.length > best.body.length)) best = { sheet:name, hdr, body:out, safely:true }; continue; }
    let hi = rows.findIndex(r => r.filter(c => String(c).trim()).length >= 3 && r.some(c => /res|reserv|confirm|booking|unit|property|amount|premium|fee|total/i.test(c)));
    if(hi < 0) hi = 0; const body = rows.slice(hi + 1).filter(r => r.some(c => String(c).trim()));
    if(!best || body.length > best.body.length) best = { sheet:name, hdr:rows[hi] || [], body }; }
  return best;
}
const invDay = s => { if(!s) return ""; const t = String(s).trim(); let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return m[0];
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if(m){ const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${m[1].padStart(2,"0")}-${m[2].padStart(2,"0")}`; }
  const d = new Date(t); return isNaN(d) ? "" : d.toISOString().slice(0, 10); };
async function invView(v, body){
  body.innerHTML = `<div class="note">Loading…</div>`;
  const [r, pc] = await Promise.all([sb.rpc("acct_invoices_list"), sb.rpc("acct_paid_check")]); if(!body.isConnected) return;
  if(r.error){ body.innerHTML = `<div class="bad">${H(err(r.error))}</div>`; return; }
  const L = r.data, R = L.rules || [], I = L.invoices || [], PC = pc.data || [];
  const vend = [...new Set(PC.map(x => x.vendor))], tot = v => { const Z = PC.filter(x => x.vendor === v), s = k => Z.reduce((a, x) => a + (+x[k] || 0), 0);
    return { n:Z.length, billed:s("total"), bad:s("flagged_amt"), should:s("should"), fee:s("card_fee"), from:Z.map(x => x.from).sort()[0], to:Z.map(x => x.to).sort().pop(),
      open:Z.filter(x => +x.flagged_amt >= 25 && !["disputed","ok"].includes(x.status)).length }; };
  const FL = { owner_stay:"owner stays", bad_type:"leases / not covered", bad_home:"lease / 2nd-home homes", cancelled:"cancelled, not credited", billed_twice:"billed twice", our_pricing:"homes we price", not_found:"not in Track", inactive_home:"homes no longer ours", other_home:"wrong home" };
  const paidHtml = `<div class="card"><h3 style="margin-top:0">💵 Paid vs should have paid</h3>
    <p class="note" style="margin-top:0">Every vendor bill in the hub, checked line by line against Track. "Should have paid" = the bill minus lines the vendor shouldn't charge for. The card column is the Capital One charge that paid it (Capital One lines start Dec 30, 2025). Admins get a 🔔 when a bill has $25+ we shouldn't pay and nobody has marked it Disputed or All fine.</p>
    <div class="tiles">${vend.map(v => { const t = tot(v); return `<div class="tile"><b style="${t.bad >= 1 ? "color:#b3261e" : ""}">${t.bad >= 1 ? $0(t.bad) : "✓ $0"}</b><span>${H(v)}: billed but shouldn't be</span><small>${t.n} bills ${H(String(t.from || "").slice(0,7))} – ${H(String(t.to || "").slice(0,7))}${t.fee >= 1 ? ` · + ${$0(t.fee)} card fees on top` : ""}${t.open ? ` · ${t.open} still to dispute` : ""}</small></div>`; }).join("")}</div>
    <details style="margin-top:8px"><summary><b>Every bill</b></summary><div class="tw"><table><thead><tr><th>Vendor</th><th>Bill</th><th>Covers</th><th class="n">Billed</th><th class="n">Shouldn't be billed</th><th class="n">Should have paid</th><th class="n">Card paid</th><th class="n">Card fee</th><th>Why</th><th>Status</th></tr></thead><tbody>
    ${PC.map(x => `<tr class="click" data-iv="${x.id}"><td>${H(x.vendor)}</td><td>${H(x.invoice_no || "")}</td><td>${H(x.from || "")} – ${H(x.to || "")}</td><td class="n">${$0(x.total)}</td>
      <td class="n" style="${+x.flagged_amt >= 1 ? "color:#b3261e;font-weight:700" : ""}">${+x.flagged_amt >= 1 ? $0(x.flagged_amt) : "–"}</td><td class="n">${$0(x.should)}</td>
      <td class="n">${x.card == null ? `<span class="sw">not on the card</span>` : $0(x.card)}</td><td class="n" style="${+x.card_fee >= 1 ? "color:#b3261e" : ""}">${x.card_fee == null || Math.abs(+x.card_fee) < 1 ? "–" : $0(x.card_fee)}</td>
      <td class="note">${Object.entries(x.by_flag || {}).filter(([k, y]) => +y.amt > 0).map(([k, y]) => `${H(FL[k] || k)} ${y.n} (${$0(y.amt)})`).join(", ")}</td>
      <td>${H({ new:"To look at", looked:"Looked at", disputed:"Disputed", ok:"All fine" }[x.status] || x.status)}</td></tr>`).join("")}</tbody></table></div></details></div>`;
  body.innerHTML = paidHtml + `<div class="card"><h3 style="margin-top:0">🧾 Check a vendor's invoice against Track</h3>
    <p class="note" style="margin-top:0">Drop in the invoice detail (Excel or CSV) from Safely, Beyond, Autohost, Breezeway, Brivo, Track or any vendor that bills per stay or per home. The hub matches every line to Track and flags owner stays, leases, 2nd-home stays, cancelled stays, stays it can't find, the same stay billed twice, and homes that aren't active. Nothing is sent to the vendor.</p>
    <div class="row" style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
      <label>Vendor<br><select id="ivv">${R.map(x => `<option ${x.vendor === "Safely" ? "selected" : ""}>${H(x.vendor)}</option>`).join("")}</select></label>
      <label>Invoice #<br><input id="ivn" placeholder="INV041479" style="width:130px"></label>
      <label>Covers from<br><input type="date" id="ivf"></label><label>to<br><input type="date" id="ivt"></label>
      <label>File<br><input type="file" id="ivfile" accept=".xlsx,.xls,.csv"></label></div>
    <div id="ivrule" class="note" style="margin-top:8px"></div><div id="ivmap"></div></div>
    <div id="ivres"></div>
    <div class="card"><h3 style="margin-top:0">Invoices checked</h3>${I.length ? `<div class="tw"><table><thead><tr><th>Vendor</th><th>Invoice</th><th>Covers</th><th class="n">Lines</th><th class="n">Total</th><th>Status</th><th>Uploaded</th></tr></thead><tbody>
      ${I.map(i => `<tr class="click" data-iv="${i.id}"><td><b>${H(i.vendor)}</b></td><td>${H(i.invoice_no || i.file_name || "")}</td><td>${H(i.period_from || "")} – ${H(i.period_to || "")}</td><td class="n">${i.lines}</td><td class="n">${$0(i.total)}</td>
        <td>${H({ new:"To look at", looked:"Looked at", disputed:"Disputed", ok:"OK" }[i.status] || i.status)}${i.status_note ? `<span class="sw">${H(i.status_note)}</span>` : ""}</td><td>${H(i.uploaded_by || "")}<span class="sw">${H(String(i.uploaded_at).slice(0,10))}</span></td></tr>`).join("")}</tbody></table></div>` : `<p class="note">None yet.</p>`}</div>
    <details class="card"><summary><b>What each vendor's check looks for</b></summary><div class="tw"><table><thead><tr><th>Vendor</th><th>Bills per</th><th>Flags</th><th>Card check</th><th>Note</th></tr></thead><tbody>
      ${R.map(x => `<tr><td><b>${H(x.vendor)}</b>${x.confirmed ? "" : ` <span class="warn">not confirmed</span>`}</td><td>${x.bills === "home" ? "home" : "stay"}</td>
        <td>${[x.bad_owner && x.bills === "stay" ? "owner stays" : "", x.bad_types ? "types: " + x.bad_types : "", x.bad_cancelled ? "cancelled" : "", x.bad_homes ? "homes: " + x.bad_homes : "", x.bills === "home" ? "inactive homes" : "", "billed twice"].filter(Boolean).map(H).join(", ")}</td>
        <td>${H(x.card_match || "–")}</td><td class="note">${H(x.note || "")}${x.source ? `<span class="src">${H(x.source)}</span>` : ""}</td></tr>`).join("")}</tbody></table></div></details>`;
  const rule = () => R.find(x => x.vendor === body.querySelector("#ivv").value) || {};
  const showRule = () => { const x = rule(); body.querySelector("#ivrule").innerHTML = x.vendor ? `Bills per <b>${x.bills === "home" ? "home" : "stay"}</b>. ${H(x.note || "")}${x.confirmed ? "" : ` <span class="warn">These rules aren't confirmed with the vendor yet.</span>`}` : ""; };
  body.querySelector("#ivv").onchange = showRule; showRule();
  body.querySelector("#ivfile").onchange = async e => {
    const f = e.target.files[0], box = body.querySelector("#ivmap"); if(!f) return; box.innerHTML = `<p class="note">Reading ${H(f.name)}…</p>`;
    let s; try { s = await invRead(f); } catch(x){ box.innerHTML = `<p class="bad">${H(err(x))}</p>`; return; }
    if(!s || !s.body.length){ box.innerHTML = `<p class="bad">No rows found in that file.</p>`; return; }
    const hdr = s.hdr.map((h, i) => String(h || "").trim() || `Column ${i + 1}`);
    const g = { res:invGuess(hdr, /reserv|res\s*(id|#|no)|confirm|booking\s*(id|#)/i), home:invGuess(hdr, /unit|property|listing|home/i),
      day:invGuess(hdr, /arriv|check.?in|start|date/i), amount:invGuess(hdr, /premium|amount|fee|charge|total|price|cost/i), descr:invGuess(hdr, /product|plan|desc|type|coverage/i) };
    const pick = (k, label) => `<label>${label}<br><select data-ivc="${k}"><option value="-1">(none)</option>${hdr.map((h, i) => `<option value="${i}" ${g[k] === i ? "selected" : ""}>${H(h)}</option>`).join("")}</select></label>`;
    box.innerHTML = `<div class="card" style="background:var(--soft,#f6f7f2);margin-top:10px"><b>${H(f.name)}</b> · sheet ${H(s.sheet)} · ${s.body.length} rows. Check which column is which:
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">${pick("res","Reservation #")}${pick("home","Home / unit")}${pick("day","Date")}${pick("amount","Amount billed")}${pick("descr","Description")}</div>
      <div class="tw" style="margin-top:8px"><table><thead><tr>${hdr.slice(0, 8).map(h => `<th>${H(h)}</th>`).join("")}</tr></thead><tbody>${s.body.slice(0, 4).map(r => `<tr>${hdr.slice(0, 8).map((h, i) => `<td>${H(r[i])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <button type="button" class="btn" id="ivgo" style="margin-top:8px">Check this invoice</button> <span id="ivmsg" class="note"></span></div>`;
    box.querySelector("#ivgo").onclick = async () => {
      const col = {}; box.querySelectorAll("[data-ivc]").forEach(x => col[x.dataset.ivc] = +x.value);
      if(col.res < 0 && col.home < 0){ box.querySelector("#ivmsg").textContent = "Pick the reservation # or the home column."; return; }
      const val = (r, k) => col[k] >= 0 ? String(r[col[k]] ?? "").trim() : "";
      const lines = s.body.map(r => ({ res:val(r, "res"), home:val(r, "home"), day:invDay(val(r, "day")), amount:val(r, "amount"), descr:val(r, "descr"),
        raw:Object.fromEntries(hdr.map((h, i) => [h, r[i]]).filter(([h, x]) => String(x).trim() !== "").slice(0, 25)) })).filter(l => l.res || l.home || l.amount);
      const days = lines.map(l => l.day).filter(Boolean).sort();
      box.querySelector("#ivmsg").textContent = "Saving and checking…";
      const sv = await sb.rpc("acct_invoice_save", { p:{ vendor:body.querySelector("#ivv").value, invoice_no:body.querySelector("#ivn").value,
        from:body.querySelector("#ivf").value || days[0] || "", to:body.querySelector("#ivt").value || days[days.length - 1] || "", file:f.name, lines } });
      if(sv.error){ box.querySelector("#ivmsg").textContent = err(sv.error); return; }
      INV.open = sv.data; invView(v, body);
    };
  };
  body.querySelectorAll("[data-iv]").forEach(t => t.onclick = () => { INV.open = +t.dataset.iv; invShow(v, body); });
  if(INV.open) invShow(v, body);
}
async function invShow(v, body){
  const box = body.querySelector("#ivres"); if(!box) return; box.innerHTML = `<div class="card note">Checking…</div>`;
  const r = await sb.rpc("acct_invoice_check", { p_id:INV.open }); if(!box.isConnected) return;
  if(r.error){ box.innerHTML = `<div class="card bad">${H(err(r.error))}</div>`; return; }
  const x = r.data, i = x.invoice, c = x.counts, bf = x.by_flag || {}, ls = x.lines || [];
  INV.f = INV.f || "bad";
  const show = ls.filter(l => INV.f === "all" ? true : INV.f === "bad" ? l.flags.length : l.flags.includes(INV.f));
  box.innerHTML = `<div class="card"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">${H(i.vendor)} ${H(i.invoice_no || "")}</h3>
      <span class="note">${H(i.period_from || "")} – ${H(i.period_to || "")} · ${H(i.file_name || "")}</span><span style="flex:1"></span>
      <button type="button" class="btn2" data-ivs="looked">✓ Looked at</button><button type="button" class="btn2" data-ivs="disputed">⚠️ Disputed</button><button type="button" class="btn2" data-ivs="ok">👍 All fine</button><button type="button" class="btn2" data-ivs="off">✕ Take it off</button></div>
    <div class="tiles" style="margin-top:10px">
      <button type="button" class="tile ${INV.f === "all" ? "on" : ""}" data-ivf="all"><b>${c.lines}</b><span>Lines · ${$0(c.total)}</span></button>
      <button type="button" class="tile ${INV.f === "bad" ? "on" : ""}" data-ivf="bad"><b class="${c.flagged ? "neg" : "pos"}">${c.flagged}</b><span>Shouldn't be billed? · ${$0(c.flagged_amt)}</span></button>
      ${Object.entries(bf).map(([k, o]) => `<button type="button" class="tile ${INV.f === k ? "on" : ""}" data-ivf="${k}"><b>${o.n}</b><span>${H((FLAG[k] || [k])[0])} · ${$0(o.amt)}</span></button>`).join("")}
      ${x.card ? `<div class="tile"><b>${$0(x.card.amt)}</b><span>Paid on the card ${H(x.card.from)} – ${H(x.card.to)}</span></div>` : ""}</div>
    ${!x.rule?.confirmed ? `<p class="warn">${H(x.rule?.vendor || "")}'s rules aren't confirmed with the vendor yet, so check the flags before asking for money back.</p>` : ""}
    <div class="tw"><table><thead><tr><th>#</th><th>Reservation</th><th>Home</th><th>Stay (Track)</th><th>Type / status (Track)</th><th class="n">Billed</th><th>Why it's flagged</th></tr></thead><tbody>
      ${show.slice(0, 500).map(l => `<tr><td>${l.n}</td><td>${l.res ? `<a href="https://moosemanagement.trackhs.com/pms/reservations/view/${H(String(l.res).replace(/\D/g, ""))}/" target="_blank" rel="noopener">${H(l.res)}</a>` : "–"}</td><td>${H(l.home || "")}</td>
        <td>${l.arrive ? `${H(l.arrive)} – ${H(l.depart || "")}` : H(l.day || "")}</td><td>${H(l.rtype || "")}${l.status ? `<span class="sw">${H(l.status)}</span>` : ""}</td><td class="n">${$0(l.amount)}</td>
        <td>${l.flags.map(f => `<span class="pill" title="${H((FLAG[f] || [f, f])[1])}">${H((FLAG[f] || [f])[0])}</span>`).join(" ") || `<span class="pos">OK</span>`}</td></tr>`).join("")}</tbody></table></div>
    ${show.length > 500 ? `<p class="note">Showing the first 500 of ${show.length}. Download the CSV for all.</p>` : ""}
    <p><button type="button" class="btn2" id="ivcsv">⬇ Download flagged lines (CSV)</button></p>
    <p class="src">Track reservations the hub keeps (3 years + upcoming). Rules: ${H(x.rule?.source || "not confirmed")}.</p></div>`;
  box.querySelectorAll("[data-ivf]").forEach(t => t.onclick = () => { INV.f = t.dataset.ivf; invShow(v, body); });
  box.querySelectorAll("[data-ivs]").forEach(t => t.onclick = async () => {
    const st = t.dataset.ivs; const note = st === "ok" ? "" : await (window.mmAsk ? mmAsk(st === "off" ? "Why take this invoice off?" : "Add a note (optional)") : prompt("Note"));
    if(st === "off" && !note) return;
    const q = await sb.rpc("acct_invoice_set", { p_id:i.id, p_status:st, p_note:note || "" }); if(q.error){ window.mmAlert ? mmAlert(err(q.error)) : alert(err(q.error)); return; }
    if(st === "off") INV.open = null; invView(v, body); });
  box.querySelector("#ivcsv").onclick = () => {
    const rows = [["line","reservation","home","arrive","depart","track_type","track_status","billed","flags"]].concat(ls.filter(l => l.flags.length).map(l => [l.n, l.res, l.home, l.arrive, l.depart, l.rtype, l.status, l.amount, l.flags.map(f => (FLAG[f] || [f])[0]).join("; ")]));
    const csv = rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type:"text/csv" })); a.download = `${i.vendor} ${i.invoice_no || i.id} flagged lines.csv`; a.click(); };
}
// ---------------- Monthly overhead pop-up (Brandon 2026-12-04: "include a monthly overhead button here") ----------------
// Overhead = what it costs to keep Moose open each month whether or not homes book: departments picked as overhead + every staff pay line.
const OH = { n:3, depts:{ company:1, tech:1, vehicles:1, education:1 }, pay:1, open:{}, data:{} };
async function overhead(){
  let dlg = document.getElementById("ohdlg");
  if(!dlg){ dlg = document.createElement("dialog"); dlg.id = "ohdlg"; dlg.className = "acct"; dlg.style.cssText = "max-width:1080px;width:95vw;border:none;border-radius:16px;padding:0";
    document.body.appendChild(dlg); dlg.addEventListener("click", e => { if(e.target === dlg) dlg.close(); }); }
  if(!dlg.open) dlg.showModal();
  const t0 = new Date(); const to = iso(new Date(t0.getFullYear(), t0.getMonth(), 0)), from = iso(new Date(t0.getFullYear(), t0.getMonth() - OH.n, 1));
  let J = OH.data[from + to];
  if(!J){
    dlg.innerHTML = `<div style="padding:18px 20px"><div class="note">Adding up the last ${OH.n} months…</div></div>`;
    const r = await sb.rpc("acct_pnl", { p_from:from, p_to:to, p_grain:"month" });
    if(r.error){ dlg.innerHTML = `<div style="padding:18px 20px" class="bad">${H(err(r.error))}</div>`; return; }
    J = OH.data[from + to] = r.data || {};
  }
  const all = J.rows || [], rows = all.filter(x => x.kind === "cost");
  const months = [...new Set(rows.map(x => String(x.p).slice(0, 10)))].sort();
  const isPay = x => x.src === "payroll" || x.src === "labor" || /^(Payroll:|Staff pay|Salaried|Bonus:)/i.test(x.line || "");
  const isOH = x => OH.depts[x.dept] || (OH.pay && isPay(x));
  const oh = rows.filter(isOH), rest = rows.filter(x => !isOH(x));
  const per = a => -sum(a, x => x.amt) / OH.n;                 // costs come back negative
  const income = sum(all.filter(x => x.kind === "income"), x => x.amt) / OH.n;
  const grp = {};
  for(const x of oh){
    const g = OH.depts[x.dept] ? x.dept : "_pay", k = x.line + "|" + (g === "_pay" ? x.dept : "");
    const G = grp[g] = grp[g] || {}; const L = G[k] = G[k] || { line:x.line, dept:x.dept, src:new Set(), m:{} };
    L.src.add(x.src); const p = String(x.p).slice(0, 10); L.m[p] = (L.m[p] || 0) - x.amt;
  }
  const lt = l => sum(Object.values(l.m), v => v);
  const gname = g => g === "_pay" ? "👥 Staff pay (other departments)" : (DI[g] || "") + " " + (DN[g] || g);
  const gsum = g => sum(Object.values(grp[g]), lt) / OH.n;
  const gs = Object.keys(grp).sort((a, b) => gsum(b) - gsum(a));
  const total = per(oh), bookCost = per(rest);
  const mTot = m => -sum(oh.filter(x => String(x.p).slice(0, 10) === m), x => x.amt);
  const chips = [3, 6, 12].map(n => `<button type="button" class="btn2${OH.n === n ? " on" : ""}" style="${OH.n === n ? "background:#3c5f12;color:#fff" : ""}" data-ohn="${n}">Last ${n} months</button>`).join(" ");
  const chip = (on, attr, txt) => `<button type="button" class="btn2" style="font-size:13px;margin:2px;${on ? "background:#3c5f12;color:#fff" : "opacity:.75"}" ${attr}>${txt}</button>`;
  const dchips = DEPTS.filter(([k]) => k !== "draw").map(([k, l, i]) => chip(OH.depts[k], `data-ohd="${k}"`, `${i} ${H(l)}`)).join("") + chip(OH.pay, "data-ohpay", "👥 All staff pay");
  dlg.innerHTML = `<div style="padding:18px 20px"><div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0">🏢 Monthly overhead</h3><span class="sp" style="flex:1"></span><button type="button" class="btn2" data-ohclose>✕ Close</button></div>
    <div class="note" style="margin:6px 0 10px">What it costs to keep Moose open each month, whether or not homes book. Average of ${months.length ? fper(months[0], "month") + " – " + fper(months[months.length - 1], "month") : "these months"} (full months only).</div>
    <div style="margin-bottom:8px">${chips}</div>
    <div class="tiles"><div class="tile"><b>${$0(total)}</b><span>Overhead a month</span></div>
      <div class="tile"><b>${$0(total * 12)}</b><span>A year at that pace</span></div>
      <div class="tile"><b>${$0(total / 30.4)}</b><span>A day</span></div>
      <div class="tile"><b>${$0(bookCost)}</b><span>Other costs a month (move with bookings)</span></div>
      <div class="tile"><b>${income > 0 ? Math.round(total / income * 100) + "%" : "–"}</b><span>Overhead vs money in (${$0(income)} a month)</span></div></div>
    <div class="note" style="margin:10px 0 4px"><b>What counts as overhead</b> (tap to change, for this look only):</div><div>${dchips}</div>
    <div class="tw" style="margin-top:10px"><table><thead><tr><th>What</th><th class="n">A month</th>${months.map(m => `<th class="n">${fper(m, "month")}</th>`).join("")}<th>From</th></tr></thead><tbody>
    ${gs.map(g => { const ls = Object.values(grp[g]).sort((a, b) => lt(b) - lt(a)); const o = OH.open[g];
      return `<tr style="cursor:pointer;background:#f4f7ef" data-ohg="${H(g)}"><td><b>${o ? "▾" : "▸"} ${H(gname(g))}</b> <span class="note">${ls.length} lines</span></td><td class="n"><b>${$0(gsum(g))}</b></td>${months.map(m => `<td class="n">${$0(sum(ls, l => l.m[m] || 0))}</td>`).join("")}<td></td></tr>`
        + (o ? ls.map(l => `<tr><td style="padding-left:26px">${H(l.line)}${g === "_pay" ? ` <span class="note">· ${H(DN[l.dept] || l.dept)}</span>` : ""}</td><td class="n">${$0(lt(l) / OH.n)}</td>${months.map(m => `<td class="n">${l.m[m] ? $0(l.m[m]) : ""}</td>`).join("")}<td class="note">${[...l.src].map(s => H(SRC[s] || s)).join(", ")}</td></tr>`).join("") : ""); }).join("")}
    <tr style="border-top:2px solid #ccc"><td><b>Total overhead</b></td><td class="n"><b>${$0(total)}</b></td>${months.map(m => `<td class="n"><b>${$0(mTot(m))}</b></td>`).join("")}<td></td></tr>
    </tbody></table></div>
    <div class="note" style="margin-top:10px">Sources: Capital One card, Chase operating + office accounts (real Intuit payroll; SBA loan = interest only; vehicle payoffs left out), Track ledger, monthly expenses and Tools &amp; costs in Costs setup. Owner draws and personal charges are never counted. Yearly bills that are spread show their monthly share.${(J.no_cost_sal || []).length ? " Salaried pay is inside the Intuit payroll total; type yearly pay for " + H(J.no_cost_sal.join(", ")) + " to put it in the right department." : ""}</div></div>`;
  dlg.querySelector("[data-ohclose]").onclick = () => dlg.close();
  dlg.querySelectorAll("[data-ohn]").forEach(b => b.onclick = () => { OH.n = +b.dataset.ohn; overhead(); });
  dlg.querySelectorAll("[data-ohd]").forEach(b => b.onclick = () => { const k = b.dataset.ohd; OH.depts[k] = OH.depts[k] ? 0 : 1; overhead(); });
  dlg.querySelector("[data-ohpay]").onclick = () => { OH.pay = OH.pay ? 0 : 1; overhead(); };
  dlg.querySelectorAll("[data-ohg]").forEach(b => b.onclick = () => { const g = b.dataset.ohg; OH.open[g] = !OH.open[g]; overhead(); });
}


// ---------------- Update missing data (Brandon 2026-12-11: one button for what pulls miss or we must upload) ----------------
const UPD = { tab:"" };
async function updateData(){
  let dlg = document.getElementById("upddlg");
  if(!dlg){ dlg = document.createElement("dialog"); dlg.id = "upddlg"; dlg.className = "acct"; dlg.style.cssText = "max-width:980px;width:95vw;border:none;border-radius:16px;padding:0";
    document.body.appendChild(dlg); dlg.addEventListener("click", e => { if(e.target === dlg) dlg.close(); }); }
  if(!dlg.open) dlg.showModal();
  dlg.innerHTML = `<div style="padding:18px 20px" class="note">Checking what's missing…</div>`;
  const [h, ln, up] = await Promise.all([sb.rpc("acct_health"), sb.rpc("acct_loans_list"), sb.rpc("acct_uploads_list")]);
  if(h.error){ dlg.innerHTML = `<div style="padding:18px 20px" class="bad">${H(err(h.error))}</div>`; return; }
  const t = today(), age = s => s.last ? Math.round((pd(t) - pd(s.last)) / 864e5) : null;
  const src = h.data.sources || [], todo = h.data.todo || [], loans = ln.data || [], ups = up.data || [];
  const card = src.find(s => s.key === "card") || {};
  const stale = s => { const a = age(s); return a == null || a > s.max_days; };
  const box = (icon, title, state, inner, bad) => `<div class="card" style="margin:0 0 10px;padding:12px 14px;border-left:4px solid ${bad ? "#c0392b" : "#3c7d3c"}">
      <div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b>${icon} ${title}</b><span class="note">${state}</span></div>${inner}</div>`;
  dlg.innerHTML = `<div style="padding:18px 20px;max-height:86vh;overflow:auto">
    <div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;flex:1">📥 Update missing data</h3><button type="button" class="btn2" id="updx">✕</button></div>
    <p class="note" style="margin:4px 0 14px">What the hub can't pull by itself. Upload it here and the P&amp;L picks it up right away (files in the last box wait for Claude to read them in).</p>
    <h4 style="margin:6px 0">Pulled by the hub</h4>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">${src.map(s => `<span class="pill" title="${H(s.how)}" style="background:${stale(s) ? "#fdecea" : "#e7f3e3"};color:${stale(s) ? "#9b1c1c" : "#1e5a24"}">${stale(s) ? "⚠" : "✓"} ${H(s.name)}: ${s.last ? fper(s.last, "day") : "none"}</span>`).join("")}</div>
    <h4 style="margin:6px 0">Upload or type in</h4>
    ${box("💳", "Capital One card", "Last charge in the hub: " + (card.last ? fper(card.last, "day") : "none"),
      `<p class="note" style="margin:6px 0">Capital One ▸ Transactions ▸ Download ▸ CSV (pick dates from the last charge above to today).</p>
       <label class="btn2" style="cursor:pointer">⬆ Upload the card CSV<input type="file" id="updcard" accept=".csv,text/csv" style="display:none"></label>`, stale(card))}
    ${box("🏦", "Chase bank accounts", "Business checking, office, Moose PM",
      `<p class="note" style="margin:6px 0">Chase ▸ the account ▸ Download account activity ▸ CSV. Same lines never load twice.</p>
       <select id="updacct" style="width:auto;display:inline-block;min-height:36px"><option value="">Which account?</option>${[["1895","VRPC Business (operating)"],["1005","Moose 1101 (office)"],["6039","Moose PM Business"],["0776","VRPC Client Trust"],["3612","VRPC RE Trust"],["7572","Moose PM Trust"]].map(([k, l]) => `<option value="${k}">…${k} ${l}</option>`).join("")}</select>
       <label class="btn2" style="cursor:pointer">⬆ Upload the bank CSV<input type="file" id="updbank" accept=".csv,text/csv" style="display:none"></label>`)}
    ${loans.map(l => box("🏛", H(l.name), l.how === "statement" ? `Balance ${$0(l.balance)} on ${fper(l.as_of, "day")} (from a statement)` : "Balance is an estimate: type the real one from the statement",
      `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center"><input id="ulb_${H(l.key)}" type="number" step="0.01" placeholder="Balance owed" style="width:160px"><input id="uld_${H(l.key)}" type="date" style="width:160px">
       <input id="uls_${H(l.key)}" placeholder="Where from (e.g. SBA statement Dec 2026)" style="width:280px"><button type="button" class="btn" data-ulsave="${H(l.key)}">Save</button></div>`, l.how !== "statement")).join("")}
    ${box("🔑", "Advantage lease pay-out", "Type each quarter's pay-out when it arrives",
      `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center"><input id="upq" placeholder="2026 Q4" style="width:100px"><input id="upa" type="number" step="0.01" placeholder="Amount paid" style="width:130px">
       <input id="upm" type="number" step="0.01" placeholder="Long-stay fees taken off" style="width:190px"><input id="upd" type="date" style="width:150px"><input id="ups" placeholder="Where from (email, report)" style="width:220px">
       <button type="button" class="btn" id="upsave">Save</button></div>`)}
    ${box("📎", "Other files", "Payroll reports, loan statements, vendor invoices, Amazon orders, anything else",
      `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center"><select id="ufk" style="width:auto;min-height:36px">${["Payroll report","Loan statement","Vendor invoice","Bank / card statement","Amazon orders","Lease / Advantage report","Other"].map(x => `<option>${x}</option>`).join("")}</select>
       <input id="ufn" placeholder="What is it? (optional)" style="width:260px"><label class="btn2" style="cursor:pointer">⬆ Upload a file<input type="file" id="uff" style="display:none"></label></div>
       ${ups.length ? `<table style="margin-top:8px"><thead><tr><th>File</th><th>What</th><th>By</th><th>Status</th><th></th></tr></thead><tbody>${ups.slice(0, 12).map(u => `<tr><td>${H(u.name || "")}<span class="sw">${H(String(u.at).slice(0, 10))}</span></td><td>${H(u.kind)}${u.note ? `<span class="sw">${H(u.note)}</span>` : ""}</td><td>${H(u.by_name || "")}</td>
         <td>${u.status === "new" ? `<span class="pill o">Waiting to be read in</span>` : u.status === "done" ? "✓ In the hub" : "Not needed"}${u.done_note ? `<span class="sw">${H(u.done_note)}</span>` : ""}</td>
         <td><button type="button" class="lnk" data-ufo="${H(u.path)}">Open</button>${u.status === "new" ? ` <button type="button" class="lnk" data-ufd="${u.id}">Mark read in</button>` : ""}</td></tr>`).join("")}</tbody></table>` : ""}`)}
    ${todo.length ? `<h4 style="margin:12px 0 6px">Still to fix</h4><ul class="smart" style="margin:0;padding-left:20px">${todo.map(x => `<li><b>${H(x.what)}</b> <span class="note">${H(x.why)}</span>${x.go ? ` <a href="${H(x.go)}" data-updgo>Fix it →</a>` : ""}</li>`).join("")}</ul>` : ""}
  </div>`;
  const re = () => { P.cache = {}; updateData(); };
  dlg.querySelector("#updx").onclick = () => dlg.close();
  dlg.querySelectorAll("[data-updgo]").forEach(a => a.onclick = () => dlg.close());
  dlg.querySelector("#updcard").onchange = async e => { const f = e.target.files[0]; if(!f) return;
    const rows = csvRows(await f.text()); const hd = rows.shift() || [];
    const ix = n => hd.findIndex(c => c.trim().toLowerCase() === n);
    const I = { td:ix("transaction date"), pd:ix("posted date"), card:ix("card no."), desc:ix("description"), cat:ix("category"), debit:ix("debit"), credit:ix("credit") };
    if(Object.values(I).some(i => i < 0)){ await mmAlert("That doesn't look like a Capital One transaction download. In Capital One: Transactions ▸ Download ▸ CSV."); e.target.value = ""; return; }
    const out = rows.filter(r => r.length >= hd.length - 1 && r[I.td]).map(r => Object.fromEntries(Object.entries(I).map(([k, i]) => [k, r[i] ?? ""])));
    const rr = await sb.rpc("acct_card_upload", { p_rows:out, p_file:f.name }); e.target.value = "";
    if(rr.error){ await mmAlert("Not loaded: " + err(rr.error)); return; }
    await mmAlert(`Loaded ${rr.data.new} new charge${rr.data.new === 1 ? "" : "s"} (${rr.data.rows} in the file, ${rr.data.from} – ${rr.data.to}). Lines already in the hub were skipped.`); re(); };
  dlg.querySelector("#updbank").onchange = async e => { const f = e.target.files[0]; if(!f) return;
    let acct = dlg.querySelector("#updacct").value; const m = f.name.match(/Chase(\d{4})_Activity/i); if(!acct && m) acct = m[1];
    if(!acct){ await mmAlert("Pick which Chase account the file is from first."); e.target.value = ""; return; }
    const rows = csvRows(await f.text()); const hd = rows.shift() || [];
    const ix = n => hd.findIndex(c => c.trim().toLowerCase() === n);
    const I = { day:ix("posting date"), desc:ix("description"), amount:ix("amount"), type:ix("type"), balance:ix("balance"), details:ix("details"), check:ix("check or slip #") };
    if(I.day < 0 || I.desc < 0 || I.amount < 0){ await mmAlert("That doesn't look like a Chase activity download (needs Posting Date, Description, Amount)."); e.target.value = ""; return; }
    const out = rows.filter(r => r[I.day]).map(r => Object.fromEntries(Object.entries(I).map(([k, i]) => [k, i < 0 ? "" : (r[i] ?? "").trim()])));
    const rr = await sb.rpc("acct_bank_upload", { p_rows:out, p_acct:acct, p_file:f.name }); e.target.value = "";
    if(rr.error){ await mmAlert("Not loaded: " + err(rr.error)); return; }
    await mmAlert(`Loaded ${rr.data.new} new bank line${rr.data.new === 1 ? "" : "s"} for …${acct} (${rr.data.rows} in the file, ${rr.data.from} – ${rr.data.to}). Lines already in the hub were skipped.`); re(); };
  dlg.querySelectorAll("[data-ulsave]").forEach(b => b.onclick = async () => { const k = b.dataset.ulsave;
    const bal = +dlg.querySelector("#ulb_" + k).value, d = dlg.querySelector("#uld_" + k).value, s = dlg.querySelector("#uls_" + k).value.trim();
    if(!bal || !d || !s){ await mmAlert("Type the balance, its date and where it came from."); return; }
    const rr = await sb.rpc("acct_loan_set", { p_key:k, p_balance:bal, p_as_of:d, p_source:s }); if(rr.error){ await mmAlert("Not saved: " + err(rr.error)); return; } re(); });
  dlg.querySelector("#upsave").onclick = async () => { const q = dlg.querySelector("#upq").value.trim(), a = +dlg.querySelector("#upa").value, s = dlg.querySelector("#ups").value.trim();
    if(!/^\d{4} Q[1-4]$/.test(q) || !a || !s){ await mmAlert("Type the quarter like 2026 Q4, the amount and where it came from."); return; }
    const rr = await sb.rpc("acct_lease_payout_add", { p_quarter:q, p_paid_on:dlg.querySelector("#upd").value || null, p_amount:a, p_minus:+dlg.querySelector("#upm").value || 0, p_note:null, p_source:s });
    if(rr.error){ await mmAlert("Not saved: " + err(rr.error)); return; } re(); };
  dlg.querySelector("#uff").onchange = async e => { const f = e.target.files[0]; if(!f) return;
    const me = (await sb.auth.getUser()).data.user; const path = `${me ? me.id : "x"}/${Date.now()}-${f.name.replace(/[^\w.\-]+/g, "_")}`;
    const st = await sb.storage.from("acct-uploads").upload(path, f); e.target.value = "";
    if(st.error){ await mmAlert("Not uploaded: " + err(st.error)); return; }
    const rr = await sb.rpc("acct_upload_add", { p_kind:dlg.querySelector("#ufk").value, p_note:dlg.querySelector("#ufn").value.trim() || null, p_path:path, p_name:f.name });
    if(rr.error){ await mmAlert("Not saved: " + err(rr.error)); return; }
    await mmAlert("Uploaded. Brandon gets a heads-up to have Claude read it into the hub."); re(); };
  dlg.querySelectorAll("[data-ufo]").forEach(b => b.onclick = async () => { const r = await sb.storage.from("acct-uploads").createSignedUrl(b.dataset.ufo, 600); if(r.data) window.open(r.data.signedUrl, "_blank"); });
  dlg.querySelectorAll("[data-ufd]").forEach(b => b.onclick = async () => { const n = await mmAsk("What did it update? (optional)"); if(n === null) return;
    const rr = await sb.rpc("acct_upload_set", { p_id:+b.dataset.ufd, p_status:"done", p_note:n || null }); if(rr.error){ await mmAlert("Not saved: " + err(rr.error)); return; } re(); });
}

window.acctPnl = { tech:techStack, overhead, update:updateData, tabs:["pnl", "budgets", "lease", "upcharges", "invoices", "cards", "setup"], fill(v, body, tab){ css(); return tab === "invoices" ? invView(v, body) : tab === "pnl" ? pnlView(v, body) : tab === "budgets" ? budView(v, body) : tab === "lease" ? leaseView(v, body) : tab === "upcharges" ? upView(v, body) : tab === "cards" ? watchView(v, body) : setView(v, body); } };
})();
