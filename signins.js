/* Where people sign in (hub_signins.sql + signin_watch.py). Brandon 2026-11-04: "area warnings for our log in so we know where
   everyone is logging in at so we are safe". My settings ▸ "📍 Where people sign in", hub admins only (the database refuses everyone
   else, and nobody else gets the card). Place = DB-IP Lite city database on the office PC (approximate, city level).
   "That's them" can make the place normal for that person (extended team workers); "Not them" keeps a note and points to Lock out. */
(function(){
const e = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const when = d => new Date(d).toLocaleString("en-US", { timeZone:"America/Denver", weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit" });
const err = x => window.niceErr ? niceErr(x) : (x && x.message) || String(x);
const PILL = { outside_utah:["Outside Utah", "#9b1c1c"], new_device:["New device", "#7a4b00"], not_on_list:["Not on the hub list", "#9b1c1c"], away_from_home:["Away from home internet", "#9b1c1c"] };
function css(){
  if(document.getElementById("sincss")) return;
  const s = document.createElement("style"); s.id = "sincss";
  s.textContent = `.sinrow{border-top:1px solid var(--line-2,#e5e5e5);padding:9px 0;display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start}
    .sinrow .sw{flex:1;min-width:220px} .sinrow .sp{display:inline-block;color:#fff;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:600;margin:2px 4px 0 0}
    .sinrow .sg{background:#3c5f12} .sinrow .sx{background:#6b7280} .sinbtn{display:flex;gap:6px;flex-wrap:wrap}
    .sinbox{margin-top:8px;padding:10px;border:1px solid var(--line-2,#e5e5e5);border-radius:12px;width:100%;box-sizing:border-box}
    .sinbox input:not([type=checkbox]),.sinbox select{width:100%;max-width:100%;box-sizing:border-box}
    .sinbox label{display:flex;gap:6px;align-items:center;margin:4px 0;font-size:14px} .sinbox input[type=checkbox]{width:auto}
    .sintabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0} .sintabs button.on{background:#3c5f12;color:#fff}`;
  document.head.appendChild(s);
}
window.signinsCard = async function(box){
  if(!box || typeof ME === "undefined" || !ME || !ME.admin) return;   // ME is a `let` in hub.html, not on window
  css();
  let rows = [], places = [], people = [], homes = [], tab = "look", msg = "";
  const load = async () => {
    const [a, b, c, h] = await Promise.all([sb.rpc("hub_signins_list", { p_days:30 }), sb.rpc("hub_signin_places_list"), sb.rpc("hub_admin_people"), sb.rpc("hub_signin_homes_all")]);
    if(a.error){ box.innerHTML = `<div class="card"><b>📍 Where people sign in</b><p class="muted">Couldn't load: ${e(err(a.error))}</p></div>`; return false; }
    rows = a.data || []; places = b.data || []; homes = (h && h.data) || []; people = (c.data || []).filter(p => p.active !== false);
    return true;
  };
  const flags = x => { const w = (x.warn || []).slice();
    if(x.baseline && x.country && !(x.country === "US" && x.region === "Utah") && !x.normal) w.push("outside_utah");
    return [...new Set(w)]; };
  const needs = x => !x.review && flags(x).length > 0;
  const where = x => (x.region || x.country) ? `${x.region ? x.region + ", " : ""}${x.country}` : "";
  const row = x => { const f = flags(x);
    return `<div class="sinrow"><div class="sw"><b>${e(x.person || "Unknown")}</b> <span class="muted">· ${e(when(x.at))}</span><br>
      📍 ${e(x.place || "Place not known yet")} · ${e(x.device || "")} <span class="muted" style="font-size:12px">· ${e(x.ip || "")}</span><br>
      ${f.map(k => `<span class="sp" style="background:${PILL[k][1]}">${PILL[k][0]}</span>`).join("")}
      ${x.normal ? `<span class="sp sg">Normal place for them</span>` : ""}
      ${x.baseline && f.length ? `<span class="sp sx">Before warnings started</span>` : ""}
      ${x.review ? `<span class="sp ${x.review === "ok" ? "sg" : ""}" style="${x.review === "not_me" ? "background:#9b1c1c" : ""}">${x.review === "ok" ? "OK" : "Not them"} · ${e(x.review_by || "")}</span>` : ""}
      ${x.review_note ? `<span class="muted" style="font-size:13px">“${e(x.review_note)}”</span>` : ""}
      ${x.dm_at ? `<span class="muted" style="font-size:12px"> · DM'd ${e(when(x.dm_at))}</span>` : ""}</div>
      ${x.review ? "" : `<div class="sinbtn"><button class="btn" data-sok="${x.id}">That's them</button><button class="btn" data-sno="${x.id}">Not them</button></div>`}</div>`; };
  let form = null;   // { id, kind }
  const formHtml = x => form && form.id === x.id ? (form.kind === "ok"
      ? `<div class="sinbox">${x.user_id && x.country && !(x.country === "US" && x.region === "Utah") ? `
          <label><input type="checkbox" id="sinplace" checked> ${e(where(x))} is normal for ${e((x.person || "").split(" ")[0])} (no more “outside Utah” warnings from there)</label>
          <label><input type="checkbox" id="sinctry"> Anywhere in ${e(x.country)}</label>` : ""}
          <label class="field" style="display:block"><span>Note <span class="muted">(optional)</span></span><input id="sinnote" maxlength="300"></label>
          <button class="btn primary" data-ssave="ok">Save</button> <button class="btn" data-scancel>Cancel</button></div>`
      : `<div class="sinbox"><label class="field" style="display:block"><span>What do you know? <span class="muted">(kept with the sign-in)</span></span><input id="sinnote" maxlength="300" placeholder="Example: Dave says he was home in Heber"></label>
          <button class="btn primary" data-ssave="not_me">Save</button> <button class="btn" data-scancel>Cancel</button>
          <p class="muted" style="margin:6px 0 0;font-size:13px">To stop them: 🔐 Sign-in control (in My settings) ▸ Lock out. That signs them out of every device.</p></div>`) : "";
  const draw = () => {
    const list = tab === "look" ? rows.filter(needs) : rows;
    const n = rows.filter(needs).length;
    box.innerHTML = `<div class="card"><b>📍 Where people sign in</b><span class="muted"> ${n ? n + " to look at" : "nothing to look at"}</span>
      <p class="muted" style="margin:6px 0 0;font-size:13px">Every sign-in in the last 30 days, with about where it came from (DB-IP Lite city database on the office PC; a phone network can show a nearby big city). Warnings: outside Utah, a device that person hasn't used before, or (for people who marked a home internet) signing in outside Utah from somewhere other than home. Brandon and Kim get a Slack DM for each one. Everyone can mark their home internet in My settings ▸ 🏠 My home internet.</p>
      <div class="sintabs"><button class="btn ${tab === "look" ? "on" : ""}" data-stab="look">To look at (${n})</button><button class="btn ${tab === "all" ? "on" : ""}" data-stab="all">All sign-ins (${rows.length})</button><button class="btn ${tab === "places" ? "on" : ""}" data-stab="places">Normal places (${places.length})</button><button class="btn ${tab === "homes" ? "on" : ""}" data-stab="homes">Home internets (${homes.length})</button></div>
      ${msg ? `<p style="margin:4px 0;color:#3c5f12;font-weight:600">${e(msg)}</p>` : ""}
      ${tab === "homes" ? homesHtml() : tab === "places" ? placesHtml() : list.length ? list.map(x => row(x).replace(/<\/div>$/, formHtml(x) + "</div>")).join("") : `<p class="muted">Nothing here.</p>`}</div>`;
    wire();
  };
  const placesHtml = () => `${places.length ? places.map(p => `<div class="sinrow"><div class="sw"><b>${e(p.person)}</b> · ${e(p.region ? p.region + ", " : "anywhere in ")}${e(p.country)}
      <br><span class="muted" style="font-size:13px">${e(p.note || "")} · ${e(p.set_by)} ${e(when(p.set_at))}</span></div><div class="sinbtn"><button class="btn" data-soff="${p.id}">Remove</button></div></div>`).join("") : `<p class="muted">None yet.</p>`}
    <div class="sinbox"><b style="font-size:14px">Add a normal place</b> <span class="muted" style="font-size:13px">(e.g. an extended team worker before they first sign in)</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
        <label class="field" style="flex:2;min-width:160px;display:block"><span>Person</span><select id="spp"><option value="">Pick…</option>${people.map(p => `<option value="${e(p.id)}">${e(p.name)}</option>`).join("")}</select></label>
        <label class="field" style="width:110px;display:block"><span>Country</span><input id="spc" maxlength="2" placeholder="PH"></label>
        <label class="field" style="flex:1;min-width:140px;display:block"><span>State / region <span class="muted">(blank = whole country)</span></span><input id="spr" maxlength="80"></label></div>
      <label class="field" style="display:block"><span>Note</span><input id="spn" maxlength="300"></label>
      <button class="btn primary" id="spadd">Add</button></div>`;
  const homesHtml = () => homes.length ? homes.map(x => `<div class="sinrow"><div class="sw"><b>${e(x.person)}</b> · ${e(x.label || "Home")}
      <br><span class="muted" style="font-size:13px">${e(x.ip)}${x.place ? " · " + e(x.place) : ""} · marked ${e(when(x.set_at))}</span></div>
      <div class="sinbtn"><button class="btn" data-hoff="${x.id}">Remove</button></div></div>`).join("") : `<p class="muted">Nobody has marked a home internet yet.</p>`;
  const redo = async m => { msg = m || ""; form = null; if(await load()) draw(); };
  const wire = () => {
    box.querySelectorAll("[data-stab]").forEach(b => b.onclick = () => { tab = b.dataset.stab; form = null; msg = ""; draw(); });
    box.querySelectorAll("[data-sok]").forEach(b => b.onclick = () => { form = { id:+b.dataset.sok, kind:"ok" }; draw(); });
    box.querySelectorAll("[data-sno]").forEach(b => b.onclick = () => { form = { id:+b.dataset.sno, kind:"not_me" }; draw(); });
    box.querySelectorAll("[data-scancel]").forEach(b => b.onclick = () => { form = null; draw(); });
    box.querySelectorAll("[data-ssave]").forEach(b => b.onclick = async () => { const pl = box.querySelector("#sinplace"), ct = box.querySelector("#sinctry");
      b.disabled = true;
      const r = await sb.rpc("hub_signin_review", { p_id:form.id, p_review:b.dataset.ssave, p_note:(box.querySelector("#sinnote") || {}).value || null,
        p_place_ok:!!(pl && pl.checked), p_whole_country:!!(ct && ct.checked) });
      if(r.error){ b.disabled = false; return alert("Couldn't save: " + err(r.error)); }
      if(b.dataset.ssave === "not_me"){ const c = document.getElementById("acccard"); if(c){ c.open = true; c.scrollIntoView({ behavior:"smooth" }); } }
      redo(r.data); });
    box.querySelectorAll("[data-soff]").forEach(b => b.onclick = async () => { if(!confirm("Remove this normal place? Sign-ins from there will warn again.")) return;
      const r = await sb.rpc("hub_signin_place_set", { p_user:null, p_country:null, p_region:null, p_note:null, p_off_id:+b.dataset.soff });
      if(r.error) return alert("Couldn't remove: " + err(r.error)); redo(r.data); });
    box.querySelectorAll("[data-hoff]").forEach(b => b.onclick = async () => { if(!(await mmConfirm("Remove this home internet? Sign-ins from it outside Utah will warn again."))) return;
      const r = await sb.rpc("hub_signin_home_off", { p_id:+b.dataset.hoff }); if(r.error) return mmAlert("Couldn't remove: " + err(r.error)); redo("Removed."); });
    const add = box.querySelector("#spadd");
    if(add) add.onclick = async () => { const r = await sb.rpc("hub_signin_place_set", { p_user:box.querySelector("#spp").value || null,
        p_country:box.querySelector("#spc").value, p_region:box.querySelector("#spr").value, p_note:box.querySelector("#spn").value });
      if(r.error) return alert("Couldn't add: " + err(r.error)); redo(r.data); };
  };
  if(await load()) draw();
};
/* 🏠 My home internet (everyone, Brandon 2026-11-30): mark the internet you're on as home. Signing in outside Utah from any other
   internet then alerts Brandon + Kim (signin_watch.py away_from_home). The address comes from the request itself (hub_req_ip). */
window.homeNetCard = async function(box){
  if(!box) return; css();
  const draw = (d, msg) => {
    if(!d){ box.innerHTML = ""; return; }
    box.innerHTML = `<div class="card"><b>🏠 My home internets</b>
      <p class="muted" style="margin:6px 0;font-size:13px">If you work from home, mark your home internet here. Work from more than one home? Open this page at each one and mark it there too (up to 5, give each a name like \"Park City\" or \"St. George\"). Then if you sign in outside Utah from somewhere you haven't marked, Brandon and Kim get a heads-up, so a stranger using your sign-in gets noticed fast. Your internet address right now: <b>${e(d.ip || "unknown")}</b>${d.here_is_home ? " (marked ✓)" : " (not marked yet)"}.</p>
      ${(d.homes || []).map(h => `<div class="sinrow"><div class="sw">${e(h.label || "Home")} <span class="muted" style="font-size:13px">· ${e(h.ip)} · marked ${e(when(h.set_at))}</span></div><div class="sinbtn"><button class="btn" data-hnoff="${h.id}">Remove</button></div></div>`).join("")}
      ${d.here_is_home ? `<p class="muted" style="margin:6px 0 0;font-size:12px">At another one of your homes? Open My settings there and mark that internet too.</p>` : `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-top:6px"><label class="field" style="flex:1;min-width:160px;display:block"><span>Name <span class="muted">(optional)</span></span><input id="hnlab" maxlength="60" placeholder="${(d.homes || []).length ? "e.g. St. George" : "Home"}"></label><button class="btn primary" id="hnadd">${(d.homes || []).length ? "Add this internet as another home" : "Mark this internet as my home"}</button></div>
      <p class="muted" style="margin:6px 0 0;font-size:12px">Only mark it when you're at home on your own Wi-Fi, not at the office, a coffee shop or on phone data. Home internet addresses sometimes change; if you get asked about a sign-in that was you, just mark the new one.</p>`}
      ${msg ? `<p style="margin:4px 0;color:#3c5f12;font-weight:600">${e(msg)}</p>` : ""}</div>`;
    const a = box.querySelector("#hnadd");
    if(a) a.onclick = async () => { a.disabled = true; const r = await sb.rpc("hub_signin_home_add", { p_label:(box.querySelector("#hnlab") || {}).value || null });
      if(r.error){ a.disabled = false; return mmAlert("Couldn't save: " + err(r.error)); } draw(r.data, "Saved ✓"); };
    box.querySelectorAll("[data-hnoff]").forEach(b => b.onclick = async () => { if(!(await mmConfirm("Remove this home internet?"))) return;
      const r = await sb.rpc("hub_signin_home_off", { p_id:+b.dataset.hnoff }); if(r.error) return mmAlert("Couldn't remove: " + err(r.error)); draw(r.data, "Removed."); });
  };
  try{ const r = await sb.rpc("hub_signin_home_mine"); if(!box.isConnected) return; draw(r.error ? null : r.data); }catch(x){ box.innerHTML = ""; }
};
})();
