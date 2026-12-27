/* analytics.js (Brandon 2026-10-28): Reports & Analytics ▸ Key Data reports.
   Loaded by hub.html; uses its sb / $ / esc / hashArg. Data: analytics_market_trend() + analytics_vs_comps() (hub_analytics.sql),
   both gated by hub_can('analytics') in Supabase. Routes: #/an/market · #/an/comps
   Round 2 (2026-10-28, hub_analytics_2.sql): #/an/demand · #/an/pace · #/an/top · #/an/home/<comp id> · #/an/channels
   Round 3 (2026-10-28, hub_analytics_3.sql): #/an/worst · #/an/worst/<comp id> */
(function(){
const CSS = `
.anbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px} .anbar select,.anbar input{width:auto;min-width:150px} .anbar input{flex:1} .anbar textarea.angrow{flex:1;min-width:150px;min-height:40px;height:40px;resize:vertical;overflow-y:hidden;line-height:1.4}
.anwrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.antbl{width:100%;border-collapse:collapse;font-size:13.5px;font-variant-numeric:tabular-nums}
.antbl th,.antbl td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}
.antbl th{font-size:12px;color:var(--muted);font-weight:700;background:var(--ground);position:sticky;top:0;cursor:pointer}
.antbl th:first-child,.antbl td:first-child,.antbl td.l,.antbl th.l{text-align:left}
.antbl tr.fut td{color:var(--ink-2);font-style:italic} .antbl tr:last-child td{border-bottom:0}
.anup{color:var(--green,#2f7a3a);font-weight:700} .andn{color:var(--red,#b3261e);font-weight:700}
.ankpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 12px}
.ankpi .card{margin:0;padding:12px 14px} .ankpi b{display:block;font-size:22px} .ankpi small{color:var(--muted)}
.ankpi button.card{font:inherit;color:inherit;text-align:left;width:auto;min-height:0;background:var(--card);border:1px solid var(--line);cursor:pointer} .ankpi button.card:hover{border-color:var(--forest-2,#5b8a1e)} .ankpi button.card.on{border-color:var(--forest-2,#5b8a1e);box-shadow:0 0 0 2px var(--forest-2,#5b8a1e) inset}
.antfn{font-size:13px;color:var(--muted);margin:-4px 2px 10px}
.ansrc{font-size:12.5px;color:var(--muted);margin:8px 0 0}
.anch{position:relative;border:1px solid var(--line);border-radius:12px;background:var(--card);padding:10px 12px 6px;margin:0 0 12px}
.anch h4{margin:0 0 4px;font-size:14px} .anch svg{display:block;width:100%;height:auto;overflow:visible}
.anch .ax{font-size:11px;fill:var(--muted)} .anch .gr{stroke:var(--line);stroke-width:1}
.anleg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;color:var(--ink-2);margin:2px 0 0} .anleg i{display:inline-block;width:18px;height:0;border-top:2px solid;vertical-align:middle;margin-right:5px}
.antip{position:absolute;pointer-events:none;background:var(--ink,#1d2a22);color:#fff;font-size:12px;line-height:1.35;padding:6px 8px;border-radius:8px;white-space:nowrap;display:none;z-index:2}
.anch2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:12px} .anch2 .anch{margin:0}
.anh3{margin:20px 0 6px;font-size:17px} .anlink{font-weight:700;color:var(--pine);text-decoration:none} .anlink:hover{text-decoration:underline}
.anbarc{display:inline-block;height:8px;border-radius:4px;background:var(--forest-2,#2f5d3a);vertical-align:middle;margin-left:6px}`;
let cssDone = false;
const css = () => { if(cssDone) return; cssDone = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); };
const pct = v => v == null || isNaN(v) ? "—" : (v * 100).toFixed(1) + "%";
const usd = v => v == null || isNaN(v) ? "—" : "$" + Math.round(v).toLocaleString();
const pts = (a, b) => a == null || b == null ? "—" : `<span class="${a >= b ? "anup" : "andn"}">${a >= b ? "+" : ""}${((a - b) * 100).toFixed(1)} pts</span>`;
const chg = (a, b) => a == null || b == null || !b ? "—" : `<span class="${a >= b ? "anup" : "andn"}">${a >= b ? "+" : ""}${((a / b - 1) * 100).toFixed(0)}%</span>`;
const mon = s => new Date(s + "T12:00").toLocaleDateString(undefined, { month:"short", year:"numeric" });
const dt = s => s ? new Date(s).toLocaleDateString(undefined, { month:"short", day:"numeric", year:"numeric" }) : "—";
const back = `<p style="margin:0 0 6px"><a href="#/reports">← All reports</a></p>`;
const fail = (v, e) => v.innerHTML = `<div class="page">${back}<div class="card"><p class="muted">Couldn't load: ${esc(e.message || e)}</p></div></div>`;
/* Line chart (dataviz rules: one y-axis, thin 2px lines, legend for 2+ series, hover tooltip, table alongside).
   series = [{ name, vals:[number|null], color, dash }]; labels = x labels; fmt = value -> text. */
function lineChart(el, title, labels, series, fmt){
  const W = 640, H = 220, L = 46, R = 10, T = 10, B = 26, all = series.flatMap(s => s.vals).filter(x => x != null && !isNaN(x));
  if(!all.length){ el.innerHTML = `<div class="anch"><h4>${esc(title)}</h4><p class="muted">No data.</p></div>`; return; }
  const max = Math.max(...all) * 1.08 || 1, n = labels.length, X = i => L + (n < 2 ? 0 : i * (W - L - R) / (n - 1)), Y = v => T + (H - T - B) * (1 - v / max);
  const ticks = [0, .25, .5, .75, 1].map(f => f * max), every = Math.max(1, Math.ceil(n / 8));
  const path = s => { let d = "", on = false; s.vals.forEach((v, i) => { if(v == null || isNaN(v)){ on = false; return; } d += (on ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); on = true; }); return d; };
  el.innerHTML = `<div class="anch"><h4>${esc(title)}</h4><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">
    ${ticks.map(t => `<line class="gr" x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}"/><text class="ax" x="${L - 6}" y="${Y(t) + 4}" text-anchor="end">${esc(fmt(t))}</text>`).join("")}
    ${labels.map((l, i) => i % every ? "" : `<text class="ax" x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`).join("")}
    ${series.map(s => `<path d="${path(s)}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ' stroke-dasharray="5 4"' : ""}/>`).join("")}
    <line class="cx" x1="0" x2="0" y1="${T}" y2="${H - B}" stroke="var(--muted)" stroke-width="1" style="display:none"/>
    ${series.map((s, k) => `<circle class="dot" data-k="${k}" r="4" fill="${s.color}" stroke="var(--card)" stroke-width="2" style="display:none"/>`).join("")}
    <rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent" class="hit"/></svg>
    ${series.length > 1 ? `<div class="anleg">${series.map(s => `<span><i style="border-color:${s.color};${s.dash ? "border-top-style:dashed" : ""}"></i>${esc(s.name)}</span>`).join("")}</div>` : ""}
    <div class="antip"></div></div>`;
  const svg = el.querySelector("svg"), tip = el.querySelector(".antip"), cx = el.querySelector(".cx"), box = el.querySelector(".anch");
  const hide = () => { tip.style.display = cx.style.display = "none"; el.querySelectorAll(".dot").forEach(d => d.style.display = "none"); };
  const show = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, i = Math.max(0, Math.min(n - 1, Math.round((x - L) / ((W - L - R) / Math.max(1, n - 1)))));
    cx.setAttribute("x1", X(i)); cx.setAttribute("x2", X(i)); cx.style.display = "";
    el.querySelectorAll(".dot").forEach(d => { const v = series[+d.dataset.k].vals[i]; if(v == null || isNaN(v)){ d.style.display = "none"; return; } d.setAttribute("cx", X(i)); d.setAttribute("cy", Y(v)); d.style.display = ""; });
    tip.innerHTML = `<b>${esc(labels[i])}</b><br>` + series.map(s => `${esc(s.name)}: ${s.vals[i] == null || isNaN(s.vals[i]) ? "—" : esc(fmt(s.vals[i]))}`).join("<br>");
    tip.style.display = "block"; const bx = box.getBoundingClientRect(), px = e.clientX - bx.left;
    tip.style.left = Math.max(4, Math.min(px + 12, bx.width - tip.offsetWidth - 6)) + "px"; tip.style.top = (e.clientY - bx.top + 12) + "px"; };
  svg.addEventListener("pointermove", show); svg.addEventListener("pointerleave", hide);
}
const C1 = "var(--forest-2,#2f5d3a)", C2 = "var(--muted,#7a857d)", C3 = "var(--blue,#2b5c8a)";
const noAccess = v => location.replace("#/reports");
const homeLink = (id, label) => `<a class="anlink" href="#/an/home/${encodeURIComponent(id)}">${esc(label || id)}</a>`;
// sortable table: cols = [{ k, t, f(row)->html, v(row)->sort value, l (left) }]
function table(el, cols, rows, sortK, cls, asc){   // asc = start ascending (dates, ranks)
  let k = sortK, dir = asc ? 1 : -1;
  const draw = () => { const c = cols.find(x => x.k === k), val = c && (c.v || (r => r[c.k]));   // no sort key = keep the rows' order
    const L = !c ? rows.slice() : rows.slice().sort((a, b) => { const x = val(a), y = val(b); return (x == null) - (y == null) || (x < y ? -1 : x > y ? 1 : 0) * dir; });
    el.innerHTML = `<div class="anwrap"><table class="antbl"><thead><tr>${cols.map(c => `<th class="${c.l ? "l" : ""}" data-k="${c.k}">${esc(c.t)}${c.k === k ? (dir < 0 ? " ↓" : " ↑") : ""}</th>`).join("")}</tr></thead>
      <tbody>${L.map(r => `<tr class="${cls ? cls(r) : ""}">${cols.map(c => `<td class="${c.l ? "l" : ""}">${c.f ? c.f(r) : esc(r[c.k] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    el.querySelectorAll("th").forEach(th => th.onclick = () => { dir = th.dataset.k === k ? -dir : -1; k = th.dataset.k; draw(); }); };
  draw();
}

/* Market trends: Key Data market KPIs, Airbnb + VRBO combined (weighted by listings), each month vs. the same month a year before. */
let MK = null;
async function market(v){
  v.innerHTML = `<div class="page wide">${back}<h2>Market trends by neighborhood</h2><p class="muted">Loading…</p></div>`;
  if(!MK){ const all = [];   // 1,000 rows at a time (the most one question brings back): before 2026-12-27 only the first 12 of 41 neighborhoods showed, and never Park City as a whole
    for(let i = 0; i < 12; i++){ const r = await sb.rpc("analytics_market_trend").range(i * 1000, i * 1000 + 999); if(r.error) return fail(v, r.error); all.push(...(r.data || [])); if((r.data || []).length < 1000) break; }
    MK = all; }
  if(!MK.length){ location.replace("#/reports"); return; }
  const markets = [...new Set(MK.map(x => x.market))].sort(), cap = MK.reduce((a, x) => x.captured_at > a ? x.captured_at : a, "");
  const thisMonth = new Date().toISOString().slice(0, 7) + "-01";
  v.innerHTML = `<div class="page wide">${back}<h2>Market trends by neighborhood</h2>
    <p class="muted">How each Park City-area neighborhood is renting on Airbnb and VRBO, month by month, against the same month a year earlier. Months from now on (in italics) show only what is booked so far, so they aren't compared with last year's final numbers. Click a column to sort.</p>
    <div class="anbar"><select id="anm">${markets.map(m => `<option${m === "Park City Area" ? " selected" : ""}>${esc(m)}</option>`).join("")}</select>
      <select id="ano"><option value="">Airbnb + VRBO</option><option value="airbnb">Airbnb</option><option value="vrbo">VRBO</option></select></div>
    <div class="anch2"><div id="anc1"></div><div id="anc2"></div></div><div id="anmt" style="margin-top:12px"></div>
    <h3 style="margin:18px 0 6px">All neighborhoods · last 12 full months</h3><div id="anall"></div>
    <p class="ansrc">Source: Key Data market KPIs (via the Rates pull), latest capture ${esc(dt(cap))}. Occupancy = Key Data guest occupancy; ADR = average nightly rate; RevPAR = revenue per available night.</p></div>`;
  // combine channels / months from Key Data's raw totals, the way Key Data computes them (occ = guest ÷ property nights, ADR = rent ÷ guest nights)
  const roll = list => { const s = f => list.reduce((a, x) => a + (+x[f] || 0), 0), gn = s("guest_nights"), pn = s("property_nights"), rev = s("revenue"), ci = s("checkins");
    if(!pn) return null;
    const byCi = f => ci ? list.reduce((a, x) => a + (+x[f] || 0) * (+x.checkins || 0), 0) / ci : null;
    return { listings:s("homes"), occ:gn / pn, adr:gn ? rev / gn : null, revpar:rev / pn, win:byCi("booking_window"), stay:byCi("stay_length") }; };
  const pick = (m, o) => MK.filter(x => x.market === m && (!o || x.ota === o));
  const byMonth = list => { const g = {}; list.forEach(x => (g[x.month] = g[x.month] || []).push(x)); const out = {}; Object.keys(g).forEach(k => out[k] = roll(g[k])); return out; };
  const draw = () => { const o = $("#ano").value, M = byMonth(pick($("#anm").value, o));
    const ly = s => { const d = new Date(s + "T12:00"); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 7) + "-01"; };
    const rows = Object.keys(M).filter(k => M[ly(k)]).map(k => ({ month:k, fut:k >= thisMonth, ...M[k], p:M[ly(k)] }));
    // future months are only "booked so far"; Key Data has no same-date-last-year pace, so no change vs. last year's final month
    const nc = `<span class="muted" title="Still booking — not comparable with last year's final numbers">—</span>`;
    table($("#anmt"), [
      { k:"month", t:"Month", l:1, f:r => esc(mon(r.month)) + (r.fut ? " · booked so far" : "") },
      { k:"occ", t:"Occupancy", f:r => pct(r.occ) }, { k:"occ_ly", t:"Last year (final)", v:r => r.p.occ, f:r => pct(r.p.occ) }, { k:"occ_d", t:"Change", v:r => r.fut ? null : r.occ - r.p.occ, f:r => r.fut ? nc : pts(r.occ, r.p.occ) },
      { k:"adr", t:"ADR", f:r => usd(r.adr) }, { k:"adr_ly", t:"Last year (final)", v:r => r.p.adr, f:r => usd(r.p.adr) }, { k:"adr_d", t:"Change", v:r => r.fut ? null : r.adr / r.p.adr, f:r => r.fut ? nc : chg(r.adr, r.p.adr) },
      { k:"revpar", t:"RevPAR", f:r => usd(r.revpar) }, { k:"rp_d", t:"vs. last year", v:r => r.fut ? null : r.revpar / r.p.revpar, f:r => r.fut ? nc : chg(r.revpar, r.p.revpar) },
      { k:"win", t:"Books ahead (days)", f:r => r.win == null ? "—" : Math.round(r.win) }, { k:"stay", t:"Avg stay (nights)", f:r => r.stay == null ? "—" : r.stay.toFixed(1) },
      { k:"listings", t:"Listings", f:r => Math.round(r.listings).toLocaleString() }
    ], rows, "month", r => r.fut ? "fut" : "");
    const cr = rows.slice().sort((a, b) => a.month < b.month ? -1 : 1), lb = cr.map(r => new Date(r.month + "T12:00").toLocaleDateString(undefined, { month:"short", year:"2-digit" }));
    lineChart($("#anc1"), "Occupancy", lb, [{ name:"This year", vals:cr.map(r => r.occ), color:C1 }, { name:"Same month last year (final)", vals:cr.map(r => r.p.occ), color:C2, dash:1 }], v => (v * 100).toFixed(0) + "%");
    lineChart($("#anc2"), "RevPAR (revenue per available night)", lb, [{ name:"This year", vals:cr.map(r => r.revpar), color:C1 }, { name:"Same month last year (final)", vals:cr.map(r => r.p.revpar), color:C2, dash:1 }], v => "$" + Math.round(v));
    // all markets, last 12 full months
    const end = thisMonth, start = (() => { const d = new Date(end + "T12:00"); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 10); })();
    const all = markets.map(m => { const L = pick(m, o).filter(x => x.month >= start && x.month < end); const r = roll(L); if(!r) return null;
      const months = new Set(L.map(x => x.month)).size; return { market:m, ...r, listings:r.listings / (months || 1) }; }).filter(Boolean);
    table($("#anall"), [
      { k:"market", t:"Neighborhood", l:1 }, { k:"occ", t:"Occupancy", f:r => pct(r.occ) }, { k:"adr", t:"ADR", f:r => usd(r.adr) },
      { k:"revpar", t:"RevPAR", f:r => usd(r.revpar) }, { k:"win", t:"Books ahead (days)", f:r => r.win == null ? "—" : Math.round(r.win) },
      { k:"stay", t:"Avg stay (nights)", f:r => r.stay == null ? "—" : r.stay.toFixed(1) }, { k:"listings", t:"Avg listings", f:r => Math.round(r.listings).toLocaleString() }
    ], all, "revpar"); };
  $("#anm").onchange = $("#ano").onchange = draw; draw();
}

/* Moose homes vs. their comps (like for like, 2026-10-28): Key Data's numbers for our own Airbnb listing vs. Key Data's numbers for the
   Primary comps in the home's rate set, same months, same method. Track actuals sit alongside for real money.
   Why: Key Data estimates run high (our homes 2025-10..2026-09: Key Data ADR ~$528 avg vs. Track $279), and its "guest"
   occupancy appears to include some owner/blocked nights, so Track vs. Key Data is not a fair comparison. */
async function comps(v){
  v.innerHTML = `<div class="page wide">${back}<h2>Moose homes vs. their comps</h2><p class="muted">Loading…</p></div>`;
  const r = await sb.rpc("analytics_vs_comps"); if(r.error) return fail(v, r.error);
  const H = r.data || [];
  if(!H.length){ location.replace("#/reports"); return; }
  const W = H[0], areas = [...new Set(H.map(x => x.area).filter(Boolean))].sort();
  H.forEach(x => { ["our_occ","our_adr","comp_occ","comp_adr","our_rent","kd_occ","kd_adr"].forEach(f => x[f] = x[f] == null ? null : +x[f]);
    x.kd = x.kd_months > 0 && x.kd_occ != null && x.comp_occ != null;
    x.kd_rp = x.kd ? x.kd_occ * (x.kd_adr || 0) : null; x.comp_rp = x.comp_occ != null ? x.comp_occ * (x.comp_adr || 0) : null; });
  const KD = H.filter(x => x.kd), avg = (k, L) => { const z = L.filter(x => x[k] != null); return z.length ? z.reduce((s, x) => s + x[k], 0) / z.length : null; };
  v.innerHTML = `<div class="page wide">${back}<h2>Moose homes vs. their comps</h2>
    <p class="muted">Each of our homes against the comps in its rate set, from ${esc(dt(W.win_from + "T12:00"))} (or the month of the home's first Track stay) to ${esc(dt(W.win_to + "T12:00"))}. Click a column to sort.</p>
    <div class="card" style="border-color:var(--blue,#2b5c8a);background:var(--blue-soft,#eef4fa)"><b>Like for like:</b> both sides are Key Data's numbers, measured the same way for the same months — our own Airbnb listing vs. the comps' listings.
      Key Data's nightly rates run higher than what we actually collect (these homes: Key Data ${usd(avg("kd_adr", KD))} vs. Track ${usd(avg("our_adr", KD))} a night, average of homes), so use the <b>Track</b> columns for real money.
      ${H.length - KD.length} home${H.length - KD.length === 1 ? "" : "s"} without a Key Data listing show “—”.</div>
    <div class="ankpi" id="ank" style="margin-top:12px"></div>
    <div class="anbar"><input id="anq" type="search" placeholder="Search homes or rate sets"><select id="ana"><option value="">All areas</option>${areas.map(a => `<option>${esc(a)}</option>`).join("")}</select>
      <select id="anf"><option value="">All homes</option><option value="ahead">Ahead of comps (RevPAR)</option><option value="behind">Behind comps (RevPAR)</option></select></div>
    <div id="anct"></div>
    <p class="ansrc">Sources: <b>Key Data</b> listing KPIs (monthly, captured ${esc(dt(W.kd_captured))}) for our Airbnb listing and for the Primary comps in each rate set: occupancy = guest nights ÷ all nights, ADR = rent ÷ guest nights, RevPAR = occupancy × ADR (Key Data's method).
      <b>Track</b> stays (guest stays, not cancelled; nights and rent split by the nights inside the window), synced ${esc(dt(H.reduce((a, x) => x.track_synced > a ? x.track_synced : a, "")))}; Track occupancy = guest nights ÷ every night since the home's start.
      Averages in the boxes are averages of homes.</p></div>`;
  const draw = () => { const q = $("#anq").value.toLowerCase(), a = $("#ana").value, f = $("#anf").value;
    const L = H.filter(x => (!q || ((x.home || "") + " " + (x.set_name || "")).toLowerCase().includes(q)) && (!a || x.area === a)
      && (!f || (x.kd && (f === "ahead" ? x.kd_rp >= x.comp_rp : x.kd_rp < x.comp_rp))));
    const K = L.filter(x => x.kd), n = (t) => K.filter(t).length;
    $("#ank").innerHTML = `<div class="card"><small>Homes compared</small><b>${K.length}</b><small>of ${L.length} shown</small></div>
      <div class="card"><small>Occupancy · ours vs. comps</small><b>${pct(avg("kd_occ", K))}</b><small>comps ${pct(avg("comp_occ", K))} · ${n(x => x.kd_occ >= x.comp_occ)} homes ahead</small></div>
      <div class="card"><small>Nightly rate · ours vs. comps</small><b>${usd(avg("kd_adr", K))}</b><small>comps ${usd(avg("comp_adr", K))} · ${n(x => x.kd_adr >= x.comp_adr)} homes ahead</small></div>
      <div class="card"><small>RevPAR · ours vs. comps</small><b>${usd(avg("kd_rp", K))}</b><small>comps ${usd(avg("comp_rp", K))} · ${n(x => x.kd_rp >= x.comp_rp)} homes ahead</small></div>
      <div class="card"><small>Guest rent collected (Track)</small><b>${usd(L.reduce((s, x) => s + (x.our_rent || 0), 0))}</b><small>${L.reduce((s, x) => s + (x.our_nights || 0), 0).toLocaleString()} guest nights</small></div>`;
    table($("#anct"), [
      { k:"home", t:"Home", l:1, f:r => homeLink(r.home_id, r.home) }, { k:"set_name", t:"Rate set", l:1 }, { k:"area", t:"Area", l:1 }, { k:"bedrooms", t:"Beds" },
      { k:"kd_occ", t:"Our occ.", f:r => r.kd ? pct(r.kd_occ) : "—" }, { k:"comp_occ", t:"Comps occ.", f:r => pct(r.comp_occ) },
      { k:"occ_d", t:"Gap", v:r => r.kd ? r.kd_occ - r.comp_occ : null, f:r => r.kd ? pts(r.kd_occ, r.comp_occ) : "—" },
      { k:"kd_adr", t:"Our ADR", f:r => r.kd ? usd(r.kd_adr) : "—" }, { k:"comp_adr", t:"Comps ADR", f:r => usd(r.comp_adr) },
      { k:"adr_d", t:"Gap", v:r => r.kd && r.comp_adr ? r.kd_adr / r.comp_adr : null, f:r => r.kd ? chg(r.kd_adr, r.comp_adr) : "—" },
      { k:"kd_rp", t:"Our RevPAR", f:r => r.kd ? usd(r.kd_rp) : "—" }, { k:"comp_rp", t:"Comps RevPAR", f:r => usd(r.comp_rp) },
      { k:"rp_d", t:"Gap", v:r => r.kd && r.comp_rp ? r.kd_rp / r.comp_rp : null, f:r => r.kd ? chg(r.kd_rp, r.comp_rp) : "—" },
      { k:"our_occ", t:"Track occ.", f:r => pct(r.our_occ) }, { k:"our_adr", t:"Track ADR", f:r => usd(r.our_adr) },
      { k:"our_rent", t:"Track guest rent", f:r => usd(r.our_rent) }, { k:"comp_count", t:"Comps" }
    ], L, "rp_d"); };
  $("#anq").oninput = $("#ana").onchange = $("#anf").onchange = draw; draw();
}

/* ---------- Round 2 (Brandon 2026-10-28) ---------- */
const dShort = s => new Date(s + "T12:00").toLocaleDateString(undefined, { month:"short", day:"numeric" });
const dDay = s => new Date(s + "T12:00").toLocaleDateString(undefined, { weekday:"short", month:"short", day:"numeric" });
const mDays = m => { const d = new Date(m + "T12:00"); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
const lastYear = m => { const d = new Date(m + "T12:00"); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 10); };
const ORIG = { DFW:"Dallas / Houston / Austin", SYD:"Sydney / Melbourne / Brisbane", JFK:"New York area", LAX:"California", DEN:"Denver", SEA:"Seattle", ATL:"Atlanta", BOS:"Boston", PHX:"Phoenix / Tucson", ORD:"Chicago" };
const origin = o => ORIG[(o || "").split(",")[0]] || o;
const weekOf = s => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); };   // Monday
const num = (x, ks) => ks.forEach(f => x[f] = x[f] == null ? null : +x[f]);

