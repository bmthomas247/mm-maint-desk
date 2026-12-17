/* desk-lic.js (Brandon 2026-10-28): Licensing round 2, kept out of desk.html so other desks' work there doesn't collide.
   desk.html calls window.MM_LIC(api) once and hooks in:
   - homes(): the ONE Track-based home list (hub table hub_homes, track_homes_sync.py) -> D.homes for every tab
   - fireOverlay(): Licensing ▸ Fire suppression saves (lic_fire) win over what Asana / Breezeway suggest
   - vFireSys(): Fire suppression tab (desk.html?only=firesys) · vLease(): Leases tab for L- homes (?only=lease)
   - newSection(): top of the Licensing page = Haylee's licensing work list (2026-11-18), see "Licensing work" below
   - feedFor(): license records kept in the hub (hub_licenses) stand in for the Dropbox sheet feed everywhere licInfo() is used
   - fireBlock(): a license can't be renewed without an up-to-date fire system, so license rows say so
   Tables are guarded in Supabase (hub_can('licensing'); Leases also hub_can('lease'); license records hub_licenses.sql); nothing here is the only lock. */
window.MM_LIC = function(A){
  var S = A.S, D = A.D, esc = A.esc;
  S.hubHomes = null; S.licFire = {}; S.licLease = {}; S.licNew = [];
  S.licRecs = []; S.licBy = {}; S.licMe = null; S.licNotes = []; S.licFiles = []; S.licSel = {}; S.licPsu = [];
  var NEW_DAYS = 120;   // "new in Track" window for New properties

  function sb(){ return window.MM_SB; }
  function isLicPage(){ return ["fire","firesys","lease"].indexOf(A.ONLY) >= 0; }
  function load(){ var c = sb(); if(!c) return Promise.resolve();
    var lic = isLicPage();
    var jobs = [c.from("hub_homes").select("code,track_id,name,active,bookable,kind,community,neighborhood,address,city,postal,beds,baths,track_created,photo").limit(5000),
                c.from("hub_licenses").select("*").eq("off", false).limit(3000)];
    if(lic) jobs.push(c.from("lic_fire").select("*").limit(5000), c.from("lic_lease").select("*").limit(5000),
                      c.from("lic_new_homes").select("*").eq("off", false).order("added_at", { ascending:false }).limit(500),
                      c.rpc("lic_me"), c.from("hub_license_notes").select("*").eq("off", false).order("at", { ascending:false }).limit(3000),
                      c.from("hub_license_files").select("*").eq("off", false).limit(3000), c.rpc("lic_psu_homes"), c.from("hub_lic_fill_skips").select("item,until,why,by_name,at").order("at", { ascending:false }).limit(3000),
                      c.from("hub_code_renames").select("old_code,new_code").eq("off", false).limit(500), c.rpc("owner_profile_ok"),
                      c.from("hub_lic_covers").select("code,covered_by").eq("off", false).limit(500), c.from("hub_lic_area_needs").select("community,kinds").eq("off", false).limit(500));
    return Promise.all(jobs).then(function(r){
      if(r[0] && !r[0].error && (r[0].data || []).length) S.hubHomes = r[0].data;
      setRecs(r[1]);
      if(lic){ S.licFire = {}; ((r[2] && r[2].data) || []).forEach(function(x){ S.licFire[x.code] = x; });
        S.licLease = {}; ((r[3] && r[3].data) || []).forEach(function(x){ S.licLease[x.code] = x; });
        S.licNew = (r[4] && r[4].data) || [];
        S.licMe = (r[5] && !r[5].error && r[5].data) || null;
        S.licNotes = (r[6] && !r[6].error && r[6].data) || []; S.licFiles = (r[7] && !r[7].error && r[7].data) || [];
        S.licPsu = (r[8] && !r[8].error && Array.isArray(r[8].data)) ? r[8].data : [];
        S.licSkips = {}; ((r[9] && !r[9].error && r[9].data) || []).forEach(function(x){ if(!S.licSkips[x.item]) S.licSkips[x.item] = x; });
        setRen(r[10]); S.ownOk = !!(r[11] && !r[11].error && r[11].data === true); setRules(r[12], r[13]); }
      A.derive(); A.render(); certCheck(); }).catch(function(){}); }
  /* after a save: only the licensing tables again */
  function loadLic(){ var c = sb(); if(!c) return Promise.resolve();
    return Promise.all([c.from("hub_licenses").select("*").eq("off", false).limit(3000),
      c.from("hub_license_notes").select("*").eq("off", false).order("at", { ascending:false }).limit(3000),
      c.from("hub_license_files").select("*").eq("off", false).limit(3000)]).then(function(r){
      setRecs(r[0]); if(r[1] && !r[1].error) S.licNotes = r[1].data || []; if(r[2] && !r[2].error) S.licFiles = r[2].data || [];
      A.derive(); A.render(); certCheck(); }).catch(function(){}); }
  function setRecs(res){ if(!res || res.error) return; S.licRecs = res.data || []; S.licBy = {};
    S.licRecs.forEach(function(r){ (S.licBy[r.code] = S.licBy[r.code] || []).push(r); });
    Object.keys(S.licBy).forEach(function(k){ S.licBy[k].sort(function(a, b){ return KORD.indexOf(a.kind) - KORD.indexOf(b.kind); }); }); }

  /* ---- one home list: every active Track unit; the Asana profile when there is one, a plain card when there isn't (e.g. a new home) ---- */
  function homes(profiles, ALIAS, COMPANY){ if(!S.hubHomes) return null;
    var canon = function(c){ c = String(c || "").trim(); return ALIAS[c] || c; }, byCode = {};
    Object.keys(profiles).forEach(function(k){ var p = profiles[k]; if(p && p.code) byCode[canon(p.code)] = p; });
    var out = S.hubHomes.filter(function(h){ return h.active && h.kind !== "other"; }).map(function(h){ var c = canon(h.code), p = byCode[c];
      var base = p ? Object.assign({}, p, { active:true }) : { code:c, community:h.community || "", active:true, info:[], appliances:[], heatTape:"", yearBuilt:"", trackOnly:true };
      base.code = c; if(c !== h.code) base.trackCode = h.code; base.track = h; return base; });
    /* homes added by hand in Property Details that aren't active in Track yet still show (2026-12-02, Pyper #91) */
    var inT = {}; out.forEach(function(o){ inT[o.code] = 1; });
    Object.keys(byCode).forEach(function(c){ var p = byCode[c]; if(p.addedAt && p.active !== false && !inT[c]) out.push(Object.assign({}, p, { code:c, active:true, notInTrack:true })); });
    return out.concat([COMPANY]).sort(function(a, b){ return a.code.localeCompare(b.code, undefined, { numeric:true }); }); }
  function trackHome(code){ return (S.hubHomes || []).filter(function(h){ return h.code === code; })[0] || null; }
  /* ---- the hub's home rules (2026-12-16, Jeff: "the licensing page needs to know the rules of the hub's new profiles") ----
     - licenses follow Track's home names, like Property Profiles + Owner Profiles (hub_code_renames + lic_home_rename, hub_lic_profiles.sql)
     - Short-Term / Lease / 2nd Home = the Property Profiles rule (pp_kind: L- = Lease, 2H- = 2nd Home); only Short-Term homes need a rental license
     - every card opens the home's Property Profile; the Owner profile link shows only to people who can open Owner profiles (rule 3) */
  S.licRen = {}; S.licRenTo = {}; S.ownOk = false;
  function setRen(res){ if(!res || res.error) return; S.licRen = {}; S.licRenTo = {};
    (res.data || []).forEach(function(x){ S.licRen[x.old_code] = x.new_code; (S.licRenTo[x.new_code] = S.licRenTo[x.new_code] || []).push(x.old_code); }); }
  function oldNames(code){ return S.licRenTo[code] || []; }
  /* Haylee's rules (Slack DM to Jeff 2026-12-16; hub_lic_haylee_rules.sql): homes another home's license covers (WG 3901A + B = WG 3901AB),
     and neighborhoods that need only some license kinds (Klaim Retreats, Deer Springs, Jordanelle Ridge, Coyote Ridge = Wasatch Health only) */
  S.licCover = {}; S.licCovers = {}; S.licArea = {};
  function setRules(cv, ar){ if(cv && !cv.error){ S.licCover = {}; S.licCovers = {};
      (cv.data || []).forEach(function(x){ S.licCover[x.code] = x.covered_by; (S.licCovers[x.covered_by] = S.licCovers[x.covered_by] || []).push(x.code); }); }
    if(ar && !ar.error){ S.licArea = {}; (ar.data || []).forEach(function(x){ S.licArea[x.community] = x.kinds || []; }); } }
  function coveredBy(code){ return S.licCover[code] || ""; }
  function covers(code){ return S.licCovers[code] || []; }
  /* the license kinds a home needs: its neighborhood's rule, else by county (Wasatch = Clerk license + Health permit) */
  function needKinds(code){ var t = trackHome(code) || {}; if(t.community && S.licArea[t.community]) return S.licArea[t.community];
    var c = A.countyOf ? A.countyOf(code) : ""; return c === "Park City" ? ["pc"] : c === "Summit" ? ["summit"] : c === "Wasatch" ? ["wasatch_clerk", "wasatch_health"] : []; }
  function ptype(code){ return /^L-/i.test(code) ? "lease" : /^2H-/i.test(code) ? "2h" : "str"; }
  var PT_NAME = { str:"Short-Term", lease:"Lease", "2h":"2nd Home" };
  function dHome(code){ return (D.homes || []).filter(function(h){ return h.code === code && !h.company; })[0] || null; }
  /* active = on the hub's home list (Track, or added by hand in Property Profiles) · setup = only in Property Set Up · gone = neither */
  function homeState(code){ if(!S.hubHomes) return "active"; if(dHome(code)) return "active"; if(psuOf(code).length) return "setup"; return "gone"; }
  function owners(code){ if(!A.ownerOf) return []; var o = null; try{ o = A.ownerOf(code); }catch(e){} if(!o || !o.can) return [];
    var seen = {}; return (o.list || []).map(function(x){ return String(x.name || "").trim(); }).filter(function(n){ if(!n || seen[n]) return false; seen[n] = 1; return true; }); }
  function homeLine(code){ var t = trackHome(code) || {}, ow = owners(code), bits = [];
    if(t.community) bits.push(t.community); if(ptype(code) !== "str") bits.push(PT_NAME[ptype(code)]);
    if(ow.length) bits.push("Owner: "+ow.slice(0, 2).join(", ")+(ow.length > 2 ? " +"+(ow.length - 2) : ""));
    if(covers(code).length) bits.push("Also covers "+covers(code).join(", "));
    return bits.join(" · "); }
  function homeFacts(code){ var t = trackHome(code) || {}, ow = owners(code), on = oldNames(code), a = [];
    if(t.address) a.push("📍 "+esc(t.address+(t.city ? ", "+t.city : "")));
    if(t.community) a.push(esc(t.community)+(ptype(code) !== "str" ? " · "+PT_NAME[ptype(code)] : ""));
    if(ow.length) a.push("👤 "+esc(ow.join(", ")));
    if(on.length) a.push("Was "+esc(on.join(", "))+" in Track");
    if(covers(code).length) a.push("This license also covers "+esc(covers(code).join(", ")));
    return a.join(" · "); }
  function homeSearch(code){ var t = trackHome(code) || {}; return [t.community, t.neighborhood, t.address, t.city, t.name, PT_NAME[ptype(code)], owners(code).join(" "), oldNames(code).join(" "), covers(code).join(" ")].join(" "); }
  /* opens the home's Property Profile inside the hub (browser Back comes back here) */
  function goProfile(code){ var url = "#/homes_"+ptype(code)+"/"+encodeURIComponent(code);
    try{ if(window.top && window.top !== window){ window.top.location.hash = url; return; } }catch(e){}
    location.href = "./"+url; }
  function copiesN(code){ var dl = function(c){ return ((A.licDocs ? A.licDocs(c) : []) || []).length; }, n = S.licFiles.filter(function(f){ return f.code === code; }).length + dl(code);
    oldNames(code).forEach(function(o){ n += dl(o); }); return n; }

  /* ---- fire ---- */
  function fireOverlay(code, o){ var f = S.licFire[code]; if(!f) return o;
    if(f.has_system === "yes") o.has = true; else if(f.has_system === "no" || f.has_system === "hoa"){ o.has = false; o.hoa = f.has_system === "hoa"; }
    if(f.last_inspection) o.last = f.last_inspection;
    o.exp = f.tag_expires || A.addYear(o.last); o.saved = f; return o; }
  function fireBlock(code, l){ var f = A.fireInfo(code); if(f.has !== true) return "";
    var fs = A.dueState(f.exp), lateBy = f.exp && l.exp && f.exp < l.exp;
    if(fs.k === "late" || fs.k === "none") return '<div class="note" style="color:var(--stop)">🔥 Fire system tag '+(fs.k === "none" ? "has no date" : "is out")+' — the license can\'t be renewed until it\'s current</div>';
    if(lateBy) return '<div class="note">🔥 Fire tag runs out '+esc(A.fmtD(f.exp))+', before this license</div>';
    return ""; }
  /* 2026-11-11 (Haylee #38): combo listings (ST 14 = ST 1 + ST 4, UM 3013 = UM 301 + UM 303) are licensed as their separate units */
  var LIC_SKIP = {"ST 14":1, "UM 3013":1};
  function vFireSys(){ var u = S.ui, flt = u.fsF || "due", hs = (D.homes || []).filter(function(h){ return !h.company && !LIC_SKIP[h.code]; });
    var rows = hs.map(function(h){ var f = A.fireInfo(h.code); return { code:h.code, f:f, fs:A.dueState(f.exp), ls:A.licState(A.licInfo(h.code)), need:A.needsLicense(h.code) }; });
    var has = rows.filter(function(r){ return r.f.has === true; }), maybe = rows.filter(function(r){ return r.f.has == null && r.f.bwListed; });
    var unsaved = has.filter(function(r){ return !S.licFire[r.code]; }).map(function(r){ return r.code; });
    var cnt = function(k){ return has.filter(function(r){ return r.fs.k === k; }).length; };
    var show = (flt === "maybe" ? maybe : flt === "all" ? rows.filter(function(r){ return r.f.has !== false; }) : has)
      .filter(function(r){ return flt === "all" || flt === "maybe" || (flt === "due" ? (r.fs.k === "late" || r.fs.k === "soon" || r.fs.k === "none") : r.fs.k === flt); })
      .sort(function(a, b){ return (a.f.exp || "0000").localeCompare(b.f.exp || "0000") || a.code.localeCompare(b.code, undefined, { numeric:true }); });
    var chips = '<div class="chiprow">'+[["due","Expired, due in 60 days or no date"],["late","Expired"],["soon","Due soon"],["none","No date"],["ok","Up to date"],["maybe","Not sure ("+maybe.length+")"],["all","All"]].map(function(c){
      return '<button class="chip" data-fsf="'+c[0]+'" aria-pressed="'+(flt === c[0])+'">'+c[1]+'</button>'; }).join("")+'</div>';
    var h = fillBtn("fire")+'<div class="sechead"><h2>Fire suppression</h2><p>Homes with a fire suppression system and when each tag runs out (a year after the last Pye-Barker inspection unless you set a date). A license can\'t be renewed without a current tag. Edit a home to set it for good.</p>'+
      '<div class="lpills"><span class="pill">🔥 '+has.length+(has.length === 1 ? ' home has' : ' homes have')+' a system</span>'+(cnt("late")?'<span class="pill late">'+cnt("late")+' expired</span>':'')+(cnt("soon")?'<span class="pill soon">'+cnt("soon")+' due soon</span>':'')+(cnt("none")?'<span class="pill mute">'+cnt("none")+' no date</span>':'')+(cnt("ok")?'<span class="pill ok">'+cnt("ok")+' good</span>':'')+'</div>'+chips+'</div>';
    var fneed = show.filter(function(r){ return r.f.has === true && r.fs.k !== "ok" && !A.fireQ(r.code); }).map(function(r){ return r.code; });
    h += '<section class="panel"><div class="ph"><h3>'+show.length+' home'+(show.length === 1 ? '' : 's')+'</h3>'+
      (unsaved.length ? '<button class="btn sm" data-fsseed="'+esc(unsaved.join(","))+'" title="Asana / Breezeway say these homes have a system; save them here so the weekly alert covers them">Save '+unsaved.length+' found systems to this list</button>' : '')+
      (fneed.length ? '<button class="btn sm pri" data-fireall="'+esc(fneed.join(","))+'">Create '+fneed.length+' check tasks in Breezeway</button>' : '')+'</div>'+
      (show.length ? '<div class="appl" style="border:0;border-radius:0;max-height:70vh;overflow-y:auto"><table class="t"><thead><tr><th>Home</th><th>System</th><th>Last inspection</th><th>Tag</th><th>License</th><th></th></tr></thead><tbody>'+show.map(function(r){
        var src = r.f.saved ? 'Saved here'+(r.f.saved.updated_by ? ' by '+esc(r.f.saved.updated_by) : '') : r.f.tasks.length ? 'From Pye-Barker / Breezeway tasks' : r.f.why.length ? 'From Asana' : r.f.bwListed ? 'Listed on the Breezeway home page — check' : '';
        return '<tr><td><a href="./#/homes/'+encodeURIComponent(r.code)+'" target="_top">'+esc(r.code)+'</a></td><td>'+(r.f.has === true ? 'Yes' : r.f.has === false ? 'No' : '<span class="muted">not sure</span>')+(src ? '<div class="note">'+src+'</div>' : '')+(r.f.saved && r.f.saved.notes ? '<div class="note">'+esc(r.f.saved.notes)+'</div>' : '')+'</td>'+
          '<td class="mono">'+esc(r.f.last ? A.fmtD(r.f.last) : "—")+'</td><td>'+A.duePill(r.fs)+'</td><td>'+(r.need ? A.duePill(r.ls)+((r.fs.k === "late" || r.fs.k === "none") && r.f.has === true ? '<div class="note">Can\'t renew until the tag is current</div>' : '') : '<span class="muted">No license needed</span>')+'</td>'+
          '<td style="white-space:nowrap"><button class="btn sm ghost" data-fsedit="'+esc(r.code)+'">Edit</button> '+A.fireBtn(r.code)+bwFail(r.code)+'</td></tr>'; }).join("")+'</tbody></table></div>' : '<div class="empty">Nothing here.</div>')+
      '<div class="pad note">Yes = saved on this page, Asana says there\'s a system, or there are Pye-Barker / fire suppression tasks for the home. The Breezeway home page lists a fire suppression item on most homes by default, so on its own that only means "not sure". Homes come from the Track home list.</div></section>';
    return h; }
  /* fire_tasks.py (ThinkStation, every 30 min) sends the queued check to Breezeway; say why when it couldn't */
  function bwFail(code){ var q = (S.bwq || {})[String("fire_"+code).replace(/[^A-Za-z0-9_\-.~:@+]/g, "_")];
    return q && q.status === "failed" ? '<div class="note" style="white-space:normal">Didn\'t reach Breezeway: '+esc(q.note || "unknown")+'</div>' : ""; }
  function mFire(code){ var f = A.fireInfo(code), s = S.licFire[code] || {};
    A.openModal("Fire suppression · "+code, '<div class="fields">'+
      A.sel("fs_has", "Fire suppression system", [["yes","Yes"],["no","No"],["hoa","Building / HOA handles it"],["","Not sure"]], f.has === true ? "yes" : s.has_system === "hoa" ? "hoa" : f.has === false ? "no" : "")+
      A.fld("fs_last", "Last inspection", f.last, "date")+A.fld("fs_exp", "Tag expires (blank = a year after the inspection)", s.tag_expires || "", "date")+'</div>'+
      '<label class="f"><span>Notes</span><textarea id="fs_notes">'+esc(s.notes || "")+'</textarea></label>',
      function(){ var row = { code:code, has_system:A.fv("fs_has") || null, last_inspection:A.fv("fs_last") || null, tag_expires:A.fv("fs_exp") || null, notes:A.fv("fs_notes") || null };
        return save("lic_fire", row, "code").then(function(ok){ if(ok){ A.toast("Saved"); A.closeModal(); } }); }, "Save"); }
  function seedFire(codes){ var rows = codes.map(function(c){ var f = A.fireInfo(c); return { code:c, has_system:"yes", last_inspection:f.last || null, notes:"Saved from "+(f.tasks.length ? "Pye-Barker / Breezeway tasks" : "Asana")+" on "+A.today() }; });
    if(!confirm("Save "+rows.length+" homes with a fire system to this list? You can edit any of them after.")) return;
    save("lic_fire", rows, "code").then(function(ok){ if(ok) A.toast(rows.length+" homes saved"); }); }

  /* ---- leases (L- homes) ---- */
  function vLease(){ var hs = (D.homes || []).filter(function(h){ return /^L-/i.test(h.code); });
    var rows = hs.map(function(h){ var l = S.licLease[h.code] || {}; return { code:h.code, h:h, l:l, st:A.dueState(l.expires) }; })
      .sort(function(a, b){ return (a.l.expires || "0000").localeCompare(b.l.expires || "0000") || a.code.localeCompare(b.code, undefined, { numeric:true }); });
    var c = function(k){ return rows.filter(function(r){ return r.st.k === k; }).length; };
    return '<div class="sechead"><h2>Leases</h2><p>Lease (L-) homes need a different kind of license than nightly rentals. Record what each one has and when it runs out. Homes come from the Track home list.</p>'+
      '<div class="lpills"><span class="pill">'+rows.length+' lease home'+(rows.length === 1 ? '' : 's')+'</span>'+(c("late")?'<span class="pill late">'+c("late")+' expired</span>':'')+(c("soon")?'<span class="pill soon">'+c("soon")+' due soon</span>':'')+(c("none")?'<span class="pill mute">'+c("none")+' nothing recorded</span>':'')+(c("ok")?'<span class="pill ok">'+c("ok")+' good</span>':'')+'</div></div>'+
      '<section class="panel">'+(rows.length ? '<div class="appl" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Home</th><th>License</th><th>License #</th><th>Expires</th><th>Notes</th><th></th></tr></thead><tbody>'+rows.map(function(r){
        return '<tr><td><a href="./#/homes/'+encodeURIComponent(r.code)+'" target="_top">'+esc(r.code)+'</a><div class="note">'+esc(r.h.community || "")+'</div></td><td>'+esc(r.l.lic_kind || "—")+'</td><td class="mono">'+esc(r.l.lic_no || "—")+'</td>'+
          '<td>'+A.duePill(r.st)+(r.l.issued ? '<div class="note">Issued '+esc(A.fmtD(r.l.issued))+'</div>' : '')+'</td><td>'+esc(r.l.notes || "")+(r.l.updated_by ? '<div class="note">Saved by '+esc(r.l.updated_by)+'</div>' : '')+'</td>'+
          '<td><button class="btn sm ghost" data-lsedit="'+esc(r.code)+'">Edit</button></td></tr>'; }).join("")+'</tbody></table></div>' : '<div class="empty">No lease homes in Track.</div>')+'</section>'; }
  function mLease(code){ var l = S.licLease[code] || {};
    A.openModal("Lease license · "+code, '<div class="fields">'+A.fld("ls_kind", "License (what kind)", l.lic_kind)+A.fld("ls_no", "License #", l.lic_no)+
      A.fld("ls_iss", "Issued", l.issued, "date")+A.fld("ls_exp", "Expires", l.expires, "date")+'</div><label class="f"><span>Notes</span><textarea id="ls_notes">'+esc(l.notes || "")+'</textarea></label>',
      function(){ return save("lic_lease", { code:code, lic_kind:A.fv("ls_kind") || null, lic_no:A.fv("ls_no") || null, issued:A.fv("ls_iss") || null, expires:A.fv("ls_exp") || null, notes:A.fv("ls_notes") || null }, "code")
        .then(function(ok){ if(ok){ A.toast("Saved"); A.closeModal(); } }); }, "Save"); }

  /* ---- new properties (2026-10-28 list; kept for any rows on it, new homes now come in as license records) ---- */
  var STEPS = [["setup","In Property Set Up"],["applied","License applied for"],["inspection","Waiting on inspection"],["licensed","Licensed"]];
  function stepName(k){ return (STEPS.filter(function(s){ return s[0] === k; })[0] || [k, k])[1]; }
  function oldNewSection(){ var cut = A.addDays(A.today(), -NEW_DAYS), man = S.licNew, mc = {};
    man.forEach(function(n){ mc[n.code] = 1; });
    var fresh = (S.hubHomes || []).filter(function(h){ return h.active && !LIC_SKIP[h.code] && h.kind === "nightly" && h.track_created && h.track_created >= cut && !mc[h.code]; })
      .sort(function(a, b){ return b.track_created.localeCompare(a.track_created); });
    var h = '<div class="sechead"><h2>New properties</h2><p>Licensing starts while a home is still in Property Set Up, often before it\'s in Track. Add it here; homes Track added in the last '+NEW_DAYS+' days show below on their own.</p>'+
      '<button class="btn sm pri" data-newadd="1">+ Add a home in set up</button></div>';
    h += '<section class="panel">'+manTable(man)+(man.length ? '' : '<div class="empty">No homes in set up on the list.</div>')+
      sheetOnly(mc)+
      (fresh.length ? '<div class="pad"><div class="lbl">New in Track (last '+NEW_DAYS+' days)</div><div class="lgrid">'+fresh.map(function(t){ var l = A.licInfo(t.code);
        return '<div class="lcard home"><div class="lh"><b>'+esc(t.code)+'</b>'+A.duePill(A.licState(l))+'</div><div class="note">Added to Track '+esc(A.fmtD(t.track_created))+(t.community ? ' · '+esc(t.community) : '')+'</div>'+
          '<div class="lrow"><span class="ql">License #</span><b>'+esc(l.no || "—")+'</b></div></div>'; }).join("")+'</div></div>' : '')+'</section><div style="height:14px"></div>';
    return h; }
  function manTable(man){ if(!man.length) return "";
    return '<div class="appl" style="border:0;border-radius:0"><table class="t"><thead><tr><th>Home</th><th>Step</th><th>License</th><th>Fire system</th><th>Notes</th><th></th></tr></thead><tbody>'+man.map(function(n){ var t = trackHome(n.code);
        return '<tr><td><b>'+esc(n.code)+'</b>'+(t && t.active ? ' <span class="pill ok">In Track</span>' : '')+'<div class="note">'+esc([n.address, n.county].filter(Boolean).join(" · "))+'</div></td>'+
          '<td><span class="pill '+(n.step === "licensed" ? "ok" : "soon")+'">'+esc(stepName(n.step))+'</span>'+(n.applied_on ? '<div class="note">Applied '+esc(A.fmtD(n.applied_on))+'</div>' : '')+'</td>'+
          '<td>'+esc(n.lic_kind || "—")+(n.lic_no ? '<div class="note mono">#'+esc(n.lic_no)+'</div>' : '')+(n.lic_exp ? '<div class="note">Expires '+esc(A.fmtD(n.lic_exp))+'</div>' : '')+'</td>'+
          '<td>'+(n.fire_needed === "yes" ? 'Yes' : n.fire_needed === "no" ? 'No' : '<span class="muted">not sure</span>')+'</td><td>'+esc(n.notes || "")+'<div class="note">Added by '+esc(n.added_by || "?")+'</div></td>'+
          '<td style="white-space:nowrap"><button class="btn sm ghost" data-newedit="'+esc(n.id)+'">Edit</button> <button class="btn sm ghost" data-newoff="'+esc(n.id)+'" title="Take it off this list (kept, not deleted)">Done</button></td></tr>'; }).join("")+'</tbody></table></div>'; }
  /* homes on Haylee's license sheets that aren't on (or are turned off) in Track: often a home still being set up (licenses_sync.py trackActive) */
  function sheetOnly(skip){ var f = (S.feeds.licenses || {}).homes || {};
    var hs = Object.keys(f).filter(function(c){ return f[c].trackActive === false && !skip[c] && !skip[f[c].sheetCode] && !S.licRen[c]; }).sort(function(a, b){ return a.localeCompare(b, undefined, { numeric:true }); });
    if(!hs.length) return "";
    return '<div class="pad"><div class="lbl">On a license sheet, not active in Track ('+hs.length+')</div><div class="note">Still being set up, or a home that left. Read from Haylee\'s Dropbox sheets.</div><div class="lgrid">'+hs.map(function(c){ var h = f[c], ex = h.lic.filter(function(e){ return e.exp; }).map(function(e){ return e.exp; }).sort()[0] || "",
        notes = h.lic.map(function(e){ return e.note; }).filter(Boolean).join(" · ");
      return '<div class="lcard home"><div class="lh"><b>'+esc(h.sheetCode || c)+'</b>'+A.duePill(A.dueState(ex))+'</div><div class="note">'+esc(h.county || "")+(h.sheetCode ? ' · Track: '+esc(c)+' (off)' : ' · off in Track')+'</div>'+
        (notes ? '<div class="note">'+esc(notes)+'</div>' : '')+
        (canEdit() ? '<div class="lrow"><button type="button" class="btn sm ghost" data-lwren="'+esc(c)+'" title="If Track renamed this home, file it under the name it has now">Same home as…</button></div>' : '')+'</div>'; }).join("")+'</div></div>'; }
  function mNew(id){ var n = S.licNew.filter(function(x){ return x.id === id; })[0] || { step:"setup" };
    A.openModal(id ? "New property · "+n.code : "Add a home in set up", '<div class="fields">'+A.fld("nh_code", "Home code (as it will be in Track)", n.code, "text", 'placeholder="PL 218"')+A.fld("nh_addr", "Address", n.address)+
      A.sel("nh_county", "County", [["","Not sure"],["Park City","Park City"],["Summit","Summit"],["Wasatch","Wasatch"],["Other","Other"]], n.county || "")+A.sel("nh_step", "Step", STEPS, n.step)+
      A.fld("nh_kind", "License (what kind)", n.lic_kind)+A.fld("nh_app", "Applied on", n.applied_on, "date")+A.fld("nh_no", "License #", n.lic_no)+A.fld("nh_exp", "License expires", n.lic_exp, "date")+
      A.sel("nh_fire", "Fire suppression system", [["","Not sure"],["yes","Yes"],["no","No"]], n.fire_needed || "")+'</div><label class="f"><span>Notes</span><textarea id="nh_notes">'+esc(n.notes || "")+'</textarea></label>',
      function(){ var code = A.fv("nh_code").trim().toUpperCase().replace(/\s+/g, " "); if(!code){ A.toast("Home code"); return; }
        var row = { code:code, address:A.fv("nh_addr") || null, county:A.fv("nh_county") || null, step:A.fv("nh_step"), lic_kind:A.fv("nh_kind") || null, applied_on:A.fv("nh_app") || null,
          lic_no:A.fv("nh_no") || null, lic_exp:A.fv("nh_exp") || null, fire_needed:A.fv("nh_fire") || null, notes:A.fv("nh_notes") || null };
        var p = id ? sb().from("lic_new_homes").update(row).eq("id", id) : sb().from("lic_new_homes").insert(row);
        return p.then(function(r){ if(r.error){ A.toast("Didn't save: "+r.error.message); return; } A.toast("Saved"); A.closeModal(); load(); }); }, "Save"); }

  function save(table, rows, key){ var c = sb(); if(!c){ A.toast("Sign in first"); return Promise.resolve(false); }
    return c.from(table).upsert(rows, { onConflict:key }).then(function(r){ if(r.error){ A.toast("Didn't save: "+r.error.message); return false; } load(); return true; }); }

  document.addEventListener("click", function(ev){ var t = ev.target.closest("[data-fsf],[data-fsedit],[data-fsseed],[data-lsedit],[data-newadd],[data-newedit],[data-newoff]"); if(!t) return;
    ev.preventDefault(); var d = t.dataset;
    if(d.fsf){ S.ui.fsF = d.fsf; A.render(); return; }
    if(d.fsedit) return mFire(d.fsedit);
    if(d.fsseed) return seedFire(d.fsseed.split(","));
    if(d.lsedit) return mLease(d.lsedit);
    if(d.newadd) return mNew("");
    if(d.newedit) return mNew(d.newedit);
    if(d.newoff){ if(!confirm("Take this home off the New properties list? It's kept, not deleted.")) return;
      sb().from("lic_new_homes").update({ off:true }).eq("id", d.newoff).then(function(r){ if(r.error) A.toast("Didn't save: "+r.error.message); else { A.toast("Off the list"); load(); } }); } });

  /* ================= Licensing work (2026-11-18, Jeff for Haylee: "easier to work through, add notes and become more automated") =================
     Every license is a hub record (hub_licenses.sql), first filled from Haylee's 4 Dropbox sheets. The top of the Licensing page is her work list:
     tiles (Do today, Renew soon, Waiting on the county, Inspections, New homes, No date, Owner / on hold, Good) -> cards grouped by license,
     tap a card = where it stands, dates, follow-up, notes, copies, history. Haylee + admins change records (lic_can_edit); anyone on the
     Licensing desk adds notes and copies (Haylee gets a bell tip for each one from someone else). */
  var KIND = { pc:{ label:"Park City business license", short:"Park City", grp:"Park City" },
    summit:{ label:"Summit County business license", short:"Summit", grp:"Summit County" },
    wasatch_clerk:{ label:"Wasatch County Clerk license", short:"Wasatch Clerk", grp:"Wasatch Clerk" },
    wasatch_health:{ label:"Wasatch Health Dept permit", short:"Wasatch Health", grp:"Wasatch Health Department" },
    other:{ label:"Other license", short:"Other", grp:"Other licenses" } };
  var KORD = ["pc","summit","wasatch_clerk","wasatch_health","other"];
  var LSTEP = [["need_apply","Need to apply","new"],["applied","Applied","new"],["fee_paid","Fee paid","new"],["insp_wait","Waiting on the county to schedule the inspection","new"],
    ["insp_sched","Inspection scheduled","new"],["insp_failed","Failed inspection","new"],["insp_passed","Passed inspection, waiting on the license","new"],
    ["renew_sent","Renewal submitted","renew"],["licensed","Licensed / renewed","renew"],
    ["bldg_hold","Waiting on the building / HOA","park"],["owner","Owner handles it","park"],["hold","On hold","park"],["stop","Not renewing","park"]];
  var STEP_DATE = { applied:"Applied on", fee_paid:"Paid on", insp_wait:"Asked on", insp_sched:"Inspection day", insp_failed:"Inspection day", insp_passed:"Passed on", renew_sent:"Sent on", licensed:"Licensed on" };
  var STEP_FU = { applied:14, fee_paid:14, insp_wait:7, insp_passed:14, renew_sent:21, insp_failed:3 };   // days until "follow up" (a suggestion, editable)
  var TILES = [["today","Do today"],["renew","Renew soon"],["waiting","Waiting on the county"],["insp","Inspections"],["newh","New homes"],["nodate","No date"],["park","Owner / on hold"],["good","Good"],["all","All"]];
  var FLD = { lic_no:"License #", expires:"Expires", paid:"Paid", step:"Where it stands", step_on:"Step date", follow_up:"Follow up", address:"Address", kind_other:"License name" };
  function lstepName(k){ return ((LSTEP.filter(function(s){ return s[0] === k; })[0]) || [k, k || ""])[1]; }
  function canEdit(){ return !!(S.licMe && S.licMe.edit); }
  function canNote(){ return !!(S.licMe && S.licMe.notes); }
  function hubOn(){ return S.licRecs.length > 0; }
  function recById(id){ id = +id; return S.licRecs.filter(function(r){ return r.id === id; })[0] || null; }
  function first(n){ return String(n || "").split(" ")[0]; }
  function daysTo(d){ return Math.round((Date.parse(d+"T12:00:00") - Date.parse(A.today()+"T12:00:00")) / 864e5); }
  function fmtTime(t){ try{ return new Date(t).toLocaleString([], { month:"short", day:"numeric", hour:"numeric", minute:"2-digit" }); }catch(e){ return String(t || "").slice(0, 16); } }
  function kName(r){ return r.kind === "other" ? (r.kind_other || "Other license") : (KIND[r.kind] || KIND.other).short; }
  /* Freshdesk ticket numbers in a note become links (#106066 or ticket 106066) */
  function linky(s){ return esc(s).replace(/(#|ticket\s*#?\s*)(1\d{5})\b/gi, function(m, a, n){ return '<a href="https://moosemanagement.freshdesk.com/a/tickets/'+n+'" target="_blank" rel="noopener">'+m+'</a>'; }); }

  /* hub records -> the same shape as the Dropbox sheet feed, so licInfo / Property Details / the Licenses table all follow the hub */
  function feedFor(code){ var rs = (S.licBy[code] || []).filter(function(r){ return r.kind !== "other"; }); if(!rs.length) return null;
    var cty = rs.some(function(r){ return /^wasatch/.test(r.kind); }) ? "Wasatch" : rs.some(function(r){ return r.kind === "summit"; }) ? "Summit" : "Park City";
    return { hub:true, county:cty, sheetCode:(rs.filter(function(r){ return r.sheet_code; })[0] || {}).sheet_code, lic:rs.map(function(r){ var e = { kind:KIND[r.kind].label };
      if(r.lic_no) e.no = r.lic_no; if(r.expires) e.exp = r.expires; if(r.paid) e.paid = r.paid === "paid" ? "PAID" : "NOT PAID";
      if(r.step && r.step !== "licensed") e.note = lstepName(r.step)+(r.step_on ? " "+A.fmtD(r.step_on) : "");
      if(!e.exp && !e.note) e.note = "no date yet";
      return e; }) }; }

  /* the home's row on the Dropbox sheet right now, and whether it changed since the hub copy */
  function sheetEntry(r){ var hs = ((S.feeds.licenses || {}).homes || {}), h = hs[r.code]; if(!h) oldNames(r.code).some(function(o){ return (h = hs[o]); }); if(!h) return null; var lab = (KIND[r.kind] || {}).label;
    return (h.lic || []).filter(function(e){ return e.kind === lab; })[0] || null; }
  function sheetChanged(r){ if(!r.sheet || r.virtual) return false; var e = sheetEntry(r); if(!e) return false;
    return ["no","exp","paid","note"].some(function(k){ return String(e[k] || "") !== String(r.sheet[k] || ""); }); }
  function sheetLine(e){ return e ? [e.no ? "License # "+e.no : "no license #", e.exp ? "expires "+A.fmtD(e.exp) : "no date", e.paid || "", e.note ? "note: "+e.note : ""].filter(Boolean).join(" · ") : "not on the sheet"; }
  function hubLine(r){ return [r.lic_no ? "License # "+r.lic_no : "no license #", r.expires ? "expires "+A.fmtD(r.expires) : "no date", r.paid === "paid" ? "PAID" : r.paid ? "NOT PAID" : ""].filter(Boolean).join(" · "); }

  /* Property Set Up (Launch Pad) homes, 2026-11-18 (lic_psu_homes, hub_licenses_psu.sql): being set up / for sale / leaving.
     Launch Pad keeps Haylee's sheet-style codes; the database maps them (codes). Haylee + admins only. */
  var PSU_LBL = { str:"🏗 Being set up", lease:"🏗 Lease being set up", sale:"🏷 For sale", off:"👋 Leaving Moose" };
  function psuOf(code){ return (S.licPsu || []).filter(function(j){ return (j.codes || []).indexOf(code) >= 0 || j.code === code; }); }
  function psuLine(r){ var ps = psuOf(r.code); if(!ps.length) return "";
    return ps.map(function(j){ var x = (PSU_LBL[j.kind] || "In Property Set Up")+" (Property Set Up"+(j.started ? ", since "+A.fmtD(j.started) : "")+")";
      if(j.insp_on && !(r.step === "insp_sched" && r.step_on === j.insp_on)) x += " · it has the county inspection on "+A.fmtD(j.insp_on)+(j.insp_done ? " (done)" : "");
      return x; }).join(" · "); }
  /* why a license is on the list, and which tile it belongs to */
  function cls(r){ var td = A.today(), s = r.step || "", e = r.expires, d = e ? daysTo(e) : null;
    if(r.virtual) return { g:"newh", why:r.miss ? "Has a "+(S.licBy[r.code] || []).map(function(x){ return kName(x); }).join(" + ")+" license, but no "+(KIND[r.kind] || KIND.other).label+" on file. Wasatch homes need both." :
      r.psu ? "In Property Set Up · no license on file" : "No license on file", at:"" };
    var ps = psuOf(r.code), leaving = ps.some(function(j){ return j.kind === "off"; }), selling = ps.some(function(j){ return j.kind === "sale"; });
    if(leaving && s !== "stop") return { g:"today", why:"Leaving Moose — cancel the license, or mark it Not renewing", at:"" };
    var inprog = /^(applied|fee_paid|insp_wait|insp_sched|insp_passed|renew_sent|insp_failed)$/.test(s), park = /^(bldg_hold|owner|hold|stop)$/.test(s);
    var hs = homeState(r.code);
    if(hs === "gone" && s !== "stop") return { g:"today", why:S.licRen[r.code] ? "Track renamed this home "+S.licRen[r.code]+" — move it onto that home" : "Not on the hub's home list — renamed in Track, or left Moose? Move it, or mark Not renewing", at:"", gone:true };
    if(hs === "active" && ptype(r.code) !== "str" && !park) return { g:"today", why:"A "+PT_NAME[ptype(r.code)]+" home now — those don't need a rental license. Keep it, or mark Not renewing?", at:"" };
    if(r.follow_up && r.follow_up <= td) return { g:"today", why:r.follow_up === td ? "Follow up today" : "Follow-up was due "+A.fmtD(r.follow_up), at:r.follow_up };
    if(s === "insp_sched" && r.step_on && r.step_on < td) return { g:"today", why:"Inspection was "+A.fmtD(r.step_on)+" — how did it go?", at:r.step_on };
    if(s === "insp_failed") return { g:"today", why:"Failed inspection — set up the re-inspection", at:r.step_on || "" };
    if(selling && !park && e && d <= 60) return { g:"today", why:"For sale — "+(d < 0 ? "expired "+A.fmtD(e) : "renews "+A.fmtD(e))+": renew it, or let it go?", at:e };
    if(e && e < td && !inprog && !park) return { g:"today", why:"Expired "+A.fmtD(e), at:e };
    if(park) return { g:"park", why:lstepName(s), at:e || "" };
    if(certWait(r)) return r.step_on < A.addDays(td, -14) ? { g:"today", why:"Licensed "+A.fmtD(r.step_on)+" — still no certificate copy. Check with the county, or add the copy", at:r.step_on }
      : { g:"waiting", why:"Licensed "+A.fmtD(r.step_on)+" · waiting on the certificate", at:r.step_on };
    if(s === "insp_sched") return { g:"insp", why:"Inspection "+(r.step_on ? A.fmtD(r.step_on) : "— date not set"), at:r.step_on || "9999" };
    if(s === "insp_wait") return { g:"insp", why:"Waiting on the county to schedule the inspection", at:r.follow_up || "9999" };
    if(inprog) return { g:"waiting", why:lstepName(s)+(r.step_on ? " "+A.fmtD(r.step_on) : "")+(r.follow_up ? " · follow up "+A.fmtD(r.follow_up) : ""), at:r.follow_up || "9999" };
    if(s === "need_apply") return { g:"newh", why:"Need to apply", at:"" };
    if(e && d <= 60) return { g:"renew", why:"Renew by "+A.fmtD(e)+" ("+d+" day"+(d === 1 ? "" : "s")+")", at:e };
    if(!e) return { g:"nodate", why:"No expiration date", at:"" };
    return { g:"good", why:"Good to "+A.fmtD(e), at:e }; }
  function guessKind(code){ var nk = needKinds(code), have = (S.licBy[code] || []).map(function(r){ return r.kind; });
    return nk.filter(function(k){ return have.indexOf(k) < 0; })[0] || nk[0] || ""; }
  /* every license record + one "no license on file" card per active nightly Track home with no record at all */
  function items(){ var out = S.licRecs.filter(function(r){ return !r.off; }).map(function(r){ return { r:r, c:cls(r) }; });
    (D.homes || []).forEach(function(h){ if(h.company || LIC_SKIP[h.code] || !A.needsLicense(h.code) || S.licBy[h.code] || (h.trackCode && S.licBy[h.trackCode])) return;
      if(h.track && h.track.kind && h.track.kind !== "nightly") return;
      var v = { virtual:true, id:"v:"+h.code, code:h.code, kind:guessKind(h.code) || "other", psu:psuOf(h.code).length > 0 }; out.push({ r:v, c:cls(v) }); });
    /* a Wasatch home with one of its two licenses but not the other (Health-only neighborhoods need only Health) */
    (D.homes || []).forEach(function(h){ var have = S.licBy[h.code]; if(h.company || LIC_SKIP[h.code] || !A.needsLicense(h.code) || !have || !have.length) return;
      if(h.track && h.track.kind && h.track.kind !== "nightly") return; if(have.some(function(r){ return r.step === "stop"; })) return;
      var hk = have.map(function(r){ return r.kind; });
      needKinds(h.code).forEach(function(k){ if(k.indexOf("wasatch") !== 0 || hk.indexOf(k) >= 0) return;
        var v = { virtual:true, miss:true, id:"v:"+h.code+":"+k, code:h.code, kind:k, psu:false }; out.push({ r:v, c:cls(v) }); }); });
    var seen = {}; out.forEach(function(it){ seen[it.r.code] = 1; });
    (S.licPsu || []).forEach(function(j){ if(j.kind !== "str") return; (j.codes || [j.code]).forEach(function(c){ if(seen[c] || S.licBy[c]) return; seen[c] = 1;
      var v = { virtual:true, id:"v:"+c, code:c, kind:guessKind(c) || "other", psu:true }; out.push({ r:v, c:cls(v) }); }); });
    return out; }
  /* who wrote a note, short; notes copied from a sheet's NOTES column say so (their real date isn't known) */
  function noteWho(n){ return n.src === "import" && /^From the license sheet/.test(n.by_name || "") ? "Sheet note" : first(n.by_name) || "Note"; }
  function noteText(n){ return n.src === "import" ? String(n.note).replace(/^On the .*? sheet: /, "") : n.note; }
  function noteWhen(n){ return n.src === "import" && /^From the license sheet/.test(n.by_name || "") ? "" : A.fmtD(String(n.at).slice(0, 10)); }
  function lastNote(r){ return S.licNotes.filter(function(n){ return n.code === r.code && (!n.license_id || n.license_id === r.id); })[0] || null; }

  /* one license = one box; boxes run 4 across in ONE grid (no county breaks = no half-empty rows). Jeff 2026-11-18. */
  function pillOf(r){ var e = r.expires, st = A.dueState(e), cls = { late:"stop", soon:"waiting", ok:"done", none:"mute" }[st.k];
    /* short dates so the pill fits beside the home code: Jan 15 this year, 9/30/27 another year */
    var md = function(d){ try{ var x = new Date(d+"T12:00:00");
        return d.slice(0, 4) === A.today().slice(0, 4) ? x.toLocaleDateString(undefined, { month:"short", day:"numeric" }) : (x.getMonth() + 1)+"/"+x.getDate()+"/"+String(x.getFullYear()).slice(2); }catch(z){ return A.fmtD(d); } };
    var t = !e ? "No date" : st.k === "late" ? "Expired "+md(e) : st.k === "soon" ? "Due "+new Date(e+"T12:00:00").toLocaleDateString(undefined, { month:"short", day:"numeric" }) : "Good to "+md(e);
    return { t:t, cls:cls }; }
  function shortPill(r){ var p = pillOf(r); return '<span class="pill '+p.cls+'">'+esc(p.t)+'</span>'; }
  function psuShort(r){ var j = psuOf(r.code)[0]; return j ? (PSU_LBL[j.kind] || "In Property Set Up")+(j.started ? " · "+A.fmtD(j.started) : "") : ""; }
  /* every copy of a home's license papers, newest license first (Dropbox copies + copies added in the hub) */
  function licCopies(code){ var dd = [].concat((A.licDocs ? A.licDocs(code) : []) || []); oldNames(code).forEach(function(o){ dd = dd.concat((A.licDocs ? A.licDocs(o) : []) || []); });
    var all = dd.map(function(x){ return { path:x.path, name:x.name || "", kind:x.kind === "License" ? "License" : "Inspection report", year:+x.year || 0, at:"", from:"From Dropbox" }; })
      .concat(S.licFiles.filter(function(f){ return f.code === code; }).map(function(x){ return { path:x.path, name:x.name || "", kind:x.kind || "License", year:+x.year || 0, at:x.at || "",
        from:"Added by "+(first(x.by_name) || "someone")+(x.at ? " · "+fmtTime(x.at) : "") }; }));
    return all.sort(function(a, b){ return (a.kind === "License" ? 0 : 1) - (b.kind === "License" ? 0 : 1) || b.year - a.year || String(b.at).localeCompare(String(a.at)); }); }
  /* certificate copy after "Licensed" (Jeff 2026-12-16). Only licenses marked Licensed from Dec 16 on are checked.
     A copy counts when it's a License (not an inspection report) for this license (Wasatch Clerk vs Health by folder name,
     hub uploads by the license they were added to) and it's dated no more than 45 days before the Licensed day. */
  var CERT_FROM = "2026-12-16";
  function certFits(r, path, lid){ if(lid) return +lid === +r.id; var x = String(path || "").toLowerCase();
    if(r.kind === "wasatch_health") return /health/.test(x); if(r.kind === "wasatch_clerk") return !/health/.test(x); return true; }
  function certWait(r){ if(!r || r.virtual || r.step !== "licensed" || !r.step_on || r.step_on < CERT_FROM) return false;
    var lim = A.addDays(r.step_on, -45), codes = [r.code].concat(oldNames(r.code)), ok = false;
    codes.forEach(function(c){ ((A.licDocs ? A.licDocs(c) : []) || []).forEach(function(d){
      if(d.kind === "License" && (d.date || "") >= lim && certFits(r, d.path)) ok = true; }); });
    S.licFiles.forEach(function(f){ if(codes.indexOf(f.code) >= 0 && (f.kind || "License") === "License" && String(f.at || "").slice(0, 10) >= lim && certFits(r, f.path || f.name, f.license_id)) ok = true; });
    return !ok; }
  S.licCheck = null; var certTimer = null;
  function certLooking(){ var k = S.licCheck; return !!(k && !k.done && k.asked && Date.now() - Date.parse(k.asked) < 20 * 60e3); }
  function certCheck(){ var c = sb(); if(!c || !isLicPage()) return; var was = certLooking();
    c.rpc("lic_cert_check").then(function(r){ if(r.error) return; S.licCheck = r.data || null;
      if(was && !certLooking()) A.render(); else if(certLooking() !== was) redrawList();
      clearTimeout(certTimer); if(certLooking()) certTimer = setTimeout(certCheck, 20000); }).catch(function(){}); }
  function certLastLooked(){ var f = S.feeds && S.feeds["license-docs"]; return f && f.at ? fmtTime(f.at) : ""; }
  /* Property Profiles look (Jeff 2026-12-16): each card leads with the home's photo, like a Property Profiles card */
  function photoOf(code){ var t = trackHome(code) || {}; return t.photo || ""; }
  /* the card's copy line: the newest license opens with one tap; Add goes straight to the file picker */
  function copyStrip(r){ if(certWait(r)) return certStrip(r); var cs = licCopies(r.code), n = cs.length, add = canNote() ? '<button type="button" class="lwclink" data-lwaddcopy="'+r.id+'">+ Add a copy</button>' : '';
    if(!n) return '<div class="lwcopy none"><span>No license copy on file</span>'+add+'</div>';
    var f = cs[0];
    var what = f.kind === "License" ? "license" : "inspection report";
    return '<div class="lwcopy"><a href="#" class="lwcdoc" data-ldoc="'+esc(f.path)+'" title="Open '+esc(f.name || 'this copy')+'">📄 Open the '+(f.year ? f.year+' ' : '')+what+'</a>'+
      (n > 1 ? '<button type="button" class="lwclink" data-lwopentab="'+r.id+'|copies">See all '+n+' copies ›</button>' : '')+add+'</div>'; }
  function certStrip(r){ var n = licCopies(r.code).length, last = certLastLooked();
    return '<div class="lwcopy wait"><div class="lwcwt">⏳ Waiting on the certificate</div><div class="lwcwm">'+
      (certLooking() ? '🔎 Looking in Dropbox now…' : 'Save it in Dropbox like always and the hub picks it up'+(last ? ' · last looked '+esc(last) : ''))+'</div>'+
      '<div class="lwcwb">'+(canEdit() && !certLooking() ? '<button type="button" class="lwclink" data-lwlook="1">Look again now</button>' : '')+
      (canNote() ? '<button type="button" class="lwclink" data-lwaddcopy="'+r.id+'">+ Add a copy</button>' : '')+
      (n ? '<button type="button" class="lwclink" data-lwopentab="'+r.id+'|copies">See older copies ('+n+') ›</button>' : '')+'</div></div>'; }
  function card(it, ed){ var r = it.r, c = it.c, ln = r.virtual ? null : lastNote(r), sc = sheetChanged(r), meta = [], ps = psuShort(r), hl = homeLine(r.code);
    var tone = c.g === "today" ? "stop" : c.g === "renew" ? "wait" : c.g === "good" ? "go" : c.g === "park" ? "mute" : "info";
    if(r.lic_no) meta.push('License # <b class="mono">'+esc(r.lic_no)+'</b>');
    if(r.paid === "not_paid") meta.push('<span class="lwbad">not paid</span>');
    if(r.step && !/^(waiting|park|insp)$/.test(c.g) && r.step !== "licensed") meta.push(esc(lstepName(r.step))+(r.step_on ? ' '+esc(A.fmtD(r.step_on)) : ''));
    var lpd = psuOf(r.code).filter(function(j){ return j.insp_on && !(r.step === "insp_sched" && r.step_on === j.insp_on); })[0];
    if(lpd) meta.push('Property Set Up has the county on '+esc(A.fmtD(lpd.insp_on)));
    if(sc) meta.push('<span class="lwbad">Dropbox sheet changed</span>');
    var nt = ln ? noteText(ln) : "", pl = r.virtual ? { t:r.miss ? "No "+kName(r)+" yet" : "No license", cls:"mute" } : pillOf(r), ph = photoOf(r.code);
    return '<div class="lwc lwpc t-'+tone+(S.licSel[r.id] ? ' sel' : '')+'"'+(r.virtual ? '' : ' data-lwopen="'+r.id+'" tabindex="0" role="button" aria-label="Open '+esc(r.code)+' '+esc(kName(r))+'"')+'>'+
      '<div class="lwph'+(ph ? '' : ' nophoto')+'"'+(ph ? ' style="background-image:url(\''+esc(ph)+'\')"' : '')+'>'+
        '<span class="lwst"><i class="d-'+pl.cls+'"></i>'+esc(pl.t)+'</span>'+
        (ed && !r.virtual ? '<label class="lwsel" title="Pick to change several at once"><input type="checkbox" data-lwsel="'+r.id+'"'+(S.licSel[r.id] ? ' checked' : '')+' aria-label="Pick '+esc(r.code)+'"></label>' : '')+
        '<b class="lwcode">'+esc(r.code)+'</b></div>'+
      '<div class="lwhb"><div class="lwc2"><span class="lwk k-'+esc(r.kind)+'">'+esc(kName(r))+'</span>'+(ps ? '<span class="lwk lwkpsu">'+esc(ps)+'</span>' : '')+'</div>'+
        '<div class="lwwhy">'+esc(c.why)+'</div>'+(meta.length ? '<div class="lwmeta">'+meta.join(' · ')+'</div>' : '')+
        (hl || !c.gone ? '<div class="lwhome"><span class="lwht">'+esc(hl)+'</span>'+(c.gone ? '' : '<button type="button" class="lwclink" data-lwprof="'+esc(r.code)+'" title="Open '+esc(r.code)+'\'s Property Profile">Home profile ›</button>')+'</div>' : '')+
        (ln ? '<div class="lwnote" title="'+esc(nt)+'">💬 <b>'+esc(noteWho(ln))+'</b>'+(noteWhen(ln) ? ', '+esc(noteWhen(ln)) : '')+': '+linky(nt)+'</div>' : '')+(r.virtual ? '' : copyStrip(r))+
        '<div class="lwact">'+(c.gone && ed ? '<button class="btn sm pri" data-lwren="'+esc(r.code)+'">Move to the right home</button>' : '')+(r.virtual ? (ed ? '<button class="btn sm pri" data-lwstart="'+esc(r.code)+'|'+esc(r.kind && r.kind !== "other" ? r.kind : guessKind(r.code))+'">+ Start '+(r.miss ? esc(kName(r)) : 'a license')+'</button>' : '') :
          '<button class="btn sm'+(ed && c.g !== "good" ? ' pri' : '')+'" data-lwopenb="'+r.id+'">'+(ed ? 'Update' : 'Open')+'</button>'+
          (ed && /^(today|renew|waiting)$/.test(c.g) ? '<button class="btn sm ghost" data-lwrenew="'+r.id+'">✓ Renewed</button>' : '')+
          (canNote() ? '<button class="btn sm ghost lwnb" data-lwnq="'+r.id+'" title="Add a note">+ Note</button>' : ''))+'</div></div></div>'; }
  function filtered(all){ var u = S.ui, q = String(u.lwQ || "").trim().toLowerCase();
    return all.filter(function(it){ var r = it.r;
      if(u.lwC && (KIND[r.kind] || KIND.other).grp !== u.lwC) return false;
      if(!q) return true;
      return [r.code, r.lic_no, r.sheet_code, kName(r), lstepName(r.step), it.c.why, psuLine(r), homeSearch(r.code)].join(" ").toLowerCase().indexOf(q) >= 0; }); }
  function listHtml(){ var u = S.ui, ed = canEdit(), tile = u.lwT || "today", all = filtered(items());
    var show = all.filter(function(it){ return tile === "all" || it.c.g === tile; });
    if(!show.length) return '<div class="lwempty">'+(tile === "today" ? "Nothing to do today. 🎉 Pick another tile above." : "Nothing here.")+'</div>';
    show.sort(function(a, b){ return KORD.indexOf(a.r.kind) - KORD.indexOf(b.r.kind) || String(a.c.at || "").localeCompare(String(b.c.at || "")) || a.r.code.localeCompare(b.r.code, undefined, { numeric:true }); });
    var ids = show.filter(function(it){ return !it.r.virtual; }).map(function(it){ return it.r.id; });
    var tn = (TILES.filter(function(t){ return t[0] === tile; })[0] || [0, ""])[1], lm = listMode();
    return '<div class="lwtool"><span class="lwcnt"><b>'+show.length+'</b> license'+(show.length === 1 ? '' : 's')+(tn && tile !== "all" ? ' · '+esc(tn) : '')+'</span>'+(ed && ids.length > 1 ? '<button type="button" class="lwlink" data-lwselall="'+ids.join(",")+'">Pick all '+ids.length+'</button>' : '')+
      '<span class="lwseg">'+[["grid","▦ Cards"],["rows","☰ List"]].map(function(x){ return '<button type="button" data-lwlist="'+x[0]+'" class="'+(lm === x[0] ? 'on' : '')+'">'+x[1]+'</button>'; }).join("")+'</span></div>'+
      '<div class="lwgrid'+(lm === "rows" ? ' rows' : '')+'">'+show.map(function(it){ return card(it, ed); }).join("")+'</div>'; }
  function listMode(){ var v = S.ui.lwList; if(!v){ try{ v = localStorage.getItem("mm_lic_list"); }catch(e){} } return v === "rows" ? "rows" : "grid"; }
  function bulkHtml(){ var ids = Object.keys(S.licSel).filter(function(k){ return S.licSel[k]; }); if(!ids.length || !canEdit()) return "";
    return '<div class="lwbulk"><b>'+ids.length+' picked</b>'+
      '<select id="lwb_step" aria-label="Where it stands"><option value="">Where it stands…</option>'+LSTEP.map(function(s){ return '<option value="'+s[0]+'">'+esc(s[1])+'</option>'; }).join("")+'</select>'+
      '<label>Date <input type="date" id="lwb_on"></label><label>Follow up <input type="date" id="lwb_fu"></label>'+
      '<select id="lwb_paid" aria-label="Paid"><option value="">Paid?</option><option value="paid">Paid</option><option value="not_paid">Not paid</option></select>'+
      '<button type="button" class="btn sm pri" data-lwbapply="1">Change '+ids.length+'</button><button type="button" class="btn sm ghost" data-lwbclear="1">Clear</button></div>'; }
  function newNotesHtml(){ var me = (S.licMe || {}).name || "", cut = Date.now() - 7 * 864e5;
    var ns = S.licNotes.filter(function(n){ return n.src !== "import" && n.by_name !== me && Date.parse(n.at) > cut; }).slice(0, 6);
    if(!ns.length) return "";
    return '<details class="lwnew"><summary><b>💬 '+ns.length+' new note'+(ns.length === 1 ? '' : 's')+' from the team</b> · last 7 days</summary>'+ns.map(function(n){
      return '<button type="button" class="lwnr" data-lwnote-open="'+(n.license_id || "")+'" data-lwhome="'+esc(n.code)+'"><b>'+esc(n.code)+'</b> · '+esc(first(n.by_name))+', '+esc(fmtTime(n.at))+': '+esc(n.note.length > 160 ? n.note.slice(0, 160)+"…" : n.note)+'</button>'; }).join("")+'</details>'; }
  var VIEWS = [["work","📋 To-do list"],["area","🗺 By county"],["table","📑 Every license"]];
  function view(){ if(!hubOn()) return "all"; var v = S.ui.licView; if(!v){ try{ v = localStorage.getItem("mm_lic_view"); }catch(e){} } return /^(work|area|table)$/.test(v || "") ? v : "work"; }
  function viewBar(){ var v = view(); return '<div class="lwviews" role="tablist" aria-label="How to look at licenses">'+VIEWS.map(function(x){
      return '<button type="button" role="tab" class="lwvw'+(v === x[0] ? ' on' : '')+'" aria-selected="'+(v === x[0])+'" data-lwview="'+x[0]+'">'+x[1]+'</button>'; }).join("")+'</div>'; }
  function viewHead(){ return '<div class="lwhero lwhero2"><div class="lwkick">Moose Management · Park City</div><h1>Licensing</h1><p>'+(view() === "area" ? "Every home by county, then neighborhood." : "Every Short-Term home's license # and expiration.")+' Work through what needs doing in the <b>To-do list</b>.</p>'+viewBar()+'</div>'; }
  function workInner(){ if(view() !== "work") return viewHead(); var u = S.ui, ed = canEdit(), me = S.licMe || {}, tile = u.lwT || "today", all = filtered(items().filter(function(it){ return !u.lwC || (KIND[it.r.kind] || KIND.other).grp === u.lwC; }));
    var cnt = {}; TILES.forEach(function(t){ cnt[t[0]] = 0; }); all.forEach(function(it){ cnt[it.c.g] = (cnt[it.c.g] || 0) + 1; }); cnt.all = all.length;
    var grpCnt = {}; items().forEach(function(it){ var g = (KIND[it.r.kind] || KIND.other).grp; grpCnt[g] = (grpCnt[g] || 0) + 1; });
    var hi = ed && first(me.name) ? "Hi "+esc(first(me.name))+" — " : "";
    var G = ['', 'Park City', 'Summit County', 'Wasatch Clerk', 'Wasatch Health Department', 'Other licenses'].filter(function(g){ return !g || grpCnt[g]; });
    return '<div class="lwhero"><div class="lwkick">Moose Management · Park City</div>'+
        '<div class="lwtop"><div><h1>Licensing</h1><p>'+hi+(cnt.today || 0)+' to do today · '+(cnt.renew || 0)+' renewal'+(cnt.renew === 1 ? '' : 's')+' in the next 60 days · '+(cnt.waiting || 0)+' waiting on the county.'+
          (ed ? '' : ' You can add notes and license copies; Haylee changes the records.')+'</p></div>'+
          (ed ? '<div class="lwhbtns">'+fillBtn("lic")+'<button type="button" class="lwadd" data-lwadd="1">+ Add a license</button></div>' : '')+'</div>'+viewBar()+
        '<div class="lwsrch"><span aria-hidden="true">🔎</span><input type="search" id="lwq" placeholder="Search anything: home, owner, neighborhood, license #, step…" value="'+esc(u.lwQ || "")+'" aria-label="Find"></div></div>'+
      '<div class="lwtiles">'+TILES.map(function(t){ return '<button type="button" class="lwt'+(tile === t[0] ? ' on' : '')+(t[0] === "today" && cnt.today ? ' hot' : '')+'" data-lwt="'+t[0]+'"><b>'+(cnt[t[0]] || 0)+'</b><span>'+esc(t[1])+'</span></button>'; }).join("")+'</div>'+
      '<div class="lwlay"><aside class="lwside" aria-label="County"><h4>County</h4>'+G.map(function(g){
          return '<button type="button" class="lwpill lwsb'+((u.lwC || "") === g ? ' on' : '')+'" data-lwc="'+esc(g)+'"><span>'+(g ? esc(g) : 'All licenses')+'</span><i>'+(g ? grpCnt[g] : items().length)+'</i></button>'; }).join("")+'</aside>'+
        '<div class="lwmain">'+newNotesHtml()+'<div id="lwlist">'+listHtml()+'</div><div id="lwbulkw">'+bulkHtml()+'</div></div></div>'; }
  function workSection(){ if(view() !== "work") return '<div class="lw" id="lwwrap">'+viewHead()+'</div>'; var mc = {}; S.licNew.forEach(function(n){ mc[n.code] = 1; });
    var so = sheetOnly(mc), man = manTable(S.licNew);
    return '<div class="lw" id="lwwrap">'+workInner()+'</div>'+
      (man ? '<section class="panel" style="margin-top:12px"><div class="ph"><h3>New properties (earlier list)</h3></div>'+man+'</section>' : '')+
      (so ? '<details class="panel lwfold"><summary>On a license sheet, not active in Track</summary>'+so+'</details>' : '')+'<div style="height:14px"></div>'; }
  function newSection(){ if(!hubOn()) return oldNewSection();
    ensureCss(); try{ return workSection(); }catch(e){ try{ console.error("licensing work", e); }catch(x){} return oldNewSection(); } }
  function redraw(){ var w = document.getElementById("lwwrap"); if(w) w.innerHTML = workInner(); else A.render(); }
  function redrawList(){ var l = document.getElementById("lwlist"), b = document.getElementById("lwbulkw"); if(l) l.innerHTML = listHtml(); if(b) b.innerHTML = bulkHtml(); }

  /* ---- talking to Supabase (rules in hub_licenses.sql) ---- */
  function rpc(fn, args){ var c = sb(); if(!c){ A.toast("Sign in first"); return Promise.resolve(null); }
    return c.rpc(fn, args).then(function(r){ if(r.error){ A.toast("Didn't save: "+(r.error.message || "try again")); return null; } return r; }); }

  /* ---- one license ---- */
  /* every Park City license runs to Sep 30, Summit to Jan 15, Wasatch Health to Dec 31 (all 125 dated records, 2026-11-18); Wasatch Clerk varies = a year on */
  var FIXED_END = { pc:"09-30", summit:"01-15", wasatch_health:"12-31" }, FIXED_NAME = { pc:"next Sep 30", summit:"next Jan 15", wasatch_health:"next Dec 31" };
  function nextExp(r){ var td = A.today(), from = r.expires && r.expires > td ? r.expires : td, md = FIXED_END[r.kind], x;
    if(md){ x = from.slice(0, 4)+"-"+md; if(x <= from) x = (+from.slice(0, 4) + 1)+"-"+md; return x; }
    x = r.expires || td; do { x = A.addYear(x); } while(x <= td); return x; }
  var LSHORT = { insp_wait:"Waiting on county", insp_passed:"Passed inspection", bldg_hold:"Building / HOA", licensed:"Licensed" };
  var PATH = ["need_apply","applied","fee_paid","insp_wait","insp_sched","insp_passed","licensed"], OTHER = ["insp_failed","renew_sent","bldg_hold","owner","hold","stop"];
  function stepChips(r, ed){ var chip = function(k){ return '<button type="button" class="chip" data-lwstepc="'+k+'" aria-pressed="'+(r.step === k)+'" title="'+esc(lstepName(k))+'"'+(ed ? '' : ' disabled')+'>'+esc(LSHORT[k] || lstepName(k))+'</button>'; };
    return '<div class="lwpath" aria-label="Where it stands"><span class="lwor">Stage:</span>'+PATH.map(chip).join('<span class="lwar">›</span>')+'</div><div class="lwpath lwother"><span class="lwor">Or:</span>'+OTHER.map(chip).join("")+'</div>'; }
  function stepper(r, ed){ var ix = PATH.indexOf(r.step), side = !!r.step && ix < 0;
    return '<div class="lwsec lwsecst"><div class="lwsech">Where it stands</div><div class="lwsteps'+(side ? ' side' : '')+'">'+PATH.map(function(k, i){ var done = ix >= 0 && (i < ix || (k === "licensed" && i === ix));
        return '<button type="button" class="lwstep'+(done ? ' done' : '')+(i === ix ? ' on' : '')+'" data-lwstepc="'+k+'" aria-pressed="'+(r.step === k)+'" title="'+esc(lstepName(k))+'"'+(ed ? '' : ' disabled')+'><i>'+(done ? '✓' : (i + 1))+'</i><span>'+esc(LSHORT[k] || lstepName(k))+'</span></button>'; }).join("")+'</div>'+
      (!ed ? (side ? '<div class="lwalt"><span class="lwaltstatic">'+esc(lstepName(r.step))+'</span></div>' : '') :
      '<details class="lwalt'+(side ? ' set' : '')+'"><summary>Something else? <b id="lw_sidelab">'+(side ? esc(lstepName(r.step)) : '')+'</b></summary><div class="lwaltbox">'+
        OTHER.map(function(k){ return '<button type="button" class="chip" data-lwstepc="'+k+'" aria-pressed="'+(r.step === k)+'">'+esc(LSHORT[k] || lstepName(k))+'</button>'; }).join("")+'</div></details>')+'</div>'; }
  function paintSteps(){ var inp = document.getElementById("lw_step"); if(!inp) return; var v = inp.value, ix = PATH.indexOf(v), side = !!v && ix < 0;
    [].forEach.call(document.querySelectorAll(".lwstep"), function(b, i){ var done = ix >= 0 && (i < ix || (v === "licensed" && i === ix));
      b.classList.toggle("done", done); b.classList.toggle("on", i === ix); var ic = b.querySelector("i"); if(ic) ic.textContent = done ? "✓" : String(i + 1); });
    var st = document.querySelector(".lwsteps"); if(st) st.classList.toggle("side", side);
    var sl = document.getElementById("lw_sidelab"); if(sl) sl.textContent = side ? lstepName(v) : "";
    var al = document.querySelector(".lwalt"); if(al) al.classList.toggle("set", side); }
  function docsHtml(r){ var cs = licCopies(r.code);
    return cs.length ? cs.map(function(x){ return '<div class="lwcrow"><a href="#" class="ldoc" data-ldoc="'+esc(x.path)+'" title="'+esc(x.name)+'">'+esc(x.kind)+(x.year ? ' '+x.year : '')+'</a><span class="muted">'+esc(x.from)+'</span><a href="#" class="lwclink" data-ldoc="'+esc(x.path)+'">Open ›</a></div>'; }).join("") :
      '<div class="muted" style="padding:6px 0">No copies yet. Add the license certificate below.</div>'; }
  function notesHtml(code){ var ns = S.licNotes.filter(function(n){ return n.code === code; }), me = (S.licMe || {}).name || "";
    if(!ns.length) return '<div class="muted" style="padding:6px 0">No notes yet.</div>';
    return ns.map(function(n){ var lr = n.license_id ? recById(n.license_id) : null;
      return '<div class="lwn"><div>'+linky(n.note)+'</div><div class="lwnby">'+esc(n.by_name || "")+(noteWhen(n) ? ' · '+esc(n.src === "import" ? noteWhen(n) : fmtTime(n.at)) : '')+(lr ? ' · '+esc(kName(lr)) : '')+
        ((n.by_name === me || canEdit()) && n.src !== "import" ? ' · <button type="button" class="lwlink" data-lwnoff="'+n.id+'">Take off</button>' : '')+'</div></div>'; }).join(""); }
  function histHtml(rows){ if(!rows.length) return '<div class="muted">No changes yet.</div>';
    var v = function(f, x){ if(x == null || x === "") return "—"; if(f === "step") return lstepName(x); if(/^(expires|step_on|follow_up)$/.test(f)) return A.fmtD(x); if(f === "paid") return x === "paid" ? "Paid" : "Not paid"; return String(x); };
    return rows.map(function(h){ var what = h.action === "import" ? "Filled from the license sheet" : h.action === "add" ? "Added in the hub" : h.action === "off" ? "Taken off the list: "+((h.new || {}).why || "") : h.action === "on" ? "Put back on the list" :
      (h.fields || []).map(function(f){ return f === "sheet" ? "Sheet copy updated" : (FLD[f] || f)+": "+v(f, (h.old || {})[f])+" → "+v(f, (h.new || {})[f]); }).join(" · ");
      return '<div class="lwn"><div>'+esc(what)+'</div><div class="lwnby">'+esc(h.by_name || "")+' · '+esc(fmtTime(h.at))+'</div></div>'; }).join(""); }
  function mRec(id, tab){ var r = recById(id); if(!r) return A.toast("That license isn't on the list any more");
    ensureCss(); var ed = canEdit(), sc = sheetChanged(r), fe = sheetEntry(r), ps = psuShort(r), nN = S.licNotes.filter(function(n){ return n.code === r.code; }).length,
      nC = copiesN(r.code), hf = homeFacts(r.code);
    var lpd = psuOf(r.code).filter(function(j){ return j.insp_on; })[0];
    var mph = photoOf(r.code), body = '<div class="lwm"><div class="lwmhead lwmhero'+(mph ? '' : ' nophoto')+'"'+(mph ? ' style="--ph:url(\''+esc(mph)+'\')"' : '')+'><span class="lwk">'+esc(r.kind === "other" ? (r.kind_other || "Other license") : KIND[r.kind].label)+'</span>'+shortPill(r)+
        (ps ? '<span class="lwk lwkpsu">'+esc(ps)+'</span>' : '')+(lpd ? '<span class="lwk lwkpsu">Property Set Up: county '+esc(A.fmtD(lpd.insp_on))+'</span>' : '')+
        '<span class="lwplinks"><button type="button" class="lwplink" data-lwprof="'+esc(r.code)+'">🏠 Property Profile</button>'+
        (S.ownOk && owners(r.code).length ? '<a href="owner_profiles.html?home='+encodeURIComponent(r.code)+'" target="_blank" rel="noopener" class="lwplink">👤 Owner profile ↗</a>' : '')+'</span>'+(hf ? '<div class="lwmhome">'+hf+'</div>' : '')+'</div>'+
      
      (sc ? '<div class="lwsheet"><b>The Dropbox sheet changed.</b> Sheet: '+esc(sheetLine(fe))+' · Hub: '+esc(hubLine(r))+
        (ed ? ' <button type="button" class="btn sm pri" data-lwsheet="use" data-id="'+r.id+'">Use the sheet\'s</button> <button type="button" class="btn sm ghost" data-lwsheet="keep" data-id="'+r.id+'">Keep the hub\'s</button>' : '')+'</div>' : '')+
      stepper(r, ed)+'<input type="hidden" id="lw_step" value="'+esc(r.step || "")+'">'+
      '<div class="lwrow2"><div class="lwsec"><div class="lwsech">This step</div><div class="fields lwf2">'+A.fld("lw_on", STEP_DATE[r.step] || "Date for this step", r.step_on, "date")+A.fld("lw_fu", "Follow up", r.follow_up, "date")+'</div>'+
          (ed ? '<div class="lwqrow"><span class="lwql">Follow up in</span><button type="button" class="lwqb" data-lwfu="3">3 days</button><button type="button" class="lwqb" data-lwfu="7">1 week</button><button type="button" class="lwqb" data-lwfu="14">2 weeks</button><button type="button" class="lwqb" data-lwfu="0">None</button></div>' : '')+'</div>'+
        '<div class="lwsec"><div class="lwsech">The license</div><div class="fields lwf2">'+A.fld("lw_no", "License #", r.lic_no)+A.fld("lw_exp", "Expires", r.expires, "date")+'</div>'+
          '<div class="lwqrow">'+(ed ? '<button type="button" class="lwqb" data-lwnext="'+esc(nextExp(r))+'" title="'+esc(A.fmtD(nextExp(r)))+'">Expires '+esc(FIXED_NAME[r.kind] || "a year from now")+'</button>' : '')+
            '<span class="lwpaid" role="group" aria-label="Paid"><button type="button" data-lwpaid="paid" aria-pressed="'+(r.paid === "paid")+'"'+(ed ? '' : ' disabled')+'>Paid</button><button type="button" data-lwpaid="not_paid" aria-pressed="'+(r.paid === "not_paid")+'"'+(ed ? '' : ' disabled')+'>Not paid</button></span>'+
            '<input type="hidden" id="lw_paid" value="'+esc(r.paid || "")+'"></div></div></div>'+
      (canNote() ? '<div class="lwtabs" role="tablist"><button type="button" role="tab" data-lwtab="notes" aria-selected="true">Notes ('+nN+')</button>'+
          '<button type="button" role="tab" data-lwtab="copies" aria-selected="false">Copies ('+nC+')</button><button type="button" role="tab" data-lwtab="hist" data-id="'+r.id+'" aria-selected="false">History</button></div>'+
        '<div class="lwpane" data-pane="notes"><div class="lwaddn"><textarea id="lw_nt" rows="1" placeholder="Add a note: what happened? Ticket numbers like #106066 become links."></textarea>'+
          '<button type="button" class="btn sm pri" data-lwnadd="'+r.id+'">Add note</button></div><div class="lwnl" id="lwnl">'+notesHtml(r.code)+'</div></div>'+
        '<div class="lwpane" data-pane="copies" hidden><div class="lwdocs" id="lwdocs">'+docsHtml(r)+'</div>'+
          '<div class="lwup"><label class="btn sm lwpick">📎 Choose a file<input type="file" id="lw_file" accept=".pdf,image/*" aria-label="Pick a file"></label><span class="lwfname muted" id="lw_fname">No file picked</span><select id="lw_fk" aria-label="What it is"><option>License</option><option>Inspection report</option><option>Other</option></select>'+
          '<input type="number" id="lw_fy" placeholder="Year" min="2000" max="2100" style="width:90px" aria-label="Year"><button type="button" class="btn sm" data-lwup="'+r.id+'">Upload</button></div></div>'+
        '<div class="lwpane" data-pane="hist" hidden><div id="lwhl" class="lwnl">Loading…</div></div>' : '')+'</div>';
    A.openModal(r.code+" · "+kName(r), body, ed ? function(){ var p = { step:A.fv("lw_step"), step_on:A.fv("lw_on"), follow_up:A.fv("lw_fu"), lic_no:A.fv("lw_no"), expires:A.fv("lw_exp"), paid:A.fv("lw_paid") };
        return rpc("lic_save", { p_id:r.id, p:p }).then(function(x){ if(!x) return; var look = p.step === "licensed" && (r.step !== "licensed" || (p.expires || "") !== (r.expires || ""));
          A.toast(look ? "Saved — looking in Dropbox for the certificate" : "Saved"); A.closeModal(); return loadLic(); }); } : null, "Save changes",
      ed ? '<button type="button" class="lwofflink" data-lwoff="'+r.id+'" title="Keeps it with its notes and history; you can put it back">Remove from the list…</button>' : '');
    var m = document.getElementById("modal"); if(m){ m.classList.add("wide"); m.scrollTop = 0; if(!ed){ [].forEach.call(m.querySelectorAll(".fields input,.fields select"), function(x){ x.disabled = true; }); var cb = m.querySelector('.modact [data-act="mclose"]'); if(cb) cb.textContent = "Close";
      [].forEach.call(m.querySelectorAll(".lwsec .fields input"), function(x){ var v = x.value, sp = document.createElement("div"); sp.className = "lwro"; sp.textContent = v ? (x.type === "date" ? A.fmtD(v) : v) : "—"; x.replaceWith(sp); }); } }
    if(tab){ var tb = document.querySelector('[data-lwtab="'+tab+'"]'); if(tb) tb.click(); } }
  function refreshModal(r){ var nl = document.getElementById("lwnl"), dl = document.getElementById("lwdocs"); if(nl) nl.innerHTML = notesHtml(r.code); if(dl) dl.innerHTML = docsHtml(r); }
  function mRenew(id){ var r = recById(id); if(!r) return;
    A.openModal("Renewed · "+r.code+" · "+kName(r), '<div class="fields">'+A.fld("lw_rexp", "New expiration", nextExp(r), "date")+A.fld("lw_rno", "License #", r.lic_no)+
        A.sel("lw_rpaid", "Paid", [["paid","Paid"],["not_paid","Not paid"],["","Not set"]], "paid")+'</div><label class="f"><span>Note (optional)</span><textarea id="lw_rnt" placeholder="e.g. Renewal paid online, confirmation #…"></textarea></label>',
      function(){ var p = { step:"licensed", step_on:A.today(), follow_up:"", expires:A.fv("lw_rexp"), lic_no:A.fv("lw_rno"), paid:A.fv("lw_rpaid") }, nt = A.fv("lw_rnt");
        if(!p.expires){ A.toast("Pick the new expiration"); return; }
        return rpc("lic_save", { p_id:r.id, p:p }).then(function(x){ if(!x) return; return (nt ? rpc("lic_note_add", { p_code:r.code, p_license:r.id, p_note:nt }) : Promise.resolve(1)).then(function(){
          A.toast(r.code+" renewed — good to "+A.fmtD(p.expires)+" · looking in Dropbox for the certificate"); A.closeModal(); return loadLic(); }); }); }, "Mark renewed"); }
  function mNoteQ(id){ var r = recById(id); if(!r) return;
    A.openModal("Note · "+r.code+" · "+kName(r), '<label class="f"><span>Note</span><textarea id="lw_qnt" placeholder="What happened? Ticket numbers like #106066 become links."></textarea></label>'+
      '<div class="note">Everyone on the Licensing desk sees notes'+(canEdit() ? '' : ', and Haylee gets a heads-up in her bell')+'. Leave door codes out.</div>',
      function(){ var nt = A.fv("lw_qnt"); if(!nt){ A.toast("Type a note first"); return; }
        return rpc("lic_note_add", { p_code:r.code, p_license:r.id, p_note:nt }).then(function(x){ if(!x) return; A.toast("Note added"); A.closeModal(); return loadLic(); }); }, "Add note"); }
  function mAdd(code, kind){ var codes = (D.homes || []).filter(function(h){ return !h.company; }).map(function(h){ return h.code; });
    A.openModal("Add a license", '<div class="fields">'+A.fld("la_code", "Home code", code || "", "text", 'list="la_codes" placeholder="PL 218" autocomplete="off"')+
        '<datalist id="la_codes">'+codes.map(function(c){ return '<option value="'+esc(c)+'">'; }).join("")+'</datalist>'+
        A.sel("la_kind", "License", [["","Pick one"]].concat(KORD.map(function(k){ return [k, KIND[k].label]; })), kind || "")+
        A.fld("la_other", "If other: what license", "")+A.sel("la_step", "Where it stands", [["need_apply","Need to apply"]].concat(LSTEP.filter(function(s){ return s[0] !== "need_apply"; }).map(function(s){ return [s[0], s[1]]; })), "need_apply")+
        A.fld("la_on", "Date for this step", "", "date")+A.fld("la_fu", "Follow up on", "", "date")+A.fld("la_no", "License #", "")+A.fld("la_exp", "Expires", "", "date")+A.fld("la_addr", "Address (optional)", "")+'</div>'+
      '<div class="note">A home still in Property Set Up can be added before it\'s in Track: type the code it will have.</div>',
      function(){ var p = { code:A.fv("la_code"), kind:A.fv("la_kind"), kind_other:A.fv("la_other"), step:A.fv("la_step"), step_on:A.fv("la_on"), follow_up:A.fv("la_fu"),
          lic_no:A.fv("la_no"), expires:A.fv("la_exp"), address:A.fv("la_addr") };
        if(!p.code || !p.kind){ A.toast("Type the home and pick the license"); return; }
        return rpc("lic_save", { p_id:null, p:p }).then(function(x){ if(!x) return; A.toast("Added"); A.closeModal(); return loadLic(); }); }, "Add"); }
  function mOff(id){ var r = recById(id); if(!r) return;
    A.openModal("Take off the list · "+r.code+" · "+kName(r), '<label class="f"><span>Why?</span><textarea id="lw_offwhy" placeholder="e.g. Owner left Moose, not renewing"></textarea></label><div class="note">It\'s kept (not deleted), with its notes and history. You can put it back later.</div>',
      function(){ var why = A.fv("lw_offwhy"); if(why.length < 2){ A.toast("Say why"); return; }
        return rpc("lic_off", { p_id:r.id, p_off:true, p_why:why }).then(function(x){ if(!x) return; A.toast("Taken off the list"); A.closeModal(); return loadLic(); }); }, "Take it off"); }
  function mRename(code){ var sug = S.licRen[code] || "", codes = (D.homes || []).filter(function(h){ return !h.company; }).map(function(h){ return h.code; });
    A.openModal("Move "+code+" to the right home", '<div class="note" style="margin-bottom:10px">'+esc(code)+' isn\'t on the hub\'s home list. If Track renamed it, pick the name it has now: its licenses, notes and copies move there, and a license that home already has is turned off (kept, not deleted). The hourly copy from your Dropbox sheet files it under the new name from now on. If the home left Moose, close this and mark the license <b>Not renewing</b> instead.</div>'+
      '<div class="fields">'+A.fld("lr_new", "Same home as (its Track name now)", sug, "text", 'list="lr_codes" placeholder="M-WP 129" autocomplete="off"')+'<datalist id="lr_codes">'+codes.map(function(c){ return '<option value="'+esc(c)+'">'; }).join("")+'</datalist></div>',
      function(){ var nw = A.fv("lr_new"); if(!nw){ A.toast("Pick the home"); return; }
        return rpc("lic_home_rename", { p_old:code, p_new:nw }).then(function(x){ if(!x) return; var d = x.data || {};
          A.toast("Moved to "+nw+(d.turned_off ? " · "+d.turned_off+" duplicate turned off" : "")); A.closeModal(); return load(); }); }, "Move it"); }
  function upload(r){ var f = document.getElementById("lw_file"), file = f && f.files && f.files[0], me = S.licMe || {};
    if(!file) return A.toast("Pick a file first"); if(file.size > 25 * 1024 * 1024) return A.toast("That file is over 25 MB"); if(!me.uid) return A.toast("Sign in again");
    var safe = function(s){ return String(s).replace(/[^\w.\- ]+/g, "_").replace(/\s+/g, "_"); };
    var path = "hub/"+safe(r.code)+"/"+me.uid+"/"+Date.now()+"-"+safe(file.name).slice(-120), yr = +(A.fv("lw_fy") || 0) || null;
    A.toast("Uploading…");
    return sb().storage.from("license-docs").upload(path, file, { contentType:file.type || "application/octet-stream", upsert:false }).then(function(u){
      if(u.error){ A.toast("Didn't upload: "+u.error.message); return; }
      return rpc("lic_file_add", { p_code:r.code, p_license:r.id, p_path:path, p_name:file.name, p_kind:A.fv("lw_fk") || "License", p_year:yr, p_bytes:file.size }).then(function(x){
        if(!x) return; A.toast("Copy added"); f.value = ""; var fnm = document.getElementById("lw_fname"); if(fnm) fnm.textContent = "No file picked"; return loadLic().then(function(){ refreshModal(r); }); }); }); }
  /* Licenses table (desk.html vFire): Haylee gets Update instead of "Ask Haylee" */
  var GRP_KIND = { "Park City":"pc", "Summit":"summit", "Wasatch Clerk":"wasatch_clerk", "Wasatch Health Department":"wasatch_health" };
  function rowBtn(code, county){ var k = GRP_KIND[county], r = (S.licBy[code] || []).filter(function(x){ return !k || x.kind === k; })[0];
    return r ? '<button class="btn sm pri" data-lwopenb="'+r.id+'">Update</button>' : '<button class="btn sm ghost" data-lwstart="'+esc(code)+'|'+esc(k || guessKind(code))+'">+ Start a license</button>'; }

  var CSS_DONE = false;
  function ensureCss(){ if(CSS_DONE || document.getElementById("lwcss")) { CSS_DONE = true; return; } CSS_DONE = true;
    var s = document.createElement("style"); s.id = "lwcss"; s.textContent =
      '.lwhead{background:linear-gradient(135deg,#17300c 0%,#2f5212 55%,#4f7a1e 100%);color:#fff;border-radius:22px;padding:20px 22px 16px;margin-bottom:12px;box-shadow:0 8px 24px rgba(23,48,12,.18)}'+
      '.lwhead h2{margin:0;font-size:24px;font-weight:800;color:#fff}.lwhead p{margin:4px 0 0;color:rgba(255,255,255,.82);font-size:13.5px;max-width:820px}'+
      '.lwtop{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}'+
      '.lwadd{appearance:none;background:#c7e86b;color:#17300c;border:0;border-radius:999px;padding:9px 16px;font:inherit;font-weight:800;cursor:pointer}'+
      '.lwtiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;margin-top:14px}'+
      '.lwt{appearance:none;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);border-radius:16px;padding:9px 12px;text-align:left;color:#fff;cursor:pointer;font:inherit}'+
      '.lwt b{display:block;font-size:24px;font-weight:800;line-height:1.1}.lwt span{font-size:12px;color:rgba(255,255,255,.85)}'+
      '.lwt.on{background:#fff;color:#17300c}.lwt.on span{color:#4a5a3a}.lwt.hot b{color:#ffcfc6}.lwt.on.hot b{color:#c8382b}'+
      '.lwbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:10px 12px;margin-bottom:12px}'+
      '.lwbar input[type=search]{flex:1 1 200px;width:auto;min-width:170px;border:1px solid var(--line);border-radius:999px;padding:8px 14px;background:var(--surface);color:var(--ink)}'+
      '.lwpill{appearance:none;border:1px solid var(--line);background:var(--surface-2);border-radius:999px;padding:6px 13px;font:inherit;font-weight:700;font-size:12.5px;cursor:pointer;color:var(--ink-2)}'+
      '.lwpill.on{background:#17300c;color:#fff;border-color:#17300c}.lwpill i{font-style:normal;opacity:.65;margin-left:5px}'+
      '.lwgh{display:flex;align-items:center;gap:8px;margin:16px 2px 8px;font-size:12.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}'+
      '.lwgh span{background:var(--line);color:var(--ink-2);border-radius:999px;padding:1px 8px;letter-spacing:0}'+
      '.lwlink{appearance:none;border:0;background:none;padding:0;color:var(--go);font:inherit;font-weight:700;cursor:pointer;text-transform:none;letter-spacing:0;font-size:12.5px;text-decoration:underline}'+
      '.lwtool{display:flex;gap:10px;align-items:center;margin:2px 2px 8px;font-size:12.5px;color:var(--muted);font-weight:700}'+
      '.lwgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}'+
      '@media (max-width:1200px){.lwgrid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media (max-width:820px){.lwgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:560px){.lwgrid{grid-template-columns:1fr}}'+
      '.lwc{display:flex;flex-direction:column;gap:6px;background:var(--surface);border:1px solid var(--line);border-left:5px solid var(--line-2);border-radius:16px;padding:12px 14px;cursor:pointer;box-shadow:var(--shadow);min-width:0;min-height:168px}'+
      '.lwc:hover{box-shadow:0 8px 20px rgba(23,48,12,.12)}.lwc:focus-visible{outline:3px solid #c7e86b}'+
      '.lwc.t-stop{border-left-color:var(--stop)}.lwc.t-wait{border-left-color:var(--wait)}.lwc.t-go{border-left-color:var(--go)}.lwc.t-info{border-left-color:var(--info)}.lwc.sel{background:var(--go-soft)}'+
      '.lwc1{display:flex;align-items:center;gap:4px 8px;min-width:0;flex-wrap:wrap}.lw .lwc1 .pill{margin-left:auto;white-space:nowrap;font-size:11.5px;padding:3px 8px}.lwcode{font-size:16px;white-space:nowrap}'+
      '.lwc2{display:flex;gap:5px;flex-wrap:wrap}'+
      '.lwk{font-size:11.5px;font-weight:700;background:var(--line-2);border-radius:999px;padding:2px 8px;color:var(--ink-2);white-space:nowrap}.lwk.lwkpsu{background:var(--info-soft);color:var(--info)}'+
      '.lwwhy{font-weight:700;font-size:14.5px;line-height:1.3}.lwmeta{font-size:12.5px;color:var(--muted);line-height:1.35}.lwbad{color:var(--stop);font-weight:700}'+
      '.lwnote{font-size:12.5px;background:var(--surface-2);border-radius:10px;padding:6px 9px;color:var(--ink-2);line-height:1.35;white-space:pre-line;overflow-wrap:anywhere}'+
      '.lwact{display:flex;gap:6px;align-items:center;margin-top:auto;padding-top:6px}.lw .lwact .btn{padding:0 10px!important;min-height:34px;font-size:13px;white-space:nowrap}.lw .lwact .lwnb{margin-left:auto;padding:0 9px!important}'+
      '.lwclink{background:none;border:0;padding:0;font:inherit;font-weight:800;color:var(--accent-ink);text-decoration:underline;text-underline-offset:2px;cursor:pointer;white-space:nowrap}'+
      '.lwcopy{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px;padding:7px 10px;border:1px solid var(--line);border-radius:10px;background:var(--accent-soft);font-size:13px}'+
      '.lwcopy.none{background:transparent;border-style:dashed;color:var(--muted)}a.lwcdoc{font-weight:800;color:var(--accent-ink);text-decoration:none}a.lwcdoc:hover{text-decoration:underline}.lwcopy .lwclink{font-size:12.5px;font-weight:700}'+
      '.lwcrow{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid var(--line)}.lwcrow a.ldoc{background:none;padding:0;font-size:14px}.lwcrow .muted{font-size:12px;text-align:right;margin-left:auto}.lwclab{color:var(--muted);font-weight:600}'+
      '.lw .lwhome{display:flex;gap:8px;align-items:baseline;white-space:normal;overflow:visible}.lwht{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lwhome .lwclink{flex:none;font-size:12px}'+
      '.lwpick{position:relative;overflow:hidden;cursor:pointer}.lwpick input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}.lwfname{font-size:12.5px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
      '.lwsel{display:inline-flex}.lwsel input{width:18px;height:18px;margin:0;cursor:pointer}'+
      '.lwbulk{position:sticky;bottom:10px;z-index:5;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#17300c;color:#fff;border-radius:16px;padding:10px 14px;margin-top:12px;box-shadow:0 8px 24px rgba(0,0,0,.25)}'+
      '.lwbulk label{display:inline-flex;gap:5px;align-items:center;font-size:12.5px}.lwbulk select,.lwbulk input{width:auto;border-radius:10px;border:0;padding:6px 8px;font:inherit;font-size:13px}'+
      '.lwnew{background:var(--info-soft);border:1px solid var(--line);border-radius:16px;padding:10px 14px;margin-bottom:12px}'+
      '.lwnr{display:block;width:100%;text-align:left;border:0;border-top:1px solid var(--line);background:none;padding:6px 0;cursor:pointer;color:var(--ink);font:inherit;font-size:13.5px}'+
      '.lwempty{padding:22px;text-align:center;color:var(--muted);background:var(--surface);border:1px dashed var(--line);border-radius:16px}'+
      '.lwfold{margin-top:12px;padding:0}.lwfold>summary{cursor:pointer;padding:12px 16px;font-weight:800}'+
      '#modal:has(> .lwm){max-width:1060px;max-height:calc(100vh - 32px);overflow:auto;padding:12px 18px;gap:6px}'+
      '#modal:has(> .lwm) .mhead{margin:-4px 0 0;padding:4px 0 6px}#modal:has(> .lwm) .modact{position:sticky;bottom:-12px;background:var(--surface);padding:8px 0;border-top:1px solid var(--line);z-index:2}'+
      '.lwm{display:flex;flex-direction:column;gap:6px;flex:1 1 auto;min-height:0}'+
      '.lwpane:not([hidden]){display:flex;flex-direction:column;flex:1 1 auto;min-height:0}'+
      '.lwmhead{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.lwplink{font-size:12.5px;color:var(--muted)}'+
      '.lwplinks{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}.lwplinks .lwplink{appearance:none;border:1px solid var(--line);background:var(--card,#fff);border-radius:999px;padding:4px 11px;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-2);cursor:pointer;text-decoration:none}.lwplinks .lwplink:hover{border-color:var(--brand,#3c5f12);color:var(--brand,#3c5f12)}'+
      '.lwmhome{font-size:12.5px;color:var(--muted);margin:8px 0 2px;line-height:1.45}'+
      '.lwhome{font-size:12px;color:var(--muted);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
      '.lwviews{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.lwvw{appearance:none;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;border-radius:999px;padding:6px 14px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}.lwvw.on{background:#c7e86b;color:#17300c;border-color:#c7e86b}'+
      '.lwhead2{padding:14px 18px 12px}.lwhead2 .lwviews{margin-bottom:6px}.lwhead2 p{margin:0}'+
      '.lwpath{display:flex;gap:4px;flex-wrap:wrap;align-items:center}.lwpath .chip{font-size:12.5px;padding:5px 10px}.lwar{color:var(--muted);font-weight:800}'+
      '.lwother{padding-top:2px}.lwor{font-size:12px;color:var(--muted);font-weight:700;margin-right:2px}'+
      '.lwpath .chip[aria-pressed=true]{background:#17300c;color:#fff;border-color:#17300c}'+
      '.lwf{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:8px!important;margin:0}@media (max-width:760px){.lwf{grid-template-columns:repeat(2,minmax(0,1fr))!important}}'+
      '.lwsp{margin-left:10px}'+
      '.lwtabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-top:4px}.lwtabs button{appearance:none;border:0;background:none;padding:8px 12px;font:inherit;font-weight:700;font-size:13.5px;color:var(--muted);cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-1px}'+
      '.lwtabs button[aria-selected=true]{color:var(--ink);border-bottom-color:#4f7a18}'+
      '.lwpane .lwnl{flex:1 1 auto;min-height:70px;max-height:none;overflow:auto}'+
      '.lwq{font-style:normal;float:right;display:inline-flex;gap:2px;text-transform:none;letter-spacing:0}.lwq button{appearance:none;border:1px solid var(--line);background:var(--surface-2);color:var(--ink-2);border-radius:999px;padding:0 6px;font:inherit;font-size:11px;font-weight:700;cursor:pointer;line-height:17px}.lwq button:hover{background:var(--go-soft)}'+
      '.lwsheet{background:var(--wait-soft);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:13.5px}'+
      '.lwsg{margin:6px 0}.lwsg .lbl{display:block;margin-bottom:4px;font-size:11.5px}.lwsg .chip{font-size:12.5px;padding:6px 11px}'+
      '.lwsg .chip[aria-pressed=true],.lwfu .chip.on{background:#17300c;color:#fff;border-color:#17300c}'+
      '.lwfu{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:2px}.lwfu .chip{font-size:12px;padding:5px 10px}'+
      '.lwaddn{display:flex;gap:8px;align-items:center;margin:6px 0 2px}.lwaddn textarea{flex:1;min-height:38px;height:38px;resize:vertical}'+
      '.lwnl .lwn{border-top:1px solid var(--line);padding:8px 0;font-size:13.5px;overflow-wrap:anywhere}.lwnby{font-size:12px;color:var(--muted);margin-top:2px}'+
      '.lwdocs a{display:inline-block;margin:0 10px 6px 0}.lwup{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}.lwup input[type=file]{width:auto;flex:1 1 200px}.lwup select{width:auto}'+
      '.lwhist{margin-top:12px}.lwhist>summary{cursor:pointer;font-weight:800;font-size:13px}'+
      '@media (max-width:640px){.lwtiles{grid-template-columns:repeat(3,minmax(0,1fr))}.lwt{padding:8px 9px}.lwt b{font-size:20px}.lwt span{font-size:11px}.lwhead{padding:16px 14px 12px}}'+
      '.lwhero:after{content:"";position:absolute;right:-60px;bottom:-90px;width:420px;height:300px;background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 400 200\'%3E%3Cpath d=\'M0 200 L90 70 L140 120 L210 30 L300 140 L340 100 L400 170 L400 200Z\' fill=\'%23ffffff\' fill-opacity=\'.07\'/%3E%3Cpath d=\'M190 52 L210 30 L230 58 L218 52 L210 60 L200 50Z\' fill=\'%23fff\' fill-opacity=\'.18\'/%3E%3C/svg%3E") no-repeat center/contain;pointer-events:none}.lwhero{position:relative;border-radius:26px;overflow:hidden;background:radial-gradient(1200px 400px at 85% -40%,#6f9a33 0%,transparent 60%),linear-gradient(135deg,#27400c,#3c5f12 55%,#4f7a1c);color:#fff;padding:26px 30px 24px;margin-bottom:4px}.lwhero>*{position:relative;z-index:1}.lwkick{font-size:11px;letter-spacing:.14em;font-weight:800;text-transform:uppercase;color:#c8e68a}.lwhero h1{margin:6px 0 4px;font-size:34px;letter-spacing:-.02em;font-weight:800;color:#fff;line-height:1.1}.lwhero p{margin:0;opacity:.9;font-size:14.5px;max-width:720px;color:#fff}.lwhbtns{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.lwhero .lwviews{margin:16px 0 0}.lwhero2{padding:22px 28px 18px}.lwsrch{margin-top:16px;display:flex;align-items:center;gap:10px;background:#fff;border-radius:16px;padding:0 16px;height:52px;box-shadow:0 10px 30px rgba(0,0,0,.18)}.lw .lwsrch input{border:0!important;outline:0;font:inherit;font-size:16px;flex:1;width:auto;color:#1d2416;background:transparent!important;box-shadow:none!important;padding:0!important;min-height:0!important;height:40px}.lw .lwtiles{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:10px;margin:16px 0}.lw .lwt{background:#fff;border:1px solid #e6e4da;border-radius:16px;padding:12px 14px;color:#1d2416;transition:.15s}.lw .lwt:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(47,74,15,.08)}.lw .lwt b{font-size:24px;color:#1d2416}.lw .lwt span{color:#6b7363;font-size:12.5px;font-weight:600;line-height:1.25;display:block}.lw .lwt.on{border-color:#3c5f12;box-shadow:0 0 0 2px #3c5f12 inset;background:#f0f4e6}.lw .lwt.on span{color:#3c5f12}.lw .lwt.hot b{color:#c8382b}@media (max-width:1050px){.lw .lwtiles{grid-template-columns:repeat(5,minmax(0,1fr))}}@media (max-width:700px){.lw .lwtiles{grid-template-columns:repeat(3,minmax(0,1fr))}}.lwlay{display:grid;grid-template-columns:220px minmax(0,1fr);gap:20px;align-items:start}@media (max-width:980px){.lwlay{grid-template-columns:1fr}}.lwside{position:sticky;top:12px;background:#fff;border:1px solid #e6e4da;border-radius:18px;padding:14px 10px}.lwside h4{margin:4px 10px 8px;font-size:11px;letter-spacing:.12em;color:#6b7363;text-transform:uppercase}.lw .lwside .lwpill{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;border:0;background:transparent;padding:8px 10px;border-radius:10px;font-weight:600;font-size:13.5px;color:#1d2416;text-align:left;margin:0 0 2px}.lw .lwside .lwpill:hover{background:#f4f3ec}.lw .lwside .lwpill.on{background:#3c5f12;color:#fff}.lw .lwside .lwpill i{font-style:normal;opacity:.75;font-size:12.5px;font-weight:700;margin:0}@media (max-width:980px){.lwside{position:static;display:flex;flex-wrap:wrap;gap:6px;padding:10px}.lwside h4{width:100%;margin:0 4px 4px}.lw .lwside .lwpill{width:auto}}.lw .lwtool{margin:0 2px 12px;font-size:14px;flex-wrap:wrap}.lwcnt{color:#6b7363;font-weight:700}.lwcnt b{color:#1d2416}.lwseg{margin-left:auto;display:inline-flex;background:#fff;border:1px solid #e6e4da;border-radius:12px;padding:3px}.lwseg button{appearance:none;border:0;background:transparent;border-radius:9px;padding:6px 12px;font:inherit;font-weight:700;font-size:13px;color:#6b7363;cursor:pointer}.lwseg button.on{background:#3c5f12;color:#fff}.lw .lwgrid{grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}.lw .lwpc{padding:0;gap:0;border:1px solid #e6e4da;border-radius:20px;overflow:hidden;min-height:0;box-shadow:none;transition:.18s;background:#fff}.lw .lwpc:hover{transform:translateY(-3px);box-shadow:0 14px 32px rgba(30,45,10,.12)}.lw .lwpc.sel{box-shadow:0 0 0 3px #3c5f12}.lwph{position:relative;aspect-ratio:16/8;background:#dfe6cf center/cover;flex:none}.lwph:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.04) 35%,rgba(0,0,0,.58));pointer-events:none}.lwph.nophoto{background:radial-gradient(500px 200px at 85% -40%,#6f9a33 0%,transparent 60%),linear-gradient(135deg,#27400c,#4f7a1c)}.lwst{position:absolute;left:10px;top:10px;z-index:1;font-size:11.5px;font-weight:800;border-radius:999px;padding:4px 10px;background:rgba(255,255,255,.95);color:#2f4a0f;display:flex;gap:6px;align-items:center;white-space:nowrap}.lwst i{width:7px;height:7px;border-radius:50%;display:inline-block;background:#9aa39a}.lwst i.d-stop{background:#d6493a}.lwst i.d-waiting{background:#e0a321}.lwst i.d-done{background:#4f9a2a}.lw .lwph .lwcode{position:absolute;left:12px;bottom:8px;z-index:1;color:#fff;font-size:22px;font-weight:800;letter-spacing:-.01em;text-shadow:0 1px 8px rgba(0,0,0,.35);white-space:nowrap}.lw .lwph .lwsel{position:absolute;right:10px;top:10px;z-index:1;background:rgba(255,255,255,.95);border-radius:8px;padding:4px}.lwhb{padding:12px 14px;display:flex;flex-direction:column;gap:7px;flex:1;min-width:0}.lw .lwpc .lwact{border-top:1px dashed #e6e4da;padding-top:10px;margin-top:auto}.lw .lwpc .lwcopy{margin-top:0}.lw .lwgrid.rows{grid-template-columns:1fr;gap:10px}.lw .lwgrid.rows .lwpc{flex-direction:row;border-radius:16px}.lw .lwgrid.rows .lwph{width:200px;aspect-ratio:auto;min-height:140px}@media (max-width:560px){.lw .lwgrid.rows .lwph{width:110px}}.lwmhero{background:linear-gradient(90deg,#27400c 0%,#3c5f12 48%,rgba(60,95,18,.8) 66%,rgba(60,95,18,.2) 100%),var(--ph) right center/cover no-repeat;border-radius:18px;padding:14px 16px;color:#fff;min-height:86px;align-content:flex-start}.lwmhero.nophoto{background:linear-gradient(135deg,#27400c,#3c5f12 55%,#4f7a1c)}.lwmhero .lwk{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.22)}.lwmhero .lwk.lwkpsu{background:#e7eefb;color:#2c4a8a}.lwmhero .lwplinks .lwplink{background:#c8e68a;color:#17300c;border-color:#c8e68a}.lwmhero .lwmhome{flex-basis:100%;color:rgba(255,255,255,.92);margin:6px 0 0}.lwnew>summary{cursor:pointer;list-style:none;font-size:13.5px;color:#6b7363}.lwnew>summary::-webkit-details-marker{display:none}.lwnew>summary b{color:#1d2416}.lwnew>summary:after{content:" ▸"}.lwnew[open]>summary:after{content:" ▾"}.lwnew[open]>summary{margin-bottom:6px}@media (max-width:640px){.lwhero{padding:18px 16px}.lwhero h1{font-size:26px}}'+
      '.lwm .lwsec{background:#f7f6f0;border:1px solid #ecebe3;border-radius:16px;padding:10px 14px}.lwm .lwsec .fields input{min-height:38px!important;height:38px;padding-top:4px!important;padding-bottom:4px!important}.lwsech{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#6b7363;font-weight:800;margin-bottom:8px}.lwsteps{display:flex;align-items:flex-start}.lwstep{flex:1;min-width:0;appearance:none;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 2px;cursor:pointer;font:inherit;position:relative}.lwstep:before{content:"";position:absolute;top:13px;left:-50%;right:50%;height:3px;background:#dcdcd2}.lwstep:first-child:before{display:none}.lwstep i{position:relative;z-index:1;width:28px;height:28px;border-radius:50%;background:#fff;border:2px solid #cfd2c6;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:800;color:#8a9184;transition:.15s}.lwstep span{font-size:12px;font-weight:700;color:#6b7363;text-align:center;line-height:1.2}.lwstep.done i{background:#3c5f12;border-color:#3c5f12;color:#fff}.lwstep.done:before,.lwstep.on:before{background:#3c5f12}.lwstep.on i{background:#c8e68a;border-color:#3c5f12;color:#17300c;box-shadow:0 0 0 4px rgba(60,95,18,.16)}.lwstep.on span,.lwstep.done span{color:#1d2416}.lwstep:not(:disabled):hover i{border-color:#3c5f12}.lwstep:disabled{cursor:default}.lwsteps.side .lwstep{opacity:.45}.lwsecst{position:relative}.lwsecst .lwsech{min-height:26px;display:flex;align-items:center;margin-bottom:4px}.lwalt{position:absolute;top:7px;right:12px;margin:0;z-index:4}.lwalt>summary{cursor:pointer;list-style:none;display:inline-flex;gap:6px;align-items:center;font-size:13px;font-weight:700;color:#2f4a0f;border:1px solid #dcdcd2;background:#fff;border-radius:999px;padding:5px 12px}.lwalt>summary::-webkit-details-marker{display:none}.lwalt>summary:after{content:"▾";color:#6b7363}.lwalt.set>summary{background:#17300c;color:#fff;border-color:#17300c}.lwalt.set>summary b{color:#c8e68a}.lwalt.set>summary:after{color:#c8e68a}.lwro{font-size:15px;font-weight:700;color:#1d2416;padding:6px 0 2px}.lwaltstatic{display:inline-flex;font-size:13px;font-weight:700;background:#17300c;color:#c8e68a;border-radius:999px;padding:5px 12px}.lwaltbox{position:absolute;right:0;top:calc(100% + 6px);display:flex;gap:6px;flex-wrap:wrap;background:#fff;border:1px solid #e6e4da;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.14);padding:10px;width:max-content;max-width:min(560px,80vw)}.lwaltbox .chip{font-size:12.5px;padding:6px 12px}.lwaltbox .chip[aria-pressed=true]{background:#17300c;color:#fff;border-color:#17300c}.lwrow2{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media (max-width:760px){.lwrow2{grid-template-columns:1fr}}.lwsec .fields.lwf2{display:grid;grid-template-columns:1fr 1fr!important;gap:10px!important;margin:0}.lwqrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px}.lwql{font-size:12.5px;color:#6b7363;font-weight:700;margin-right:2px}.lwqb{appearance:none;border:1px solid #dcdcd2;background:#fff;border-radius:999px;padding:5px 12px;font:inherit;font-size:12.5px;font-weight:700;color:#2f4a0f;cursor:pointer}.lwqb:hover{border-color:#3c5f12;background:#f0f4e6}.lwpaid{margin-left:auto;display:inline-flex;background:#fff;border:1px solid #dcdcd2;border-radius:12px;padding:3px}.lwpaid button{appearance:none;border:0;background:transparent;border-radius:9px;padding:5px 12px;font:inherit;font-size:12.5px;font-weight:700;color:#6b7363;cursor:pointer}.lwpaid button[aria-pressed=true]{background:#3c5f12;color:#fff}.lwpaid button[aria-pressed=true][data-lwpaid=not_paid]{background:#c8382b}.lwpaid button:disabled{cursor:default}.lwmhero>.lwk:first-child{background:none;border:0;padding:0;font-size:16px;font-weight:800;color:#fff;margin-right:4px}.lwmhero .lwplinks .lwplink{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.4)}.lwmhero .lwplinks .lwplink:hover{background:#fff;color:#17300c;border-color:#fff}.lwm .lwtabs{border:0;gap:6px;margin-top:2px}.lwm .lwtabs button{border:1px solid #e6e4da;border-radius:999px;padding:6px 14px;margin:0;background:#fff}.lwm .lwtabs button[aria-selected=true]{background:#3c5f12;color:#fff;border-color:#3c5f12}.lwofflink{margin-right:auto;appearance:none;border:0;background:none;padding:0;color:#8a8f84;font:inherit;font-size:13px;font-weight:700;text-decoration:underline;text-underline-offset:2px;cursor:pointer}.lwofflink:hover{color:#c8382b}.lwcopy a.lwcdoc{display:inline-flex;align-items:center;gap:5px;background:#fff;border:1px solid #cfdcb8;border-radius:999px;padding:4px 11px;font-weight:800;color:#2f4a0f;text-decoration:none}.lwcopy a.lwcdoc:hover{background:#3c5f12;border-color:#3c5f12;color:#fff;text-decoration:none}.lwcopy .lwclink{font-weight:700}.lwcopy.wait{display:block;background:#fff7e6;border:1px solid #f0d49a}.lwcwt{font-weight:800;color:#8a5a00}.lwcwm{font-size:12.5px;color:#6b5a3a;margin-top:2px}.lwcwb{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}.lwcopy.wait .lwclink{color:#8a5a00}#modal:has(> .lwm) .modact .btn.pri{padding-left:18px;padding-right:18px}';
    document.head.appendChild(s); }

  /* ---- clicks, typing, picking ---- */
  document.addEventListener("click", function(ev){
    if(ev.target.closest(".lwsel") || ev.target.closest('a[target="_blank"]') || ev.target.closest("[data-ldoc]")) return;   // the pick box has its own change handler; outside links just open
    var t = ev.target.closest("[data-lwt],[data-lwc],[data-lwadd],[data-lwstart],[data-lwopenb],[data-lwrenew],[data-lwnq],[data-lwselall],[data-lwbapply],[data-lwbclear],[data-lwnote-open],[data-lwstepc],[data-lwfu],[data-lwnext],[data-lwnadd],[data-lwnoff],[data-lwup],[data-lwoff],[data-lwsheet],[data-lwtab],[data-lwopen],[data-lwprof],[data-lwopentab],[data-lwren],[data-lwview],[data-lwaddcopy],[data-lwlist]");
    if(!t) return; var d = t.dataset;
    if(t.tagName === "A" || t.tagName === "BUTTON") ev.preventDefault();
    if(d.lwprof){ if(A.closeModal) A.closeModal(); return goProfile(d.lwprof); }
    if(d.lwopentab){ var ot = d.lwopentab.split("|"); return mRec(ot[0], ot[1]); }
    if(d.lwaddcopy){ mRec(d.lwaddcopy, "copies"); var fi = document.getElementById("lw_file"); if(fi) try{ fi.click(); }catch(e){} return; }
    if(d.lwren){ if(A.closeModal) A.closeModal(); return mRename(d.lwren); }
    if(d.lwlist){ S.ui.lwList = d.lwlist; try{ localStorage.setItem("mm_lic_list", d.lwlist); }catch(e){} return redrawList(); }
    if(d.lwview){ S.ui.licView = d.lwview; try{ localStorage.setItem("mm_lic_view", d.lwview); }catch(e){} return A.render(); }
    if(d.lwt){ S.ui.lwT = d.lwt; return redraw(); }
    if(d.lwc != null && t.classList.contains("lwpill")){ S.ui.lwC = d.lwc; return redraw(); }
    if(d.lwadd) return mAdd("", "");
    if(d.lwstart){ var sp = d.lwstart.split("|"); return mAdd(sp[0], sp[1] || ""); }
    if(d.lwopenb) return mRec(d.lwopenb);
    if(d.lwrenew) return mRenew(d.lwrenew);
    if(d.lwnq) return mNoteQ(d.lwnq);
    if(d.lwselall){ var ids = d.lwselall.split(","), all = ids.every(function(i){ return S.licSel[i]; }); ids.forEach(function(i){ S.licSel[i] = !all; }); return redrawList(); }
    if(d.lwbclear){ S.licSel = {}; return redrawList(); }
    if(d.lwbapply){ var pick = Object.keys(S.licSel).filter(function(k){ return S.licSel[k]; }).map(Number), p = {};
      if(A.fv("lwb_step")) p.step = A.fv("lwb_step"); if(A.fv("lwb_on")) p.step_on = A.fv("lwb_on"); if(A.fv("lwb_fu")) p.follow_up = A.fv("lwb_fu"); if(A.fv("lwb_paid")) p.paid = A.fv("lwb_paid");
      if(!Object.keys(p).length) return A.toast("Pick what to change first");
      if(!confirm("Change "+pick.length+" license"+(pick.length === 1 ? "" : "s")+"?")) return;
      return rpc("lic_bulk", { p_ids:pick, p:p }).then(function(x){ if(!x) return; A.toast(x.data+" changed"); S.licSel = {}; return loadLic(); }); }
    if(d.lwnoteOpen != null){ var nr = d.lwnoteOpen ? recById(d.lwnoteOpen) : (S.licBy[d.lwhome] || [])[0]; return nr ? mRec(nr.id) : A.toast("No license on file for "+d.lwhome); }
    if(d.lwstepc){ var inp = document.getElementById("lw_step"); if(!inp) return; var same = inp.value === d.lwstepc, was = inp.value; inp.value = same ? "" : d.lwstepc;
      [].forEach.call(document.querySelectorAll("[data-lwstepc]"), function(b){ b.setAttribute("aria-pressed", String(!same && b.dataset.lwstepc === d.lwstepc)); });
      var on = document.getElementById("lw_on"), lab = on && on.closest("label") && on.closest("label").querySelector("span"); if(lab) lab.textContent = STEP_DATE[inp.value] || "Date for this step";
      /* a new step gets today's date, except passed/failed right after "Inspection scheduled" (the inspection day is the right date) */
      if(!same && on && !(was === "insp_sched" && /^insp_(passed|failed)$/.test(d.lwstepc))) on.value = d.lwstepc === "insp_sched" || /^(owner|hold|stop|bldg_hold|need_apply)$/.test(d.lwstepc) ? "" : A.today();
      var fu = document.getElementById("lw_fu"); if(!same && fu && STEP_FU[d.lwstepc] && !fu.value) fu.value = A.addDays(A.today(), STEP_FU[d.lwstepc]);
      if(!same && fu && /^(licensed|stop)$/.test(d.lwstepc)) fu.value = "";
      return; }
    if(d.lwfu != null){ var f2 = document.getElementById("lw_fu"); if(f2) f2.value = +d.lwfu ? A.addDays(A.today(), +d.lwfu) : ""; return; }
    if(d.lwnext){ var e2 = document.getElementById("lw_exp"); if(e2) e2.value = d.lwnext; return; }
    if(d.lwnadd){ var r = recById(d.lwnadd), ta = document.getElementById("lw_nt"); if(!r || !ta) return; var nt = ta.value.trim(); if(!nt) return A.toast("Type a note first");
      t.disabled = true; return rpc("lic_note_add", { p_code:r.code, p_license:r.id, p_note:nt }).then(function(x){ t.disabled = false; if(!x) return; ta.value = ""; A.toast("Note added");
        return loadLic().then(function(){ refreshModal(r); }); }); }
    if(d.lwnoff){ if(!confirm("Take this note off? It's kept, not deleted.")) return;
      return rpc("lic_note_off", { p_id:+d.lwnoff }).then(function(x){ if(!x) return; A.toast("Note taken off"); return loadLic().then(function(){ var nb = document.querySelector("[data-lwnadd]"), mr = nb ? recById(nb.dataset.lwnadd) : null; if(mr) refreshModal(mr); }); }); }
    if(d.lwtab){ [].forEach.call(document.querySelectorAll("[data-lwtab]"), function(b){ b.setAttribute("aria-selected", String(b === t)); });
      [].forEach.call(document.querySelectorAll(".lwpane"), function(x){ x.hidden = x.dataset.pane !== d.lwtab; });
      if(d.lwtab === "hist" && !t.dataset.loaded){ t.dataset.loaded = "1"; sb().from("hub_licenses_log").select("*").eq("license_id", +d.id).order("at", { ascending:false }).limit(60).then(function(r){
        var el = document.getElementById("lwhl"); if(el) el.innerHTML = r.error ? '<div class="muted">Couldn\'t load the history.</div>' : histHtml(r.data || []); }); }
      return; }
    if(d.lwup){ var ur = recById(d.lwup); if(ur) upload(ur); return; }
    if(d.lwoff){ A.closeModal(); return mOff(d.lwoff); }
    if(d.lwsheet){ var sr = recById(d.id), e = sr && sheetEntry(sr); if(!sr) return;
      var p2 = d.lwsheet === "use" && e ? { lic_no:e.no || "", expires:e.exp || "", paid:/^paid/i.test(e.paid || "") ? "paid" : e.paid ? "not_paid" : "", sheet_ack:true } : { sheet_ack:true };
      return rpc("lic_save", { p_id:sr.id, p:p2 }).then(function(x){ if(!x) return;
        var noteP = d.lwsheet === "use" && e && e.note && e.note !== ((sr.sheet || {}).note || "") ? rpc("lic_note_add", { p_code:sr.code, p_license:sr.id, p_note:"On the sheet now: "+e.note }) : Promise.resolve(1);
        return noteP.then(function(){ A.toast(d.lwsheet === "use" ? "Took the sheet's" : "Kept the hub's"); A.closeModal(); return loadLic(); }); }); }
    if(d.lwopen) return mRec(d.lwopen); });
  document.addEventListener("change", function(ev){ var t = ev.target;
    if(t && t.id === "lw_file"){ var fn = document.getElementById("lw_fname"); if(fn) fn.textContent = t.files && t.files[0] ? t.files[0].name : "No file picked"; return; }
    if(!t || !t.dataset || !t.dataset.lwsel) return;
    S.licSel[t.dataset.lwsel] = t.checked; var c = t.closest(".lwc"); if(c) c.classList.toggle("sel", t.checked);
    var b = document.getElementById("lwbulkw"); if(b) b.innerHTML = bulkHtml(); });
  /* Property Profiles "Open in Licensing" (2026-12-15): opens with that home in the search box */
  try { var mmOL = localStorage.getItem("mm_open_lic"); if(mmOL){ localStorage.removeItem("mm_open_lic"); S.ui.lwQ = mmOL; } } catch(e){}
  document.addEventListener("click", function(ev){ var t = ev.target.closest && ev.target.closest("[data-lwlook]"); if(!t) return; ev.preventDefault();
    rpc("lic_cert_look_now", {}).then(function(x){ if(!x) return; S.licCheck = x.data || S.licCheck; A.toast("Looking in Dropbox — give it a minute or two"); redrawList(); clearTimeout(certTimer); certTimer = setTimeout(certCheck, 20000); }); });
  document.addEventListener("click", function(ev){ [].forEach.call(document.querySelectorAll(".lwalt[open]"), function(a){ if(!a.contains(ev.target)) a.open = false; }); }, true);
  document.addEventListener("keydown", function(ev){ if(ev.key !== "Escape") return; var a = document.querySelector(".lwalt[open]"); if(!a) return; a.open = false; ev.stopImmediatePropagation(); ev.preventDefault(); }, true);
  document.addEventListener("click", function(ev){ var t = ev.target.closest && ev.target.closest("[data-lwstepc],[data-lwpaid]"); if(!t || t.disabled) return;
    if(t.dataset.lwpaid){ var pi = document.getElementById("lw_paid"); if(!pi) return; var pv = pi.value === t.dataset.lwpaid ? "" : t.dataset.lwpaid; pi.value = pv;
      [].forEach.call(document.querySelectorAll("[data-lwpaid]"), function(b){ b.setAttribute("aria-pressed", String(b.dataset.lwpaid === pv)); }); return; }
    var al = t.closest(".lwalt"); setTimeout(function(){ paintSteps(); if(al) al.open = false; }, 0); });
  document.addEventListener("input", function(ev){ if(ev.target && ev.target.id === "lwq"){ S.ui.lwQ = ev.target.value; redrawList(); } });
  document.addEventListener("keydown", function(ev){ if(ev.key !== "Enter" && ev.key !== " ") return; var t = ev.target; if(t && t.classList && t.classList.contains("lwc") && t.dataset.lwopen){ ev.preventDefault(); mRec(t.dataset.lwopen); } });
  document.addEventListener("toggle", function(ev){ var t = ev.target; if(!t || !t.dataset || !t.dataset.lwhist || !t.open) return;
    sb().from("hub_licenses_log").select("*").eq("license_id", +t.dataset.lwhist).order("at", { ascending:false }).limit(60).then(function(r){
      var el = document.getElementById("lwhl"); if(el) el.innerHTML = r.error ? '<div class="muted">Couldn\'t load the history.</div>' : histHtml(r.data || []); }); }, true);

  /* ================= Fill in (2026-12-01, Brandon: "give haylee tasks in the hub to make our fire and licensing tabs fill out faster and better") =================
     One question at a time: licenses missing a #, date or step, homes with no license on file, homes with no fire suppression answer or date.
     Each comes with what the hub already knows (sheet note, Asana, Pye-Barker / Breezeway tasks) so it's mostly a tap. Skip for now = hub_lic_fill_skips
     (reason + until date). A daily bell tip (lic_fill_tips, hub_lic_fill.sql) says how many are left. */
  var FILL_WHY = ["Waiting on the county", "Waiting on the owner", "Need to look it up", "Building / HOA", "Other"];
  function skipped(item){ var s = (S.licSkips || {})[item]; return !!(s && s.until > A.today()); }
  function fillItems(){ var out = [], nn = function(c){ return S.licBy[c] || []; };
    S.licRecs.forEach(function(r){ if(r.off) return; var s = r.step || "", miss = [];
      if(/^(stop|owner|hold|bldg_hold|need_apply|applied|fee_paid|insp_wait|insp_sched|insp_failed)$/.test(s)) return;
      if(!s) miss.push("step");
      if(s === "licensed" || s === "renew_sent"){ if(!r.lic_no) miss.push("lic_no"); if(!r.expires) miss.push("expires"); }
      if(s === "insp_passed" && !r.expires) miss.push("expires");
      if(!miss.length || skipped("lic:"+r.id)) return;
      out.push({ t:"lic", key:"lic:"+r.id, code:r.code, r:r, miss:miss, o:1, at:r.expires || "9999" }); });
    items().forEach(function(it){ var ak = "add:"+it.r.code+(it.r.miss ? ":"+it.r.kind : ""); if(!it.r.virtual || skipped(ak)) return; out.push({ t:"add", key:ak, code:it.r.code, r:it.r, o:2, at:"" }); });
    (D.homes || []).forEach(function(h){ if(h.company || LIC_SKIP[h.code] || skipped("fire:"+h.code)) return; var s = S.licFire[h.code];
      if(s && !(s.has_system === "yes" && !s.last_inspection && !s.tag_expires)) return;
      var f = A.fireInfo(h.code), o = !s ? (f.has === true ? 3 : A.needsLicense(h.code) && nn(h.code).length ? 4 : 5) : 3;
      out.push({ t:s ? "firedate" : "fire", key:"fire:"+h.code, code:h.code, f:f, o:o, at:"" }); });
    return out.sort(function(a, b){ return a.o - b.o || String(a.at).localeCompare(String(b.at)) || a.code.localeCompare(b.code, undefined, { numeric:true }); }); }
  function inOnly(it, only){ return !only || (only === "fire" ? /^fire/.test(it.t) : !/^fire/.test(it.t)); }
  function fillCount(only){ return fillItems().filter(function(it){ return inOnly(it, only); }).length; }
  function fillOpen(only){ ensureCss(); var list = fillItems().filter(function(it){ return inOnly(it, only); });
    if(!list.length) return A.toast("Nothing left to fill in here 🎉");
    S.fill = { keys:list.map(function(x){ return x.key; }), i:0, done:0, only:only || "", skipOpen:false, skipWhy:"", pick:"" }; fillDraw(); }
  function fillCur(){ var F = S.fill; if(!F) return null; var map = {}; fillItems().forEach(function(x){ map[x.key] = x; });
    while(F.i < F.keys.length && !map[F.keys[F.i]]) F.keys.splice(F.i, 1);
    return F.i < F.keys.length ? map[F.keys[F.i]] : null; }
  function fillClose(){ var el = document.getElementById("lfill"); if(el) el.remove(); var did = S.fill && S.fill.done; S.fill = null; if(did) load(); else A.render(); }
  function fHint(f){ var a = [];
    (f.why || []).slice(0, 3).forEach(function(w){ a.push(esc(w)); });
    (f.tasks || []).slice(0, 3).forEach(function(j){ var dt = String(j.due || j.finished || "").slice(0, 10); a.push("Breezeway: "+esc(j.title || "task")+" · "+esc(j.status || "")+(dt ? " "+esc(A.fmtD(dt)) : "")); });
    if(f.bwListed && !a.length) a.push("The Breezeway home page lists a fire suppression item (it does that on most homes by default, so check)");
    return a.length ? '<div class="lfhint"><b>What the hub already knows</b>'+a.map(function(x){ return '<div>• '+x+'</div>'; }).join("")+'</div>' : '<div class="lfhint muted">Nothing on file for this home yet.</div>'; }
  /* suggested last inspection: the saved date, else the newest finished fire task in Breezeway */
  function fLast(f){ if(f.last) return f.last; var d = ""; (f.tasks || []).forEach(function(j){ if(j.status !== "done") return; var x = String(j.finished || j.due || "").slice(0, 10); if(x > d) d = x; }); return d; }
  function fHome(code){ var h = trackHome(code) || {}, c = A.countyOf ? A.countyOf(code) : "";
    return '<div class="lfhome"><b>'+esc(code)+'</b><span>'+esc([h.community || h.name || "", c].filter(Boolean).join(" · "))+'</span>'+
      '<a href="./#/homes/'+encodeURIComponent(code)+'" target="_blank" rel="noopener">Open in Property Details ↗</a></div>'; }
  function optList(list, cur){ return list.map(function(o){ return '<option value="'+o[0]+'"'+(o[0] === cur ? ' selected' : '')+'>'+esc(o[1])+'</option>'; }).join(""); }
  function fillBody(it){ var F = S.fill, h = fHome(it.code);
    if(it.t === "fire"){ var f = it.f, sug = f.has === true ? "yes" : f.has === false ? "no" : "", pick = F.pick || sug;
      return h+'<div class="lfq">Does this home have a fire suppression system (sprinklers)?</div>'+fHint(f)+
        '<div class="lfbtns">'+[["yes","Yes"],["no","No"],["hoa","Building / HOA handles it"]].map(function(o){ return '<button type="button" class="lfopt'+(pick === o[0] ? ' on' : '')+'" data-lfpick="'+o[0]+'">'+o[1]+(sug === o[0] ? ' <i>suggested</i>' : '')+'</button>'; }).join("")+'</div>'+
        '<div class="lfdates"'+(pick === "yes" ? '' : ' hidden')+'><label>Last inspection<input type="date" id="lf_last" value="'+esc(fLast(f))+'"></label>'+
        '<label>Tag expires <small>(blank = a year after)</small><input type="date" id="lf_exp" value=""></label></div>'+
        '<label class="lfnote">Note (optional)<input type="text" id="lf_note" placeholder="e.g. riser in the garage, Pye-Barker tag"></label>'; }
    if(it.t === "firedate"){ var f2 = it.f;
      return h+'<div class="lfq">When was the fire system last inspected?</div>'+fHint(f2)+
        '<div class="lfdates"><label>Last inspection<input type="date" id="lf_last" value="'+esc(fLast(f2))+'"></label><label>Tag expires <small>(blank = a year after)</small><input type="date" id="lf_exp"></label></div>'+
        '<div class="lfsub">Don\'t know? Have Chris check it: '+A.fireBtn(it.code)+'</div>'; }
    if(it.t === "add"){ var k = it.r.kind && it.r.kind !== "other" ? it.r.kind : "";
      return h+'<div class="lfq">No license on file. Add it?</div><div class="lfhint">'+(it.r.psu ? "This home is in Property Set Up." : "Active nightly home in Track with no license record.")+'</div>'+
        '<div class="lfgrid"><label>License<select id="lf_kind">'+optList([["","Pick one"]].concat(KORD.map(function(x){ return [x, KIND[x].label]; })), k)+'</select></label>'+
        '<label>Where it stands<select id="lf_step">'+optList(LSTEP, "need_apply")+'</select></label>'+
        '<label>License #<input type="text" id="lf_no"></label><label>Expires<input type="date" id="lf_exp"></label></div>'; }
    var r = it.r, sh = r.sheet || {}, ln = lastNote(r), ex = nextExp(r), NM = { step:"where it stands", lic_no:"the license #", expires:"the expiration date" };
    return h+'<div class="lfq">'+esc(kName(r))+': fill in '+it.miss.map(function(m){ return NM[m]; }).join(", ")+'</div>'+
      '<div class="lfhint"><b>On file</b><div>'+esc(hubLine(r))+(r.step ? " · "+esc(lstepName(r.step)) : "")+'</div>'+(sh.note ? '<div>Sheet note: '+esc(sh.note)+'</div>' : '')+(ln ? '<div>Last note ('+esc(first(ln.by_name))+'): '+esc(String(ln.note).slice(0, 160))+'</div>' : '')+docsHtml(r)+'</div>'+
      '<div class="lfgrid">'+(it.miss.indexOf("step") >= 0 ? '<label>Where it stands<select id="lf_step">'+optList([["","Pick one"]].concat(LSTEP), "")+'</select></label>' : '')+
      (it.miss.indexOf("lic_no") >= 0 ? '<label>License #<input type="text" id="lf_no"></label>' : '')+
      (it.miss.indexOf("expires") >= 0 ? '<label>Expires<input type="date" id="lf_exp"><button type="button" class="lfchip" data-lfexp="'+ex+'">'+esc(FIXED_NAME[r.kind] || "a year on")+': '+esc(A.fmtD(ex))+'</button></label>' : '')+'</div>'+
      '<label class="lfnote">Note (optional)<input type="text" id="lf_note" placeholder="What did you find? Ticket numbers become links."></label>'; }
  function fillDraw(){ var F = S.fill; if(!F) return; var el = document.getElementById("lfill");
    if(!el){ el = document.createElement("div"); el.id = "lfill"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el); }
    var it = fillCur(), tot = F.done + F.keys.length, n = Math.min(F.i + 1, F.keys.length) + F.done;
    if(!it){ el.innerHTML = '<div class="lfbox"><div class="lfhd"><b>Fill in</b><button type="button" class="lfx" data-lfclose="1" aria-label="Close">✕</button></div>'+
      '<div class="lfdone">🎉<b>All done for now</b><span>You filled in '+F.done+' in this run. Thank you!</span><button type="button" class="btn pri" data-lfclose="1">Close</button></div></div>'; return; }
    var pct = tot ? Math.round(F.done / tot * 100) : 0;
    el.innerHTML = '<div class="lfbox"><div class="lfhd"><b>'+(/^fire/.test(it.t) ? '🔥 Fire suppression' : '📝 Licensing')+' · '+n+' of '+tot+'</b><span>'+F.done+' filled in</span><button type="button" class="lfx" data-lfclose="1" aria-label="Close">✕</button></div>'+
      '<div class="lfbar"><i style="width:'+pct+'%"></i></div><div class="lfbody">'+fillBody(it)+
      (F.skipOpen ? '<div class="lfskip"><b>Skip for now: why?</b><div class="lfbtns">'+FILL_WHY.map(function(w){ return '<button type="button" class="lfopt'+(F.skipWhy === w ? ' on' : '')+'" data-lfwhy="'+esc(w)+'">'+esc(w)+'</button>'; }).join("")+'</div>'+
        '<div class="lfgrid"><label>Ask me again in<select id="lf_days"><option value="3">3 days</option><option value="7" selected>a week</option><option value="14">2 weeks</option><option value="30">a month</option></select></label>'+
        '<label>More (optional)<input type="text" id="lf_whymore"></label></div><button type="button" class="btn sm pri" data-lfskipgo="1">Skip it</button></div>' : '')+
      '</div><div class="lfft"><button type="button" class="btn ghost" data-lfback="1"'+(F.i ? '' : ' disabled')+'>← Back</button><button type="button" class="btn ghost" data-lfskip="1">Skip for now</button>'+
      '<button type="button" class="btn ghost" data-lfnext="1">Next</button><button type="button" class="btn pri" data-lfsave="1">Save &amp; next →</button></div></div>'; }
  function fillNext(saved){ var F = S.fill; if(!F) return; if(saved){ F.done++; F.keys.splice(F.i, 1); } else F.i++; F.pick = ""; F.skipOpen = false; F.skipWhy = ""; fillDraw(); }
  function fillSave(){ var F = S.fill, it = fillCur(); if(!it) return; var c = sb(), v = function(id){ var e = document.getElementById(id); return e ? String(e.value || "").trim() : ""; }, nt = v("lf_note");
    if(!c) return A.toast("Sign in first");
    if(it.t === "fire" || it.t === "firedate"){ var has = it.t === "firedate" ? "yes" : F.pick || (it.f.has === true ? "yes" : it.f.has === false ? "no" : "");
      if(!has) return A.toast("Pick Yes, No or Building / HOA");
      var row = { code:it.code, has_system:has }; if(has === "yes"){ row.last_inspection = v("lf_last") || null; row.tag_expires = v("lf_exp") || null; }
      if(it.t === "firedate" && !row.last_inspection && !row.tag_expires) return A.toast("Add a date, or Skip for now");
      if(nt) row.notes = nt;
      return c.from("lic_fire").upsert(row, { onConflict:"code" }).select().then(function(r){ if(r.error) return A.toast("Didn't save: "+r.error.message);
        S.licFire[it.code] = (r.data && r.data[0]) || Object.assign({}, S.licFire[it.code] || {}, row); A.toast("Saved"); fillNext(true); }); }
    if(it.t === "add"){ var p = { code:it.code, kind:v("lf_kind"), step:v("lf_step"), lic_no:v("lf_no"), expires:v("lf_exp") };
      if(!p.kind) return A.toast("Pick the license");
      return rpc("lic_save", { p_id:null, p:p }).then(function(x){ if(!x) return; S.licBy[it.code] = [{ code:it.code, kind:p.kind }]; A.toast("Added"); fillNext(true); }); }
    var r = it.r, q = {}; if(v("lf_step")) q.step = v("lf_step"); if(v("lf_no")) q.lic_no = v("lf_no"); if(v("lf_exp")) q.expires = v("lf_exp");
    if(!Object.keys(q).length && !nt) return A.toast("Fill something in, or Skip for now");
    var go = Object.keys(q).length ? rpc("lic_save", { p_id:r.id, p:q }) : Promise.resolve(1);
    return go.then(function(x){ if(!x) return; Object.assign(r, q);
      return (nt ? rpc("lic_note_add", { p_code:r.code, p_license:r.id, p_note:nt }) : Promise.resolve(1)).then(function(){ A.toast("Saved"); fillNext(true); }); }); }
  function fillSkip(){ var F = S.fill, it = fillCur(); if(!it) return; if(!F.skipWhy) return A.toast("Pick why");
    var more = ((document.getElementById("lf_whymore") || {}).value || "").trim(), days = +((document.getElementById("lf_days") || {}).value || 7), why = F.skipWhy+(more ? ": "+more : "");
    return rpc("lic_fill_skip", { p_item:it.key, p_code:it.code, p_days:days, p_why:why }).then(function(x){ if(!x) return;
      S.licSkips = S.licSkips || {}; S.licSkips[it.key] = { item:it.key, until:A.addDays(A.today(), days), why:why }; A.toast("Skipped for now");
      F.keys.splice(F.i, 1); F.skipOpen = false; F.skipWhy = ""; F.pick = ""; fillDraw(); }); }
  function fillBtn(only){ if(!canEdit()) return ""; var n = fillCount(only); if(!n) return "";
    return only === "fire" ? '<div class="lfban">🔥 <span><b>'+n+' home'+(n === 1 ? '' : 's')+'</b> still need a fire suppression answer or date · '+Object.keys(S.licFire).length+' saved so far.</span><button type="button" data-lfill="fire">Start filling in →</button></div>'
      : '<button type="button" class="lwadd lwfill" data-lfill="lic">📝 Fill in · '+n+'</button>'; }
  document.addEventListener("click", function(ev){ var t = ev.target.closest("[data-lfill],[data-lfclose],[data-lfpick],[data-lfsave],[data-lfnext],[data-lfback],[data-lfskip],[data-lfwhy],[data-lfskipgo],[data-lfexp]"); if(!t) return;
    var d = t.dataset, F = S.fill; ev.preventDefault();
    if(d.lfill != null) return fillOpen(d.lfill);
    if(!F) return;
    if(d.lfclose) return fillClose();
    if(d.lfpick){ F.pick = d.lfpick; [].forEach.call(document.querySelectorAll("[data-lfpick]"), function(b){ b.classList.toggle("on", b === t); });
      var dd = document.querySelector("#lfill .lfdates"); if(dd) dd.hidden = d.lfpick !== "yes"; return; }
    if(d.lfexp){ var e = document.getElementById("lf_exp"); if(e) e.value = d.lfexp; return; }
    if(d.lfsave){ t.disabled = true; return Promise.resolve(fillSave()).then(function(){ t.disabled = false; }); }
    if(d.lfnext) return fillNext(false);
    if(d.lfback){ if(F.i > 0){ F.i--; F.pick = ""; F.skipOpen = false; fillDraw(); } return; }
    if(d.lfskip){ F.skipOpen = !F.skipOpen; fillDraw(); return; }
    if(d.lfwhy){ F.skipWhy = d.lfwhy; [].forEach.call(document.querySelectorAll("[data-lfwhy]"), function(b){ b.classList.toggle("on", b === t); }); return; }
    if(d.lfskipgo) return fillSkip(); });
  document.addEventListener("keydown", function(ev){ if(!S.fill) return; if(ev.key === "Escape") fillClose();
    else if(ev.key === "Enter" && ev.target && ev.target.tagName === "INPUT" && ev.target.closest && ev.target.closest("#lfill")){ ev.preventDefault(); var b = document.querySelector("[data-lfsave]"); if(b) b.click(); } });
  (function(){ if(document.getElementById("lfcss")) return; var s = document.createElement("style"); s.id = "lfcss"; s.textContent =
    '#lfill{position:fixed;inset:0;z-index:9000;background:rgba(10,20,6,.55);display:flex;align-items:center;justify-content:center;padding:16px}'+
    '.lfbox{background:var(--card,#fff);color:var(--ink,#1b2414);border-radius:20px;width:min(620px,100%);max-height:92vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden}'+
    '.lfhd{display:flex;align-items:center;gap:10px;padding:14px 18px;background:linear-gradient(135deg,#17300c,#2f5212 60%,#4f7a1e);color:#fff}.lfhd b{font-size:16px}.lfhd span{opacity:.8;font-size:13px;margin-left:auto}'+
    '.lfx{appearance:none;background:rgba(255,255,255,.16);color:#fff;border:0;border-radius:999px;width:32px;height:32px;cursor:pointer;font-size:15px}'+
    '.lfbar{height:6px;background:#e3ead9}.lfbar i{display:block;height:100%;background:#7cb342;transition:width .3s}'+
    '.lfbody{padding:16px 18px;overflow-y:auto}.lfhome{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 12px;margin-bottom:8px}.lfhome b{font-size:22px}.lfhome span{color:var(--muted,#667);font-size:13px}.lfhome a{margin-left:auto;font-size:13px}'+
    '.lfq{font-size:17px;font-weight:700;margin:4px 0 10px}.lfhint{background:var(--bg-2,#f3f6ee);border-radius:12px;padding:10px 12px;font-size:13px;margin-bottom:12px;line-height:1.45}.lfhint b{display:block;margin-bottom:2px}'+
    '.lfbtns{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}.lfopt{appearance:none;border:2px solid #c9d6b8;background:var(--card,#fff);color:inherit;border-radius:14px;padding:12px 16px;font:inherit;font-weight:700;cursor:pointer;min-width:90px}'+
    '.lfopt.on{border-color:#3c5f12;background:#e7f2d6;color:#17300c}.lfopt i{font-style:normal;font-weight:600;font-size:11.5px;color:#4f7a1e;margin-left:4px}'+
    '.lfdates,.lfgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px}.lfdates[hidden]{display:none}'+
    '.lfdates label,.lfgrid label,.lfnote{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:var(--muted,#556)}.lfdates small{font-weight:500}'+
    '.lfdates input,.lfgrid input,.lfgrid select,.lfnote input{font:inherit;font-weight:500;color:var(--ink,#1b2414);padding:9px 10px;border:1px solid #c9d6b8;border-radius:10px;background:var(--card,#fff);width:auto;min-height:0}'+
    '.lfchip{appearance:none;border:0;background:#e7f2d6;color:#2f5212;border-radius:999px;padding:5px 10px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;align-self:flex-start}'+
    '.lfsub{font-size:13px;margin:4px 0 10px}.lfskip{border-top:1px dashed #c9d6b8;margin-top:12px;padding-top:12px}'+
    '.lfft{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;padding:12px 18px;border-top:1px solid #e3ead9}.lfft [data-lfback]{margin-right:auto}'+
    '.lfdone{display:flex;flex-direction:column;align-items:center;gap:8px;padding:36px 20px;font-size:40px;text-align:center}.lfdone b{font-size:20px}.lfdone span{font-size:14px;color:var(--muted,#667)}'+
    '.lfban{display:flex;flex-wrap:wrap;align-items:center;gap:10px;background:linear-gradient(135deg,#17300c,#2f5212 60%,#4f7a1e);color:#fff;border-radius:18px;padding:14px 18px;margin:0 0 12px;font-size:14px}'+
    '.lfban button{appearance:none;background:#c7e86b;color:#17300c;border:0;border-radius:999px;padding:9px 16px;font:inherit;font-weight:800;cursor:pointer;margin-left:auto}'+
    '.lwfill{margin-left:8px}@media(max-width:640px){.lfft .btn{flex:1}.lfhome a{margin-left:0}}';
    (document.head || document.documentElement).appendChild(s); })();

  return { load:load, homes:homes, fireOverlay:fireOverlay, fireBlock:fireBlock, vFireSys:vFireSys, vLease:vLease, newSection:newSection,
    feedFor:feedFor, canEdit:canEdit, hubOn:hubOn, rowBtn:rowBtn, view:view, covered:coveredBy };
};
