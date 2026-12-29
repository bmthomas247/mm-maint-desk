/* bonus.js (Brandon 2026-12-29): Staffing > Bonus (#/stf_bonus) + the "Bonuses to pay" box on Staffing > Payroll.
   Data = hub_bonus.sql. bonus_page() gives a person ONLY their own plan; Brandon + Kimberley (hub_bonus_managers) get every plan and approve.
   Loaded by hub.html; uses its sb / esc / niceErr / mmConfirm / mmAsk / mmAlert. Someone with no plan gets null and goes Home quietly. */
(function(){
const usd = n => n == null ? "—" : (n < 0 ? "−" : "") + "$" + Math.abs(+n).toLocaleString("en-US", { minimumFractionDigits:2, maximumFractionDigits:2 });
const usd0 = n => "$" + Math.round(+n).toLocaleString("en-US");
const day = k => k ? new Date(String(k).slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", { timeZone:"UTC", month:"short", day:"numeric", year:"numeric" }) : "";
const today = () => new Date().toLocaleDateString("en-CA", { timeZone:"America/Denver" });
const KIND = { str:"Nightly rental", second:"2nd home", lease:"Long-term lease" };
const err = e => window.niceErr ? niceErr(e) : (e && e.message) || "Something went wrong";
const CSS = `.bon .hd{background:linear-gradient(120deg,#23380f,#3c5f12);color:#fff;border-radius:18px;padding:18px 20px;margin-bottom:12px}.bon .hd h2{margin:0;color:#fff}.bon .hd p{margin:4px 0 0;opacity:.9}
.bon .st{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}.bon .st>div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}.bon .st b{display:block;font-size:22px}.bon .st span{font-size:13px;color:var(--muted)}
.bon table{width:100%;border-collapse:collapse}.bon th,.bon td{padding:8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;font-size:14px}.bon .n{text-align:right;white-space:nowrap}.bon .tw{overflow-x:auto}
@media (max-width:640px){.bon .hm thead{display:none}.bon .hm tr{display:block;border-top:1px solid var(--line);padding:6px 0}.bon .hm td{display:flex;justify-content:space-between;gap:12px;border:0;padding:4px 0;text-align:right;white-space:normal}.bon .hm td:first-child{display:block;text-align:left}.bon .hm td[data-l]::before{content:attr(data-l);color:var(--muted);text-align:left}}.bon h3{margin:0 0 8px}.bon .mu{color:var(--muted);font-size:13px}.bon .rw{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.bon .ask{background:var(--amber-soft);color:var(--ink);border-radius:12px;padding:10px 12px;margin-bottom:10px}
dialog.bond{border:0;border-radius:18px;padding:18px;width:min(560px,94vw);max-height:88vh;overflow:auto;background:var(--card);color:var(--ink)}dialog.bond::backdrop{background:rgba(0,0,0,.45)}dialog.bond label{display:block;margin:8px 0;font-size:13px;font-weight:700}
dialog.bond input:where(:not([type=checkbox],[type=radio])),dialog.bond select,dialog.bond textarea{display:block;width:100%;font:inherit;font-weight:400;padding:9px 10px;border:1px solid var(--line-2);border-radius:10px;background:var(--card);color:var(--ink);margin-top:3px;box-sizing:border-box}
dialog.bond .two{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}`;
let on = false; const css = () => { if(on) return; on = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); };
const here = () => /^#\/stf_bonus/.test(location.hash);
let V = null;

async function run(fn, args, btn){ if(btn) btn.disabled = true; const r = await sb.rpc(fn, args); if(btn) btn.disabled = false;
  if(r.error){ await mmAlert(err(r.error)); return false; } return true; }
function form(title, html, save){ const d = document.createElement("dialog"); d.className = "bond";
  d.innerHTML = `<form method="dialog"><h3 style="margin:0 0 6px">${esc(title)}</h3>${html}<div style="display:flex;gap:8px;margin-top:14px"><button type="button" class="btn primary small" data-ok>Save</button><button type="button" class="btn small" data-x>Cancel</button></div></form>`;
  document.body.appendChild(d); const g = k => { const e = d.querySelector(`[name="${k}"]`); return e ? e.value.trim() : ""; };
  d.querySelector("[data-x]").onclick = () => d.close(); d.onclose = () => d.remove(); d.querySelector("form").onsubmit = e => e.preventDefault();
  d.querySelector("[data-ok]").onclick = async e => { if(await save(g, e.currentTarget, d)){ d.close(); bonusView(V); } }; d.showModal(); return d; }
const inp = (n, l, v, t, x) => `<label>${esc(l)}<input name="${n}" type="${t || "text"}" value="${esc(v == null ? "" : v)}" ${x || ""} autocomplete="off"></label>`;

const tiers = p => ((p.terms || {}).tiers || []).slice().sort((a, b) => a.min - b.min);
function howIt(p){ const T = tiers(p), t = p.terms || {};
  return `<details class="card"><summary style="cursor:pointer;font-weight:800">How this bonus works</summary>
    <ul style="margin:8px 0;padding-left:20px"><li><b>New home bonus:</b> paid once when a nightly rental is live and bookable. The amount depends on the home's projected yearly rent.</li>
    <li><b>Every month:</b> ${esc(t.pct)}% of the management commission Moose collects on each nightly rental, for as long as the home stays with Moose and the person works here.</li>
    ${t.second_home ? `<li><b>2nd home:</b> ${usd0(t.second_home)} once${t.second_home_months ? `, ${esc(t.second_home_months)} months after its services start` : ""}.</li>` : ""}${t.lease ? `<li><b>Long-term lease:</b> once, equal to the ${esc(t.lease)}, after the first month's rent comes in.</li>` : ""}</ul>
    <div class="tw"><table><thead><tr><th>Projected yearly rent</th><th class="n">New home bonus</th></tr></thead><tbody>${T.map((x, i) => `<tr><td>${T[i + 1] ? `${usd0(x.min)} to ${usd0(T[i + 1].min - 1)}` : `${usd0(x.min)} or more`}</td><td class="n">${usd0(x.amount)}</td></tr>`).join("")}</tbody></table></div>
    <p class="mu">Source: ${esc(p.source)}. Commission comes from Track's ledger${p.ledger_to ? ` (read through ${day(p.ledger_to)})` : ""}. The 5% owner booking fee isn't counted. Taxes come out through payroll.</p></details>`; }

// a hidden draft: only the approvers get it from the server
function draftHtml(p){ const has = tiers(p).length || +((p.terms || {}).pct) > 0;
  return `<section data-plan="${p.id}"><div class="rw" style="justify-content:space-between;margin:6px 0 10px"><h2 style="margin:0">${esc(p.person)} <span class="pill amber">Hidden draft</span></h2><span class="rw"><button class="btn small" data-terms="${p.id}">✎ Terms</button>${has ? `<button class="btn primary small" data-on="${p.id}">Turn it on</button>` : ""}</span></div>
    <div class="card"><h3>${esc(p.name)}</h3><p style="margin:0 0 6px">${esc(p.person)} can't see this, and nothing can be approved on it, until you turn it on.${has ? "" : " It has no terms yet."}</p>${p.note ? `<p class="mu" style="margin:0">${esc(p.note)}</p>` : ""}</div>${has ? howIt(p) : ""}</section>`; }

function planHtml(p, boss){
  if(p.draft) return draftHtml(p);
  const cr = p.homes.filter(h => h.status === "credited"), wait = p.homes.filter(h => h.status === "waiting"), no = p.homes.filter(h => h.status === "no");
  const paid = p.payouts.filter(o => o.paid_on), coming = p.payouts.filter(o => !o.paid_on), sum = a => a.reduce((t, o) => t + +o.total, 0), mtd = cr.reduce((t, h) => t + (+h.mtd || 0), 0);
  const need = cr.filter(h => h.go_live && h.onetime_due == null && !(h.kind === "str" && h.proj_rent != null));
  const ready = p.pays_from && p.pays_from <= today();
  const row = h => `<tr><td><b>${esc(h.home)}</b><div class="mu">${esc(KIND[h.kind] || h.kind)}${h.left_on ? ` · left ${day(h.left_on)}` : ""}</div>${boss && h.note ? `<div class="mu">${esc(h.note)}</div>` : ""}</td>
    <td data-l="Live since">${h.go_live ? day(h.go_live) : `<span class="mu">date not set</span>`}</td>
    <td data-l="Projected yearly rent">${h.proj_rent != null ? `<div>${usd0(h.proj_rent)}<div class="mu">${esc(h.proj_source || "")}</div></div>` : `<span class="mu">not set</span>`}</td>
    <td class="n" data-l="New home bonus">${h.onetime_due != null ? usd(h.onetime_due) : "—"}</td><td class="n" data-l="Earned so far">${usd(h.earned)}</td><td class="n" data-l="This month">${h.mtd != null ? usd(h.mtd) : "—"}</td>
    ${boss ? `<td><button class="btn small" data-home="${h.id}">✎ Edit</button></td>` : ""}</tr>`;
  const pay = o => `<details style="border-top:1px solid var(--line);padding:8px 0"><summary style="cursor:pointer"><b>${usd(o.total)}</b> ${o.paid_on ? `<span class="pill green">Paid ${day(o.paid_on)}</span>` : `<span class="pill amber">Approved, pays ${day(o.pay_on)}</span>`}</summary>
    <ul style="margin:6px 0;padding-left:20px">${(o.lines || []).map(l => `<li>${esc(l.label)}: <b>${usd(l.amount)}</b>${l.base != null && /commission/.test(l.label) ? ` <span class="mu">(${esc(p.terms.pct)}% of ${usd(l.base)})</span>` : ""}</li>`).join("")}</ul>
    <p class="mu" style="margin:0">Approved by ${esc(o.approved_by)}${o.note ? ` · ${esc(o.note)}` : ""}${boss && !o.paid_on ? ` · <a href="#" data-undo="${o.id}">Take the approval back</a>` : ""}</p></details>`;
  return `<section data-plan="${p.id}">${boss ? `<div class="rw" style="justify-content:space-between;margin:6px 0 10px"><h2 style="margin:0">${esc(p.person)}</h2><span class="rw"><button class="btn small" data-terms="${p.id}">✎ Terms</button><button class="btn small" data-addh="${p.id}">＋ Home</button><button class="btn small" data-extra="${p.id}">＋ Other bonus</button></span></div>` : ""}
    <div class="st"><div><b>${usd(p.owed)}</b><span>${boss ? "Ready to approve" : "Earned, waiting for approval"}</span></div><div><b>${usd(sum(coming))}</b><span>Approved, on the way</span></div><div><b>${usd(sum(paid))}</b><span>Paid so far</span></div><div><b>${usd(mtd)}</b><span>This month so far (counts when the month ends)</span></div></div>
    ${boss && !ready ? `<div class="ask"><b>${p.pays_from ? `Bonuses start paying ${day(p.pays_from)}.` : "Before the first payment: when was training finished?"}</b> The agreement says bonuses start paying once training is done; what was earned before then is still paid. <button class="btn small" data-terms="${p.id}">Set the date</button></div>` : ""}
    ${!boss && !ready ? `<div class="ask">Your bonuses add up now and start paying once your training period is marked complete${p.pays_from ? ` (${day(p.pays_from)})` : ""}.</div>` : ""}
    ${boss && need.length ? `<div class="ask"><b>${need.map(h => esc(h.home)).join(", ")}:</b> the new home bonus needs ${need.every(h => h.kind === "str") ? "the projected yearly rent" : "an amount"}. Tap ✎ Edit.</div>` : ""}
    ${boss ? `<div class="card"><h3>To approve</h3>${p.lines.length ? `<div class="tw"><table><tbody>${p.lines.map(l => `<tr><td>${esc(l.label)}${+l.done ? ` <span class="mu">(correction)</span>` : ""}${l.kind === "commission" ? `<div class="mu">${esc(p.terms.pct)}% of ${usd(l.base)} collected</div>` : ""}</td><td class="n"><b>${usd(l.owed)}</b></td></tr>`).join("")}<tr><td><b>Total</b></td><td class="n"><b>${usd(p.owed)}</b></td></tr></tbody></table></div>
      ${+p.owed > 0 && ready ? `<div class="rw" style="margin-top:10px"><label class="mu">Pay date <input type="date" data-pd value="" min="${today()}" style="font:inherit;padding:7px 9px;border:1px solid var(--line-2);border-radius:10px"></label><button class="btn primary small" data-ok="${p.id}" data-t="${esc(p.owed)}">✓ Approve ${usd(p.owed)}</button></div>` : ""}` : `<p class="mu" style="margin:0">Nothing is owed right now. Commission counts once its month has ended.</p>`}</div>` : ""}
    ${boss && wait.length ? `<div class="card"><h3>Is this home theirs?</h3><p class="mu" style="margin:0 0 6px">These count for nothing until you say yes. ${esc(p.person)} doesn't see them unless they asked for one.</p>${wait.map(h => `<div style="border-top:1px solid var(--line);padding:10px 0"><div class="rw" style="justify-content:space-between"><b>${esc(h.home)} <span class="mu">${esc(KIND[h.kind])}${h.go_live ? ` · live ${day(h.go_live)}` : " · live date not set"}</span>${h.asked ? ` <span class="pill amber">They asked</span>` : ""}</b><span class="rw"><button class="btn primary small" data-yes="${h.id}">Yes</button><button class="btn small" data-no="${h.id}">No</button></span></div><div class="mu">${esc(h.note || "")}${h.source ? ` Source: ${esc(h.source)}.` : ""}</div></div>`).join("")}</div>` : ""}
    <div class="card hm"><h3>${boss ? "Homes" : "Your homes"}</h3>${cr.length ? `<div class="tw"><table><thead><tr><th>Home</th><th>Live since</th><th>Projected yearly rent</th><th class="n">New home bonus</th><th class="n">Earned so far</th><th class="n">This month</th>${boss ? "<th></th>" : ""}</tr></thead><tbody>${cr.map(row).join("")}</tbody></table></div>` : `<p class="mu" style="margin:0">No homes yet.</p>`}
      ${!boss && (wait.length || no.length) ? `<p class="mu" style="margin:8px 0 0">You asked for: ${wait.concat(no).map(h => `${esc(h.home)} (${h.status === "no" ? "not approved" : "waiting for an answer"})`).join(", ")}</p>` : ""}
      ${boss ? "" : `<button class="btn small" data-askh style="margin-top:10px">＋ A home is missing</button>`}${boss && no.length ? `<p class="mu" style="margin:8px 0 0">Marked not theirs: ${no.map(h => `<a href="#" data-home="${h.id}">${esc(h.home)}</a>`).join(", ")}</p>` : ""}</div>
    ${boss && p.extras.length ? `<div class="card"><h3>Other bonuses</h3>${p.extras.map(e => `<div class="rw" style="justify-content:space-between;border-top:1px solid var(--line);padding:6px 0"><span>${esc(e.what)} <span class="mu">${esc(e.source)}</span></span><span><b>${usd(e.amount)}</b> <button class="btn small" data-xoff="${e.id}" aria-label="Take off">✕</button></span></div>`).join("")}</div>` : ""}
    <div class="card"><h3>Payments</h3>${p.payouts.length ? p.payouts.map(pay).join("") : `<p class="mu" style="margin:0">None yet.</p>`}</div>${howIt(p)}</section>`; }

function homeForm(p, h){ h = h || { kind:"str", status:"credited" }; const sug = h.proj_rent == null && h.suggest_rent != null;
  form(h.id ? h.home : "Add a home", `${inp("home", "Home (Track's code)", h.home)}<div class="two"><label>Type<select name="kind">${Object.keys(KIND).map(k => `<option value="${k}"${k === h.kind ? " selected" : ""}>${KIND[k]}</option>`).join("")}</select></label>
    <label>Theirs?<select name="status"><option value="credited"${h.status === "credited" ? " selected" : ""}>Yes</option><option value="waiting"${h.status === "waiting" ? " selected" : ""}>Not decided</option><option value="no"${h.status === "no" ? " selected" : ""}>No</option></select></label>
    ${inp("go_live", "Live since (lease: day the first rent came in)", h.go_live, "date")}${inp("left_on", "Left Moose on (blank = still here)", h.left_on, "date")}</div>
    ${inp("proj_rent", "Projected yearly rent (sets the new home bonus)", sug ? h.suggest_rent : h.proj_rent, "number", 'min="0" step="1"')}${sug ? `<p class="mu" style="margin:-4px 0 0">Suggested from comparable homes. Change it if you have a better number; saving uses it.</p>` : ""}
    ${inp("proj_source", "Where that number came from", sug ? h.suggest_source : h.proj_source)}
    ${inp("onetime", "New home bonus set by hand (blank = use the table; for a lease, the first month's fee)", h.onetime, "number", 'min="0" step="0.01"')}<label>Note (only you and the other approver see it)<textarea name="note" rows="2">${esc(h.note || "")}</textarea></label>`,
    async (g, b) => run("bonus_home_save", { p:{ id:h.id || null, plan_id:p.id, home:g("home"), kind:g("kind"), status:g("status"), go_live:g("go_live"), left_on:g("left_on"), proj_rent:g("proj_rent"), proj_source:g("proj_source"), onetime:g("onetime"), note:g("note") } }, b)); }

function termsForm(p, people){ const t = (p && p.terms) || { pct:5, tiers:[{ min:0, amount:200 }] };
  form(p ? `${p.person}: bonus terms` : "Set up a bonus plan", `${p ? "" : `<label>Person<select name="user">${people.map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join("")}</select></label>`}
    ${inp("source", "Where these terms come from (signed agreement, date)", p && p.source)}<div class="two">${inp("pays_from", "Training finished on (bonuses start paying)", p && p.pays_from, "date")}${inp("ended_on", "Last day (blank = still here)", p && p.ended_on, "date")}${inp("pct", "Monthly share of commission (%)", t.pct, "number", 'min="0" max="100" step="0.1"')}
    ${inp("second", "2nd home bonus $ (blank = none)", t.second_home, "number", 'min="0"')}${inp("secm", "2nd home: months after going live", t.second_home_months, "number", 'min="0"')}</div>
    <label>New home bonus table (one line each: yearly rent from = bonus)<textarea name="tiers" rows="6">${tiers({ terms:t }).map(x => `${x.min} = ${x.amount}`).join("\n")}</textarea></label><label>Note<textarea name="note" rows="3">${esc((p && p.note) || "")}</textarea></label>`,
    async (g, b) => { const T = g("tiers").split("\n").map(s => s.trim()).filter(Boolean).map(s => s.replace(/[$,]/g, "").split("=").map(x => parseFloat(x)));
      if(!T.length || T.some(x => x.length !== 2 || x.some(isNaN))){ await mmAlert("Write each line of the table like: 35000 = 300"); return false; }
      const terms = Object.assign({}, t, { pct:+g("pct"), tiers:T.map(([min, amount]) => ({ min, amount })) }); delete terms.second_home; delete terms.second_home_months;
      if(g("second")){ terms.second_home = +g("second"); terms.second_home_months = +g("secm") || 0; }
      return run("bonus_plan_save", { p:{ id:p ? p.id : null, user_id:p ? p.user_id : g("user"), name:p ? p.name : "Bonus plan", source:g("source"), pays_from:g("pays_from"), ended_on:g("ended_on"), note:g("note"), terms } }, b); }); }

window.bonusView = async function(v){ css(); V = v; if(!v.querySelector(".bon")) v.innerHTML = `<div class="page bon"><p class="muted">Loading…</p></div>`;
  const r = await sb.rpc("bonus_page"); if(!here() || !v.isConnected) return;
  if(r.error){ v.innerHTML = `<div class="page bon"><div class="card">${esc(err(r.error))}</div></div>`; return; }
  const j = r.data; if(!j){ location.replace("#/home"); return; }
  const boss = p => j.boss && p.user_id !== j.me;
  v.innerHTML = `<div class="page bon"><div class="hd"><h2>${j.boss ? "Bonuses" : "My bonus"}</h2><p>${j.boss ? "Approve what was earned; it then shows on Payroll to be paid. Each person sees only their own." : "What you've earned, what's on the way and what's been paid. Only you and the people who approve it see this."}</p></div>
    ${j.plans.map(p => planHtml(p, boss(p))).join("") || `<div class="card"><p class="mu" style="margin:0">No bonus plans yet.</p></div>`}${j.boss && (j.people || []).length ? `<button class="btn small" data-new>＋ Set up a bonus for someone else</button>` : ""}</div>`;
  const all = (s, f) => v.querySelectorAll(s).forEach(b => b.onclick = e => { e.preventDefault(); f(b, j.plans.find(p => String(p.id) === (b.closest("[data-plan]") || { dataset:{} }).dataset.plan)); }), again = ok => { if(ok) bonusView(v); };
  const hm = (p, id) => p.homes.find(h => String(h.id) === id);
  all("[data-new]", () => termsForm(null, j.people)); all("[data-terms]", (b, p) => termsForm(p)); all("[data-addh]", (b, p) => homeForm(p)); all("[data-home]", (b, p) => homeForm(p, hm(p, b.dataset.home)));
  all("[data-on]", async (b, p) => { if(!await mmConfirm(`Turn on ${p.person}'s bonus plan? ${p.person} will see Bonus under Staffing.`)) return; again(await run("bonus_plan_draft", { p_plan:p.id, p_draft:false }, b)); });
  all("[data-yes]", (b, p) => homeForm(p, Object.assign({}, hm(p, b.dataset.yes), { status:"credited" })));
  all("[data-no]", async (b, p) => { const h = hm(p, b.dataset.no); if(!await mmConfirm(`Mark ${h.home} as not ${p.person}'s? You can change it later.`)) return; again(await run("bonus_home_save", { p:Object.assign({}, h, { status:"no" }) }, b)); });
  all("[data-extra]", (b, p) => form("Other bonus", `${inp("what", "What is it for?", "")}${inp("amount", "Amount $ (a minus takes money back)", "", "number", 'step="0.01"')}${inp("source", "Who said so, and when", "")}`, async (g, x) => run("bonus_extra_save", { p_plan:p.id, p_what:g("what"), p_amount:parseFloat(g("amount")) || 0, p_source:g("source") }, x)));
  all("[data-xoff]", async b => { const w = await mmAsk("Why take this off?"); if(w) again(await run("bonus_extra_off", { p_id:+b.dataset.xoff, p_why:w }, b)); });
  all("[data-undo]", async b => { const w = await mmAsk("Why take the approval back?"); if(w) again(await run("bonus_payout_off", { p_id:+b.dataset.undo, p_why:w }, b)); });
  all("[data-ok]", async (b, p) => { const d = b.closest(".card").querySelector("[data-pd]").value; if(!d) return await mmAlert("Pick the pay date first.");
    if(!await mmConfirm(`Approve ${usd(p.owed)} for ${p.person}, paid with payroll on ${day(d)}?`)) return; again(await run("bonus_approve", { p_plan:p.id, p_total:+p.owed, p_pay_on:d, p_note:null }, b)); });
  all("[data-askh]", () => form("A home is missing", `${inp("home", "Which home?", "")}<label>How did you bring it in?<textarea name="note" rows="3"></textarea></label>`, async (g, x) => run("bonus_home_ask", { p_home:g("home"), p_note:g("note") }, x)));
};

/* Staffing > Payroll: accounting.js leaves a [data-bonuspay] spot; it stays empty for anyone who doesn't pay or approve bonuses */
window.bonusPay = async function(el){ const r = await sb.rpc("bonus_to_pay"); const L = (r && r.data) || []; if(!L.length || !el.isConnected) return; css();
  const line = o => `<tr><td><b>${esc(o.person)}</b><ul style="margin:4px 0;padding-left:18px">${(o.lines || []).map(l => `<li style="margin:3px 0"><b>${esc(l.label)}: ${usd(l.amount)}</b>${l.why ? `<div class="mu">${esc(l.why)}</div>` : ""}</li>`).join("")}</ul><div class="mu">Approved by ${esc(o.approved_by)}${o.note ? ` · ${esc(o.note)}` : ""}</div></td><td>${o.paid_on ? `<span class="pill green">Paid ${day(o.paid_on)}</span>` : `Pay on ${day(o.pay_on)}`}</td><td class="n"><b>${usd(o.total)}</b></td><td class="noprint">${o.paid_on || o.mine ? "" : `<button type="button" class="btn small" data-bp="${o.id}">✓ Mark paid</button>`}</td></tr>`;
  el.innerHTML = `<div class="card bon"><h3>Bonuses to pay</h3><p style="margin:0 0 4px"><b>What these are:</b> bonuses from the person's employment agreement, on top of regular pay. A <b>new home bonus</b> is paid once when a home they brought to Moose goes live. A <b>monthly share</b> is a percent of the management commission Moose collected on that home.</p><p style="margin:0 0 6px"><b>What to do:</b> add the total to that person's paycheck as bonus pay (taxes come out as usual), then press Mark paid. It isn't in the hours or the QuickBooks numbers on this page.</p><div class="tw"><table><tbody>${L.map(line).join("")}</tbody></table></div></div>`;
  el.querySelectorAll("[data-bp]").forEach(b => b.onclick = async e => { e.stopPropagation(); const o = L.find(x => String(x.id) === b.dataset.bp), d = await mmAsk(`Which day was ${o.person}'s ${usd(o.total)} paid? (year-month-day)`, today()); if(!d) return;
    if(!/^\d{4}-\d\d-\d\d$/.test(d.trim())) return await mmAlert("Write the day like 2027-01-08."); if(await run("bonus_paid", { p_id:o.id, p_day:d.trim() }, b)) bonusPay(el); }); };
})();