/* Demand signals: SerpApi (Google Trends, Google ranking, Google Hotels, Google Flights, Google local events), Ticketmaster, Track. */
async function demand(v){
  v.innerHTML = `<div class="page wide">${back}<h2>Demand signals</h2><p class="muted">Loading…</p></div>`;
  const r = await sb.rpc("analytics_demand"); if(r.error) return fail(v, r.error);
  const D = r.data; if(!D) return noAccess(v);
  const terms = [...new Set(D.trends.map(x => x.s.split(" | ")[0]))].sort(), regions = [...new Set(D.trends.map(x => x.s.split(" | ")[1]))].sort();
  const areas = [...new Set(D.hotels.map(x => x.area))].filter(a => a === "Park City" || a.startsWith("Heber"));
  v.innerHTML = `<div class="page wide">${back}<h2>Demand signals</h2>
    <p class="muted">What's pulling guests toward Park City over the next four months, next to how many of our homes are still open.</p>
    <h3 class="anh3">Search interest (Google Trends)</h3>
    <div class="anbar"><select id="dtt">${terms.map(t => `<option${t === "Park City lodging" ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>
      <select id="dtr">${regions.map(t => `<option${t === "United States" ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
    <div id="dtc"></div>
    <p class="ansrc">Source: Google Trends via SerpApi (weekly; 0–100 is Google's relative scale for that search and place, not a count), pulled ${esc(dt(D.trends_at))}.</p>
    <h3 class="anh3">Next 120 days, week by week</h3>
    <div class="anch2"><div id="dho"></div><div id="dhh"></div></div>
    <div id="dwk" style="margin-top:12px"></div>
    <p class="ansrc">Sources: our homes = Track stays (synced ${esc(dt(D.track_at))}); hotels = Google Hotels via SerpApi, median nightly price before tax of the hotels Google lists for that check-in (latest pull per date); events = Ticketmaster within 25 miles (pulled ${esc(dt(D.events_at))}); flights = cheapest round trip into Salt Lake (SLC), Google Flights via SerpApi.</p>
    <h3 class="anh3">Events</h3>
    <div class="anbar"><input id="deq" type="search" placeholder="Search events, venues, cities"><select id="dem"><option value="999">Any distance</option><option value="5">Within 5 miles</option><option value="20">Within 20 miles</option><option value="25" selected>Within 25 miles</option></select></div>
    <div id="dev"></div>
    ${D.local.length ? `<h4 style="margin:14px 0 6px">Local events Google lists (Park City &amp; Heber)</h4><div id="dloc"></div>` : ""}
    <p class="ansrc">Sources: Ticketmaster (next 120 days; first 300 shown), Google local events via SerpApi.</p>
    <h3 class="anh3">Flights into Salt Lake</h3><div id="dfl"></div>
    <p class="ansrc">Source: Google Flights via SerpApi — cheapest round trip for a 3-night trip leaving on that date. Green = Google calls the price low, red = high; hover for airline and the typical range.</p>
    <h3 class="anh3">Our Google ranking</h3><div id="drk"></div>
    <p class="ansrc">Source: Google search results via SerpApi (page 1, organic results), latest check per search.</p></div>`;
  // search interest: last 52 weeks vs. the 52 before
  const drawT = () => { const k = $("#dtt").value + " | " + $("#dtr").value, P = D.trends.filter(x => x.s === k).sort((a, b) => a.d < b.d ? -1 : 1);
    const cur = P.slice(-52), prev = P.slice(-104, -52);
    lineChart($("#dtc"), `${$("#dtt").value} — ${$("#dtr").value}`, cur.map(x => dShort(x.d)), [{ name:"Last 52 weeks", vals:cur.map(x => +x.v), color:C1 }, { name:"Year before", vals:prev.map(x => +x.v), color:C2, dash:1 }], v => Math.round(v)); };
  $("#dtt").onchange = $("#dtr").onchange = drawT; drawT();
  // daily charts
  const O = D.open, days = O.map(x => x.d);
  lineChart($("#dho"), "Our homes each night (Track)", days.map(dShort), [{ name:"Open", vals:O.map(x => x.homes - x.guest - x.owner), color:C1 }, { name:"Guest-booked", vals:O.map(x => x.guest), color:C3 }], v => Math.round(v) + " homes");
  const hp = a => { const m = {}; D.hotels.filter(x => x.area === a).forEach(x => m[x.d] = +x.med); return days.map(d => m[d] ?? null); };
  lineChart($("#dhh"), "Hotel median price per night (before tax)", days.map(dShort), areas.map((a, i) => ({ name:a, vals:hp(a), color:[C1, C3][i] || C2 })), v => "$" + Math.round(v));
  // weekly table
  const W = {}, wk = d => (W[weekOf(d)] = W[weekOf(d)] || { w:weekOf(d), n:0, open:0, guest:0, homes:0, hot:{}, ev:[], fl:[] });
  O.forEach(x => { const w = wk(x.d); w.n++; w.open += x.homes - x.guest - x.owner; w.guest += x.guest; w.homes += x.homes; });
  D.hotels.forEach(x => { const w = W[weekOf(x.d)]; if(w) (w.hot[x.area] = w.hot[x.area] || []).push(+x.med); });
  D.events.forEach(x => { const w = W[weekOf(x.d)]; if(w && (x.mi == null || x.mi <= 25)) w.ev.push(x); });
  D.flights.forEach(x => { const w = W[weekOf(x.out)]; if(w) w.fl.push(x); });
  const avg = a => a && a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
  table($("#dwk"), [
    { k:"w", t:"Week of", l:1, f:r => esc(dDay(r.w)) },
    { k:"open", t:"Our homes open (avg/night)", v:r => r.open / r.n, f:r => Math.round(r.open / r.n) + " of " + Math.round(r.homes / r.n) },
    { k:"guest", t:"Guest-booked", v:r => r.guest / r.homes, f:r => pct(r.guest / r.homes) },
    ...areas.map(a => ({ k:"h_" + a, t:"Hotels · " + a, v:r => avg(r.hot[a]), f:r => usd(avg(r.hot[a])) })),
    { k:"ev", t:"Events ≤25 mi", v:r => r.ev.length, f:r => r.ev.length ? `${r.ev.length} <span class="muted">· ${esc(r.ev.slice(0, 2).map(e => e.t).join(", ").slice(0, 70))}</span>` : "0" },
    { k:"fl", t:"Cheapest flight to SLC", v:r => r.fl.length ? Math.min(...r.fl.map(f => +f.p)) : null,
      f:r => { if(!r.fl.length) return "—"; const f = r.fl.reduce((a, b) => +b.p < +a.p ? b : a); return `${usd(f.p)} <span class="muted">from ${esc(origin(f.o))}</span>`; } }
  ], Object.values(W).filter(w => w.n), "w", null, 1);
  // events list
  const drawE = () => { const q = $("#deq").value.toLowerCase(), mi = +$("#dem").value;
    const L = D.events.filter(x => (x.mi == null || x.mi <= mi) && (!q || [x.t, x.venue, x.city, x.cat].join(" ").toLowerCase().includes(q)));
    table($("#dev"), [
      { k:"d", t:"Date", l:1, f:r => esc(dDay(r.d)) }, { k:"t", t:"Event", l:1, f:r => r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.t)}</a>` : esc(r.t) },
      { k:"cat", t:"Kind", l:1 }, { k:"venue", t:"Venue", l:1 }, { k:"city", t:"City", l:1 }, { k:"mi", t:"Miles away" }
    ], L.slice(0, 300), "d", null, 1); };
  $("#deq").oninput = $("#dem").onchange = drawE; drawE();
  if(D.local.length) table($("#dloc"), [{ k:"when", t:"When", l:1 }, { k:"t", t:"Event", l:1, f:r => r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.t)}</a>` : esc(r.t) }, { k:"venue", t:"Venue", l:1 }, { k:"s", t:"Search", l:1 }], D.local, "s", null, 1);
  // flights: origin x outbound date
  const outs = [...new Set(D.flights.map(x => x.out))].sort(), origs = [...new Set(D.flights.map(x => x.o))].sort((a, b) => origin(a).localeCompare(origin(b)));
  const lvl = l => l === "low" ? "anup" : l === "high" ? "andn" : "";
  $("#dfl").innerHTML = `<div class="anwrap"><table class="antbl"><thead><tr><th>From</th>${outs.map(o => `<th>${esc(dShort(o))}</th>`).join("")}</tr></thead><tbody>
    ${origs.map(o => `<tr><td>${esc(origin(o))}</td>${outs.map(d => { const f = D.flights.find(x => x.o === o && x.out === d);
      return `<td title="${f ? esc(`${f.air || ""}${f.stops != null ? " · " + f.stops + " stop(s)" : ""} · typical ${usd(f.lo)}–${usd(f.hi)} · pulled ${dt(f.at)}`) : ""}">${f ? `<span class="${lvl(f.lvl)}">${usd(f.p)}</span>` : "—"}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
  // Google ranking
  table($("#drk"), [
    { k:"s", t:"Search", l:1 }, { k:"pos", t:"Our spot", v:r => r.pos == null ? 99 : +r.pos, f:r => r.pos == null ? `<span class="andn">not on page 1</span>` : `<span class="anup">#${esc(r.pos)}</span>` },
    { k:"top", t:"Top 3 on Google", l:1, v:r => (r.top10 || [])[0], f:r => esc((r.top10 || []).slice(0, 3).join(", ")) },
    { k:"ads", t:"Ads", v:r => (r.ads || []).length, f:r => (r.ads || []).length ? esc(r.ads.map(a => a.site).join(", ")) : "—" },
    { k:"at", t:"Checked", f:r => esc(dt(r.at)) }
  ], D.ranks, "pos", null, 1);
}

/* Pace: Track guest nights on the books now vs. on this date last year, this month + next 5; Key Data market alongside. */
async function pace(v){
  v.innerHTML = `<div class="page wide">${back}<h2>Pace — on the books vs. last year</h2><p class="muted">Loading…</p></div>`;
  const r = await sb.rpc("analytics_pace"); if(r.error) return fail(v, r.error);
  const P = r.data || []; if(!P.length) return noAccess(v);
  P.forEach(x => { num(x, ["rent","rent_ly","mkt_occ","mkt_occ_ly"]); x.rent = x.rent || 0; x.rent_ly = x.rent_ly || 0;
    x.occ = x.homes ? x.nights / (x.homes * mDays(x.month)) : null; x.occ_ly = x.homes_ly ? x.nights_ly / (x.homes_ly * mDays(lastYear(x.month))) : null; });
  const nx = P.slice(1, 4), s = (k, L) => L.reduce((a, x) => a + (+x[k] || 0), 0);
  v.innerHTML = `<div class="page wide">${back}<h2>Pace — on the books vs. last year</h2>
    <p class="muted">Guest nights and rent already booked in our homes for each month, against what was booked for the same month on this date last year. The current month includes nights already stayed.</p>
    <div class="ankpi"><div class="card"><small>Next 3 months · guest nights booked</small><b>${s("nights", nx).toLocaleString()}</b><small>last year by this date: ${s("nights_ly", nx).toLocaleString()}</small></div>
      <div class="card"><small>Next 3 months · rent booked</small><b>${usd(s("rent", nx))}</b><small>last year by this date: ${usd(s("rent_ly", nx))}</small></div>
      <div class="card"><small>Homes counted now</small><b>${P[0].homes}</b><small>last year, by month: ${P.map(x => x.homes_ly).join(" · ")}</small></div></div>
    <div class="anch2"><div id="pc1"></div><div id="pc2"></div></div><div id="pct" style="margin-top:12px"></div>
    <p class="ansrc">Sources: <b>Track</b> stays (guest stays; booking date = Track's booked date; synced ${esc(dt(P[0].asof))}). Last year = stays for that month booked by this date last year and not cancelled since, so last year can read a little low. Last year's homes = homes that had their first Track stay by then (Track history in the hub starts Sep 2025). Occupancy on the books = guest nights ÷ (homes × nights in the month).
      Checked 2026-10-28: Track's future bookings match Key Data's calendars for our listings (Jan 2027: 593 booked or blocked nights in Track vs. 628 on Key Data's calendars).
      <b>Market</b> = Key Data "Park City Area", Airbnb + VRBO, booked so far vs. last year's final month (Key Data has no same-date-last-year figure), captured ${esc(dt(P[0].kd_at))}.</p></div>`;
  const lb = P.map(x => mon(x.month));
  lineChart($("#pc1"), "Our occupancy on the books", lb, [{ name:"Now", vals:P.map(x => x.occ), color:C1 }, { name:"Same date last year", vals:P.map(x => x.occ_ly), color:C2, dash:1 }], v => (v * 100).toFixed(0) + "%");
  lineChart($("#pc2"), "Rent on the books", lb, [{ name:"Now", vals:P.map(x => x.rent), color:C1 }, { name:"Same date last year", vals:P.map(x => x.rent_ly), color:C2, dash:1 }], v => "$" + Math.round(v / 1000) + "K");
  table($("#pct"), [
    { k:"month", t:"Month", l:1, f:r => esc(mon(r.month)) },
    { k:"nights", t:"Guest nights now" }, { k:"nights_ly", t:"Last year by now" }, { k:"occ", t:"Occupancy now", f:r => pct(r.occ) }, { k:"occ_ly", t:"Last year by now", f:r => pct(r.occ_ly) },
    { k:"occ_d", t:"Change", v:r => r.occ - r.occ_ly, f:r => pts(r.occ, r.occ_ly) },
    { k:"rent", t:"Rent now", f:r => usd(r.rent) }, { k:"rent_ly", t:"Last year by now", f:r => usd(r.rent_ly) }, { k:"rent_d", t:"Change", v:r => r.rent_ly ? r.rent / r.rent_ly : null, f:r => chg(r.rent, r.rent_ly) },
    { k:"mkt_occ", t:"Market booked so far", f:r => pct(r.mkt_occ) }, { k:"mkt_occ_ly", t:"Market last year (final)", f:r => pct(r.mkt_occ_ly) }
  ], P, "month", null, 1);
}

/* Top performers: like-for-like Key Data RevPAR vs. comps (analytics_vs_comps), plus the most Track rent collected. */
async function top(v){
  v.innerHTML = `<div class="page wide">${back}<h2>Top performers</h2><p class="muted">Loading…</p></div>`;
  const r = await sb.rpc("analytics_vs_comps"); if(r.error) return fail(v, r.error);
  const H = r.data || []; if(!H.length) return noAccess(v);
  H.forEach(x => { num(x, ["kd_occ","kd_adr","comp_occ","comp_adr","our_rent","our_adr"]);
    x.kd = x.kd_months > 0 && x.kd_occ != null && x.comp_occ != null && !!x.comp_adr;
    x.kd_rp = x.kd ? x.kd_occ * (x.kd_adr || 0) : null; x.comp_rp = x.kd ? x.comp_occ * x.comp_adr : null; x.gap = x.kd && x.comp_rp ? x.kd_rp / x.comp_rp - 1 : null; });
  const B = H.filter(x => x.kd && x.gap >= 0), best = B.length ? B.reduce((a, b) => b.gap > a.gap ? b : a) : null, W = H[0];
  v.innerHTML = `<div class="page wide">${back}<h2>Top performers</h2>
    <p class="muted">Our homes earning more per available night than the comps in their rate set, measured the same way on both sides (Key Data), ${esc(dt(W.win_from + "T12:00"))} – ${esc(dt(W.win_to + "T12:00"))}. Click a home for its month-by-month page.</p>
    <div class="ankpi"><div class="card"><small>Homes beating their comps</small><b>${B.length}</b><small>of ${H.filter(x => x.kd).length} compared</small></div>
      <div class="card"><small>Furthest ahead</small><b style="font-size:17px">${best ? esc(best.home) : "—"}</b><small>${best ? "+" + Math.round(best.gap * 100) + "% RevPAR vs. its comps" : ""}</small></div>
      <div class="card"><small>Track guest rent from these homes</small><b>${usd(B.reduce((a, x) => a + (x.our_rent || 0), 0))}</b><small>in the same window</small></div></div>
    <div id="tpt"></div>
    <h3 class="anh3">Most guest rent collected (Track)</h3><div id="tpr"></div>
    <p class="ansrc">Sources: Key Data listing KPIs for our Airbnb listing and the Primary comps in each rate set (captured ${esc(dt(W.kd_captured))}; RevPAR = occupancy × ADR, Key Data's method; Key Data's prices run higher than Track rent on both sides). Track stays for rent (synced ${esc(dt(H.reduce((a, x) => x.track_synced > a ? x.track_synced : a, "")))}).</p></div>`;
  table($("#tpt"), [
    { k:"home", t:"Home", l:1, f:r => homeLink(r.home_id, r.home) }, { k:"set_name", t:"Rate set", l:1 }, { k:"area", t:"Area", l:1 }, { k:"bedrooms", t:"Beds" },
    { k:"gap", t:"RevPAR vs. comps", f:r => `<span class="anup">+${Math.round(r.gap * 100)}%</span>` },
    { k:"kd_rp", t:"Our RevPAR", f:r => usd(r.kd_rp) }, { k:"comp_rp", t:"Comps RevPAR", f:r => usd(r.comp_rp) },
    { k:"kd_occ", t:"Our occ.", f:r => pct(r.kd_occ) }, { k:"comp_occ", t:"Comps occ.", f:r => pct(r.comp_occ) },
    { k:"kd_adr", t:"Our ADR", f:r => usd(r.kd_adr) }, { k:"comp_adr", t:"Comps ADR", f:r => usd(r.comp_adr) },
    { k:"our_rent", t:"Track guest rent", f:r => usd(r.our_rent) }
  ], B, "gap");
  const R = H.filter(x => x.our_rent > 0).sort((a, b) => b.our_rent - a.our_rent).slice(0, 15), mx = R.length ? R[0].our_rent : 1;
  table($("#tpr"), [
    { k:"home", t:"Home", l:1, f:r => homeLink(r.home_id, r.home) }, { k:"area", t:"Area", l:1 },
    { k:"our_rent", t:"Guest rent", f:r => `${usd(r.our_rent)}<span class="anbarc" style="width:${Math.round(r.our_rent / mx * 90)}px"></span>` },
    { k:"our_nights", t:"Guest nights" }, { k:"our_adr", t:"Track ADR", f:r => usd(r.our_adr) }
  ], R, "our_rent");
}

/* One home: Track actuals (past + on the books) and Key Data (our listing vs. comps), month by month. */
async function home(v, id){
  v.innerHTML = `<div class="page wide">${back}<h2>Home</h2><p class="muted">Loading…</p></div>`;
  const r = await sb.rpc("analytics_home", { p_home:id }); if(r.error) return fail(v, r.error);
  const M = r.data || []; if(!M.length) return noAccess(v);
  const h = M[0], now = new Date().toISOString().slice(0, 7) + "-01";
  M.forEach(x => { num(x, ["track_rent","kd_occ","kd_adr","comp_occ","comp_adr"]);
    x.fut = x.month >= now; x.t_occ = x.track_nights / x.days; x.t_adr = x.track_nights ? (x.track_rent || 0) / x.track_nights : null; });
  const past = M.filter(x => !x.fut), fut = M.filter(x => x.fut), sum = (k, L) => L.reduce((a, x) => a + (+x[k] || 0), 0);
  v.innerHTML = `<div class="page wide"><p style="margin:0 0 6px"><a href="#/reports">← All reports</a> · <a href="#/an/comps">Moose homes vs. their comps</a> · <a href="#/an/top">Top performers</a></p>
    <h2>${esc(h.home)}</h2><p class="muted">${esc([h.set_name, h.area, h.bedrooms ? h.bedrooms + " bedrooms" : ""].filter(Boolean).join(" · "))}</p>
    <div class="ankpi"><div class="card"><small>Guest rent, last 12 full months (Track)</small><b>${usd(sum("track_rent", past))}</b><small>${sum("track_nights", past)} guest nights · ${sum("track_owner", past)} owner/blocked</small></div>
      <div class="card"><small>On the books ahead (Track)</small><b>${usd(sum("track_rent", fut))}</b><small>${sum("track_nights", fut)} guest nights, this month + next 5</small></div></div>
    <div class="anch2"><div id="hc1"></div><div id="hc2"></div></div><div id="hct" style="margin-top:12px"></div>
    <p class="ansrc">Sources: <b>Track</b> stays (not cancelled; synced ${esc(dt(h.track_at))}) — occupancy = guest nights ÷ nights in the month. <b>Key Data</b> listing KPIs for this home's Airbnb listing and the Primary comps in its rate set (captured ${esc(dt(h.kd_at))}; Key Data's method; its prices run higher than Track rent). Months from now on show Track bookings so far only.</p></div>`;
  const lb = M.map(x => new Date(x.month + "T12:00").toLocaleDateString(undefined, { month:"short", year:"2-digit" }));
  lineChart($("#hc1"), "Occupancy", lb, [{ name:"This home (Track)", vals:M.map(x => x.t_occ), color:C1 }, { name:"This home (Key Data)", vals:M.map(x => x.kd_occ), color:C3 }, { name:"Comps (Key Data)", vals:M.map(x => x.comp_occ), color:C2, dash:1 }], v => (v * 100).toFixed(0) + "%");
  lineChart($("#hc2"), "Nightly rate (ADR)", lb, [{ name:"This home (Track)", vals:M.map(x => x.t_adr), color:C1 }, { name:"This home (Key Data)", vals:M.map(x => x.kd_adr), color:C3 }, { name:"Comps (Key Data)", vals:M.map(x => x.comp_adr), color:C2, dash:1 }], v => "$" + Math.round(v));
  table($("#hct"), [
    { k:"month", t:"Month", l:1, f:r => esc(mon(r.month)) + (r.fut ? " · on the books" : "") },
    { k:"track_nights", t:"Guest nights" }, { k:"track_owner", t:"Owner / blocked" }, { k:"t_occ", t:"Track occ.", f:r => pct(r.t_occ) }, { k:"t_adr", t:"Track ADR", f:r => usd(r.t_adr) }, { k:"track_rent", t:"Track rent", f:r => usd(r.track_rent) },
    { k:"kd_occ", t:"Key Data occ.", f:r => pct(r.kd_occ) }, { k:"comp_occ", t:"Comps occ.", f:r => pct(r.comp_occ) },
    { k:"kd_adr", t:"Key Data ADR", f:r => usd(r.kd_adr) }, { k:"comp_adr", t:"Comps ADR", f:r => usd(r.comp_adr) }, { k:"comp_n", t:"Comps" }
  ], M, "month", r => r.fut ? "fut" : "", 1);
}

/* Bookings by channel: Track stays by channel and arrival month. */
async function channels(v){
  v.innerHTML = `<div class="page wide">${back}<h2>Bookings by channel</h2><p class="muted">Loading…</p></div>`;
  const r = await sb.rpc("analytics_channels"); if(r.error) return fail(v, r.error);
  const C = r.data || []; if(!C.length) return noAccess(v);
  const now = new Date().toISOString().slice(0, 7) + "-01", by = {};
  C.filter(x => x.month < now).forEach(x => { const b = by[x.channel] = by[x.channel] || { channel:x.channel, kind:x.kind, stays:0, nights:0, rent:0, cancelled:0 };
    b.stays += x.stays; b.nights += x.nights; b.rent += +x.rent; b.cancelled += x.cancelled; });
  const T = Object.values(by), guestRent = T.filter(x => x.kind === "guest").reduce((a, x) => a + x.rent, 0);
  const months = [...new Set(C.map(x => x.month))].sort(), chans = T.filter(x => x.kind === "guest").sort((a, b) => b.rent - a.rent).map(x => x.channel);
  v.innerHTML = `<div class="page wide">${back}<h2>Bookings by channel</h2>
    <p class="muted">Where our stays come from, by Track channel. Totals cover the last 12 full months by arrival month; the month table also shows what's booked ahead.</p>
    <div id="cht"></div><h3 class="anh3">Guest nights by channel and arrival month</h3><div id="chm"></div>
    <p class="ansrc">Source: Track stays (channel as Track records it; stays counted in their arrival month), synced ${esc(dt(C.reduce((a, x) => x.asof > a ? x.asof : a, "")))}. Cancelled = cancelled ÷ (kept + cancelled) stays.</p></div>`;
  table($("#cht"), [
    { k:"channel", t:"Channel", l:1 }, { k:"stays", t:"Stays" }, { k:"nights", t:"Nights" },
    { k:"rent", t:"Guest rent", f:r => r.kind === "guest" ? usd(r.rent) : "—" },
    { k:"share", t:"Share of guest rent", v:r => r.kind === "guest" && guestRent ? r.rent / guestRent : null, f:r => r.kind === "guest" && guestRent ? `${pct(r.rent / guestRent)}<span class="anbarc" style="width:${Math.round(r.rent / guestRent * 120)}px"></span>` : "—" },
    { k:"adr", t:"Rent per night", v:r => r.kind === "guest" && r.nights ? r.rent / r.nights : null, f:r => r.kind === "guest" && r.nights ? usd(r.rent / r.nights) : "—" },
    { k:"canc", t:"Cancelled", v:r => r.cancelled / ((r.stays + r.cancelled) || 1), f:r => `${r.cancelled} <span class="muted">(${pct(r.cancelled / ((r.stays + r.cancelled) || 1))})</span>` }
  ], T, "rent");
  const rows = months.map(m => { const o = { month:m, fut:m >= now }; chans.forEach(c => o[c] = (C.find(x => x.month === m && x.channel === c) || {}).nights || 0); o.total = chans.reduce((a, c) => a + o[c], 0); return o; });
  table($("#chm"), [{ k:"month", t:"Arrival month", l:1, f:r => esc(mon(r.month)) + (r.fut ? " · booked so far" : "") }, ...chans.map(c => ({ k:c, t:c })), { k:"total", t:"All guest nights" }], rows, "month", r => r.fut ? "fut" : "", 1);
}

/* ---------- Worst performers (Brandon 2026-10-28): why a home is behind, what to fix, and a draft for the owner ----------
   Data: analytics_vs_comps() (like-for-like Key Data RevPAR) + analytics_diagnose() (hub_analytics_3.sql). Recommendations are rules
   on that evidence; each one names its source. The owner draft is text to copy — the hub never sends it (rule: show Brandon first). */
let DX = null, VC = null;
async function worstData(){
  if(!VC){ const r = await sb.rpc("analytics_vs_comps"); if(r.error) throw r.error; VC = r.data || []; }
  if(!DX){ const r = await sb.rpc("analytics_diagnose"); if(r.error) throw r.error; DX = {}; (r.data || []).forEach(x => DX[x.id] = x); }
  VC.forEach(x => { num(x, ["kd_occ","kd_adr","comp_occ","comp_adr","our_rent","our_adr"]);
    x.kd = x.kd_months > 0 && x.kd_occ != null && x.comp_occ != null && !!x.comp_adr;
    x.kd_rp = x.kd ? x.kd_occ * (x.kd_adr || 0) : null; x.comp_rp = x.kd ? x.comp_occ * x.comp_adr : null; x.gap = x.kd && x.comp_rp ? x.kd_rp / x.comp_rp - 1 : null; });
  return VC;
}
const RCAT = [["r_overall","Overall"],["r_clean","Cleanliness"],["r_accuracy","Accuracy"],["r_checkin","Check-in"],["r_comm","Communication"],["r_location","Location"],["r_value","Value"]];
const ownerOf = label => { const m = /\(([^)]+)\)\s*$/.exec(label || ""); return m ? m[1] : ""; };
/* What guests wrote (Track reviews, Airbnb + Vrbo; analytics_reviews(), hub_track_reviews.sql). Themes are a keyword count over the
   low-score reviews and private notes of the last 2 years — not AI. [key, name, words, area, owner?, what to do, owner wording] */
const THEMES = [
  ["clean", "Cleaning", /\b(dirty|filthy|not clean|unclean|stain(s|ed)?|hairs|hair (on|in)|dust(y)?|crumbs|grime|mold|mildew|smell(s|ed|y)?|odou?r)\b/i, "Guest experience", false, "Guests mention cleaning problems — do a quality inspection after the next turn and go over what guests flagged with the cleaners."],
  ["hottub", "Hot tub", /\bhot ?tubs?\b|jacuzzi/i, "Guest experience", false, "Guests mention the hot tub — check temperature, water, the cover and when it was last serviced."],
  ["beds", "Beds and pillows", /mattress(es)?|pillows?|uncomfortable bed|beds? (was|were) (hard|old|uncomfortable|saggy)|sofa ?bed|pull[- ]?out/i, "Owner", true, "Guests mention uncomfortable beds or pillows — new mattresses, toppers or pillows.", "beds or pillows"],
  ["linens", "Linens and towels", /\b(sheets|linens?|towels?|blankets?|bedding)\b/i, "Guest experience", false, "Guests mention linens or towels — check stock and condition with housekeeping."],
  ["heat", "Heat / cold", /\b(cold|freezing|heat(er|ing)?|thermostat|furnace|air condition\w*|too hot)\b/i, "Guest experience", false, "Guests mention the temperature — check the heat, thermostat settings and arrival instructions."],
  ["access", "Check-in / access / parking", /door ?code|keypad|lock(ed)? out|\block\b|\bkeys?\b|parking|garage|directions|hard to find/i, "Guest experience", false, "Guests mention check-in, access or parking — check the arrival instructions, codes and parking notes."],
  ["broken", "Things not working", /broken|not working|didn'?t work|did not work|doesn'?t work|leak(s|ing|ed)?|needs? repair/i, "Guest experience", false, "Guests mention things not working — open maintenance tasks for each item and check them at the next inspection."],
  ["wifi", "Wi-Fi / TV", /wi-?fi|internet|\btv\b|television|streaming|remote/i, "Guest experience", false, "Guests mention Wi-Fi or the TV — test the internet speed and TV inputs, and add simple instructions."],
  ["kitchen", "Kitchen supplies", /kitchen|dishes|pots|pans|utensils|coffee|dishwasher|knives/i, "Guest experience", false, "Guests mention the kitchen — restock dishes, pans, coffee supplies and basics."],
  ["noise", "Noise", /\bnois(e|y)\b|\bloud\b|thin walls/i, "Listing", false, "Guests mention noise — set expectations in the listing and check the quiet-hours note."],
  ["dated", "Dated or worn", /\b(dated|outdated|worn|tired|run[- ]?down|shabby|needs? (an? )?updat\w*)\b/i, "Owner", true, "Guests call the home dated or worn — a refresh of furniture, finishes or decor.", "the home feeling dated or worn"],
  ["listing", "Not as pictured", /not as (pictured|described|advertised)|misleading|smaller than|than (the )?(reality|pictured|photos|pictures|advertised)|more polished|(photos|pictures) (were|are) (old|outdated|misleading)/i, "Listing", false, "Guests say the home isn't as pictured — update photos and the description so they match."],
  ["pests", "Pests", /\b(bugs?|ants|mice|mouse|spiders?|flies|cockroach\w*|pests?)\b/i, "Guest experience", false, "Guests mention pests — schedule pest control and check at the next inspection."]];
const RVCAT = { r_clean:"cleanliness", r_accuracy:"accuracy", r_checkin:"checkin", r_comm:"communication", r_location:"location", r_value:"value" };
// a mention counts only when its sentence reads as a complaint ("Lots of good cookware" is praise, not a kitchen problem)
const NEG = /\b(not|no|never|wasn'?t|weren'?t|isn'?t|aren'?t|didn'?t|don'?t|doesn'?t|couldn'?t|could use|could have|should|(needs?|needed) (to be|a|an|new|more|some|repair\w*|replac\w*|clean\w*|updat\w*|fix\w*)|missing|lack\w*|only|issues?|problems?|concerns?|however|but|unfortunately|wish|would have|would be nice|uncomfortable|hard|old|broken|dirty|cold|poor|bad|terrible|disappoint\w*|complain\w*|annoy\w*|stain\w*|smell\w*|leak\w*|filthy|mold|dated|worn)\b/i;
const HARD = new Set(["clean", "broken", "pests", "dated", "listing"]);   // themes whose words are complaints on their own
const sentences = t => String(t || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/);
// praise that uses negative words ("no issues", "everything we needed", "would stay again") is taken out before the NEG check
const OKP = /\b(no|not any|without|zero) (issues?|problems?|complaints?|concerns?)\b|\b(everything|all|anything)\b[^.!?]{0,40}\b(we|you|i) (could )?(need|needed|want|wanted)\b|\bdid(n'?t| not) disappoint\b|\bnot only\b|\bno doubt\b|\bcan'?t wait\b|\bcould(n'?t| not) (be|have been|ask for) (any )?(better|happier|more)\b|\bwould (definitely |absolutely )?(stay|come|book|recommend|return)\b[^.!?]{0,20}\bagain\b|\bdid(n'?t| not) (need|have) to (buy|bring)\b/gi;
const hitSent = (t, re, k) => sentences(t).find(s => re.test(s) && (HARD.has(k) || NEG.test(s.replace(OKP, " ")))) || "";
function rvThemes(RV){
  const since = new Date(Date.now() - 730 * 864e5).toISOString().slice(0, 10), out = [];
  const low = r => (r.overall != null && +r.overall <= 4) || Object.values(r.ratings || {}).some(s => s != null && +s <= 3);
  const pool = ((RV && RV.reviews) || []).filter(r => (r.check_in || "") >= since).map(r => ({ r, pub:low(r) ? r.text || "" : "", priv:r.private || "" })).filter(z => z.pub || z.priv);
  THEMES.forEach(([k, name, re, area, owner, text, ownerWord]) => {
    const hits = pool.map(z => ({ ...z, sp:hitSent(z.pub, re, k), sv:hitSent(z.priv, re, k) })).filter(z => z.sp || z.sv); if(!hits.length) return;
    const pub = hits.find(z => z.sp), cut = s => s.length > 170 ? s.slice(0, 167).trim() + "…" : s;
    out.push({ k, name, area, owner, text, ownerWord, n:hits.length, of:pool.length, since, latest:hits[0].r, quote:cut(hits[0].sp || hits[0].sv), pubQuote:pub ? cut(pub.sp) : "" });
  });
  return out.sort((a, b) => b.n - a.n);
}
function recommend(h, x, RV){
  const o = (x && x.ours) || {}, c = (x && x.comps) || {}, R = [], KD = "Key Data listing KPIs (like for like)", KDL = "Key Data listing details (Airbnb)";
  const add = (area, text, evidence, source, owner, ownerText) => R.push({ area, text, evidence, source, owner:!!owner, ownerText:ownerText || text });
  const n = v => v == null ? null : +v, minRule = (x && x.rules || []).find(r => r.min_price), stayRule = (x && x.rules || []).find(r => r.min_stay);
  // Key Data sees no Airbnb bookings at all: the listing (not the price) is the first thing to check
  if(h.kd && !h.kd_occ) add("Listing", "Key Data saw no Airbnb bookings on this home's listing — check the Airbnb listing is live, visible and synced with Track before anything else.",
    `Key Data guest occupancy 0%; Track shows ${h.our_nights || 0} guest nights in the same window${h.our_nights ? " (booked through other channels)" : ""}.`, KD);
  // pricing vs. comps (like for like)
  if(h.kd && h.kd_occ){
    const ap = h.kd_adr / h.comp_adr - 1, op = h.kd_occ - h.comp_occ;
    if(ap >= .10 && op <= -.03) add("Pricing", "Priced above its comps and booking less — test lower rates on open non-holiday nights (through the Rates desk / Beyond).",
      `Nightly rate ${Math.round(ap * 100)}% above comps; occupancy ${(op * 100).toFixed(1)} pts below.`, KD);
    else if(ap <= -.10 && op <= -.03) add("Listing", "Cheaper than its comps and still booking less — price isn't the problem; look at the listing, photos and reviews below.",
      `Nightly rate ${Math.round(-ap * 100)}% below comps; occupancy ${(-op * 100).toFixed(1)} pts below.`, KD);
    else if(op >= 0 && ap <= -.10) add("Pricing", "Books as well as its comps but for less — room to raise rates, starting with peak dates.",
      `Occupancy at or above comps; nightly rate ${Math.round(-ap * 100)}% below.`, KD);
    if(minRule && ap >= .05 && op < 0) add("Owner", `The owner's minimum price (${usd(minRule.min_price)}${minRule.min_price_peak ? ", peak " + usd(minRule.min_price_peak) : ""}) may be keeping the rate above what the market pays — ask about lowering it for slow periods.`,
      minRule.note || "", minRule.source || "owner_rules", true,
      `Your minimum nightly price of ${usd(minRule.min_price)} is above what similar homes are booking at in slower weeks. Would you be open to a lower minimum for those dates?`);
  }
  (x && x.findings || []).forEach(f => add("Pricing", f.suggestion || f.title, f.evidence || f.title, "Rates desk check " + f.run_date + " — " + (f.sources || ""), f.kind === "owner_min_block",
    "Your minimum price is keeping some open nights from booking. Can we talk about adjusting it for slower dates?"));
  // reviews vs. comps
  const TIP = { r_clean:["Guest experience", "Cleanliness scores trail the comps — do a quality inspection after the next turn, deep clean, and check linens, carpets and the hot tub.", false],
    r_accuracy:["Listing", "Guests say the listing doesn't match the home — update the description, amenities and photos so they're accurate.", false],
    r_checkin:["Guest experience", "Check-in scores trail the comps — check door code timing, arrival instructions, parking and directions.", false],
    r_comm:["Guest experience", "Communication scores trail the comps — review response times and the pre-arrival messages.", false],
    r_location:["Listing", "Location scores trail the comps — set expectations in the listing (shuttle, drive times, walkability) so the location doesn't surprise guests.", false],
    r_value:["Owner", "Guests don't feel they got their money's worth — either the rate or the home needs to move (refresh furniture, beds, kitchen, or add an amenity).", true],
    r_overall:["Guest experience", "Overall rating trails the comps — read the recent reviews for the repeat complaint and fix that first.", false] };
  if(o.r_count != null && o.r_count < 3 && o.r_count > 0) add("Guest experience", `Only ${o.r_count} Airbnb review${o.r_count === 1 ? "" : "s"} — too few to judge the review categories yet; getting more reviews comes first.`, `${o.r_count} reviews vs. comps median ${c.r_count == null ? "—" : Math.round(c.r_count)}.`, KDL);
  if((o.r_count || 0) >= 3) RCAT.forEach(([k]) => { const a = n(o[k]), b = n(c[k]); if(a != null && b != null && a < b - .15) { const t = TIP[k]; add(t[0], t[1], `${a.toFixed(2)} vs. comps median ${b.toFixed(2)} (Airbnb ${RCAT.find(z => z[0] === k)[1].toLowerCase()}).`, KDL, t[2],
    k === "r_value" ? `Guests rate the value of the stay below similar homes (${a.toFixed(2)} vs. ${b.toFixed(2)} on Airbnb). Some updates — furniture, beds, kitchen, or a new amenity — would help us charge what the area supports.` : ""); } });
  if(o.r_count != null && o.r_count >= 3 && c.r_count != null && o.r_count < Math.min(15, c.r_count * .5)) add("Guest experience", "Few reviews — ask happy guests for a review after checkout; more reviews lift search placement.", `${o.r_count} reviews vs. comps median ${Math.round(c.r_count)}.`, KDL);
  // listing
  if(o.photos != null && c.photos && o.photos < c.photos * .75) add("Owner", "Fewer photos than the comps — schedule new professional photos (every room, the views, amenities, the neighborhood).", `${o.photos} photos vs. comps median ${Math.round(c.photos)}.`, KDL, true,
    `Your listing has ${o.photos} photos while similar homes have about ${Math.round(c.photos)}. We'd like to schedule new professional photos.`);
  const ai = x && x.ai; if(ai && ai.overall != null && +ai.overall < 3.3) add("Owner", "The interior scores low against the comps (photo estimate) — a refresh or light staging would help it compete.", `Photo score ${(+ai.overall).toFixed(1)} of 5 — a Claude estimate from the listing photos, not a guest rating.`, "home_ai (Claude photo score, ESTIMATE) " + (ai.scored || "").slice(0, 10), true,
    "Next to similar homes nearby, the interior looks a step behind in the listing photos. A light refresh or some staging would help it compete.");
  if(o.min_stay != null && c.min_stay != null && o.min_stay > c.min_stay) add(stayRule ? "Owner" : "Pricing", `Longer minimum stay than the comps — try ${Math.round(c.min_stay)} night${c.min_stay > 1 ? "s" : ""} outside holidays${stayRule ? " (the owner set this — ask them)" : ""}.`, `${o.min_stay}-night minimum vs. comps median ${Math.round(c.min_stay)}.`, stayRule ? (stayRule.source || "owner_rules") : KDL, !!stayRule,
    `Your ${o.min_stay}-night minimum is longer than similar homes (most ask ${Math.round(c.min_stay)}). Would you consider ${Math.round(c.min_stay)} night${c.min_stay > 1 ? "s" : ""} outside holidays?`);
  if(o.instant === false && c.instant >= .5) add("Listing", "Instant Book is off while most comps have it on — turn it on (Airbnb ranks Instant Book listings higher).", `${Math.round(c.instant * 100)}% of comps use Instant Book.`, KDL);
  if(o.hot_tub === "none" && c.hot_tub >= .5) add("Owner", "Most comps offer a hot tub and this home doesn't — a hot tub is one of the most-searched amenities in Park City; worth raising with the owner.", `${Math.round(c.hot_tub * 100)}% of comps list a hot tub.`, KDL, true,
    `About ${Math.round(c.hot_tub * 100)}% of similar homes nearby offer a hot tub, and it's one of the most-searched amenities in Park City. Is adding one something you'd consider?`);
  if(h.owner_nights > 60) add("Owner", "Heavy owner use — owner and blocked nights cut into rentable peak dates; ask whether some can move to slower weeks.", `${h.owner_nights} owner/blocked nights in the window (Track).`, "Track stays", true,
    `The home was blocked for owner use or holds on ${h.owner_nights} nights over the last year. Moving some of those to slower weeks would open up the dates that earn the most.`);
  // what guests wrote (Track reviews): a theme in 2+ low-score reviews or private notes in the last 2 years
  const TR = "Track guest reviews (Airbnb + Vrbo), keyword count";
  rvThemes(RV).filter(t => t.n >= 2).forEach(t => add(t.area, t.text,
    `${t.n} of ${t.of} low-score reviews or private notes since ${dt(t.since + "T12:00")} mention it — latest ${dt(t.latest.check_in + "T12:00")} (${t.latest.channel}): “${t.quote}”`, TR, t.owner,
    t.owner ? `${t.n} guests over the last two years mentioned ${t.ownerWord} in their reviews${t.pubQuote ? ` — for example: “${t.pubQuote}”` : ""}. We'd like to talk about addressing that.` : ""));
  // unanswered public reviews (last 12 months)
  const yr = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10), pubs = ((RV && RV.reviews) || []).filter(r => r.text && (r.check_in || "") >= yr), noResp = pubs.filter(r => !r.response);
  if(pubs.length >= 3 && noResp.length / pubs.length >= .3) add("Guest experience", "Many public reviews have no reply from us — reply to every review, especially the low ones; future guests read the replies.",
    `${noResp.length} of ${pubs.length} public reviews in the last 12 months have no response.`, "Track guest reviews (Airbnb + Vrbo)");
  return R;
}
async function worst(v){
  v.innerHTML = `<div class="page wide">${back}<h2>Worst performers — what to fix</h2><p class="muted">Loading…</p></div>`;
  let H; try { H = await worstData(); } catch(e){ return fail(v, e); }
  if(!H.length) return noAccess(v);
  const B = H.filter(x => x.kd && x.gap < 0).map(x => ({ ...x, recs:recommend(x, DX[x.home_id]), rv:(DX[x.home_id] || {}).ours || {}, rc:(DX[x.home_id] || {}).comps || {} })), W = H[0];
  v.innerHTML = `<div class="page wide">${back}<h2>Worst performers — what to fix</h2>
    <p class="muted">Our homes earning less per available night than the comps in their rate set, measured the same way on both sides (Key Data), ${esc(dt(W.win_from + "T12:00"))} – ${esc(dt(W.win_to + "T12:00"))}. Open a home for the reasons, what to fix, and a draft note for the owner.</p>
    <div class="ankpi"><div class="card"><small>Homes behind their comps</small><b>${B.length}</b><small>of ${H.filter(x => x.kd).length} compared</small></div>
      <button type="button" class="card" data-wf="far" title="Show only these homes (tap again for all)"><small>More than 25% behind</small><b>${B.filter(x => x.gap <= -.25).length}</b><small>revenue per available night</small></button>
      <button type="button" class="card" data-wf="rv" title="Show only these homes (tap again for all)"><small>With a reviews gap</small><b>${B.filter(x => x.recs.some(r => r.source.startsWith("Key Data listing details") && /scores|rating|reviews/.test(r.text))).length}</b><small>a category below the comps</small></button></div>
    <p class="antfn" id="wfn" hidden></p>
    <div class="anbar"><input id="wq" type="search" placeholder="Search homes, owners or rate sets"><select id="wa"><option value="">All areas</option>${[...new Set(B.map(x => x.area).filter(Boolean))].sort().map(a => `<option>${esc(a)}</option>`).join("")}</select></div>
    <div id="wt"></div>
    <p class="ansrc">Sources: Key Data listing KPIs and listing details (captured ${esc(dt(W.kd_captured))}) for our Airbnb listing and the Primary comps; Track stays; Rates desk checks; owner rules from the Kolleen workbook.</p></div>`;
  // tiles filter the table (Brandon 2026-11-17): tap = only those homes, tap again or "show all" = every home behind
  let wf = ""; const WF = { far:[x => x.gap <= -.25, "homes more than 25% behind"], rv:[x => x.recs.some(r => r.source.startsWith("Key Data listing details") && /scores|rating|reviews/.test(r.text)), "homes with a reviews gap"] };
  const draw = () => { const q = $("#wq").value.toLowerCase(), a = $("#wa").value;
    v.querySelectorAll("[data-wf]").forEach(b => b.classList.toggle("on", b.dataset.wf === wf));
    const WL = B.filter(x => (!wf || WF[wf][0](x)) && (!q || [x.home, x.set_name].join(" ").toLowerCase().includes(q)) && (!a || x.area === a)), fn = $("#wfn");
    fn.hidden = !wf; fn.innerHTML = wf ? `Showing ${WL.length} ${WF[wf][1]} · <a class="anlink" href="#" id="wfall">show all</a>` : "";
    if($("#wfall")) $("#wfall").onclick = e => { e.preventDefault(); wf = ""; draw(); };
    table($("#wt"), [
      { k:"home", t:"Home", l:1, f:r => `<a class="anlink" href="#/an/worst/${encodeURIComponent(r.home_id)}">${esc(r.home)}</a>` }, { k:"area", t:"Area", l:1 }, { k:"bedrooms", t:"Beds" },
      { k:"gap", t:"RevPAR vs. comps", f:r => r.kd_occ ? `<span class="andn">${Math.round(r.gap * 100)}%</span>` : `<span class="pill amber" title="Key Data saw no Airbnb bookings — check the listing">no Airbnb bookings seen</span>` },
      { k:"occ_d", t:"Occ. gap", v:r => r.kd_occ - r.comp_occ, f:r => pts(r.kd_occ, r.comp_occ) }, { k:"adr_d", t:"ADR gap", v:r => r.kd_adr / r.comp_adr, f:r => chg(r.kd_adr, r.comp_adr) },
      { k:"rating", t:"Airbnb rating", v:r => r.rv.r_overall == null ? null : +r.rv.r_overall, f:r => r.rv.r_overall == null ? "—" : `${(+r.rv.r_overall).toFixed(2)} <span class="muted">vs ${r.rc.r_overall == null ? "—" : (+r.rc.r_overall).toFixed(2)}</span>` },
      { k:"nrec", t:"Things to fix", v:r => r.recs.length, f:r => `${r.recs.length}${r.recs.some(x => x.owner) ? ` <span class="pill">owner</span>` : ""}` },
      { k:"our_rent", t:"Track guest rent", f:r => usd(r.our_rent) }
    ], WL, "gap", null, 1); };
  v.querySelectorAll("[data-wf]").forEach(b => b.onclick = () => { wf = wf === b.dataset.wf ? "" : b.dataset.wf; draw(); });
  $("#wq").oninput = $("#wa").onchange = draw; draw();
}
async function worstOne(v, id){
  v.innerHTML = `<div class="page wide">${back}<h2>Home</h2><p class="muted">Loading…</p></div>`;
  let H; try { H = await worstData(); } catch(e){ return fail(v, e); }
  const h = H.find(x => x.home_id === id), x = DX[id]; if(!h || !x) return noAccess(v);
  let RV = null; try { const r = await sb.rpc("analytics_reviews", { p_home:id }); if(!r.error) RV = r.data; } catch(e){}
  const o = x.ours || {}, c = x.comps || {}, R = recommend(h, x, RV), TH = rvThemes(RV), own = ownerOf(h.home), nm = h.home.replace(/\s*\([^)]*\)\s*$/, "");
  const f2 = v => v == null ? "—" : (+v).toFixed(2), cmp = (a, b, hi) => a == null || b == null ? "" : (+a >= +b - (hi || 0) ? "anup" : "andn");
  // owner draft: owner-facing points in full; our own work summed up by area in plain words (no internal tool names)
  const OR = R.filter(r => r.owner), OURS = { Pricing:"fine-tuning your nightly rates and minimum stays against the market", Listing:"improving the listing — description, photos and how it shows up in search",
    "Guest experience":"the guest experience — cleaning checks, check-in and asking happy guests for reviews" };
  const ourWork = [...new Set(R.filter(r => !r.owner).map(r => OURS[r.area]).filter(Boolean))];
  const lead = h.kd && h.kd_occ && h.gap != null ? ` — over the last 12 months it earned about ${Math.abs(Math.round(h.gap * 100))}% less per available night than the comparable homes we track` : "";
  const draft = `Hi${own ? " " + own : ""},\n\nWe've been reviewing how ${nm} is doing against similar homes nearby${lead}. We want to close that gap before the season.\n\n`
    + (ourWork.length ? `Here's what we're working on:\n${ourWork.map(t => "• " + t.charAt(0).toUpperCase() + t.slice(1)).join("\n")}\n\n` : "")
    + (OR.length ? `A few things are in your hands, and we'd love your thoughts:\n${OR.map(r => "• " + r.ownerText).join("\n")}\n\n` : "")
    + `Could we set up a quick call this week to go over it?\n\nThanks,\nMoose Management`;
  v.innerHTML = `<div class="page wide"><p style="margin:0 0 6px"><a href="#/reports">← All reports</a> · <a href="#/an/worst">Worst performers</a> · <a href="#/an/home/${encodeURIComponent(id)}">Month by month</a></p>
    <h2>${esc(h.home)}</h2><p class="muted">${esc([h.set_name, h.area, h.bedrooms ? h.bedrooms + " bedrooms" : "", o.url ? "" : ""].filter(Boolean).join(" · "))}${o.url ? ` · <a href="${esc(o.url)}" target="_blank" rel="noopener">Airbnb listing</a>` : ""}</p>
    <div class="ankpi">
      <div class="card"><small>Revenue per available night</small><b>${h.kd ? usd(h.kd_rp) : "—"}</b><small>comps ${usd(h.comp_rp)} · ${h.gap == null ? "" : Math.round(h.gap * 100) + "%"}</small></div>
      <div class="card"><small>Occupancy</small><b>${pct(h.kd_occ)}</b><small>comps ${pct(h.comp_occ)}</small></div>
      <div class="card"><small>Nightly rate</small><b>${usd(h.kd_adr)}</b><small>comps ${usd(h.comp_adr)} · Track actual ${usd(h.our_adr)}</small></div>
      <div class="card"><small>Airbnb rating</small><b>${f2(o.r_overall)}</b><small>${o.r_count ?? "—"} reviews · comps ${f2(c.r_overall)}</small></div></div>
    <h3 class="anh3">What to fix</h3>
    <div id="wr">${R.length ? R.map(r => `<div class="card" style="margin:0 0 8px;padding:10px 14px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="pill">${esc(r.area)}</span>${r.owner ? `<span class="pill amber">talk to owner</span>` : ""}</div>
      <p style="margin:6px 0 2px;font-weight:600">${esc(r.text)}</p><p class="muted" style="margin:0;font-size:13px">${esc(r.evidence)}${r.evidence ? " · " : ""}Source: ${esc(r.source)}</p></div>`).join("") : `<div class="card"><p class="muted">No clear cause in the data — it may be a one-off season. Check the month-by-month page.</p></div>`}</div>
    <h3 class="anh3">Guest reviews vs. comps (Airbnb)</h3><div id="wrv"></div>
    ${RV ? `<h3 class="anh3">What guests wrote <a class="muted" style="font-size:13px;font-weight:400;margin-left:8px" href="#/an/reviews/${encodeURIComponent(nm)}">All reviews report →</a></h3>
    <p class="muted" style="margin:0 0 6px">${RV.count ? `${RV.count} rated reviews in Track (Airbnb + Vrbo), average ${f2(RV.avg)} of 5.` : "No rated reviews in Track for this home yet."} Repeat complaints = low-score reviews (4 stars or less, or a category at 3 or less) and private notes from the last 2 years that mention each topic — a keyword count, so open the reviews to read them.</p>
    <div id="wth"></div>
    <div class="anbar" style="margin-top:10px"><select id="wrf"><option value="low">Low scores and private notes</option><option value="all">All reviews</option></select></div>
    <div id="wrl"></div>` : ""}
    <h3 class="anh3">Listing vs. comps</h3><div id="wls"></div>
    ${x.rules.length || x.feedback.length ? `<h3 class="anh3">Owner rules and past feedback</h3><div id="wow"></div>` : ""}
    <h3 class="anh3">Draft note for the owner</h3>
    <p class="muted" style="margin:0 0 6px">Edit before you use it. The hub doesn't send this — copy it into your email or Track. Check the numbers first; Key Data figures are estimates measured the same way for every home.</p>
    <textarea id="wdraft" rows="14" style="width:100%;font:inherit;font-size:14px">${esc(draft)}</textarea>
    <div style="display:flex;gap:8px;margin-top:6px"><button class="btn small" id="wcopy">Copy</button><span class="muted" id="wcopied"></span></div>
    <p class="ansrc">Sources: Key Data listing KPIs and listing details for this home's Airbnb listing and the ${c.n || 0} Primary comps in its rate set (comp figures are medians; amenity shares leave out comps Key Data marks "Unknown"); Track stays;${RV ? ` Track guest reviews (${esc(RV.source)}, read ${esc(dt(RV.synced))});` : ""} Rates desk checks; owner rules (Kolleen workbook) and owner feedback (Desk); photo score = home_ai (Claude ESTIMATE).</p></div>`;
  const tc = (RV && RV.cats) || {};
  table($("#wrv"), [{ k:"cat", t:"Category", l:1 }, { k:"o", t:"This home", f:r => `<span class="${cmp(r.o, r.c, .15)}">${f2(r.o)}</span>` }, { k:"c", t:"Comps median", f:r => f2(r.c) },
    { k:"d", t:"Gap", v:r => r.o == null || r.c == null ? null : r.o - r.c, f:r => r.o == null || r.c == null ? "—" : `<span class="${cmp(r.o, r.c, .15)}">${(r.o - r.c >= 0 ? "+" : "") + (r.o - r.c).toFixed(2)}</span>` },
    ...(RV ? [{ k:"t", t:"All our reviews (Track)", f:r => r.t == null ? "—" : f2(r.t) }] : [])],
    RCAT.map(([k, t]) => ({ cat:t, o:o[k] == null ? null : +o[k], c:c[k] == null ? null : +c[k], t:k === "r_overall" ? RV && RV.avg : tc[RVCAT[k]] }))
      .concat([{ cat:"Number of reviews", o:o.r_count, c:c.r_count == null ? null : Math.round(c.r_count), t:RV ? RV.count : null }]), null);
  if(RV){
    if(TH.length) table($("#wth"), [{ k:"name", t:"Repeat complaint", l:1 }, { k:"n", t:"Reviews / notes" }, { k:"quote", t:"Latest", l:1, f:r => `<span style="white-space:normal;display:inline-block;min-width:260px"><span class="muted">${esc(dt(r.latest.check_in + "T12:00"))} · ${esc(r.latest.channel)}</span> “${esc(r.quote)}”</span>` }], TH, null);
    else $("#wth").innerHTML = `<p class="muted">No repeat complaints in the last 2 years.</p>`;
    const stars = s => s == null ? "" : `<span class="pill ${+s >= 5 ? "green" : +s >= 4 ? "" : +s >= 3 ? "amber" : "red"}">${(+s).toFixed(0)} ★</span>`;
    const low = r => (r.overall != null && +r.overall <= 4) || Object.values(r.ratings || {}).some(s => s != null && +s <= 3) || r.private;
    const drawRv = (more) => { const L = (RV.reviews || []).filter(r => $("#wrf").value === "all" || low(r)), S = more ? L : L.slice(0, 8);
      $("#wrl").innerHTML = (S.length ? S.map(r => `<div class="card" style="margin:0 0 8px;padding:10px 14px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${stars(r.overall)}<span class="muted" style="font-size:13px">${esc(dt(r.check_in + "T12:00"))} · ${r.nights || "?"} nights · ${esc(r.channel)} · res ${esc(r.res)}</span>
          ${Object.entries(r.ratings || {}).filter(([, s]) => s != null && +s <= 3).map(([k, s]) => `<span class="pill amber">${esc(k)} ${+s}</span>`).join("")}</div>
        ${r.text ? `<p style="margin:6px 0 2px">${esc(r.text)}</p>` : ""}${r.private ? `<p style="margin:6px 0 2px"><b>Private note to us:</b> ${esc(r.private)}</p>` : ""}
        ${r.response ? `<p class="muted" style="margin:4px 0 0;font-size:13px">Our reply: ${esc(r.response)}</p>` : r.text ? `<p class="muted" style="margin:4px 0 0;font-size:13px">No reply from us</p>` : ""}</div>`).join("")
        : `<p class="muted">No reviews to show.</p>`) + (!more && L.length > S.length ? `<button class="btn small" id="wrmore">Show all ${L.length}</button>` : "");
      if($("#wrmore")) $("#wrmore").onclick = () => drawRv(1); };
    $("#wrf").onchange = () => drawRv(); drawRv();
  }
  const am = v => v == null ? "—" : v === "none" ? "No" : v === "unknown" ? "Not known" : v.replace(/_/g, " "), sh = s => s == null ? "not known" : Math.round(s * 100) + "%";
  table($("#wls"), [{ k:"t", t:"", l:1 }, { k:"o", t:"This home", l:1 }, { k:"c", t:"Comps", l:1 }], [
    { t:"Photos", o:o.photos ?? "—", c:c.photos == null ? "—" : "median " + Math.round(c.photos) },
    { t:"Minimum stay (nights)", o:o.min_stay ?? "—", c:c.min_stay == null ? "—" : "median " + Math.round(c.min_stay) },
    { t:"Instant Book", o:o.instant == null ? "—" : o.instant ? "On" : "Off", c:c.instant == null ? "—" : Math.round(c.instant * 100) + "% on" },
    { t:"Hot tub", o:am(o.hot_tub), c:sh(c.hot_tub) + " have one" },
    { t:"Pool", o:am(o.pool), c:sh(c.pool) + " have one" },
    { t:"Ski in / ski out", o:am(o.ski), c:sh(c.ski) },
    { t:"Mountain view / access", o:am(o.mountain), c:sh(c.mountain) },
    { t:"Sleeps", o:o.guests ?? "—", c:"" },
    ...(x.ai ? [{ t:"Photo score (Claude estimate)", o:x.ai.overall == null ? "—" : (+x.ai.overall).toFixed(1) + " of 5", c:"" }] : [])
  ].map(r => ({ ...r, o:String(r.o), c:String(r.c) })), null);
  if($("#wow")) $("#wow").innerHTML = x.rules.map(r => `<div class="card" style="margin:0 0 8px;padding:10px 14px"><b>Owner rule</b> · ${esc([r.min_price ? "min price " + usd(r.min_price) : "", r.min_price_peak ? "peak min " + usd(r.min_price_peak) : "", r.min_stay ? "min stay " + r.min_stay : "", r.rule || ""].filter(Boolean).join(" · "))}<p class="muted" style="margin:4px 0 0;font-size:13px">${esc(r.note || "")} · Source: ${esc(r.source || "owner_rules")}</p></div>`).join("")
    + x.feedback.map(b => `<div class="card" style="margin:0 0 8px;padding:10px 14px"><b>Owner feedback ${esc(b.received || "")}</b> · ${esc(b.topic || "")}<p style="margin:4px 0">${esc(b.complaint || "")}</p><p class="muted" style="margin:0;font-size:13px">Action: ${esc(b.action || "—")}${b.result ? " · Result: " + esc(b.result) : ""}</p></div>`).join("");
  $("#wcopy").onclick = async () => { try { await navigator.clipboard.writeText($("#wdraft").value); $("#wcopied").textContent = "Copied."; } catch(e){ $("#wdraft").select(); $("#wcopied").textContent = "Press Ctrl+C to copy."; } };
}

/* Guest reviews — what guests say (Brandon 2026-10-28): every Track review (Airbnb + Vrbo) by home, neighborhood and topic.
   Data: analytics_reviews_all(p_since) (hub_track_reviews.sql). Topics = THEMES keyword count: a "complaint" is a sentence that
   reads negative (hitSent), a "mention" is any sentence with the topic's words. #/an/reviews/<home code> opens one home. */
const RVA = {};
async function reviews(v, pre, desk){   // desk = the Reservations / Guest ▸ Reviews tab (#/reviews, Brandon 2026-10-29): same report, no Reports back link
  const bk = desk ? "" : back, h2 = desk ? "Guest reviews" : "Guest reviews — what guests say";
  v.innerHTML = `<div class="page wide">${bk}<h2>${h2}</h2><p class="muted">Loading…</p></div>`;
  const since = (() => { try { return localStorage.getItem("an_rv_since") || "730"; } catch(e){ return "730"; } })();
  const load = async d => { if(!RVA[d]){ const r = await sb.rpc("analytics_reviews_all", { p_since:d === "all" ? null : new Date(Date.now() - d * 864e5).toISOString().slice(0, 10) });
      if(r.error) throw r.error; if(r.data == null) return null;
      RVA[d] = r.data.map(x => { const t = [x.text, x.private].filter(Boolean).join(" \n ");
        x.tc = new Set(THEMES.filter(([k, , re]) => hitSent(x.text, re, k) || hitSent(x.private, re, k)).map(z => z[0]));
        x.tm = new Set(THEMES.filter(([, , re]) => re.test(t)).map(z => z[0])); x.hood = x.community || String(x.code || "").split(" ")[0]; return x; }); }
    return RVA[d]; };
  const oops = e => desk ? v.innerHTML = `<div class="page"><div class="card"><p class="muted">Couldn't load reviews: ${esc(e.message || e)}</p></div></div>` : fail(v, e);
  let A; try { A = await load(since); } catch(e){ return oops(e); }
  if(!A) return noAccess(v);
  // staff praised by name (review_kudos, found nightly by review_kudos.py; same readers as the reviews)
  let K = []; try { const k = await sb.from("review_kudos").select("*").order("submitted_at", { ascending:false }).limit(300); K = k.data || []; } catch(e){}
  if(!v.isConnected) return;   // left the page while it loaded (Hub usage error 2026-11-30)
  const TN = Object.fromEntries(THEMES.map(t => [t[0], t[1]])), hoods = [...new Set(A.map(x => x.hood).filter(Boolean))].sort(), homes = [...new Set(A.map(x => x.code).filter(Boolean))].sort();
  // tabs (2026-10-30, Reviews desk 2026-11-03): Alerts · Respond · Research · Patterns · Improvements · Listing ideas (#/reviews/<tab>)
  const TABS = { superhost:"superhost", alerts:"alerts", respond:"respond", research:"list", patterns:"patterns", improvements:"improve", listing:"listing" };
  let tab = TABS[String(pre || "").toLowerCase()] || "list"; if(TABS[String(pre || "").toLowerCase()]) pre = "";
  let only = null;   // review ids picked from an improvement ("Read the N reviews")
  let cplt = false;  // "With a complaint" tile tapped (Brandon 2026-11-17)
  v.innerHTML = `<div class="page wide">${bk}${desk ? "" : `<h2>${h2}</h2>`}
    <div class="anbar" id="rvtabs" style="gap:6px"${desk ? " hidden" : ""}>${[["superhost", "🏆 Superhost"], ["alerts", "Alerts"], ["respond", "Respond"], ["list", "Research"], ["patterns", "Patterns"], ["improve", "Improvements"], ["listing", "Listing ideas"]].map(([k, t]) =>
      `<button class="btn small" data-tab="${k}">${t}</button>`).join("")}</div>
    <div id="rvins" hidden></div><div id="rvmain">
    <p class="muted">Every guest review (Airbnb, Vrbo, our website, Google, Trustpilot) with what guests bring up, by home and neighborhood. Topics are a keyword count: a <b>complaint</b> is a sentence that reads negative ("the hot tub was cold"), a <b>mention</b> is any sentence with the topic's words. Read the reviews before acting on a count. Click a topic or a home to filter.</p>
    <div class="anbar">
      <select id="rvs"><option value="365">Last 12 months</option><option value="730">Last 2 years</option><option value="all">All (since Nov 2022)</option></select>
      <select id="rvh"><option value="">All neighborhoods</option>${hoods.map(h => `<option>${esc(h)}</option>`).join("")}</select>
      <input id="rvu" list="rvul" placeholder="Home (e.g. PL 805)"><datalist id="rvul">${homes.map(h => `<option value="${esc(h)}">`).join("")}</datalist>
      <select id="rvt"><option value="">All topics</option>${THEMES.map(t => `<option value="${t[0]}">${esc(t[1])}</option>`).join("")}</select>
      <select id="rvm"><option value="c">Complaints</option><option value="m">Any mention</option></select>
      <select id="rvr"><option value="">All stars</option><option value="4">4★ or less</option><option value="3">3★ or less</option><option value="p">Has a private note</option><option value="n">No reply from us</option></select>
      <select id="rvc"><option value="">All channels</option><option value="Airbnb">Airbnb</option><option value="Homeaway">Vrbo</option><option value="Website">Our website</option><option value="Google">Google</option><option value="Trustpilot">Trustpilot</option></select>
      <select id="rva"><option value="">Homes + Moose company</option><option value="home">Home reviews</option><option value="company">Moose company reviews</option><option value="neighborhood">Neighborhood Google listings</option></select>
      <input id="rvq" type="search" placeholder="Words in the review"></div>
    <div id="rvonly"></div><div id="rvk"></div>
    <h3 class="anh3">Highlights</h3><div id="rvhl"></div>
    <h3 class="anh3">Topics</h3><div id="rvtt"></div>
    <h3 class="anh3">By home</h3><div id="rvht"></div>
    <h3 class="anh3">Reviews <button class="btn small" id="rvcsv" style="margin-left:8px">Download CSV</button></h3><div id="rvl"></div>
    <p class="ansrc">Source: Track API /api/channel-management/channel/reviews (read daily by track_reviews_sync.py) + reviews shown only on our website (Track direct reviews, website_reviews_sync.py) + Google reviews of our 3 Google listings (google_reviews_sync.py: SerpApi daily, older ones read once from Google Maps with APPROXIMATE dates). Website and Google reviews show the review date, not a stay date. A Google review is a home review when it or our reply names the home, else a Moose company review; Trustpilot (3 reviews) read once by hand (other_reviews_load.py); homes and neighborhoods from Track (hub_homes). Vrbo shows as "Homeaway" in Track; its categories are renamed to Airbnb's. Guest names aren't stored.</p></div></div>`;
  $("#rvs").value = since; if(pre) $("#rvu").value = pre;
  const stars = s => s == null ? "" : `<span class="pill ${+s >= 5 ? "green" : +s >= 4 ? "" : +s >= 3 ? "amber" : "red"}">${(+s).toFixed(0)} ★</span>`;
  let shown = 30, cur = [];
  const draw = () => {
    const h = $("#rvh").value, u = $("#rvu").value.trim().toLowerCase(), t = $("#rvt").value, m = $("#rvm").value, rs = $("#rvr").value, ch = $("#rvc").value, ab = $("#rva").value, q = $("#rvq").value.trim().toLowerCase();
    const has = (x, k) => (m === "c" ? x.tc : x.tm).has(k);
    $("#rvonly").innerHTML = only ? `<div class="card" style="margin:0 0 10px;padding:8px 14px">Showing the ${only.size} reviews behind an improvement or pattern. <a class="anlink" href="#" id="rvoff">Show all reviews</a></div>` : "";
    if($("#rvoff")) $("#rvoff").onclick = e => { e.preventDefault(); only = null; shown = 30; draw(); };
    const base = A.filter(x => (!only || only.has(+x.id)) && (!h || x.hood === h) && (!u || String(x.code).toLowerCase() === u || String(x.name).toLowerCase().includes(u)) && (!ch || x.channel === ch) && (!ab || (x.about || "home") === ab)
      && (!rs || (rs === "p" ? !!x.private : rs === "n" ? !!x.text && !x.response : x.overall != null && +x.overall <= +rs)) && (!q || [x.text, x.private].join(" ").toLowerCase().includes(q)));
    cur = base.filter(x => !t || has(x, t)); if(cplt) cur = cur.filter(x => x.tc.size);
    const rated = cur.filter(x => x.overall != null), avg = rated.length ? rated.reduce((a, x) => a + +x.overall, 0) / rated.length : null;
    $("#rvk").innerHTML = `<div class="ankpi"><div class="card"><small>Reviews</small><b>${cur.length.toLocaleString()}</b><small>${new Set(cur.map(x => x.code)).size} homes</small></div>
      <div class="card"><small>Average stars</small><b>${avg == null ? "—" : avg.toFixed(2)}</b><small>${rated.length} rated</small></div>
      <div class="card"><small>5-star share</small><b>${rated.length ? Math.round(rated.filter(x => +x.overall >= 5).length / rated.length * 100) + "%" : "—"}</b><small>of rated reviews</small></div>
      <button type="button" class="card${cplt ? " on" : ""}" data-rk="c" title="Show only reviews with a complaint (tap again for all)"><small>With a complaint</small><b>${cur.filter(x => x.tc.size).length}</b><small>${cur.filter(x => x.private).length} private notes</small></button>
      <button type="button" class="card${rs === "n" ? " on" : ""}" data-rk="n" title="Show only reviews with no reply from us (tap again for all)"><small>No reply from us</small><b>${cur.filter(x => x.text && !x.response).length}</b><small>public reviews</small></button></div>`
      + (cplt || rs === "n" ? `<p class="antfn">Showing ${cur.length} review${cur.length === 1 ? "" : "s"} ${[cplt && "with a complaint", rs === "n" && "with no reply from us"].filter(Boolean).join(" and ")} · <a class="anlink" href="#" data-rk="">show all</a></p>` : "");
    $("#rvk").querySelectorAll("[data-rk]").forEach(b => b.onclick = e => { e.preventDefault(); const k = b.dataset.rk;
      if(k === "c") cplt = !cplt; else if(k === "n") $("#rvr").value = $("#rvr").value === "n" ? "" : "n"; else { cplt = false; if($("#rvr").value === "n") $("#rvr").value = ""; }
      shown = 30; draw(); });
    // highlights (Brandon 2026-10-29): team named as great (review_kudos) + the best line from recent 5-star reviews, both following the home/neighborhood/channel filters
    const HL = /\b(amazing|awesome|wonderful|fantastic|excellent|incredible|outstanding|perfect|beautiful|loved|love|spotless|immaculate|cozy|stunning|best|highly recommend|would (?:definitely )?(?:stay|come back|return))\b/i;
    const inF = x => (!h || x.hood === h) && (!u || String(x.code || x.home).toLowerCase() === u || String(x.name || "").toLowerCase().includes(u)) && (!ch || (x.channel === ch || (ch === "Homeaway" && x.channel === "Vrbo")));
    const hoodOf = {}; A.forEach(x => hoodOf[x.code] = x.hood);
    const KK = K.filter(k => inF({ code:k.home, hood:hoodOf[k.home] || String(k.home || "").split(" ")[0], channel:k.channel })).slice(0, 6);
    const best = r => sentences(r.text).filter(s => HL.test(s) && s.length >= 25 && s.length <= 260).sort((a, b) => (b.match(new RegExp(HL.source, "gi")) || []).length - (a.match(new RegExp(HL.source, "gi")) || []).length)[0];
    const five = base.filter(x => +x.overall >= 5 && x.text).map(x => ({ x, s:best(x) })).filter(z => z.s).slice(0, 6);
    const quote = (who, s, meta) => `<div class="card" style="margin:0;padding:10px 14px">${who}<p style="margin:4px 0">“${esc(s)}”</p><small class="muted">${meta}</small></div>`;
    $("#rvhl").innerHTML = `<div class="anch2">
      <div><h4 style="margin:0 0 6px">🌟 Team named in reviews</h4><div style="display:grid;gap:8px">${KK.length ? KK.map(k => quote(`<b>${esc(k.person)}</b>${k.field === "private" ? ` <span class="pill">private note</span>` : ""}`, k.quote,
          `${esc(k.home || "")} · ${esc(k.channel || "")}${k.stars != null ? ` · ${+k.stars}★` : ""} · ${esc(dt(k.submitted_at))}`)).join("") : `<p class="muted">No one named as great in these reviews yet.</p>`}</div></div>
      <div><h4 style="margin:0 0 6px">⭐ Recent 5-star highlights</h4><div style="display:grid;gap:8px">${five.length ? five.map(({ x, s }) => quote(`<b>${esc(x.code)}</b>`, s,
          `${esc(x.channel === "Homeaway" ? "Vrbo" : x.channel)} · ${esc(dt(x.check_in + "T12:00"))}`)).join("") : `<p class="muted">No 5-star reviews with text match these filters.</p>`}</div></div></div>
      <p class="ansrc">Team: staff named next to a praise word in a review (review_kudos.py, nightly). New public ones go on Home as a shout-out for 3 weeks. 5-star lines: the sentence with the most praise words, newest first.</p>`;
    // topics: counted over the filtered reviews before the topic filter, so every topic stays comparable
    table($("#rvtt"), [{ k:"name", t:"Topic", l:1, f:r => `<a class="anlink" href="#" data-t="${r.k}">${esc(r.name)}</a>` }, { k:"c", t:"Complaints" }, { k:"m", t:"Mentions" }, { k:"homes", t:"Homes with a complaint" },
      { k:"top", t:"Most complaints", l:1, f:r => r.top ? `<a class="anlink" href="#" data-u="${esc(r.top[0])}">${esc(r.top[0])}</a> <span class="muted">(${r.top[1]})</span>` : "—" }],
      THEMES.map(([k, name]) => { const c = base.filter(x => x.tc.has(k)), by = {}; c.forEach(x => by[x.code] = (by[x.code] || 0) + 1);
        return { k, name, c:c.length, m:base.filter(x => x.tm.has(k)).length, homes:Object.keys(by).length, top:Object.entries(by).sort((a, b) => b[1] - a[1])[0] }; }), "c");
    const by = {}; cur.forEach(x => { const b = by[x.code] || (by[x.code] = { code:x.code, hood:x.hood, comp:x.comp, n:0, s:0, rn:0, low:0, cmp:0, t:{} });
      b.n++; if(x.overall != null){ b.rn++; b.s += +x.overall; if(+x.overall <= 4) b.low++; } if(x.tc.size) b.cmp++; x.tc.forEach(k => b.t[k] = (b.t[k] || 0) + 1); });
    table($("#rvht"), [{ k:"code", t:"Home", l:1, f:r => `<a class="anlink" href="#" data-u="${esc(r.code)}">${esc(r.code)}</a>${r.comp ? ` <a class="muted" style="font-size:12px" href="#/an/worst/${encodeURIComponent(r.comp)}">vs. comps</a>` : ""}` },
      { k:"hood", t:"Neighborhood", l:1 }, { k:"n", t:"Reviews" }, { k:"avg", t:"Avg stars", v:r => r.rn ? r.s / r.rn : null, f:r => r.rn ? (r.s / r.rn).toFixed(2) : "—" },
      { k:"low", t:"4★ or less" }, { k:"cmp", t:"With a complaint" },
      { k:"tops", t:"Top complaints", l:1, v:r => Object.keys(r.t).length, f:r => Object.entries(r.t).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `<span class="pill">${esc(TN[k])} ${n}</span>`).join(" ") || "—" }],
      Object.values(by), "cmp");
    const L = cur.slice(0, shown), re = t ? THEMES.find(z => z[0] === t)[2] : null;
    const mark = s => { s = esc(s); if(!re) return s; const sent = (m === "c" ? hitSent : (x, r) => sentences(x).find(y => r.test(y)) || "")(s, re, t); return sent ? s.replace(sent, `<mark>${sent}</mark>`) : s; };
    $("#rvl").innerHTML = (L.length ? L.map(r => `<div class="card" style="margin:0 0 8px;padding:10px 14px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${stars(r.overall)}
        <b>${esc(r.code)}</b><span class="muted" style="font-size:13px">${esc(dt(r.check_in + "T12:00"))} · ${r.nights || "?"} nights · ${esc(r.channel === "Homeaway" ? "Vrbo" : r.channel)} · res ${esc(r.res)}</span>
        ${Object.entries(r.ratings || {}).filter(([, s]) => s != null && +s <= 3).map(([k, s]) => `<span class="pill amber">${esc(k)} ${+s}</span>`).join("")}
        ${[...r.tc].map(k => `<span class="pill red">${esc(TN[k])}</span>`).join("")}</div>
      ${r.text ? `<p style="margin:6px 0 2px">${mark(r.text)}</p>` : ""}${r.private ? `<p style="margin:6px 0 2px"><b>Private note to us:</b> ${mark(r.private)}</p>` : ""}
      ${r.text && !r.response ? `<p class="muted" style="margin:4px 0 0;font-size:13px">No reply from us</p>` : ""}</div>`).join("") : `<p class="muted">No reviews match.</p>`)
      + (cur.length > L.length ? `<button class="btn small" id="rvmore">Show ${Math.min(30, cur.length - L.length)} more (${cur.length - L.length} left)</button>` : "");
    if($("#rvmore")) $("#rvmore").onclick = () => { shown += 30; draw(); };
    v.querySelectorAll("[data-t]").forEach(a => a.onclick = e => { e.preventDefault(); $("#rvt").value = a.dataset.t; shown = 30; draw(); });
    v.querySelectorAll("[data-u]").forEach(a => a.onclick = e => { e.preventDefault(); $("#rvu").value = a.dataset.u; shown = 30; draw(); $("#rvk").scrollIntoView(); });
  };
  ["rvh", "rvt", "rvm", "rvr", "rvc", "rva"].forEach(id => $("#" + id).onchange = () => { shown = 30; draw(); });
  $("#rvu").oninput = $("#rvq").oninput = () => { shown = 30; draw(); };
  $("#rvs").onchange = async () => { const d = $("#rvs").value; try { localStorage.setItem("an_rv_since", d); } catch(e){}
    $("#rvl").innerHTML = `<p class="muted">Loading…</p>`; try { A = await load(d); } catch(e){ return oops(e); } shown = 30; draw(); };
  $("#rvcsv").onclick = () => { const cell = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const rows = [["Home", "Neighborhood", "Check-in", "Nights", "Channel", "Stars", "Low categories", "Complaints", "Review", "Private note", "Reservation"]].concat(cur.map(r =>
      [r.code, r.hood, r.check_in, r.nights, r.channel === "Homeaway" ? "Vrbo" : r.channel, r.overall, Object.entries(r.ratings || {}).filter(([, s]) => s != null && +s <= 3).map(([k, s]) => k + " " + s).join("; "),
       [...r.tc].map(k => TN[k]).join("; "), r.text, r.private, r.res]));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type:"text/csv" }));
    a.download = `guest-reviews-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const clear = () => { ["rvh", "rvt", "rvr", "rvc", "rva"].forEach(i => $("#" + i).value = ""); $("#rvu").value = $("#rvq").value = ""; cplt = false; shown = 30; };
  const setTab = t => { tab = t; v.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("primary", b.dataset.tab === t));
    $("#rvmain").hidden = t !== "list"; $("#rvins").hidden = t === "list";
    if(t === "superhost") revSuperhost($("#rvins"), ctx); else if(t === "alerts" || t === "respond" || t === "listing") revMore($("#rvins"), t, ctx); else if(t !== "list") insights($("#rvins"), t, ctx); };
  const ctx = {
    all: async () => (await load("730")) || [],
    showIds: async ids => { if($("#rvs").value !== "730" && $("#rvs").value !== "all"){ $("#rvs").value = "730"; try { A = await load("730"); } catch(e){ return oops(e); } }
      clear(); only = new Set(ids); setTab("list"); draw(); $("#rvonly").scrollIntoView(); },
    showHome: code => { clear(); only = null; $("#rvu").value = code; setTab("list"); draw(); $("#rvk").scrollIntoView(); } };
  v.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => setTab(b.dataset.tab));
  draw(); setTab(tab);
}

/* Reviews ▸ Patterns + Improvements (Brandon 2026-10-30: "notice patterns that will help grow the business … an improvement based on reviews
   section"). Findings: review_insights, written once a week by the Edge Function review-insights (Claude reads 2 years of reviews + jobs; every
   finding keeps the review ids behind it, quotes checked word for word). Numbers: review_insight_runs.stats (same run) + a keyword count here.
   Admins + managers with Reviews move improvements along (review_insight_set / _add); everyone else on the desk reads. */
const AREA = { cleaning:"Cleaning", maintenance:"Repairs", amenities:"Amenities", setup:"Home setup", check_in:"Check-in / access", communication:"Communication",
  listing:"Listing", value:"Price / value", location:"Location", noise:"Noise", parking:"Parking", company:"Company", marketing:"Marketing", other:"Other" };
const ISTAT = { new:"New", planned:"Planned", doing:"Doing", done:"Done", not_doing:"Not doing" };
const TEAMN = { admin:"Admins", front_desk:"Front desk", office_manager:"Office manager", owner_relations:"Owner relations", maint_manager:"Maintenance manager",
  maint_crew:"Maintenance crew", hk_manager:"Housekeeping manager", licensing:"Licensing", leasing:"Leasing" };
async function insights(el, tab, ctx){
  el.innerHTML = `<p class="muted">Loading…</p>`;
  const [I, RN, ED, AD] = await Promise.all([sb.from("review_insights").select("*").order("id"),
    sb.from("review_insight_runs").select("id,ran_at,by_name,read,stats,found,new_count,error").order("id", { ascending:false }).limit(6),
    sb.rpc("review_insight_can_edit"), sb.rpc("hub_is_admin")]);
  const [MI, HI] = tab === "patterns" ? [null, null] : await Promise.all([sb.rpc("hub_can", { p_desk:"maint_improve" }), sb.rpc("hub_can", { p_desk:"hk_improve" })]);
  const byM = !!(MI && MI.data), byH = !!(HI && HI.data), byHome = byM || byH;   // 2026-11-10: Maintenance + Housekeeping ▸ Improvements moved here (same people as before)   // 2026-11-10: Maintenance ▸ Improvements moved here
  if(I.error){ el.innerHTML = `<div class="card"><p class="muted">Couldn't load: ${esc((window.niceErr ? niceErr(I.error) : I.error.message))}</p></div>`; return; }
  const L = I.data || [], runs = RN.data || [], run = runs.find(r => !r.error && r.stats && r.stats.summary) || null, edit = !!ED.data, admin = !!AD.data;
  /* 2026-11-23 (build item j38): review + job numbers become labeled links instead of bare numbers */
  const jobsOf = x => [...new Set((x.evidence || []).filter(e => e.type === "jobs").flatMap(e => e.ids || []).map(String))];
  const JOB = {}, JIDS = [...new Set(L.flatMap(jobsOf))].map(Number).filter(n => n > 0 && n < 2147483647);
  if(JIDS.length){ try { const J = await sb.from("work_orders").select("id,title,status,bw_task_id,property_id").in("id", JIDS.slice(0, 900)); (J.data || []).forEach(j => JOB[String(j.id)] = j); } catch(e){} }
  const jHome = p => String(p || "").replace("-", " ").toUpperCase();
  const jobA = (n, short) => { const j = JOB[String(n)];
    const full = j ? `job #${n}: ${j.title || ""}${j.property_id ? " · " + jHome(j.property_id) : ""}${j.status === "done" ? " (done)" : j.status && j.status !== "new" ? " (" + j.status + ")" : " (open)"}` : `job #${n}`, lbl = short ? `job #${n}` : full;
    return j && j.bw_task_id ? `<a class="anlink" href="https://app.breezeway.io/task/${encodeURIComponent(j.bw_task_id)}" target="_blank" rel="noopener" title="${esc(full)} - open in Breezeway">${esc(lbl)} ↗</a>` : `<span title="${esc(full)} (maintenance job in the hub)" style="text-decoration:underline dotted">${esc(lbl)}</span>`; };
  const idLinks = (h, x) => { const rv = new Set(revIds(x).map(String)), jb = new Set(jobsOf(x));
    return h.replace(/\(([^()]*)\)/g, (m, inner, off, str) => {
      if(!/\d{3,}/.test(inner)) return m;
      const jobFirst = /job|ticket|work order/i.test(str.slice(Math.max(0, off - 14), off) + inner);
      const many = (inner.match(/\b\d{3,}\b/g) || []).length > 2;
      const out = inner.replace(/\b\d{3,}\b/g, n => { const isJ = jb.has(n), isR = rv.has(n);
        if(isJ && (jobFirst || !isR)) return jobA(n, many);
        if(isR) return `<a class="anlink" href="#" data-ids="${n}" title="Read this review">review</a>`;
        return n; });
      return "(" + out + ")"; }); };
  const pr = { high:"red", medium:"amber", low:"" };
  const lines = s => esc(s).replace(/:\s+- /g, ":\n• ").replace(/\s+- (?=\S)/g, "\n• ").replace(/(^|\n)- /g, "$1• ");   // "- a - b" lists onto their own lines
  const quote = q => `<div style="border-left:3px solid var(--line);padding:2px 0 2px 10px;margin:4px 0">“${esc(q.text)}”
      <small class="muted"> — ${q.stars != null ? (+q.stars).toFixed(0) + "★ · " : ""}${esc(q.home || "")} · ${esc(q.channel || "")} · ${esc(dt((q.stay || "") + "T12:00"))}${q.private ? ` · <span class="pill">private note</span>` : ""}</small></div>`;
  const revIds = x => [...new Set((x.evidence || []).filter(e => e.type !== "jobs").flatMap(e => e.ids || []))];   // each evidence line is reviews or jobs (type)
  const card = x => { const ids = revIds(x), jobs = [...new Set((x.evidence || []).filter(e => e.type === "jobs").flatMap(e => e.ids || []))];
    return `<div class="card" style="margin:0 0 10px;padding:12px 14px" data-i="${x.id}">
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${x.kind === "improve" ? `<span class="pill ${pr[x.priority]}">${esc(x.priority)}</span>` : `<span class="pill green">${x.kind === "trend" ? "trend" : "grow"}</span>`}
      <span class="pill">${esc(AREA[x.area] || x.area)}</span>${x.kind === "improve" ? `<span class="pill">${esc(ISTAT[x.status])}</span>` : ""}${x.manual ? `<span class="pill">added by hand</span>` : ""}
      ${(x.homes || []).slice(0, 8).map(h => `<a class="pill" href="#" data-home="${esc(h)}">${esc(h)}</a>`).join("")}${(x.homes || []).length > 8 ? `<span class="muted">+${x.homes.length - 8} homes</span>` : ""}</div>
    <p style="margin:8px 0 4px;font-weight:700;font-size:15.5px">${esc(x.title)}</p>
    ${x.detail ? `<p style="margin:0 0 6px;white-space:pre-line">${idLinks(lines(x.detail), x)}</p>` : ""}
    ${x.suggestion ? `<p style="margin:0 0 6px;white-space:pre-line"><b>What to do:</b> ${idLinks(lines(x.suggestion), x)}</p>` : ""}
    ${x.impact ? `<p style="margin:0 0 6px;white-space:pre-line"><b>Why it matters:</b> ${idLinks(lines(x.impact), x)}</p>` : ""}
    ${(x.quotes || []).map(quote).join("")}
    ${x.after_done ? `<p style="margin:6px 0"><b>Since it was done:</b> ${esc(x.after_done)}</p>` : ""}
    ${(x.teams || []).length ? `<p class="muted" style="margin:6px 0 0;font-size:13px">Who: ${x.teams.map(t => esc(TEAMN[t] || t)).join(", ")}</p>` : ""}
    ${x.owner_name || x.note ? `<p class="muted" style="margin:2px 0 0;font-size:13px">${x.owner_name ? "Owner: " + esc(x.owner_name) : ""}${x.owner_name && x.note ? " · " : ""}${x.note ? "Note: " + esc(x.note) : ""}${x.status_by ? ` (${esc(x.status_by)}, ${esc(dt(x.status_at))})` : ""}</p>` : ""}
    <p class="muted" style="margin:6px 0 0;font-size:12.5px">Evidence: ${(x.evidence || []).map(e => `${esc(e.source === "maintenance_jobs" ? "maintenance jobs" : e.source)} — ${e.type !== "jobs" && (e.ids || []).length ? `<a class="anlink" href="#" data-ids="${(e.ids || []).join(",")}">${esc(e.what)}</a>` : esc(e.what)} (${e.count})`).join(" · ") || "—"}
      ${ids.length ? ` <a class="anlink" href="#" data-ids="${ids.join(",")}">Read the ${ids.length} reviews →</a>` : ""}
      ${jobs.length ? `<details style="margin:4px 0"><summary style="cursor:pointer">See the ${jobs.length} maintenance job${jobs.length === 1 ? "" : "s"}</summary>${jobs.map(n => `<div style="margin:2px 0 0 14px">${jobA(n)}</div>`).join("")}</details>` : "<br>"}Source: ${esc(x.source)} · first seen ${esc(dt(x.found_on + "T12:00"))}${x.seen_count > 1 ? `, seen ${x.seen_count} times` : ""}</p>
    ${edit && x.kind === "improve" ? `<div class="anbar" style="margin:8px 0 0"><select data-st>${Object.entries(ISTAT).map(([k, t]) => `<option value="${k}"${k === x.status ? " selected" : ""}>${t}</option>`).join("")}</select>
      <input data-ow placeholder="Who owns it" value="${esc(x.owner_name || "")}" style="flex:0 1 160px;min-width:120px"><input data-no placeholder="Note (what was done, when)">
      ${(x.teams || []).length ? `<label style="font-size:13px;display:inline-flex;gap:5px;align-items:center"><input type="checkbox" data-tip style="flex:0 0 auto;width:auto;min-width:0"> Tip on the team's Home page</label>` : ""}<button class="btn small" data-save>Save</button><span class="muted" data-msg></span></div>` : ""}</div>`; };
  const wire = () => {
    el.querySelectorAll("[data-ids]").forEach(a => a.onclick = e => { e.preventDefault(); ctx.showIds(a.dataset.ids.split(",").map(Number)); });
    el.querySelectorAll("[data-home]").forEach(a => a.onclick = e => { e.preventDefault(); ctx.showHome(a.dataset.home); });
    el.querySelectorAll("[data-save]").forEach(b => b.onclick = async () => { const c = b.closest("[data-i]"), m = c.querySelector("[data-msg]"); b.disabled = true; m.textContent = "Saving…";
      const r = await sb.rpc("review_insight_set", { p_id:+c.dataset.i, p_status:c.querySelector("[data-st]").value, p_owner:c.querySelector("[data-ow]").value, p_note:c.querySelector("[data-no]").value, p_tip:!!(c.querySelector("[data-tip]") || {}).checked });
      b.disabled = false; if(r.error){ m.textContent = (window.niceErr ? niceErr(r.error) : r.error.message); return; } m.textContent = "Saved" + (r.data && r.data.tips ? ` · tip sent to ${r.data.tips}` : "") + ".";
      setTimeout(() => insights(el, tab, ctx), 700); }); };
  const runLine = `<p class="ansrc">${run ? `Last read ${esc(dt(run.ran_at))} (${esc(run.by_name || "")}): ${(run.read || {}).reviews || 0} reviews from the last 2 years, ${(run.read || {}).jobs || 0} maintenance jobs; ${run.found} findings, ${run.new_count} new. Re-read every Tuesday.` : "The first read hasn't finished yet."}
    Findings are written by Claude (AI) from the reviews and checked by the hub: every finding needs 2+ real reviews, and quotes must match the review word for word. Read the reviews before acting.
    ${runs[0] && runs[0].error ? ` Last try failed: ${esc(runs[0].error)}.` : ""}${admin ? ` <button class="btn small" id="riRun">Look again now</button> <span id="riMsg"></span>` : ""}</p>`;
  const runBtn = () => { const b = el.querySelector("#riRun"); if(!b) return; b.onclick = async () => { b.disabled = true; el.querySelector("#riMsg").textContent = "Started — takes about 5 minutes. Come back and reload.";
    const r = await sb.functions.invoke("review-insights", { body:{} }); if(r.error) el.querySelector("#riMsg").textContent = "Couldn't start: " + (window.niceErr ? niceErr(r.error) : r.error.message); }; };

  if(tab === "patterns"){
    const G = L.filter(x => x.kind !== "improve" && !x.gone), st = (run && run.stats) || {};
    el.innerHTML = `${run ? `<div class="card" style="margin:0 0 12px;padding:12px 14px"><h3 style="margin:0 0 6px;font-size:16px">This week's read</h3><p style="margin:0">${esc(st.summary)}</p></div>` : ""}
      <h3 class="anh3">Patterns that can grow the business</h3>${G.length ? G.map(card).join("") : `<p class="muted">No patterns yet.</p>`}
      <h3 class="anh3">The numbers</h3><div class="anch2"><div id="riq1"></div><div id="riq2"></div></div>
      <div class="anch2" style="margin-top:12px"><div><h4 style="margin:0 0 6px">By channel (last 12 months)</h4><div id="rich"></div></div><div><h4 style="margin:0 0 6px">By size (last 12 months)</h4><div id="ribd"></div></div></div>
      <h4 style="margin:14px 0 6px">By neighborhood (last 12 months, 5+ reviews)</h4><div id="rinb"></div>
      <h3 class="anh3">Topics: rising or falling</h3><p class="muted" style="margin:0 0 6px">Complaints per 100 reviews, last 6 months vs. the 6 months before, and how often 5-star guests bring each topic up (what they love). A keyword count over the reviews loaded on this page.</p><div id="ritp"></div>
      ${runLine}<p class="ansrc">Numbers: guest reviews in the hub (track_reviews: Track Airbnb/Vrbo, our website, Google, Trustpilot), stays in the last 2 years; reviews naming staff in a complaint left out. Charts skip quarters with fewer than 20 rated reviews.${st.public_reply_pct_12mo != null ? ` We replied to ${st.public_reply_pct_12mo}% of public reviews in the last 12 months.` : ""} Our website only shows reviews we picked, so it scores high on purpose.</p>`;
    const Q = Object.entries(st.by_quarter || {}).filter(([k, g]) => k !== "?" && g.reviews >= 20);   // a quarter with a handful of reviews (the one just started) swings wildly
    lineChart(el.querySelector("#riq1"), "5-star share and 3 stars or less, by quarter of stay", Q.map(q => q[0]),
      [{ name:"5 stars", vals:Q.map(q => q[1].five_star_pct), color:C1 }, { name:"3 stars or less", vals:Q.map(q => Math.round(q[1].three_or_less / q[1].reviews * 1000) / 10), color:"var(--red,#b3261e)" }], v => Math.round(v) + "%");
    lineChart(el.querySelector("#riq2"), "Average stars by quarter of stay", Q.map(q => q[0]), [{ name:"Average stars", vals:Q.map(q => q[1].avg), color:C3 }], v => (+v).toFixed(2));
    const gt = (id, o, name) => table(el.querySelector(id), [{ k:"k", t:name, l:1 }, { k:"reviews", t:"Reviews" }, { k:"avg", t:"Avg stars", f:r => (+r.avg).toFixed(2) }, { k:"five_star_pct", t:"5★ share", f:r => r.five_star_pct + "%" }, { k:"three_or_less", t:"3★ or less" }],
      Object.entries(o || {}).map(([k, g]) => ({ k, ...g })), "reviews");
    gt("#rich", st.by_channel_12mo, "Channel"); gt("#ribd", st.by_bedrooms_12mo, "Bedrooms"); gt("#rinb", st.by_neighborhood_12mo, "Neighborhood");
    const A = await ctx.all(), now = Date.now(), d6 = new Date(now - 182 * 864e5).toISOString().slice(0, 10), d12 = new Date(now - 365 * 864e5).toISOString().slice(0, 10);
    const a = A.filter(x => x.check_in >= d6), b = A.filter(x => x.check_in >= d12 && x.check_in < d6), five = A.filter(x => +x.overall >= 5 && x.text);
    const per = (S, k) => S.length ? S.filter(x => x.tc.has(k)).length / S.length * 100 : null;
    table(el.querySelector("#ritp"), [{ k:"name", t:"Topic", l:1 }, { k:"now", t:"Last 6 mo", f:r => r.now == null ? "—" : r.now.toFixed(1) }, { k:"before", t:"6 mo before", f:r => r.before == null ? "—" : r.before.toFixed(1) },
      { k:"chg", t:"Change", v:r => r.now == null || r.before == null ? null : r.now - r.before, f:r => r.now == null || r.before == null ? "—" : `<span class="${r.now <= r.before ? "anup" : "andn"}">${r.now > r.before ? "+" : ""}${(r.now - r.before).toFixed(1)}</span>` },
      { k:"love", t:"In 5★ reviews", f:r => r.love == null ? "—" : r.love.toFixed(0) + "%" }],
      THEMES.map(([k, name]) => ({ name, now:per(a, k), before:per(b, k), love:five.length ? five.filter(x => x.tm.has(k)).length / five.length * 100 : null })), "chg");
    wire(); runBtn(); return;
  }
  // Improvements
  let view = byHome ? (() => { try { return localStorage.getItem("an_ri_view") || "all"; } catch(e){ return "all"; } })() : "all";
  if((view === "home" && !byM) || (view === "hk" && !byH)) view = "all";
  const vbar = byHome ? `<div class="anbar" style="margin:0 0 10px"><button class="btn small${view === "all" ? " primary" : ""}" data-riv="all">Across our homes</button>
      ${byM ? `<button class="btn small${view === "home" ? " primary" : ""}" data-riv="home">By home: repairs guests mention</button>` : ""}
      ${byH ? `<button class="btn small${view === "hk" ? " primary" : ""}" data-riv="hk">By home: cleaning guests mention</button>` : ""}</div>` : "";
  const vwire = () => el.querySelectorAll("[data-riv]").forEach(b => b.onclick = () => { try { localStorage.setItem("an_ri_view", b.dataset.riv); } catch(e){} insights(el, tab, ctx); });
  if(view === "home" || view === "hk"){ const hk = view === "hk";
    el.innerHTML = vbar + `<p class="muted" style="margin:0 0 8px">${hk ? "Any cleaning or housekeeping item guests mention in 2 or more separate reviews at the same home in the last year, with the guests' public words. Set the status or add a note; the second tab shows who cleaned before each cleaning review."
        : "Any repair guests mention in 2 or more separate reviews at the same home in the last year, with the guests' public words. Set the status, add a note, or schedule it in Breezeway."}</p>
      <iframe id="rimf" src="improvements.html?area=${hk ? "housekeeping" : "maintenance"}&embed=1" title="${hk ? "Cleaning guests mention" : "Repairs guests mention"}" style="width:100%;border:0;min-height:600px;display:block;background:transparent"></iframe>`;
    if(!window.__riMsg){ window.__riMsg = 1; window.addEventListener("message", e => { const f = document.getElementById("rimf");
      if(f && e.source === f.contentWindow && e.data && e.data.mmImpH) f.style.height = Math.max(400, +e.data.mmImpH + 10) + "px"; }); }
    vwire(); return;
  }
  const st0 = (() => { try { return localStorage.getItem("an_ri_st") || "open"; } catch(e){ return "open"; } })();
  el.innerHTML = vbar + `<p class="muted" style="margin:0 0 8px">Things guests keep bringing up, with what to do about each. ${edit ? "Set who owns it and move it along; when it's marked done, the weekly read checks whether guests still mention it." : ""}</p>
    <div class="anbar"><select id="ris"><option value="open">Open (new, planned, doing)</option>${Object.entries(ISTAT).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}<option value="">All</option></select>
      <select id="ria"><option value="">All areas</option>${Object.entries(AREA).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select>
      <select id="rit"><option value="">All teams</option>${Object.entries(TEAMN).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select>
      <input id="rih" placeholder="Home (e.g. PL 805)">${edit ? `<button class="btn small" id="riAdd">+ Add an improvement</button>` : ""}</div>
    <div id="riform"></div><div id="ril"></div>${runLine}`;
  el.querySelector("#ris").value = st0;
  const draw = () => { const s = el.querySelector("#ris").value, ar = el.querySelector("#ria").value, t = el.querySelector("#rit").value, h = el.querySelector("#rih").value.trim().toLowerCase();
    try { localStorage.setItem("an_ri_st", s); } catch(e){}
    const P = { high:0, medium:1, low:2 }, M = L.filter(x => x.kind === "improve" && (s === "" || (s === "open" ? ["new", "planned", "doing"].includes(x.status) : x.status === s))
      && (!ar || x.area === ar) && (!t || (x.teams || []).includes(t)) && (!h || (x.homes || []).some(c => c.toLowerCase().includes(h))))
      .sort((a, b) => a.gone - b.gone || P[a.priority] - P[b.priority] || b.last_seen.localeCompare(a.last_seen));
    const on = M.filter(x => !x.gone || x.manual), old = M.filter(x => x.gone && !x.manual);
    el.querySelector("#ril").innerHTML = (on.length ? on.map(card).join("") : `<p class="muted">Nothing here${s === "open" ? " — no open improvements" : ""}.</p>`)
      + (old.length ? `<details style="margin-top:8px"><summary class="muted">${old.length} not seen in the latest read (older or fading)</summary>${old.map(card).join("")}</details>` : "");
    wire(); };
  ["ris", "ria", "rit"].forEach(i => el.querySelector("#" + i).onchange = draw); el.querySelector("#rih").oninput = draw;
  if(el.querySelector("#riAdd")) el.querySelector("#riAdd").onclick = () => { const f = el.querySelector("#riform");
    f.innerHTML = `<div class="card" style="margin:0 0 10px;padding:12px 14px"><b>Add an improvement</b>
      <input id="rfT" placeholder="What guests keep saying (e.g. Hot tub cover broken at PL 805)" style="width:100%;margin:6px 0">
      <textarea id="rfS" rows="2" placeholder="What to do" style="width:100%;font:inherit"></textarea>
      <div class="anbar" style="margin:6px 0 0"><select id="rfA">${Object.entries(AREA).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select>
        <select id="rfP"><option value="medium">Medium</option><option value="high">High</option><option value="low">Low</option></select>
        <select id="rfTm"><option value="">Team…</option>${Object.entries(TEAMN).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select>
        <input id="rfH" placeholder="Homes, comma separated"><button class="btn small" id="rfGo">Add</button><span class="muted" id="rfM"></span></div></div>`;
    f.querySelector("#rfGo").onclick = async () => { const r = await sb.rpc("review_insight_add", { p_title:f.querySelector("#rfT").value, p_suggestion:f.querySelector("#rfS").value,
        p_area:f.querySelector("#rfA").value, p_homes:f.querySelector("#rfH").value.split(",").map(s => s.trim()).filter(Boolean), p_teams:[f.querySelector("#rfTm").value].filter(Boolean), p_review_ids:[], p_priority:f.querySelector("#rfP").value });
      if(r.error){ f.querySelector("#rfM").textContent = (window.niceErr ? niceErr(r.error) : r.error.message); return; } insights(el, tab, ctx); }; };
  draw(); runBtn(); vwire();
}

/* Reviews ▸ Superhost (Brandon 2026-11-29: "lets focus on getting super host for airbnb").
   superhost_status() (hub_superhost.sql): Airbnb 12-month rating now, what coming reviews must average on each Airbnb check date,
   homes + categories pulling it down, arrivals in 14 days at homes at risk. Criteria: airbnb.com/help/article/829. */
async function revSuperhost(el, ctx){
  el.innerHTML = `<p class="muted">Loading…</p>`;
  const r = await sb.rpc("superhost_status");
  if(r.error){ el.innerHTML = `<div class="card"><p class="muted">Couldn't load: ${esc(window.niceErr ? niceErr(r.error) : r.error.message)}</p></div>`; return; }
  const S = r.data; if(!S){ el.innerHTML = `<div class="card"><p class="muted">Nothing to show.</p></div>`; return; }
  const N = S.now || {}, AB = S.airbnb || {}, fx = (x, d = 2) => x == null ? "—" : (+x).toFixed(d);
  const dd = s => s ? dt(String(s).slice(0, 10) + "T12:00") : "—";
  const pct = (a, b) => b ? Math.round(a / b * 100) + "%" : "—";
  const ok = (good, txt) => `<span class="pill ${good ? "green" : "red"}">${good ? "✓" : "✗"} ${txt}</span>`;
  const verdict = n => n == null ? ["", "—"] : n > 5 ? ["red", "Out of reach"] : n > 4.9 ? ["amber", "Very hard"] : n > 4.82 ? ["amber", "Hard but doable"] : ["green", "Doable"];
  const ch = S.checks || [], best = ch.find(c => c.need != null && c.need <= 5);
  el.innerHTML = `
    <div class="card" style="margin:0 0 12px;padding:14px 16px">
      <div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">
        <div><small class="muted">Airbnb rating, last 12 months</small><div style="font-size:34px;font-weight:800;line-height:1.1">${fx(N.avg)}★</div><small class="muted">${(N.n || 0).toLocaleString()} reviews · needs 4.80</small></div>
        <div style="flex:1;min-width:240px"><b>What Airbnb checks</b> (Jan 1, Apr 1, Jul 1, Oct 1, over the past 12 months)<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
          ${ok((AB.rating || 0) >= 4.8, `Rating ${AB.rating} (needs 4.8)`)} ${ok((AB.response || 0) >= 90, `Response ${AB.response}% (needs 90%)`)}
          ${ok((AB.stays || 0) >= 10, `${(AB.stays || 0).toLocaleString()} stays (needs 10)`)} ${ok((AB.cancel ?? 9) < 1, `Cancellations ${AB.cancel}% (needs under 1%)`)}</div>
          <p style="margin:8px 0 0">The rating is the only thing standing between us and Superhost.${best ? ` The first check we can realistically make is <b>${esc(dd(best.d))}</b>: every Airbnb review from now until then needs to average <b>${fx(best.need)}★</b>.` : ""}</p></div></div>
      <p class="ansrc" style="margin:8px 0 0">Airbnb's numbers: ${esc(AB.source || "")}. Our rating: Airbnb reviews in the hub (Track), which matches Airbnb's own number. Rules: airbnb.com/help/article/829.</p></div>
    <h3 class="anh3">Each check date</h3>
    <div class="ankpi">${ch.map(c => { const [cl, t] = verdict(c.need), five = c.need == null ? null : Math.max(0, Math.min(100, Math.round((c.need - 4) * 100)));
      return `<div class="card"><small>${esc(dd(c.d))}</small><b>${c.need == null ? "—" : c.need > 5 ? "&gt; 5★" : fx(c.need) + "★"}</b>
        <small><span class="pill ${cl}">${t}</span></small>
        <small>${c.n_keep} reviews still count (avg ${fx(c.avg_keep)}) + about ${c.n_fut} new${five != null && c.need <= 5 ? ` · ≈ ${five}% five-star, rest 4★, no 3★ or less` : ""}</small></div>`; }).join("")}</div>
    <p class="ansrc">"Needs" = what the new Airbnb reviews from today to that date must average so the 12-month rating is 4.80. New reviews expected = how many came in the same weeks last year. Reviews older than 12 months drop off on each date.</p>
    <div class="anch2">
      <div><h3 class="anh3">Where we lose stars</h3>
        <p style="margin:0 0 6px">${N.five || 0} five-star (${pct(N.five, N.n)}), ${N.four || 0} four-star, <b>${N.low || 0} at 3★ or less</b> (${pct(N.low, N.n)}). Each 3★-or-less review costs as much as 10–20 four-stars.</p>
        <div id="shcat"></div></div>
      <div><h3 class="anh3">Rating by month (Airbnb)</h3><div id="shmon"></div></div></div>
    <h3 class="anh3">Coming in the next 14 days at homes at risk (${(S.risk || []).length} of ${S.arrivals || 0} arrivals)</h3><div id="shrisk"></div>
    <h3 class="anh3">Homes pulling the rating down (last 12 months)</h3><div id="shhm"></div>
    <div class="card" style="margin:14px 0 0;padding:12px 14px"><b>Next steps being built</b>
      <ul style="margin:6px 0 0;padding-left:18px"><li>A day-1 message to guests ("anything not perfect? tell us and we'll fix it") so problems reach us before the review. The wording waits for Brandon's OK.</li>
      <li>A bell 3 days before each stay above goes to admins and the maintenance + housekeeping managers.</li></ul></div>`;
  const cats = S.cats || [], CN = { value:"Value", checkin:"Check-in", cleanliness:"Cleanliness", accuracy:"Accuracy", communication:"Communication", location:"Location" };
  el.querySelector("#shcat").innerHTML = cats.map(c => { const w = Math.max(2, Math.min(100, (c.a - 4) * 100));
    return `<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span style="width:110px">${esc(CN[c.k] || c.k)}</span>
      <span style="flex:1;background:var(--line,#e6e9e2);border-radius:6px;height:12px;position:relative"><span style="position:absolute;left:0;top:0;bottom:0;width:${w}%;border-radius:6px;background:${c.a >= 4.8 ? "#3c7a2a" : "#c98a1a"}"></span>
      <span style="position:absolute;left:80%;top:-3px;bottom:-3px;border-left:2px dashed #555" title="4.8"></span></span><b style="width:40px;text-align:right">${fx(c.a)}</b></div>`; }).join("")
    + `<p class="ansrc">Airbnb's category stars, last 12 months. Dashed line = 4.8.</p>`;
  const M = S.months || [];
  el.querySelector("#shmon").innerHTML = `<div style="display:flex;gap:3px;align-items:flex-end;height:120px">${M.map(m => { const h = Math.max(4, Math.min(100, (m.a - 4) * 100));
    return `<div title="${esc(m.m)}: ${fx(m.a)}★ from ${m.n} reviews, ${m.low} at 3★ or less" style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%">
      <div style="height:${h}%;background:${m.a >= 4.8 ? "#3c7a2a" : m.a >= 4.6 ? "#c98a1a" : "#b3412f"};border-radius:3px 3px 0 0"></div>
      <small style="font-size:9px;text-align:center">${esc(m.m.slice(5))}</small></div>`; }).join("")}</div>
    <p class="ansrc">Each bar = one month's Airbnb reviews (green 4.8+, amber 4.6+, red lower). Hover for numbers.</p>`;
  const R = S.risk || [];
  el.querySelector("#shrisk").innerHTML = R.length ? R.map(x => `<div class="card" style="margin:0 0 8px;padding:10px 14px">
      <b>${esc(x.code)}</b> <span class="muted">arrives ${esc(dd(x.arrival))} · ${x.nights} night${x.nights === 1 ? "" : "s"} · ${esc(String(x.channel || "").trim() || "—")} · res #${esc(x.reservation_id)}</span>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${x.low6 ? `<span class="pill red">${x.low6} review${x.low6 === 1 ? "" : "s"} at 3★ or less in 6 months</span>` : ""}
        ${x.a != null && x.a < 4.8 ? `<span class="pill amber">Airbnb ${fx(x.a)}★ (12 mo)</span>` : ""}
        ${x.jobs ? `<a class="pill" href="#/maintenance">${x.jobs} open repair job${x.jobs === 1 ? "" : "s"}</a>` : ""}
        <a class="anlink" href="#" data-u="${esc(x.code)}">Read its reviews</a> · <a class="anlink" href="#/reservations/${esc(x.reservation_id)}">Check list</a></div></div>`).join("")
    : `<div class="card"><p class="muted">No arrivals in the next 14 days at homes with a recent bad review, a low rating or open repair jobs.</p></div>`;
  table(el.querySelector("#shhm"), [
    { k:"code", t:"Home", l:1, f:x => `<a class="anlink" href="#" data-u="${esc(x.code)}">${esc(x.code)}</a>` },
    { k:"n", t:"Reviews" }, { k:"a", t:"Average", f:x => fx(x.a) }, { k:"low", t:"3★ or less" }, { k:"five", t:"5★" },
    { k:"lost", t:"Stars lost", f:x => fx(x.lost, 0) }, { k:"last_review", t:"Last review", f:x => esc(dd(x.last_review)) }],
    (S.homes || []).filter(x => x.lost > 0).slice(0, 25), "lost");
  el.insertAdjacentHTML("beforeend", `<p class="ansrc">Stars lost = 5 minus each review's stars, added up: the homes at the top cost us the most. Top 25 shown. Arrivals: Track stays (our_bookings); repair jobs = open Workbench jobs that aren't routine reminders.</p>`);
  el.onclick = e => { const a = e.target.closest("[data-u]"); if(!a) return; e.preventDefault(); ctx.showHome(a.dataset.u); };
}

/* Reviews ▸ Alerts · Respond · Listing ideas (Brandon 2026-11-03: "make reviews its own desk … a few chairs in it").
   Alerts: review_alerts(days) (hub_review_alerts.sql) = bad reviews with the home's next check-in + open jobs; managers mark handled.
   Respond: public reviews with no reply from us (from the loaded reviews); replies themselves come later.
   Listing ideas: review_listing_ideas (hub_review_listing.sql), written by the Edge Function review-listing. */
async function revMore(el, tab, ctx){
  el.innerHTML = `<p class="muted">Loading…</p>`;
  const ED = await sb.rpc("review_insight_can_edit"), edit = !!ED.data;
  const stars = s => s == null ? "" : `<span class="pill ${+s >= 5 ? "green" : +s >= 4 ? "" : +s >= 3 ? "amber" : "red"}">${(+s).toFixed(0)} ★</span>`;
  const lowCats = r => Object.entries(r.ratings || {}).filter(([, s]) => s != null && +s <= 3).map(([k, s]) => `<span class="pill amber">${esc(k)} ${+s}</span>`).join("");
  const dd = s => s ? dt(String(s).slice(0, 10) + "T12:00") : "—";
  const daysTo = s => s ? Math.round((new Date(String(s).slice(0, 10) + "T12:00") - new Date(new Date().toISOString().slice(0, 10) + "T12:00")) / 864e5) : null;

  if(tab === "alerts"){
    const HO = await sb.rpc("review_handle_ok"), handle = !!HO.data;   // managers + admins, or a one-person allow (rev_handle, Keno 2026-12-01)
    const days = (() => { try { return localStorage.getItem("rv_al_days") || "30"; } catch(e){ return "30"; } })();
    const r = await sb.rpc("review_alerts", { p_days:+days });
    if(r.error){ el.innerHTML = `<div class="card"><p class="muted">Couldn't load: ${esc((window.niceErr ? niceErr(r.error) : r.error.message))}</p></div>`; return; }
    const L = r.data || [];
    el.innerHTML = `<p class="muted" style="margin:0 0 8px">Bad reviews that need handling before the next guest: 3 stars or less, a category at 3 or less, or a private note. Each shows when the next guest arrives and the home's open jobs.${handle ? " Mark each one handled (say what was done) or no action needed." : ""}</p>
      <div class="anbar"><select id="ras"><option value="open">Still open</option><option value="handled">Handled</option><option value="not_needed">No action needed</option><option value="">All</option></select>
        <select id="rad"><option value="14">Last 14 days</option><option value="30">Last 30 days</option><option value="60">Last 60 days</option><option value="90">Last 90 days</option></select>
        <input id="rah" placeholder="Home (e.g. PL 805)"></div><div id="ral"></div>
      <p class="ansrc">Source: guest reviews in the hub (track_reviews: Airbnb + Vrbo from Track, Google, Trustpilot; our website's are left out), by the date the review came in. Next guest check-in: Track (properties.next_guest_checkin). Open jobs: Workbench. Reviews that name a staff member in a complaint aren't shown here.</p>`;
    el.querySelector("#rad").value = days;
    const draw = () => { const s = el.querySelector("#ras").value, h = el.querySelector("#rah").value.trim().toLowerCase();
      const M = L.filter(x => (!s || x.status === s) && (!h || String(x.code).toLowerCase().includes(h)));
      el.querySelector("#ral").innerHTML = M.length ? M.map(x => { const n = daysTo(x.next_in);
        return `<div class="card" style="margin:0 0 10px;padding:12px 14px" data-rv="${x.id}">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${stars(x.overall)}<b>${esc(x.code)}</b>
          <span class="muted" style="font-size:13px">${esc(x.channel)} · came in ${esc(dd(x.submitted))}${x.check_in ? " · stay " + esc(dd(x.check_in)) : ""}</span>${lowCats(x)}
          ${x.status !== "open" ? `<span class="pill green">${x.status === "handled" ? "Handled" : "No action needed"}</span>` : ""}</div>
        ${x.text ? `<p style="margin:6px 0 2px">${esc(x.text)}</p>` : ""}${x.private ? `<p style="margin:6px 0 2px"><b>Private note to us:</b> ${esc(x.private)}</p>` : ""}
        <p style="margin:6px 0 0;font-size:13.5px">${x.next_in ? `<span class="pill ${n != null && n <= 7 ? "red" : n != null && n <= 21 ? "amber" : ""}">Next guest ${esc(dd(x.next_in))}${n != null ? (n <= 0 ? " (today)" : ` (in ${n} day${n === 1 ? "" : "s"})`) : ""}</span>` : `<span class="muted">No upcoming guest in Track</span>`}
          · ${x.open_jobs ? `<a class="anlink" href="#/maintenance">${x.open_jobs} open job${x.open_jobs === 1 ? "" : "s"}</a>` : `<span class="muted">no open jobs</span>`}
          · ${x.replied ? "we replied" : x.text ? `<b>no reply from us yet</b>` : "no public text"}</p>
        ${x.mark_by ? `<p class="muted" style="margin:4px 0 0;font-size:13px">${esc(x.mark_by)}, ${esc(dt(x.mark_at))}${x.mark_note ? ": " + esc(x.mark_note) : ""}</p>` : ""}
        ${handle ? `<div class="anbar" style="margin:8px 0 0"><textarea class="angrow" rows="1" data-n placeholder="What was done / why no action"></textarea>
          ${x.status === "open" ? `<button class="btn small primary" data-m="handled">✓ Handled</button><button class="btn small" data-m="not_needed">No action needed</button>` : `<button class="btn small" data-m="open">Reopen</button>`}<span class="muted" data-msg></span></div>` : ""}</div>`; }).join("")
        : `<div class="card"><p class="muted">${s === "open" ? "No open alerts — nothing bad in these days still needs handling." : "Nothing here."}</p></div>`;
      el.querySelectorAll("[data-m]").forEach(b => b.onclick = async () => { const c = b.closest("[data-rv]"), m = c.querySelector("[data-msg]");
        const q = await sb.rpc("review_alert_mark", { p_review:+c.dataset.rv, p_status:b.dataset.m, p_note:c.querySelector("[data-n]").value });
        if(q.error){ m.textContent = (window.niceErr ? niceErr(q.error) : q.error.message); return; } revMore(el, tab, ctx); }); };
    el.querySelector("#ras").onchange = draw; el.querySelector("#rah").oninput = draw;
    el.querySelector("#rad").onchange = () => { try { localStorage.setItem("rv_al_days", el.querySelector("#rad").value); } catch(e){} revMore(el, tab, ctx); };
    draw(); return;
  }

  if(tab === "respond"){
    /* Keno's reply queue (Brandon 2026-12-01: "get keno into something with reviews as he does them now for us"): public Airbnb / Vrbo / Google
       reviews from the last 60 days with no reply from us, "✨ Draft a reply" (Edge Function review-reply, saved in review_reply_drafts), copy it,
       post it on the site, tap "✓ I posted it" (kept on this device until the daily review sync sees the reply). */
    const A = await ctx.all(), since = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10), d30 = new Date(Date.now() - 30 * 864e5).toISOString();
    const POSTED = (() => { try { return JSON.parse(localStorage.getItem("rv_posted") || "{}"); } catch(e){ return {}; } })();
    const site = c => c === "Homeaway" ? "Vrbo" : c;
    const all = A.filter(x => x.text && !x.response && ["Airbnb", "Homeaway", "Google"].includes(x.channel) && String(x.check_in) >= since);
    const open = all.filter(x => !POSTED[x.id]), posted = all.filter(x => POSTED[x.id]);
    const easy = open.filter(x => +x.overall >= 5 && !x.tc.size && !x.private), look = open.filter(x => !easy.includes(x));
    const ids = all.map(x => x.id);
    const [DR, ST] = await Promise.all([ids.length ? sb.from("review_reply_drafts").select("review_id,text,by_name,created_at").in("review_id", ids).order("created_at", { ascending:false }) : Promise.resolve({ data:[] }),
      sb.from("track_reviews").select("submitted_at,host_responded_at,channel,public_review").gte("submitted_at", d30).in("channel", ["Airbnb", "Homeaway", "Google"]).limit(2000)]);
    const DRAFT = {}; ((DR && DR.data) || []).forEach(d => { if(!DRAFT[d.review_id]) DRAFT[d.review_id] = d; });
    const S30 = ((ST && ST.data) || []).filter(r => String(r.public_review || "").trim()), rep = S30.filter(r => r.host_responded_at), hrs = rep.map(r => (new Date(r.host_responded_at) - new Date(r.submitted_at)) / 36e5).filter(h => h >= 0).sort((a, b) => a - b);
    const mid = hrs.length ? hrs[Math.floor(hrs.length / 2)] : null, fmtH = h => h == null ? "—" : h < 1 ? "under 1 hour" : h < 48 ? Math.round(h) + " hours" : Math.round(h / 24) + " days";
    const box = x => { const d = DRAFT[x.id];
      return `<div data-dbox="${x.id}">${d ? `<textarea class="angrow" rows="4" style="width:100%;margin-top:8px" data-dtext>${esc(d.text)}</textarea>
        <p class="muted" style="margin:2px 0 0;font-size:12.5px">Drafted${d.by_name ? " by " + esc(String(d.by_name).split(" ")[0]) : ""} ${esc(dt(d.created_at))} by Claude (AI). Read it, change anything, then post it on ${esc(site(x.channel))}.</p>` : ""}</div>`; };
    const card = x => `<div class="card" style="margin:0 0 8px;padding:10px 14px" data-rv="${x.id}"${POSTED[x.id] ? ' data-posted="1"' : ""}><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${stars(x.overall)}<b>${esc(x.code)}</b>
      <span class="muted" style="font-size:13px">${esc(site(x.channel))} · stay ${esc(dd(x.check_in))}</span>${lowCats(x)}</div><p style="margin:6px 0 0">${esc(x.text)}</p>
      ${x.private ? `<p style="margin:6px 0 0;font-size:13.5px"><b>Private note to us (not for the reply):</b> ${esc(x.private)}</p>` : ""}${box(x)}
      <div class="anbar" style="margin:8px 0 0">${POSTED[x.id] ? `<span class="pill green">Posted ${esc(dt(POSTED[x.id]))}</span><button class="btn small" data-unpost>Not posted yet</button>`
        : `<button class="btn small primary" data-draft>${DRAFT[x.id] ? "✨ Draft again" : "✨ Draft a reply"}</button>${DRAFT[x.id] ? `<button class="btn small" data-copy>📋 Copy</button>` : ""}<button class="btn small" data-post>✓ I posted it</button>`}<span class="muted" data-msg></span></div></div>`;
    const tile = (n, a, b) => `<div class="card" style="margin:0;padding:10px 14px"><small>${a}</small><b style="display:block;font-size:22px">${n}</b><small class="muted">${b}</small></div>`;
    el.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 12px">
        ${tile(open.length, "Waiting for a reply", "public reviews, last 60 days")}${tile(rep.length, "Replied", "public reviews that came in the last 30 days")}
        ${tile(fmtH(mid), "Typical time to reply", "middle of the last 30 days")}${tile(S30.length - rep.length, "Still no reply", "of " + S30.length + " in the last 30 days")}</div>
      <p class="muted" style="margin:0 0 10px">Reply to each one on its site (Airbnb, Vrbo or Google). Tap ✨ to have the hub write a first draft from what the guest said and any maintenance jobs at the home since; always read it before posting. The reply drops off this list after the daily review sync sees it; tap "✓ I posted it" to move it out of the way now.</p>
      <h3 class="anh3">Needs care: lower score, a complaint or a private note (${look.length})</h3>${look.length ? look.map(card).join("") : `<p class="muted">None.</p>`}
      <h3 class="anh3">Simple thank-you (${easy.length})</h3>${easy.length ? easy.map(card).join("") : `<p class="muted">None.</p>`}
      ${posted.length ? `<details class="card" style="padding:10px 14px"><summary>Posted, waiting for the sync (${posted.length})</summary>${posted.map(card).join("")}</details>` : ""}
      <p class="ansrc">Source: guest reviews in the hub (Airbnb + Vrbo from Track, Google), synced once a day. "No reply" = the review has no host response saved yet. Drafts: Claude (AI), saved for the team. Our website's reviews can't be replied to and are left out.</p>`;
    /* Automatic replies + review asks (Brandon 2026-12-03): review_reply_queue / review_ask_queue (hub_review_autoreply.sql), filled by
       review_autoreply.py. Switches hub_flags review_autopost / review_ask_send start OFF: nothing posts or sends until Brandon + Kim say so. */
    el.insertAdjacentHTML("afterbegin", `<div id="rvq"></div><div id="rva"></div>`);
    (async () => {
      const box = el.querySelector("#rvq"), abox = el.querySelector("#rva"); if(!box) return;
      const [Q, AQ] = await Promise.all([sb.rpc("review_queue_list", { p_days:45 }), sb.rpc("review_ask_list", { p_days:30 })]);
      if(!box.isConnected) return;
      const ne = e => (window.niceErr ? niceErr(e) : (e && e.message) || String(e));
      if(Q.error){ box.innerHTML = `<div class="card"><p class="muted">Couldn't load automatic replies: ${esc(ne(Q.error))}</p></div>`; }
      else {
        const D = Q.data || {}, R = D.rows || [], can = !!D.can, mode = D.mode || "off", H = D.hold_h || 24;
        const MODE = { off:"OFF: the hub never posts. Copy a reply, paste it on the site, then tap “I posted it myself”.",
          manual:"MANUAL: the hub posts only replies someone pressed “Post it” on.",
          on:"ON: thank-you replies post by themselves " + H + " hours after they're written unless someone stops them. Care replies never post on their own." };
        const ST = { new:["Writing a draft", "grey"], held:["Waiting " + H + " h", "amber"], care:["Needs a person", "red"], approved:["Approved", "green"], posting:["Posting…", "amber"],
          posted:["Posted by the hub", "green"], replied_elsewhere:["Replied", "green"], failed:["Post failed", "red"], stopped:["Stopped", "grey"], expired:["Reply window closed", "grey"] };
        const LIVE = ["new","held","care","approved","posting","failed"];
        const live = R.filter(r => LIVE.includes(r.status)), done = R.filter(r => !LIVE.includes(r.status));
        const first = n => esc(String(n || "").split(" ")[0]);
        const row = r => { const s = ST[r.status] || [r.status, "grey"], ed = can && LIVE.includes(r.status) && r.status !== "posting";
          return `<div class="card" style="margin:0 0 8px;padding:10px 14px" data-q="${r.id}"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${stars(r.stars)}<b>${esc(r.home || "")}</b>
            <span class="muted" style="font-size:13px">${esc(r.channel || "")}${r.check_in ? " · stay " + esc(dd(r.check_in)) : ""}</span>
            <span class="pill ${r.lane === "auto" ? "green" : "red"}">${r.lane === "auto" ? "Thank-you lane" : "Care lane"}</span><span class="pill ${s[1]}">${esc(s[0])}</span>
            ${r.status === "held" && r.post_after ? `<span class="muted" style="font-size:12.5px">${mode === "on" ? "posts" : "would post"} ${esc(dt(r.post_after))}</span>` : ""}</div>
            <p class="muted" style="margin:4px 0 0;font-size:12.5px">Why this lane: ${esc(r.why || "")}</p>
            ${r.public_review ? `<p style="margin:6px 0 0">${esc(r.public_review)}</p>` : ""}${r.private_note ? `<p style="margin:6px 0 0;font-size:13.5px"><b>Private note to us (not for the reply):</b> ${esc(r.private_note)}</p>` : ""}
            ${r.text ? `<textarea class="angrow" rows="4" style="width:100%;margin-top:8px" data-qt ${ed ? "" : "readonly"}>${esc(r.text)}</textarea>
              <p class="muted" style="margin:2px 0 0;font-size:12.5px"><span data-qn>${r.text.length}</span>/1,000 characters · written by Claude (AI) with Kim's review rules${r.edited ? " · edited by " + first(r.edited_by) : ""}${r.approved_by ? " · approved by " + first(r.approved_by) : ""}${r.stopped_by ? " · stopped by " + first(r.stopped_by) + ": " + esc(r.stopped_why || "") : ""}${r.error ? ` · <span style="color:#b42318">${esc(r.error)}</span>` : ""}</p>` : ""}
            <div class="anbar" style="margin:8px 0 0">${r.text ? `<button class="btn small" data-qcopy>📋 Copy</button>` : ""}${ed && r.text ? `<button class="btn small" data-qsave>💾 Save changes</button>
              <button class="btn small primary" data-qok>${mode === "off" ? "✓ Approve" : "✓ Post it"}</button><button class="btn small" data-qhand>I posted it myself</button><button class="btn small" data-qstop>Stop</button>` : ""}
              ${can && r.status === "stopped" ? `<button class="btn small" data-qback>Put back</button>` : ""}<span class="muted" data-qm></span></div></div>`; };
        box.innerHTML = `<div class="card" style="padding:12px 16px;margin:0 0 12px;border-left:4px solid ${mode === "off" ? "#9aa0a6" : "#3c5f12"}">
            <b>🤖 Automatic replies</b> <span class="pill ${mode === "off" ? "grey" : "green"}">Posting ${esc(mode.toUpperCase())}</span>
            <p class="muted" style="margin:6px 0 0">${esc(MODE[mode] || MODE.off)} Every new Airbnb and Vrbo review with words gets a draft in Kim's style within 30 minutes. <b>Thank-you lane</b> = 4–5★, every category 4+, no complaint words, no problem in a private note. Everything else goes to the <b>care lane</b> for Kim and the managers.</p></div>
          <h3 class="anh3">Replies to look at (${live.length})</h3>${live.length ? live.map(row).join("") : `<p class="muted">Nothing waiting. New reviews show up here within 30 minutes of reaching Track.</p>`}
          ${done.length ? `<details class="card" style="padding:10px 14px;margin:0 0 12px"><summary>Done (${done.length})</summary>${done.map(row).join("")}</details>` : ""}`;
        box.querySelectorAll("[data-q]").forEach(c => { const id = +c.dataset.q, m = c.querySelector("[data-qm]"), t = c.querySelector("[data-qt]");
          if(t) t.oninput = () => { const n = c.querySelector("[data-qn]"); if(n) n.textContent = t.value.length; };
          const act = async (a, why) => { m.textContent = "Saving…";
            const orig = (R.find(x => x.id === id) || {}).text || "";
            if(t && a === "approve" && t.value.trim() !== orig.trim()){ const e0 = await sb.rpc("review_queue_set", { p_id:id, p_action:"edit", p_text:t.value }); if(e0.error){ m.textContent = ne(e0.error); return; } }
            const r = await sb.rpc("review_queue_set", { p_id:id, p_action:a, p_text:t ? t.value : null, p_why:why || null });
            if(r.error){ m.textContent = ne(r.error); return; } revMore(el, tab, ctx); };
          const on = (sel, f) => { const b = c.querySelector(sel); if(b) b.onclick = f; };
          on("[data-qcopy]", async () => { try { await navigator.clipboard.writeText(t.value); m.textContent = "Copied ✓"; } catch(e){ t.select(); m.textContent = "Press Ctrl+C to copy"; } });
          on("[data-qsave]", () => act("edit"));
          on("[data-qok]", async () => { const q = mode === "off" ? "Approve this reply? Posting is switched off, so nothing goes out yet." : "Post this reply on the site now?";
            if(window.mmConfirm ? await mmConfirm(q) : true) act("approve"); });
          on("[data-qhand]", () => act("posted_by_hand"));
          on("[data-qstop]", async () => { const w = window.mmAsk ? await mmAsk("Why stop this reply? It won't post.") : null; if(w) act("stop", w); });
          on("[data-qback]", () => act("back")); });
      }
      if(!abox || !abox.isConnected || AQ.error) return;
      const A2 = AQ.data || {}, AR = A2.rows || [], acan = !!A2.can, amode = A2.mode || "off";
      const AST = { waiting:["Waiting", "amber"], approved:["Approved", "green"], sending:["Sending…", "amber"], sent:["Sent", "green"], failed:["Failed", "red"], skipped:["Skipped", "grey"], no_email:["No email", "grey"] };
      const arow = a => { const s = AST[a.status] || [a.status, "grey"];
        return `<tr data-a="${a.id}"><td>${esc(a.guest_first || "Guest")}</td><td><b>${esc(a.home || "")}</b></td><td>${esc(a.why || "")}</td><td>${esc(dd(a.check_out))}</td><td><span class="pill ${s[1]}">${esc(s[0])}</span>${a.skipped_why ? ` <span class="muted" style="font-size:12px">${esc(a.skipped_why)}</span>` : ""}</td>
          <td>${acan && ["waiting","failed"].includes(a.status) ? `<button class="btn small" data-aok>✓ Approve</button> <button class="btn small" data-askip>Skip</button>` : acan && a.status === "skipped" ? `<button class="btn small" data-aback>Put back</button>` : ""}</td></tr>`; };
      abox.innerHTML = `<div class="card" style="padding:12px 16px;margin:0 0 14px"><b>⭐ Ask for a Google review</b> <span class="pill ${amode === "off" ? "grey" : "green"}">Sending ${esc(amode.toUpperCase())}</span>
        <p class="muted" style="margin:6px 0 8px">Every guest who booked direct or stayed as an owner's guest is listed 1–3 days after check-out. Airbnb and Vrbo ask their own guests. Google doesn't allow asking only the happy guests, so this list is everyone in those groups and they all get the same email. Nothing is sent while sending is off.</p>
        ${AR.length ? `<div style="overflow:auto"><table class="antab"><thead><tr><th>Guest</th><th>Home</th><th>Booked</th><th>Checked out</th><th>Status</th><th></th></tr></thead><tbody>${AR.map(arow).join("")}</tbody></table></div>` : `<p class="muted" style="margin:0">No one yet. Direct guests and owner guests show up the day after they check out.</p>`}</div>`;
      abox.querySelectorAll("[data-a]").forEach(tr => { const id = +tr.dataset.a;
        const go = async (a, w) => { const r = await sb.rpc("review_ask_set", { p_id:id, p_action:a, p_why:w || null }); if(r.error){ if(window.mmAlert) mmAlert(ne(r.error)); return; } revMore(el, tab, ctx); };
        const b1 = tr.querySelector("[data-aok]"); if(b1) b1.onclick = () => go("approve");
        const b2 = tr.querySelector("[data-askip]"); if(b2) b2.onclick = async () => { const w = window.mmAsk ? await mmAsk("Why skip this guest?") : null; if(w) go("skip", w); };
        const b3 = tr.querySelector("[data-aback]"); if(b3) b3.onclick = () => go("back"); });
    })();
    const save = () => { try { localStorage.setItem("rv_posted", JSON.stringify(POSTED)); } catch(e){} };
    el.querySelectorAll("[data-rv]").forEach(c => { const id = +c.dataset.rv, m = c.querySelector("[data-msg]");
      const b = c.querySelector("[data-draft]"); if(b) b.onclick = async () => { b.disabled = true; m.textContent = "Writing a draft…";
        const r = await sb.functions.invoke("review-reply", { body:{ review:id } });
        b.disabled = false; const e = r.error || (r.data && !r.data.ok && r.data.error);
        if(e){ m.textContent = "Couldn't write a draft: " + (typeof e === "string" ? e : (window.niceErr ? niceErr(e) : e.message)); return; }
        DRAFT[id] = { text:r.data.text, by_name:"", created_at:new Date().toISOString() }; revMore(el, tab, ctx); };
      const cp = c.querySelector("[data-copy]"); if(cp) cp.onclick = async () => { const t = c.querySelector("[data-dtext]"); try { await navigator.clipboard.writeText(t.value); m.textContent = "Copied ✓"; } catch(e){ t.select(); m.textContent = "Press Ctrl+C to copy"; } };
      const ps = c.querySelector("[data-post]"); if(ps) ps.onclick = () => { POSTED[id] = new Date().toISOString(); save(); revMore(el, tab, ctx); };
      const up = c.querySelector("[data-unpost]"); if(up) up.onclick = () => { delete POSTED[id]; save(); revMore(el, tab, ctx); }; });
    return;
  }

  // Listing ideas
  const [I, RN, DR] = await Promise.all([sb.from("review_listing_ideas").select("*").order("home"), sb.from("review_listing_runs").select("home,ran_at,error").order("ran_at", { ascending:false }).limit(1000),
    sb.from("review_listing_drafts").select("*").order("created_at", { ascending:false }).limit(500)]);
  // "Write a new description" (Brandon 2026-11-08: "use the description and the reviews together"): newest draft per home
  const DRAFT = {}, DRN = {}; (DR.data || []).forEach(d => { DRN[d.home] = (DRN[d.home] || 0) + 1; if(!DRAFT[d.home]) DRAFT[d.home] = d; });
  const OPEN = window.__rlOpen = window.__rlOpen || {};
  if(I.error){ el.innerHTML = `<div class="card"><p class="muted">Couldn't load: ${esc((window.niceErr ? niceErr(I.error) : I.error.message))}</p></div>`; return; }
  const L = I.data || [], runs = RN.data || [], homesRead = new Set(runs.filter(x => !x.error).map(x => x.home)).size, last = runs[0];
  const INL = { no:["Not in the listing", "red"], partly:["Listing undersells it", "amber"], yes:["Already in the listing", "green"] };
  const ST = { new:"New", planned:"Planned", done:"Added to the listing", not_doing:"Not doing" };
  el.innerHTML = `<p class="muted" style="margin:0 0 8px">What guests keep praising that the home's listing doesn't say (or undersells), with their own words, so new travelers see what reviews already prove. Fix anything in a ⚠ caution before the listing promotes it.${edit ? " Mark an idea once it's in the listing." : ""}</p>
    <div class="anbar"><select id="rls"><option value="todo">To add (not in, or undersold)</option><option value="caution">With a caution</option><option value="done">Added to the listing</option><option value="">All</option></select>
      <input id="rlh" placeholder="Home (e.g. DS 12797)"><input id="rlq" placeholder="Words (fireplace, view…)"></div><div id="rll"></div>
    <p class="ansrc">Source: each home's public guest reviews from the last 2 years (Airbnb, Vrbo, Google, our website) and its listing text on our website (vacationrentalsparkcity.com, read by the hub), read by Claude (AI) and checked by the hub: quotes and the listing's words must match word for word. Airbnb and Vrbo listings can differ from the website. ${homesRead} homes read${last ? `, last ${esc(dt(last.ran_at))}` : ""}; a home is read again when it gets new reviews or its listing changes. Nothing here changes a listing — edit it in Track or the channel.</p>`;
  const DST = { draft:"", used:["Put in the listing", "green"], not_used:["Not used", ""] };
  const dHtml = (hm) => { const d = DRAFT[hm];
    const btn = edit ? `<button class="btn small${d ? "" : " primary"}" data-draft="${esc(hm)}">✍ ${d ? "Write it again" : "Write a new description from the reviews"}</button><span class="muted" data-dmsg style="font-size:13px"></span>` : "";
    if(!d) return btn ? `<div style="margin:0 0 8px">${btn}</div>` : "";
    let body = esc(d.description || "");
    (d.changes || []).forEach(c => { const t = esc(c.new_text || ""); if(t && body.includes(t)) body = body.replace(t, `<mark style="background:#e3f1d4;padding:0 2px;border-radius:3px">${t}</mark>`); });
    const st = DST[d.status];
    return `<details class="rldraft" data-dh="${esc(hm)}" style="margin:0 0 10px;border:1px solid #c7dcb3;background:#f6fbf1;border-radius:12px;padding:8px 12px"${OPEN[hm] ? " open" : ""}>
      <summary style="cursor:pointer;font-weight:600">✍ New description from the reviews <span class="muted" style="font-weight:400;font-size:13px">· ${esc(d.by_name || "")}, ${esc(dt(d.created_at))}${DRN[hm] > 1 ? ` · ${DRN[hm] - 1} earlier` : ""}</span>${st ? ` <span class="pill ${st[1]}">${st[0]}</span>` : ""}</summary>
      <div style="margin:8px 0 0">
        <p style="margin:0 0 4px"><b>Headline:</b> <span data-cpt>${esc(d.headline || "")}</span> <small class="muted">(${(d.headline || "").length} characters)</small> <button class="btn small" data-cpd>Copy</button></p>
        <p style="margin:0 0 4px"><b>Short summary (Airbnb):</b> <span data-cpt>${esc(d.summary || "")}</span> <small class="muted">(${(d.summary || "").length} characters)</small> <button class="btn small" data-cpd>Copy</button></p>
        ${(d.favorites || []).length ? `<p style="margin:8px 0 2px"><b>What guests love</b> (their own words)</p>${d.favorites.map(f => `<div style="border-left:3px solid #9cc47a;padding:2px 0 2px 10px;margin:3px 0"><b>${esc(f.what)}:</b> “${esc(f.quote)}” <small class="muted">— ${esc(f.channel || "")} · ${esc(f.stay || "")}</small></div>`).join("")}` : ""}
        ${(d.changes || []).length ? `<p style="margin:8px 0 2px"><b>What changed</b> (green in the description below)</p><ul style="margin:0 0 4px 18px;padding:0">${d.changes.map(c => `<li style="margin:2px 0"><b>${esc(c.what)}:</b> ${esc(c.new_text)}${(c.review_ids || []).length ? ` <a class="anlink" href="#" data-ids="${c.review_ids.join(",")}">reviews →</a>` : ""}</li>`).join("")}</ul>` : ""}
        ${(d.left_out || []).length ? `<div style="margin:6px 0;padding:6px 10px;border-radius:8px;background:#fff4dc;color:#5a4300;font-size:13.5px"><b>⚠ Not pushed harder, because guests also complained:</b>${d.left_out.map(x => `<br>• <b>${esc(x.what)}:</b> ${esc(x.why)}${edit ? ` <button class="btn small" data-inc="${esc(hm)}" data-what="${esc(x.what)}">Add it anyway</button>` : ""}`).join("")}</div>`
        : ""}${(d.included || []).length ? `<p class="muted" style="margin:6px 0;font-size:13px">Added anyway at the team's ask: ${d.included.map(esc).join(" · ")}</p>` : ""}
        <p style="margin:8px 0 2px"><b>Full description</b> <button class="btn small" data-cpd>Copy the description</button></p>
        <div data-cpt data-full style="white-space:pre-wrap;background:#fff;border:1px solid var(--line);border-radius:8px;padding:10px 12px;font-size:13.5px;max-height:420px;overflow:auto">${body}</div>
        <p class="muted" style="margin:6px 0 0;font-size:12.5px">Written by Claude (AI) from ${esc(d.listing_source || "our website listing")} + this home's public guest reviews (2 years); guest quotes checked word for word. Check it reads right, then paste it into Track / Airbnb / Vrbo yourself — the hub never changes a listing. Cost ${d.cost_usd != null ? "$" + (+d.cost_usd).toFixed(2) : "—"}.</p>
        ${edit ? `<div class="anbar" style="margin:6px 0 0"><input data-dno placeholder="Note (where it went, when)"><button class="btn small primary" data-dst="used" data-did="${d.id}">✓ Put in the listing</button><button class="btn small" data-dst="not_used" data-did="${d.id}">Not using it</button>${btn}</div>` : ""}
      </div></details>`; };
  const draw = () => { const s = el.querySelector("#rls").value, h = el.querySelector("#rlh").value.trim().toLowerCase(), q = el.querySelector("#rlq").value.trim().toLowerCase();
    const M = L.filter(x => !x.gone && (!s || (s === "todo" ? x.in_listing !== "yes" && !["done", "not_doing"].includes(x.status) : s === "caution" ? !!x.caution : x.status === s))
      && (!h || x.home.toLowerCase().includes(h)) && (!q || [x.theme, x.guests_say, x.suggestion, JSON.stringify(x.quotes)].join(" ").toLowerCase().includes(q)));
    const by = {}; M.forEach(x => (by[x.home] = by[x.home] || []).push(x));
    const homes = Object.keys(by).sort();
    el.querySelector("#rll").innerHTML = homes.length ? homes.map(hm => `<div class="card" style="margin:0 0 12px;padding:12px 14px"><h3 style="margin:0 0 8px;font-size:16px">${esc(hm === "1914" ? "CR 1914" : hm)}
        <a class="muted" style="font-size:13px;font-weight:400;margin-left:8px" href="#" data-home="${esc(hm)}">all its reviews →</a>
        <a class="muted" style="font-size:13px;font-weight:400;margin-left:8px" href="#/tools_listing" data-lw="${esc(hm)}">✍ Listing Writer (preview + send to Track) →</a></h3>
      ${dHtml(hm)}${by[hm].sort((a, b) => (a.in_listing === "no" ? 0 : 1) - (b.in_listing === "no" ? 0 : 1) || b.review_ids.length - a.review_ids.length).map(x => `<div style="border-top:1px solid var(--line);padding:10px 0" data-li="${x.id}">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b>${esc(x.theme)}</b><span class="pill ${INL[x.in_listing][1]}">${INL[x.in_listing][0]}</span>
          <span class="pill">${x.review_ids.length} review${x.review_ids.length === 1 ? "" : "s"}</span>${x.status !== "new" ? `<span class="pill green">${esc(ST[x.status])}</span>` : ""}</div>
        ${x.guests_say ? `<p style="margin:6px 0 2px">${esc(x.guests_say)}</p>` : ""}
        ${(x.quotes || []).map(qq => `<div style="border-left:3px solid var(--line);padding:2px 0 2px 10px;margin:4px 0">“${esc(qq.text)}” <small class="muted">— ${qq.stars != null ? (+qq.stars).toFixed(0) + "★ · " : ""}${esc(qq.channel || "")} · ${esc(dd(qq.stay))}</small></div>`).join("")}
        <p style="margin:6px 0 2px;font-size:13.5px"><b>Listing says now:</b> ${x.listing_now ? `“${esc(x.listing_now)}”` : `<span class="muted">nothing about it</span>`}</p>
        ${x.suggestion ? `<p style="margin:4px 0 2px;font-size:13.5px"><b>Line to add:</b> <span data-sg>${esc(x.suggestion)}</span> <button class="btn small" data-cp>Copy</button></p>` : ""}
        ${x.caution ? `<p style="margin:6px 0 2px;padding:6px 10px;border-radius:8px;background:#fff4dc;color:#5a4300;font-size:13.5px">⚠ ${esc(x.caution)}${(x.caution_ids || []).length ? ` <a class="anlink" href="#" data-ids="${x.caution_ids.join(",")}">read them →</a>` : ""}</p>` : ""}
        <p class="muted" style="margin:4px 0 0;font-size:12.5px"><a class="anlink" href="#" data-ids="${x.review_ids.join(",")}">Read the ${x.review_ids.length} review${x.review_ids.length === 1 ? "" : "s"} →</a>${x.status_by ? ` · ${esc(x.status_by)}, ${esc(dt(x.status_at))}${x.note ? ": " + esc(x.note) : ""}` : ""}</p>
        ${edit ? `<div class="anbar" style="margin:6px 0 0"><select data-st>${Object.entries(ST).map(([k, t]) => `<option value="${k}"${k === x.status ? " selected" : ""}>${t}</option>`).join("")}</select>
          <textarea class="angrow" rows="1" data-no placeholder="Note (where it was added, when)"></textarea><button class="btn small" data-save>Save</button><span class="muted" data-msg></span></div>` : ""}</div>`).join("")}</div>`).join("")
      : `<div class="card"><p class="muted">${L.length ? "Nothing matches." : "The first read is still running — homes appear here as they're read."}</p></div>`;
    el.querySelectorAll("[data-ids]").forEach(a => a.onclick = e => { e.preventDefault(); ctx.showIds(a.dataset.ids.split(",").map(Number)); });
    el.querySelectorAll("[data-home]").forEach(a => a.onclick = e => { e.preventDefault(); ctx.showHome(a.dataset.home); });
    el.querySelectorAll("[data-cp]").forEach(b => b.onclick = async () => { const t = b.parentElement.querySelector("[data-sg]").textContent;
      try { await navigator.clipboard.writeText(t); b.textContent = "Copied"; } catch(e){ b.textContent = "Select + Ctrl+C"; } });
    el.querySelectorAll("[data-lw]").forEach(a => a.onclick = () => { try { localStorage.setItem("lw_home", a.dataset.lw); } catch(e){} });   // Tools ▸ Listing Writer opens on this home
    el.querySelectorAll("details.rldraft").forEach(x => x.ontoggle = () => { OPEN[x.dataset.dh] = x.open; });
    el.querySelectorAll("[data-cpd]").forEach(b => b.onclick = async () => { const t = (b.closest("p").querySelector("[data-cpt]") || b.closest("details").querySelector("[data-full]")).textContent;
      try { await navigator.clipboard.writeText(t); b.textContent = "Copied"; } catch(e){ b.textContent = "Select + Ctrl+C"; } });
    // "Write it again" keeps what the team already said to add anyway; "Add it anyway" adds one more (Brandon 2026-11-08, RJ 912 hot tub)
    el.querySelectorAll("[data-draft],[data-inc]").forEach(b => b.onclick = async () => { const hm = b.dataset.draft || b.dataset.inc;
      const m = b.parentElement.querySelector("[data-dmsg]") || b.closest("details").querySelector("[data-dmsg]");
      const inc = [...((DRAFT[hm] && DRAFT[hm].included) || [])]; if(b.dataset.what && !inc.includes(b.dataset.what)) inc.push(b.dataset.what);
      b.disabled = true; if(m) m.textContent = " Reading the listing and the reviews… about a minute."; else b.textContent = "Writing… about a minute";
      const r = await sb.functions.invoke("review-listing", { body:{ action:"draft", home:hm, include:inc } });
      const err = r.error ? r.error.message : r.data && !r.data.ok ? r.data.error : "";
      if(err){ b.disabled = false; if(m) m.textContent = " Couldn't write it: " + err; return; }
      OPEN[hm] = true; revMore(el, tab, ctx); });
    el.querySelectorAll("[data-dst]").forEach(b => b.onclick = async () => { const c = b.closest(".anbar");
      const q2 = await sb.rpc("review_listing_draft_set", { p_id:+b.dataset.did, p_status:b.dataset.dst, p_note:c.querySelector("[data-dno]").value });
      if(q2.error){ b.textContent = q2.error.message; return; } revMore(el, tab, ctx); });
    el.querySelectorAll("[data-save]").forEach(b => b.onclick = async () => { const c = b.closest("[data-li]"), m = c.querySelector("[data-msg]");
      const q2 = await sb.rpc("review_listing_set", { p_id:+c.dataset.li, p_status:c.querySelector("[data-st]").value, p_owner:null, p_note:c.querySelector("[data-no]").value });
      if(q2.error){ m.textContent = (window.niceErr ? niceErr(q2.error) : q2.error.message); return; } revMore(el, tab, ctx); }); };
  ["rls"].forEach(i => el.querySelector("#" + i).onchange = draw); el.querySelector("#rlh").oninput = el.querySelector("#rlq").oninput = draw;
  draw();
}

const VIEWS = { comps, demand, pace, top, channels, worst, reviews };
window.reviewsDesk = function(v, tab){ css(); return reviews(v, tab || hashArg(), true); };   // #/reviews (· /<tab or home code>) and the Reviews drop-down chairs (#/rev_<tab>); data: hub_can('reviews') or analytics
window.anView = function(v){ css(); const a = hashArg();
  if(a.startsWith("reviews/")) return reviews(v, decodeURIComponent(a.slice(8)));
  if(a.startsWith("home/")) return home(v, decodeURIComponent(a.slice(5)));
  if(a.startsWith("worst/")) return worstOne(v, decodeURIComponent(a.slice(6)));
  return (VIEWS[a] || market)(v); };

/* Good guest reviews (Brandon 2026-10-29: "anyone can run good reviews"): Reports ▸ Guest reviews ▸ Good guest reviews (#/good_reviews).
   Data: reviews_good(p_since) (hub_reviews_reports.sql) — every hub user; 4-5 stars, public text only, with staff guests named (review_kudos). */
const GDA = {};
window.goodReviewsView = async function(v){ css();
  v.innerHTML = `<div class="page wide">${back}<h2>Good guest reviews</h2><p class="muted">Loading…</p></div>`;
  const since = (() => { try { return localStorage.getItem("gd_rv_since") || "365"; } catch(e){ return "365"; } })();
  const load = async d => { if(!GDA[d]){ const r = await sb.rpc("reviews_good", { p_since:d === "all" ? null : new Date(Date.now() - d * 864e5).toISOString().slice(0, 10) });
      if(r.error) throw r.error; GDA[d] = (r.data || []).map(x => Object.assign(x, { hood:x.community || String(x.code || "").split(" ")[0] })); }
    return GDA[d]; };
  let A; try { A = await load(since); } catch(e){ return fail(v, e); }
  const hoods = [...new Set(A.map(x => x.hood).filter(Boolean))].sort(), homes = [...new Set(A.map(x => x.code).filter(Boolean))].sort();
  v.innerHTML = `<div class="page wide">${back}<h2>Good guest reviews</h2>
    <p class="muted">What guests loved: every 4 and 5 star review in Track (Airbnb + Vrbo) with written text. Pick a home or neighborhood, or tick "Names our team" to see who guests called out.</p>
    <div class="anbar">
      <select id="gds"><option value="90">Last 3 months</option><option value="365">Last 12 months</option><option value="730">Last 2 years</option><option value="all">All (since Nov 2022)</option></select>
      <select id="gdh"><option value="">All neighborhoods</option>${hoods.map(h => `<option>${esc(h)}</option>`).join("")}</select>
      <input id="gdu" list="gdul" placeholder="Home (e.g. PL 805)"><datalist id="gdul">${homes.map(h => `<option value="${esc(h)}">`).join("")}</datalist>
      <select id="gdr"><option value="5">5 stars</option><option value="4">4 and 5 stars</option></select>
      <select id="gdc"><option value="">Airbnb + Vrbo</option><option>Airbnb</option><option>Vrbo</option></select>
      <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="gdt" style="width:auto;min-height:0"> Names our team</label>
      <input id="gdq" type="search" placeholder="Words in the review"></div>
    <div id="gdk"></div><h3 class="anh3">By home</h3><div id="gdht"></div>
    <h3 class="anh3">Reviews <button class="btn small" id="gdcsv" style="margin-left:8px">Download CSV</button></h3><div id="gdl"></div>
    <p class="ansrc">Source: Track API /api/channel-management/channel/reviews (read daily by track_reviews_sync.py); homes and neighborhoods from Track (hub_homes); team names from review_kudos.py. Public review text only. Guest names aren't stored.</p></div>`;
  $("#gds").value = since;
  let shown = 30, cur = [];
  const draw = () => {
    const h = $("#gdh").value, u = $("#gdu").value.trim().toLowerCase(), mn = +$("#gdr").value, ch = $("#gdc").value, tm = $("#gdt").checked, q = $("#gdq").value.trim().toLowerCase();
    cur = A.filter(x => +x.overall >= mn && (!h || x.hood === h) && (!u || String(x.code).toLowerCase() === u || String(x.name).toLowerCase().includes(u))
      && (!ch || x.channel === ch) && (!tm || (x.team || []).length) && (!q || String(x.text).toLowerCase().includes(q)));
    $("#gdk").innerHTML = `<div class="ankpi"><div class="card"><small>Good reviews</small><b>${cur.length.toLocaleString()}</b><small>${new Set(cur.map(x => x.code)).size} homes</small></div>
      <div class="card"><small>5 stars</small><b>${cur.length ? Math.round(cur.filter(x => +x.overall >= 5).length / cur.length * 100) + "%" : "—"}</b><small>of these reviews</small></div>
      <button type="button" class="card${tm ? " on" : ""}" data-gk="t" title="Show only reviews that name our team (tap again for all)"><small>Name our team</small><b>${cur.filter(x => (x.team || []).length).length}</b><small>${[...new Set(cur.flatMap(x => x.team || []))].map(esc).join(", ") || "no one yet"}</small></button></div>`
      + (tm ? `<p class="antfn">Showing ${cur.length} review${cur.length === 1 ? "" : "s"} that name our team · <a class="anlink" href="#" data-gk="">show all</a></p>` : "");
    $("#gdk").querySelectorAll("[data-gk]").forEach(b => b.onclick = e => { e.preventDefault(); $("#gdt").checked = b.dataset.gk ? !$("#gdt").checked : false; shown = 30; draw(); });
    const by = {}; cur.forEach(x => { const b = by[x.code] || (by[x.code] = { code:x.code, hood:x.hood, n:0, five:0, last:"" }); b.n++; if(+x.overall >= 5) b.five++; if((x.check_in || "") > b.last) b.last = x.check_in; });
    table($("#gdht"), [{ k:"code", t:"Home", l:1, f:r => `<a class="anlink" href="#" data-u="${esc(r.code)}">${esc(r.code)}</a>` }, { k:"hood", t:"Neighborhood", l:1 },
      { k:"n", t:"Good reviews" }, { k:"five", t:"5 stars" }, { k:"last", t:"Latest stay", f:r => r.last ? esc(dt(r.last + "T12:00")) : "—" }], Object.values(by), "n");
    const L = cur.slice(0, shown);
    $("#gdl").innerHTML = (L.length ? L.map(r => `<div class="card" style="margin:0 0 8px;padding:10px 14px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span class="pill green">${(+r.overall).toFixed(0)} ★</span><b>${esc(r.code)}</b><span class="muted" style="font-size:13px">${esc(dt(r.check_in + "T12:00"))} · ${r.nights || "?"} nights · ${esc(r.channel)}</span>
        ${(r.team || []).map(n => `<span class="pill">🌟 ${esc(n)}</span>`).join("")}</div><p style="margin:6px 0 2px">${esc(r.text)}</p></div>`).join("") : `<p class="muted">No reviews match.</p>`)
      + (cur.length > L.length ? `<button class="btn small" id="gdmore">Show ${Math.min(30, cur.length - L.length)} more (${cur.length - L.length} left)</button>` : "");
    if($("#gdmore")) $("#gdmore").onclick = () => { shown += 30; draw(); };
    v.querySelectorAll("[data-u]").forEach(a => a.onclick = e => { e.preventDefault(); $("#gdu").value = a.dataset.u; shown = 30; draw(); $("#gdk").scrollIntoView(); });
  };
  ["gdh", "gdr", "gdc", "gdt"].forEach(id => $("#" + id).onchange = () => { shown = 30; draw(); });
  $("#gdu").oninput = $("#gdq").oninput = () => { shown = 30; draw(); };
  $("#gds").onchange = async () => { const d = $("#gds").value; try { localStorage.setItem("gd_rv_since", d); } catch(e){}
    $("#gdl").innerHTML = `<p class="muted">Loading…</p>`; try { A = await load(d); } catch(e){ return fail(v, e); } shown = 30; draw(); };
  $("#gdcsv").onclick = () => { const cell = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const rows = [["Home", "Neighborhood", "Check-in", "Nights", "Channel", "Stars", "Team named", "Review"]].concat(cur.map(r =>
      [r.code, r.hood, r.check_in, r.nights, r.channel, r.overall, (r.team || []).join("; "), r.text]));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type:"text/csv" }));
    a.download = `good-guest-reviews-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  draw();
};

/* Staff named in bad reviews (Brandon 2026-10-29: "reports of bad reviews that can only be seen by admin"). #/staff_bad_reviews.
   Data: review_staff_flags (admins only, RLS hub_is_admin()); those reviews are hidden from everyone else's review pages. */
window.staffBadView = async function(v){ css();
  v.innerHTML = `<div class="page wide">${back}<h2>Staff named in bad reviews</h2><p class="muted">Loading…</p></div>`;
  const r = await sb.from("review_staff_flags").select("*").eq("off", false).order("submitted_at", { ascending:false });
  if(r.error) return fail(v, r.error);
  const F = r.data || [], by = {};
  F.forEach(k => { const b = by[k.person] || (by[k.person] = { person:k.person, n:0, reviews:new Set(), last:"" }); b.n++; b.reviews.add(k.review_id); if((k.submitted_at || "") > b.last) b.last = k.submitted_at; });
  v.innerHTML = `<div class="page wide">${back}<h2>Staff named in bad reviews</h2>
    <p class="muted">Guest reviews that name one of our team in a complaint. Only admins can see this list, and these reviews are left out of everyone else's review pages (the Reviews tab, Good guest reviews, Analytics).</p>
    <h3 class="anh3">By person</h3><div id="sbt"></div><h3 class="anh3">Reviews</h3>
    ${F.length ? F.map(k => `<div class="card" style="margin:0 0 8px;padding:10px 14px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        ${k.stars != null ? `<span class="pill ${+k.stars >= 4 ? "" : +k.stars >= 3 ? "amber" : "red"}">${+k.stars} ★</span>` : ""}<b>${esc(k.person)}</b>
        <span class="muted" style="font-size:13px">${esc(k.home || "")} · ${esc(dt(k.submitted_at))} · ${esc(k.channel || "")}</span>${k.field === "private" ? `<span class="pill">private note</span>` : ""}</div>
        <p style="margin:6px 0 2px">“${esc(k.quote)}”</p></div>`).join("") : `<p class="muted">No reviews name our team in a complaint.</p>`}
    <p class="ansrc">Source: Track guest reviews (track_reviews), checked nightly by review_kudos.py: a team member's name in a sentence with complaint words, or in a review of 3 stars or less with no praise in that sentence. Read the full review before acting.</p></div>`;
  table($("#sbt"), [{ k:"person", t:"Person", l:1 }, { k:"rv", t:"Reviews", v:r => r.reviews.size, f:r => r.reviews.size }, { k:"n", t:"Mentions" },
    { k:"last", t:"Latest", f:r => esc(dt(r.last)) }], Object.values(by), "n");
};

/* Team & vendor ratings (Brandon 2026-10-29: admin-only "employee rating report … which ones are actually working hard").
   #/people_scores · data: hub_people_scores (RLS hub_is_admin()), written nightly by people_scores.py. Every measure is an index
   where 100 = the group's average for the period; the score is the average of a person's indexes. */
window.peopleScoresView = async function(v){ css();
  const per = (() => { try { return localStorage.getItem("ps_per") || "90d"; } catch(e){ return "90d"; } })(), grp = hashArg() || "tech";
  v.innerHTML = `<div class="page wide">${back}<h2>Team & vendor ratings</h2><p class="muted">Loading…</p></div>`;
  const last = await sb.from("hub_people_scores").select("as_of,computed_at").order("computed_at", { ascending:false }).limit(1);   // latest run only
  if(last.error) return fail(v, last.error);
  const asOf = (last.data[0] || {}).as_of, run = (last.data[0] || {}).computed_at;
  const r = run ? await sb.from("hub_people_scores").select("*").eq("computed_at", run) : { data:[] };
  if(r.error) return fail(v, r.error);
  const ALL = r.data || [], pc = x => x == null ? "—" : Math.round(x * 100) + "%", n1 = x => x == null ? "—" : (+x).toLocaleString(undefined, { maximumFractionDigits:2 });
  const ix = (row, k) => { const i = ((row.metrics || {}).idx || {})[k]; return i == null ? "" : ` <small class="${i >= 115 ? "anup" : i <= 85 ? "andn" : "muted"}">${i}</small>`; };
  const rv = r => { const m = r.metrics || {}; return (m.reviews_good ? `<span class="pill green">+${m.reviews_good}</span> ` : "") + (m.reviews_bad ? `<span class="pill red">−${m.reviews_bad}</span>` : "") || "—"; };
  const G = {
    tech:{ t:"Techs", who:"Maintenance techs", cols:[{ k:"tasks", t:"Tasks worked" }, { k:"task_share", t:"Task share" }, { k:"hours", t:"Clocked hrs" },
      { k:"project_hrs", t:"Project hrs (GPS)" }, { k:"trash_stops", t:"Trash stops" }, { k:"regular_hrs", t:"Regular hrs" },
      { k:"tasks_per_hr", t:"Tasks / regular hr", f:x => n1(x.metrics.tasks_per_hr) + ix(x, "tasks_per_hr") }, { k:"at_home", t:"GPS time at homes (info)", f:x => pc(x.metrics.at_home) },
      { k:"rv", t:"Named in reviews", f:rv }],
      how:"Scored on tasks per regular paid hour (20+ hours needed). Task share: a finished Breezeway maintenance task is split between the crew on it; if a tech who isn't on the crew completed it in Breezeway, they get the whole task (e.g. Breezeway's \"Dave Buddy\", matched by first name). Regular hours = Hubstaff hours minus Hubstaff GPS time at homes with an open project and at trash homes on the day the tech ticked them on the Trash page, so project and trash work never count against anyone. GPS time at homes is shown for information only: matching differs a lot by phone. Hubstaff goes back to Sep 1, 2026." },
    office:{ t:"Office", who:"Office & front desk", cols:[{ k:"hours", t:"Clocked hrs" },
      { k:"steps", t:"Check list steps" }, { k:"steps_per_hr", t:"Steps / hr", f:x => n1(x.metrics.steps_per_hr) + ix(x, "steps_per_hr") },
      { k:"fd_resolved", t:"Freshdesk resolved" }, { k:"fd_per_hr", t:"Freshdesk / hr", f:x => n1(x.metrics.fd_per_hr) + ix(x, "fd_per_hr") },
      { k:"calls", t:"Phone calls" }, { k:"calls_per_hr", t:"Calls / hr", f:x => n1(x.metrics.calls_per_hr) + ix(x, "calls_per_hr") }, { k:"talk_hrs", t:"Talk hrs" },
      { k:"activity", t:"Computer activity", f:x => (x.metrics.activity == null ? "—" : x.metrics.activity + "%") + ix(x, "activity") },
      { k:"flag_days", t:"Work check flags", f:x => x.metrics.flag_days ? `<a href="#/work_check">${x.metrics.flag_days} day${x.metrics.flag_days > 1 ? "s" : ""}</a>` : "—" },
      { k:"fd_first_hrs", t:"First reply (median hrs)", f:x => n1(x.metrics.fd_first_hrs) + ix(x, "fd_first_hrs") }, { k:"rv", t:"Named in reviews", f:rv }],
      how:"Rated per clocked hour, so part-time and full-time people compare fairly: check list steps they ticked (incl. Asana carry-over), Freshdesk tickets resolved, and phone calls they were on (Track Pulse uploads; a call counts for every agent on it), each only on days with clocked hours (hub clock; Hubstaff tracked hours before Nov 11; the larger of the two). A measure only counts when it's a real part of the person's work (20+ steps, 5+ tickets, 10+ calls in the period), so nobody is marked down for work their job doesn't include. Computer activity = keyboard/mouse activity from Work check (the Moose Hub app; Hubstaff before Nov 11), weighted by computer hours (10+ needed). First reply = median hours to the first Freshdesk reply (lower is better). A score needs 2+ rated measures. Owners (hub admins) aren't rated." },
    cleaner:{ t:"Cleaners", who:ME.admin ? "Cleaning crews (everyone assigned to the clean in Breezeway)" : "In-house cleaning crews", cols:[{ k:"cleans", t:"Cleans done" }, { k:"reviewed", t:"Reviewed stays" },
      { k:"clean_stars", t:"Cleanliness ★", f:x => n1(x.metrics.clean_stars) + ix(x, "clean_stars") }, { k:"dirty_share", t:"Cleaning complaints", f:x => pc(x.metrics.dirty_share) + ix(x, "dirty_share") }],
      how:"Each guest review is tied to the last finished clean at that home in the 14 days before check-in. Cleanliness ★ = the guest's cleanliness category stars. Cleaning complaints = reviews of 4★ or less that mention dirt, hair, stains, smells or bugs (lower is better). HK manager pre/post checks and assessments don't count as cleans." },
    vendor:{ t:"Vendors", who:"Vendors named on jobs", cols:[{ k:"jobs", t:"Jobs" }, { k:"done", t:"Done" }, { k:"days", t:"Days to finish (median)", f:x => n1(x.metrics.days) + ix(x, "days") },
      { k:"cost", t:"Cost on jobs", f:x => x.metrics.cost ? usd(x.metrics.cost) : "—" }],
      how:"Jobs = Breezeway, Asana, Freshdesk and Slack jobs that name the vendor. Days to finish = opened to done (lower is better). Cost = the cost on those jobs where one is recorded." },
    gps:{ t:"GPS check", who:"Phone GPS by tech", cols:[],
      how:"From phone GPS (the hub's Phone GPS from Nov 11; Hubstaff before): paid hours per day and GPS stops of 5+ minutes, matched to one of our homes within 150 m. No GPS = 2+ paid hours and no stop at all (tracking off, phone off or no signal). Low GPS = stops cover under a quarter of paid hours (lots of driving, or GPS gaps). Long stop away = 90+ minutes stopped somewhere that isn't one of our homes (lunch, the shop and supply runs count here too). Task without a visit = a Breezeway task they finished that day at a home where GPS never stopped (it may have been closed from elsewhere, or the stop was under 5 minutes); only checked on days GPS worked. Times are as the phone records them. Flags are things to look at, not proof." } };
  // tabs: admins all; maintenance managers Techs + GPS check; housekeeping managers in-house Cleaners (hub_people_scope(), RLS enforces it)
  const sc = await sb.rpc("hub_people_scope"), scope = (sc.data || []);
  Object.keys(G).forEach(k => { if(!scope.includes(k)) delete G[k]; });
  if(!Object.keys(G).length){ location.replace("#/home"); return; }
  const g = G[grp] ? grp : Object.keys(G)[0], D = G[g], rows = ALL.filter(x => x.grp === g && x.period === per);
  v.innerHTML = `<div class="page wide">${back}<h2>${ME.admin ? "Team & vendor ratings" : "Team ratings"}</h2>
    <p class="muted">Each person is compared with their own group. <b>100 = the group's average</b> for the period; the small numbers are each measure's index. A score needs enough data, and numbers can't see everything (training, special jobs, time off), so read the notes and talk to the person before acting.${ME.admin ? " Admins see every tab; Chris (maintenance) sees Techs and GPS check, Cheree (housekeeping) sees in-house cleaners." : ""}</p>
    <div class="anbar">${Object.entries(G).map(([k, x]) => `<a class="btn small${k === g ? " primary" : ""}" href="#/people_scores/${k}">${esc(x.t)}</a>`).join("")}
      <select id="psp" style="margin-left:auto"><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="365d">Last 12 months</option></select></div>
    <div id="psk"></div><h3 class="anh3">${esc(D.who)}</h3><div id="pst"></div><div id="psn"></div>
    <p class="ansrc"><b>How it's worked out:</b> ${esc(D.how)} Score = the average of the indexes (each capped 30–170). Grade = place among the rated people in the group: A+ top 10%, A top 25%, B top half, C, D bottom 25% (3+ rated people needed). Sources: ${esc((rows[0] || {}).source || "")}. Updated ${asOf ? esc(dt(asOf + "T12:00")) : "—"} by people_scores.py (nightly).</p></div>`;
  $("#psp").value = per; $("#psp").onchange = () => { try { localStorage.setItem("ps_per", $("#psp").value); } catch(e){} peopleScoresView(v); };
  if(g === "gps") return gpsCheck(rows, pc);
  const rated =rows.filter(x => x.score != null), above = rated.filter(x => x.score >= 110).length, below = rated.filter(x => x.score < 90).length;
  // Above / Below tiles filter the table (Brandon 2026-11-17); tap again or "show all" = everyone
  let pf = ""; const PF = { up:[x => x.score != null && x.score >= 110, "above the group"], dn:[x => x.score != null && x.score < 90, "below the group"] };
  const kpis = () => { $("#psk").innerHTML = `<div class="ankpi"><div class="card"><small>Rated</small><b>${rated.length}</b><small>of ${rows.length} with any data</small></div>
    <button type="button" class="card${pf === "up" ? " on" : ""}" data-pf="up" title="Show only these people (tap again for all)"><small>Above the group (110+)</small><b>${above}</b></button><button type="button" class="card${pf === "dn" ? " on" : ""}" data-pf="dn" title="Show only these people (tap again for all)"><small>Below the group (under 90)</small><b>${below}</b></button></div>`
    + (pf ? `<p class="antfn">Showing ${rows.filter(PF[pf][0]).length} ${rows.filter(PF[pf][0]).length === 1 ? "person" : "people"} ${PF[pf][1]} · <a class="anlink" href="#" data-pf="">show all</a></p>` : "");
    $("#psk").querySelectorAll("[data-pf]").forEach(b => b.onclick = e => { e.preventDefault(); pf = b.dataset.pf && pf !== b.dataset.pf ? b.dataset.pf : ""; kpis(); drawT(); }); };
  const pill = s => s == null ? `<span class="muted">not enough data</span>` : `<b>${s}</b> <span class="pill ${s >= 110 ? "green" : s < 90 ? "amber" : ""}">${s >= 110 ? "Above" : s < 90 ? "Below" : "On par"}</span>`;
  const GRC = { "A+":"green", A:"green", B:"", C:"amber", D:"red" };
  const drawT = () => table($("#pst"), [{ k:"rank", t:"#", v:x => x.rank ?? 999, f:x => x.rank ?? "—" }, { k:"person", t:"Name", l:1 }, { k:"score", t:"Score", v:x => x.score ?? -1, f:x => pill(x.score) },
    { k:"grade", t:"Grade", v:x => x.rank ?? 999, f:x => { const gr = (x.metrics || {}).grade; return gr ? `<span class="pill ${GRC[gr]}" style="font-weight:800" title="A+ top 10% · A top 25% · B top half · C · D bottom 25% of the rated people in this group">${esc(gr)}</span>` : "—"; } }]
    .concat(D.cols.map(c => ({ k:c.k, t:c.t, v:x => (x.metrics || {})[c.k] ?? null, f:c.f || (x => n1((x.metrics || {})[c.k])) }))), pf ? rows.filter(PF[pf][0]) : rows, "score");
  kpis(); drawT();
  if(!rows.length) $("#pst").innerHTML = `<div class="card"><p class="muted">${g === "vendor"
    ? "No vendor data to rate yet: none of our recent jobs record which vendor did the work (the only vendor names are on old, open Asana jobs). Vendors will show here once jobs carry the vendor."
    : "Nothing to rate in this period yet."}</p></div>`;
  const noted = rows.filter(x => (x.notes || []).length).sort((a, b) => (a.score ?? 999) - (b.score ?? 999));
  $("#psn").innerHTML = noted.length ? `<h3 class="anh3">Notes</h3>` + noted.map(x => `<div class="card" style="margin:0 0 8px;padding:10px 14px"><b>${esc(x.person)}</b>
      <ul style="margin:4px 0 0;padding-left:18px">${x.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul></div>`).join("") : "";
};

/* GPS check tab (Brandon 2026-10-29): per tech summary + their days, flagged days first. Rows: hub_people_scores grp 'gps'
   (people_scores.py gps(); metrics.daylist = one entry per day). No score — flags are things to look at. */
const FLAG = { no_gps:["No GPS", "red"], low_gps:["Low GPS", "amber"], long_away:["Long stop away", "amber"], no_visit:["Task without a visit", ""] };
function gpsCheck(rows, pc){
  $("#psk").innerHTML = `<div class="ankpi">${[["no_gps_days", "Days with no GPS"], ["low_gps_days", "Days with low GPS"], ["long_away", "Long stops away"], ["no_visit_tasks", "Tasks without a visit"]]
    .map(([k, t]) => `<div class="card"><small>${t}</small><b>${rows.reduce((a, x) => a + ((x.metrics || {})[k] || 0), 0)}</b><small>all techs</small></div>`).join("")}</div>`;
  table($("#pst"), [{ k:"person", t:"Tech", l:1, f:x => `<a class="anlink" href="#" data-gp="${esc(x.person)}">${esc(x.person)}</a>` }, { k:"days", t:"Work days", v:x => x.metrics.days, f:x => x.metrics.days },
    { k:"hours", t:"Paid hrs", v:x => x.metrics.hours, f:x => x.metrics.hours }, { k:"gps_cover", t:"GPS covers", v:x => x.metrics.gps_cover, f:x => pc(x.metrics.gps_cover) },
    { k:"no_gps_days", t:"No GPS days", v:x => x.metrics.no_gps_days, f:x => x.metrics.no_gps_days || "—" }, { k:"low_gps_days", t:"Low GPS days", v:x => x.metrics.low_gps_days, f:x => x.metrics.low_gps_days || "—" },
    { k:"long_away", t:"Long stops away", v:x => x.metrics.long_away, f:x => x.metrics.long_away || "—" }, { k:"no_visit_tasks", t:"Tasks without a visit", v:x => x.metrics.no_visit_tasks, f:x => x.metrics.no_visit_tasks || "—" }],
    rows, "no_gps_days");
  if(!rows.length){ $("#pst").innerHTML = `<div class="card"><p class="muted">No GPS days in this period.</p></div>`; return; }
  const draw = (who, all) => { const x = rows.find(r => r.person === who) || rows[0], L = (x.metrics.daylist || []).slice().reverse().filter(d => all || d.flags.length);
    $("#psn").innerHTML = `<h3 class="anh3">${esc(x.person)} — ${all ? "every day" : "flagged days"} <label style="font-size:13px;font-weight:400;margin-left:10px"><input type="checkbox" id="gpall" style="width:auto;min-height:0" ${all ? "checked" : ""}> Show every day</label></h3>
      ${(x.notes || []).length ? `<ul style="margin:0 0 8px;padding-left:18px">${x.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
      <div id="gpd"></div>`;
    table($("#gpd"), [{ k:"d", t:"Day", l:1, f:d => esc(dt(d.d + "T12:00")) }, { k:"hrs", t:"Paid hrs" }, { k:"stops", t:"GPS stops" }, { k:"stop_hrs", t:"Stopped hrs" },
      { k:"home_hrs", t:"At our homes" }, { k:"proj_hrs", t:"At project homes" }, { k:"first", t:"First stop", f:d => esc(d.first || "—") }, { k:"last", t:"Last stop ends", f:d => esc(d.last || "—") },
      { k:"tasks", t:"Tasks done" }, { k:"flags", t:"Flags", l:1, v:d => d.flags.length, f:d => d.flags.map(f => `<span class="pill ${FLAG[f][1]}">${FLAG[f][0]}</span>`).join(" ")
        + (d.away.length ? ` <small class="muted">away ${d.away.map(a => `${esc(a.from)}–${esc(a.to)}`).join(", ")}</small>` : "")
        + (d.novisit.length ? ` <small class="muted">no stop at ${d.novisit.map(esc).join(", ")}</small>` : "") }], L, null);
    if(!L.length) $("#gpd").innerHTML = `<p class="muted">No flagged days in this period.</p>`;
    $("#gpall").onchange = () => draw(x.person, $("#gpall").checked); };
  document.querySelectorAll("[data-gp]").forEach(a => a.onclick = e => { e.preventDefault(); draw(a.dataset.gp, false); $("#psn").scrollIntoView(); });
  draw(rows.slice().sort((a, b) => (b.metrics.no_gps_days + b.metrics.low_gps_days) - (a.metrics.no_gps_days + a.metrics.low_gps_days))[0].person, false);
}
})();

/* 2026-11-13 (Kim, Bugs #45): note boxes grow as you type and can be dragged bigger */
document.addEventListener("input", e => { const t = e.target; if(t && t.classList && t.classList.contains("angrow")){ t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, 400) + "px"; } });
