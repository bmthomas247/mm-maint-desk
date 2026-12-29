/* meetings.js (Brandon 2026-10-29): Meetings ▸ Owner Relations (Tue) · Business Development (Wed) · Key Data (every other Wed)
   · Beyond Pricing (Thu) · Managers (Thu). Monday maintenance stays in desk.html (?meet=1).
   Loaded by hub.html; uses its sb / $ / esc. Agenda = meeting_agenda(<key>) (hub_meetings.sql): questions, ideas and tasks built
   from hub data, each section checked against the person's own access in Supabase. Notes/tasks save through meeting_note /
   meeting_task_add / meeting_task_set (append-only notes, tasks never deleted). Routes: #/meet_or · #/meet_bd · #/meet_kd · #/meet_beyond · #/meet_mgr */
(function(){
const MEET = {
  meet_or:     { name:"Owner Relations", dow:2, who:"Jeff and the admins" },
  meet_bd:     { name:"Business Development", dow:3, who:"Jeff and the admins" },
  meet_kd:     { name:"Key Data", dow:3, every:14, anchor:"2026-11-04", who:"Call with Cathy at Key Data", when:"10:15–10:45 am Mountain (11:15 Central), per Key Data's calendar invite" },
  meet_beyond: { name:"Beyond Pricing", dow:4, who:"Weekly call with Kolleen at Beyond", when:"2:30–3:30 pm Mountain (3:30 Central), per Beyond's calendar invite (moved from 3:15)" },
  meet_mgr:    { name:"Managers", dow:4, who:"Weekly managers meeting" },
  // monthly (Brandon 2026-10-29; hub_meetings_monthly.sql): nth weekday of the month
  meet_fd:      { name:"Office Staff Monthly", dow:4, nth:1, anchor:"2027-01-07", who:"Front desk, office and managers" },
  meet_track:   { name:"Track Business Review", dow:2, nth:2, until:"2027-12-31", who:"Monthly review with Sohl Chun at Track" },
  meet_trackmk: { name:"Track Digital Marketing", dow:2, nth:3, who:"Monthly review with Marcus Fields at Track" }
};
const MCSS = `.mtg .mplus{font-size:20px;line-height:1;min-width:38px;padding:0 10px;font-weight:800}
.mpsur.cov{opacity:.62}.mrc{display:inline-flex;gap:4px;align-items:center;flex:0 0 auto}.mrc .btn{padding:1px 8px;font-size:12px;min-height:0}
.mpsur.mrow2>i{width:30px;height:30px;font-size:14px;font-weight:800}.mpsur.mrow2{padding:7px 8px}.mrow2 small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mprice{font-weight:800;color:#24452c;margin-left:4px}.mhl{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0 2px}
.mhp{font-size:11.5px;font-weight:700;padding:2px 7px;border-radius:7px;background:#eef0ea;color:#555;white-space:nowrap}
.mhp.oh{background:#fde7c9;color:#9a4a00}.mhp.sh{background:#dceafb;color:#1d4f91}.mhp.pc{background:#fde8e6;color:#b42318}.mhp.old{background:#f1f2ee;color:#888;font-weight:600}
.msale{display:grid;grid-template-columns:1fr 1fr;gap:6px}.msale label,.msale1{display:grid;gap:3px;font-size:12.5px;color:var(--muted)}.msale1{margin-top:6px}.msale input:where(:not([type=checkbox],[type=radio])),.msale1 input:where(:not([type=checkbox],[type=radio])){width:100%}
.mtg .mpsul{padding:6px 8px}.mpsur{display:flex;gap:12px;align-items:center;padding:9px 8px;border-radius:10px;cursor:pointer}
.mpsur+.mpsur{border-top:1px solid var(--line)}.mpsur:hover,.mpsur:focus{background:#f6f7f2;outline:none}
.mpsur>i{font-style:normal;width:38px;height:38px;border-radius:9px;display:grid;place-items:center;font-size:18px;flex:0 0 auto;color:#fff}
.mpsum{flex:1;min-width:0}.mpsut{display:flex;justify-content:space-between;gap:10px;align-items:baseline;font-size:14px}.mpsut>span{min-width:0}
.mpsub{height:8px;border-radius:9px;background:#e7e8e2;overflow:hidden;margin:5px 0 3px}.mpsub i{display:block;height:100%;border-radius:9px}
.mpsum small{font-size:12px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mtg .mpsul{display:grid;grid-template-columns:repeat(auto-fill,minmax(460px,1fr));column-gap:18px}.mtg .mpsul .mpsur+.mpsur{border-top:0}.mtg .mpsul .mpsur{border-bottom:1px solid var(--line)}
.mown{display:block;font-size:13px;color:var(--ink-2,#444);font-weight:600;margin-top:-2px}
.mbwj{border-top:1px solid var(--line);padding:8px 0}.mbwj:first-of-type{border-top:0;padding-top:0}.mbwj .mt2{font-size:13.5px;margin-bottom:4px}
.mbwh{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 8px;background:#f6f7f2;border-radius:8px;margin:4px 0;font-size:13.5px}.mbwh small{display:block;color:var(--muted);font-size:12px}
.mbwc{display:grid;gap:6px;padding:8px;border:1px dashed var(--line);border-radius:8px;margin:4px 0 8px}.mbwc select,.mbwc input{width:auto}
.mbwf{display:grid;gap:8px}.mbwf label{display:grid;gap:3px;font-size:12.5px;color:var(--muted)}.mbwf input,.mbwf select{width:auto}.mbwf #bwh,.mbwf #bwt{width:100%}.mbwf textarea{min-height:80px}
.page.mtg{max-width:1800px;padding:20px 28px}
.mtg .mtiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:4px 0 8px}.mtg .mtiles.two{grid-template-columns:1fr 1fr}
.mtg .mtile{background:var(--card,#fff);border:1px solid var(--line);border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:flex-start;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.mtg .mtile b{display:block;font-size:22px;line-height:1.1} .mtg .mtile span{font-size:12.5px;color:var(--muted)} .mtg .mtile em{color:#b42318;font-style:normal;font-weight:700}
.mtg .mtile i{font-style:normal;width:26px;height:26px;border-radius:7px;display:grid;place-items:center;background:#eef3e6;color:#3c5f12;font-size:13px}
.mtg .mtile.g b{color:#3c5f12} .mtg .mtile.r b{color:#b42318}
.mtg .mbar{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;margin:12px 0 4px}
.mtg .mbar #mq{max-width:240px;width:100%}
.mtg .mfts,.mpanel .mfts{display:inline-flex;gap:2px;background:var(--bg-2,#eef0ea);border-radius:10px;padding:3px;flex-wrap:wrap}
.mft{border:0;background:transparent;padding:5px 10px;border-radius:8px;font:inherit;font-size:13px;color:var(--ink-2,#444);cursor:pointer}
.mft span{color:var(--muted);font-size:12px} .mft.on{background:var(--card,#fff);box-shadow:0 1px 2px rgba(0,0,0,.1);color:var(--ink,#111);font-weight:700}
.mtg .mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.mtg .mcardx{background:var(--card,#fff);border:1px solid var(--line);border-radius:14px;padding:13px 14px;display:flex;flex-direction:column;gap:6px;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,.04);transition:box-shadow .15s}
.mtg .mcardx:hover,.mtg .mcardx:focus{box-shadow:0 4px 14px rgba(0,0,0,.09);outline:none} .mtg .mcardx.cov{opacity:.72}
.mtop{display:flex;gap:6px;flex-wrap:wrap}
.mpill{font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:7px;background:#f1f2ee;color:#555}
.mpill.ok{background:#e7f4e1;color:#2f6b1d} .mpill.wait{background:#fdf1dc;color:#8a5a00} .mpill.todo{background:#eef0f5;color:#3d4a66} .mpill.bad{background:#fde8e6;color:#b42318}
.mtg .mtt{font-size:15px;line-height:1.3} .mtg .mdesc{margin:0;font-size:13px;color:var(--muted);line-height:1.4;min-height:2.8em}
.mtg .mnums{display:grid;grid-template-columns:1fr 1fr;gap:6px} .mtg .mnums b{display:block;font-size:16px} .mtg .mnums span{font-size:12px;color:var(--muted)}
.mtg .mdiv{border-top:1px dashed var(--line);margin:2px 0}
.mtg .mnext{font-size:12.5px;color:var(--ink-2,#333)} .mtg .mnext small,.msig small{display:block;font-size:11.5px;color:var(--muted)}
.macts{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px} .mtg .mcardx .macts{margin-top:auto}
.mtg .mcardx .macts .btn:first-child{flex:1}
.mred{color:#b42318;font-weight:700} .mamb{color:#8a5a00;font-weight:700}
.mfiles{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.mfile{display:inline-flex;align-items:center;gap:6px;background:#eef3e6;border-radius:8px;padding:4px 8px;font-size:13px}.mfile a{color:#24452c;font-weight:700;text-decoration:none}.mfile small{color:var(--muted)}.mfile button{border:0;background:none;cursor:pointer;color:#b42318;padding:0 2px}
.tk .tked{flex:0 0 auto;padding:2px 8px}
.tk[data-trow]{cursor:pointer}.tk[data-trow]:hover .tx{text-decoration:underline}
.mtd .tdq{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;font-size:13px}.mtd .tdq button{border:1px solid var(--line);background:#f3f6ee;border-radius:999px;padding:4px 11px;font-size:12.5px;cursor:pointer}
.mtd .tdsch{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.mtd .tdbox{display:grid;gap:8px;margin-top:8px;padding:10px;border:1px solid var(--line);border-radius:12px;background:#fafcf6}
.mtdov{position:fixed;inset:0;background:rgba(15,25,15,.4);z-index:950;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:40px 12px}
.mtd{background:var(--card,#fff);border-radius:16px;width:min(560px,100%);padding:16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.25);display:grid;gap:10px}
.mtd h3{margin:0;font-size:17px}.mtd label{display:grid;gap:4px;font-size:13px;font-weight:700}.mtd .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mtd textarea,.mtd select,.mtd input:where(:not([type=checkbox],[type=radio])){width:100%;box-sizing:border-box}.mtd textarea{min-height:60px}.mtd .sec{border-top:1px solid var(--line);padding-top:10px}.mtd .sec b{font-size:14px}.mtd .tn{font-size:13.5px;margin:6px 0;border-left:3px solid #7ea04a;padding-left:8px;white-space:pre-wrap}
@media (max-width:560px){.mtd .row2{grid-template-columns:1fr}}
.mpov{position:fixed;inset:0;background:rgba(15,25,15,.35);z-index:900;display:flex;justify-content:flex-end}
.mpanel{background:var(--bg,#f7f8f4);width:min(560px,100%);height:100%;overflow:auto;box-shadow:-8px 0 30px rgba(0,0,0,.18);display:flex;flex-direction:column}
.mph{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;padding:16px 18px 10px;background:var(--card,#fff);border-bottom:1px solid var(--line)}
.mph h3{margin:6px 0 2px;font-size:18px}
.mptabs{display:flex;gap:4px;padding:8px 18px;background:var(--card,#fff);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:1}
.mptabs button{border:0;background:transparent;padding:6px 12px;border-radius:8px;font:inherit;font-size:13.5px;cursor:pointer;color:var(--ink-2,#444)}
.mptabs button span{background:#eef0ea;border-radius:6px;padding:0 6px;font-size:12px;margin-left:3px} .mptabs button.on{background:#eef3e6;color:#24452c;font-weight:700}
.mpb{padding:14px 18px 30px;display:grid;gap:12px;align-content:start}
.mpb .mlines{margin:0;padding-left:18px;font-size:13.5px} .mpb .mlines li{margin:3px 0} .mpb .msrc{font-size:12px;color:var(--muted);margin:0}
.msig{display:flex;gap:10px;background:#eef3e6;border-radius:12px;padding:11px 13px;font-size:14px;font-weight:600;color:#24452c} .msig i{font-style:normal;width:26px;height:26px;border-radius:8px;background:#fff;display:grid;place-items:center;flex:0 0 auto}
.msig.red{background:#fde8e6;color:#8a1c12}
.mbox{background:var(--card,#fff);border:1px solid var(--line);border-radius:12px;padding:12px 13px} .mbox>b{display:block;font-size:13.5px;margin-bottom:6px}
.mbox textarea{width:100%;min-height:60px;font-size:14px}
.msug{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line);font-size:13.5px} .msug:first-of-type{border-top:0}
.mpanel .mtask{display:flex;gap:6px;flex-wrap:wrap} .mpanel .mtask input{flex:1;min-width:150px;width:auto} .mpanel .mtask select,.mpanel .mtask input[type=date]{width:auto;flex:0 0 auto}
.mpanel .tk{display:flex;gap:10px;align-items:flex-start;padding:9px 11px;background:var(--card,#fff);border:1px solid var(--line);border-radius:10px;margin-bottom:6px;font-size:14px}
.mpanel .tk input[type=checkbox]{width:20px;height:20px;flex:0 0 auto} .mpanel .tk small{display:block;color:var(--muted);font-size:12px} .mpanel .tk.done .tx{text-decoration:line-through;color:var(--muted)}
.mact{position:relative;padding-left:4px} .maci{display:flex;gap:10px;padding:8px 0;font-size:13.5px;position:relative}
.maci>i{font-style:normal;width:24px;height:24px;border-radius:50%;background:#eef3e6;display:grid;place-items:center;font-size:12px;flex:0 0 auto;z-index:1}
.maci:not(:last-child)::before{content:"";position:absolute;left:11px;top:30px;bottom:-6px;border-left:1px solid var(--line)}
.mab{color:var(--ink-2,#444);white-space:pre-wrap;margin-top:2px}
.mpanel .mfeed{margin:4px 0 8px;border-left:3px solid #7ea04a;padding:2px 0 2px 10px;display:grid;gap:6px;font-size:13.5px}.mpanel .mfeed .mfn div{white-space:pre-wrap}
@media (max-width:760px){ .mtg .mtiles{grid-template-columns:1fr 1fr} .mpanel{width:100%} }
@media print{ .mpov,.mbar,.macts{display:none!important} .mtg .mcardx{break-inside:avoid;box-shadow:none} }
.mtg .mfeed{margin:8px 0;border-left:3px solid #7ea04a;padding:2px 0 2px 10px;display:grid;gap:6px;font-size:13.5px}.mtg .mfeed .mfn div{white-space:pre-wrap}

.mtg .mhead{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;justify-content:space-between;margin:0 0 12px}
.mtg .mhead h2{margin:0;font-size:22px} .mtg .mhead p{margin:4px 0 0}
.mtg .mtools{display:flex;gap:8px;flex-wrap:wrap;align-items:center} .mtg .mtools input,.mtg .mtools select{width:auto}
.mtg .mprog{height:5px;border-radius:9px;background:var(--line);margin-top:6px;overflow:hidden} .mtg .mprog i{display:block;height:100%;background:var(--moose,#2f5d3a)}
.mtg h3.mg{margin:18px 0 8px;font-size:15px} .mtg h3.mg .muted{font-weight:400}
.mtg .mi{margin-bottom:9px;padding:12px 14px} .mtg .mi.cov{opacity:.75}
.mtg .mi .mt{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline} .mtg .mi .mt b{font-size:15px}
.mtg .mi ul{margin:6px 0 0;padding-left:18px;font-size:13.5px;color:var(--ink-2)} .mtg .mi li{margin:2px 0}
.mtg .mask{margin:7px 0 0;font-size:14px;font-weight:700;color:var(--moose-ink,#24452c)}
.mtg .msrc{font-size:12px;color:var(--muted);margin:5px 0 0}
.mtg .mprev{margin:6px 0 0;border-left:2px solid var(--line);padding-left:8px;font-size:13px;color:var(--ink-2)}
.mtg .mrow{display:flex;gap:6px;margin-top:8px;align-items:flex-start} .mtg .mrow textarea{flex:1;min-height:44px;font-size:14px} .mtg .mrow select{max-width:150px;font-size:13px}
.mtg .mtask{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px} .mtg .mtask input{flex:1;min-width:140px;width:auto} .mtg .mtask input[type=date]{flex:0 0 auto}
.mtg .tk{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line);font-size:14px} .mtg .tk:last-child{border-bottom:0}
.mtg .tk input[type=checkbox]{width:20px;height:20px;margin-top:1px;flex:0 0 auto} .mtg .tk.done span.tx{text-decoration:line-through;color:var(--muted)}
.mtg .tk small{display:block;color:var(--muted);font-size:12px}
.mjoin{flex:none;background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.35);color:#fff;text-decoration:none;white-space:nowrap} a.mjoin{background:#fff;color:var(--forest,#1d3b2a);font-weight:800}
@media print{ .rail,.topbar,.ubar,.mtools,.mrow,.mtask,.btn,#pennybtn{display:none!important} .mtg .mi{break-inside:avoid;box-shadow:none} }`;
let cssDone = false;
const css = () => { if(cssDone) return; cssDone = true; const s = document.createElement("style"); s.textContent = MCSS; document.head.appendChild(s); };
const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const fmt = s => s ? new Date(s + "T12:00").toLocaleDateString(undefined, { weekday:"short", month:"short", day:"numeric" }) : "";
const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
/* next meeting on or after today (Key Data: every 14 days from the anchor Wednesday) */
function nextDay(m){
  const d = new Date(); d.setHours(12, 0, 0, 0);
  if(m.nth){ if(m.anchor && ymd(d) < m.anchor) return m.anchor;   // monthly: nth weekday of this month, or next month once it has passed
    for(let k = 0; k < 14; k++){ const f = new Date(d.getFullYear(), d.getMonth() + k, 1, 12); f.setDate(1 + (m.dow - f.getDay() + 7) % 7 + (m.nth - 1) * 7);
      if(f.getMonth() === (d.getMonth() + k) % 12 && ymd(f) >= ymd(d)) return ymd(f); } }
  if(m.every){ const a = new Date(m.anchor + "T12:00"); const n = Math.round((d - a) / 864e5);
    const add = n <= 0 ? -n : (m.every - n % m.every) % m.every; d.setDate(d.getDate() + add); return ymd(d); }
  d.setDate(d.getDate() + (m.dow - d.getDay() + 7) % 7); return ymd(d);
}
const ST = { day:{}, data:{}, people:null, drafts:{}, sched:{} };
async function people(){
  if(ST.people) return ST.people; ST.people = [];
  try { const r = await sb.rpc("hub_staff_directory"); ST.people = (r.data || []).map(x => x.name).filter(Boolean).sort(); } catch(e){}
  return ST.people;
}
async function load(v, key){
  const r = await sb.rpc("meeting_agenda", { p_meet:key });
  if(r.error || !r.data){ v.innerHTML = `<div class="page"><div class="card"><p class="muted">Couldn't load the agenda${r.error ? ": " + esc(r.error.message) : ""}.</p></div></div>`; return null; }
  try { const t = await sb.rpc("meeting_topics", { p_meet:key });
    (t.data || []).forEach(x => (r.data.items = r.data.items || []).push({ grp:x.grp || "Added topics", key:"own:" + x.id, title:x.title, lines:x.note ? [x.note] : [],
      src:"Added by " + (x.by || "someone") + ", " + new Date(x.at).toLocaleDateString(undefined, { month:"short", day:"numeric" }), own:x.id })); } catch(e){}
  try { const x = await sb.rpc("meeting_extras", { p_meet:key }); r.data.ex = (x && x.data) || {}; } catch(e){ r.data.ex = {}; }   // hub_meeting_task_edit.sql
  if(key === "meet_or"){ try { const s = await sb.rpc("meeting_or_state", { p_meet:key, p_day:ST.day[key] }); r.data.or = s && !s.error && s.data ? Object.assign(s.data, { _day:ST.day[key] }) : { _day:ST.day[key] }; } catch(e){ r.data.or = { _day:ST.day[key] }; } }   // hub_meeting_prep.sql (Jeff 2026-11-16)
  if(key === "meet_or"){ r.data.lic = await licLoad(); if(r.data.lic && r.data.lic.today.length) (r.data.items = r.data.items || []).push(licItem(r.data.lic)); }   // Licensing heads-up (Jeff 2026-11-24)
  ST.data[key] = r.data; return r.data;
}
window.meetView = async function(v, key){
  css(); if(!MEET[key]) return;
  v.innerHTML = `<div class="page mtg"><p class="muted">Building the agenda…</p></div>`;
  // day + time set on Calendar ▸ Meetings (hub_calendar.sql, hub_meeting_sched_day.sql) win over the defaults here
  const sc = await sb.from("hub_meeting_sched").select("dow,every,nth,anchor,until,start_time,minutes,source").eq("meet", key).maybeSingle();
  if(sc && sc.data){ ST.sched[key] = sc.data; const s = sc.data;
    MEET[key] = Object.assign({}, MEET[key], { dow:s.dow, nth:s.nth || undefined, anchor:s.anchor || undefined, until:s.until || undefined, every:s.anchor && !s.nth ? s.every : (s.every === 14 ? 14 : undefined) }); }
  const m = MEET[key];
  if(!ST.day[key]){ ST.day[key] = nextDay(m);   // a single moved or skipped meeting (hub_meeting_moves.sql) wins
    try { const nx = await sb.rpc("meeting_next", { p_meet:key }); if(nx && nx.data && nx.data.day){ ST.day[key] = nx.data.day; ST.next = ST.next || {}; ST.next[key] = nx.data; } } catch(e){} }
  const [data, ppl] = await Promise.all([load(v, key), people()]);
  if(!data) return; render(v, key, data, ppl);
};
/* Monday maintenance (desk.html in a frame, Brandon 2026-10-29): Join button in the green banner next to the page name.
   Link + admin flag from meeting_link() (hub_meetings_monday.sql); hub.html route() removes .mjoin when the page changes. */
window.meetJoin = async function(key){
  css(); const r = await sb.rpc("meeting_link", { p_meet:key });
  if(r.error || !r.data || current() !== key) return;
  const L = r.data.link, put = html => [$("#utl"), $("#ttl")].forEach(t => { if(t) t.insertAdjacentHTML("afterend", html); });
  if(r.data.admin) put(`<button class="btn small mjoin mjset">${L ? "Change link" : "+ Join link"}</button>`);   // afterend: put this first so Join lands next to the title
  if(L) put(`<a class="btn small mjoin" href="${esc(L.url)}" target="_blank" rel="noopener">▶ Join${L.label ? " " + esc(L.label) : ""}</a>`);
  document.querySelectorAll(".mjset").forEach(b => b.onclick = async () => {
    const u = await mmAsk("Paste the meeting's join link (https://…). Only people who can open this meeting will see it.", ""); if(!u) return;
    const w = await sb.rpc("meeting_link_set", { p_meet:key, p_url:u.trim(), p_label:/meet\.google/.test(u) ? "Google Meet" : /zoom\.us/.test(u) ? "Zoom" : "" });
    if(w.error) return await mmAlert("Couldn't save: " + w.error.message);
    document.querySelectorAll(".mjoin").forEach(x => x.remove()); meetJoin(key); });
};
const t12 = t => { const [h, mi] = t.split(":").map(Number); return (h % 12 || 12) + (mi ? ":" + String(mi).padStart(2, "0") : "") + (h < 12 ? " am" : " pm"); };
function schedWhen(key){ const s0 = ST.sched[key], nx = ST.next && ST.next[key];
  const s = nx && nx.day === ST.day[key] && nx.moved_from && nx.start ? Object.assign({}, s0, { start_time:nx.start, minutes:nx.minutes, source:"moved from " + fmt(nx.moved_from) + (nx.note ? ": " + nx.note : "") }) : s0;
  if(!s || !s.start_time) return {};
  const st = s.start_time.slice(0, 5), x = st.split(":").map(Number), e = s.minutes ? x[0] * 60 + x[1] + s.minutes : null;
  return { when: t12(st) + (e != null ? "–" + t12(String(Math.floor(e / 60) % 24).padStart(2, "0") + ":" + String(e % 60).padStart(2, "0")) : "") + " Mountain" + (s.source ? " (" + s.source + ")" : "") }; }
/* Upload a recording / transcript / notes (Brandon 2026-11-09, "Yes, add it" to every meeting). Files -> private bucket meeting-files/<meet>/<day>/,
   a row in hub_meeting_uploads (hub_meeting_uploads.sql), the TEXT read by Edge Function meet-notes-read, which suggests notes per item + asks questions.
   Suggestions only fill the note boxes (drafts); a person presses Save. Recordings are kept but not turned into words. */
const UP = { last: null, busy: false };
const upLib = src => new Promise((ok, no) => { const e = document.createElement("script"); e.src = src; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
async function upText(f){ const n = (f.name || "").toLowerCase();
  if(/\.(txt|vtt|srt|md|csv|log|json)$/.test(n) || /^text\//.test(f.type)){ const t = await f.text(); return /\.(vtt|srt)$/.test(n) ? t.replace(/^WEBVTT.*$/m, "").replace(/^\d+\s*$/gm, "").replace(/^[\d:.,]+ --> [\d:.,]+.*$/gm, "").replace(/\n{2,}/g, "\n") : t; }
  if(/\.docx$/.test(n)){ if(!window.mammoth) await upLib("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js"); return (await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value || ""; }
  if(/\.pdf$/.test(n)){ if(!window.pdfjsLib) await upLib("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const doc = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise; const out = [];
    for(let i = 1; i <= Math.min(doc.numPages, 80); i++){ const c = await (await doc.getPage(i)).getTextContent(); out.push(c.items.map(x => x.str).join(" ")); } return out.join("\n"); }
  return ""; }
const upKind = f => /^(audio|video)\//.test(f.type) || /\.(m4a|mp3|mp4|wav|webm|mov|ogg|aac)$/i.test(f.name) ? "recording" : "text";
function upClose(){ const o = document.getElementById("mupov"); if(o) o.remove(); }
function upOpen(v, key, day, items, redraw){
  upClose(); const o = document.createElement("div"); o.id = "mupov";
  o.style.cssText = "position:fixed;inset:0;z-index:60;background:rgba(8,14,17,.5);overflow:auto;padding:24px 12px";
  o.innerHTML = `<div class="card" style="max-width:760px;margin:0 auto;padding:18px 20px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">Upload a recording or notes · ${esc(fmt(day))}</h3><button class="btn small" id="mupx">✕ Close</button></div>
    <p class="muted" style="font-size:13px">Send in anything from the meeting: the Zoom (or Teams / Google Meet) <b>transcript</b> or AI summary, your own notes, or the <b>recording</b>. The hub reads the words and fills in notes on each item for you to check. Recordings are kept with the meeting, but the hub can't turn sound into words yet, so add the transcript too (Zoom: Recordings ▸ the meeting ▸ Audio transcript ▸ Download, a .vtt file).</p>
    <input type="file" id="mupf" multiple accept=".vtt,.srt,.txt,.md,.docx,.pdf,.m4a,.mp3,.mp4,.wav,.webm,.mov,audio/*,video/*,text/*">
    <textarea id="mupt" rows="5" style="width:100%;margin-top:8px" placeholder="…or paste notes / a transcript here"></textarea>
    <div style="margin-top:8px"><button class="btn small primary" id="mupgo">Upload and read it</button> <span class="muted" id="mupmsg" style="font-size:13px"></span></div>
    <div id="mupres" style="margin-top:12px"></div><div id="muplist" style="margin-top:12px"></div></div>`;
  document.body.appendChild(o);
  o.onclick = e => { if(e.target === o) upClose(); };
  o.querySelector("#mupx").onclick = upClose;
  o.querySelector("#mupgo").onclick = () => upGo(key, day, items, redraw);
  upList(key, day, items, redraw); }
async function upList(key, day, items, redraw){
  const r = await sb.from("hub_meeting_uploads").select("id,file_name,path,kind,size,status,error,result,by_name,at").eq("meet", key).eq("day", day).eq("off", false).order("at", { ascending: false });
  const l = r.data || [], el = document.getElementById("muplist"); if(!el) return; if(!l.length){ el.innerHTML = ""; return; }
  el.innerHTML = `<b style="font-size:13px">Sent in for this meeting</b>` + l.map(x => `<div style="font-size:13px;padding:6px 0;border-top:1px solid var(--line)"><span class="muted">${esc(x.by_name || "")} · ${esc(new Date(x.at).toLocaleString())} · ${esc(x.status === "read" ? "read" : x.status === "no_text" ? "recording only" : x.status)}</span><br>
    ${x.path ? `<a href="#" data-dl="${esc(x.path)}">${esc(x.file_name || "file")}</a>` : esc(x.file_name || "Pasted notes")}${x.size ? ` <span class="muted">${(x.size / 1048576).toFixed(1)} MB</span>` : ""}${x.result ? ` · <a href="#" data-show="${x.id}">See what it found</a>` : ""}${x.error && x.status !== "no_text" ? ` <span style="color:#b33">${esc(x.error)}</span>` : ""}</div>`).join("");
  el.querySelectorAll("[data-dl]").forEach(a => a.onclick = async e => { e.preventDefault(); const u = await sb.storage.from("meeting-files").createSignedUrl(a.dataset.dl, 600); if(u.data) window.open(u.data.signedUrl, "_blank"); else await mmAlert("Couldn't open it"); });
  el.querySelectorAll("[data-show]").forEach(a => a.onclick = e => { e.preventDefault(); const x = l.find(y => String(y.id) === a.dataset.show); if(x) upShow(x.result, x.file_name, key, items, redraw); }); }
async function upGo(key, day, items, redraw){
  if(UP.busy) return; const fs = [...(document.getElementById("mupf").files || [])], pasted = document.getElementById("mupt").value, msg = document.getElementById("mupmsg");
  if(!fs.length && !pasted.trim()) return await mmAlert("Pick a file or paste notes");
  UP.busy = true; document.getElementById("mupgo").disabled = true; const texts = [], names = [], ids = [];
  try {
    for(const f of fs){ const kind = upKind(f), path = `${key}/${day}/${Date.now()}-${f.name.replace(/[^\w.\-]+/g, "_").slice(-80)}`;
      msg.textContent = "Uploading " + f.name + "…";
      const u = await sb.storage.from("meeting-files").upload(path, f, { contentType: f.type || "application/octet-stream" }); if(u.error) throw u.error;
      let t = ""; if(kind === "text"){ try { t = await upText(f); } catch(e){ t = ""; } }
      if(t){ texts.push("### " + f.name + "\n" + t); names.push(f.name); }
      const r = await sb.from("hub_meeting_uploads").insert({ meet: key, day, file_name: f.name, path, kind, size: f.size, status: t ? "new" : "no_text",
        error: t ? null : (kind === "recording" ? "Recording saved. Add the transcript so the hub can read it." : "No words found in this file.") }).select("id").single();
      if(r.error) throw r.error; ids.push({ id: r.data.id, has: !!t }); }
    if(pasted.trim()){ texts.push("### Pasted notes\n" + pasted); names.push("pasted notes");
      const r = await sb.from("hub_meeting_uploads").insert({ meet: key, day, file_name: null, kind: "text", size: pasted.length }).select("id").single(); if(r.error) throw r.error; ids.push({ id: r.data.id, has: true }); }
    if(!texts.length){ msg.textContent = "Saved. There were no words to read: add the transcript or notes too."; }
    else {
      const target = ids.filter(x => x.has).pop() || ids[ids.length - 1]; msg.textContent = "Reading it… (about a minute)";
      const its = items.map(it => ({ key: it.key, title: it.title, next: "" })).concat([{ key: "_notes", title: "Anything else", next: "" }]);
      UP.last = { id: target.id, text: texts.join("\n\n"), items: its, from: names.join(", "), answers: [] };
      const r = await sb.functions.invoke("meet-notes-read", { body: { id: target.id, text: UP.last.text, items: its } }); const b = r.data || {};
      if(r.error || !b.ok) msg.textContent = b.error || "Couldn't read it. Try again."; else { msg.textContent = "Done."; upShow(b.result, UP.last.from, key, items, redraw); }
    }
  } catch(e){ msg.textContent = "Not saved: " + ((e && e.message) || "error"); }
  UP.busy = false; const g = document.getElementById("mupgo"); if(g) g.disabled = false; upList(key, day, items, redraw); }
async function upAnswer(key, items, redraw){
  const L = UP.last, msg = document.getElementById("mupqmsg"); if(!L) return;
  const ans = [...document.querySelectorAll("[data-q]")].map(x => ({ q: x.dataset.q, a: x.value.trim() })).filter(x => x.a);
  if(!ans.length) return await mmAlert("Type an answer first");
  L.answers = L.answers.concat(ans); msg.textContent = "Updating the notes…"; document.getElementById("mupqgo").disabled = true;
  const r = await sb.functions.invoke("meet-notes-read", { body: { id: L.id, text: L.text, items: L.items, answers: L.answers } }); const b = r.data || {};
  if(r.error || !b.ok){ msg.textContent = b.error || "Couldn't update. Try again."; document.getElementById("mupqgo").disabled = false; return; }
  upShow(b.result, L.from, key, items, redraw); }
function upShow(res, from, key, items, redraw){
  const el = document.getElementById("mupres"); if(!el || !res) return;
  const byKey = {}; items.forEach(it => byKey[it.key] = it); byKey._notes = { title: "Anything else" };
  const its = (res.items || []).filter(x => byKey[x.key]), nw = res.new_items || [], qs = res.questions || [], canAsk = UP.last && UP.last.from === from;
  const tt = k => byKey[k] ? byKey[k].title + ": " : "";
  el.innerHTML = `<div style="background:#f1f6e8;border:1px solid #d6e4bf;border-radius:12px;padding:9px 12px;font-size:13.5px"><b>What the hub found${from ? " in " + esc(from) : ""}:</b> ${esc(res.summary || "")}</div>` +
    (qs.length ? `<div style="background:#fbf7ec;border:1px solid #efe2bd;border-radius:12px;padding:9px 12px;font-size:13.5px;margin-top:10px"><b>❓ A few questions so the notes are right${canAsk ? "" : " (answer them right after an upload)"}</b>` +
      qs.map(q => `<div style="margin-top:6px">${esc(tt(q.key) + q.question)}${canAsk ? `<input data-q="${esc(tt(q.key) + q.question)}" style="width:100%;margin-top:3px" placeholder="Your answer (leave blank to skip)">` : ""}</div>`).join("") +
      (canAsk ? `<div style="margin-top:8px"><button class="btn small primary" id="mupqgo">Answer and update the notes</button> <span class="muted" id="mupqmsg"></span></div>` : "") + `</div>` : "") +
    ((res.answered || []).length ? `<p class="muted" style="font-size:12.5px">Updated with your answers (${res.answered.length}).</p>` : "") +
    (its.length ? `<b style="display:block;margin-top:10px;font-size:13px">Notes for items on the agenda (${its.length}) — untick any you don't want</b>` + its.map((x, i) =>
      `<label style="display:flex;gap:8px;padding:7px 0;border-top:1px solid var(--line);font-size:13px;cursor:pointer"><input type="checkbox" checked data-i="${i}"><span><b>${esc(byKey[x.key].title)}</b><br>${esc(x.note)}${x.next ? `<br><span style="color:#3c5f12;font-weight:600">➜ Next: ${esc(x.next)}</span>` : ""}${x.quote ? `<br><span class="muted">“${esc(x.quote)}”</span>` : ""}</span></label>`).join("") : `<p class="muted">Nothing matched the agenda items.</p>`) +
    (nw.length ? `<b style="display:block;margin-top:10px;font-size:13px">Also came up (${nw.length}) — goes into "Anything else"</b>` + nw.map((x, i) =>
      `<label style="display:flex;gap:8px;padding:7px 0;border-top:1px solid var(--line);font-size:13px;cursor:pointer"><input type="checkbox" checked data-n="${i}"><span><b>${esc(x.title)}</b><br>${esc(x.note)}${x.next ? `<br><span style="color:#3c5f12;font-weight:600">➜ Next: ${esc(x.next)}</span>` : ""}</span></label>`).join("") : "") +
    ((its.length || nw.length) ? `<div style="margin-top:10px"><button class="btn small primary" id="mupput">Put the ticked ones into the meeting notes</button> <span class="muted" style="font-size:12.5px">You still press Save on each item, so nothing is saved until you check it.</span></div>` : "");
  const qg = document.getElementById("mupqgo"); if(qg) qg.onclick = () => upAnswer(key, items, redraw);
  const put = document.getElementById("mupput"); if(put) put.onclick = () => {
    const data = ST.data[key] || {}, notes = data.notes || [], day = ST.day[key];
    const mine = k => (notes.find(n => n.day === day && n.item === k && n.mine) || {}).text || "";
    const add = (k, t) => { const dk = key + "|" + k, cur = ST.drafts[dk] != null ? ST.drafts[dk] : mine(k); ST.drafts[dk] = (cur ? cur + "\n" : "") + t; };
    let n = 0;
    el.querySelectorAll("[data-i]").forEach(cb => { if(!cb.checked) return; const x = its[+cb.dataset.i]; add(x.key, x.note + (x.next ? " Next: " + x.next : "")); n++; });
    el.querySelectorAll("[data-n]").forEach(cb => { if(!cb.checked) return; const x = nw[+cb.dataset.n]; add("_notes", "• " + x.title + ": " + x.note + (x.next ? " Next: " + x.next : "")); n++; });
    upClose(); redraw(); alert(n + " note" + (n === 1 ? "" : "s") + " filled in. Check each one and press Save."); }; }
/* Meeting page round 2026-11-10 (Brandon: "things need to be able to get done in the meetings not just note taking" + the two
   sample layouts). Topics = cards in a grid with filters + stat tiles; tapping one opens a panel with Overview · Next steps · Activity.
   Next steps = suggested tasks built from the topic (one tap fills the task form) + the topic's tasks (All / Today / This week / Overdue).
   Tasks go to a person (meeting_task_add2, hub_meeting_actions.sql): they see it on Home + the bell, and get a Slack DM when that's on.
   Owner follow-ups close from the panel (meeting_ofb_set). Wrap up = what was decided + who does what, to copy. */
const MX = { tp:{}, filt:"all", q:"", open:null, tab:"ov", tf:"all", sug:{}, bw:{}, bwp:{}, bwopen:false, chg:null, psu:{}, psuAt:0, orh:{}, orf:{}, orsnap:{}, prep:false, orOrder:[], orAll:[], orh2:{}, oline:(() => { try { return localStorage.getItem("mm_or_outline") !== "0"; } catch(e){ return true; } })() };
async function psuLoad(){ try { const r = await sb.from("psu_progress").select("job_id,log"); (r.data || []).forEach(x => MX.psu[x.job_id] = x.log || []); MX.psuAt = Date.now(); } catch(e){} }
/* Breezeway from the meeting (hub_meeting_breezeway.sql): tasks this meeting sent + the Breezeway people list */
async function bwLoad(key){ try { const [a, b] = await Promise.all([sb.rpc("meeting_bw_list", { p_meet:key }), MX.bwp[key] ? null : sb.rpc("meeting_bw_people", { p_meet:key })]);
  MX.bw[key] = a.data || []; if(b) MX.bwp[key] = b.data || []; } catch(e){ MX.bw[key] = MX.bw[key] || []; } }
const BW_URL = id => "https://app.breezeway.io/task/" + id;
async function taskPeople(key){ if(MX.tp[key]) return MX.tp[key];
  try { const r = await sb.rpc("meeting_task_people", { p_meet:key }); MX.tp[key] = r.data || []; } catch(e){ MX.tp[key] = []; }
  return MX.tp[key]; }
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return ymd(d); };
/* which team a topic belongs to, for "Message / alert the team" (Brandon 2026-11-10: licenses -> the licensing team) */
const TEAMFOR = { lic:["licensing","the licensing team"], lich:["licensing","the licensing team"], alert:["maint_manager","maintenance"], mt:["maint_manager","maintenance"], rep:["maint_manager","maintenance"],
  proj:["maint_manager","maintenance"], ofb:["owner_relations","owner relations"], behind:["owner_relations","owner relations"], omb:["owner_relations","owner relations"],
  rule:["owner_relations","owner relations"], rv:["owner_relations","owner relations"], ownerstays:["owner_relations","owner relations"], new:["owner_relations","owner relations"],
  folio:["office_manager","the office managers"], psu:["owner_relations","owner relations"], sale:["owner_relations","owner relations"],
  off:["owner_relations","owner relations"], big:["maint_manager","maintenance"] };
const PAGENAME = { "#/licensing":"📄 Open the Licenses page", "#/lic_fire":"📄 Open Fire suppression", "#/property_setup":"🚀 Open Launch Pad" };
const absLink = l => !l ? "" : /^https?:/.test(l) ? l : "https://crew.moosemanagement.com/hub.html" + (/^#/.test(l) ? l : "#/" + l);
const homeOf = it => { const m = String(it.title || "").match(/^([A-Z0-9][A-Z0-9-]*(?: [A-Z0-9-]+)?)(\s·|$)/); return m ? m[1] : ""; };
/* Property Set Up rows (Brandon 2026-11-10: "horizontal percentage ... click from these into the property set up desk ... in the meeting
   its just quick notes and information"). psu = homes being set up, off = homes leaving us. */
/* homes for sale (hub_meeting_sale_list.sql item.sale): price, MLS #, agent + highlights (open house, showing, price change) */
const money = n => n == null || n === "" ? "" : "$" + Number(n).toLocaleString("en-US");
const dshort = s0 => s0 ? new Date(String(s0).slice(0, 10) + "T12:00").toLocaleDateString(undefined, { weekday:"short", month:"short", day:"numeric" }) : "";
function saleOf(it){
  const x = it.sale || {}, z = x.zillow || {}, inf = x.info || {}, T0 = ymd(new Date()), pills = []; let hot = false;
  let oh = z.open_house; if(typeof oh === "string"){ try { oh = JSON.parse(oh); } catch(e){ oh = { description: oh }; } }
  if(oh && (oh.start_date || oh.description)){ const d0 = String(oh.start_date || "").slice(0, 10), past = d0 && d0 < T0;
    if(!past){ hot = true; pills.push(`<span class="mhp oh">🏠 Open house ${esc(d0 ? dshort(d0) : "")}${oh.start_date ? " " + esc(new Date(oh.start_date).toLocaleTimeString([], { hour:"numeric", minute:"2-digit" })) + (oh.end_date ? "–" + esc(new Date(oh.end_date).toLocaleTimeString([], { hour:"numeric", minute:"2-digit" })) : "") : esc(oh.description || "")}</span>`); } }
  (x.shows || []).forEach(sh => { const d0 = String(sh.day || "").slice(0, 10), up = d0 >= T0, oh2 = /open house/i.test(sh.name || "");
    if(up) hot = true;
    pills.push(`<span class="mhp ${up ? (oh2 ? "oh" : "sh") : "old"}" title="${esc(sh.name || "")} (Breezeway)">${oh2 ? "🏠 Open house" : "👀 Showing"} ${esc(dshort(d0))}${up ? "" : " ✓"}</span>`); });
  if(z.price_change){ const d0 = String(z.price_change_date || "").slice(0, 10), recent = d0 && (new Date(T0) - new Date(d0)) / 864e5 <= 30;
    if(recent) hot = true;
    pills.push(`<span class="mhp ${recent ? "pc" : "old"}">${z.price_change < 0 ? "▼ Price cut" : "▲ Price up"} ${esc(money(Math.abs(z.price_change)))}${d0 ? " " + esc(dshort(d0)) : ""}</span>`); }
  if(!z.price && !x.setup) pills.push(`<span class="mhp old">Not on Zillow</span>`);
  return { home: String(it.title || ""), price: z.price ? money(z.price) : "", listed: z.listed_on ? "Listed " + dshort(z.listed_on) + (z.days_on_zillow != null ? " · " + z.days_on_zillow + " days" : "") : "",
    mls: inf.mls, agent: inf.agent, broker: z.broker, setup: x.setup ? "Set Up " + x.setup.pct + "%" : "", pills, hot, link: z.link, info: inf, z, x };
}
const isPsu = it => /^(psu|off)$/.test(kindOf(it));
const psuInfo = it => { const l0 = (it.lines || [])[0] || "", m = l0.match(/^(.*?) · owner (.*?) · (\d+) of (\d+) steps done/);
  return { home: homeOf(it) || String(it.title).split(" · ")[0], pct: +((String(it.title).match(/(\d+)% done/) || [])[1] || 0),
    kind: m ? m[1] : kindOf(it) === "off" ? "Leaving management" : "", owner: m ? m[2] : "", done: m ? +m[3] : null, total: m ? +m[4] : null,
    next: (it.lines || []).filter(l => /^Next: /.test(l)).map(l => l.slice(6)) }; };
const psuColor = pc => pc >= 75 ? "#3c7d1e" : pc >= 40 ? "#2f6fb0" : "#d0742c";
const psuIcon = it => kindOf(it) === "off" ? "🚪" : /lease/i.test(psuInfo(it).kind) ? "🔑" : /2nd/i.test(psuInfo(it).kind) ? "🏡" : "🏠";
const ownerOf = it => { const l = (it.lines || []).find(x => /^Owner: /.test(x || "")); return l ? l.slice(7) : ""; };
const kindOf = it => String(it.key || "").split(":")[0];
const short = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1).trim() + "…" : s; };
/* suggested next steps, from the kind of topic (Claude's starting list; easy to change here) */
function suggest(it){
  const h = homeOf(it), k = kindOf(it), t = String(it.title || "").split(" · ").slice(1).join(" · ") || it.title, out = [];
  const add = (text, days) => out.push({ text, days: days == null ? 2 : days });
  const nexts = (it.lines || []).filter(l => /^Next: /.test(l)).map(l => l.slice(6));
  if(k === "psu"){ nexts.forEach(n => add(n + ` (${h || "set up"})`, 2)); }
  else if(k === "off"){ add(`Call the ${h || "home"} owner: is there anything we can do to keep them?`, 1); nexts.forEach(n => add(n + ` (${h})`, 3)); }
  else if(k === "sale"){ add(`Ask the ${h || "home"} owner if we keep managing it until it sells`, 2); add(`Offer the ${h || "home"} buyer our management (reach the listing agent)`, 7); }
  else if(k === "big"){ add(`Tell the ${h || "home"} owner about: ${short(t, 80)}`, 1); }
  else if(k === "ofb"){ add(`Call the ${h || "home"} owner about ${t}`, 1); add(`Send the ${h || "home"} owner what we changed and why`, 3); }
  else if(k === "behind"){ add(`Go through the fixes on the worst-performer page for ${h}`, 3); add(`Talk with the ${h} owner about how it's doing`, 7); }
  else if(k === "omb" || k === "rule"){ add(`Ask the ${h || "home"} owner to loosen the minimum price / stay`, 3); }
  else if(k === "rv"){ add(`Fix what the guest wrote about at ${h || t}`, 3); add(`Tell the ${h || "home"} owner about the review`, 2); }
  else if(k === "alert" || k === "mt" || k === "rep" || k === "proj"){ add(`Make sure the owner knows about: ${short(t, 80)}`, 1); add(`Get a date for the fix: ${short(t, 80)}`, 2); }
  else if(k === "lic"){ add("Tell the owners who need to sign or pay their license renewal", 3); }
  else if(k === "lich"){ add("Tell the owners whose license expired, failed inspection or needs a renew-or-let-go answer", 2); add("Ask Haylee where the overdue follow-ups stand", 1); }
  else if(k === "ownerstays"){ add("Send a welcome note to each owner arriving", 1); add("Check each owner home is clean and ready", 1); }
  else if(k === "new"){ add(`Check in with the new ${h || "home"} owner`, 7); }
  else if(k === "folio" || k === "pf"){ add(`Look into it and reply to whoever reported it: ${short(t, 70)}`, 2); }
  else if(k === "cmp"){ add("Decide what we do about this competitor intel", 7); }
  else if(k === "fb"){ add(`Answer the request: ${short(t, 80)}`, 3); }
  if(it.ask) add(it.ask.replace(/\?$/, ""), 3);
  return out.slice(0, 4);
}
﻿/* Owner Relations layout (Jeff 2026-11-16: "make the meeting efficient, no more than an hour ... this meeting is strictly mine").
   His picks: Property Set Up first (20 min), Owner problems 10, Behind comps 10, Owners coming 5, For sale 5, Last week's tasks 5,
   Anything else + wrap up 5; Licenses off; topics with nothing new since the last meeting fold away; Monday prep marks
   (★ Must talk / ⏭ Skip, hub_meeting_prep.sql); Monday-maintenance style cards (Next up + history). Only meet_or uses this. */
const OR_DROP = new Set(["lic"]);

/* Licensing heads-up (Jeff 2026-11-24: "My meeting should pull this for owner talk day on tuesday as a heads up" + "Should be in property
   set up notes as well"). Same "Do today" rules as Licensing ▸ Licensing work (desk-lic.js cls(), 2026-11-18): if that changes, change
   licCls() too. Read with the person's own sign-in (hub_licenses RLS; lic_psu_homes = Haylee + admins), so someone who can't read licenses
   gets nothing and no hint. Shows as one topic ("lich:week", block 2, always up) and as a 📄 Licensing box + tag on each Property Set Up,
   leaving and for-sale home (and on any other topic whose home is on the Do today list). Only meet_or loads it. */
const LIC_KIND = { pc:"Park City", summit:"Summit", wasatch_clerk:"Wasatch Clerk", wasatch_health:"Wasatch Health", other:"Other" }, LIC_KORD = ["pc", "summit", "wasatch_clerk", "wasatch_health", "other"];
const LIC_STEP = { need_apply:"Need to apply", applied:"Applied", fee_paid:"Fee paid", insp_wait:"Waiting on the county to schedule the inspection", insp_sched:"Inspection scheduled",
  insp_failed:"Failed inspection", insp_passed:"Passed inspection, waiting on the license", renew_sent:"Renewal submitted", licensed:"Licensed / renewed",
  bldg_hold:"Waiting on the building / HOA", owner:"Owner handles it", hold:"On hold", stop:"Not renewing" };
const LIC_ORD = ["cancel it?", "for sale: renew?", "expired", "failed inspection", "inspection result?", "follow-up due"];   // owner-facing first
const LIC_PSU = { str:"🏗 Being set up", lease:"🏗 Lease being set up", sale:"🏷 For sale", off:"👋 Leaving Moose" };
const licD = d => { if(!d) return ""; const t = Date.parse(String(d).slice(0, 10) + "T12:00:00"); if(isNaN(t)) return String(d);
  return new Date(t).toLocaleDateString(undefined, { month:"short", day:"numeric", year:String(d).slice(0, 4) === ymd(new Date()).slice(0, 4) ? undefined : "numeric" }); };
const licCmp = x => String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const licJobs = (L, code) => (L.jobs || []).filter(j => (j.codes || []).includes(code) || j.code === code);
function licCls(r, jobs){
  const td = ymd(new Date()), s = r.step || "", e = r.expires, d = e ? Math.round((Date.parse(e + "T12:00:00") - Date.parse(td + "T12:00:00")) / 864e5) : null;
  const ps = jobs.filter(j => (j.codes || []).includes(r.code) || j.code === r.code), leaving = ps.some(j => j.kind === "off"), selling = ps.some(j => j.kind === "sale");
  if(leaving && s !== "stop") return { g:"today", why:"Leaving Moose — cancel the license, or mark it Not renewing", sh:"cancel it?", at:"" };
  const inprog = /^(applied|fee_paid|insp_wait|insp_sched|insp_passed|renew_sent|insp_failed)$/.test(s), park = /^(bldg_hold|owner|hold|stop)$/.test(s);
  if(r.follow_up && r.follow_up <= td) return { g:"today", why:r.follow_up === td ? "Follow up today" : "Follow-up was due " + licD(r.follow_up), sh:"follow-up due", at:r.follow_up };
  if(s === "insp_sched" && r.step_on && r.step_on < td) return { g:"today", why:"Inspection was " + licD(r.step_on) + " — how did it go?", sh:"inspection result?", at:r.step_on };
  if(s === "insp_failed") return { g:"today", why:"Failed inspection — set up the re-inspection", sh:"failed inspection", at:r.step_on || "" };
  if(selling && !park && e && d <= 60) return { g:"today", why:"For sale — " + (d < 0 ? "expired " + licD(e) : "renews " + licD(e)) + ": renew it, or let it go?", sh:"for sale: renew?", at:e };
  if(e && e < td && !inprog && !park) return { g:"today", why:"Expired " + licD(e), sh:"expired", at:e };
  if(park) return { g:"park", why:LIC_STEP[s] || s, at:e || "" };
  if(s === "insp_sched") return { g:"insp", why:"Inspection " + (r.step_on ? licD(r.step_on) : "— date not set"), at:r.step_on || "9999" };
  if(s === "insp_wait") return { g:"insp", why:"Waiting on the county to schedule the inspection", at:r.follow_up || "9999" };
  if(inprog) return { g:"waiting", why:(LIC_STEP[s] || s) + (r.step_on ? " " + licD(r.step_on) : "") + (r.follow_up ? " · follow up " + licD(r.follow_up) : ""), at:r.follow_up || "9999" };
  if(s === "need_apply") return { g:"newh", why:"Need to apply", at:"" };
  if(e && d <= 60) return { g:"renew", why:"Renew by " + licD(e) + " (" + d + " day" + (d === 1 ? "" : "s") + ")", at:e };
  if(!e) return { g:"nodate", why:"No expiration date", at:"" };
  return { g:"good", why:"Good to " + licD(e), at:e };
}
async function licLoad(){
  try {
    const [a, b, c] = await Promise.all([
      sb.from("hub_licenses").select("id,code,kind,kind_other,lic_no,expires,paid,step,step_on,follow_up").eq("off", false).limit(3000),
      sb.rpc("lic_psu_homes"),
      sb.from("hub_license_notes").select("code,license_id,note,src,by_name,at").eq("off", false).order("at", { ascending:false }).limit(2000)]);
    if(!a || a.error || !(a.data || []).length) return null;
    const jobs = (b && !b.error && Array.isArray(b.data)) ? b.data : [], notes = (c && !c.error && c.data) || [];
    const recs = a.data.map(r => Object.assign(r, { c:licCls(r, jobs), kname:r.kind === "other" ? (r.kind_other || "Other license") : LIC_KIND[r.kind] || "Other" }));
    const today = recs.filter(r => r.c.g === "today").sort((x, y) => LIC_ORD.indexOf(x.c.sh) - LIC_ORD.indexOf(y.c.sh) || x.code.localeCompare(y.code, undefined, { numeric:true }) || LIC_KORD.indexOf(x.kind) - LIC_KORD.indexOf(y.kind));
    return { recs, jobs, notes, today, renew:recs.filter(r => r.c.g === "renew").length };
  } catch(e){ return null; }
}
function licItem(L){
  const n = L.today.length, cnt = {}; L.today.forEach(r => cnt[r.c.sh] = (cnt[r.c.sh] || 0) + 1);
  const nh = new Set(L.today.map(r => r.code)).size;
  return { grp:"Licensing heads-up", key:"lich:week", title:"Licensing heads-up · " + nh + " home" + (nh === 1 ? " needs" : "s need") + " something" + (n > nh ? " (" + n + " licenses)" : ""), lich:true,
    lines:L.today.map(r => r.code + " · " + r.kname + " · " + r.c.why), link:"#/licensing",
    lichSum:Object.entries(cnt).sort((x, y) => LIC_ORD.indexOf(x[0]) - LIC_ORD.indexOf(y[0])).map(([k, v]) => v + " " + k).join(" · ") + (L.renew ? " · " + L.renew + " renewing in 60 days" : ""),
    src:"Licensing ▸ Licensing work, the \"Do today\" list (the hub's license records, read when this page opened)" };
}
const OR_BLOCKS = [
  { t:"Property Set Up", min:20, kinds:["psu", "new"] },
  { t:"Licensing heads-up", min:3, kinds:["lich"] },   // Jeff 2026-11-24
  { t:"Owner problems", min:10, kinds:["big", "off", "ofb"] },
  { t:"Homes behind their comps", min:10, kinds:["behind"] },
  { t:"Owners coming to town", min:5, kinds:["ownerstays"] },
  { t:"Homes for sale", min:5, kinds:["sale"] }];
/* Jeff 2026-12-29: "nice and easy ... its about recent owner communication and onboarding properties, that's about it".
   The list has these sections only. Topics added with + pick one of them; everything the hub adds by itself waits in one closed fold. */
/* Same day, round 2: "anything license to go first ... anything maintenance is not me, only rates and owners upset ... then onboarding".
   Which list a topic lands in: its group (Licenses / Owner communication / Onboarding homes), or a prep note that starts with 📄 = Licenses.
   A prep note may also start with 📣 (just say it) and a number like "3)" (its place in the list); none of that shows on the page. */
const OR_TWO = [
  { id:"lic", ic:"📄", t:"Licenses", empty:"No license topics today." },
  { id:"comm", ic:"📞", t:"Owner communication", empty:"No owner conversations on today's list. Tap + Add to put one here." },
  { id:"onb", ic:"🏡", t:"Onboarding homes", empty:"No homes being set up right now." }];
const orOnb = it => kindOf(it) === "psu" || kindOf(it) === "new" || (kindOf(it) === "own" && /onboard|set.?up|new home/i.test(it.grp || ""));
const OR_PRE = /^\s*(📄)?\s*(📣)?\s*(?:(\d{1,2})\)\s*)?/, orTxt = n => String(n || "").replace(OR_PRE, ""), orMark = n => { const m = String(n || "").match(OR_PRE) || []; return { lic:!!m[1], say:!!m[2], no:m[3] ? +m[3] : 99 }; };
const orTkt = h => h.replace(/#(\d{5,7})\b(?!;)/g, '<a href="https://moosemanagement.freshdesk.com/a/tickets/$1" target="_blank" rel="noopener" title="Open the email">#$1</a>');
const OR_ALWAYS = new Set(["ownerstays", "ofb", "off", "lich"]);   // weekly list, follow-ups that are due, homes leaving us: always talked about
const orHash = s => { let h = 5381; for(let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
/* a topic's fingerprint: its facts, minus "(48 days)" style counters that change every day */
const orSig = it => { const z = (it.sale && it.sale.zillow) || {};
  return orHash([it.title, ...(it.lines || []).filter(l => l && !/\(\d+ days?\)/.test(l))].join("|") + "|" +
    (it.sale ? [z.price, z.price_change, z.price_change_date, (it.sale.shows || []).map(x => x.day).join(",")].join(";") : "")); };
const ORCSS = `
.orsum{font-size:13.5px;margin:6px 0 2px;color:var(--ink-2,#444)} .orfirst{font-size:12.5px;margin:2px 0 6px}
.mtg .orhd{display:flex;align-items:center;gap:10px;margin-top:24px;flex-wrap:wrap} .ornum{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#3c5f12;color:#fff;font-size:13px;font-weight:800;flex:0 0 auto}
.orhm{font-size:13px;font-weight:500}
.orgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(520px,1fr));gap:14px} @media(max-width:760px){.orgrid{grid-template-columns:1fr}}
.orc{background:var(--card,#fff);border:1px solid var(--line);border-left:4px solid #6f9a3a;border-radius:12px;padding:13px 15px;display:flex;flex-direction:column;gap:9px;box-shadow:0 1px 2px rgba(0,0,0,.04);min-width:0}
.orc.must{border-left-color:#c2410c}
.orch{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}
.orct{display:flex;gap:10px;align-items:flex-start;min-width:0;flex:1 1 240px} .ortt{font-size:16.5px} .orown{font-size:13px;color:var(--muted)}
.oric{font-style:normal;width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-size:17px;flex:0 0 auto;background:#eef3e6}
.ortags{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.ortag{font-size:11.5px;font-weight:700;padding:2px 7px;border-radius:7px;background:#eef3e6;color:#24452c;white-space:nowrap}
.ortag.must{background:#fde7d9;color:#9a3412} .ortag.new{background:#e0ecff;color:#1e429f} .ortag.chg,.ortag.wait{background:#fff4d6;color:#8a5a00}
.ortag.due{background:#fde2e1;color:#b42318} .ortag.sale{background:#ffedd5;color:#9a3412}
.orcb{display:flex;gap:6px;flex-wrap:wrap} .mtg .orpb.on{background:#c2410c;color:#fff;border-color:#c2410c}
.orpct{display:flex;align-items:center;gap:10px} .orpct .mpsub{flex:1;margin:0}
.orlines{margin:0;padding-left:18px;font-size:13.5px} .orlines li{margin:1px 0}
.ornx{background:#fbf3e3;border:1px solid #efdcb5;border-radius:10px;padding:8px 11px;font-size:13.5px}
.orprepn{background:#fde7d9;border-radius:8px;padding:6px 10px;font-size:13px}
.orhist{border-top:1px solid var(--line);padding-top:6px} .orhh{font-size:11.5px;font-weight:800;letter-spacing:.04em;color:var(--muted);text-transform:uppercase;margin-bottom:2px}
.orhr{display:grid;grid-template-columns:54px 1fr;gap:8px;padding:5px 0;border-top:1px solid #efefea;font-size:13.5px} .orhr:first-of-type{border-top:0} .orhdt{color:var(--muted);font-size:12.5px}
.orhr div div{white-space:pre-wrap;overflow-wrap:anywhere}
.orhall{border:0;background:none;color:#3c5f12;font-weight:700;cursor:pointer;padding:4px 0;font-size:13px}
.ornote textarea{width:100%;min-height:44px;box-sizing:border-box} .ornote .macts{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px}
.ornote select{width:auto} .ortask summary{cursor:pointer;color:#3c5f12;font-weight:700;font-size:13px} .ortask .mtask{margin-top:6px}
.orfold{margin-top:10px;background:#f6f7f2;border:1px dashed var(--line);border-radius:12px;padding:8px 12px} .orfold summary{cursor:pointer;font-weight:700;font-size:13.5px;color:var(--ink-2,#444)}
.orrow{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 4px;border-top:1px solid var(--line);cursor:pointer} .orrow:first-child{border-top:0}
.orrow small{display:block} .orrow:hover{background:#fff} .orrb{display:flex;gap:6px;flex:0 0 auto;flex-wrap:wrap;justify-content:flex-end}
.orprep{background:#fbf3e3;border:1px solid #efdcb5} .orprep p{margin:4px 0 0;font-size:13.5px}
.ornone{font-size:13px;margin:4px 0 0}
.orl .orlt{display:inline-flex;flex-wrap:wrap;gap:4px;align-items:center;min-width:0} .orl .ortag{font-size:11px;padding:1px 6px}
.orib{border:1px solid var(--line);background:var(--card,#fff);border-radius:7px;padding:1px 7px;font-size:12.5px;line-height:1.6;cursor:pointer;color:var(--ink-2,#444)}
.orib:hover{background:#eef3e6} .orib.on{background:#c2410c;color:#fff;border-color:#c2410c}
.mtg .mpsur.orl.must{background:#fff6ef} .mtg .orbar{height:5px;margin:4px 0 2px} .orls{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ornav{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end} .ornav .muted{font-size:12.5px}
.orsplit{display:grid;grid-template-columns:minmax(330px,2fr) minmax(0,3fr);gap:18px;align-items:start} .orleft,.orright{min-width:0}
.orright{position:sticky;top:0} #ordock{overflow:auto;border:1px solid var(--line);border-radius:14px;background:var(--bg,#f7f8f4)}
.mpovd .mpanel{width:auto;height:auto;box-shadow:none;overflow:visible;background:transparent} .mpovd [data-pclose]{display:none}
.mpovd .mph{position:sticky;top:0;z-index:2} .mpovd .mptabs{position:static}
.mtg .orleft .mpsul{grid-template-columns:1fr} .orleft .orl>i{display:none} .orleft .orl .ortag.new,.orleft .orl .ortag.chg{display:none}
.orleft .orl .orib{visibility:hidden} .orleft .orl:hover .orib,.orleft .orl.on .orib,.orleft .orl:focus-within .orib{visibility:visible}
.mtg .mpsur.orl.on,.mtg .orrow.on{background:#e7f0da;box-shadow:inset 3px 0 0 #3c7d1e}
@media(max-width:1099px){.orsplit{display:block} .orright{display:none}}
.page.mtg.orpage{padding:12px 22px} .orpage .mhead{align-items:center;margin:0 0 6px;gap:6px 14px}
.orpage .mhead h2{font-size:18px} .orpage .mhead p{margin:1px 0 0;font-size:12.5px}
.orpage .mtools{gap:5px} .orpage .mtools .btn{padding:4px 9px;font-size:12.5px;min-height:0} .orpage .mtools input[type=date]{padding:3px 6px;font-size:12.5px;height:auto;min-height:0}
.orpage .mtiles{display:none} .orpage .mprog{margin-top:0} .orpage .mbar{margin:6px 0 4px} .orpage .mbar #mq{max-width:200px;padding:5px 9px;height:auto;min-height:0}
.orpage .mft{padding:4px 9px} .orpage .orsum{margin:2px 0 4px;font-size:13px} .orpage .orhd:first-of-type{margin-top:10px}
.lichb .lichr{padding:7px 0;border-top:1px solid #efefea;font-size:13.5px} .lichb .lichr:first-of-type{border-top:0} .mtg .mbox.lichb.hot{border-left:4px solid #d97706}
.lichr .lichw{margin-top:1px} .lichr.hot .lichw{color:#b42318;font-weight:600} .lichr small{display:block;margin-top:2px;white-space:pre-wrap;overflow-wrap:anywhere}
.lichr .ortag{margin-left:4px} .lichlp{display:block;margin-top:6px;font-size:12.5px} .lichsum{font-size:12.5px;margin:0 0 6px}
.oroutline .orcl{display:flex;flex-direction:column;gap:8px}
.mpov.orwide .mpanel{width:min(760px,96vw)!important;max-width:96vw!important}
.orpv{font-size:15.5px;line-height:1.5} .orpvh{font-weight:700;margin:2px 0 4px} .orpvl{margin:0 0 10px;padding-left:22px} .orpvl li{margin:4px 0} .orpvp{margin:0 0 10px}
.orpvn0{font-size:13.5px;background:#f6f7f2;border-radius:10px;padding:8px 12px;margin:6px 0 10px;display:flex;flex-direction:column;gap:4px}
.orpvbox{border:1px solid var(--line);border-radius:12px;padding:10px;margin:6px 0 12px} .orpvbox textarea{width:100%;box-sizing:border-box;font-size:14.5px}
.orpvm>summary{cursor:pointer;font-size:13.5px;color:#3c5f12;font-weight:600;padding:6px 0}
.orql2{background:var(--card,#fff);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.orq{display:flex;gap:10px;align-items:center;padding:7px 12px;border-top:1px solid #efefea} .orq:first-child{border-top:0}
.orq.say{background:#fbfcf8} .orq:hover{background:#f4f8ec}
.orqd{flex:0 0 auto;width:30px;height:30px;border-radius:50%;border:2px solid #6f9a3a;background:#fff;color:#3c5f12;font-weight:800;font-size:15px;cursor:pointer;line-height:1}
.orqd:hover{background:#3c7d1e;color:#fff;border-color:#3c7d1e} .orqd:disabled{opacity:.5}
.orqm{flex:1 1 auto;min-width:0;font-size:14px;line-height:1.35} .orql{font-size:12.5px;color:var(--ink-2,#555);overflow-wrap:anywhere}
.orqn{flex:0 0 300px;min-width:0;padding:5px 9px!important;font-size:13px!important;height:auto!important;min-height:0!important}
.orqo{flex:0 0 auto} .oroutline .orqh{margin-top:16px} .oroutline .orhd .ornum{background:#eef3e6;color:#24452c;font-size:14px}
@media(max-width:900px){.orq{flex-wrap:wrap} .orqn{flex:1 1 100%;order:3}}
.orc2{background:var(--card,#fff);border:1px solid var(--line);border-left:4px solid #6f9a3a;border-radius:10px;padding:8px 12px;display:flex;flex-direction:column;gap:3px;min-width:0}
.orc2.must{border-left-color:#c2410c}
.orc2h{display:flex;gap:8px;align-items:flex-start} .orc2i{font-style:normal;width:26px;height:26px;border-radius:7px;display:grid;place-items:center;font-size:14px;flex:0 0 auto;background:#eef3e6}
.orc2tt{flex:1;min-width:0;font-size:14.5px;line-height:1.35;padding-top:2px} .orc2tt .ortag{font-size:11px;padding:1px 6px;margin-left:2px}
.orc2b{display:flex;gap:4px;flex:0 0 auto}
.orc2r{font-size:13px;line-height:1.4;padding-left:34px;overflow-wrap:anywhere} .orc2p{color:#7c2d12} .orc2n{color:#5b3b00}
.orc2f2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.orc2l .orhall{padding:0 0 0 4px;font-size:12.5px} .orc2 .orhist{margin-left:34px}
.orc2w{display:flex;gap:6px;align-items:flex-start;padding-left:34px;margin-top:4px} .orc2w textarea{flex:1;min-height:32px;padding:5px 8px;font-size:13px;box-sizing:border-box}
.orql a{color:#3c5f12;font-weight:600;white-space:nowrap} .orqh .btn{margin-left:auto} .oroutline .orqh{font-size:17px}
.ormore{position:relative} .ormore>summary{list-style:none;cursor:pointer} .ormore>summary::-webkit-details-marker{display:none}
.ormb{position:absolute;right:0;top:calc(100% + 4px);z-index:30;background:var(--card,#fff);border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.14);padding:8px;display:flex;flex-direction:column;gap:6px;min-width:210px}
.ormb .btn,.ormb input{width:100%;text-align:left;box-sizing:border-box}
.orsub{border-top:1px solid var(--line);padding:2px 0} .orsub:first-of-type{border-top:0} .orfold .orsub>summary{padding:6px 2px;font-weight:600}
@media(max-width:900px){.orqm{flex:1 1 calc(100% - 50px)} .orq .orqn{flex:1 1 0;min-width:120px;order:0}} @media(max-width:600px){.orqh .orhm{display:none}}
.oroutline .orfold{margin-top:16px} .page.oroutline .mbar{display:none}
.oroutline .orhd{margin-top:14px} .oroutline .orsum.ol1{font-size:14px;margin:4px 0 2px}
.oroutline .mtask{display:flex;gap:6px;align-items:center;flex-wrap:wrap} .oroutline .mtask input[data-tf=text]{flex:1 1 320px;min-width:0}
.oroutline .mtask select,.oroutline .mtask input[type=date]{width:auto;flex:0 0 auto} .oroutline textarea[data-note="_notes"]{min-height:50px!important}
@media(max-width:700px){.orc2r,.orc2w{padding-left:0} .orc2w{flex-wrap:wrap}}
@media print{ .orc2b,.orc2w,.orc2 .orhall{display:none!important} .orc2{break-inside:avoid} .orcb,.orrb,.ornote,.orhall{display:none!important} .orc{break-inside:avoid;box-shadow:none} .orfold{display:none} }`;
let orCssDone = false;
const orCss = () => { if(orCssDone) return; orCssDone = true; const s = document.createElement("style"); s.textContent = ORCSS; document.head.appendChild(s); };
function render(v, key, data, ppl){
  const orKeep = key === "meet_or" && v.querySelector(".page") ? v.querySelector(".page").scrollTop : 0;   // the split view keeps its place on redraws
  const dueOk = el => { if(!el || !el.validity || !el.validity.badInput) return true; mmAlert("Finish the due date first: pick it from the calendar, or type the month, day and year. Clear it to save with no due date."); el.focus(); return false; };   // 2026-12-24: a half-typed date reads as empty, so it used to save with no due date
  // 2026-11-13 (Pyper + Kim): files on notes and tasks, notes on tasks, edit a task (hub_meeting_task_edit.sql)
  const EX = data.ex || {}, tNotes = id => (EX.task_notes || []).filter(n => n.task === id), tFiles = id => (EX.files || []).filter(f => f.task === id),
    iFiles = k => (EX.files || []).filter(f => !f.task && f.item === k && f.day === ST.day[key]),
    kb = n => n == null ? "" : n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB",
    filesHtml = fl => fl.length ? `<div class="mfiles">${fl.map(f => `<span class="mfile"><a href="#" data-mfile="${esc(f.path)}" title="Open">📎 ${esc(f.name)}</a><small>${esc(f.by || "")}${f.size ? " · " + kb(f.size) : ""}</small>${f.mine || data.admin ? `<button data-mfoff="${f.id}" title="Take this file off">✕</button>` : ""}</span>`).join("")}</div>` : "",
    tExtra = t => { const a = tNotes(t.id).length, b = tFiles(t.id).length; return (a ? " · 💬 " + a : "") + (b ? " · 📎 " + b : ""); };
  const m = Object.assign({}, MEET[key], schedWhen(key)), day = ST.day[key], items = (data.items || []).filter(it => !(key === "meet_or" && OR_DROP.has(kindOf(it)))), notes = data.notes || [], tasks = data.tasks || [];
  // every saved note is its own line in the topic's feed (hub_meeting_notes_feed.sql); an older note a person later extended is hidden
  const notesOf = (d, k) => { const a = notes.filter(n => (d == null || n.day === d) && n.item === k && n.text).sort((x, y) => String(x.at).localeCompare(String(y.at)));
    return a.filter((n, i) => !a.slice(i + 1).some(q => (q.by || "") === (n.by || "") && q.day === n.day && q.text !== n.text && q.text.startsWith(n.text.trim()))); };
  const noteFor = (d, k) => { const a = notesOf(d, k); return a[a.length - 1]; };
  const tm = a => { try { return new Date(a).toLocaleString([], { month:"short", day:"numeric", hour:"numeric", minute:"2-digit" }); } catch(e){ return ""; } };
  const past = [...new Set(notes.map(n => n.day))].filter(d => d < day).sort().reverse();
  const stOf = n => n && n.text ? (n.state || "covered") : "";
  const stItem = it => stOf(noteFor(day, it.key));
  const T = today(), wk = addDays(T, 7);
  const open = tasks.filter(t => !t.done_at && !t.off), done = tasks.filter(t => t.done_at);
  const overdue = open.filter(t => t.due && t.due < T);
  const covered = items.filter(it => stItem(it) === "covered").length;
  const waiting = items.filter(it => /^(waiting|scheduled)$/.test(stItem(it))).length;
  const pill = st => st === "covered" ? `<span class="mpill ok">✓ Covered</span>` : st === "waiting" ? `<span class="mpill wait">⏳ Waiting on owner</span>` : st === "scheduled" ? `<span class="mpill wait">🗓 Scheduled</span>` : `<span class="mpill todo">To cover</span>`;
  const dueTxt = t => !t.due ? "" : t.due < T ? `<span class="mred">Overdue · ${esc(fmt(t.due))}</span>` : t.due === T ? `<span class="mamb">Due today</span>` : "Due " + esc(fmt(t.due));
  const taskRow = t => `<div class="tk${t.done_at ? " done" : ""}" data-trow="${t.id}" title="Open: notes, files and scheduling"><input type="checkbox" data-tdone="${t.id}" ${t.done_at ? "checked" : ""} aria-label="Done">
      <div style="flex:1"><span class="tx">${esc(t.text)}</span><small>${[t.who ? "👤 " + esc(t.who) : "No one yet", dueTxt(t), t.item_title && !MX.open ? esc(short(t.item_title, 60)) : "",
        t.done_at ? "Done" + (t.done_by ? " by " + esc(t.done_by) : "") : "Added " + esc(fmt(t.day)) + (t.created_by ? " by " + esc(t.created_by) : "")].filter(Boolean).join(" · ")}${tExtra(t)}</small></div><button class="btn small tked" data-tedit="${t.id}" title="Edit, notes and files">✎</button></div>`;
  const pplOpts = sel => `<option value="">Who?</option>` + (MX.tp[key] || []).map(p => `<option value="${esc(p.id)}"${sel === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("");
  const taskForm = (k, title, pre) => `<div class="mtask" data-tform="${esc(k)}" data-ttitle="${esc(title || "")}"><input placeholder="New task: what needs to happen" data-tf="text" value="${esc(pre ? pre.text : "")}">
      <select data-tf="who" aria-label="Who">${pplOpts(pre && pre.who)}</select><input type="date" data-tf="due" value="${esc(pre && pre.due || "")}"><button class="btn small primary" data-tadd="${esc(k)}">+ Add task</button></div>`;
  const q = MX.q.trim().toLowerCase();
  const shown = items.filter(it => { const st = stItem(it); if(st === "covered") return false;
    if(MX.filt === "todo" && st) return false; if(MX.filt === "cov" && st !== "covered") return false; if(MX.filt === "wait" && !/^(waiting|scheduled)$/.test(st)) return false;
    if(MX.filt === "tasks" && !open.some(t => t.item_key === it.key)) return false;
    return !q || [it.title, it.grp, (it.lines || []).join(" "), it.ask].join(" ").toLowerCase().includes(q); });
  const fbtn = (k, l, n) => `<button class="mft${MX.filt === k ? " on" : ""}" data-filt="${k}">${l} <span>${n}</span></button>`;
﻿  /* ---------- Owner Relations layout (Jeff 2026-11-16; see OR_BLOCKS above) ---------- */
  /* licensing for a topic's home (Jeff 2026-11-24): Property Set Up / leaving = its Launch Pad job's homes, else the home code in the title */
  const LIC = key === "meet_or" ? (data.lic || null) : null;
  const licRecsFor = it => { if(!LIC || it.lich) return []; let codes = [];
    if(isPsu(it)){ const j = (LIC.jobs || []).find(x => String(x.job) === String(it.key).split(":")[1]); codes = j ? ((j.codes || []).length ? j.codes : [j.code]) : [psuInfo(it).home]; }
    else { const h = homeOf(it) || (kindOf(it) === "sale" ? String(it.title || "") : ""); if(h) codes = [h]; }
    const cs = new Set(codes.filter(Boolean).map(licCmp)); return LIC.recs.filter(r => cs.has(licCmp(r.code))); };
  const licTag = it => { const rs = licRecsFor(it).filter(r => r.c.g === "today"); return rs.length ? "📄 License: " + rs[0].c.sh + (rs.length > 1 ? " +" + (rs.length - 1) : "") : ""; };
  const licNote = r => (LIC.notes || []).find(n => n.code === r.code && (!n.license_id || n.license_id === r.id));
  const licRow = (r, tag) => { const n = licNote(r), hot = r.c.g === "today", ps = tag ? licJobs(LIC, r.code)[0] : null;
    return `<div class="lichr${hot ? " hot" : ""}"><div><b>${esc(r.code)}</b><span class="muted"> · ${esc(r.kname)}${r.lic_no ? " · # " + esc(r.lic_no) : ""}</span>${ps ? `<span class="ortag ${ps.kind === "sale" ? "sale" : ps.kind === "off" ? "due" : "new"}">${esc(LIC_PSU[ps.kind] || "In Property Set Up")}</span>` : ""}</div>
      <div class="lichw">${hot ? "⚠️ " : ""}${esc(r.c.why)}</div>${n ? `<small class="muted">💬 ${esc(n.src === "import" ? "Sheet note" : String(n.by_name || "Note").split(" ")[0] + " · " + licD(String(n.at).slice(0, 10)))}: ${esc(short(String(n.note || "").replace(/^On the .*? sheet: /, ""), 240))}</small>` : ""}</div>`; };
  function licBox(it, onlyToday){
    try {
      if(!LIC || it.lich) return "";
      let rs = licRecsFor(it); const hot = rs.filter(r => r.c.g === "today");
      if(onlyToday && !hot.length) return "";
      if(!rs.length){ if(!isPsu(it) || !licNeeds(it)) return "";
        return `<div class="mbox lichb"><b>📄 Licensing</b><p class="muted" style="margin:4px 0 0;font-size:13px">No license on file for ${esc(psuInfo(it).home)} yet.</p>${lpNote(it)}<div class="macts"><a class="btn small" href="#/licensing">📄 Open the Licenses page</a></div></div>`; }
      rs = rs.slice().sort((a, c) => (c.c.g === "today") - (a.c.g === "today") || LIC_KORD.indexOf(a.kind) - LIC_KORD.indexOf(c.kind));
      return `<div class="mbox lichb${hot.length ? " hot" : ""}"><b>📄 Licensing${hot.length ? " · heads-up" : ""}</b>${rs.map(r => licRow(r)).join("")}${lpNote(it)}<div class="macts"><a class="btn small" href="#/licensing">📄 Open the Licenses page</a></div></div>`;
    } catch(e){ return ""; }
  }
  /* ...and into the home's Launch Pad meeting notes (Jeff 2026-11-24 "Yes, save it there"): one "📄 Licensing:" line, first in the note
     saved when the home is saved or marked covered in this meeting (Save to Launch Pad, ✓ Covered → next, ✓ on the row), only when it
     changed since the last one saved, so Launch Pad doesn't get the same line every week. meeting_psu_note also marks the topic covered,
     so nothing is saved just by opening the page. */
  const LIC_LP = "📄 Licensing: ";
  const licNeeds = it => /^(str|lease)$/.test(((LIC && LIC.jobs || []).find(x => String(x.job) === String(it.key).split(":")[1]) || {}).kind || "");   // nightly / lease set-ups need a license; 2nd homes don't
  const licLine = it => { try { if(!LIC || !isPsu(it)) return ""; const rs = licRecsFor(it).slice().sort((a, c) => LIC_KORD.indexOf(a.kind) - LIC_KORD.indexOf(c.kind));
    if(!rs.length) return licNeeds(it) ? LIC_LP + "no license on file yet" : "";
    return LIC_LP + rs.map(r => r.kname + (r.lic_no ? " #" + r.lic_no : "") + " — " + String(r.c.why).replace(/\s*\(\d+ days?\)/, "")).join("; "); } catch(e){ return ""; } };
  const licLast = it => { const out = [], job = String(it.key).split(":")[1];
    const take = (d, t) => String(t || "").split("\n").forEach(l => { l = l.trim(); if(l.startsWith(LIC_LP)) out.push({ d, t:l.replace(/\s*\((saved to Launch Pad|hub|[A-Z][a-z]+)\)$/, "") }); });
    (MX.psu[job] || []).forEach(e => take(e.day, e.text)); notesOf(null, it.key).forEach(n => take(n.day, n.text));
    return out.sort((a, b) => String(b.d).localeCompare(String(a.d)))[0] || null; };
  const licToSave = it => { const l = licLine(it), last = l ? licLast(it) : null; return l && !(last && last.t === l) ? l : ""; };
  const licWith = (it, text) => [licToSave(it), String(text || "").trim()].filter(Boolean).join("\n");
  const lpNote = it => { if(!isPsu(it) || !licLine(it)) return ""; const last = licLast(it);
    return licToSave(it) ? `<small class="muted lichlp">📝 This goes into ${esc(psuInfo(it).home)}'s Launch Pad meeting notes when you save a note or mark it covered.</small>`
      : `<small class="muted lichlp">✓ In the Launch Pad meeting notes (${esc(licD(last.d))})</small>`; };
  function licList(){
    try {
      if(!LIC) return "";
      return `<p class="muted lichsum">From Licensing ▸ Licensing work, the "Do today" list. A heads-up for owner talk: for sale, leaving, expired and failed inspections are the ones an owner may need to hear about.${LIC.renew ? " " + LIC.renew + " more renew in the next 60 days." : ""}</p>
        <div class="mbox lichb">${LIC.today.map(r => licRow(r, true)).join("")}</div>`;
    } catch(e){ return ""; }
  }
  let orNum = 6;
  const orPrep = () => ((data.or || {}).prep || {});
  const dshort2 = d => d ? new Date(String(d).slice(0, 10) + "T12:00").toLocaleDateString(undefined, { month:"short", day:"numeric" }) : "";
  /* why a topic is up this week; nothing in tags = it folds into "Nothing new since <last meeting>" */
  function orWhy(it, OR){
    const k = kindOf(it), p = orPrep()[it.key], st = stItem(it), tags = [], tk = open.filter(t => t.item_key === it.key);
    const prevDay = OR.prev_day || past[0] || null, since = prevDay || addDays(day, -7), until = addDays(day, 7);
    if(p && p.mark === "must") tags.push(["must", "★ Must talk"]);
    if(/^(psu|off)$/.test(k)){ const lt = licTag(it); if(lt) tags.push(["due", lt]); }   // licensing heads-up (Jeff 2026-11-24)
    if(/^(waiting|scheduled)$/.test(st)) tags.push(["wait", st === "waiting" ? "⏳ Waiting on owner" : "🗓 Scheduled"]);
    if(tk.some(t => t.due && t.due <= day)) tags.push(["due", "☐ Task due"]);
    else if(tk.some(t => t.created_at && String(t.created_at).slice(0, 10) > since)) tags.push(["chg", "☐ New task"]);
    if(notesOf(day, it.key).length) tags.push(["chg", "📝 Note this week"]);
    if(k === "sale"){ const x = it.sale || {}, z = x.zillow || {};
      if(z.listed_on && String(z.listed_on).slice(0, 10) > since) tags.push(["sale", "🆕 Just listed"]);
      if(z.price_change && z.price_change_date && String(z.price_change_date).slice(0, 10) > since) tags.push(["sale", z.price_change < 0 ? "▼ Price cut" : "▲ Price up"]);
      (x.shows || []).forEach(sh => { const d0 = String(sh.day || "").slice(0, 10); if(d0 > since && d0 <= until) tags.push(["sale", (/open house/i.test(sh.name || "") ? "🏠 Open house " : "👀 Showing ") + dshort2(d0)]); });
      let oh = z.open_house; if(typeof oh === "string"){ try { oh = JSON.parse(oh); } catch(e){ oh = null; } }
      const od = oh && String(oh.start_date || "").slice(0, 10); if(od && od > since && od <= until) tags.push(["sale", "🏠 Open house " + dshort2(od)]); }
    if(OR.prev_day){ if(!(it.key in (OR.prev_sigs || {}))) tags.push(["new", "🆕 New"]);
      else if(OR.prev_sigs[it.key] !== orSig(it)) tags.push(["chg", "✏️ Changed since " + dshort2(OR.prev_day)]); }
    else if(k !== "sale" && (!prevDay || !notesOf(prevDay, it.key).length)) tags.push(["new", prevDay ? "Not covered " + dshort2(prevDay) : "🆕 New"]);
    const seen = new Set(), t2 = tags.filter(([, l]) => !seen.has(l) && seen.add(l));
    return { tags:t2, must:!!(p && p.mark === "must"), skip:!!(p && p.mark === "skip"), show:t2.length > 0 || OR_ALWAYS.has(k) };
  }
  function orNextUp(it, tk, P){
    tk = tk.slice().sort((a, b) => String(a.due || "9999").localeCompare(String(b.due || "9999")));
    if(tk.length){ const t = tk[0]; return `<b>${esc(t.text)}</b><span class="muted"> · ${esc(t.who || "No one yet")}${t.due ? " · " : ""}</span>${dueTxt(t)}${tk.length > 1 ? `<span class="muted"> · +${tk.length - 1} more task${tk.length > 2 ? "s" : ""}</span>` : ""}`; }
    if(P && P.next[0]) return esc(P.next[0]) + `<span class="muted"> (Launch Pad)</span>`;
    const ln = (it.lines || []).find(l => /^Next: /.test(l || "")); if(ln) return esc(ln.slice(6));
    const sx = it.sale && it.sale.setup; if(sx && sx.next) return esc(sx.next) + `<span class="muted"> (Launch Pad)</span>`;
    return "";
  }
  function orHist(it){
    const AUTO = /^(Covered in the meeting\.?|Brought back to the agenda\.?)$/i, all = notesOf(null, it.key);
    const cov = [...new Set(all.filter(n => n.state === "covered").map(n => n.day))].sort().reverse()[0] || null;
    let rows = all.filter(n => !AUTO.test(String(n.text || "").trim())).map(n => ({ d:n.day, by:n.by || "Someone", tx:n.text, src:"" }));
    if(isPsu(it)) (MX.psu[String(it.key).split(":")[1]] || []).forEach(e => rows.push({ d:e.day, by:e.by || e.src || "Launch Pad", tx:e.text, src:"Launch Pad" }));
    rows = rows.filter((r, i) => rows.findIndex(q => q.d === r.d && String(q.tx).replace(/\s*\([^)]*\)\s*$/, "") === String(r.tx).replace(/\s*\([^)]*\)\s*$/, "")) === i)
      .sort((a, b) => String(b.d).localeCompare(String(a.d)));
    const full = !!MX.orh[it.key], vis = full ? rows : rows.slice(0, 3);
    return `<div class="orhist"><div class="orhh">History · ${rows.length} note${rows.length === 1 ? "" : "s"}${cov ? " · last covered " + esc(dshort2(cov)) : ""}</div>
      ${vis.map(r => `<div class="orhr"><span class="orhdt">${esc(dshort2(r.d))}</span><div><b>${esc(r.by)}</b>${r.src ? `<span class="muted"> · ${esc(r.src)}</span>` : ""}<div>${esc(short(r.tx, 420))}</div></div></div>`).join("") || `<p class="muted ornone">No notes yet.</p>`}
      ${rows.length > 3 ? `<button class="orhall" data-orh="${esc(it.key)}">${full ? "Show less" : "Show all " + rows.length}</button>` : ""}</div>`;
  }
  /* compact row (Jeff 2026-11-16: "a lot of scrolling ... i like the expanding window"): one line + a "next" line; tap = side window */
  function orTags(it, W){
    const P = isPsu(it) ? psuInfo(it) : null, tags = [...W.tags];
    const nh = P && items.find(x => kindOf(x) === "new" && homeOf(x) === P.home);
    if(nh){ const m0 = ((nh.lines || [])[0] || "").match(/\((\d+) days\)/); tags.push(["new", "🆕 New home" + (m0 ? " · " + m0[1] + " days" : "")]); }
    const lt = licTag(it); if(lt && !tags.some(t => t[1] === lt)) tags.splice(tags[0] && tags[0][0] === "must" ? 1 : 0, 0, ["due", lt]);   // licensing heads-up (Jeff 2026-11-24)
    return tags;
  }
  function orLine(it, W){
    const k = kindOf(it), st = stItem(it), tk = open.filter(t => t.item_key === it.key), P = isPsu(it) ? psuInfo(it) : null, S = k === "sale" ? saleOf(it) : null;
    const own = P ? P.owner : ownerOf(it), title = P ? P.home : S ? S.home : it.title, pp = orPrep()[it.key];
    const ic = P ? psuIcon(it) : S ? "🏷️" : { behind:"📉", big:"🛠", ofb:"📞", ownerstays:"🧳", new:"🆕", lich:"📄" }[k] || "•";
    const bg = W.must ? "#c2410c" : P ? psuColor(P.pct) : S ? (S.hot ? "#c2410c" : "#3c5f12") : k === "lich" ? "#b45309" : /^(waiting|scheduled)$/.test(st) ? "#c98a16" : "#5b6b84";
    const tags = orTags(it, W).slice(0, 2).map(([c, l]) => `<span class="ortag ${c}">${esc(l)}</span>`).join("");
    const nt = tk.slice().sort((a, b) => String(a.due || "9999").localeCompare(String(b.due || "9999")))[0];
    const ln = (it.lines || []).find(l => /^Next: /.test(l || "")), fact = (it.lines || []).filter(l => l && !/^Owner: /.test(l) && !/^Next: /.test(l))[0] || "";
    const sub = pp && pp.note ? "📌 " + esc(short(orTxt(pp.note), 120))
      : nt ? "👉 " + esc(short(nt.text, 110)) + `<span class="muted"> · ${esc(nt.who || "No one yet")}${nt.due ? " · " + esc(fmt(nt.due)) : ""}</span>`
      : P ? (P.next[0] ? "👉 " + esc(short(P.next[0], 120)) : esc(P.kind))
      : S ? esc([S.listed, S.mls ? "MLS # " + S.mls : "", S.agent || S.broker || ""].filter(Boolean).join(" · "))
      : it.lichSum ? esc(it.lichSum) : ln ? "👉 " + esc(short(ln.slice(6), 120)) : esc(short(fact, 130));
    const right = P ? `<b>${P.pct}%</b>` : S && S.price ? `<span class="mprice">${esc(S.price)}</span>` : "";
    return `<div class="mpsur orl${W.must ? " must" : ""}" data-open="${esc(it.key)}" tabindex="0" role="button"><i style="background:${bg}">${ic}</i>
      <div class="mpsum"><div class="mpsut"><span class="orlt"><b>${esc(title)}</b>${own ? `<span class="muted"> · ${esc(own)}</span>` : ""}${st ? " " + pill(st) : ""}${tags}</span>
        <span class="mrc">${right}<button class="orib${W.must ? " on" : ""}" data-prep="must" data-pk="${esc(it.key)}" title="Must talk">★</button><button class="orib" data-prep="skip" data-pk="${esc(it.key)}" title="Skip this week">⏭</button>${st !== "covered" ? `<button class="orib" data-quick="${esc(it.key)}" title="Mark covered">✓</button>` : ""}</span></div>
        ${P ? `<div class="mpsub orbar"><i style="width:${P.pct}%;background:${psuColor(P.pct)}"></i></div>` : S && S.pills.length ? `<div class="mhl">${S.pills.join("")}</div>` : ""}
        <small class="muted orls">${sub}</small></div></div>`;
  }
  /* top of the side window's Overview: why it's up, prep note, Next up, history (what the big cards showed) */
  function orPanelSimple(it, rest){
    const pp = orPrep()[it.key], pn = pp && pp.note ? orTxt(pp.note) : "";
    const bl = t => { t = String(t); const m = t.match(/^([^·•]{3,90}?):\s+([\s\S]*)$/), head = m && /·|•/.test(m[2]) ? m[1] : "", body = head ? m[2] : t;
      const parts = body.split(/\s+·\s+|\s*•\s*/).map(x => x.trim()).filter(Boolean);
      return (head ? `<div class="orpvh">${esc(head)}:</div>` : "") + (parts.length > 1 ? `<ul class="orpvl">${parts.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="orpvp">${esc(body)}</p>`); };
    const lines = it.lich ? [] : (it.lines || []).filter(l => l && !/^Owner: /.test(l) && !(pn && pn.includes(String(l).trim().slice(0, 50))));
    const AUTO = /^(Covered in the meeting\.?|Brought back to the agenda\.?|Still waiting\.?)$/i;
    const hist = notesOf(null, it.key).filter(n => !AUTO.test(String(n.text || "").trim())).slice(-3), dv = ST.drafts[key + "|" + it.key];
    return `<div class="orpv">${pn ? bl(pn) : ""}${lines.map(bl).join("")}
      ${hist.length ? `<div class="orpvn0"><b>Earlier notes</b>${hist.map(n => `<div><span class="muted">${esc(dshort2(n.day))} · ${esc(n.by || "Someone")}:</span> ${esc(n.text)}</div>`).join("")}</div>` : ""}
      <div class="orpvbox"><textarea id="orpvn" rows="3" placeholder="Quick note: what did we decide? Who does it?">${esc(dv != null ? dv : "")}</textarea>
        <div class="macts"><button class="btn primary" id="orpvd">✓ Done</button><button class="btn" id="orpvw">⏳ Still waiting</button><span class="muted" style="font-size:12.5px">Ctrl+Enter = Done</span></div></div>
      <details class="orpvm"><summary>More: next steps, history, Breezeway, message someone</summary>${rest}</details></div>`;
  }
  function orPanelTop(it){
    const W = orWhy(it, data.or || {}), tk = tasks.filter(t => t.item_key === it.key && !t.off && !t.done_at), P = isPsu(it) ? psuInfo(it) : null, pp = orPrep()[it.key], nx = orNextUp(it, tk, P);
    const tags = orTags(it, W);
    return `${tags.length ? `<div class="ortags" style="margin:0 0 8px">${tags.map(([c, l]) => `<span class="ortag ${c}">${esc(l)}</span>`).join("")}</div>` : ""}
      ${pp && pp.note ? `<div class="orprepn" style="margin-bottom:8px">📌 ${esc(orTxt(pp.note))}<span class="muted"> · ${esc(pp.by || "")}</span></div>` : ""}
      <div class="ornx" style="margin-bottom:10px">👉 <b>Next up:</b> ${nx || `<span class="muted">Nothing written yet. Add a task on Next steps.</span>`}</div>
      <div class="mbox">${orHist(it)}</div>`;
  }
  /* ‹ Prev · n of N · Next › and "✓ Covered → next" in the side window header (Jeff 2026-11-16) */
  function orNav(it){
    const list = MX.orOrder.includes(it.key) ? MX.orOrder : MX.orAll, i = list.indexOf(it.key);
    if(i < 0) return "";
    return `<div class="ornav"><button class="btn small" data-ornav="-1"${i ? "" : " disabled"} title="Previous topic (←)">‹ Prev</button><span class="muted">${i + 1} of ${list.length}</span>
      <button class="btn small" data-ornav="1"${i < list.length - 1 ? "" : " disabled"} title="Next topic (→)">Next ›</button>${stItem(it) !== "covered" ? `<button class="btn small primary" data-orcov title="Saves what's typed in the note box (or 'Covered'), then opens the next topic">✓ Covered → next</button>` : ""}</div>`;
  }
  function orPanelWire(o, it){
    const list = MX.orOrder.includes(it.key) ? MX.orOrder : MX.orAll, i = list.indexOf(it.key);
    const go = k => { if(!k) return; MX.open = k; MX.tab = "ov"; MX.tf = "all"; MX.bwopen = false; MX.chg = null; panel(); };
    o.querySelectorAll("[data-ornav]").forEach(b => b.onclick = () => go(list[i + +b.dataset.ornav]));
    o.querySelectorAll("[data-orh]").forEach(b => b.onclick = e => { e.stopPropagation(); MX.orh[b.dataset.orh] = !MX.orh[b.dataset.orh]; panel(); });
    const cv = o.querySelector("[data-orcov]");
    if(cv) cv.onclick = async () => { cv.disabled = true; cv.textContent = "Saving…";
      const ta = o.querySelector(`textarea[data-note="${CSS.escape(it.key)}"]`), pn = o.querySelector("#mpsun");
      let r = null;
      const lpT = isPsu(it) ? licWith(it, pn ? pn.value : "") : "";
      if(lpT) r = await sb.rpc("meeting_psu_note", { p_meet:key, p_day:day, p_job:String(it.key).split(":")[1], p_text:lpT });
      if(!r || !r.error) r = await sb.rpc("meeting_note", { p_meet:key, p_day:day, p_item:it.key, p_text:(ta && ta.value.trim()) || "Covered in the meeting.", p_state:"covered" });
      if(r.error){ cv.disabled = false; cv.textContent = "✓ Covered → next"; return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message)); }
      delete ST.drafts[key + "|" + it.key];
      const nx = list[i + 1] || (i > 0 ? list[i - 1] : null);
      MX.open = nx; MX.tab = "ov"; MX.tf = "all"; MX.bwopen = false; MX.chg = null;
      if(!nx) document.getElementById("mpov")?.remove();
      redraw(); };
    if(!window._orKeys){ window._orKeys = 1; document.addEventListener("keydown", e => { const p = document.getElementById("mpov") || document.getElementById("mpovd"); if(!p || !p.querySelector("[data-ornav]")) return;
      if(e.target && e.target.closest && e.target.closest("input,textarea,select")) return;
      if(e.key === "ArrowRight") p.querySelector('[data-ornav="1"]:not([disabled])')?.click(); if(e.key === "ArrowLeft") p.querySelector('[data-ornav="-1"]:not([disabled])')?.click(); }); }
  }
  /* quick list row (Jeff 2026-12-15 round 2: "say it out loud and move on ... quick and easy to go through and add quick notes").
     📣 = the prep note starts with 📣 (set in Monday prep) or the topic is waiting/scheduled: say it, tick it. Everything else: talk it through. */
  const orSay = it => { const pp = orPrep()[it.key]; return !!(pp && orMark(pp.note).say) || /^(waiting|scheduled)$/.test(stItem(it)); };
  const orNote = it => { const pp = orPrep()[it.key]; return orMark(pp && pp.note); };
  const orList = it => orNote(it).lic || kindOf(it) === "lich" || (kindOf(it) === "own" && /licen/i.test(it.grp || "")) ? "lic" : orOnb(it) ? "onb" : "comm";
  function orQuick(it){
    try {
    const k = kindOf(it), P = isPsu(it) ? psuInfo(it) : null, S = k === "sale" ? saleOf(it) : null, pp = orPrep()[it.key], say = orSay(it);
    const title = (P ? P.home + (P.owner ? " · " + P.owner : "") : S ? S.home : it.title).replace(/^Licensing ·\s*/, "");
    const line = pp && pp.note ? orTxt(pp.note)
      : P ? P.pct + "% set up" + (P.next[0] ? " · next: " + P.next[0] : "") : S ? [S.price, S.listed].filter(Boolean).join(" · ")
      : it.lichSum || (it.lines || []).filter(l => l && !/^Owner: /.test(l)).join(" · ");
    const dv = ST.drafts[key + "|" + it.key];
    return `<div class="orq${say ? " say" : ""}"><button class="orqd" data-ocov="${esc(it.key)}" title="Done: saves your note (if any) and moves on">✓</button>
      <div class="orqm"><b>${esc(title)}</b>${line ? `<div class="orql">${orTkt(esc(short(line, 420)))}</div>` : ""}</div>
      <input class="orqn" data-note="${esc(it.key)}" data-qn="${esc(it.key)}" placeholder="${say ? "Note (optional)" : "Quick note, Enter = done"}" value="${esc(dv != null ? dv : "")}">
      <button class="orib" data-owait="${esc(it.key)}" title="Still waiting: keeps it for next week">⏳</button><button class="orib orqo" data-open="${esc(it.key)}" title="Everything on this topic: tasks, Slack, history">Open</button></div>`;
    } catch(e){ return orLine(it, { tags:[], must:false, skip:false }); }
  }
  /* compact card for the outline view (Jeff 2026-12-15: "like the Maintenance meeting outline, just much more compact") */
  function orCard(it, W){
    try {
    const k = kindOf(it), st = stItem(it), P = isPsu(it) ? psuInfo(it) : null, S = k === "sale" ? saleOf(it) : null, pp = orPrep()[it.key];
    const own = P ? P.owner : ownerOf(it), title = P ? P.home : S ? S.home : it.title;
    const ic = P ? psuIcon(it) : S ? "🏷️" : { behind:"📉", big:"🛠", ofb:"📞", ownerstays:"🧳", new:"🆕", lich:"📄" }[k] || "💬";
    const tags = orTags(it, W).filter(t => t[0] !== "must").slice(0, 2).map(([c, l]) => `<span class="ortag ${c}">${esc(l)}</span>`).join("");
    const tk = tasks.filter(t => t.item_key === it.key && !t.off && !t.done_at), nx = orNextUp(it, tk, P);
    const AUTO = /^(Covered in the meeting\.?|Brought back to the agenda\.?)$/i;
    const hist = notesOf(null, it.key).filter(n => !AUTO.test(String(n.text || "").trim())), last = hist[hist.length - 1];
    const fact = P ? P.pct + "% set up" + (P.next[0] ? " · next: " + P.next[0] : "")
      : S ? [S.price, S.listed].filter(Boolean).join(" · ")
      : it.lichSum || (it.lines || []).filter(l => l && !/^Owner: /.test(l)).join(" · ");
    const dv = ST.drafts[key + "|" + it.key], hOpen = !!MX.orh2[it.key];
    return `<div class="orc2${W.must ? " must" : ""}">
      <div class="orc2h"><i class="orc2i">${ic}</i><div class="orc2tt"><b>${esc(title)}</b>${own ? `<span class="muted"> · ${esc(own)}</span>` : ""}${st ? " " + pill(st) : ""} ${tags}</div>
        <span class="orc2b"><button class="orib${W.must ? " on" : ""}" data-prep="must" data-pk="${esc(it.key)}" title="Must talk">★</button><button class="orib" data-prep="skip" data-pk="${esc(it.key)}" title="Skip this week">⏭</button><button class="orib" data-open="${esc(it.key)}" title="Everything on this topic: tasks, Slack, history">Open ↗</button></span></div>
      ${pp && pp.note ? `<div class="orc2r orc2p">📌 ${esc(orTxt(pp.note))}</div>` : ""}
      ${fact ? `<div class="orc2r orc2f2 muted">${esc(short(fact, 300))}</div>` : ""}
      ${nx ? `<div class="orc2r orc2n">👉 ${nx}</div>` : ""}
      ${last ? `<div class="orc2r orc2l"><span class="muted">${esc(dshort2(last.day))} · ${esc(last.by || "Someone")}:</span> ${esc(short(last.text, 220))}${hist.length > 1 ? ` <button class="orhall" data-oh2="${esc(it.key)}">${hOpen ? "Hide history" : "History (" + hist.length + ")"}</button>` : ""}</div>` : ""}
      ${hOpen ? orHist(it) : ""}
      <div class="orc2w"><textarea data-note="${esc(it.key)}" rows="1" placeholder="What did we decide?">${esc(dv != null ? dv : "")}</textarea><button class="btn small primary" data-ocov="${esc(it.key)}" title="Saves your note (or 'Covered') and marks this topic done">✓ Covered</button><button class="btn small" data-owait="${esc(it.key)}" title="Saves your note and marks it waiting on the owner">⏳ Waiting</button></div>
    </div>`;
    } catch(e){ return orLine(it, W); }
  }
  function orRow(it, W, mode){
    const P = isPsu(it) ? psuInfo(it) : null, S = kindOf(it) === "sale" ? saleOf(it) : null, pp = orPrep()[it.key];
    const t = P ? P.home + (P.owner ? " · " + P.owner : "") : it.title + (ownerOf(it) ? " · " + ownerOf(it) : "");
    const sub = P ? P.pct + "% · Next: " + (P.next[0] || "-") : S ? [S.price || "Not on Zillow", S.listed].filter(Boolean).join(" · ") : it.lichSum || (it.lines || []).filter(l => l && !/^Owner: /.test(l))[0] || "";
    const tg = mode === "prep" ? (W.tags.length ? W.tags.map(([c, l]) => `<span class="ortag ${c}">${esc(l)}</span>`).join(" ") : `<span class="muted" style="font-size:12px">Nothing new</span>`) : "";
    const btns = mode === "skip" ? `<button class="btn small" data-prep="none" data-pk="${esc(it.key)}">Undo skip</button>`
      : `<button class="btn small orpb${W.must ? " on" : ""}" data-prep="must" data-pk="${esc(it.key)}">★ Must talk</button>` +
        (mode === "prep" ? `<button class="btn small orpb${W.skip ? " on" : ""}" data-prep="skip" data-pk="${esc(it.key)}">⏭ Skip</button><button class="btn small" data-prepnote="${esc(it.key)}" title="A reminder that shows on the card">📌${pp && pp.note ? " ✓" : ""}</button>` : "");
    return `<div class="orrow" data-open="${esc(it.key)}" tabindex="0" role="button"><div style="min-width:0"><b>${esc(t)}</b>${tg ? " " + tg : ""}<small class="muted">${esc(short(sub, 150))}${pp && pp.note ? " · 📌 " + esc(short(orTxt(pp.note), 80)) : ""}</small></div><span class="orrb">${btns}</span></div>`;
  }
  function orBody(){
    orCss();
    const OR = data.or || {};
    if(OR._day && OR._day !== day && !MX.orLoading){ MX.orLoading = 1; orState().then(() => { MX.orLoading = 0; render(v, key, data, ppl); }); }
    const prevDay = OR.prev_day || past[0] || null, noFold = !!MX.q.trim() || MX.filt !== "all";
    const bare = h => String(h || "").replace(/^(2H|L|M)-/, ""), psuHomes = new Set(items.filter(isPsu).map(it => bare(psuInfo(it).home)));
    const blocks = OR_BLOCKS.map(b => Object.assign({ items:[] }, b)).concat([{ t:"Other topics", min:0, kinds:null, items:[] }]);
    shown.forEach(it => { const k = kindOf(it);
      if(k === "new" && psuHomes.has(bare(homeOf(it)))) return;   // already a Property Set Up card: shows there as a "New home" tag
      (blocks.find(b => b.kinds && b.kinds.includes(k)) || blocks[blocks.length - 1]).items.push(it); });
    const used = blocks.filter(b => b.items.length || (b.kinds && !noFold));
    let nTalk = 0, nFold = 0, nMust = 0, nSkip = 0, out = "", n = 0;
    const head = b => `<h3 class="mg orhd"><span class="ornum">${++n}</span>${esc(b.t)}<span class="muted orhm">${b.min ? b.min + " min · " : ""}${b.items.length} topic${b.items.length === 1 ? "" : "s"}</span>${b.kinds && b.kinds.includes("psu") ? `<a class="muted" href="#/property_setup" style="font-size:12.5px;font-weight:400">Open Launch Pad ↗</a>` : ""}</h3>`;
    if(MX.prep){
      out += `<div class="card orprep"><b>📋 Monday prep for ${esc(fmt(day))}</b><p>Go down the list. <b>★ Must talk</b> puts a topic first in its section. <b>⏭ Skip</b> folds it away for this week. <b>📌</b> adds a reminder that shows on the card. Tap a row to open it. When you're done, tap <b>✓ Done prepping</b> at the top.</p></div>`;
      MX.orOrder = MX.orAll = used.flatMap(b => b.items.map(it => it.key));
      used.forEach(b => { out += head(b); out += b.items.length ? `<div class="card" style="padding:4px 14px">${b.items.map(it => orRow(it, orWhy(it, OR), "prep")).join("")}</div>` : `<p class="muted ornone">Nothing this week.</p>`; });
      orNum = n + 1; return out;
    }
    let body = ""; const ord = [], allK = [], olRest = [], two = { lic:[], comm:[], onb:[] };
    used.forEach((b, bi) => {
      const W = b.items.map(it => ({ it, W:orWhy(it, OR) })), id = "b" + bi;
      const skip = noFold ? [] : W.filter(x => x.W.skip && !x.W.must), rest = W.filter(x => !skip.includes(x));
      const talk = noFold ? rest : rest.filter(x => x.W.show), fold = noFold ? [] : rest.filter(x => !x.W.show);
      talk.sort((a, c) => (c.W.must ? 1 : 0) - (a.W.must ? 1 : 0));
      nTalk += talk.length; nFold += fold.length; nMust += W.filter(x => x.W.must).length; nSkip += skip.length;
      ord.push(...talk.map(x => x.it.key)); allK.push(...talk.map(x => x.it.key), ...fold.map(x => x.it.key), ...skip.map(x => x.it.key));
      if(MX.oline){   // two sections (Jeff 2026-12-29); everything else waits in one closed fold, sorted by kind
        const rows = [];
        W.forEach(x => { const k = kindOf(x.it), own = k === "own", lastN = own ? noteFor(null, x.it.key) : null,
            fresh = own && !(lastN && lastN.day < day && stOf(lastN) === "covered");   // an added topic stays up until it has been covered
          const up = !(x.W.skip && !x.W.must) && (x.W.must || k === "psu" || fresh || ((own || k === "new") && x.W.show));
          if(k === "lich" && !x.W.must && !x.W.skip){ MX.lich = x; return; }   // the summary only shows when nobody put license topics on the list
          if(up) two[orList(x.it)].push(x); else rows.push(orRow(x.it, x.W, x.W.skip && !x.W.must ? "skip" : "fold")); });
        if(rows.length) olRest.push({ t:b.kinds ? b.t : "Topics from past meetings", rows });
        return; }
      body += head(b);
      body += talk.length ? `<div class="card mpsul orlist">${talk.map(x => orLine(x.it, x.W)).join("")}</div>` : `<p class="muted ornone">${b.items.length ? "Nothing new here this week." : "Nothing this week."}</p>`;
      if(fold.length) body += `<details class="orfold" data-orfold="${id}"${MX.orf[id] ? " open" : ""}><summary>Nothing new since ${esc(prevDay ? fmt(prevDay) : "last week")} (${fold.length})</summary><div>${fold.map(x => orRow(x.it, x.W, "fold")).join("")}</div></details>`;
      if(skip.length) body += `<details class="orfold" data-orfold="${id}s"${MX.orf[id + "s"] ? " open" : ""}><summary>⏭ Skipped this week (${skip.length})</summary><div>${skip.map(x => orRow(x.it, x.W, "skip")).join("")}</div></details>`;
    });
    MX.orOrder = ord; MX.orAll = allK;
    if(MX.oline){
      if(MX.lich){ if(two.lic.length) olRest.push({ t:"Licensing heads-up", rows:[orRow(MX.lich.it, MX.lich.W, "fold")] }); else two.lic.push(MX.lich); MX.lich = null; }
      const rank = x => (orSay(x.it) ? 2 : 0) + (x.W.must ? 0 : 1), far = x => kindOf(x.it) === "psu" ? psuInfo(x.it).pct || 0 : kindOf(x.it) === "new" ? -1 : 200,   // onboarding: newest and least finished homes first
        secs = OR_TWO.map(z => { const l = two[z.id].map((x, i) => [x, i]).sort((p, q) => orNote(p[0].it).no - orNote(q[0].it).no || rank(p[0]) - rank(q[0]) || (z.id === "onb" ? far(p[0]) - far(q[0]) : 0) || p[1] - q[1]).map(p => p[0].it); return Object.assign({ l }, z); });
      const minOf = l => Math.max(1, Math.round(l.reduce((n0, it) => n0 + (orSay(it) ? 0.5 : 2.5), 0))), listed = secs.reduce((n0, z) => n0 + z.l.length, 0), nRest = olRest.reduce((n0, g) => n0 + g.rows.length, 0);
      const mins = secs.reduce((n0, z) => n0 + (z.l.length ? minOf(z.l) : 0), 0) + (open.length ? 2 : 0) + 3;
      MX.orOrder = secs.flatMap(z => z.l.map(it => it.key));
      secs.forEach(z => { body += `<h3 class="mg orhd orqh"><span class="ornum">${z.ic}</span>${esc(z.t)} <span class="muted orhm">${z.l.length ? z.l.length + " · about " + minOf(z.l) + " min" : ""}</span><button class="btn small" data-oradd="${esc(z.t)}">+ Add</button></h3>`
        + (z.l.length ? `<div class="orql2">${z.l.map(orQuick).join("")}</div>` : `<p class="muted ornone">${esc(z.empty)}</p>`); });
      if(nRest) body += `<details class="orfold" data-orfold="olrest"${MX.orf.olrest || MX.q.trim() ? " open" : ""}><summary>Not for today (${nRest})</summary><div>${olRest.map((g, gi) => `<details class="orsub" data-orfold="olr${gi}"${MX.orf["olr" + gi] || MX.q.trim() ? " open" : ""}><summary>${esc(g.t)} <span class="muted">${g.rows.length}</span></summary><div>${g.rows.join("")}</div></details>`).join("")}</div></details>`;
      out += `<div class="orsum ol1">${listed ? `<b>${listed}</b> to go · about <b>${mins} min</b>` : `<b>All done</b>`}${covered ? ` · ${covered} covered` : ""} · ${open.length} open task${open.length === 1 ? "" : "s"}${overdue.length ? ` (<span style="color:#b42318">${overdue.length} overdue</span>)` : ""}${prevDay ? ` · last met ${esc(dshort2(prevDay))}` : ""}</div>`;
      orNum = n + 1; return out + body; }
    const plan = used.reduce((s, b) => s + (b.min || 0), 0) + 10;
    /* one summary line instead of the 4 tiles (Jeff 2026-11-16: "Yes, shrink it") */
    const firstNote = !OR.prev_day && prevDay && !noFold ? "This week: topics covered on " + fmt(prevDay) + " with no new note or task are folded. From next week the hub also checks each topic's facts against last Tuesday's." : "";
    out += `<div class="orsum"${firstNote ? ` title="${esc(firstNote)}"` : ""}><b>${nTalk}</b> to talk about · ${covered} of ${items.length} covered${waiting ? ` · ${waiting} waiting` : ""} · ${open.length} open task${open.length === 1 ? "" : "s"}${nFold ? ` · ${nFold} folded` : ""}${nMust ? ` · ★ ${nMust} must talk` : ""}${nSkip ? ` · ⏭ ${nSkip} skipped` : ""} · ${plan} min${prevDay ? ` · last met ${esc(dshort2(prevDay))}` : ""}${firstNote ? ` <span class="muted" style="cursor:help">ⓘ</span>` : ""}</div>`;
    orNum = n + 1;
    return out + body;
  }
  async function orState(){ try { const s = await sb.rpc("meeting_or_state", { p_meet:key, p_day:day }); if(!s.error) data.or = Object.assign(s.data || {}, { _day:day }); } catch(e){} }
  function orSnap(){
    if(day < T || !items.length || !data.or || !("prep" in data.or)) return;   // only for the coming meeting, and only once the prep table exists
    const sigs = {}; items.forEach(it => sigs[it.key] = orSig(it));
    const all = JSON.stringify(sigs), mk = key + "|" + day; if(MX.orsnap[mk] === all) return; MX.orsnap[mk] = all;
    sb.rpc("meeting_snap_save", { p_meet:key, p_day:day, p_sigs:sigs }).then(() => {}, () => {});
  }
  function orWire(){
    v.querySelectorAll("[data-prep]").forEach(b => b.onclick = async e => { e.stopPropagation(); e.preventDefault();
      const k = b.dataset.pk, cur = orPrep()[k], want = b.dataset.prep, mark = cur && cur.mark === want ? "none" : want;
      b.disabled = true;
      const r = await sb.rpc("meeting_prep_set", { p_meet:key, p_day:day, p_item:k, p_mark:mark, p_note:cur && mark !== "none" ? cur.note : null });
      if(r.error){ b.disabled = false; return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message)); }
      await orState(); render(v, key, data, ppl); });
    v.querySelectorAll("[data-prepnote]").forEach(b => b.onclick = async e => { e.stopPropagation(); e.preventDefault();
      const k = b.dataset.prepnote, cur = orPrep()[k], t = await mmAsk("Reminder for the meeting (shows on the card):", (cur && cur.note) || ""); if(t == null) return;
      const r = await sb.rpc("meeting_prep_set", { p_meet:key, p_day:day, p_item:k, p_mark:cur && cur.mark === "skip" ? "skip" : "must", p_note:t.trim() || null });
      if(r.error) return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message));
      await orState(); render(v, key, data, ppl); });
    v.querySelectorAll("[data-orh]").forEach(b => b.onclick = e => { e.stopPropagation(); MX.orh[b.dataset.orh] = !MX.orh[b.dataset.orh]; render(v, key, data, ppl); });
    v.querySelectorAll("details[data-orfold]").forEach(d => d.ontoggle = () => { MX.orf[d.dataset.orfold] = d.open; });
    v.querySelectorAll("[data-oh2]").forEach(b => b.onclick = e => { e.stopPropagation(); MX.orh2[b.dataset.oh2] = !MX.orh2[b.dataset.oh2]; render(v, key, data, ppl); });
    v.querySelectorAll("[data-ocov],[data-owait]").forEach(b => b.onclick = async e => { e.stopPropagation();
      const cov = "ocov" in b.dataset, k = b.dataset.ocov || b.dataset.owait, it = items.find(x => x.key === k); if(!it) return;
      const ta = v.querySelector(`[data-note="${CSS.escape(k)}"]`), tx = ta ? ta.value.trim() : "";
      if(!cov && !tx && ta && ta.tagName === "TEXTAREA"){ ta.focus(); return; }
      b.disabled = true;
      const lq = cov && isPsu(it) ? licToSave(it) : "";
      if(lq){ const r0 = await sb.rpc("meeting_psu_note", { p_meet:key, p_day:day, p_job:String(it.key).split(":")[1], p_text:lq });
        if(r0.error){ b.disabled = false; return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r0.error) : r0.error.message)); } }
      const r = await sb.rpc("meeting_note", { p_meet:key, p_day:day, p_item:k, p_text:tx || (cov ? "Covered in the meeting." : "Still waiting."), p_state:cov ? "covered" : "waiting" });
      if(r.error){ b.disabled = false; return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message)); }
      delete ST.drafts[key + "|" + k]; redraw(); });
    v.querySelectorAll("input[data-qn]").forEach(i => { i.oninput = () => { ST.drafts[key + "|" + i.dataset.qn] = i.value; };
      i.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); v.querySelector(`[data-ocov="${CSS.escape(i.dataset.qn)}"]`)?.click(); } }; });
    v.querySelectorAll("[data-oradd]").forEach(b => b.onclick = () => { MX.addTo = b.dataset.oradd; $("#mplus")?.click(); });
    const olb = $("#moline"); if(olb) olb.onclick = () => { MX.oline = !MX.oline; MX.filt = "all"; MX.q = ""; try { localStorage.setItem("mm_or_outline", MX.oline ? "1" : "0"); } catch(e){}
      MX.open = null; document.getElementById("mpov")?.remove(); render(v, key, data, ppl); };
    const pb = $("#mprep"); if(pb) pb.onclick = () => { MX.prep = !MX.prep; MX.open = null; document.getElementById("mpov")?.remove(); render(v, key, data, ppl); const pg = v.querySelector(".page"); if(pg) pg.scrollTop = 0; };
    /* split view (Jeff 2026-11-16 picked "list on the left, the topic always open on the right"): pick the first topic when none is open */
    const dk = document.getElementById("ordock");
    if(dk && dk.offsetParent && !MX.prep){
      if(!MX.open || !items.some(x => x.key === MX.open)) MX.open = MX.orOrder[0] || MX.orAll[0] || null;
      if(!MX.open) dk.innerHTML = `<p class="muted" style="padding:20px;margin:0">Pick a topic on the left.</p>`;
      orDockFit(); }
    window._orFitFn = orDockFit;   // also when the page loads narrow and the window is widened later
    if(!window._orFit){ window._orFit = 1; addEventListener("resize", () => window._orFitFn && window._orFitFn()); }
    orSnap();
  }
  function orDockFit(){ const pg = v.querySelector(".page"), dk = document.getElementById("ordock"); if(pg && dk) dk.style.maxHeight = Math.max(320, pg.clientHeight - 16) + "px";
    if(dk && dk.offsetParent && !dk.children.length && !MX.prep){   // window got wide enough for the split view: fill the right side
      if(!MX.open || !items.some(x => x.key === MX.open)) MX.open = MX.orOrder[0] || MX.orAll[0] || null;
      if(MX.open){ document.getElementById("mpov")?.remove(); panel(); } } }
  const tile = (n, l, ic, cls) => `<div class="mtile${cls ? " " + cls : ""}"><div><b>${n}</b><span>${l}</span></div><i>${ic}</i></div>`;
  let h = `<div class="page mtg${key === "meet_or" && !MX.prep ? " orpage" + (MX.oline ? " oroutline" : "") : ""}"><div class="mhead"><div><h2>${esc(m.name)} meeting · ${esc(fmt(day))}</h2>
      <p class="muted">${esc(m.who)} · ${m.nth ? ["first","second","third","fourth","fifth"][m.nth - 1] + " " + DAYS[m.dow] + " of the month" : m.every === 14 ? "every other " + DAYS[m.dow] : "every " + DAYS[m.dow]}${m.when ? ", " + esc(key === "meet_or" ? m.when.replace(/ \(.*\)$/, "") : m.when) : ""}</p></div>
    <div class="mtools">${data.link ? `<a class="btn small primary" href="${esc(data.link.url)}" target="_blank" rel="noopener">▶ Join${data.link.label ? " " + esc(data.link.label) : ""}</a>` : ""}${key === "meet_or" && !MX.prep && MX.oline ? `<details class="ormore"><summary class="btn small">⋯ More</summary><div class="ormb">` : ""}${data.admin ? `<button class="btn small" id="mlink">${data.link ? "Change link" : "+ Join link"}</button>` : ""}<input type="date" id="mday" value="${esc(day)}" aria-label="Meeting date"><button class="btn small" id="mref" title="Refresh">↻${key === "meet_or" && MX.oline ? " Refresh" : ""}</button><button class="btn small" id="mup">📎 Upload recording / notes</button>${key === "meet_or" ? `<button class="btn small${MX.prep ? " primary" : ""}" id="mprep">${MX.prep ? "✓ Done prepping" : "📋 Monday prep"}</button>` : ""}${key === "meet_or" && !MX.prep ? `<button class="btn small" id="moline" title="Switch how the topics are laid out">${MX.oline ? "⧉ Side-by-side" : "☰ Outline"}</button>` : ""}<button class="btn small" id="mprint">Print</button>${key === "meet_or" && !MX.prep && MX.oline ? `</div></details>` : ""}<button class="btn small primary" id="mwrap">✅ Wrap up</button><button class="btn small primary mplus" id="mplus" title="Add a topic or bring back a covered one" aria-label="Add or bring back a topic">+</button></div></div>
    <div class="mtiles">${tile(items.length, "Topics", "📋")}${tile(covered + " / " + items.length, "Covered", "✓", "g")}${tile(waiting, "Waiting / scheduled", "⏳")}${tile(open.length, overdue.length ? `Open tasks · <em>${overdue.length} overdue</em>` : "Open tasks", "☐", overdue.length ? "r" : "")}</div>
    <div class="mprog"><i style="width:${items.length ? covered / items.length * 100 : 0}%"></i></div>
    <div class="mbar"><div class="mfts">${fbtn("all", "All", items.length)}${fbtn("todo", "To cover", items.length - covered - waiting)}${fbtn("wait", "Waiting", waiting)}${fbtn("tasks", "Has tasks", items.filter(it => open.some(t => t.item_key === it.key)).length)}</div>
      <input id="mq" placeholder="🔍 Search topics" value="${esc(MX.q)}"></div>`;
  if(!items.length) h += `<div class="card"><p class="muted" style="margin:0">Nothing came up from the data this week. Use "Anything else" below.</p></div>`;
  if(key === "meet_or") h += (MX.prep || MX.oline ? "" : `<div class="orsplit"><div class="orleft">`) + orBody(); else {
  const grps = {}; shown.forEach(it => (grps[it.grp] = grps[it.grp] || []).push(it));
  Object.keys(grps).forEach(g => {
    if(grps[g].every(isPsu)){
      h += `<h3 class="mg">${esc(g)} <span class="muted">${grps[g].length}</span> <a class="muted" href="#/property_setup" style="font-size:12.5px;font-weight:400">Open Launch Pad ↗</a></h3><div class="card mpsul">`;
      grps[g].forEach(it => { const P = psuInfo(it), st = stItem(it), nt = notesOf(day, it.key).length;
        h += `<div class="mpsur" data-open="${esc(it.key)}" tabindex="0" role="button"><i style="background:${psuColor(P.pct)}">${psuIcon(it)}</i>
          <div class="mpsum"><div class="mpsut"><span><b>${esc(P.home)}</b>${P.owner ? `<span class="muted"> · ${esc(P.owner)}</span>` : ""}${st ? " " + pill(st) : ""}${nt ? ` <span class="mpill">📝 ${nt}</span>` : ""}</span><b>${P.pct}%</b></div>
            <div class="mpsub"><i style="width:${P.pct}%;background:${psuColor(P.pct)}"></i></div>
            <small class="muted">${esc([P.kind, P.done != null ? P.done + " of " + P.total + " steps" : "", P.next[0] ? "Next: " + P.next[0] : ""].filter(Boolean).join(" · "))}</small></div></div>`; });
      h += `</div>`; return; }
    /* every section = small sideways rows (Brandon 2026-11-10: "i like how they are sideways and smaller not such big tiles") */
    const isSale = kindOf(grps[g][0]) === "sale";
    h += `<h3 class="mg">${esc(g)} <span class="muted">${grps[g].length}</span></h3><div class="card mpsul">`;
    grps[g].forEach(it => { const st = stItem(it), nt = notesOf(day, it.key).length, tk = open.filter(t => t.item_key === it.key), od = tk.filter(t => t.due && t.due < T).length, last = noteFor(null, it.key);
      if(isSale){ const S = saleOf(it);
        h += `<div class="mpsur${st === "covered" ? " cov" : ""}" data-open="${esc(it.key)}" tabindex="0" role="button"><i style="background:${S.hot ? "#c2410c" : "#3c5f12"}">🏷️</i>
          <div class="mpsum"><div class="mpsut"><span><b>${esc(S.home)}</b>${S.price ? ` <span class="mprice">${esc(S.price)}</span>` : ""}${st ? " " + pill(st) : ""}${nt ? ` <span class="mpill">📝 ${nt}</span>` : ""}</span><span class="muted" style="font-size:12px;white-space:nowrap">${esc(S.listed)}</span></div>
            <div class="mhl">${S.pills.join("")}</div>
            <small class="muted">${esc([S.mls ? "MLS # " + S.mls : "MLS # —", S.agent || S.broker || "Agent —", S.setup].filter(Boolean).join(" · "))}</small></div></div>`;
        return; }
      const desc = last ? last.text : (it.lines || []).filter(l => l && !/^Owner: /.test(l))[0] || it.ask || "";
      h += `<div class="mpsur mrow2${st === "covered" ? " cov" : ""}" data-open="${esc(it.key)}" tabindex="0" role="button"><i style="background:${st === "covered" ? "#3c7d1e" : /^(waiting|scheduled)$/.test(st) ? "#c98a16" : od ? "#b42318" : "#5b6b84"}">${st === "covered" ? "✓" : /^(waiting|scheduled)$/.test(st) ? "⏳" : od ? "!" : "•"}</i>
        <div class="mpsum"><div class="mpsut"><span><b>${esc(it.title)}</b>${ownerOf(it) ? `<span class="muted"> · 👤 ${esc(ownerOf(it))}</span>` : ""}</span>
          <span class="mrc">${nt ? `<span class="mpill">📝 ${nt}</span>` : ""}${tk.length ? `<span class="mpill${od ? " bad" : ""}">☐ ${tk.length}</span>` : ""}${st !== "covered" ? `<button class="btn small" data-quick="${esc(it.key)}" title="Mark covered (adds a note)">✓</button>` : ""}</span></div>
          <small class="muted">${esc(short(desc, 150))}</small></div></div>`; });
    h += `</div>`; }); }
  if(items.length && !shown.length) h += `<div class="card"><p class="muted" style="margin:0">Nothing matches.</p></div>`;
  h += `<h3 class="mg${key === "meet_or" ? " orhd" : ""}">${key === "meet_or" ? `<span class="ornum">${MX.oline ? "☑" : orNum}</span>${MX.oline ? "Tasks" : `Last week's tasks <span class="muted orhm">5 min ·</span>`}` : "All open tasks"} <span class="muted">${open.length}</span></h3><div class="card" style="padding:8px 14px">
      ${open.length ? open.map(taskRow).join("") : `<p class="muted" style="margin:6px 0">No open tasks.</p>`}
      ${done.length ? `<details><summary class="muted" style="cursor:pointer;padding:6px 0">Done in the last 3 weeks (${done.length})</summary>${done.map(taskRow).join("")}</details>` : ""}
      ${taskForm("", "")}</div>`;
  const gdv = ST.drafts[key + "|_notes"];
  h += `<h3 class="mg${key === "meet_or" ? " orhd" : ""}">${key === "meet_or" ? `<span class="ornum">${MX.oline ? "✍️" : orNum + 1}</span>${MX.oline ? "Anything else" : `Anything else + wrap up <span class="muted orhm">5 min</span>`}` : "Anything else"}</h3><div class="card">${feedHtml(notesOf(day, "_notes"), "_notes")}<textarea data-note="_notes" style="width:100%;min-height:90px" placeholder="Add a note: other topics, ideas, decisions">${esc(gdv != null ? gdv : "")}</textarea>
      <div style="display:flex;gap:8px;align-items:center;margin-top:6px"><button class="btn small primary" data-nsave="_notes">Add note</button><button class="btn small" data-nattach="_notes" title="Attach a photo, PDF or document">📎 Attach</button></div>
      ${past.length ? `<p class="muted" style="margin:10px 0 0;font-size:13px">Past meetings: ${past.slice(0, 12).map(d => `<a href="#" data-mday="${esc(d)}">${esc(fmt(d))}</a>`).join(" · ")}</p>` : ""}</div>
    <p class="muted" style="font-size:12px">Agenda built ${esc(new Date(data.built).toLocaleString())} from hub data. Each topic shows where it came from.</p>${key === "meet_or" && !MX.prep && !MX.oline ? `</div><aside class="orright"><div id="ordock"></div></aside></div>` : ""}</div>`;
  function feedHtml(a, k){ return (a.length ? `<div class="mfeed">${a.map(n => `<div class="mfn"><b>${esc(n.by || "Someone")}${n.mine ? " (you)" : ""}</b><span class="muted"> · ${esc(tm(n.at))}</span><div>${esc(n.text)}</div></div>`).join("")}</div>` : "") + (k == null ? "" : filesHtml(iFiles(k))); }
  v.innerHTML = h;
  if(orKeep){ const pg1 = v.querySelector(".page"); if(pg1) pg1.scrollTop = orKeep; }

  /* ---------- the panel ---------- */
  function panel(){
    document.getElementById("mpov")?.remove();
    const it = items.find(x => x.key === MX.open); if(!it) return;
    const st = stItem(it), tk = tasks.filter(t => t.item_key === it.key && !t.off), tko = tk.filter(t => !t.done_at), sg = suggest(it), dv = ST.drafts[key + "|" + it.key];
    const act = []; notesOf(null, it.key).forEach(n => act.push({ at:n.at, ic:"📝", h:`<b>${esc(n.by || "Someone")}</b> added a note${n.day !== day ? " (" + esc(fmt(n.day)) + " meeting)" : ""}`, b:esc(n.text) }));
    tk.forEach(t => { act.push({ at:t.created_at, ic:"☐", h:`<b>${esc(t.created_by || "Someone")}</b> added a task${t.who ? " for " + esc(t.who) : ""}`, b:esc(t.text) });
      if(t.done_at) act.push({ at:t.done_at, ic:"✅", h:`<b>${esc(t.done_by || "Someone")}</b> finished a task`, b:esc(t.text) }); });
    (MX.bw[key] || []).filter(j => j.item === it.key && j.kind === "job").forEach(j => act.push({ at:new Date(+j.at).toISOString(), ic:"🛠", h:`<b>${esc(j.by || "Someone")}</b> sent a Breezeway task`, b:esc(j.title + " · " + (j.homes || []).map(h => h.home).join(", ")) }));
    act.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    const tabs = [["ov", "Overview", ""], ["nx", "Next steps", tko.length], ["ac", "Activity", act.length]];
    const tfl = t => MX.tf === "all" ? true : MX.tf === "today" ? t.due === T : MX.tf === "week" ? t.due && t.due >= T && t.due <= wk : MX.tf === "over" ? t.due && t.due < T : MX.tf === "done" ? !!t.done_at : true;
    const isOfb = kindOf(it) === "ofb", fid = isOfb ? +String(it.key).split(":")[1] : 0;
    let b = "";
    if(MX.tab === "ov" && kindOf(it) === "sale"){
      const S = saleOf(it), I = S.info || {};
      b = `<div class="mbox"><div class="mpsut"><span style="font-size:20px;font-weight:800">${esc(S.price || "Price not on Zillow")}</span><span class="muted">${esc(S.listed)}</span></div>
          <div class="mhl" style="margin:8px 0">${S.pills.join("") || `<span class="muted" style="font-size:13px">No open house, showing or price change found.</span>`}</div>
          <small class="muted">${esc([S.broker ? "Brokerage: " + S.broker : "", S.z.status || "", S.x.job ? "Job: " + S.x.job : ""].filter(Boolean).join(" · "))}</small>
          ${S.x.setup ? `<div style="margin-top:8px;font-size:13px">Launch Pad sale checklist: <b>${S.x.setup.pct}%</b>${S.x.setup.next ? " · next: " + esc(S.x.setup.next) : ""}</div>` : ""}
          <div class="macts">${S.link ? `<a class="btn small primary" href="${esc(S.link)}" target="_blank" rel="noopener">🏠 Open on Zillow ↗</a>` : ""}${S.x.setup ? `<a class="btn small" href="#/property_setup">🚀 Launch Pad</a>` : ""}</div></div>
        ${licBox(it)}
        <div class="mbox"><b>Listing info</b><p class="muted" style="font-size:12px;margin:0 0 6px">Zillow doesn't share the MLS number or agent, so type them once here.${I.updated_by ? " Last saved by " + esc(I.updated_by) + "." : ""}</p>
          <div class="msale"><label>MLS #<input id="msm" value="${esc(I.mls || "")}"></label><label>Listing agent<input id="msa" value="${esc(I.agent || "")}" placeholder="${esc(S.broker || "")}"></label>
          <label>Agent phone<input id="msp" value="${esc(I.agent_phone || "")}"></label><label>Agent email<input id="mse" value="${esc(I.agent_email || "")}"></label></div>
          <label class="msale1">Note<input id="msn" value="${esc(I.note || "")}" placeholder="e.g. owner wants us to keep renting until closing"></label>
          <div class="macts"><button class="btn small primary" id="mss">Save listing info</button><span class="muted" id="msmsg" style="font-size:13px"></span></div></div>
        ${onBox(it)}
        ${it.ask ? `<div class="msig"><i>✦</i><div><small>Ask everyone</small>${esc(it.ask)}</div></div>` : ""}
        <div class="mbox"><b>Add a note</b>${feedHtml(notesOf(day, it.key), it.key)}<textarea data-note="${esc(it.key)}" placeholder="What was decided, who is doing it, by when">${esc(ST.drafts[key + "|" + it.key] || "")}</textarea>
          <div class="macts"><select data-nstate="${esc(it.key)}" aria-label="Where it stands" style="width:auto">${[["covered","Covered"],["waiting","Waiting on owner"],["scheduled","Scheduled"]].map(([v2, l]) => `<option value="${v2}"${(st || "covered") === v2 ? " selected" : ""}>${l}</option>`).join("")}</select>
          <button class="btn small primary" data-nsave="${esc(it.key)}">Add note</button><button class="btn small" data-nattach="${esc(it.key)}" title="Attach a photo, PDF or document">📎 Attach</button></div></div>
        <p class="msrc">Source: ${esc(it.src || "")} · Showings and open houses from Breezeway tasks</p>`;
    } else if(MX.tab === "ov" && isPsu(it)){
      const P = psuInfo(it), lg = MX.psu[String(it.key).split(":")[1]] || [], dv2 = ST.drafts[key + "|" + it.key];
      /* Launch Pad notes in ONE box (Jeff 2026-11-24: "add notes in the meeting right here so i dont have to leave the page"):
         earlier Launch Pad notes oldest first, today's notes, then the box to type in. A note saved today shows under "Today"
         at once; Launch Pad's copy of today (psu_progress, every 30 min) is left out so it doesn't show twice. */
      const tn = notesOf(day, it.key).map(n => Object.assign({}, n, { text:String(n.text || "").replace(/\s*\(saved to Launch Pad\)\s*$/, "") }));
      const lgE = lg.filter(e => !(e.day === day && tn.length && /^Moose Hub/.test(e.src || ""))).slice().reverse();
      b = `<div class="mbox"><div class="mpsut"><span>${esc(P.kind)}${P.owner ? " · owner " + esc(P.owner) : ""}</span><b>${P.pct}%</b></div>
          <div class="mpsub" style="margin:6px 0"><i style="width:${P.pct}%;background:${psuColor(P.pct)}"></i></div>
          <small class="muted">${P.done != null ? P.done + " of " + P.total + " steps done" : ""}</small>
          ${P.next.length ? `<div style="margin-top:8px"><b style="font-size:13px">Next up</b><ul class="mlines">${P.next.map(n => `<li>${esc(n)}</li>`).join("")}</ul></div>` : ""}</div>
        ${it.ask ? `<div class="msig"><i>✦</i><div><small>Ask everyone</small>${esc(it.ask)}</div></div>` : ""}
        ${licBox(it)}
        <div class="mbox mpsunb"><b>📝 Launch Pad meeting notes</b>
          ${lgE.length ? lgE.map(e => `<div class="mfn" style="margin-top:6px"><b>${esc(fmt(e.day))}</b><span class="muted"> · ${esc(e.src || e.by || "")}</span><div style="white-space:pre-wrap;font-size:13.5px">${esc(e.text)}</div></div>`).join("") : `<p class="muted" style="font-size:13px;margin:6px 0 0">No earlier meeting notes for this home yet.</p>`}
          ${tn.length ? `<div style="margin-top:10px;font-size:13px"><b>Today</b></div>` : ""}${feedHtml(tn, it.key)}
          <textarea id="mpsun" style="margin-top:8px" placeholder="Add a note from today's meeting: what did we say? Who does what?">${esc(dv2 != null ? dv2 : "")}</textarea>
          <div class="macts"><button class="btn small primary" id="mpsus">Save to Launch Pad</button><span class="muted" id="mpsum" style="font-size:13px">Saves on this home's meeting notes in Property Set Up · Ctrl+Enter</span></div></div>
        ${onBox(it)}
        <div class="macts"><a class="btn small primary" href="#/property_setup">🚀 Open in Property Set Up</a></div>
        <p class="msrc">Source: ${esc(it.src || "")}</p>`;
    } else if(MX.tab === "ov"){
      b = `${it.lich ? licList() : (it.lines || []).filter(Boolean).length ? `<ul class="mlines">${it.lines.filter(Boolean).map(l => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}${licBox(it, true)}
        ${it.ask ? `<div class="msig"><i>✦</i><div><small>Decide in the meeting</small>${esc(it.ask)}</div></div>` : ""}
        <p class="msrc">Source: ${esc(it.src || "")}</p>
        ${it.own ? `<div class="macts" style="margin-top:0"><button class="btn small" id="mtoff">🗑 Remove this topic</button></div>` : ""}
        <div class="macts">${it.link ? `<a class="btn small primary" href="${esc(it.link)}"${/^https?:/.test(it.link) ? ` target="_blank" rel="noopener"` : ""}>${esc(PAGENAME[it.link] || (/zillow/.test(it.link) ? "🏠 Open on Zillow ↗" : "Open the page ↗"))}</a>` : ""}${tko.length ? `<button class="btn small" data-ptab="nx">☐ ${tko.length} open task${tko.length > 1 ? "s" : ""}</button>` : ""}${sg.length ? `<button class="btn small" data-ptab="nx">✦ ${sg.length} suggested next step${sg.length > 1 ? "s" : ""}</button>` : ""}
          ${/^(ofb|behind|omb|pf|rule)$/.test(kindOf(it)) ? `<a class="btn small" href="#/rates_set">📈 Open Set rates</a>` : ""}</div>
        ${isOfb ? `<div class="mbox"><b>Owner follow-up</b><textarea id="mofbr" placeholder="What did the owner say? (closes this follow-up on the Rates desk)"></textarea>
          <div class="macts"><button class="btn small primary" id="mofbs">Save the owner's answer</button><span class="muted" style="font-size:13px">or follow up again on</span><input type="date" id="mofbd" value="${esc(addDays(T, 7))}" style="width:auto"><button class="btn small" id="mofbm">Move follow-up</button></div></div>` : ""}
        ${onBox(it)}
        ${bwBox(it)}
        ${msgBox(it)}
        <div class="mbox"><b>Add a note</b>${feedHtml(notesOf(day, it.key), it.key)}<textarea data-note="${esc(it.key)}" placeholder="What was decided, who is doing it, by when">${esc(dv != null ? dv : "")}</textarea>
          <div class="macts"><select data-nstate="${esc(it.key)}" aria-label="Where it stands" style="width:auto">${[["covered","Covered"],["waiting","Waiting on owner"],["scheduled","Scheduled"]].map(([v2, l]) => `<option value="${v2}"${(st || "covered") === v2 ? " selected" : ""}>${l}</option>`).join("")}</select>
          <button class="btn small primary" data-nsave="${esc(it.key)}">Add note</button><button class="btn small" data-nattach="${esc(it.key)}" title="Attach a photo, PDF or document">📎 Attach</button></div></div>`;
    } else if(MX.tab === "nx"){
      const ovd = tko.filter(t => t.due && t.due < T);
      b = `${ovd.length ? `<div class="msig red"><i>!</i><div><small>Next action</small>${ovd.length} overdue task${ovd.length > 1 ? "s" : ""}</div></div>` : ""}
        ${sg.length ? `<div class="mbox"><b>✦ Suggested next steps</b>${sg.map((s, i) => `<div class="msug"><span>${esc(s.text)}</span><button class="btn small" data-sug="${i}">+ Use</button></div>`).join("")}</div>` : ""}
        <div class="mbox"><b>Add a task</b>${taskForm(it.key, it.title, MX.sug[it.key])}</div>
        <div class="mfts">${[["all","All",tk.length],["today","Today",tk.filter(t => !t.done_at && t.due === T).length],["week","This week",tk.filter(t => !t.done_at && t.due && t.due >= T && t.due <= wk).length],["over","Overdue",ovd.length],["done","Done",tk.filter(t => t.done_at).length]].map(([k2, l, n]) => `<button class="mft${MX.tf === k2 ? " on" : ""}" data-tf2="${k2}">${l} <span>${n}</span></button>`).join("")}</div>
        <div class="mtl">${tk.filter(tfl).map(taskRow).join("") || `<p class="muted">No tasks here.</p>`}</div>`;
    } else {
      b = `<div class="mtiles two">${`<div class="mtile"><div><b>${act.length}</b><span>Total activity</span></div></div><div class="mtile g"><div><b>${notesOf(null, it.key).length}</b><span>Notes</span></div></div>`}</div>
        <div class="mact">${act.map(a => `<div class="maci"><i>${a.ic}</i><div><div>${a.h}<span class="muted"> · ${esc(tm(a.at))}</span></div><div class="mab">${a.b}</div></div></div>`).join("") || `<p class="muted">Nothing yet.</p>`}</div>`;
    }
    if(key === "meet_or" && MX.tab === "ov") b = orPanelTop(it) + b;   // Next up + history (Jeff 2026-11-16)
    if(key === "meet_or" && MX.oline && !MX.prep && MX.tab === "ov") b = orPanelSimple(it, b);   // simple pop-up (Jeff 2026-12-15)
    const dock = key === "meet_or" && !MX.prep ? document.getElementById("ordock") : null, docked = !!(dock && dock.offsetParent);
    const o = document.createElement("div"); o.id = docked ? "mpovd" : "mpov"; o.className = docked ? "mpovd" : "mpov";
    if(key === "meet_or" && MX.oline && !docked) o.classList.add("orwide");
    o.innerHTML = `<div class="mpanel" role="dialog" aria-label="${esc(it.title)}"><div class="mph"><div>${pill(st)}<h3>${esc(it.title)}</h3>${ownerOf(it) ? `<div class="mown">👤 ${esc(ownerOf(it))}</div>` : ""}<span class="muted">${esc(it.grp)}</span></div><div style="display:flex;gap:6px;align-items:flex-start;flex-wrap:wrap;justify-content:flex-end">${key === "meet_or" ? orNav(it) : ""}<button class="btn small" data-pclose aria-label="Close">✕</button></div></div>
      <div class="mptabs">${tabs.map(([k2, l, n]) => `<button class="${MX.tab === k2 ? "on" : ""}" data-ptab="${k2}">${l}${n !== "" ? ` <span>${n}</span>` : ""}</button>`).join("")}</div><div class="mpb">${b}</div></div>`;
    if(docked){ dock.innerHTML = ""; dock.appendChild(o); dock.scrollTop = 0; orDockFit();
      v.querySelectorAll(".orl[data-open], .orrow[data-open]").forEach(r => r.classList.toggle("on", r.dataset.open === MX.open)); }
    else document.body.appendChild(o);
    if(!docked) o.onclick = e => { if(e.target === o) close(); };
    o.querySelector("[data-pclose]").onclick = close;
    const pvn = o.querySelector("#orpvn");
    if(pvn){ pvn.oninput = () => { ST.drafts[key + "|" + it.key] = pvn.value; };
      const pvSave = async cov => { const tx = pvn.value.trim(), bt = o.querySelector(cov ? "#orpvd" : "#orpvw"); bt.disabled = true;
        const lq = cov && isPsu(it) ? licToSave(it) : "";
        if(lq){ const r0 = await sb.rpc("meeting_psu_note", { p_meet:key, p_day:day, p_job:String(it.key).split(":")[1], p_text:lq });
          if(r0.error){ bt.disabled = false; return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r0.error) : r0.error.message)); } }
        const r = await sb.rpc("meeting_note", { p_meet:key, p_day:day, p_item:it.key, p_text:tx || (cov ? "Covered in the meeting." : "Still waiting."), p_state:cov ? "covered" : "waiting" });
        if(r.error){ bt.disabled = false; return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message)); }
        delete ST.drafts[key + "|" + it.key]; close(); redraw(); };
      o.querySelector("#orpvd").onclick = () => pvSave(true); o.querySelector("#orpvw").onclick = () => pvSave(false);
      pvn.onkeydown = e => { if(e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); pvSave(true); } }; }
    o.querySelectorAll("[data-ptab]").forEach(x => x.onclick = () => { MX.tab = x.dataset.ptab; panel(); });
    o.querySelectorAll("[data-tf2]").forEach(x => x.onclick = () => { MX.tf = x.dataset.tf2; panel(); });
    o.querySelectorAll("[data-sug]").forEach(x => x.onclick = () => { const s = sg[+x.dataset.sug]; MX.sug[it.key] = { text:s.text, due:addDays(T, s.days) }; panel();
      const i = o.querySelector('[data-tf="who"]'); if(i) i.focus(); });
    wire(o); msgWire(o, it); bwWire(o, it); onWire(o, it);
    if(key === "meet_or") orPanelWire(o, it);
    const toff = o.querySelector("#mtoff");
    if(toff) toff.onclick = async () => { if(!await mmConfirm("Remove \"" + it.title + "\" from this meeting? (Its notes stay.)")) return;
      const r = await sb.rpc("meeting_topic_off", { p_id:it.own }); if(r.error) return await mmAlert("Couldn't remove: " + r.error.message); close(); redraw(); };
    const sbtn = o.querySelector("#mss");
    if(sbtn) sbtn.onclick = async () => { const g2 = i => o.querySelector(i).value; sbtn.disabled = true;
      const r = await sb.rpc("meeting_sale_set", { p_meet:key, p_home:String(it.key).slice(5), p_mls:g2("#msm"), p_agent:g2("#msa"), p_phone:g2("#msp"), p_email:g2("#mse"), p_note:g2("#msn") }); sbtn.disabled = false;
      if(r.error) return o.querySelector("#msmsg").textContent = "Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message);
      o.querySelector("#msmsg").textContent = "Saved ✓"; redraw(); };
    const pn = o.querySelector("#mpsun"), ps = o.querySelector("#mpsus");
    if(pn){ pn.oninput = () => ST.drafts[key + "|" + it.key] = pn.value;
      pn.onkeydown = e => { if(e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); ps.click(); } };
      ps.onclick = async () => { if(!pn.value.trim()) return pn.focus(); ps.disabled = true; o.querySelector("#mpsum").textContent = "Saving…";
        const r = await sb.rpc("meeting_psu_note", { p_meet:key, p_day:day, p_job:String(it.key).split(":")[1], p_text:licWith(it, pn.value) }); ps.disabled = false;
        if(r.error) return o.querySelector("#mpsum").textContent = "Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message);
        delete ST.drafts[key + "|" + it.key]; redraw(); }; }
    const sv = (res, fu, btn) => async () => { const r0 = res ? o.querySelector("#mofbr").value.trim() : ""; if(res && !r0) return o.querySelector("#mofbr").focus();
      btn.disabled = true; const r = await sb.rpc("meeting_ofb_set", { p_meet:key, p_day:day, p_id:fid, p_result:r0 || null, p_followup:fu ? o.querySelector("#mofbd").value || null : null }); btn.disabled = false;
      if(r.error) return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message)); redraw(); };
    if(isOfb){ const s1 = o.querySelector("#mofbs"), s2 = o.querySelector("#mofbm"); s1.onclick = sv(true, false, s1); s2.onclick = sv(false, true, s2); }
  }
  /* message / alert a person or the topic's team: Slack from the hub bot ("From <you> (from the <meeting> meeting on the Moose Hub)"),
     sent only when the person taps Send; "Give them a task" = a meeting task per person (Home + bell + DM when that's on) */
  /* Owner notes (owner_notes.js + hub_owner_notes.sql, build list jg2 = Jeff's test log G2 + A5, 2026-11-13): Owner Relations cards about a
     home show its latest owner notes + "What did the owner say?" (saved on the home's page; a next step = a task on this meeting).
     Owner follow-up cards keep their own box above; the answer saved there lands on the home's owner notes too (database trigger). */
  function onBox(it){ return key === "meet_or" && window.OwnerNotes ? `<div class="mbox" id="mown"></div>` : ""; }
  function onWire(o, it){ const el = o.querySelector("#mown"); if(!el) return;
    OwnerNotes.meetBox(el, { home:isPsu(it) ? psuInfo(it).home : homeOf(it), text:it.title, meet:key, day, item:it.key, title:it.title, ofb:kindOf(it) === "ofb", redraw }); }
  function msgBox(it){
    const tm2 = TEAMFOR[kindOf(it)], ppl2 = MX.tp[key] || [], mem = tm2 ? ppl2.filter(p => (p.teams || []).includes(tm2[0])) : [];
    const draft = [it.title, ...(it.lines || []).filter(Boolean).slice(0, 15).map(l => "• " + l), it.ask ? "\n" + it.ask : "", it.link ? "\n" + absLink(it.link) : ""].filter(Boolean).join("\n");
    return `<div class="mbox" id="mmsg"><b>💬 Message or alert${mem.length ? " " + esc(tm2[1]) : " someone"}</b>
      <div class="macts" style="margin-top:0"><select id="mmto" style="width:auto;max-width:100%">${mem.length ? `<option value="team">${esc(tm2[1][0].toUpperCase() + tm2[1].slice(1))} (${esc(mem.map(p => p.name.split(" ")[0]).join(", "))})</option>` : `<option value="">Pick a person…</option>`}
        <optgroup label="People">${ppl2.map(p => `<option value="p:${esc(p.id)}">${esc(p.name)}</option>`).join("")}</optgroup></select></div>
      <textarea id="mmtx" style="min-height:120px">${esc(draft)}</textarea>
      <div class="macts"><button class="btn small primary" id="mmsend">Send on Slack</button><button class="btn small" id="mmtask">🔔 Give them a task</button><input type="date" id="mmdue" value="${esc(addDays(T, 3))}" style="width:auto" aria-label="Task due"><span class="muted" id="mmm" style="font-size:13px"></span></div>
      <p class="muted" style="font-size:12px;margin:4px 0 0">Slack comes from the Moose Hub bot with your name at the top. Nothing goes until you tap Send.</p></div>`;
  }
  function msgWire(o, it){
    const box = o.querySelector("#mmsg"); if(!box) return;
    const tm2 = TEAMFOR[kindOf(it)], ppl2 = MX.tp[key] || [], msg = box.querySelector("#mmm");
    const targets = () => { const v2 = box.querySelector("#mmto").value; if(v2 === "team") return ppl2.filter(p => (p.teams || []).includes(tm2[0]));
      const p = ppl2.find(x => "p:" + x.id === v2); return p ? [p] : []; };
    box.querySelector("#mmsend").onclick = async e => { const to = targets(), text = box.querySelector("#mmtx").value.trim();
      if(!to.length) return msg.textContent = "Pick who gets it."; if(text.length < 5) return msg.textContent = "Type a message.";
      e.target.disabled = true; msg.textContent = "Sending…"; const bad = [];
      for(const p of to){ const x = await sb.functions.invoke("penny", { body:{ act:{ kind:"slack_post", data:{ to:p.name, text, via:"meeting", meet:m.name } } } });
        if(!(x.data && x.data.ok)) bad.push(p.name.split(" ")[0] + ": " + ((x.data && x.data.error) || (x.error && (window.niceErr ? niceErr(x.error) : x.error.message)) || "error")); }
      e.target.disabled = false;
      await sb.rpc("meeting_note", { p_meet:key, p_day:day, p_item:it.key, p_text:"Sent on Slack to " + to.filter(p => !bad.some(b => b.startsWith(p.name.split(" ")[0] + ":"))).map(p => p.name).join(", ") + ": " + short(text, 300), p_state:stItem(it) || "covered" });
      msg.textContent = bad.length ? "Couldn't send to " + bad.join("; ") : "✓ Sent"; if(!bad.length) setTimeout(redraw, 700); };
    box.querySelector("#mmtask").onclick = async e => { const to = targets(), text = box.querySelector("#mmtx").value.trim().split("\n")[0];
      if(!to.length) return msg.textContent = "Pick who gets it.";
      if(!dueOk(box.querySelector("#mmdue"))) return;
      const t = await mmAsk("Task for " + to.map(p => p.name.split(" ")[0]).join(", ") + ":", it.ask ? it.ask.replace(/\?$/, "") + " (" + short(it.title, 60) + ")" : text); if(!t) return;
      e.target.disabled = true; let err = "";
      for(const p of to){ const r = await sb.rpc("meeting_task_add2", { p_meet:key, p_day:day, p_item:it.key, p_item_title:it.title, p_text:t, p_who:p.id, p_due:box.querySelector("#mmdue").value || null }); if(r.error) err = r.error.message; }
      e.target.disabled = false; if(err) return msg.textContent = "Couldn't add: " + err; redraw(); };
  }
  /* 🛠 Schedule in Breezeway (Brandon 2026-11-10): pick homes, name, notes, date, person; later change date / person / add a note */
  function bwBox(it){
    const mine = (MX.bw[key] || []).filter(j => j.item === it.key && j.kind === "job"), chg = (MX.bw[key] || []).filter(j => j.item === it.key && j.kind === "schedule");
    const ppl3 = MX.bwp[key] || [], opt = sel => ppl3.map(p => `<option${sel === p.name ? " selected" : ""}>${esc(p.name)}</option>`).join("");
    const lines = (it.lines || []).filter(Boolean).filter(l => !/^Next: /.test(l));
    const st = j => j.status === "queued" || j.status === "sending" ? `<span class="mpill wait">Sending to Breezeway…</span>` : j.status === "failed" ? `<span class="mpill bad">Didn't go: ${esc(j.error || "")}</span>` : `<span class="mpill ok">In Breezeway</span>${j.error ? ` <span class="muted" style="font-size:12px">${esc(j.error)}</span>` : ""}`;
    const homeRow = (j, h) => { const c = MX.chg === j.id + "|" + h.home, last = chg.filter(x => x.parent === j.id && (x.homes || []).some(y => y.home === h.home))[0];
      return `<div class="mbwh"><div><b>${esc(h.home)}</b> ${h.task ? `<a href="${BW_URL(h.task)}" target="_blank" rel="noopener" class="muted">#${h.task} ↗</a>` : ""}
        <small>${[h.finished ? "✅ Done" : h.state ? esc(h.state) : "", h.date ? "📅 " + esc(fmt(String(h.date).slice(0, 10))) : j.due ? "📅 " + esc(fmt(j.due)) : "", (h.people && h.people.length) ? "👤 " + esc(h.people.join(", ")) : j.who ? "👤 " + esc(j.who) : ""].filter(Boolean).join(" · ")}
        ${last ? `<br>Last change: ${last.status === "created" ? "sent" : last.status === "failed" ? "didn't go (" + esc(last.error || "") + ")" : "sending…"}${last.note ? " · " + esc(short(last.note, 60)) : ""}` : ""}</small></div>
        ${h.task && !h.finished ? (c ? "" : `<button class="btn small" data-bwchg="${esc(j.id + "|" + h.home)}">Change</button>`) : ""}</div>
        ${c ? `<div class="mbwc" data-bwform="${esc(j.id)}" data-home="${esc(h.home)}"><input type="date" data-bf="due" value="${esc(String(h.date || j.due || "").slice(0, 10))}">
          <select data-bf="who"><option value="">Keep who has it</option>${opt("")}</select>
          <textarea data-bf="note" placeholder="Note for the tech (goes on the task as a comment)"></textarea>
          <div class="macts"><button class="btn small primary" data-bwsave>Save to Breezeway</button><button class="btn small" data-bwx>Cancel</button></div></div>` : ""}`; };
    return `<div class="mbox" id="mbw"><b>🛠 Breezeway</b>
      ${mine.map(j => `<div class="mbwj"><div class="mt2">${st(j)} <b>${esc(j.title)}</b><span class="muted" style="font-size:12px"> · by ${esc(j.by || "")}</span></div>${(j.homes || []).map(h => homeRow(j, h)).join("")}</div>`).join("")}
      ${MX.bwopen ? `<div class="mbwf"><label>Homes<input id="bwh" value="${esc(homeOf(it))}" placeholder="Home codes, e.g. UM 3013, ML 9"></label>
          <label>Task name<input id="bwt" value="${esc(short(String(it.title || "").split(" · ").slice(1).join(" · ") || it.title, 120))}"></label>
          <label>Notes for the tech<textarea id="bwn">${esc(lines.join("\n"))}</textarea></label>
          <div class="macts" style="margin-top:0"><label>Date<input type="date" id="bwd" value="${esc(addDays(T, 1))}"></label>
          <label>Who<select id="bww">${opt("Chris Robinson")}</select></label>
          <label>Type<select id="bwk"><option value="maintenance">Maintenance</option><option value="inspection">Inspection</option></select></label></div>
          <p class="muted" style="font-size:12px;margin:2px 0">General maintenance template, normal priority. Inspections are moved off nights a guest is staying.</p>
          <div class="macts"><button class="btn small primary" id="bwgo">Send to Breezeway</button><button class="btn small" id="bwx">Cancel</button><span class="muted" id="bwm" style="font-size:13px"></span></div></div>`
        : `<div class="macts" style="margin-top:${mine.length ? 8 : 0}px"><button class="btn small" id="bwopen">🛠 ${mine.length ? "Another Breezeway task" : "Schedule in Breezeway"}</button></div>`}</div>`;
  }
  function bwWire(o, it){
    const box = o.querySelector("#mbw"); if(!box) return;
    const again = async () => { await bwLoad(key); panel(); };
    const op = box.querySelector("#bwopen"); if(op) op.onclick = () => { MX.bwopen = true; panel(); };
    const x = box.querySelector("#bwx"); if(x) x.onclick = () => { MX.bwopen = false; panel(); };
    const go = box.querySelector("#bwgo"); if(go) go.onclick = async () => { const m2 = box.querySelector("#bwm");
      const homes = box.querySelector("#bwh").value.split(/[,;\n]+/).map(v => v.trim()).filter(Boolean);
      if(!homes.length) return m2.textContent = "Add at least one home.";
      go.disabled = true; m2.textContent = "Sending…";
      const r = await sb.rpc("meeting_bw_send", { p_meet:key, p_day:day, p_item:it.key, p_item_title:it.title, p_homes:homes, p_title:box.querySelector("#bwt").value,
        p_note:box.querySelector("#bwn").value, p_due:box.querySelector("#bwd").value || null, p_who:box.querySelector("#bww").value || null, p_dept:box.querySelector("#bwk").value, p_template:"627" });
      go.disabled = false; if(r.error) return m2.textContent = (window.niceErr ? niceErr(r.error) : r.error.message);
      MX.bwopen = false; await bwLoad(key); redraw(); bwPoll(); };
    box.querySelectorAll("[data-bwchg]").forEach(b => b.onclick = () => { MX.chg = b.dataset.bwchg; panel(); });
    box.querySelectorAll("[data-bwx]").forEach(b => b.onclick = () => { MX.chg = null; panel(); });
    box.querySelectorAll("[data-bwsave]").forEach(b => b.onclick = async () => { const f = b.closest("[data-bwform]"), g = n => f.querySelector(`[data-bf="${n}"]`).value;
      const j = (MX.bw[key] || []).find(z => z.id === f.dataset.bwform), h = j && (j.homes || []).find(z => z.home === f.dataset.home);
      const was = String((h && h.date) || (j && j.due) || "").slice(0, 10), due = g("due") && g("due") !== was ? g("due") : null;
      b.disabled = true; const r = await sb.rpc("meeting_bw_change", { p_meet:key, p_day:day, p_job:f.dataset.bwform, p_home:f.dataset.home, p_due:due, p_who:g("who") || null, p_note:g("note") });
      b.disabled = false; if(r.error) return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message));
      MX.chg = null; await bwLoad(key); redraw(); bwPoll(); });
  }
  // the hub sends queued Breezeway work within about a minute: check back a few times so the panel shows "In Breezeway"
  function bwPoll(){ let n = 0; const t = setInterval(async () => { n++; await bwLoad(key);
    if(MX.open && (document.getElementById("mpov") || document.getElementById("mpovd"))) panel(); if(n > 8 || !(MX.bw[key] || []).some(j => j.status === "queued" || j.status === "sending")) clearInterval(t); }, 20000); }
  function close(){ MX.open = null; document.getElementById("mpov")?.remove(); }
  if(!window._mxEsc){ window._mxEsc = 1; document.addEventListener("keydown", e => { if(e.key === "Escape" && document.getElementById("mpov")){ MX.open = null; document.getElementById("mpov").remove(); } }); }
  const redraw = async () => { const sy = window.scrollY; const d = await load(v, key); if(d){ render(v, key, d, ppl); window.scrollTo(0, sy); } };
  /* buttons shared by the page and the panel */
  async function mfUp(k, task, tday, files){   // files go to meeting-files/<meeting>/<day>/notes/… then get recorded
    for(const f of files){
      if(f.size > 50 * 1048576){ await mmAlert(f.name + " is over 50 MB."); continue; }
      const safe = f.name.replace(/[^\w.\-]+/g, "_").slice(-80), path = `${key}/${tday || day}/notes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
      const u = await sb.storage.from("meeting-files").upload(path, f, { contentType:f.type || "application/octet-stream" });
      if(u.error){ await mmAlert("Couldn't upload " + f.name + ": " + (window.niceErr ? niceErr(u.error) : u.error.message)); continue; }
      const r = await sb.rpc("meeting_file_add", { p_meet:key, p_day:tday || day, p_item:k || null, p_task:task || null, p_path:path, p_name:f.name, p_size:f.size, p_mime:f.type || null });
      if(r.error) await mmAlert("Couldn't save " + f.name + ": " + (window.niceErr ? niceErr(r.error) : r.error.message));
    } }
  function pick(cb){ const i = document.createElement("input"); i.type = "file"; i.multiple = true; i.style.display = "none"; document.body.appendChild(i);
    i.onchange = () => { const fs = [...i.files]; i.remove(); if(fs.length) cb(fs); }; i.click(); }
  async function taskDlg(t){
    MX.tdlg = t.id; document.getElementById("mtdov")?.remove();
    await taskPeople(key);
    const L = (EX.task_log || []).filter(x => x.task === t.id), N = tNotes(t.id), F = tFiles(t.id), MS = EX.meetings || [{ key, name:m.name }];
    const o = document.createElement("div"); o.id = "mtdov"; o.className = "mtdov";
    o.innerHTML = `<div class="mtd" role="dialog" aria-label="Task"><div style="display:flex;justify-content:space-between;gap:10px"><h3>Task</h3><button class="btn small" data-x aria-label="Close">✕</button></div>
      <label>What needs to happen<textarea id="tdt">${esc(t.text)}</textarea></label>
      <div class="row2"><label>Who<select id="tdw">${pplOpts(t.who_id)}</select></label><label>Due<input type="date" id="tdd" value="${esc(t.due || "")}"></label></div>
      <div class="row2"><label>Meeting<select id="tdm">${MS.map(x => `<option value="${esc(x.key)}"${x.key === key ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
        <label>Meeting day<input type="date" id="tdy" value="${esc(t.day || day)}"></label></div>
      <div style="display:flex;gap:8px;align-items:center"><button class="btn small primary" id="tds">Save changes</button><span class="muted" id="tdmsg" style="font-size:13px"></span></div>
      <div class="sec"><b>Schedule it</b>
        <div class="tdq">Due: <button data-dq="0">Today</button><button data-dq="1">Tomorrow</button><button data-dq="mon">Next Monday</button><button data-dq="7">In a week</button><button data-dq="14">In 2 weeks</button></div>
        <div class="tdsch"><button class="btn small" id="tdcal">🗓 Put it on the calendar</button><button class="btn small" id="tdbw">🛠 Send to Breezeway</button></div>
        <div class="tdbox" id="tdcalf" hidden><div class="row2"><label>Day<input type="date" id="tcd"></label><label>Starts<input type="time" id="tct" value="09:00"></label></div>
          <div class="row2"><label>How long<select id="tcl"><option value="15">15 min</option><option value="30" selected>30 min</option><option value="60">1 hour</option><option value="90">1½ hours</option><option value="120">2 hours</option><option value="240">Half day</option></select></label>
          <label>Show on<select id="tcc"><option value="office">Office calendar (who it's for + you)</option><option value="personal">Only my calendar</option></select></label></div>
          <div style="display:flex;gap:8px;align-items:center"><button class="btn small primary" id="tcgo">Add to the calendar</button><span class="muted" id="tcm" style="font-size:13px"></span></div></div>
        <div class="tdbox" id="tdbwf" hidden><label>Home(s)<input id="tbh" placeholder="e.g. BHL 1206, PL 406"></label><label>Task name in Breezeway<input id="tbt"></label>
          <label>Notes for the tech<textarea id="tbn"></textarea></label>
          <div class="row2"><label>Date<input type="date" id="tbd"></label><label>Who<select id="tbw"></select></label></div>
          <label>Type<select id="tbk"><option value="maintenance">Maintenance</option><option value="inspection">Inspection</option></select></label>
          <div style="display:flex;gap:8px;align-items:center"><button class="btn small primary" id="tbgo">Send to Breezeway</button><span class="muted" id="tbm" style="font-size:13px"></span></div></div>
      </div>
      ${L.length ? `<div class="sec"><b>Changes</b>${L.map(x => `<div class="muted" style="font-size:12.5px;margin-top:4px">${esc(x.by || "Someone")} changed ${esc((x.fields || []).join(", "))} · ${esc(tm(x.at))}</div>`).join("")}</div>` : ""}
      <div class="sec"><b>Notes</b>${N.map(n => `<div class="tn"><b>${esc(n.by || "Someone")}${n.mine ? " (you)" : ""}</b><span class="muted"> · ${esc(tm(n.at))}</span><div>${esc(n.text)}</div></div>`).join("") || `<p class="muted" style="margin:6px 0">No notes yet.</p>`}
        <textarea id="tdn" placeholder="Add a note or comment"></textarea><div style="margin-top:6px"><button class="btn small primary" id="tdna">Add note</button></div></div>
      <div class="sec"><b>📎 Files</b>${filesHtml(F) || `<p class="muted" style="margin:6px 0">No files yet.</p>`}<button class="btn small" id="tdf">📎 Attach a file</button></div></div>`;
    document.body.appendChild(o);
    const shut = () => { MX.tdlg = null; o.remove(); };
    o.onclick = e => { if(e.target === o) shut(); }; o.querySelector("[data-x]").onclick = shut;
    o.addEventListener("keydown", e => { if(e.key === "Escape"){ e.stopPropagation(); shut(); } });
    fileWire(o);
    const msg = o.querySelector("#tdmsg");
    o.querySelector("#tds").onclick = async () => {
      if(!dueOk(o.querySelector("#tdd"))) return;
      const nm = o.querySelector("#tdm").value, b = o.querySelector("#tds"); b.disabled = true; msg.textContent = "Saving…";
      const r = await sb.rpc("meeting_task_edit", { p_id:t.id, p_text:o.querySelector("#tdt").value, p_who:o.querySelector("#tdw").value || null,
        p_due:o.querySelector("#tdd").value || null, p_meet:nm, p_day:o.querySelector("#tdy").value || null });
      b.disabled = false;
      if(r.error){ msg.textContent = ""; return await mmAlert("Couldn't save: " + (window.niceErr ? niceErr(r.error) : r.error.message)); }
      if(nm !== key){ const to = MS.find(x => x.key === nm); shut(); await mmAlert("Moved to " + (to ? to.name : "the other meeting") + "."); }
      redraw(); };
    const pc = () => new Date(new Date().toLocaleString("en-US", { timeZone:"America/Denver" }));
    const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const plus = n => { const d = pc(); d.setDate(d.getDate() + n); return iso(d); };
    const today = plus(0), soon = t.due && t.due >= today ? t.due : plus(1);
    o.querySelectorAll("[data-dq]").forEach(b => b.onclick = () => { const q = b.dataset.dq; let v;
      if(q === "mon"){ const d = pc(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); v = iso(d); } else v = plus(+q);
      o.querySelector("#tdd").value = v; o.querySelector("#tds").click(); });
    const tnote = async tx => { await sb.rpc("meeting_task_note_add", { p_task:t.id, p_text:tx }); };
    const nice = e => window.niceErr ? niceErr(e) : e.message;
    const fmtD = v => new Date(v + "T12:00:00").toLocaleDateString("en-US", { weekday:"short", month:"short", day:"numeric" });
    o.querySelector("#tdcal").onclick = () => { const f = o.querySelector("#tdcalf"); f.hidden = !f.hidden; o.querySelector("#tdbwf").hidden = true; if(!o.querySelector("#tcd").value) o.querySelector("#tcd").value = soon; };
    o.querySelector("#tcgo").onclick = async () => { const m2 = o.querySelector("#tcm"), d0 = o.querySelector("#tcd").value, st = o.querySelector("#tct").value, len = +o.querySelector("#tcl").value;
      if(!d0) return m2.textContent = "Pick a day."; if(!st) return m2.textContent = "Pick a start time.";
      const [hh, mm] = st.split(":").map(Number), em = Math.min(hh * 60 + mm + len, 23 * 60 + 59), en = String(Math.floor(em / 60)).padStart(2, "0") + ":" + String(em % 60).padStart(2, "0");
      const who = o.querySelector("#tdw").value || t.who_id || null, args = cal => ({ p_id:null, p_cal:cal, p_kind:"event", p_person:null, p_title:"Task: " + short(o.querySelector("#tdt").value || t.text, 120),
        p_day:d0, p_end_day:d0, p_start:st, p_end:en, p_location:null, p_notes:"From the " + m.name + " meeting" + (t.item_title ? " · " + t.item_title : "") + (t.who ? " · for " + t.who : ""),
        p_off:false, p_attendees:cal === "office" && who ? [who] : null, p_virtual:false, p_link:null });
      const b = o.querySelector("#tcgo"); b.disabled = true; m2.textContent = "Saving…";
      let cal = o.querySelector("#tcc").value, r = await sb.rpc("cal_event_save4", args(cal)), fell = false;
      if(r.error && cal === "office" && /not allowed/i.test(r.error.message || "")){ cal = "personal"; fell = true; r = await sb.rpc("cal_event_save4", args(cal)); }
      b.disabled = false; if(r.error) return m2.textContent = "Couldn't save: " + nice(r.error);
      const h12 = (hh % 12 || 12) + ":" + String(mm).padStart(2, "0") + (hh < 12 ? " am" : " pm");
      await tnote("🗓 On the " + (cal === "office" ? "Office" : "my") + " calendar: " + fmtD(d0) + ", " + h12 + " (" + o.querySelector("#tcl").selectedOptions[0].text + ")");
      if(fell) await mmAlert("Saved on your own calendar. Only managers can add to the Office calendar.");
      redraw(); };
    o.querySelector("#tdbw").onclick = async () => { const f = o.querySelector("#tdbwf"); f.hidden = !f.hidden; o.querySelector("#tdcalf").hidden = true; if(f.hidden) return;
      if(!o.querySelector("#tbt").value) o.querySelector("#tbt").value = short(t.text, 200);
      if(!o.querySelector("#tbd").value) o.querySelector("#tbd").value = soon;
      if(!o.querySelector("#tbh").value){ const mh = ((t.text || "") + " " + (t.item_title || "")).match(/\b(?:[A-Z]{1,4}H?-?)?[A-Z]{1,4} ?\d{2,5}[A-Z]?\d?\b/g); if(mh) o.querySelector("#tbh").value = [...new Set(mh)].join(", "); }
      const sel = o.querySelector("#tbw"); if(!sel.options.length){ sel.innerHTML = `<option value="">Loading…</option>`; await bwLoad(key);
        sel.innerHTML = `<option value="">Chris (default)</option>` + (MX.bwp[key] || []).map(p => `<option>${esc(p.name)}</option>`).join(""); } };
    o.querySelector("#tbgo").onclick = async () => { const m2 = o.querySelector("#tbm"), homes = o.querySelector("#tbh").value.split(/[,;\n]+/).map(v => v.trim()).filter(Boolean);
      if(!homes.length) return m2.textContent = "Add at least one home.";
      const b = o.querySelector("#tbgo"); b.disabled = true; m2.textContent = "Sending…";
      const d0 = o.querySelector("#tbd").value || null, who = o.querySelector("#tbw").value || null;
      const r = await sb.rpc("meeting_bw_send", { p_meet:key, p_day:t.day || day, p_item:t.item_key || "_notes", p_item_title:t.item_title || "Anything else", p_homes:homes, p_title:o.querySelector("#tbt").value,
        p_note:o.querySelector("#tbn").value, p_due:d0, p_who:who, p_dept:o.querySelector("#tbk").value, p_template:"627" });
      b.disabled = false; if(r.error) return m2.textContent = nice(r.error);
      await tnote("🛠 Sent to Breezeway: " + o.querySelector("#tbt").value.trim() + " · " + homes.join(", ") + " · " + fmtD(d0) + (who ? " · " + who : ""));
      await bwLoad(key); redraw(); bwPoll(); };
    o.querySelector("#tdna").onclick = async () => { const tx = o.querySelector("#tdn").value.trim(); if(!tx) return o.querySelector("#tdn").focus();
      const r = await sb.rpc("meeting_task_note_add", { p_task:t.id, p_text:tx }); if(r.error) return await mmAlert("Couldn't save: " + r.error.message); redraw(); };
    o.querySelector("#tdf").onclick = () => pick(async fs => { msg.textContent = "Uploading…"; await mfUp(t.item_key, t.id, t.day, fs); redraw(); });
  }
  function fileWire(root){
    root.querySelectorAll("[data-mfile]").forEach(a => a.onclick = async e => { e.preventDefault(); e.stopPropagation();
      const w = window.open("", "_blank"); const r = await sb.storage.from("meeting-files").createSignedUrl(a.dataset.mfile, 600);
      if(r.error || !r.data){ if(w) w.close(); return await mmAlert("Couldn't open the file."); } if(w) w.location = r.data.signedUrl; else location.href = r.data.signedUrl; });
    root.querySelectorAll("[data-mfoff]").forEach(b => b.onclick = async e => { e.stopPropagation(); if(!await mmConfirm("Take this file off? It stays saved, it just won't show here.")) return;
      const r = await sb.rpc("meeting_file_off", { p_id:+b.dataset.mfoff }); if(r.error) return await mmAlert("Couldn't: " + r.error.message); redraw(); });
  }
  function wire(root){
    fileWire(root);
    root.querySelectorAll("[data-nattach]").forEach(b => b.onclick = e => { e.stopPropagation(); pick(async fs => { b.disabled = true; b.textContent = "Uploading…"; await mfUp(b.dataset.nattach, null, day, fs); redraw(); }); });
    root.querySelectorAll("[data-trow]").forEach(r => r.onclick = e => { if(e.target.closest("input,button,a,select,textarea,label")) return; e.stopPropagation(); const t = tasks.find(x => x.id === +r.dataset.trow); if(t) taskDlg(t); });
    root.querySelectorAll("[data-tedit]").forEach(b => b.onclick = e => { e.stopPropagation(); const t = tasks.find(x => x.id === +b.dataset.tedit); if(t) taskDlg(t); });
    root.querySelectorAll("textarea[data-note]").forEach(t => t.oninput = () => ST.drafts[key + "|" + t.dataset.note] = t.value);
    root.querySelectorAll("[data-tform] input[data-tf=text]").forEach(i => i.oninput = () => { const k = i.closest(".mtask").dataset.tform; if(k) MX.sug[k] = Object.assign(MX.sug[k] || {}, { text:i.value }); });
    root.querySelectorAll("[data-nsave]").forEach(b => b.onclick = async () => {
      const k = b.dataset.nsave, t = root.querySelector(`textarea[data-note="${CSS.escape(k)}"]`), s = root.querySelector(`select[data-nstate="${CSS.escape(k)}"]`);
      if(!t.value.trim()) return t.focus();
      b.disabled = true; const r = await sb.rpc("meeting_note", { p_meet:key, p_day:day, p_item:k, p_text:t.value.trim(), p_state:s ? s.value : "covered" }); b.disabled = false;
      if(r.error) return await mmAlert("Couldn't save: " + r.error.message);
      delete ST.drafts[key + "|" + k]; redraw(); });
    root.querySelectorAll("[data-tadd]").forEach(b => b.onclick = async () => {
      const f = b.closest(".mtask"), g = n => f.querySelector(`[data-tf="${n}"]`).value.trim();
      if(g("text").length < 2) return f.querySelector('[data-tf="text"]').focus();
      if(!dueOk(f.querySelector('[data-tf="due"]'))) return;
      b.disabled = true; const r = await sb.rpc("meeting_task_add2", { p_meet:key, p_day:day, p_item:b.dataset.tadd, p_item_title:f.dataset.ttitle || null, p_text:g("text"), p_who:g("who") || null, p_due:g("due") || null }); b.disabled = false;
      if(r.error) return await mmAlert("Couldn't add: " + (window.niceErr ? niceErr(r.error) : r.error.message));
      delete MX.sug[b.dataset.tadd]; redraw(); });
    root.querySelectorAll("[data-tdone]").forEach(c => c.onchange = async () => {
      const r = await sb.rpc("meeting_task_set", { p_id:+c.dataset.tdone, p_done:c.checked, p_off:false });
      if(r.error){ await mmAlert("Couldn't save: " + r.error.message); c.checked = !c.checked; return; }
      redraw(); });
  }
  wire(v);
  if(key === "meet_or") orWire();
  if(MX.open) panel();
  if(MX.tdlg){ const t0 = tasks.find(x => x.id === MX.tdlg); if(t0) taskDlg(t0); else MX.tdlg = null; }
  v.querySelectorAll("[data-open]").forEach(c => { const go = e => { if(e.target.closest("[data-quick]")) return; e.stopPropagation(); MX.open = c.dataset.open; MX.tab = "ov"; MX.tf = "all"; MX.bwopen = false; MX.chg = null; panel(); };
    c.onclick = go; c.onkeydown = e => { if(e.key === "Enter") go(e); }; });
  v.querySelectorAll("[data-quick]").forEach(b => b.onclick = async e => { e.stopPropagation(); b.disabled = true;
    const qi = items.find(x => x.key === b.dataset.quick), lq = qi && isPsu(qi) ? licToSave(qi) : "";
    if(lq){ const r0 = await sb.rpc("meeting_psu_note", { p_meet:key, p_day:day, p_job:String(qi.key).split(":")[1], p_text:lq });
      if(r0.error){ b.disabled = false; return await mmAlert("Couldn't save: " + r0.error.message); } }
    const r = await sb.rpc("meeting_note", { p_meet:key, p_day:day, p_item:b.dataset.quick, p_text:"Covered in the meeting.", p_state:"covered" });
    if(r.error){ b.disabled = false; return await mmAlert("Couldn't save: " + r.error.message); } redraw(); });
  v.querySelectorAll("[data-filt]").forEach(b => b.onclick = () => { MX.filt = b.dataset.filt; render(v, key, data, ppl); });
  const mq = $("#mq"); mq.oninput = () => { MX.q = mq.value; const p = mq.selectionStart; render(v, key, data, ppl); const n = $("#mq"); n.focus(); n.setSelectionRange(p, p); };
  $("#mday").onchange = e => { if(e.target.value){ ST.day[key] = e.target.value; ST.drafts = {}; render(v, key, data, ppl); } };
  $("#mref").onclick = redraw;
  if($("#mlink")) $("#mlink").onclick = async () => {   // admins paste the Zoom / Meet link themselves (it can carry a passcode)
    const u = await mmAsk("Paste the meeting's join link (https://…). Only people who can open this meeting will see it.", ""); if(!u) return;
    const r = await sb.rpc("meeting_link_set", { p_meet:key, p_url:u.trim(), p_label:/meet\.google/.test(u) ? "Google Meet" : /zoom\.us/.test(u) ? "Zoom" : "" });
    if(r.error) return await mmAlert("Couldn't save: " + r.error.message); redraw(); };
  $("#mprint").onclick = () => window.print();
  $("#mup").onclick = () => upOpen(v, key, day, items, () => render(v, key, data, ppl));
  $("#mplus").onclick = () => {   // + : add a topic, or bring back one covered today
    document.getElementById("mpov")?.remove();
    const cov = items.filter(it => stItem(it) === "covered"), gl = key === "meet_or" ? OR_TWO.map(z => z.t) : [...new Set(items.map(it => it.grp))], gs = MX.addTo || ""; MX.addTo = "";
    const o = document.createElement("div"); o.id = "mpov"; o.className = "mpov";
    o.innerHTML = `<div class="mpanel"><div class="mph"><div><h3>Add or bring back a topic</h3><span class="muted">${esc(m.name)} meeting · ${esc(fmt(day))}</span></div><button class="btn small" data-pclose>✕</button></div>
      <div class="mpb"><div class="mbox"><b>➕ New topic</b>
          <div class="mbwf"><label>Topic<input id="mtt" placeholder="e.g. BHL 4206 owner wants a call about rates"></label>
          <label>Details (optional)<textarea id="mtn" placeholder="What do we need to talk about?"></textarea></label>
          <label>Section<select id="mtg">${key === "meet_or" ? "" : `<option value="">Added topics</option>`}${gl.map(g2 => `<option${g2 === gs ? " selected" : ""}>${esc(g2)}</option>`).join("")}</select></label></div>
          <p class="muted" style="font-size:12px;margin:4px 0 0">${key === "meet_or" ? "It stays on the list until you tick it off in a meeting." : "It stays on this meeting every week until someone removes it."}</p>
          <div class="macts"><button class="btn small primary" id="mtadd">Add topic</button><span class="muted" id="mtm" style="font-size:13px"></span></div></div>
        <div class="mbox"><b>↩ Covered today (${cov.length})</b>${cov.length ? cov.map(it => `<div class="msug"><span><b>${esc(it.title)}</b><span class="muted" style="font-size:12px"> · ${esc(it.grp)}</span></span><button class="btn small" data-back="${esc(it.key)}">Bring back</button></div>`).join("")
          : `<p class="muted" style="font-size:13px;margin:0">Nothing covered yet today.</p>`}</div></div></div>`;
    document.body.appendChild(o); o.onclick = e => { if(e.target === o) o.remove(); }; o.querySelector("[data-pclose]").onclick = () => o.remove();
    o.querySelector("#mtadd").onclick = async e => { const t2 = o.querySelector("#mtt").value.trim(); if(t2.length < 2) return o.querySelector("#mtt").focus();
      e.target.disabled = true; const r = await sb.rpc("meeting_topic_add", { p_meet:key, p_title:t2, p_note:o.querySelector("#mtn").value, p_grp:o.querySelector("#mtg").value || null }); e.target.disabled = false;
      if(r.error) return o.querySelector("#mtm").textContent = "Couldn't add: " + (window.niceErr ? niceErr(r.error) : r.error.message);
      o.remove(); MX.open = "own:" + r.data; MX.tab = "ov"; redraw(); };
    o.querySelectorAll("[data-back]").forEach(b => b.onclick = async () => { b.disabled = true;
      const r = await sb.rpc("meeting_note", { p_meet:key, p_day:day, p_item:b.dataset.back, p_text:"Brought back to the agenda.", p_state:"open" });
      if(r.error){ b.disabled = false; return await mmAlert("Couldn't: " + r.error.message); } o.remove(); redraw(); });
  };
  $("#mwrap").onclick = () => {   // what was decided + who does what, ready to copy
    const L = [`${m.name} meeting · ${fmt(day)}`, ""];
    const dec = items.map(it => ({ it, n: notesOf(day, it.key) })).filter(x => x.n.length);
    if(dec.length){ L.push("DECIDED"); dec.forEach(x => { L.push(`• ${x.it.title}${stItem(x.it) !== "covered" ? " (" + stItem(x.it) + ")" : ""}`); x.n.forEach(n => L.push(`   - ${n.by || "Someone"}: ${n.text}`)); }); L.push(""); }
    const other = notesOf(day, "_notes"); if(other.length){ L.push("ANYTHING ELSE"); other.forEach(n => L.push(`• ${n.by || "Someone"}: ${n.text}`)); L.push(""); }
    if(open.length){ L.push("WHO DOES WHAT"); open.forEach(t => L.push(`• ${t.who || "No one yet"}: ${t.text}${t.due ? " (due " + fmt(t.due) + ")" : ""}`)); L.push(""); }
    const left = items.filter(it => !stItem(it)); if(left.length){ L.push(`NOT COVERED YET (${left.length})`); left.forEach(it => L.push(`• ${it.title}`)); }
    const txt = L.join("\n");
    document.getElementById("mpov")?.remove();
    const o = document.createElement("div"); o.id = "mpov"; o.className = "mpov";
    o.innerHTML = `<div class="mpanel"><div class="mph"><div><h3>Wrap up</h3><span class="muted">${covered} of ${items.length} covered · ${open.length} open tasks${items.length - covered - waiting ? ` · ${items.length - covered - waiting} not covered yet` : ""}</span></div><button class="btn small" data-pclose>✕</button></div>
      <div class="mpb"><textarea id="mwt" style="width:100%;min-height:55vh;font-size:13px">${esc(txt)}</textarea><div class="macts"><button class="btn small primary" id="mwc">📋 Copy</button><span class="muted" style="font-size:13px">Paste it into Slack or an email yourself.</span></div></div></div>`;
    document.body.appendChild(o); o.onclick = e => { if(e.target === o) o.remove(); }; o.querySelector("[data-pclose]").onclick = () => o.remove();
    o.querySelector("#mwc").onclick = async () => { try { await navigator.clipboard.writeText(o.querySelector("#mwt").value); o.querySelector("#mwc").textContent = "Copied ✓"; } catch(e){ o.querySelector("#mwt").select(); } };
  };
  v.querySelectorAll("[data-mday]").forEach(a => a.onclick = e => { e.preventDefault(); ST.day[key] = a.dataset.mday; ST.drafts = {}; render(v, key, data, ppl); window.scrollTo(0, 0); });
  if(!MX.tp[key]) taskPeople(key).then(() => render(v, key, data, ppl));
  if(items.some(isPsu) && Date.now() - MX.psuAt > 120000) psuLoad().then(() => { if(key === "meet_or" && MX.psuAt && !(document.activeElement && document.activeElement.closest && document.activeElement.closest("textarea,input,select"))) render(v, key, data, ppl); else if(MX.open && (document.getElementById("mpov") || document.getElementById("mpovd"))) panel(); });
  if(!MX.bw[key]) bwLoad(key).then(() => { if(MX.open && (document.getElementById("mpov") || document.getElementById("mpovd"))) panel(); });
}
/* Home + bell (2026-11-10): tasks people were given in a meeting (my_meeting_tasks, hub_meeting_actions.sql). Tick done right here.
   Meeting name + topic only show when the person can open that meeting (rule 3). */
window.meetTasksHome = async function(el){
  if(!el) return; css();
  const r = await sb.rpc("my_meeting_tasks"); const a = r.data || []; if(r.error || !a.length){ el.innerHTML = ""; return; }
  const T = ymd(new Date());
  el.innerHTML = `<div class="card mtg"><b style="font-size:17px">📋 Your tasks from meetings <span class="muted" style="font-weight:400">${a.length}</span></b>
    ${a.map(t => `<div class="tk"><input type="checkbox" data-mhd="${t.id}" aria-label="Done"><div style="flex:1"><span class="tx">${esc(t.text)}</span>
      <small>${[t.due ? (t.due < T ? `<span class="mred">Overdue · ${esc(fmt(t.due))}</span>` : t.due === T ? `<span class="mamb">Due today</span>` : "Due " + esc(fmt(t.due))) : "",
        t.meet ? `<a href="#/${esc(t.meet)}">${esc(t.meet_name)} meeting</a>` : "From " + esc(t.meet_name), t.topic ? esc(t.topic) : "", t.by ? "from " + esc(t.by) : ""].filter(Boolean).join(" · ")}</small></div></div>`).join("")}</div>`;
  el.querySelectorAll("[data-mhd]").forEach(c => c.onchange = async () => { c.disabled = true;
    const w = await sb.rpc("meeting_task_set", { p_id:+c.dataset.mhd, p_done:true, p_off:false });
    if(w.error){ c.disabled = false; c.checked = false; return await mmAlert("Couldn't save: " + w.error.message); }
    c.closest(".tk").classList.add("done"); setTimeout(() => window.meetTasksHome(el), 900); });
};
window.meetTasksBell = async function(){
  const r = await sb.rpc("my_meeting_tasks"); const a = r.data || []; if(r.error || !a.length) return [];
  const T = ymd(new Date()), od = a.filter(t => t.due && t.due < T).length;
  return [{ ic:"📋", t:`${a.length} task${a.length === 1 ? "" : "s"} from meetings${od ? ` (${od} overdue)` : ""}`, s:a.slice(0, 2).map(t => t.text).join(" · "), href:"#/home" }];
};
})();
