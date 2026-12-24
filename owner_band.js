/* The "last talk with this owner" band on Owner Profiles + Property Profiles (2026-12-23, Jeff; Brandon's OK).
   Data = owner_talk_card().band or pp_owner_box().talk (hub_owner_talks.sql): {last, after}. Nothing private is stored here. */
(function(){
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const day = t => new Date(t).toLocaleDateString("en-CA", { timeZone:"America/Denver" }), now = () => day(Date.now());
  const diff = d => Math.round((Date.parse(d + "T12:00:00Z") - Date.parse(now() + "T12:00:00Z")) / 864e5), pl = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const fn = w => String(w || "").replace(/\([^)]*\)/g, " ").trim().split(/\s*,\s*/).filter(Boolean).map(x => x.split(/\s+/)[0]).filter((x, i, a) => a.indexOf(x) === i).slice(0, 2).join(" and ");
  function ago(at, only){ const n = Math.max(0, -diff(day(at))), m = Math.max(0, (Date.now() - Date.parse(at)) / 6e4);
    if(!only){ if(m < 2) return "just now"; if(m < 60) return pl(Math.round(m), "minute") + " ago"; if(n === 0 || m < 360) return pl(Math.round(m / 60), "hour") + " ago"; }
    return n === 0 ? "today" : n === 1 ? "yesterday" : n < 14 ? n + " days ago" : n < 60 ? Math.round(n / 7) + " weeks ago" : Math.round(n / 30.4) + " months ago"; }
  const when = d => { const n = diff(d); return n === 0 ? "today" : n === 1 ? "tomorrow" : new Date(d + "T12:00:00Z").toLocaleDateString("en-US", n > 1 && n < 7 ? { timeZone:"UTC", weekday:"long" } : { timeZone:"UTC", weekday:"short", month:"short", day:"numeric" }); };
  const VERB = { call:"talked with", text:"texted with", email:"emailed with", in_person:"met with", meeting:"met with", other:"talked with" };
  function line(e){ const w = fn(e.with) || "them", who = e.mine ? "You" : fn(e.who) || "Someone here", W = fn(e.with) || "They";
    return e.src === "assist" ? `${W} ${e.kind === "text" ? "texted" : e.kind === "email" ? "emailed" : "called"} the after-hours line ${ago(e.at)}`
      : e.src === "note" && e.kind === "other" ? `${who} left a note about ${w} ${ago(e.at, e.day)}` : `${who} ${VERB[e.kind] || "talked with"} ${w} ${ago(e.at, e.day)}`; }
  const cut = (t, n) => t.length <= n + 30 ? esc(t) : `<span class="obnS">${esc(t.slice(0, n).replace(/\s+\S*$/, ""))}&hellip; <button type="button" class="obnM">More</button></span><span hidden>${esc(t)}</span>`;
  const CSS = `.obn{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:4px 15px;align-items:center;background:#3c5f12;color:#fff;border-radius:18px;padding:16px 18px;margin:14px 0;font-family:inherit}
.obn.old{background:#fff;color:#1d2416;border:1px solid #e0dfd0}.obn .obnA{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:17px;background:#c8e68a;color:#27400c;align-self:start}
.obn .obnA.d{background:#cfe0f7;color:#23406f}.obn .obnA.n{background:#ddd6f3;color:#41326f}
.obn h3{margin:0;font-size:18px;font-weight:800;letter-spacing:-.015em;line-height:1.25;color:inherit}.obn p{margin:5px 0 0;font-size:15px;font-weight:600;line-height:1.45;overflow-wrap:anywhere;max-width:92ch}
.obn .obnN{display:inline-block;margin-top:9px;background:rgba(255,255,255,.17);border-radius:10px;padding:5px 12px;font-size:14px;font-weight:700}.obn.old .obnN{background:#eef5e0;color:#2f4710}
.obn .obnW{margin-top:10px;background:#fdf0d3;color:#7a4800;border-radius:11px;padding:8px 13px;font-weight:700;font-size:14.5px}
.obn .obnM{border:0;background:none;color:inherit;font:inherit;font-weight:800;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:0 2px}
.obn .obnB{align-self:center;min-height:46px;display:inline-flex;align-items:center;justify-content:center;text-align:center;border-radius:13px;padding:0 18px;font-weight:800;font-size:14.5px;background:#fff;color:#27400c;text-decoration:none;line-height:1.2}.obn .obnB:hover{background:#eef5e0}
.obn.old .obnB{background:#3c5f12;color:#fff}.obn.old .obnB:hover{background:#4f7a1c}
@media (max-width:760px){.obn{grid-template-columns:40px minmax(0,1fr);padding:15px;gap:4px 12px}.obn .obnA{width:40px;height:40px;font-size:15px}.obn h3{font-size:17px}.obn .obnB{grid-column:1/3;margin-top:12px;width:100%}}`;
  /* o: {key:"<owner>.<contact>", can:true = may write a talk down, me, or, asks:[{with,at,text}], to:"log" | "" } */
  window.ownerBand = function(b, o){ o = o || {}; if(!document.getElementById("obnCss")){ const s = document.createElement("style"); s.id = "obnCss"; s.textContent = CSS; document.head.append(s); }
    const e = (b || {}).last, a = (b || {}).after, or = o.or || "Jeff", btn = o.can && o.key ? `<a class="obnB" href="hub.html#/owner_talk/${esc(o.key)}/log" target="_top">${esc(o.label || "I just talked to them")}</a>` : "";
    const ask = (o.asks || []).slice(0, 2).map(x => `<div class="obnW">${esc(fn(x.with) || "They")} asked to hear from ${esc(or)} ${esc(ago(x.at))}${x.text ? ": " + cut(x.text, 180) : "."}</div>`).join("");
    if(!e) return btn || ask ? `<section class="obn old"><span class="obnA d" aria-hidden="true">?</span><div><h3>No talks with this owner on file yet</h3>${ask}</div>${btn}</section>` : "";
    const as = e.src === "assist", old = -diff(day(e.at)) > 14, who = e.mine ? o.me : fn(e.who), t = e.locked ? `Ask ${fn(e.who) || or} for the details before you bring it up.` : e.text || "";
    return `<section class="obn${old ? " old" : ""}"><span class="obnA${as ? " n" : e.mine || who === or ? "" : " d"}" aria-hidden="true">${as ? "&#9790;" : esc((who || "?").slice(0, 1).toUpperCase())}</span><div><h3>${esc(line(e))}</h3>${t ? `<p>${cut(t, 300)}</p>` : ""}
      ${e.next ? `<span class="obnN">Next: ${esc(e.next)}${e.next_due ? `, ${diff(e.next_due) < 0 ? "was due " : ""}${esc(when(e.next_due))}` : ""}</span>` : ""}
      ${a ? `<p>${esc(line(a))}${a.text ? ": &ldquo;" + cut(a.text, 180) + "&rdquo;" : "."}</p>` : ""}${ask}</div>${btn}</section>`; };
  window.ownerBandLine = e => e ? line(e) : "";
  document.addEventListener("click", ev => { const m = ev.target.closest && ev.target.closest(".obnM"); if(!m) return; ev.preventDefault(); ev.stopPropagation(); const s = m.closest(".obnS"); s.nextElementSibling.hidden = false; s.remove(); }, true);
})();
