/* reservations.js (Brandon 2026-10-28): Reservations ▸ Check lists — the Reservation Desk board + Asana Rental Checklists in the hub.
   Loaded by hub.html; uses its sb / $ / esc. Data: res_board() (hub_reservations.sql) — access and money are enforced there.
   Routes: #/reservations (queue) · #/reservations/<res #> (one check list) · #/reservations/held (Held up report). */
(function(){
const CSS = `
.rq{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.rqbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px} .rqbar input{flex:1;min-width:180px} .rqbar select{width:auto}
.rchips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0} .rchip{border:1px solid var(--line-2);background:var(--card);border-radius:999px;padding:5px 11px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:var(--ink-2)}
.rchip.on{background:var(--forest-2);border-color:var(--forest-2);color:#fff} .rchip .n{opacity:.7;margin-left:4px}
.rrow{display:flex;gap:10px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line);cursor:pointer;text-decoration:none;color:inherit} .rrow:hover{background:var(--ground)}
.rrow .u{font-weight:800;min-width:76px} .rrow .g{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .rrow .d{font-size:13px;color:var(--muted);white-space:nowrap}
.rbar{height:6px;border-radius:6px;background:var(--line);width:70px;overflow:hidden;flex:0 0 auto} .rbar i{display:block;height:100%;background:var(--moose,#4f7a3a)}
.rfacts{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;margin:6px 0} .rfacts b{font-weight:800}
.rmoney{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13.5px;background:var(--ground);border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:8px 0}
.rnext{font-size:13px;color:var(--ink-2);margin-top:7px;line-height:1.35} .rnext.stop{color:var(--red);font-weight:700} .rnext.big{font-size:14.5px;margin:0 0 10px;padding:8px 12px;border-radius:12px;background:var(--moose-soft);color:var(--moose-ink)}
.rrule{border-radius:12px;padding:8px 12px;margin:6px 0;font-size:14px;font-weight:600;background:var(--blue-soft);color:var(--blue)} .rrule.warn{background:var(--amber-soft);color:var(--amber)} .rrule.stop{background:var(--red-soft);color:var(--red)}
.rgrp{margin-top:14px} .rgrp h3{font-size:15px;margin:0 0 4px;display:flex;gap:8px;align-items:center}
.rstep{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--line)} .rstep:last-child{border-bottom:0}
.rstep input{width:22px;height:22px;min-height:0;flex:0 0 auto;margin-top:1px;accent-color:var(--forest-2)} .rstep .l{flex:1;font-size:14.5px} .rstep.opt .l{color:var(--ink-2)}
.rstep .who{font-size:12px;color:var(--muted);white-space:nowrap;min-width:200px;text-align:right}
@media(max-width:640px){ .rstep{flex-wrap:wrap} .rstep .who{min-width:0;flex-basis:100%;text-align:left;padding-left:32px;white-space:normal} } .rstep.done .l{text-decoration:line-through;text-decoration-color:var(--line-2)}
.rhist{font-size:13px;border-top:1px solid var(--line);padding:6px 0}
.rnt{border-top:1px solid var(--line);padding:9px 0} .rnt:first-child{border-top:0} .rnt .tx{white-space:pre-wrap;font-size:14px;line-height:1.4;overflow-wrap:anywhere} .rnt .mt{font-size:12.5px;color:var(--ink-2);margin-top:3px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center} .rnt textarea,.rntnew textarea{min-height:70px;margin-top:4px} .rntst{font-size:12.5px;color:var(--ink-2)} .rntst.err{color:var(--red);font-weight:700} .rntst.ok{color:var(--forest-2,#2f5d1f)} .rntnew{background:var(--ground);border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin:8px 0}
/* Brandon 2026-11-03: check list groups are an accordion (one open at a time, the first one with steps left opens) */
details.racc{margin-top:0;border-top:1px solid var(--line)} details.racc>summary{list-style:none;cursor:pointer;padding:10px 2px;border-radius:8px}
details.racc>summary::-webkit-details-marker{display:none} details.racc>summary:hover{background:var(--ground)} details.racc>summary h3{margin:0}
details.racc>summary h3::before{content:"▸";color:var(--muted);width:12px;display:inline-block} details.racc[open]>summary h3::before{content:"▾"}
details.racc[open]{padding-bottom:8px} .rgall{background:none;border:0;color:var(--muted);font-size:12.5px;cursor:pointer;text-decoration:underline;padding:0;min-height:0}
.rwhy{background:none;border:1px solid var(--line);color:var(--muted);border-radius:50%;width:20px;height:20px;min-height:0;padding:0;font-size:12px;font-weight:700;line-height:18px;cursor:pointer;margin-left:6px;vertical-align:1px}
.rwhyt{display:inline-block;width:100%;box-sizing:border-box;font-size:13px;color:var(--ink-2);background:var(--ground);border-radius:8px;padding:6px 9px;margin-top:5px;font-weight:400}   /* inline-block: a done step's line-through doesn't reach it */
.rwhyt[hidden]{display:none}
.petref{width:100%;border-collapse:collapse;margin:6px 0 8px;font-size:13.5px} .petref th,.petref td{border:1px solid var(--line,#ddd);padding:5px 8px;text-align:left;vertical-align:top} .petref th{background:var(--ground,#f4f4f1)}
/* Track automations (Brandon 2026-11-03): Track's logo purple = Track's automation happened, grey = it hasn't */
.trk{display:inline-flex;flex:none;color:#b9b9bf} .rstep .l .trk{vertical-align:-3px} .trk.on{color:#411064} .trk svg{width:22px;height:16px;display:block}
.rstep.trkrow{align-items:center} .rstep.trkrow .who{white-space:normal;max-width:280px} .rstep.trkrow .l{font-size:14px} .rstep.trkrow.on .l{color:var(--ink)} .rstep.trkrow:not(.on) .l{color:var(--muted)}
@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]) .trk{color:#55555c} :root:not([data-theme="light"]) .trk.on{color:#b98be0} }
:root[data-theme="dark"] .trk{color:#55555c} :root[data-theme="dark"] .trk.on{color:#b98be0}
.rq3{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.2fr) minmax(0,1fr);gap:6px 14px;align-items:start}
.rq3 .who,.rq3 .when,.rq3 .st{display:flex;flex-direction:column;gap:2px;min-width:0} .rq3 .who b{font-size:15.5px}
.rq3 .sub{font-size:13px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .rq3 .sub+.sub{color:var(--muted)}
.rq3 .when{font-size:13.5px} .rq3 .when>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .rq3 .when .k{display:inline-block;min-width:52px;color:var(--muted);font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.03em}
.rq3 .st{align-items:flex-end} .rq3 .why{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end} .rq3 .why .pill{font-size:11px;padding:2px 7px}
@media(min-width:1000px){ .rpage{max-width:1180px!important} }
@media(max-width:640px){ .rq3{grid-template-columns:minmax(0,1fr) minmax(0,44%)} .rq3 .when{grid-column:1 / -1;grid-row:2} .rrow{flex-wrap:wrap;gap:4px 10px} .rrow .g{order:3;flex-basis:100%;white-space:normal} .rrow .d{flex:1} .rrow .rbar{display:none} }
/* check list as a pop-up over the list (Brandon 2026-11-03) */
.rpop{position:fixed;inset:0;z-index:45;background:rgba(8,14,17,.5);overflow-y:auto;padding:24px 16px}
.rpbox{position:relative;max-width:1040px;margin:0 auto;background:var(--ground);border-radius:20px;box-shadow:0 12px 40px rgba(0,0,0,.3);padding:4px 0 12px}
.rpbox .rpage{margin:0 auto} .rpx{position:sticky;top:8px;float:right;margin:8px 10px 0 0;z-index:2;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:17px;cursor:pointer;box-shadow:var(--shadow)}
body.rpopen{overflow:hidden} @media(max-width:640px){ .rpop{padding:0} .rpbox{border-radius:0;min-height:100%} }
/* queue in the Locks office look (Brandon 2026-10-30) */
.rlk{max-width:min(1800px,calc(100vw - 48px))!important}
.rhead{display:flex;align-items:center;flex-wrap:wrap;gap:12px;color:#fff;background:linear-gradient(135deg,var(--forest),var(--forest-2));border-radius:var(--radius);padding:12px 16px;margin-bottom:12px}
.rhead .logo{position:relative;width:46px;height:46px;flex:none} .rhead .logo img{width:46px;height:46px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.85),0 2px 8px rgba(0,0,0,.25);display:block}
.rhead .lk{position:absolute;right:-4px;bottom:-4px;width:20px;height:20px;border-radius:50%;background:var(--moose);display:grid;place-items:center;box-shadow:0 0 0 2px var(--forest)} .rhead .lk svg{width:11px;height:11px;color:#16220a}
.rhead h1{font-size:19px;margin:0;font-weight:800;letter-spacing:-.01em;line-height:1.15;color:#fff} .rhead .sub{font-size:13px;opacity:.8;font-weight:600} .rhead .grow{flex:1 1 200px;min-width:200px}
.rhead .deskbtn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;text-decoration:none;font-weight:800;font-size:14px;white-space:nowrap} .rhead .deskbtn svg{width:18px;height:18px}
.rgbox{margin-top:8px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--card,#fff)} .rgbox>summary{cursor:pointer} .rgin{margin-top:6px;font-size:13.5px} .rgq{margin-top:6px;font-style:italic;color:var(--muted)} .rgt{width:100%;border-collapse:collapse;font-size:13px;margin-top:4px} .rgt th{text-align:left;color:var(--muted);font-weight:600;padding:3px 6px} .rgt td{padding:5px 6px;border-top:1px solid var(--line);vertical-align:top}
.rhead .rhbtns{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end} .rhead .rsync{display:flex;align-items:center;gap:10px;min-height:40px;padding:4px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;max-width:560px} .rhead .rsync>svg{width:18px;height:18px;flex:none} .rhead .rsync b{display:block;font-size:13px;font-weight:800;line-height:1.2} .rhead .rsync small{display:block;font-size:11.5px;opacity:.85;line-height:1.3}
.rtabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.rtabs button{display:inline-flex;align-items:center;gap:8px;padding:9px 14px 9px 10px;font:inherit;font-size:14px;font-weight:800;color:var(--muted);background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);cursor:pointer}
.rtabs button svg{width:22px;height:22px} .rtabs button.on{background:var(--forest-2);color:#fff;border-color:var(--forest-2)}
.rtabs .badge{background:var(--line);color:var(--ink-2);border-radius:999px;font-size:11.5px;padding:1px 7px} .rtabs .on .badge{background:rgba(255,255,255,.22);color:#fff}
.rlk .stats{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:12px}
.rlk .stat{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 12px 10px;box-shadow:var(--shadow)}
.rlk .stat .n{font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1} .rlk .stat .l{font-size:12px;color:var(--muted);font-weight:700;margin-top:6px} .rlk .stat.warn .n{color:var(--red)}
.rlk button.stat{font:inherit;color:inherit;text-align:left;width:auto;min-height:0;margin:0;cursor:pointer} .rlk button.stat:hover{border-color:var(--forest-2,#5b8a1e)} .rlk button.stat.on{border-color:var(--forest-2,#5b8a1e);box-shadow:0 0 0 2px var(--forest-2,#5b8a1e) inset}
.rlk .syncbar{display:flex;align-items:center;gap:12px} .rlk .syncbar .ic{width:40px;height:40px;border-radius:12px;background:var(--moose-soft);color:var(--forest-2);display:grid;place-items:center;flex:none} .rlk .syncbar .ic svg{width:20px;height:20px}
.rfg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;align-items:end} .rfg .field{display:block;margin:0} .rfg .field>span{display:block;font-size:13px;color:var(--ink-2);margin-bottom:5px;font-weight:700} .rfg input:where(:not([type=checkbox],[type=radio])),.rfg select{width:100%;min-width:0;max-width:100%;box-sizing:border-box} .rfg .field{min-width:0}
.rgh{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:800;letter-spacing:.04em;color:var(--muted);margin:16px 2px 8px;cursor:pointer;user-select:none}
.rgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px} .rgrid>.card{margin:0}
.rhome{display:block;text-decoration:none;color:inherit;position:relative;overflow:hidden;padding-left:20px!important} .rhome:hover{border-color:var(--forest-2)}
.rhome::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--kc,var(--line-2))}
.rtrk{color:var(--accent,#2463a0);text-decoration:underline;cursor:pointer} .rtrk:hover{opacity:.8} .rwho{margin-top:8px;font-size:12.5px;display:flex;flex-direction:column;gap:3px} .ractbar{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)} .ractbar .btn{font-weight:700}
.rquote{border:1px solid var(--line);border-radius:12px;padding:8px 12px} .rqline{display:flex;justify-content:space-between;gap:10px;padding:3px 0;font-size:14px}
.rqline.b{border-top:1px solid var(--line);margin-top:4px;padding-top:6px;font-weight:700} .rqline.tot{border-top:2px solid var(--line);margin-top:6px;padding-top:8px;font-size:18px;font-weight:800}
.rqdisc{display:flex;gap:10px;flex-wrap:wrap} .rqdisc label{flex:1;min-width:180px}
.k-airbnb{--kc:#e0565b;--ks:#fde8e8} .k-vrbo{--kc:#2463a0;--ks:#e3edf8} .k-direct{--kc:#4f7a18;--ks:#eaf3da} .k-ota{--kc:#7a6a55;--ks:#efebe5} .k-oguest{--kc:#0f8a84;--ks:#dff3f1} .k-owner{--kc:#7a4bb0;--ks:#efe7f8} .k-thirty{--kc:#b06a12;--ks:#fbeedd}
@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]) .kpill{--ks:color-mix(in srgb,var(--kc) 22%,transparent)} }
:root[data-theme="dark"] .kpill{--ks:color-mix(in srgb,var(--kc) 22%,transparent)}
.kpill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:2px 9px;font:inherit;font-size:11.5px;font-weight:800;background:var(--ks);color:var(--kc);border:1px solid transparent;white-space:nowrap}
.kpill::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--kc)}
.rqfind{display:block;margin:0 0 10px} .rqfind input:where(:not([type=checkbox],[type=radio])){width:100%;box-sizing:border-box;font-size:16px;padding:11px 14px;border-radius:12px} .rkinds{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px} .rkinds .kpill{font-size:13px;padding:5px 11px;cursor:pointer} .rkinds .kpill .n{opacity:.7;font-weight:700}
.rkinds .kpill.on{border-color:var(--kc)} .rkinds .kpill.dim{opacity:.45}
.rhome .rtop{display:flex;justify-content:space-between;gap:8px;align-items:flex-start} .rhome .rtop>.pill{flex:none} .rhome .rcode{font-size:20px;font-weight:800;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rhome .rsub{font-size:13.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .rhome .rdates{font-size:13.5px;margin-top:6px}
.rhome .rmeta{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px} .rhome .rmeta .pill{font-size:11.5px;padding:2px 8px}
.rhome .progress{height:8px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:10px} .rhome .progress i{display:block;height:100%;background:linear-gradient(90deg,var(--moose),var(--moose-2));border-radius:99px}
@media(max-width:1100px){ .rfg{grid-template-columns:repeat(3,minmax(0,1fr))} }
@media(max-width:640px){ .rlk{max-width:none!important} .rlk .stats{grid-template-columns:repeat(2,1fr)} .rfg{grid-template-columns:1fr 1fr} .rgrid{grid-template-columns:1fr} .rhead .deskbtn span{display:none} .rhead{flex-wrap:wrap} .rhead .rhbtns{flex-basis:100%;justify-content:flex-start} .rhead .rsync{max-width:none;flex:1} .rtabs button{padding:7px 10px 7px 8px;font-size:13px} }`;
const CH = { abnb:"Airbnb", vrbo:"VRBO / VRPC / Phone", ws:"Whimstay / Hopper", oguest:"Owner guest", owner:"Owner stay" };
// waiting_pay is never saved: a Checkout stay with a balance still due shows there (Kim 2026-11-02, see prep)
// abb_pay is never saved either: Airbnb stays that have checked in wait there until Airbnb's payout matches Track's You Earn (Brandon 2026-11-10)
const STAGE = { in_progress:"In progress", waiting_pay:"Waiting on payment", abb_pay:"Waiting on Airbnb payout", checkout:"Checkout", owner_done:"Owner stay done", cancelling:"Cancellations", closed:"Closed" };
// Neighborhoods: unit code prefix -> name (maintenance_desk/units.json "communities", from Track units)
const HOODS = {"BHL":"Bear Hollow Lodges","BHR":"Bear Hollow Ridge","BHV":"Bear Hollow Village","BRR":"Black Rock Ridge","BSR":"Blackstone Residences","CH":"Carriage House",
  "CR":"Coyote Ridge","CV":"Crestview","DR":"Discovery Ridge","DS":"Deer Springs","EH":"Edelweiss Haus","FB":"Fox Bay","FP":"Foxpoint","HS":"Hailstone Heights",
  "JDR":"Jordanelle Ridge","JE":"Jordanelle Estates","JMR":"Jeremy Ranch","KR":"Klaim Retreats","MFL":"Mayflower Lakeside","MFV":"Mayflower Village","ML":"Moose Lodge",
  "NC":"New Claim","PE":"Parks Edge","PL":"Prospector Lodge","PV":"Pioche Village","PW":"Powderwood Pines","PWV":"Park West Village","RC":"Racquet Club",
  "RJ":"Retreat at Jordanelle","RP":"Red Pine","SCV":"Silver Creek Village","SS":"Sunspot","ST":"Ski Team","SW":"The Mason at Stillwater","TK":"Three Kings",
  "UM":"Upper Main","VS":"Village at the Shores","WG":"Westgate","WP":"White Pine","WS":"Wasatch Springs"};
const area = u => ((/^(?:2H-|L-)?([A-Za-z]+)/.exec(u || "") || [])[1] || "").toUpperCase();
// "Open" buttons (Brandon 2026-10-28): links from the Reservation Desk board's config/links (checklist PDFs + verified in Track/Safely Sep 2026);
// Keycafe = its Bookings page (keycafe.com, seen 2026-10-28). {res} is filled per stay.
const LINKS = {
  track: "https://moosemanagement.trackhs.com/pms/reservations/view/{res}/", autohost: "https://portal.autohost.ai/reservations",
  breezeway: "https://app.breezeway.io", brevo: "https://app.brevo.com/contact/list", safely: "https://portal.safely.com/organizations",
  prospector: "https://fs27.formsite.com/2XpG4h/form1/index.html", keycafe: "https://www.keycafe.com/desktop#!/bookings",
  westgate: "https://forms.office.com/Pages/ResponsePage.aspx?id=fujdTilSREuwP2RU5RjnVRoqMQGmOslJpfsf5h_4WBJUMVJGMEdEUU5aSDJIM1cyMjFNSDdIRExTTiQlQCN0PWcu" };
const LINK_NAME = { track:"Track", autohost:"Autohost", breezeway:"Breezeway", brevo:"Brevo", safely:"Safely", prospector:"Prospector form", keycafe:"Keycafe", westgate:"Westgate form" };
const STEP_LINK = {};
[["track", "i_campaign i_agent i_ta i_rate i_fees i_card i_guar i_contract i_notesq g_dates g_type g_contact g_notes o_open o_dates o_notes o_behalf w_post w_verify w_earn a_earn g_agree g_pay g_35 g_30 c_sig c_resend oc_cl oc_post oc_prime oc_pet oc_di oc_nofee oc_doc_o oc_doc_g gp_cl gp_dw gp_not gp_pet gp_doc pt_ok pt_clean pt_fee pt_price pt_guar pt_collect pt_tag dc_set t_tag t_beyond t_di t_clean x_rent x_modify x_total x_add x_charge k_track k_refund k_zero k_pet pl_conf pl_tag wg_conf wg_tag ah_remind dc_keycard dc_meet x_add_ok p_split p_change p_second"],
 ["autohost", "ah_verified ah_extra ah_card ah_rev_easy ah_rev_mgr ah_link c_addr c_names_mgr"], ["safely", "ah_safely"], ["brevo", "ah_brevo"],
 ["breezeway", "bo_pre bo_notes bo_either bo_next5 bo_wg bo_wp bo_maint bo_og bg_insp k_bw x_avail"], ["prospector", "pl_form"], ["westgate", "wg_form"], ["keycafe", "dc_pv"]]
  .forEach(([k, keys]) => keys.split(" ").forEach(s => STEP_LINK[s] = k));
const openFor = (key, s) => { const k = STEP_LINK[key]; if(!k) return "";
  return `<a class="btn small" style="min-height:28px;padding:0 9px;font-size:12px" href="${esc(LINKS[k].replace("{res}", encodeURIComponent(s.res)))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${LINK_NAME[k]} ↗</a>`; };
// Office Received (Brandon 2026-11-06): Track's API can't change a campaign, so this opens the stay in Track to set it by hand
/* Office Received + where the booking came from (Brandon 2026-12-03): Track campaigns "Office Received - Airbnb" ... "- Lease"
   (#28-#39, made by the hub 2026-12-03). The plain "Office Received" (#12) still counts on stays booked before Dec 4. */
const CAMP_FROM = "2026-12-04";
function campPick(s){
  const ty = s.type || "";
  if(["owner", "oguest"].includes(s.chan)) return null;                       // owner stays / owner guests: plain Office Received is fine
  if(s.chan === "abnb" || /airbnb/i.test(ty)) return "Airbnb";
  if(/vrbo|homeaway/i.test(ty)) return "Vrbo";
  if(/hopper/i.test(ty)) return "Hopper";
  if(/savvy|bnbfinder/i.test(ty)) return "Savvy";
  if(/whimstay/i.test(ty)) return "Whimstay";
  if(/lease|3month/i.test(ty)) return "Lease";
  if(typeof RG !== "undefined" && RG.map[String(s.res)]) return "Return Guest";
  if(/website/i.test(ty)) return "Website";
  return "Phone / Email";
}
const campName = s => campPick(s) ? "Office Received - " + campPick(s) : "Office Received";
const CAMP_HOW = s => `In Track: on the reservation, change Campaign to "${campName(s)}" and save.${campPick(s) && !/airbnb|vrbo|hopper|savvy|whimstay|lease/i.test(campPick(s)) ? " If they found us another way, pick the one that fits: Website, Return Guest, Phone / Email, Referral, Google Ads or Furnished Finder." : ""} The hub ticks this step on its next check (about 30 minutes).`;
const campBtn = s => `<a class="btn small primary" style="min-height:28px;padding:0 9px;font-size:12px" href="${esc(LINKS.track.replace("{res}", encodeURIComponent(s.res)))}" target="_blank" rel="noopener" title="${esc(CAMP_HOW(s))}" onclick="event.stopPropagation()">Set campaign: ${esc(campName(s))} ↗</a>`;
// "CC Holder" (Brandon 2026-11-06): card holder isn't the guest -> credit card authorization is a hold. Staff turn it on; it clears by
// itself once Track shows the Credit Card Authorization / Secondary Guest document signed (td.docs, completed).
// Waiting on (Brandon 2026-11-06: "put the check list on hold for certain reasons"): set reasons + "Other reason" typed by the person.
// Every reason shows in "Held up by" on the queue until someone taps it off.
const WAIT = ["Guest to reply", "Owner to reply", "CC Holder", "Managers needed", "Payment", "The site (Airbnb / VRBO / Whimstay / Hopper)"];
const WAIT_TIP = { "CC Holder":"The card holder isn't the guest: waiting on the signed credit card authorization. Clears by itself when it's signed in Track." };
// 🙋 Ask a manager (Brandon 2026-10-30): Slack DM to the managers on shift; their reply comes back here (res_ask_notify.py)
const askBtn = step => `<button class="btn small" data-ask="${step}" style="min-height:28px;padding:0 9px;font-size:12px">🙋 Ask a manager</button>`;
const askLine = a => `<div style="padding:4px 0;border-top:1px solid var(--line)">🙋 <b>${esc(a.by_name || "")}</b> asked ${esc(when(a.at))}: “${esc(a.note)}”`
  + (a.status === "open" ? ` <span class="pill amber">${a.sent && a.sent.length ? "Waiting on " + esc(a.sent.map(x => x.name === "Kimberley" ? "Kim" : x.name).join(" + ")) : "Sending…"}</span>`
     : ` <span class="pill ${a.status === "approved" ? "green" : "blue"}">${a.status === "approved" ? "Approved" : "Answered"} by ${esc(a.answered_by || "")}</span><div style="margin-left:22px">“${esc(a.answer || "")}”</div>`) + `</div>`;
const WG_NOTE = "No cleaning by Westgate. Moose Management team to clean upon checkout. All other charges, including trash/tidy, are the guest's responsibility. Check-in is after 4 p.m. Check-out is by 10 a.m. Please approve any early check-ins or late check-outs with the Moose Management team.";
const formText = (s, wg) => { const o = s.occ || {};
  return [`Guest: ${s.guest || ""}`, `Unit: ${s.unit || ""}`, `Arrive: ${s.arrive}`, `Depart: ${s.depart}`, `Guests: ${o.adults || 0} adults${o.children ? ", " + o.children + " kids" : ""}`, `Reservation #${s.res}`,
    ...(wg ? ["", "Comments: " + WG_NOTE, ...(o.pets ? ["Pet: please charge the management company, not the guest, for pet fees."] : [])] : [])].join("\n"); };
const FD_T = n => `https://moosemanagement.freshdesk.com/a/tickets/${n}`;
const fdLink = (t, s) => { const f = s.td && s.td.fdc; const x = f && (t === "pl_form" || t === "pl_conf" ? f.pl : t === "wg_form" || t === "wg_pet" ? f.wg : null);
  return x ? `<a class="btn small" style="min-height:28px;padding:0 9px;font-size:12px" href="${FD_T(x.t)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Freshdesk #${x.t} ↗</a>` : ""; };
const ABB_RES = s => s.td && s.td.alt && /^HM/i.test(s.td.alt) ? `https://www.airbnb.com/hosting/reservations/details/${encodeURIComponent(s.td.alt)}` : "";
const abbLink = (t, s) => (t === "i_reviews" || t === "i_msgs") && ABB_RES(s)
  ? `<a class="btn small" style="min-height:28px;padding:0 9px;font-size:12px" href="${ABB_RES(s)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${t === "i_reviews" ? "Guest on Airbnb" : "Airbnb messages"} ↗</a>` : "";
const msgOwed = s => !!(s.td && s.td.msgs && s.td.msgs.lastIn && !(s.td.msgs.lastOut && s.td.msgs.lastOut > s.td.msgs.lastIn));
const copyBtn = (t, s) => t === "pl_form" ? `<button class="btn small" data-uaa="1" style="min-height:28px;padding:0 9px;font-size:12px">📝 Fill the UAA form</button>`
  : t === "wg_form" && !s.steps.find(x => x.key === t).done ? `<button class="btn small" data-copyform="${t}" style="min-height:28px;padding:0 9px;font-size:12px">📋 Copy details</button>` : "";
// Prospector's UAA form (fs27.formsite.com/2XpG4h/form1, fields read 2026-10-30). Formsite pre-fill is off on Prospector's account,
// so the hub lists each field in the form's order with a copy button. Agency/contact/check-in = Moose standard; check with Janae.
// Check-out 10:30 AM = Kim's office meeting notes (Asana "Meeting Notes for next office meeting 12/3": guests can return parking passes).
// Dates as YYYY-MM-DD = the format Prospector's form uses (Porsha, Bugs & upgrades #101, 2026-12-08).
const usDate = d => d ? String(d).slice(0, 10) : "";
const uaaFields = s => [["Unit#", (s.unit || "").replace(/^(L-|2H-)?PL\s*/i, "")], ["Owner/Agent Name", "Moose Management"], ["Agency Entity", "Moose Management"],
    ["Agent Phone/Email", "435-714-6544 / hello@moosemanagement.com"], ["Guest 1 full name", s.guest || ""], ["Guest 2 full name", "(from Autohost, if any)"], ["Guest 3 full name", "(from Autohost, if any)"],
    ["Arrival Date", usDate(s.arrive)], ["Check-In Time", "4:00 PM"], ["Departure Date", usDate(s.depart)], ["Check-Out Time", "10:30 AM"],
    ["Today's Date", new Date().toLocaleDateString("en-CA")], ["Car Make & Model and License Plate #", ""], ["DL# & Issuing State", ""]];
function uaaPanel(s){
  let m = document.getElementById("ruaa"); if(m) m.remove();
  m = document.createElement("div"); m.id = "ruaa";
  m.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:grid;place-items:center;padding:16px";
  m.innerHTML = `<div class="card" style="max-width:560px;width:100%;max-height:90vh;overflow:auto;margin:0">
    <div style="display:flex;align-items:center;gap:8px"><b style="flex:1">UAA form · ${esc(s.unit || "")} · ${esc(s.guest || "")}</b><button class="btn small" id="ruaa_x">✕</button></div>
    <p class="muted" style="margin:6px 0 10px">Open the form, then copy each line in order. Check the times and contact line before sending. Extra guests who need a key card go in Guest 2 and 3.</p>
    <a class="btn small" href="${esc(LINKS.prospector)}" target="_blank" rel="noopener" style="margin-bottom:8px">Open the UAA form ↗</a>
    ${uaaFields(s).map(([l, v], i) => `<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line)">
      <span class="muted" style="width:170px;flex:none;font-size:13px">${esc(l)}</span><b style="flex:1;min-width:0;overflow-wrap:anywhere">${esc(v) || '<span class="muted" style="font-weight:400">—</span>'}</b>
      ${v && !v.startsWith("(") ? `<button class="btn small" data-uv="${i}" style="min-height:28px;padding:0 9px;font-size:12px">Copy</button>` : ""}</div>`).join("")}</div>`;
  document.body.appendChild(m);
  const f = uaaFields(s);
  m.onclick = e => { if(e.target === m || e.target.id === "ruaa_x") m.remove(); };
  m.querySelectorAll("[data-uv]").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(f[+b.dataset.uv][1]); b.textContent = "Copied ✓"; } catch(_){ await mmAsk("Copy this:", f[+b.dataset.uv][1]); } });
}
let B = null, loadedAt = 0;
const money = v => v == null ? "—" : "$" + Number(v).toLocaleString(undefined, { minimumFractionDigits:2, maximumFractionDigits:2 });
const day = s => s ? new Date(s + "T12:00").toLocaleDateString(undefined, { weekday:"short", month:"short", day:"numeric" }) : "";
const dayY = s => { if(!s) return "—"; const d = new Date(String(s).slice(0, 10) + "T12:00");
  return d.toLocaleDateString(undefined, d.getFullYear() === new Date().getFullYear() ? { month:"short", day:"numeric" } : { month:"short", day:"numeric", year:"numeric" }); };
const when = s => s ? new Date(s).toLocaleString(undefined, { month:"short", day:"numeric", hour:"numeric", minute:"2-digit" }) : "";
const folioUrl = r => "https://moosemanagement.trackhs.com/pms/guest-folio/view/?id=" + encodeURIComponent(r);

// for Ask Penny (hub.html pennyCtx): which stay this check list is about
window.resCtx = r => { const s = B && B.stays.find(x => String(x.res) === String(r));
  return s ? { res:String(s.res), home:s.unit, guest:s.guest, arrive:s.arrive, depart:s.depart, status:s.status, state:s.state,
    // what's left (Penny coaches people through it, Brandon 2026-10-29): required steps not done, what holds it up, home heads-ups
    left:(s.steps || []).filter(t => !t.opt && !t.done).map(t => `${t.grp}: ${t.label}`).slice(0, 30), blockers:s.blockers || [],
    heads:(s.heads || []).map(a => a.title || a.text || a.what || "").filter(Boolean).slice(0, 3) } : { res:String(r) }; };
async function load(force){
  if(B && !force && Date.now() - loadedAt < 60000) return B;
  /* Brandon 2026-11-30 "fix the check lists slow load": the 4 small reads below used to wait for each other; now all start together */
  const _q = q => Promise.resolve(q).catch(e => ({ data:null, error:e }));
  const [r, al, ch, sn, rg, ov, ak, fp, ab, sv] = await Promise.all([sb.rpc("res_board"), sb.rpc("hub_home_alerts"), sb.rpc("res_charge_allowed"), sb.rpc("res_auto_seen_list"), rgLoad(),
    _q(sb.from("res_overrides").select("res,hold,on_,reason,by_name,at").order("at").range(0, 9999)),
    _q(sb.from("res_asks").select("id,res,step_key,note,by_name,at,status,answer,answered_by,answered_at,sent").gte("at", new Date(Date.now() - 3 * 864e5).toISOString()).order("id", { ascending:false })),
    _q(sb.from("hub_check_runs").select("day,items").eq("check_key", "failed_payments").order("id", { ascending:false }).limit(1)),
    _q(sb.rpc("res_abb_list")),
    _q(sb.from("res_svc_animals").select("res,on_,count_,note,by_name,at").order("id").range(0, 9999))]); if(r.error) throw r.error;
  B = r.data; loadedAt = Date.now();
  if(B) B.alerts = al.data || [];   // home heads-ups (hub_penny_3.sql, Brandon 2026-10-28): warn before booking a home with a big open problem
  if(B) B.canCharge = ch.data === true;   // charge-the-balance button (hub_res_charge.sql switch + access)
  /* Manager OKs on holds (2026-11-23, hub_res_overrides.sql): newest row per stay + hold wins */
  if(B){ try {
      B.ovr = {}; (ov.data || []).forEach(o => { const m = B.ovr[o.res] = B.ovr[o.res] || {}; if(o.on_) m[o.hold] = o; else delete m[o.hold]; }); } catch(e){ B.ovr = {}; } }
  if(B){
    B.asks = (ak.data || []).filter(a => !/^Test entry/.test(a.answer || ""));
    // declined payments from the daily check (daily_checks.py failed_payments: Track payment plans that failed in the last 7 days)
    B.failed = {};
    try {
      const run = (fp.data || [])[0];
      if(run && run.day >= addDay(B.today, -2)) (Array.isArray(run.items) ? run.items : []).forEach(i => { if(i && i.res) B.failed[String(i.res)] = i; });
    } catch(e){} }
  if(B){ try { B.abb = ab.error ? null : ab.data; } catch(e){ B.abb = null; } }   // Airbnb payout matches (hub_res_abb_payouts.sql)
  /* Service animals (2026-12-21, Porsha #121, hub_res_service_animal.sql): newest mark per stay wins */
  if(B){ B.svc = {}; (sv && sv.data || []).forEach(o => { if(o.on_) B.svc[o.res] = o; else delete B.svc[o.res]; }); }
  if(B) B.stays.forEach(prep);
  if(B) seenRecord(sn && sn.data);
  if(B) mgrSnap();
  return B;
}
/* "Managers needed" -> bell + Penny's morning briefing (Brandon/Pyper/Janae 2026-12-02): each load saves the open list;
   res_mgr_tips() (every 10 min) makes one bell item per stay for the office managers + Brandon + Kimberley. */
function mgrSnap(){ try {
  const today = B.today, items = B.stays.filter(s => (s.blockers || []).includes("Managers needed") && !["closed", "cancelling"].includes(s.stage) && (s.depart || "9") >= today)
    .map(s => ({ res:String(s.res), unit:s.unit || "", guest:s.guest || "", arrive:s.arrive || "",
      asked:(B.asks || []).some(a => a.res === s.res && a.status === "open"),
      steps:(s.steps || []).filter(t => t.mgr && !t.opt && !t.done).map(t => t.label) }));
  sb.rpc("res_mgr_snap_save", { p_items:items }).then(() => {}, () => {});
} catch(e){} }
/* ---------- When each automatic tick happened (Brandon 2026-11-03: "date and time next to all automations").
   Real time when the data has one (exact); otherwise the first time the hub saw the step done ("by …", res_auto_seen). */
function seenRecord(seen){
  B.seen = seen || {};
  const now = new Date().toISOString(), add = [];
  B.stays.forEach(s => s.steps.forEach(t => { if(t.auto && !t.tick && !(B.seen[s.res] || {})[t.key]){
    add.push({ res:s.res, step:t.key, src:t.auto }); (B.seen[s.res] = B.seen[s.res] || {})[t.key] = now; } }));
  for(let i = 0; i < add.length; i += 2000) sb.rpc("res_auto_seen_add", { p_items:add.slice(i, i + 2000) }).then(() => {}, () => {});
}
const lastOf = a => (a || []).filter(Boolean).sort().slice(-1)[0] || null;
function autoWhen(s, t){
  const td = s.td || {}, pays = (td.tx && td.tx.payDates) || [];
  const exact = { agreement_sent:() => trkSeen(s, CONTRACT_IDS), agreement_received:() => trkSeen(s, [10]),
    trk_35:() => trkSeen(s, OG_35), td_og_conf:() => trkSeen(s, OG_AGREE.concat(OG_RESEND)), trk_adv:() => trkSeen(s, [99]),
    td_msgs_ok:() => td.msgs && td.msgs.lastOut, hk_any:() => lastOf((s.hk || []).map(m => m.at)),
    hk_after_cancel:() => lastOf((s.hk || []).map(m => m.at)), hk_after_extend:() => lastOf((s.hk || []).map(m => m.at)),
    td_paid_some:() => pays.slice().sort()[0], pay_due:() => lastOf(pays), balance_zero:() => lastOf(pays) }[t.autoKey];
  const at = exact && exact();
  if(at) return { at, exact:true };
  const seen = (B.seen && B.seen[s.res] || {})[t.key];
  return seen ? { at:seen, exact:false } : null;
}
const whenAny = at => at && at.length === 10 ? day(at) : when(at);
// Safely excludes these Track types (Kim, OneNote, 2026-10-30; Janae is asking Safely for the full list)
// Kim 2026-11-02: Safely won't insure a type named "Owner ..." (Owner Stay, Owner Guest ...), so DI stays use the O-Guest types (OGPA, OGOP-DI)
const SAFELY_NO = /^owner|^3month\+ 10% commission$/i, OWNER_NAMED = /^owner/i;
const OG_TYPE = /^(owner guest|o-?\s?guest)/i, OG_DI = /add di/i, OG_RENT = /guest pays rent/i;
const DW_FEE = f => /damage waiver|safely/i.test(f.n);   // "Damage Waiver Crossout" counts too (same as td_fees)
const hasDW = s => !!(s.td && (s.td.fees || []).some(DW_FEE));
const daysTo = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5);
// Owner guest payment rule (Kim/Janae 2026-11-02): 10% down at booking when 30+ days out; full payment inside 30 days
const payDue = s => { const tot = (s.paid || 0) + Math.max(0, s.balance || 0), d = daysTo(B.today, s.arrive);
  return Math.round((d > 30 ? tot * 0.10 : tot) * 100) / 100; };
// Autohost review a front desk person may approve: only "Guest under 25" (and "Last minute reservation") at a studio-2 BR (Kim 2026-10-30)
const UNDER25_OK = /^\s*(guest under 25|last minute reservation)\s*$/i;
// Stays booked before the Oct 30 rules (Brandon 2026-10-30: "yes" to grandfathering) keep what the old steps said, so the team isn't
// asked to redo work: names = contract came back; Autohost review = the old "Under review" tick or Autohost Verified; contact = address + email.
const GF_DAY = "2026-10-30";
const GF_DAYS = { pt_ask:"2026-11-23", pt_home:"2026-11-23", pt_dog2:"2026-11-23", pt_dog2fee:"2026-11-23", c_tag_contact:"2026-12-20" };   // pet section on every check list (Kim 2026-11-13)
const GRANDFATHER = {
  pt_ask:      s => true,
  pt_home:     s => true,
  pt_dog2:     s => true,
  pt_dog2fee:  s => true,
  c_tag_contact: s => true,   // "Contact Info Added" tag (Kim #125, 2026-12-21): only stays booked from Dec 20 on = Track trigger #94
  c_sig:       s => autoOk(s, "agreement_received"),
  ah_rev_mgr:  (s, k) => !!(k.ah_review && k.ah_review.d) || autoOk(s, "ah_verified"),
  ah_rev_easy: (s, k) => !!(k.ah_review && k.ah_review.d) || autoOk(s, "ah_verified"),
  c_addr:      s => tdOk(s, "td_contact_addr") };
// What applies to this stay, what is done, what holds it up.
function conds(s){
  const u = (s.unit || "").toUpperCase(), occ = s.occ || {}, cx = s.status === "Cancelled" || (s.list && s.list.stage === "cancelling");
  const rv = !!(s.ah && s.ah.verify === "review"), rl = (s.ah && s.ah.rules) || [], ahOk = autoOk(s, "ah_verified");
  const easy = rl.length > 0 && rl.every(r => UNDER25_OK.test(r)) && s.beds != null && s.beds <= 2;   // same rule as res_tick()
  return { pets:(occ.pets || 0) > 0, svc:!!s.svcPets,
    // Pet section (Kim 2026-11-13 + Pet Pricing Reference Nov 14)
    pets2:(occ.pets || 0) >= 2, nopethome:s.unitPets === false && (occ.pets || 0) > 0,
    pet1flag:!((occ.pets || 0) > 0) && ((s.td && s.td.fees) || []).some(f => PET_FEE_RE.test(f.n)),
    pl:u.startsWith("PL "), wg:u.startsWith("WG "), pv:u.startsWith("PV "), wp:u.startsWith("WP "),
    // combo homes (Brandon 2026-11-06): only UM 3013 (301 + 303) and ST 14 (ST 1 + ST 4); BHV 5604 is no longer a parent/child
    thirty:(s.nights || 0) >= 30, parent:u === "ST 14" || u === "UM 3013", split:u === "ST 14", /* 2026-11-13 (Janae, Bugs #41): UM 3013 is one owner, so no split into two reservations */ gp:/guest pays/i.test(s.type || ""), op:!/guest pays/i.test(s.type || ""),
    extend:!!(s.list && s.list.extending), cancel:cx, cxlate:cx && !!s.cancelledAt && s.cancelledAt.slice(0, 10) >= s.arrive,
    // Cancel the stay button (2026-11-06): who is cancelling. Cancelled in Track with nobody picking = the guest path
    cxus:cx && !!(s.list && s.list.cancelBy === "us"), cxguest:cx && !(s.list && s.list.cancelBy === "us"),
    // Pyper 2026-11-06 (Bugs & upgrades #30): tell Cheree only when the stay was cancelled less than 60 days before arrival
    cx60:cx && daysTo((s.cancelledAt || B.today).slice(0, 10), s.arrive) < 60,
    // Extend the stay: in house now / before arrival; Whimstay + Hopper before check-in = the guest goes to the site (we do nothing in Track)
    inhouse:s.arrive <= B.today && s.depart >= B.today, wspre:s.chan === "ws" && s.arrive > B.today,
    extdo:!(s.chan === "ws" && s.arrive > B.today), extfull:s.arrive <= B.today || daysTo(B.today, s.arrive) <= 14, extlater:s.arrive > B.today && daysTo(B.today, s.arrive) > 14,
    // round 4 (Kim + Janae 2026-10-30): Safely only on insured types; door code by home; Autohost review: who may approve; reminder when half done
    safely:s.chan !== "owner" && !SAFELY_NO.test(s.type || ""), keycard:u.startsWith("PL ") || u.startsWith("WG "), wp129:u === "WP 129" || u === "M-WP 129",
    codehome:!(u.startsWith("PL ") || u.startsWith("WG ") || u === "WP 129" || u === "M-WP 129"),
    review:rv, review_easy:rv && easy, review_hard:rv && !easy,
    // owner guest pays, agreement signed, still not paid 7 days before check-in (Kim 2026-12-27)
    og7:!cx && s.chan === "oguest" && /guest pays/i.test(s.type || "") && s.agreement === "received" && !tag(s, /^pre-?mgmt booking$/i) && !autoOk(s, "pay_due") && s.arrive >= B.today && daysTo(B.today, s.arrive) <= 7,
    half:!cx && !["owner", "oguest"].includes(s.chan) && ahOk !== (s.agreement === "received") };   // owner guests do no ID check (Janae 2026-11-02)
}
const ovr = (s, b) => !!(B && B.ovr && B.ovr[String(s.res)] && B.ovr[String(s.res)][b]);
const NO_OK = new Set(["Managers needed"]);   // a manager ticks the step itself instead
function okHolds(s){ const ok = h => !NO_OK.has(h) && ovr(s, h);
  s.okd = [...new Set([...(s.okd || []), ...s.blockers.filter(ok), ...(s.waiting || []).filter(ok)])];
  s.blockers = s.blockers.filter(h => !ok(h)); s.waiting = (s.waiting || []).filter(h => !ok(h)); }
function autoOk(s, a){
  switch(a){
    case "campaign": { const c = s.campaign || ""; if(!/^office received/i.test(c)) return false;
      if((s.bookedAt || "") < CAMP_FROM || !campPick(s)) return true;          // older stays + owner stays: plain Office Received still counts
      return /^office received\s*-\s*\S/i.test(c); }
    case "agent": return !!s.agent;
    case "guarantee": return /10\/40\/50/.test(s.guarantee || "");
    case "agreement_sent": return ["sent","viewed","received"].includes(s.agreement);
    case "agreement_received": return s.agreement === "received";
    case "ah_verified": return !!(s.ah && s.ah.verify === "verified") || tag(s, /^autohost verified$/i);
    case "cancelled": return s.status === "Cancelled";
    case "og_type": return OG_TYPE.test(s.type || "") && !(hasDW(s) && OWNER_NAMED.test(s.type || ""));   // DI on an "owner" type = Safely won't cover it
    case "pay_due": return (s.paid || 0) + 0.01 >= payDue(s);
    case "pet_home_known": return s.unitPets === true || s.unitPets === false;
    case "og_pet_known": return tag(s, PETS) || tag(s, /^no pets$/i) || (s.occ && s.occ.pets || 0) > 0 || !!s.svcPets;
    // Home takes dogs: Track unit allows pets, no "No Pets" tag, and no more pets than the cap (2, or a property rule "Pet cap: N")
    case "pets_ok": { const cap = Math.min(2, ...s.rules.map(r => +((/pet cap:\s*(\d+)/i.exec(r.text) || [])[1] || 9)));
      return s.unitPets === true && (s.occ && s.occ.pets || 0) <= cap && !tag(s, /^no pets$/i); }
    case "bw_clean": return bwClean(s);
    // Extend the stay (2026-11-06): a quote was saved; Track now has the new dates the quote was for
    // Door code (2026-11-06): Track's access code OR the Locks system already holds a guest code for this stay (res_board lockCode)
    case "td_door": return !!s.lockCode || !!(s.td && s.td.door === true);
    case "ext_quoted": return !!(s.list && s.list.extQuote);
    case "ext_dates": return !!(s.list && s.list.extTo && s.depart === s.list.extTo && (!s.list.extFrom || s.arrive === s.list.extFrom));
    // #housekeeping @Cheree messages naming this home (slack_hk.py) — after the cancel / after it was marked extending / any
    case "hk_after_cancel": return !!(s.cancelledAt && (s.hk || []).some(m => m.at.slice(0, 10) >= s.cancelledAt));
    case "hk_after_extend": return !!(s.list && s.list.extAt && (s.hk || []).some(m => m.at >= s.list.extAt));
    case "hk_any": return !!(s.hk && s.hk.length);
    // every extra guest with an email (Autohost portal) is on Brevo "AH Guest of Guest" — or there are none (brevo_guests.py, counts only)
    case "brevo_ok": return !!(s.brevo && (s.brevo.extra === 0 || s.brevo.inBrevo >= s.brevo.extra));
    case "balance_zero": return s.balance != null && Math.abs(s.balance) < 0.005;
    case "ah_portal": return !!(s.ah && s.ah.portal === true);
    // Breezeway (bw_res_tasks.py): matched by home + scheduled date, names as the team uses them (Oct 2026 tasks)
    case "bw_pre_out": return bwHas(s, "housekeeping", /pre-?clean/i, addDay(s.arrive, -5), s.arrive) && bwClean(s);
    case "bw_owner_next_chris": return bwHas(s, "inspection", /owner next/i, addDay(s.arrive, -4), s.arrive, /chris robinson/i);
    case "bw_in_out": return bwInOut(s);
    // White Pine 129: both inspections assigned to the home manager, Lindsay Lewis (Janae 2026-10-30)
    case "bw_wp_lindsay": return bwHas(s, "inspection", /check-?in/i, s.arrive, s.arrive, /linds(i|ay)/i) && bwHas(s, "inspection", /check-?out/i, s.depart, s.depart, /linds(i|ay)/i);   // Breezeway spells it "Lindsi Lewis"
    case "bw_og": return bwInOut(s) && bwClean(s);
    case "bw_wg": return bwHas(s, "housekeeping", /wg housekeeping/i, s.depart, s.depart);
    case "bw_no_clean": return bwKnown(s) && !(s.bw || []).some(t => t.dp === "housekeeping" && t.sd === s.depart && t.st !== "done")
      || bwKnown(s) && B.stays.some(o => o !== s && o.unit === s.unit && o.status !== "Cancelled" && (o.depart === s.depart || o.arrive === s.depart));
  }
  if(a && a.startsWith("td_")) return tdOk(s, a);
  return false;
}
// Track details (track_res_details.py): tag names, document subjects + status, fee names (+ owner charge), note flags, door code set.
const tag = (s, re) => !!(s.td && (s.td.tags || []).some(t => re.test(t)));
const fee = (s, re, own) => !!(s.td && (s.td.fees || []).some(f => re.test(f.n) && (own == null || f.own === own)));
const doc = (s, re, done) => !!(s.td && (s.td.docs || []).some(d => re.test(d.s) && d.st !== "voided" && (!done || d.st === "completed")));
function tdOk(s, a){
  if(!s.td) return false;
  const R = TD_RULES[a]; return !!(R && R(s));
}
// Names as they are in Track on 2026-10-28 (tags, fee charge names, esign document subjects) — track_res_details.py pull of 456 stays.
const PETS = /^\d+\s*pets?$/i, OWNER_CL = /cleaning & laundry|clean\/laundry/i;
// VRBO / direct pet fee (Kim + Pyper 2026-11-03): Track adds "Pet Hosting Fee (Adjust)" at $1 a pet; staff set it to $25 a night per pet,
// at least $100 and at most $350 per pet (monthly 30+ nights: $450 + $200 a month, not checked). track_res_details keeps v (amount) + q
// (quantity) on pet fees only. 2 pets at 13+ nights: the cap ($600 or $700) isn't settled yet, so no "doesn't match" there.
const PET_FEE_RE = /pet hosting|pet fee|pet approval/i;
function petFee(s){
  const fs = ((s.td && s.td.fees) || []).filter(f => PET_FEE_RE.test(f.n)), pets = (s.occ && s.occ.pets) || 0;
  if(!fs.length) return { ok:false, none:true, pets };
  const kn = fs.filter(f => f.v != null);
  if(!kn.length) return { ok:true, pets };   // amount not read yet (older copy): name only, as before
  const v = kn.reduce((a, f) => a + f.v, 0), q = kn.reduce((a, f) => a + (f.q || 0), 0), ph = v <= Math.max(q, pets, 1) + 0.005;
  const per = Math.max(100, Math.min(350, (s.nights || 0) * 25)), want = (s.nights || 0) >= 30 || !pets ? null : pets * per;
  // 2 pets cap at $700 = $350 each (Brandon + team 2026-11-06: Track's $700 is right, Asana's $600 is old)
  return { ok:!ph, ph, v, per, want, pets, off:!ph && want != null && Math.abs(v - want) > 0.5 };
}
// Airbnb pet fee for the first dog by home size (Pet Pricing Reference, Kim Nov 14 2026); a second dog pays it again
function abbPetFee(s){
  const u = (s.unit || "").toUpperCase();
  if(u === "UM 3013") return 300;
  if(["UM 237", "UM 301", "UM 303"].includes(u)) return 250;
  if(s.beds == null) return null;
  return s.beds <= 2 ? 100 : s.beds === 3 ? 150 : s.beds === 4 ? 175 : 200;
}
// 🐾 Pet information (Kim, Slack 2026-11-13: a button at the top of every rental check list). Source: "Pet Pricing Reference - Team", Kim, updated Nov 14 2026.
const PET_REF = `<h3 style="margin:0 0 6px">Pet policy</h3><ul>
<li>Pet-friendly homes allow <b>1 dog</b> on every channel. A second dog is by special request only, never advertised: a <b>manager approves in writing first</b>, then the guest signs the pet form again ("Second Dog").</li>
<li><b>Dogs only</b>: no cats or other animals; no aggressive dogs.</li>
<li><b>Emotional support animals</b> count as the 1 pet and pay the same pet fees.</li>
<li><b>Service animals</b>: always welcome, no charge. We ask guests to tell us before arrival, but we can't require it, charge for it or cancel over it. Send the Service Animal Addendum (if the guest types "ESA", send the pet addendum instead).</li>
<li><b>Bear Hollow Village</b>: dogs only on stays of 30 nights or more (HOA rule; ESAs exempt).</li>
<li><b>Home not pet-friendly</b> and the guest wants a dog: the homeowner must approve. Tell the owner before anything else.</li></ul>
<h3 style="margin:12px 0 6px">Airbnb</h3>
<p>The pet fee is charged at booking, only when the guest adds a pet, and shows as its own <b>Pet Fee</b> line. Pet cleaning is built into the Airbnb cleaning fee (no separate charge).</p>
<table class="petref"><tr><th>Home</th><th>Pet fee (1st dog)</th><th>2nd dog (if approved)</th></tr>
<tr><td>1–2 bedrooms</td><td>$100</td><td>$100 + $25 pet cleaning</td></tr><tr><td>3 bedrooms</td><td>$150</td><td>$150 + $50 pet cleaning</td></tr>
<tr><td>4 bedrooms</td><td>$175</td><td>$175 + $50 pet cleaning</td></tr><tr><td>5+ bedrooms</td><td>$200</td><td>$200 + $50 pet cleaning</td></tr>
<tr><td>UM 237, UM 301, UM 303</td><td>$250</td><td>$250 + $50</td></tr><tr><td>UM 3013</td><td>$300</td><td>$300 + $50</td></tr></table>
<ul><li>Pet fee paid but <b>no pet form</b>: send <b>Pet Addendum – Airbnb Guest</b>; it must be completed and signed.</li>
<li>Pet form filled out but <b>no pet fee</b>: tell the guest there's a fee for the pet and request it through Airbnb.</li>
<li><b>Second dog</b>: after the Second Pet Addendum is signed, ONE Airbnb change request for the pet fee again + half the pet cleaning fee (2 BR: $125 total; 3 BR: $200 total).</li></ul>
<h3 style="margin:12px 0 6px">Vrbo, direct and other sites</h3>
<p>The reservation shows a <b>$1 Pet Hosting Fee</b> as a flag. Once the pet is approved, change it to the real amount; no pet = remove the $1 fee.</p>
<table class="petref"><tr><th>Fee</th><th>1st dog</th><th>2nd dog (if approved)</th></tr>
<tr><td>Pet hosting, nightly stays</td><td>$25 a night, $100 min, $350 max</td><td>Same, per dog</td></tr>
<tr><td>Pet hosting, 30+ nights</td><td>$450 a month</td><td>$200 a month</td></tr>
<tr><td>Pet cleaning</td><td>$50 (2 BR and under) · $100 (3 BR+)</td><td>+$25 (total $75) · +$50 (total $150)</td></tr></table>
<h3 style="margin:12px 0 6px">Owner guests</h3>
<p>Pet cleaning fee only ($50 / $100), with the homeowner's approval. No nightly pet fee.</p>
<h3 style="margin:12px 0 6px">Which pet form to send</h3>
<p>Sent by hand from the reservation (Documents button). One dog per form; for a second dog, send it again. The guest types <b>First Dog</b> (charge the pet fee), <b>Second Dog</b> (by approval: pet fee again + half the pet cleaning fee) or <b>Update</b> (missing info for a dog already on the stay: no fee).</p>
<table class="petref"><tr><th>Guest</th><th>Form</th></tr><tr><td>Airbnb guest</td><td>Pet Addendum – Airbnb Guest</td></tr>
<tr><td>Vrbo, direct, other sites</td><td>Pet Addendum – Guest (Non-Airbnb)</td></tr><tr><td>Owner guest</td><td>Owner Guest Pet Addendum</td></tr>
<tr><td>Service animal</td><td>Service Animal Addendum</td></tr></table>
<p class="muted" style="font-size:12.5px;margin-top:10px">From Kim's "Pet Pricing Reference - Team" (updated Nov 14, 2026). Questions → Kim.</p>`;
function petInfo(){
  let p = document.getElementById("petpop"); if(p) p.remove();
  p = document.createElement("div"); p.id = "petpop"; p.className = "rpop"; p.style.zIndex = 70;
  p.innerHTML = `<div class="rpbox" style="max-width:760px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><h2 style="margin:0;flex:1">🐾 Pet information</h2><button class="btn small" data-petx="1">✕ Close</button></div>${PET_REF}</div>`;
  const close = () => { p.remove(); document.removeEventListener("keydown", esc2, true); };
  const esc2 = e => { if(e.key === "Escape"){ e.stopPropagation(); close(); } };
  p.addEventListener("click", e => { if(e.target === p || e.target.closest("[data-petx]")) close(); });
  document.addEventListener("keydown", esc2, true);
  document.body.appendChild(p);
}
// Pet answers at the top of the Pets section (every check list)
function petBox(s){
  const pets = (s.occ && s.occ.pets) || 0, h = s.unitPets === true ? `<b style="color:var(--green,#2f7d32)">Yes, pet-friendly</b>` : s.unitPets === false ? `<b style="color:var(--red,#b3261e)">No, not pet-friendly</b>` : `<b>Not known</b> (check the home in Track)`;
  const g = pets ? `<b>${pets} pet${pets > 1 ? "s" : ""}</b> on the stay in Track` : tag(s, /^no pets$/i) ? `<b>No pet</b> ("No Pets" tag)` : `<b>No pet in Track</b> (confirm with the guest)`;
  const next = s.unitPets === false ? (pets ? "Tell the homeowner first: the dog can only come with the owner's OK." : "Confirm the guest isn't bringing a pet. If they want to, the homeowner must approve; tell the owner before anything else. Then done.")
    : !pets ? "If the guest isn't bringing a pet, you're done here" + (["vrbo", "ws"].includes(s.chan) ? " (and remove Track's $1 Pet Hosting Fee if it's on the stay)." : ".")
    : s.chan === "abnb" ? "Check the Airbnb \"Pet Fee\" line and that the Airbnb pet form is completely filled out. Pet cleaning is in the Airbnb cleaning fee."
    : s.chan === "oguest" ? "Homeowner approves the pet; send the Owner Guest Pet Addendum; pet cleaning fee only ($50 / $100)."
    : "Send the pet form, then change the $1 Pet Hosting Fee to the real amount and add the pet cleaning fee.";
  if(s.svc) return `<div class="rmoney" style="display:block;margin:6px 0"><div>This home: ${h} · Guest: <b>🦮 ${s.svcPets} service animal${s.svcPets > 1 ? "s" : ""}</b> (no pet fee, allowed at any home)</div><div class="muted" style="margin-top:3px">“${esc(s.svc.note || "")}” · ${esc(s.svc.by_name || "")} · ${esc(when(s.svc.at))}. Send the Service Animal Addendum. <button type="button" class="btn small ghost" data-svc="off" style="min-height:26px;padding:0 8px;font-size:12px">Not a service animal</button> <button type="button" class="btn small" data-petinfo="1" style="min-height:26px;padding:0 8px;font-size:12px">🐾 Pet information</button></div></div>`;
  return `<div class="rmoney" style="display:block;margin:6px 0"><div>This home: ${h} · Guest: ${g}</div><div class="muted" style="margin-top:3px">${esc(next)} <button type="button" class="btn small" data-petinfo="1" style="min-height:26px;padding:0 8px;font-size:12px">🐾 Pet information</button> <button type="button" class="btn small ghost" data-svc="on" title="Service animals: no pet fee, allowed at any home. Emotional support animals are pets." style="min-height:26px;padding:0 8px;font-size:12px">🦮 It's a service animal</button></div></div>`;
}
// Pet cleaning by home size (Janae, Pyper 2026-11-06): $50 studio / 1 / 2 BR, $100 3 BR and up; $150 was never used
function petClean(s){
  const f = ((s.td && s.td.fees) || []).filter(x => /pet cleaning/i.test(x.n) && x.v != null);
  if(!f.length || s.beds == null) return null;
  const v = f.reduce((a, x) => a + x.v, 0), want = s.beds <= 2 ? 50 : 100;
  return Math.abs(v - want) > 0.5 ? { v, want } : null;
}
const TD_RULES = {
  td_pet_tag:    s => tag(s, PETS),
  td_svc_doc:    s => doc(s, /service animal/i, true),
  td_pet_owner:  s => tag(s, PETS) && fee(s, /pet/i),
  td_pet_gp:     s => tag(s, PETS) && fee(s, /pet/i, false),
  td_pet_clean:  s => fee(s, /pet cleaning/i),
  td_pet_flag_gone: s => !fee(s, PET_FEE_RE),
  td_pet_fee:    s => s.chan === "abnb" ? fee(s, PET_FEE_RE) : petFee(s).ok,   // Airbnb: name only until Kim's Nov 20 flat fee
  td_30:         s => tag(s, /over 30 nights/i),
  td_pcwg:       s => tag(s, /pc\/wg confirmed/i),
  td_contact_tag: s => tag(s, /contact info added/i),
  td_ticket:     s => !!(s.td.notes && s.td.notes.ticket),
  td_og_tag:     s => tag(s, /^owner guest$/i),
  td_door:       s => s.td.door === true,
  td_card:       s => s.td.card === true,
  td_fees:       s => fee(s, /clean/i, false) && fee(s, /damage waiver/i) && fee(s, /admin|guest services/i)   // Admin fee renamed "Guest Services Fee" (Kim 2026-10-30)
                   && (s.chan !== "ws" || fee(s, /commission recovery/i)),   // Whimstay 8.7% / Hopper 14+2+1 ("<Site> Commission Recovery Fee" in Track, 2026-11-06)
  td_gp_cl:      s => fee(s, /clean\/laundry\)?\s*gp|owner guest.*clean/i, false),   // "Owner Guest (Clean/Laundry) GP" (Track 2026-11-02)
  td_dw:         s => hasDW(s),
  td_nofee_ok:   s => OG_DI.test(s.type || "") ? hasDW(s) : !hasDW(s),
  td_og_conf:    s => doc(s, /rental confirmation/i) || trkHit(s, OG_AGREE.concat(OG_RESEND)),   // e-sign subject "Park City Rental Confirmation-Action Required" (docs 25 / 62)
  td_gp_not:     s => !fee(s, OWNER_CL, true),
  td_owner_cl:   s => fee(s, OWNER_CL, true),
  td_no_dw:      s => !hasDW(s),
  td_pet_doc:    s => doc(s, /pet/i),
  td_pet_doc_ok: s => doc(s, /pet/i, true),
  td_addendum:   s => doc(s, /change addendum/i),
  td_card_auth:  s => doc(s, /credit card authorization|secondary guest/i),
  td_paid_some:  s => (s.paid || 0) > 0,
  // round 2 (2026-10-28): Track contact yes/no, notes, 30+ night fees, Advantage Dropbox file
  td_contact_ep:   s => !!(s.td.contact && s.td.contact.email && s.td.contact.phone),
  td_contact_addr: s => !!(s.td.contact && s.td.contact.address && s.td.contact.email),
  td_notes:        s => !!(s.td.notes && s.td.notes.n > 0),
  td_dates:        s => !!(s.arrive && s.depart && s.nights > 0),   // owner stays: the dates come from Track itself (walkthrough OS 6; Brandon 2026-11-06 "this should be done automatically")
  td_no_beyond:    s => !fee(s, /beyond/i),
  td_ext_clean:    s => fee(s, /extended stay cleaning/i),
  td_adv:          s => s.td.advantage === true,
  // round 3 (2026-10-29): travel agent id, folio payments/refunds (counts + dates only), extra guests named in the notes
  td_ta:           s => s.chan === "abnb" ? s.td.taId === 210 : s.td.taId != null && ![209, 210].includes(s.td.taId),   // 210 AIRBNB, 209 VRBO in Track
  td_earn:         s => !!(s.td.tx && s.td.tx.comm > 0),
  // refunded = a credit memo (Track's Refund Transaction), or nothing was ever collected; a voided payment alone does NOT count
  td_refund:       s => s.status === "Cancelled" && !!s.td.tx && (s.td.tx.credit > 0 || (s.td.tx.pay === 0 && s.td.tx.void === 0)),
  td_ext_paid:     s => !!(s.list && s.list.extAt && s.td.tx) && doc(s, /change addendum/i, true) && (s.td.tx.payDates || []).some(d => d >= s.list.extAt.slice(0, 10)),
  // round 4 (2026-10-30): contact needs a phone too; door code kind (never the code); signed change addendum
  td_contact_all:  s => !!(s.td.contact && s.td.contact.address && s.td.contact.email && s.td.contact.phone),
  td_door_keycard: s => s.td.doorKind === "keycard",
  td_door_meet:    s => s.td.doorKind === "meet",
  td_addendum_ok:  s => doc(s, /change addendum/i, true),
  // Freshdesk (fd_confirm.py): Prospector's "Unit Access Authorization Form Result" reply; Westgate's form receipt (+ pet line)
  // Track folio events (comm.guest-message): nothing from the guest, or our reply came after their last message
  td_msgs_ok:      s => !!(s.td.msgs && (!s.td.msgs.lastIn || (s.td.msgs.lastOut && s.td.msgs.lastOut > s.td.msgs.lastIn))),
  td_pl_conf:      s => !!(s.td.fdc && s.td.fdc.pl),
  td_pl_noted:     s => !!(s.td.fdc && s.td.fdc.pl && s.td.notes && s.td.notes.ticket),
  td_wg_sent:      s => !!(s.td.fdc && s.td.fdc.wg),
  td_wg_pet:       s => !!(s.td.fdc && s.td.fdc.wg && s.td.fdc.wg.pet),
  td_extra_notes:  s => !!(s.td.notes && s.td.notes.extra && s.td.notes.extra[0] >= s.td.notes.extra[1]),
  // 2026-11-03: Track's own automations that fired on this stay (folio events stamp the automation number; track_res_details.py)
  trk_35:          s => trkHit(s, OG_35),   // Owner guest 35-day reminder: agreement missing (179, 183, 187 since 2026-12-27; 71 + 72 before)
  td_premgmt:      s => tag(s, /^pre-?mgmt booking$/i),   // Track tag 245 (Kim 2026-12-27)
  trk_adv:         s => trkHit(s, [99]),       // 30+ Day Reservations to Advantage Mgmt. (RentalManager@amres.co + hello@)
};
/* ---------- Track automations (Track ▸ Automation jobs + triggers, read 2026-11-03 in Brandon's Chrome; numbers are Track's own).
   Shown with Track's logo: purple = Track's automation happened on this stay (with when), grey = it hasn't (yet).
   The hub sends none of these; it only shows what Track did. Review requests left out until Reviews is finished (Brandon). */
const trkSeen = (s, ids) => { const a = (s.td && s.td.auto) || {}; return ids.map(i => a[String(i)]).filter(Boolean).sort()[0] || null; };
const trkHit = (s, ids) => !!trkSeen(s, ids);
const GUEST = ["abnb", "vrbo", "ws"];
const FINAL_IDS = [142, 143, 144, 145, 146, 147], OG_AGREE = [213, 214, 215, 216], OG_RESEND = Array.from({ length:16 }, (_, i) => 217 + i), OG_35 = [179, 183, 187, 71, 72], OG_LAST = [180, 184, 188];
const CONTRACT_IDS = [35, 36, 38, 39, 40, 41, 42, 43, 44, 45, 74, 75, 76, 77, 78, 79, 82, 83, 84, 85, 86];
// "Not sent · … now" = Track never sent it and the thing it asks for is done now (no reason left to send it)
const docsIn = s => s.agreement === "received" && (s.chan !== "abnb" && s.chan !== "vrbo" && s.chan !== "ws" || autoOk(s, "ah_verified"));
const NN = "Not sent · documents are in now";
/* Kim 2026-12-27: Track's new guest messages (numbers from Kim). 71 + 72 are turned off in Track; 72 stays here so older stays keep their tick. */
const TRK = [
  { l:"Rental agreement sent", ids:CONTRACT_IDS, on:s => GUEST.includes(s.chan), skip:s => !trkHit(s, CONTRACT_IDS) && ["sent", "received"].includes(s.agreement) ? "Sent another way (by hand or the channel)" : null },
  { l:"Contract / ID reminder · 6 hours", ids:[55, 56, 130, 131, 132, 133], on:s => GUEST.includes(s.chan), why:"only if the contract or ID is still missing", skip:s => docsIn(s) && NN },
  { l:"Contract / ID reminder · 24 hours", ids:[58, 59, 134, 135, 136, 137], on:s => GUEST.includes(s.chan), why:"only if still missing", skip:s => docsIn(s) && NN },
  { l:"Contract / ID reminder · 48 hours", ids:[62, 63, 138, 139, 140, 141], on:s => GUEST.includes(s.chan), why:"only if still missing", skip:s => docsIn(s) && NN },
  { l:"Day 4 FINAL NOTICE to the guest", ids:FINAL_IDS, on:s => GUEST.includes(s.chan), why:"only if the contract or ID is still missing", skip:s => docsIn(s) && NN },
  { l:"Owner guest rental agreement sent at booking", ids:OG_AGREE, on:s => s.chan === "oguest" && !OG_RENT.test(s.type || ""), skip:s => !trkHit(s, OG_AGREE) && ["sent", "received"].includes(s.agreement) ? "Sent another way (by hand)" : null },
  { l:"New agreement sent (the first one expired unsigned)", ids:OG_RESEND, on:s => s.chan === "oguest", why:"only if it expired unsigned", skip:s => docsIn(s) && "Not needed · agreement is back" },
  { l:"Contract reminder · 24 hours", ids:[57], on:s => s.chan === "oguest", why:"only if the agreement is still out", skip:s => docsIn(s) && "Not sent · agreement is back now" },
  { l:"Contract reminder · 72 hours", ids:[60], on:s => s.chan === "oguest", why:"only if still out", skip:s => docsIn(s) && "Not sent · agreement is back now" },
  { l:"35-day agreement reminder", ids:OG_35, on:s => s.chan === "oguest", why:"only if the agreement is still out", skip:s => docsIn(s) && "Not sent · agreement is back now" },
  { l:"35-day payment reminder to guest + owner", ids:[71], on:s => s.chan === "oguest" && trkHit(s, [71]) },   // turned off in Track 2026-12 (Kim); older stays only
  { l:"Day 4 last-chance message (booked late)", ids:OG_LAST, on:s => s.chan === "oguest", why:"only for stays booked late with the agreement still out", skip:s => docsIn(s) && "Not sent · agreement is back now" },
  { l:"Office told: owner guest agreement or payment not in", ids:[73], on:s => s.chan === "oguest", why:"only if missing", skip:s => docsIn(s) && (s.balance || 0) <= 1 && "Not sent · agreement + payment are in now" },
  { l:"Office told: e-sign document signed", ids:[10], on:s => GUEST.includes(s.chan) || s.chan === "oguest" },
  { l:"“Documents received” email to the guest", ids:[54, 148], on:s => GUEST.includes(s.chan), why:"when the documents come in 4+ days before arrival" },
  { l:"Office told: day 4, documents still missing", ids:[91], on:s => GUEST.includes(s.chan), why:"only if missing", skip:s => docsIn(s) && NN },
  { l:"Office told: day 7, documents still missing", ids:[90], on:s => GUEST.includes(s.chan), why:"only if missing", skip:s => docsIn(s) && NN },
  { l:"Check-in info (78 hours before, or when documents come in inside 4 days)", ids:[9, 26, 48, 93, 61, 64, 65, 66, 87, 88, 89], on:s => GUEST.includes(s.chan) || s.chan === "oguest", why:"once the agreement is back and it's paid" },
  { l:"Door code text (24 hours before)", ids:[49, 50], on:s => GUEST.includes(s.chan) },
  { l:"First impressions email (day after check-in)", ids:[67], on:s => GUEST.includes(s.chan) },
  { l:"Departure email (18 hours before check-out)", ids:[68, 69, 70], on:s => GUEST.includes(s.chan) },
  { l:"Advantage Mgmt. told (30+ nights)", ids:[99], on:s => (s.nights || 0) >= 30 && s.chan !== "owner", why:"once the agreement is back and the ID is verified" },
];
const TRK_STEP = { i_contract:CONTRACT_IDS, g_35:OG_35, oc_doc_g:OG_AGREE.concat(OG_RESEND), gp_doc:OG_AGREE.concat(OG_RESEND), t_email:[99] };   // check list steps Track's automations do
const trkLogo = (on, title) => `<span class="trk ${on ? "on" : ""}" title="${esc(title || "")}"><svg viewBox="0 0 500 354.4" aria-hidden="true"><path fill="currentColor" transform="translate(-303 2197)" d="M674.3-2197h-248c-68.5,0.4-123.7,56.2-123.3,124.7c0.4,67.9,55.4,122.9,123.3,123.3h85.8v-62h-85.8c-32.7,0-57.2-29.6-57.2-62c-0.7-30.9,23.8-56.5,54.7-57.2c0.8,0,1.6,0,2.5,0h248c30.9-0.7,56.6,23.9,57.2,54.8c0,0.8,0,1.6,0,2.4c0,32.4-24.5,62-57.2,62h-85.8v157.4l52.5-95.4h33.4c69.6,0,128.8-55.1,128.8-124C803-2141.9,743.9-2197,674.3-2197z"/><path fill="currentColor" opacity=".75" d="M284.9,354.4V185.5h92.8L284.9,354.4z"/></svg></span>`;
function trkSection(s, og){
  if(!s.td || !s.td.auto) return "";
  const rows = TRK.filter(r => r.on(s));
  if(!rows.length) return "";
  const got = rows.filter(r => trkHit(s, r.ids)).length;
  return `<details class="rgrp racc" data-g="Track automations" ${og === "*" || og === "Track automations" ? "open" : ""}><summary><h3>${trkLogo(got > 0, "Track automations")} Track automations <span class="muted" style="font-weight:600">${got} of ${rows.length} happened</span></h3></summary>
    ${rows.map(r => { const at = trkSeen(s, r.ids), sk = !at && r.skip && r.skip(s);
      return `<div class="rstep trkrow ${at ? "on" : ""}">${trkLogo(!!at, at ? "Track did this" : sk || "Not yet")}<span class="l">${esc(r.l)}${!at && !sk && r.why ? ` <span class="muted" style="font-size:12.5px">(${esc(r.why)})</span>` : ""}</span>
        <span class="who">${at ? "Track · " + esc(when(at)) : sk ? esc(sk) : "Not yet"}</span></div>`; }).join("")}</details>`;
}
const addDay =(d, n) => { const x = new Date(d + "T12:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const bwHas = (s, dp, re, from, to, who) => (s.bw || []).some(t => t.dp === dp && t.sd >= from && t.sd <= to && re.test(t.n) && (!who || (t.who || []).some(w => who.test(w))));
const bwClean = s => bwHas(s, "housekeeping", /^(?!.*(assessment|spring)).*(clean)/i, s.depart, s.depart);
const bwInOut = s => bwHas(s, "inspection", /check-?in/i, s.arrive, s.arrive) && bwHas(s, "inspection", /check-?out/i, s.depart, s.depart);
// Only trust "no clean left" when this home was in the Breezeway pull (it has a Breezeway id and the stay is in the window)
const bwKnown = s => !!B.bwUpdated && !(B.bwMissing || []).includes(s.unit) && s.depart >= addDay(B.today, -7) && s.arrive <= addDay(B.today, 75);
const AUTO_SRC = { brevo_ok:"Brevo", hk_after_cancel:"Slack", hk_after_extend:"Slack", hk_any:"Slack", ah_verified:"Autohost", ah_portal:"Autohost", bw_pre_out:"Breezeway", bw_owner_next_chris:"Breezeway", bw_in_out:"Breezeway", bw_wp_lindsay:"Breezeway", td_msgs_ok:"Track messages", trk_35:"Track automation", trk_adv:"Track automation", td_pl_conf:"Freshdesk", td_pl_noted:"Freshdesk", td_wg_sent:"Freshdesk", td_wg_pet:"Freshdesk", bw_og:"Breezeway", bw_wg:"Breezeway", bw_no_clean:"Breezeway" };
const PEEK = {};
async function peekTrack(v, s){
  const need = (s.steps || []).some(t => (t.key === "i_campaign" || t.key === "i_agent") && !t.done), p = PEEK[s.res];
  if(!need || (p && Date.now() - p.at < 300000)) return;
  PEEK[s.res] = Object.assign({}, p || {}, { at:Date.now() });
  try {
    const r = await sb.functions.invoke("res-peek", { body:{ res:s.res } }), d = r.data || {};
    if(r.error || !d.ok) return;
    PEEK[s.res] = { at:Date.now(), campaign:d.campaign || "", agent:d.agent || "" };
    if((d.campaign && d.campaign !== s.campaign) || (d.agent && d.agent !== s.agent)){ prep(s); if(document.body.contains(v)) card(v, s.res); }
  } catch(_){ }
}
function prep(s){
  { const sv = B.svc && B.svc[String(s.res)]; if(!s._occ0) s._occ0 = s.occ || {};
    if(sv){ s.svc = sv; s.svcPets = sv.count_ || s._occ0.pets || 1; s.occ = Object.assign({}, s._occ0, { pets:0 }); } else { s.svc = null; s.svcPets = 0; s.occ = s._occ0; } }
  { const pk = PEEK[s.res]; if(pk){ if(pk.campaign) s.campaign = pk.campaign; if(pk.agent) s.agent = pk.agent; } }
  const c = conds(s), ticks = s.ticks || {};
  s.rules = B.rules.filter(r => { const p = r.unit.toUpperCase(), u = (s.unit || "").toUpperCase(); return p.endsWith(" %") ? u.startsWith(p.slice(0, -1)) : u === p; });
  s.area = area(s.unit);
  const uk = String(s.unit || "").replace(/^(L-|2H-)/i, "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  s.heads = (B.alerts || []).filter(a => a.key === uk);
  s.steps = B.steps.filter(t => t.chans.includes(s.chan) && t.cond.every(k => c[k]))
    .map(t => { const k = ticks[t.key], au = t.auto && autoOk(s, t.auto), gf = !au && !k && GRANDFATHER[t.key] && (s.bookedAt || "") < (GF_DAYS[t.key] || GF_DAY) && GRANDFATHER[t.key](s, ticks);
      return { ...t, autoKey:t.auto, tick:k, auto:au ? (AUTO_SRC[t.auto] || "Track") : gf ? "Earlier rule" : null, done:k ? k.d : !!(au || gf) }; });
  const req = s.steps.filter(t => !t.opt);
  s.need = req.length; s.got = req.filter(t => t.done).length;
  // a stay the Track details job hasn't read yet (120+ days out) isn't held up by "Door code": nobody has looked yet
  s.blockers = [...new Set(req.filter(t => !t.done && t.blocker && !(t.key === "dc_set" && !s.td)).map(t => t.blocker))];
  // "Managers needed" in Held up by (Brandon 2026-11-06): a manager-only step still open, or someone asked a manager and it isn't answered
  if(req.some(t => t.mgr && !t.done) || (B.asks || []).some(a => a.res === s.res && a.status === "open")) s.blockers.push("Managers needed");
  const today = B.today;
  s.next = req.filter(t => !t.done).slice(0, 2).map(t => t.label);   // hand-off "next up" (Q8: what needs to be done next)
  s.alerts2 = []; s.dayFlag = 0;
  const live = s.status !== "Cancelled" && s.arrive >= today && !(s.list && s.list.stage === "closed");
  // Guests (not owners / owner guests): contract + ID + payment are due within 24 hours (house rules). Day 4 = notice, day 7 = act today (Kim 2026-11-02, Q10)
  if(live && ["abnb", "vrbo", "ws"].includes(s.chan) && s.bookedAt){
    const miss = [s.agreement !== "received" && "signed contract", !autoOk(s, "ah_verified") && "ID verification", s.chan !== "abnb" && !(s.paid > 0) && (s.balance || 0) > 0 && "payment"].filter(Boolean);
    const d = daysTo(String(s.bookedAt).slice(0, 10), today) + 1;   // booking day = day 1
    if(miss.length && d >= 4){
      s.dayFlag = d >= 7 ? 7 : 4; s.blockers.push(d >= 7 ? "Day 7: act today" : "Day 4: missing documents");
      // Kim 2026-12-27: Track sends the FINAL NOTICE by itself on day 4, so one sent by hand on day 7 is the second
      const fin = trkSeen(s, FINAL_IDS), was = addDay(String(s.bookedAt).slice(0, 10), 3) < "2026-12-27";   // its day 4 came before Track did this by itself
      s.alerts2.push({ lvl:d >= 7 ? "stop" : "warn", t:d >= 7
        ? `Day ${d} without the ${miss.join(", ")}. Act today: call the guest. ${fin ? `Track already sent the first FINAL NOTICE (${when(fin)}), so if you send "FINAL NOTICE to Complete Reservation Requirements" now, it's the second one` : was ? `Send "FINAL NOTICE to Complete Reservation Requirements" (Track didn't send one by itself yet when this stay was on day 4)` : `Track sends the first FINAL NOTICE by itself on day 4, but the hub doesn't see it on this stay. Check in Track: if it went, one you send now is the second`}. Give a deadline, then cancel${s.chan === "abnb" ? " (Airbnb: call Airbnb, we can't cancel it ourselves; our house rules say 24 hours)" : ""}. A manager handles this one.`
        : `Day ${d}: still no ${miss.join(", ")}. ${fin ? `Track sent the FINAL NOTICE (${when(fin)}).` : "Track sends the FINAL NOTICE by itself on day 4; the hub doesn't see it yet, so check in Track that it went out."} Check for a pet addendum, call the guest, and add a note.` }); }
  }
  // VRBO / direct walkthrough 2026-11-03: the contract sometimes doesn't send by itself (mostly direct bookings); pet fee left at $1
  if(live && ["vrbo", "ws"].includes(s.chan)){
    if(s.agreement === "not-sent" && s.bookedAt && String(s.bookedAt).slice(0, 10) < today){ s.blockers.push("Contract not sent");
      s.alerts2.push({ lvl:"stop", t:`Track hasn't sent the contract (booked ${day(String(s.bookedAt).slice(0, 10))}). Send it by hand from Track's e-Sign tab.` }); }
    const pf = (s.occ && s.occ.pets) ? petFee(s) : null;
    if(pf && pf.ph){ s.blockers.push("Pet fee still $1");
      s.alerts2.push({ lvl:"stop", t:`Pet fee is still Track's $1 placeholder (${money(pf.v)}). ${pf.want != null ? `Set it to ${money(pf.want)}: ${pf.pets} pet${pf.pets > 1 ? "s" : ""} × ${money(pf.per)} ($25 a night per pet, $100–$350 per pet).` : "Monthly stay: $450 a month for the first pet + $200 a month for a second."} Then add the pet cleaning fee.` }); }
    else if(pf && pf.off) s.alerts2.push({ lvl:"warn", t:`Pet fee is ${money(pf.v)}; the rule gives ${money(pf.want)} (${pf.pets} pet${pf.pets > 1 ? "s" : ""} × ${money(pf.per)}: $25 a night per pet, $100–$350 per pet). Check it.` });
  }
  if(live && ["abnb", "vrbo", "ws"].includes(s.chan) && (s.occ && s.occ.pets)){
    const pc = petClean(s);
    if(pc) s.alerts2.push({ lvl:"warn", t:`Pet cleaning fee is ${money(pc.v)}; for a ${s.beds}-bedroom home it's ${money(pc.want)} ($50 studio–2 BR, $100 for 3 BR and up).` });
    if(s.occ.pets >= 2) s.alerts2.push({ lvl:"warn", t:"2 dogs: one dog is standard. A second dog needs a manager's OK in writing first and the pet form again (\"Second Dog\"); then the pet fee again + half the pet cleaning fee ($25 for 2 BR and under, $50 for 3+)." });
    if(s.unitPets === false) { s.blockers.push("Pet at a no-pet home");
      s.alerts2.push({ lvl:"stop", t:"This home isn't pet-friendly in Track, but the stay has a pet. Tell the homeowner before anything else: the dog can only come if the owner approves." }); }
    if(/^BHV /i.test(s.unit || "") && (s.nights || 0) < 30) s.alerts2.push({ lvl:"stop", t:"Bear Hollow Village: dogs only on stays of 30 nights or more (HOA rule). Emotional support animals are the exception." });
    if(s.chan === "abnb"){ const ap = abbPetFee(s), got = ((s.td && s.td.fees) || []).filter(f => PET_FEE_RE.test(f.n) && f.v != null).reduce((a, f) => a + f.v, 0);
      if(ap && got > 0 && Math.abs(got - ap * Math.min(s.occ.pets, 2)) > 0.5 && Math.abs(got - ap) > 0.5) s.alerts2.push({ lvl:"warn", t:`Airbnb pet fee is ${money(got)}; for this home it's ${money(ap)} a dog (1–2 BR $100, 3 BR $150, 4 BR $175, 5+ BR $200, UM 237/301/303 $250, UM 3013 $300). Check it.` }); }
  }
  // Whimstay / Hopper pay us through the reservation, so Track shows $0 owed (Janae 2026-11-06): a balance means something's off
  if(s.chan === "ws" && s.status !== "Cancelled" && Math.abs(s.balance || 0) > 1) s.alerts2.push({ lvl:"warn", t:`Whimstay / Hopper stays should show $0 in Track (the site pays us after check-in). This one shows ${money(s.balance)}: check the folio.` });
  // Owner guests: agreement + payment due now; 35-day reminder (Track sends it); 30 days = change it to an Owner Stay (Kim 2026-11-02, OG 23)
  if(live && s.chan === "oguest"){
    // Kim 2026-12-27: Owner Stay at 30 days only when the agreement isn't signed; signed but not paid 7 days out = Owner Pays Fees, owner billed the cleaning fee only.
    // Pre-Mgmt Booking guests paid somewhere else: never ask them for payment
    const d = daysTo(today, s.arrive), ty = s.type || "", signed = s.agreement === "received", pre = tdOk(s, "td_premgmt"),
      unpaid = !pre && !autoOk(s, "pay_due"), noInfo = !tdOk(s, "td_contact_ep") && "guest email + phone (ask the owner)",
      miss = [!signed && "signed agreement", unpaid && `payment (${money(payDue(s))} due now)`, noInfo].filter(Boolean);
    if(!signed && d <= 35) s.alerts2.push({ lvl:d <= 30 ? "stop" : "warn", t:d <= 30
      ? `${d} days out, still missing: ${miss.join(", ")}. The agreement isn't signed: change it to an Owner Stay and send "Res Changed From OG to Owner" (the owner stays liable; the guest gets no check-in info).`
      : `${d} days out, still missing: ${miss.join(", ")}. Track's 35-day reminder goes out for the agreement; no check-in info until it's signed.` });
    else if(signed && conds(s).og7) s.alerts2.push({ lvl:"stop", t:`${d} days out, signed but not paid (${money(payDue(s))} due). Change it to Owner Pays Fees and bill the owner the cleaning fee only.` });
    else if(signed && miss.length && d <= 35) s.alerts2.push({ lvl:"warn", t:`${d} days out, still missing: ${miss.join(", ")}. The agreement is signed, so it stays an owner guest.${unpaid ? " Not paid by 7 days before check-in: change it to Owner Pays Fees." : ""}` });
    if(hasDW(s) && OWNER_NAMED.test(ty)) s.alerts2.push({ lvl:"stop", t:`Safely won't insure this stay: it has damage insurance but the type "${ty}" starts with "Owner". Change it to "O-Guest Owner Pays-Add DI" (free stay) or "O-Guest (Guest pays RENT/TAXES/FEES)" (discounted rent).` });
    else if(/guest pays/i.test(ty) && !hasDW(s)) s.alerts2.push({ lvl:"warn", t:"Guest pays fees: add damage insurance, and use an O-Guest type so Safely covers it." });
    if(OG_DI.test(ty) && !hasDW(s)) s.alerts2.push({ lvl:"warn", t:`Type is "${ty}" but there's no damage insurance fee yet.` });
    if(s.rent != null && OG_RENT.test(ty) && !(s.rent > 0)) s.alerts2.push({ lvl:"warn", t:"Guest pays RENT type with $0 rent: a free stay with DI should be \"O-Guest Owner Pays-Add DI\"." });
    if(s.rent != null && OG_DI.test(ty) && s.rent > 0) s.alerts2.push({ lvl:"warn", t:"Owner Pays-Add DI with rent on it: a discounted rate should be \"O-Guest (Guest pays RENT/TAXES/FEES)\"." });
  }
  s.stage = (s.list && s.list.stage) || (s.status === "Cancelled" ? "cancelling" : s.depart < today ? (s.chan === "owner" ? "owner_done" : "checkout") : "in_progress");
  // Kim 2026-11-02: Checkout only once nothing is owed, so a payment can't be missed. Still owed before check-out = Waiting on payment
  // (Track takes the later payments from the card); declined payment or no card for it = back to In progress.
  s.stageSet = s.stage; s.payWhy = ""; s.payFlag = "";
  s.waiting = (s.list && s.list.waiting) || [];
  if(s.waiting.includes("CC Holder") && doc(s, /credit card authorization|secondary guest/i, true)) s.waiting = s.waiting.filter(w => w !== "CC Holder");
  // Janae, Pyper, Kim 2026-11-03: tabs move by themselves. Steps done + nothing held = Waiting on payment while anything is owed, else Checkout
  // (Checkout = paid in full, the next step; stays there after the guest leaves). A declined payment / no card stays in Waiting on payment with an alert.
  // A stage a PERSON picked (not the Asana import) sticks until a step is ticked after they picked it. Cancelled stays leave In progress / Checkout.
  // Q4 (same day): ANY balance, owed or credit, even cents and even after check-out (Vrbo commission pennies show up after the stay) = Waiting on payment.
  // Full payment is due 14 days before arrival, so a balance inside 14 days or after the stay, or a credit, is flagged. Cancelled = Cancellations tab.
  const bal = s.balance || 0, owed = Math.abs(bal) > 0.005 && s.status !== "Cancelled", fp = owed && B.failed && B.failed[String(s.res)];
  if(fp) s.payFlag = s.payWhy = fp.what || "Track declined a payment in the last few days.";
  else if(owed && bal < 0) s.payFlag = s.payWhy = `Credit of ${money(-bal)} on the folio: refund it or fix the folio.`;
  else if(owed && s.depart < today) s.payFlag = s.payWhy = "Checked out with a balance and no payment coming (Vrbo commission pennies show up like this).";
  else if(owed && s.td && s.td.card === false) s.payFlag = s.payWhy = "No card on file in Track for the payments still due.";
  else if(owed && daysTo(today, s.arrive) <= 14 && !(s.nights >= 30)) s.payFlag = s.payWhy = "Full payment was due 14 days before arrival. Check the payment schedule in Track.";
  if(s.stage === "closed" && owed) s.stage = "checkout";
  s.okd = []; okHolds(s);
  const L = s.list || {}, byPerson = L.stage && L.by && L.by !== "Asana import",
    tickedSince = byPerson && L.at && Object.values(ticks).some(k => k && k.at && k.at > L.at),
    ready = s.got >= s.need && !s.blockers.length && !s.waiting.length;
  if(s.status === "Cancelled" && (s.stage === "in_progress" || s.stage === "checkout")) s.stage = "cancelling";
  else if(s.stage === "in_progress" && ready && s.chan !== "owner" && (!byPerson || tickedSince)) s.stage = "checkout";
  else if(s.stage === "in_progress" && ready && s.chan === "owner" && (!byPerson || tickedSince)) s.stage = "owner_done";   // Brandon 2026-11-06
  if(s.stage === "checkout" && owed) s.stage = "waiting_pay";
  if(s.stage === "waiting_pay" && s.payFlag) s.blockers.push(fp ? "Payment declined" : /No card/.test(s.payFlag) ? "No card on file for the next payment" : "Balance off");
  // Brandon 2026-11-10: Airbnb pays about a day after check-in. Checked-in Airbnb stays (last 90 days) wait in "Waiting on Airbnb payout" until the
  // payout in Airbnb's transaction file matches Track's You Earn within $1 (res_abb_match.py, which then adds the Pmt Rec tag in Track).
  s.abb = B.abb && B.abb.rows ? B.abb.rows[String(s.res)] || null : null;
  if(B.abb && s.chan === "abnb" && s.status !== "Cancelled" && s.arrive <= today && s.arrive >= addDay(today, -90)
     && ["checkout", "waiting_pay", "closed"].includes(s.stage) && !(s.abb && s.abb.status === "ok")
     && !ovr(s, "Airbnb payout doesn't match") && !ovr(s, "No Airbnb payment in Track")){
    s.stage = "abb_pay";
    if(s.abb && s.abb.status === "off") s.blockers.push("Airbnb payout doesn't match");
    else if(s.abb && s.abb.status === "no_earn") s.blockers.push("No Airbnb payment in Track"); }
  okHolds(s);
  s.state = s.stage === "closed" ? "Complete" : s.status === "Cancelled" && s.stage !== "closed" ? "Cancelling" : s.got === 0 ? "Not started"
    : s.got >= s.need ? (s.depart < today ? "Ready to close" : "Paperwork done") : s.waiting.length ? "Waiting" : "In progress";
}
function css(){ if(!document.getElementById("rescss")){ const st = document.createElement("style"); st.id = "rescss"; st.textContent = CSS; document.head.appendChild(st); } }
const fresh = () => `<p class="muted" style="margin:4px 0 10px">Source: Track reservations, updated ${esc(when(B.updated))}${B.ahUpdated ? ` · Autohost, updated ${esc(when(B.ahUpdated))}` : ""}${B.bwUpdated ? ` · Breezeway, updated ${esc(when(B.bwUpdated))}` : ""}</p>`;

/* ---------- queue */
const F = { q:"", chan:"", area:"", stage:"in_progress", held:"", by:"bookedAt", from:"", to:"", group:"date", kind:"", st:"" };
const RSHUT = new Set();
// how they booked (Brandon 2026-10-30: a color each); chan "vrbo" = VRBO + direct, split by the Track type
const KIND = { airbnb:"Airbnb", vrbo:"VRBO", direct:"Direct", thirty:"30+ nights", ota:"Whimstay / Hopper", oguest:"Owner guest", owner:"Owner stay" };
const kindOf = s => s.chan === "abnb" ? "airbnb" : s.chan === "owner" ? "owner" : s.chan === "oguest" ? "oguest" : s.chan === "ws" ? "ota" : /vrbo|homeaway/i.test(s.type || "") ? "vrbo" : (s.nights || 0) >= 30 ? "thirty" : "direct";   // 30+ nights direct (Furnished Finder etc.) = its own list (2026-11-06)   // folded groups on the queue
// icons (same stroke style as the Locks office tabs)
const RSV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const RI = { in_progress:RSV('<path d="M9 5h10M9 12h10M9 19h10"/><path d="M4 5l1 1 2-2M4 12l1 1 2-2"/><circle cx="5" cy="19" r="1"/>'),
  waiting_pay:RSV('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>'),
  abb_pay:RSV('<path d="M12 3c-2 4-6 9-6 12a6 6 0 0 0 12 0c0-3-4-8-6-12z"/><path d="M12 11v6M10 13h3a1 1 0 0 1 0 2h-2a1 1 0 0 0 0 2h3"/>'),
  checkout:RSV('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M9 16l-4-4 4-4M5 12h11"/>'),
  owner_done:RSV('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  cancelling:RSV('<circle cx="12" cy="12" r="9"/><path d="M8 8l8 8M16 8l-8 8"/>'),
  closed:RSV('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>'),
  list:RSV('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
  held:RSV('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>'),
  sync:RSV('<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>') };
// Sort + date range (Brandon 2026-10-28): by check-in, check-out or booking date; the from/to range applies to the same date
const BY = { bookedAt:"Newest booking first", res:"Reservation # (highest first)", res_asc:"Reservation # (lowest first)", arrive:"Check-in", depart:"Check-out" };   // default = newest booking (Brandon 2026-11-06)   // 2026-11-06 Brandon: "sort by most recent reservation made" (same day = higher res # first; Track numbers go up as bookings are made)
// "Held up by" groups (Brandon 2026-10-30): pick the group, then filter down to one of its members
const HELD_GROUP = { Prospector:"On-site management", Westgate:"On-site management", "Payment declined":"Payment", "No card on file for the next payment":"Payment",
  "Day 7: act today":"Day 4 / day 7", "Day 4: missing documents":"Day 4 / day 7" };
const heldKey = b => HELD_GROUP[b] || b;
const heldHas = (s, k) => [...s.blockers, ...s.waiting].some(b => b === k || heldKey(b) === k);
/* ---------- Waiting on Airbnb payout (Brandon 2026-11-10) */
function abbPill(s){
  const a = s.abb;
  if(!a || a.status === "no_payout") return `<span class="pill grey" title="No line for this stay in the Airbnb files yet (Airbnb pays about a day after check-in)">💳 No Airbnb payout yet</span>`;
  if(a.status === "no_earn") return `<span class="pill amber" title="Airbnb paid, but Track has no Airbnb payment with a commission line on the folio yet">💳 Not in Track yet</span>`;
  if(a.status === "off") return `<span class="pill red" title="Airbnb's payout and Track's You Earn are more than $1 apart">💳 Payout ${a.diff != null ? (a.diff > 0 ? money(a.diff) + " over" : money(-a.diff) + " short") : "doesn't match"}</span>`;
  return `<span class="pill green">💳 Payout matches Track</span>`;
}
function abbCard(list){
  const A = B.abb || {}, up = A.last_upload, n = k => list.filter(s => (s.abb ? s.abb.status : "no_payout") === k).length;
  return `<div class="card"><b>💳 Airbnb payouts</b> <span class="muted">· Airbnb pays about a day after check-in. The hub matches each payout in Airbnb's transaction file to Track's You Earn (within $1), adds the ABB/BDC/WS Pmt Rec tag in Track, and the stay moves on to Checkout by itself.</span>
    <div class="rmoney" style="margin-top:8px"><span class="pill red">${n("off")} don't match</span><span class="pill amber">${n("no_earn")} not in Track yet</span><span class="pill grey">${n("no_payout")} no payout yet</span>
      ${A.checked ? `<span class="muted">Last check ${esc(when(A.checked))}</span>` : ""}${A.last_line ? `<span class="muted">Newest Airbnb line ${esc(dayY(A.last_line))}</span>` : ""}
      ${up ? `<span class="muted">Last file: ${esc(up.file || "")} · ${esc(up.by || "")} · ${esc(when(up.at))}</span>` : ""}</div>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px">
      <label class="btn small" style="cursor:pointer">📎 Upload Airbnb's transaction file (.csv)<input type="file" id="rq_abbf" accept=".csv,text/csv" style="display:none"></label>
      <span class="muted" id="rq_abbm" style="font-size:13px">In Airbnb: Earnings ▸ Transaction history ▸ Export CSV. A file saved in Dropbox ▸ 12-TRACK Software ▸ Daily checks ▸ Airbnb payouts is read too, every 3 hours.</span></div>
    ${!B.money ? `<p class="muted" style="margin:6px 0 0;font-size:13px">A manager sees the dollar amounts.</p>` : ""}</div>`;
}
function csvParse(t){
  const rows = []; let row = [], f = "", q = false;
  for(let i = 0; i < t.length; i++){ const c = t[i];
    if(q){ if(c === '"'){ if(t[i + 1] === '"'){ f += '"'; i++; } else q = false; } else f += c; }
    else if(c === '"') q = true; else if(c === ",") { row.push(f); f = ""; }
    else if(c === "\n" || c === "\r"){ if(c === "\r" && t[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c; }
  if(f !== "" || row.length){ row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x !== ""));
}
async function abbUpload(file, done){
  const m = $("#rq_abbm"); if(!file || !m) return;
  const say = (t, bad) => { m.textContent = t; m.style.color = bad ? "var(--red,#c0392b)" : ""; };
  try {
    say("Reading " + file.name + "…");
    const rows = csvParse((await file.text()).replace(/^﻿/, "")), head = (rows.shift() || []).map(h => h.toLowerCase().replace(/[^a-z]/g, ""));
    const col = n => head.indexOf(n);
    if(col("type") < 0 || col("amount") < 0 || col("confirmationcode") < 0) return say("That doesn't look like Airbnb's transaction file (it needs Type, Confirmation code and Amount columns).", true);
    const usd = v => { v = String(v || "").replace(/[^0-9.\-]/g, ""); return /^-?\d+(\.\d+)?$/.test(v) ? v : null; };
    const iso = v => { v = String(v || "").trim(); const x = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return x ? `${x[3]}-${x[1].padStart(2, "0")}-${x[2].padStart(2, "0")}` : /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null; };
    const cut = addDay(B.today, -150), get = (r, n) => col(n) < 0 ? "" : String(r[col(n)] || "").trim();
    const lines = rows.map(r => ({ d:iso(get(r, "date")), type:get(r, "type") || null, code:get(r, "confirmationcode").toUpperCase() || null, guest:get(r, "guest") || null,
        listing:get(r, "listing") || null, start:iso(get(r, "startdate")), end:iso(get(r, "enddate")), nights:/^\d+$/.test(get(r, "nights")) ? get(r, "nights") : null,
        amount:usd(get(r, "amount")), paid:usd(get(r, "paidout")), details:get(r, "details").slice(0, 300) || null }))
      .filter(l => l.type && (l.amount || l.paid) && ((l.start && l.start >= cut) || (l.d && l.d >= cut)));   // the hub only checks the last 90 days of stays
    if(!lines.length) return say("No lines from the last few months in that file.", true);
    let added = 0;
    for(let i = 0; i < lines.length; i += 3000){
      say(`Saving ${Math.min(i + 3000, lines.length)} of ${lines.length} lines…`);
      const r = await sb.rpc("res_abb_upload", { p_rows:lines.slice(i, i + 3000), p_file:file.name }); if(r.error) throw r.error;
      added += (r.data && r.data.added) || 0; }
    say(`Saved ${lines.length} lines (${added} new). The hub checks them against Track within a few minutes; this list updates by itself.`);
    let tries = 0; const t0 = B.abb && B.abb.checked;
    const poll = async () => { tries++; try { const ab = await sb.rpc("res_abb_list"); if(ab.data && ab.data.checked !== t0) return done && done(); } catch(e){} if(tries < 12) setTimeout(poll, 30000); };
    setTimeout(poll, 30000);
  } catch(e){ say("Couldn't save the file: " + (window.niceErr ? niceErr(e) : e.message), true); }
}
async function queue(v){
  v.innerHTML = `<div class="page rpage rlk"><p class="muted">Loading…</p></div>`;
  try { await load(); } catch(e){ v.innerHTML = `<div class="page"><div class="card"><p>Couldn't load the check lists: ${esc(e.message)}</p></div></div>`; return; }
  if(!B){ v.innerHTML = `<div class="page"><div class="card"><h2>No access</h2><p class="muted">This desk isn't on your teams. Ask Brandon or Kim.</p></div></div>`; return; }
  const today = B.today, in7 = new Date(new Date(today + "T12:00").getTime() + 7 * 864e5).toISOString().slice(0, 10);
  const stateCls = s => s.state === "Paperwork done" || s.state === "Ready to close" || s.state === "Complete" ? "green" : s.state === "Not started" ? "grey" : s.state === "Cancelling" ? "red" : "amber";
  // groups (like the Locks office neighborhoods): day of the sort date (month for the past lists) or neighborhood
  // Brandon 2026-11-03: Find searches every tab (a stay on Waiting on payment couldn't be found from In progress); results grouped by tab
  let ALLQ = false, STQ = false;   // STQ = a count tile above the tabs was tapped (Brandon 2026-11-17): those stays from every tab
  const SP = { ip:[s => s.stage === "in_progress", "in progress"], soon:[s => s.status !== "Cancelled" && s.stage !== "closed" && s.arrive >= today && s.arrive <= in7, "arriving in the next 7 days"],
    left:[s => s.status !== "Cancelled" && s.stage !== "closed" && s.arrive >= today && s.arrive <= in7 && s.got < s.need, "arriving in 7 days with steps left"],
    held:[s => s.stage === "in_progress" && (s.blockers.length || s.waiting.length), "held up"], act:[s => (s.alerts2 || []).some(a => a.lvl === "stop"), "to act on today"] };
  const gKey = s => { if(F.group === "hood") return s.area || "~"; if(ALLQ || STQ) return "@" + s.stage; if(F.by === "res") return "#"; if(F.by === "res_asc") return "#a"; const d = String(s[F.by] || "").slice(0, 10); return F.stage === "in_progress" || F.stage === "waiting_pay" || F.stage === "abb_pay" ? d : d.slice(0, 7); };
  const gName = k => { if(F.group === "hood") return k === "~" ? "Other" : (HOODS[k] || k) + " · " + k; if(k[0] === "@") return STAGE[k.slice(1)] || k.slice(1); if(k === "#") return "By reservation #, highest first"; if(k === "#a") return "By reservation #, lowest first";
    if(!k) return "No date"; if(k.length === 7) return new Date(k + "-15T12:00").toLocaleDateString(undefined, { month:"long", year:"numeric" });
    return (k === today ? "Today · " : "") + new Date(k + "T12:00").toLocaleDateString(undefined, { weekday:"short", month:"short", day:"numeric", year:k.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" }); };
  // who's working on it (Brandon 2026-11-06): people who ticked steps on this check list, latest first (Asana carry-overs say "via Asana")
  const workers = s => { const by = {};
    Object.values(s.ticks || {}).forEach(k => { if(!k || !k.by || !k.at) return; const n = String(k.by).split(" ")[0] + (k.src === "asana" ? " (Asana)" : "");
      if(!by[n] || by[n] < k.at) by[n] = k.at; });
    const L = s.list || {}; if(L.by && L.by !== "Asana import" && L.at){ const n = String(L.by).split(" ")[0]; if(!by[n] || by[n] < L.at) by[n] = L.at; }
    const last = Object.entries(by).sort((a, b) => a[1] < b[1] ? 1 : -1)[0];
    const first = Object.values(s.ticks || {}).map(k => k && k.at).filter(Boolean).sort()[0];   // started = first edit (hub or Asana)
    // Brandon 2026-11-06: the office res agent (Track's Res agent) + the last person to edit the check list
    return `<div class="rwho"><span>👤 Res agent: <b>${esc(s.agent ? String(s.agent).split(" ")[0] : "—")}</b>${first ? ` <span class="muted">· started ${esc(when(first))}</span>` : ""}</span><span>✎ Last: ${last ? `<b>${esc(last[0])}</b> <span class="muted">${esc(when(last[1]))}</span>` : `<span class="muted">nobody yet</span>`}</span></div>`; };
  const tile = s => { const why = [...new Set([...s.waiting, ...s.blockers].map(b => HELD_GROUP[b] ? HELD_GROUP[b] + " · " + b : b))], pct = s.need ? Math.round(100 * s.got / s.need) : 0;
    return `<a class="card rhome k-${kindOf(s)}" href="#/reservations/${encodeURIComponent(s.res)}">
      <div class="rtop"><div style="min-width:0"><div class="rcode">${esc(s.guest || "#" + s.res)}</div>
        ${s.guest ? `<div class="rsub" style="font-weight:700"><span class="rtrk" role="link" tabindex="0" title="Open this reservation in Track" onclick="event.preventDefault();event.stopPropagation();window.open(this.dataset.u,'_blank','noopener')" data-u="${esc(LINKS.track.replace("{res}", encodeURIComponent(s.res)))}">#${esc(s.res)} ↗</span></div>` : ""}
        <div class="rsub"><b>${esc(s.unit || "")}</b>${HOODS[s.area] ? " · " + esc(HOODS[s.area]) : ""}</div></div>
        <span class="pill ${stateCls(s)}">${esc(s.state)}</span></div>
      <div class="rdates"><b>${esc(dayY(s.arrive))} → ${esc(dayY(s.depart))}</b> · ${esc(s.nights)} nights<span class="muted"> · booked ${esc(dayY(s.bookedAt))}</span></div>
      <div class="rmeta"><span class="kpill k-${kindOf(s)}">${esc(KIND[kindOf(s)])}${s.type && !/^(airbnb|vrbo|owner stay|guest)$/i.test(s.type) ? " · " + esc(s.type.replace(/^(Owner Guest|O-Guest)\s*/i, "")) : ""}</span>${s.vip ? `<span class="pill blue">VIP</span>` : ""}${s.dnr ? `<span class="pill red">DNR</span>` : ""}${rgPill(s.res)}${s.heads.some(a => a.level === "warn") ? `<span class="pill amber" title="${esc(s.heads.filter(a => a.level === "warn").map(a => a.text).join(" · "))}">⚠️ Heads-up</span>` : ""}
        ${ALLQ || STQ ? `<span class="pill plain">${esc(STAGE[s.stage] || s.stage)}</span>` : ""}<span class="pill plain grey">${s.got} of ${s.need} steps</span>${s.chan === "abnb" && (s.stage === "abb_pay" || s.abb) ? abbPill(s) : ""}${msgOwed(s) && s.stage === "in_progress" ? `<span class="pill amber">💬 Reply owed</span>` : ""}${why.length && s.state !== "Complete" ? why.slice(0, 4).map(b => `<span class="pill ${/^Day 7/.test(b) ? "red" : "amber"}">${esc(b)}</span>`).join("") + (why.length > 4 ? `<span class="muted" style="align-self:center">+${why.length - 4}</span>` : "") : ""}</div>
      ${(s.alerts2 || []).some(a => a.lvl === "stop") ? `<div class="rnext stop">⚠ ${esc((s.alerts2 || []).find(a => a.lvl === "stop").t.split(". ")[0])}</div>` : ""}
      ${s.next.length && (s.stage === "in_progress" || s.stage === "waiting_pay") ? `<div class="rnext"><b>Next:</b> ${esc(s.next[0])}</div>` : ""}
      <div class="progress"><i style="width:${pct}%"></i></div>${workers(s)}</a>`; };
  const draw = () => {
    const dk = s => String(s[/^res/.test(F.by) ? "bookedAt" : F.by] || "").slice(0, 10);   // res # sort: From/To = booking date
    const base = B.stays.filter(s => (!F.kind || kindOf(s) === F.kind) && (!F.chan || s.chan === F.chan) && (!F.area || s.area === F.area) && (!F.q || [s.res, s.unit, s.guest].join(" ").toLowerCase().includes(F.q.toLowerCase()))
      && (!F.from || dk(s) >= F.from) && (!F.to || (dk(s) && dk(s) <= F.to)))
      .sort((x, y) => F.by === "res" ? (Number(y.res) || 0) - (Number(x.res) || 0) : F.by === "res_asc" ? (Number(x.res) || 0) - (Number(y.res) || 0) : F.by === "bookedAt" ? (dk(y) < dk(x) ? -1 : dk(y) > dk(x) ? 1 : (Number(y.res) || 0) - (Number(x.res) || 0)) : (dk(x) < dk(y) ? -1 : dk(x) > dk(y) ? 1 : 0));   // booked: newest first, then highest res #
    ALLQ = !!String(F.q || "").trim(); STQ = !ALLQ && !!SP[F.st];
    const inStage = ALLQ ? base : STQ ? base.filter(SP[F.st][0]) : base.filter(s => s.stage === F.stage);
    const rows = inStage.filter(s => !F.held || heldHas(s, F.held));
    const cnt = k => base.filter(s => s.stage === k).length;
    const held = {}, sub = {};
    inStage.forEach(s => { const bs = [...s.blockers, ...s.waiting]; new Set(bs.map(heldKey)).forEach(b => held[b] = (held[b] || 0) + 1);
      bs.filter(b => HELD_GROUP[b]).forEach(b => sub[b] = (sub[b] || 0) + 1); });
    const grpOn = F.held && (Object.values(HELD_GROUP).includes(F.held) ? F.held : HELD_GROUP[F.held]);
    const ip = base.filter(s => s.stage === "in_progress"), soon = base.filter(s => s.status !== "Cancelled" && s.stage !== "closed" && s.arrive >= today && s.arrive <= in7);   // any stage: Asana moves stays to Checkout once booking steps are done
    $("#rq_sub").textContent = `${ip.length} in progress · ${ip.filter(s => s.blockers.length || s.waiting.length).length} held up`;
    $("#rq_tabs").innerHTML = Object.entries(STAGE).map(([k, l]) => `<button class="${F.stage === k && !ALLQ && !STQ ? "on" : ""}" data-stage="${k}">${RI[k]}<span>${l}</span><span class="badge">${cnt(k)}</span></button>`).join("");
    $("#rq_stats").innerHTML = [[ip.length, "In progress", false, "ip"], [soon.length, "Arriving next 7 days", false, "soon"],
      [soon.filter(s => s.got < s.need).length, "Arriving in 7 days, steps left", true, "left"],
      [ip.filter(s => s.blockers.length || s.waiting.length).length, "Held up", true, "held"],
      [base.filter(s => (s.alerts2 || []).some(a => a.lvl === "stop")).length, "Act today (day 7, owner guest 30 days, Safely)", true, "act"]]
      .map(([n, l, w, k]) => `<button type="button" class="stat ${w && n ? "warn" : ""}${STQ && F.st === k ? " on" : ""}" data-st="${k}" title="Show only these stays (tap again for all)"><div class="n">${n}</div><div class="l">${l}</div></button>`).join("");
    const kc = {}; B.stays.filter(s => ALLQ || (STQ ? SP[F.st][0](s) : s.stage === F.stage)).forEach(s => kc[kindOf(s)] = (kc[kindOf(s)] || 0) + 1);
    $("#rq_kinds").innerHTML = Object.entries(KIND).map(([k, l]) => `<button class="kpill k-${k} ${F.kind === k ? "on" : ""} ${F.kind && F.kind !== k ? "dim" : ""}" data-kind="${k}">${l}<span class="n">${kc[k] || 0}</span></button>`).join("");
    $("#rq_held").innerHTML = Object.keys(held).length ? `<span class="muted" style="align-self:center;font-weight:700;font-size:13px">Held up by</span>${Object.entries(held).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<button class="rchip ${F.held === k || grpOn === k ? "on" : ""}" data-held="${esc(k)}">${esc(k)}${Object.values(HELD_GROUP).includes(k) ? " ▾" : ""}<span class="n">${n}</span></button>`).join("")}`
      + (grpOn ? `<div class="rchips" style="width:100%;margin:6px 0 0;padding-left:12px;border-left:3px solid var(--line-2)"><span class="muted" style="align-self:center;font-size:13px">${esc(grpOn)}:</span>
        ${Object.keys(HELD_GROUP).filter(b => HELD_GROUP[b] === grpOn).map(b => `<button class="rchip ${F.held === b ? "on" : ""}" data-held="${esc(b)}">${esc(b)}<span class="n">${sub[b] || 0}</span></button>`).join("")}</div>` : "") : "";
    const groups = []; rows.forEach(s => { const k = gKey(s), g = groups.find(x => x.k === k); g ? g.s.push(s) : groups.push({ k, s:[s] }); });
    if(F.group === "hood") groups.sort((a, b) => gName(a.k).localeCompare(gName(b.k)));
    else if(ALLQ || STQ){ const so = Object.keys(STAGE); groups.sort((a, b) => so.indexOf(a.k.slice(1)) - so.indexOf(b.k.slice(1))); }
    // Janae, Pyper, Kim 2026-11-03: failed payments stay in Waiting on payment, listed here (daily failed-payments check + no card on file)
    const fpl = !ALLQ && !STQ && F.stage === "waiting_pay" ? inStage.filter(s => s.payFlag) : [];
    $("#rqbody").innerHTML = (!ALLQ && !STQ && F.stage === "abb_pay" ? abbCard(inStage) : "") + (ALLQ ? `<p class="muted" style="margin:4px 2px 10px">Searching every tab · ${rows.length} ${rows.length === 1 ? "stay" : "stays"} found. Tap a tab to clear the search.</p>` : "")
      + (STQ ? `<p class="muted" style="margin:4px 2px 10px">Showing ${rows.length} ${rows.length === 1 ? "stay" : "stays"} ${SP[F.st][1]} · <a href="#" data-st="">show all</a></p>` : "")
      + (fpl.length ? `<div class="card" style="border-color:var(--red,#c0392b)"><b>⚠️ ${fpl.length} ${fpl.length === 1 ? "reservation has" : "reservations have"} a payment problem</b> <span class="muted">· declined payments, no card on file, credits, balances inside 14 days or after the stay · Track reports: <a href="https://moosemanagement.trackhs.com/reports/pms-folio-balance/" target="_blank" rel="noopener">Folio balance ↗</a> · <a href="https://moosemanagement.trackhs.com/reports/pms-cancellation-balance/" target="_blank" rel="noopener">Cancellation balance ↗</a></span>
        ${fpl.map(s => `<div style="padding:6px 0;border-top:1px solid var(--line)"><a href="#/reservations/${encodeURIComponent(s.res)}"><b>${esc(s.unit || "")} · ${esc(s.guest || "#" + s.res)}</b></a> <span class="muted">#${esc(s.res)} · arrives ${esc(dayY(s.arrive))} · ${s.balance < 0 ? "credit " + esc(money(-s.balance)) : esc(money(s.balance)) + " due"}</span><div style="font-size:13px">${esc(s.payFlag)}</div></div>`).join("")}</div>` : "")
      + (rows.length ? groups.map(g => { const shut = RSHUT.has(F.stage + "|" + F.group + "|" + g.k);
      return `<div class="rgh" data-g="${esc(g.k)}"><span>${esc(gName(g.k).toUpperCase())} · ${g.s.length} ${g.s.length === 1 ? "STAY" : "STAYS"}</span><span>${shut ? "▾" : "▴"}</span></div>
      ${shut ? "" : `<div class="rgrid">${g.s.map(tile).join("")}</div>`}`; }).join("")
      : `<div class="card"><p class="muted" style="margin:0">Nothing here${F.q || F.chan || F.held || F.area || F.kind ? " with these filters" : ""}.</p></div>`);
    const abf = $("#rq_abbf"); if(abf) abf.onchange = e => abbUpload(e.target.files && e.target.files[0], async () => { await load(true); draw(); });
    v.querySelectorAll("[data-stage]").forEach(b => b.onclick = () => { F.stage = b.dataset.stage; F.held = ""; F.st = ""; if(ALLQ){ F.q = ""; $("#rq_q").value = ""; } draw(); });
    v.querySelectorAll("[data-st]").forEach(b => b.onclick = e => { e.preventDefault(); const k = b.dataset.st; F.st = k && F.st !== k ? k : ""; F.held = ""; if(F.st && ALLQ){ F.q = ""; $("#rq_q").value = ""; } draw(); });
    v.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => { F.kind = F.kind === b.dataset.kind ? "" : b.dataset.kind; draw(); });
    v.querySelectorAll("[data-held]").forEach(b => b.onclick = () => { const k = b.dataset.held;
      F.held = F.held === k ? (HELD_GROUP[k] || "") : (grpOn === k && F.held !== k ? "" : k); draw(); });
    v.querySelectorAll("[data-g]").forEach(h => h.onclick = () => { const k = F.stage + "|" + F.group + "|" + h.dataset.g; RSHUT.has(k) ? RSHUT.delete(k) : RSHUT.add(k); draw(); });
  };
  const sel = (id, opts, cur) => `<select id="${id}">${opts.map(([k, l]) => `<option value="${esc(k)}" ${cur === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  v.innerHTML = `<div class="page rpage rlk">
    <div class="rhead"><div class="logo"><img src="moose-logo.png" alt="Moose Management"><span class="lk">${RI.list}</span></div>
      <div class="grow"><h1>Moose Check lists</h1><div class="sub" id="rq_sub"></div></div>
      <div class="rhbtns"><div class="rsync" title="Steps tick themselves as these update">${RI.sync}<div><b>Data sync</b><small>Track reservations ${esc(when(B.updated))}${B.ahUpdated ? ` · Autohost ${esc(when(B.ahUpdated))}` : ""}${B.bwUpdated ? ` · Breezeway ${esc(when(B.bwUpdated))}` : ""}</small></div></div>
      <button class="deskbtn" id="rq_new" type="button" style="cursor:pointer;font-family:inherit" title="Open the check list for a Track reservation, even one booked a minute ago">${RSV('<path d="M12 5v14M5 12h14"/>')}<span>Start a check list</span></button>
      <a class="deskbtn" href="#/reservations/returning" title="Guests who have stayed with us before, and a guest look-up by name">${RSV('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')}<span>Returning guests</span></a><a class="deskbtn" href="#/reservations/held">${RI.held}<span>Held up report</span></a><a class="deskbtn" href="#/reservations/arrivals" title="Today's check-ins and check-outs, or pick a day">${RSV('<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M10 21v-5h4v5"/>')}<span>Arrivals &amp; departures</span></a><a class="deskbtn" href="#/reservations/asana" title="Work done in Asana that the hub check list doesn't show yet">${RI.held}<span>Asana check</span></a></div></div>
    ${B.canMgr && (B.asks || []).some(a => a.status === "open") ? `<div class="card" style="border-color:var(--amber)"><b>🙋 Waiting on a manager</b> <span class="muted">· reply in Slack or open the check list</span>
      ${B.asks.filter(a => a.status === "open").map(a => { const st = B.stays.find(x => x.res === a.res) || {};
        return `<div style="padding:5px 0;border-top:1px solid var(--line)"><a href="#/reservations/${encodeURIComponent(a.res)}"><b>${esc(st.unit || "#" + a.res)} · ${esc(st.guest || "")}</b></a> — ${esc(a.by_name || "")}: “${esc(a.note)}” <span class="muted">${esc(when(a.at))}</span></div>`; }).join("")}</div>` : ""}
    <nav class="rtabs" id="rq_tabs"></nav>
    <div class="stats" id="rq_stats"></div>
    <label class="field rqfind"><input id="rq_q" type="search" placeholder="🔎 Find a guest, home or res # (searches every tab)" value="${esc(F.q)}"></label>
    <div class="rkinds" id="rq_kinds"></div>
    <div class="card"><div class="rfg">
      <label class="field"><span>Neighborhood</span>${sel("rq_a", [["", "All neighborhoods"], ...[...new Set(B.stays.map(s => s.area).filter(Boolean))].map(a => [a, HOODS[a] ? HOODS[a] + " (" + a + ")" : a]).sort((x, y) => x[1].localeCompare(y[1]))], F.area)}</label>
      <label class="field"><span>Sort by</span>${sel("rq_by", Object.entries(BY), F.by)}</label>
      <label class="field"><span>Group by</span>${sel("rq_g", [["date", "Date"], ["hood", "Neighborhood"]], F.group)}</label>
      <label class="field"><span>From</span><input type="date" id="rq_from" value="${esc(F.from)}"></label>
      <label class="field"><span>To</span><input type="date" id="rq_to" value="${esc(F.to)}"></label></div>
      <div class="rchips" id="rq_held" style="margin:8px 0 0"></div></div>
    <div id="rqbody"></div></div>`;
  if (!document.getElementById("rq_q")) return;   // left the page while the list was loading
  $("#rq_q").oninput = e => { F.q = e.target.value; draw(); };
  $("#rq_new").onclick = () => startList();
  F.chan = "";   // Brandon 2026-11-03: Type drop-down removed (the colored booking buttons do the same)
  $("#rq_a").onchange = e => { F.area = e.target.value; draw(); };
  $("#rq_by").onchange = e => { F.by = e.target.value; draw(); };
  $("#rq_g").onchange = e => { F.group = e.target.value; draw(); };
  $("#rq_from").onchange = e => { F.from = e.target.value; draw(); };
  $("#rq_to").onchange = e => { F.to = e.target.value; draw(); };
  draw();
}

/* ---------- one check list */
const GOPEN = {};   // res # → open group ("" = none, "*" = all), kept while the page is open
/* Who made the sale (Brandon 2026-12-03: "the agent that processed it plus the agent that did the sale ... bonuses").
   Track's Agent = who processed it. The sale is kept in the hub (res_sale, hub_res_people.sql): picked here, else Leads credit,
   else nobody when a booking site / our website booked it by itself. Reports ▸ Bookings by person & source adds it all up. */
async function saleBox(v, s){
  const el = [...v.querySelectorAll(".rsale")].find(x => x.id === "rsale-" + s.res); if(!el) return;
  const [r, tk] = await Promise.all([sb.rpc("res_sale_get", { p_res:+s.res }), sb.rpc("res_sale_track_get", { p_res:+s.res })]);
  const tt = tk && tk.data, tkLine = !tt ? "" : !tt.current ? `<span class="muted">In Track: sending…</span>` :
    tt.status === "failed" ? `<span style="color:#b42318">In Track: didn't go through (${esc(tt.error || "")}). The hub tries again in 30 minutes.</span>` :
    `<span class="muted">In Track: ${tt.tag ? `tag <b>${esc(tt.tag)}</b> ✓` : "no Sale tag ✓"}</span>`;
  if(r.error || !r.data){ el.innerHTML = `<span class="muted">Who made the sale</span><span class="muted">${esc((r.error && r.error.message) || "Couldn't load")}</span>`; return; }
  const d = r.data, cur = d.current, sg = d.suggest || {};
  const shown = cur ? (cur.how === "none" ? "Nobody (booked by themselves)" : cur.name) : (sg.name || (sg.ask ? "Not picked yet" : "Nobody (booked by themselves)"));
  const sel = cur ? (cur.how === "none" ? "none" : (d.people.find(p => p.name === cur.name) || {}).id || "") : "";
  el.innerHTML = `<span class="muted">Who made the sale</span><span><b>${esc(shown)}</b> <span class="muted">${cur ? `· picked by ${esc(cur.by || "")} ${esc(when(cur.at))}` : `· hub's guess: ${esc(sg.why || "")}`}</span></span>
    <span><select data-salepick style="font:inherit;font-size:12.5px;padding:2px 6px;border-radius:8px"><option value="">${cur ? "Change…" : "Pick who…"}</option>
      <option value="none"${sel === "none" ? " selected" : ""}>Nobody, they booked by themselves</option>${d.people.map(p => `<option value="${p.id}"${p.id === sel ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select>
      ${!cur && sg.name ? `<button type="button" class="btn small" data-saleok style="min-height:26px;padding:0 8px;font-size:12px">✓ ${esc(sg.name.split(" ")[0])} is right</button>` : ""}</span>
    <span class="muted">Processed by (Track agent): <b>${esc(d.processed || "—")}</b> · typed in by: ${esc(d.entered || "—")}</span>${cur ? (tkLine || `<span class="muted">In Track: sending within a minute…</span>`) : ""}`;
  const save = async (user, how) => { const x = await sb.rpc("res_sale_set", { p_res:+s.res, p_user:user || null, p_how:how }); if(x.error){ await mmAlert(niceErr(x.error)); return; } saleBox(v, s); };
  const pk = el.querySelector("[data-salepick]");
  if(pk) pk.onchange = e => { e.stopPropagation(); const val = pk.value; if(!val) return; save(val === "none" ? null : val, val === "none" ? "none" : "picked"); };
  const ok = el.querySelector("[data-saleok]");
  if(ok) ok.onclick = e => { e.preventDefault(); e.stopPropagation(); const p = d.people.find(x => (x.name || "").split(" ")[0].toLowerCase() === (sg.name || "").split(" ")[0].toLowerCase()); if(p) save(p.id, "picked"); else mmAlert("Couldn't find " + sg.name + " in the hub's people. Pick from the list."); };
}
async function card(v, res){
  const pop = v.closest && v.closest("#rpop"), keepY = pop ? pop.scrollTop : 0;
  if(!(pop && v.firstElementChild)) v.innerHTML = `<div class="page rpage"><p class="muted">Loading…</p></div>`;
  try { await load(); } catch(e){ v.innerHTML = `<div class="page"><div class="card"><p>Couldn't load: ${esc(e.message)}</p></div></div>`; return; }
  const s = B && B.stays.find(x => x.res === res);
  if(!s){ v.innerHTML = `<div class="page"><div class="card"><a class="btn small" href="#/reservations">← Back</a><p>No check list for #${esc(res)} (only stays from 60 days back are here).</p></div></div>`; return; }
  if(!Array.isArray(s.steps)){ try { prep(s); } catch(e){ v.innerHTML = `<div class="page"><div class="card"><a class="btn small" href="#/reservations">← Back</a><p>Couldn't build the check list for #${esc(res)}: ${esc(e.message)}. Please tell Brandon with Report a Bug.</p></div></div>`; return; } }   // stay whose steps weren't built (2026-11-25)
  peekTrack(v, s); setTimeout(() => rgCard(v, s), 0);
  const occ = s.occ || {}, grp = {};
  s.steps.forEach(t => (grp[t.grp] = grp[t.grp] || []).push(t));
  const og = s.res in GOPEN ? GOPEN[s.res] : ((Object.entries(grp).find(([g, ts]) => ts.some(t => !t.opt && !t.done)) || [])[0] || "");
  requestAnimationFrame(() => { if(pop) pop.scrollTop = keepY; });
  v.innerHTML = `<div class="page rpage">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><a class="btn small" href="#/reservations">← Back</a>
      <h2 style="margin:0;flex:1">${esc(s.unit || "")} · ${esc(s.guest || "")}</h2><button type="button" class="btn small" data-petinfo="1" title="Pet policy, fees and forms">🐾 Pet information</button><span class="pill">${esc(s.state)}</span></div>
    ${fresh()}
    <div class="card"><b>Notes</b> <span class="muted" style="font-size:12.5px">· the stay's reservation notes in Track. What you type saves to Track by itself.</span>
      <div id="rx_nt">Loading the Track notes…</div>
      ${s.list && s.list.hold ? `<details class="acc2" style="margin-top:6px"><summary><b>Older hub note</b> <span class="muted" style="font-size:12.5px">(only in the hub, not in Track)</span></summary>
        <textarea id="rx_hold" style="min-height:60px;margin-top:6px">${esc(s.list.hold)}</textarea>
        <div style="display:flex;gap:8px;margin-top:6px;align-items:center;flex-wrap:wrap"><button class="btn small" id="rx_hold_s">Save</button><button class="btn small" id="rx_hold_t">Copy into a Track note</button></div></details>` : ""}
      <div style="margin-top:4px"><span class="muted" id="rx_msg"></span></div>
      <details class="acc2" id="rx_h"><summary><b>History</b></summary><div id="rx_hl" class="muted">Loading…</div></details></div>
    <div class="card">
      <div class="rfacts"><span>Res <a href="${esc(LINKS.track.replace("{res}", encodeURIComponent(s.res)))}" target="_blank" rel="noopener" title="Open the reservation in Track"><b>#${esc(s.res)}</b></a> · <a href="${folioUrl(s.res)}" target="_blank" rel="noopener" class="muted">folio</a></span><span><b>${esc(day(s.arrive))}</b> → <b>${esc(day(s.depart))}</b> · ${esc(s.nights)} nights</span>
        <span>${esc(s.type || "")} <span class="muted">(${esc(CH[s.chan])})</span></span><span>Track: <b>${esc(s.status || "")}</b></span>
        <span>${occ.adults || 0} adults${occ.children ? ", " + occ.children + " kids" : ""}${occ.pets ? `, <b>${occ.pets} pet${occ.pets > 1 ? "s" : ""}</b>` : ""}${s.svcPets ? `, <b>🦮 ${s.svcPets} service animal${s.svcPets > 1 ? "s" : ""}</b>` : ""}</span>
        ${s.vip ? `<span class="pill blue">VIP</span>` : ""}${s.dnr ? `<span class="pill red">Do not rent</span>` : ""}${s.list && s.list.asana ? `<a href="${esc(s.list.asana)}" target="_blank" rel="noopener" class="muted">Asana checklist (ends Nov 9)</a>` : ""}</div>
      <div id="rx_rg"></div>
      <div class="rmoney"><span class="muted">From Track</span><span>Campaign: <b>${esc(s.campaign || "—")}</b>${(s.bookedAt || "") >= CAMP_FROM && campPick(s) && /^office received\s*-/i.test(s.campaign || "") && s.campaign.toLowerCase() !== campName(s).toLowerCase() ? ` <span class="pill amber" title="The hub expected ${esc(campName(s))} from the booking type. Fine if you know better (e.g. a referral).">hub expected: ${esc(campPick(s))}</span>` : ""}</span><span>Res agent: <b>${esc(s.agent || "—")}</b></span>
        <span>Guarantee: <b>${esc(s.guarantee || "—")}</b></span><span>Agreement: <b>${esc(s.agreement || "—")}</b></span>
        ${B.money ? `<span>Rent ${money(s.rent)}</span><span>Fees ${money(s.fees)}</span><span>Taxes ${money(s.taxes)}</span><span>Total <b>${money(s.total)}</b></span>` : ""}
        <span>Paid <b>${money(s.paid)}</b></span>${s.status === "Cancelled" ? `<span title="On a cancelled stay Track's reservation balance is the old quote minus payments and never clears. The real number is on the folio.">Balance <b>see folio</b> <a class="muted" href="https://moosemanagement.trackhs.com/pms/reservations/view/${encodeURIComponent(s.res)}/" target="_blank" rel="noopener">open in Track ↗</a></span>` : `<span>Balance <b>${money(s.balance)}</b></span>`}${chargeBtn(s)}</div>
      ${["owner", "oguest"].includes(s.chan) ? "" : `<div class="rmoney rsale" id="rsale-${esc(s.res)}"><span class="muted">Who made the sale</span><span class="muted">Loading…</span></div>`}
      ${s.chan === "abnb" && (s.abb || s.stage === "abb_pay") ? `<div class="rmoney"><span class="muted">Airbnb payout</span>${abbPill(s)}${s.abb && B.money && s.abb.payout != null ? `<span>Airbnb paid <b>${money(s.abb.payout)}</b></span>` : ""}${s.abb && B.money && s.abb.earn != null ? `<span>Track You Earn <b>${money(s.abb.earn)}</b></span>` : ""}${s.abb && s.abb.src ? `<span class="muted">${esc(s.abb.src)}</span>` : ""}${s.abb && s.abb.tagged === "hub" ? `<span class="pill green">Pmt Rec tag added by the hub</span>` : ""}${s.abb && s.abb.at ? `<span class="muted">checked ${esc(when(s.abb.at))}</span>` : ""}</div>` : ""}
      ${s.ah ? `<div class="rmoney"><span class="muted">Autohost</span><span>Status: <b>${esc(s.ah.verify || "unknown")}</b></span>${s.ah.reason ? `<span>${esc(s.ah.reason)}</span>` : ""}<span>Portal: <b>${s.ah.portal ? "done" : "not done"}</b></span></div>` : ""}
      ${s.td && s.td.msgs && (s.td.msgs.in || s.td.msgs.out) ? `<div class="rmoney"><span class="muted">Guest messages (Track)</span><span>${s.td.msgs.in} from the guest · ${s.td.msgs.out} from us</span>
        ${msgOwed(s) ? `<span class="pill amber">Reply owed since ${esc(when(s.td.msgs.lastIn))}</span>` : `<span class="pill green">Answered</span>`}</div>` : ""}
      ${s.ah && s.ah.verify === "review" ? `<div class="rrule stop">Autohost has this guest under review${(s.ah.rules || []).length ? ": " + esc(s.ah.rules.join(", ")) : ""}. ${conds(s).review_easy ? "Under 25 at a studio–2 BR: you can approve it in Autohost if the guest gives a good reason for the stay (write it on the step)." : "A manager has to approve it (second set of eyes)."} ${!B.canMgr && !conds(s).review_easy ? askBtn("ah_rev_mgr") : ""}</div>` : ""}
      ${(B.asks || []).some(a => a.res === s.res) ? `<div class="rmoney" style="display:block"><span class="muted">Asked a manager</span>${B.asks.filter(a => a.res === s.res).map(askLine).join("")}</div>` : ""}
      ${(B.bwMissing || []).includes(s.unit) ? `<div class="rmoney"><span class="muted">Breezeway</span><span>This home has no Breezeway id in the hub's home list, so its tasks can't be checked here.</span></div>`
        : s.bw && s.bw.length ? `<div class="rmoney" style="display:block"><span class="muted">Breezeway, ${esc(day(addDay(s.arrive, -5)))} to ${esc(day(addDay(s.depart, 1)))}</span>
          ${s.bw.map(t => `<div style="display:flex;gap:8px;flex-wrap:wrap;padding:3px 0"><b style="min-width:92px">${esc(day(t.sd))}</b><span style="flex:1;min-width:140px">${esc(t.n)} <span class="muted">· ${esc(t.dp)}</span></span>
            <span class="pill ${t.st === "done" ? "green" : t.st === "started" ? "blue" : ""}">${esc(t.st)}</span><span class="muted">${esc((t.who || []).join(", "))}</span>${t.id && (t.dp === "housekeeping" || t.dp === "inspection") ? `<button class="btn small" data-bwnote="${esc(t.id)}" data-bwn="${esc(t.n)}" style="min-height:26px;padding:0 8px;font-size:12px" title="Add a note to this task in Breezeway">📝 Note</button>` : ""}</div>
            <div class="rbwn" data-bwnotes="${esc(t.id)}"></div>`).join("")}</div>`
        : bwKnown(s) ? `<div class="rmoney"><span class="muted">Breezeway</span><span>No tasks at this home from 5 days before arrival to the day after checkout.</span></div>` : ""}
      ${s.brevo && s.brevo.extra ? `<div class="rmoney"><span class="muted">Extra guests</span><span>${s.brevo.extra} with an email in Autohost · <b>${s.brevo.inBrevo}</b> in Brevo "AH Guest of Guest"</span></div>` : ""}
      ${s.hk && s.hk.length ? `<div class="rmoney"><span class="muted">#housekeeping @Cheree</span>${s.hk.slice(-4).map(m => `<a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(when(m.at))}${m.by ? " · " + esc(m.by) : ""} ↗</a>`).join("")}</div>` : ""}
      ${s.heads.length ? `<div class="rrule warn" style="background:var(--amber-soft)"><div>⚠️ Heads-up for ${esc(s.unit)} before you book</div>${s.heads.map(a => `<div style="font-weight:${a.level === "warn" ? 600 : 400};margin-top:3px">• ${esc(a.text)} <span style="font-weight:400;opacity:.8">· ${esc(a.source)}</span></div>`).join("")}</div>` : ""}
      ${s.rules.map(r => `<div class="rrule ${r.kind}">${esc(r.text)} <span style="font-weight:400;opacity:.8">· ${esc(r.source)}</span></div>`).join("")}
      ${s.alerts2.map(a => `<div class="rrule ${a.lvl}">${esc(a.t)}</div>`).join("")}
      ${s.status === "Cancelled" && ["vrbo", "ws"].includes(s.chan) ? `<div class="rrule info">Cancelled. Our policy (VRBO + direct, Kim 2026-11-03): every payment is non-refundable once it's made, so when the guest cancels, ${money(s.paid)} paid → <b>$0 back</b>. Reason in Track: always “Canceled by guest”. A refund only when we cancel or the home has a problem (write why on the check list; Refund Transaction, never Void).${s.td && s.td.tx && s.td.tx.credit ? " A refund is already on the folio." : ""}</div>` : ""}
      ${s.status === "Cancelled" && s.chan === "ws" ? `<div class="rrule info">${/hopper/i.test(s.type || "") ? "Hopper (Strict): full refund only within 48 hours of booking when check-in is 14+ days away; 50% back if cancelled 7+ days before check-in; nothing inside 7 days." : "Whimstay (Moderate, 30-day): full refund minus Whimstay's fee 30+ days before check-in, nothing under 30 days; full refund within 24 hours of booking (bookings made 72+ hours before check-in)."} The site refunds the guest, not us; check what the site still pays under the Primary Folio.</div>` : ""}
      ${s.chan === "oguest" && s.status !== "Cancelled" ? `<div class="rmoney"><span class="muted">Owner guest payment</span><span>Due now <b>${money(payDue(s))}</b> <span class="muted">(${daysTo(B.today, s.arrive) > 30 ? "10% down, 30+ days out" : "full payment, inside 30 days"})</span></span><span>Paid <b>${money(s.paid)}</b></span>${autoOk(s, "pay_due") ? `<span class="pill green">OK</span>` : `<span class="pill amber">Not yet: send the guest portal link ("Make A Payment Email Guest Portal")</span>`}</div>` : ""}
    </div>
    <div class="card">
      ${s.next.length && s.stage !== "closed" ? `<div class="rnext big"><b>Next up:</b> ${s.next.map(esc).join(" · then ")}${s.waiting.length ? ` <span class="muted">· waiting on ${esc(s.waiting.join(", "))}</span>` : ""}</div>` : ""}
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b style="flex:1">${s.got} of ${s.need} steps done</b>
        <select id="rx_stage" style="width:auto">${Object.entries(STAGE).filter(([k]) => k !== "waiting_pay" && k !== "abb_pay").map(([k, l]) => `<option value="${k}" ${(s.stage === "waiting_pay" || s.stage === "abb_pay" ? (s.stageSet === "closed" ? "closed" : "checkout") : s.stage) === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      ${s.stage === "waiting_pay" && !s.payFlag ? `<div class="rrule info">Waiting on payment: ${money(s.balance)} is still due. Track takes the next payments from the card on file, so nothing to do unless one fails. It moves to Checkout by itself once the balance is $0.</div>`
        : s.payWhy ? `<div class="rrule stop">${s.stage === "waiting_pay" ? "Waiting on payment: " : ""}${esc(s.payWhy)} ${s.balance > 0 ? money(s.balance) + " still due. " : ""}${s.blockers.includes("Payment declined") ? "Send the Failed Payment letter if it hasn't gone (the daily check sends it when it can)." : /No card/.test(s.payWhy) ? "Ask the guest to add a card in the guest portal, or pay the balance." : "Fix it on the folio in Track; it moves to Checkout by itself once the balance is $0."}</div>` : ""}
      <div class="rchips"><span class="muted" style="align-self:center">⏸ Waiting on</span>${[...WAIT, ...s.waiting.filter(w => !WAIT.includes(w))].map(w => `<button class="rchip ${s.waiting.includes(w) ? "on" : ""}" data-wait="${esc(w)}" title="${esc(WAIT_TIP[w] || (s.waiting.includes(w) ? "Tap to take it off hold" : "Put the check list on hold for this"))}">${esc(w)}${s.waiting.includes(w) && !WAIT.includes(w) ? " ✕" : ""}</button>`).join("")}<button class="rchip" data-waitother="1">+ Other reason</button></div>
      ${s.blockers.length ? `<p class="muted" style="margin:4px 0">Held up by: ${s.blockers.map(b => `<span class="pill amber">${esc(b)}</span>${B.canMgr && !NO_OK.has(b) ? ` <button type="button" class="btn small" data-okhold="${esc(b)}" title="It was handled another way: OK it with a reason and it stops holding this stay">✓ OK it</button>` : ""}`).join(" ")}</p>` : ""}
      ${(s.okd || []).length ? `<p class="muted" style="margin:4px 0">OK'd by a manager: ${s.okd.map(b => { const o = (B.ovr[String(s.res)] || {})[b] || {}; return `<span class="pill green" title="${esc((o.by_name || "") + " · " + when(o.at))}">✓ ${esc(b)}</span> <span style="font-size:12.5px">“${esc(o.reason || "")}” (${esc((o.by_name || "").split(" ")[0])})</span>${B.canMgr ? ` <button type="button" class="btn small ghost" data-unokhold="${esc(b)}">Undo</button>` : ""}`; }).join(" · ")}</p>` : ""}
      ${trkSection(s, og)}
      <div style="margin-top:8px"><button class="rgall" id="rx_gall">${og === "*" ? "Close all" : "Open all"}</button></div>
      ${Object.entries(grp).map(([g, ts]) => { const n = ts.filter(t => !t.opt).length, d = ts.filter(t => !t.opt && t.done).length;
        return `<details class="rgrp racc" data-g="${esc(g)}" ${og === "*" || og === g ? "open" : ""}><summary><h3>${esc(g)} <span class="muted" style="font-weight:600">${d}/${n}</span>${n && d >= n ? `<span class="pill green" style="font-size:11px;padding:1px 7px">done</span>` : ""}</h3></summary>
        ${g === "Pets" ? petBox(s) : ""}${ts.map(t => { const lock = t.mgr && !B.canMgr && !t.done;
          return `<label class="rstep ${t.opt ? "opt" : ""} ${t.done ? "done" : ""}"><input type="checkbox" data-step="${t.key}" data-note="${t.note ? 1 : ""}" ${t.done ? "checked" : ""} ${lock ? "disabled" : ""}>
          <span class="l">${esc(t.label)}${t.opt ? ` <span class="muted">(if needed)</span>` : ""}${t.mgr ? ` <span class="pill plain grey" style="font-size:11px;padding:1px 7px">Manager</span>` : ""}${t.mgr && !t.done && !B.canMgr ? ` ${askBtn(t.key)}` : ""}${t.help ? `<button type="button" class="rwhy" data-why="${t.key}" title="Why? / how">i</button>` : ""}${t.tick && t.tick.n ? `<div class="muted" style="font-size:12.5px">“${esc(t.tick.n)}”</div>` : ""}${t.help ? `<div class="rwhyt" data-whyt="${t.key}" hidden>${esc(t.help)}</div>` : ""}</span>
          ${t.key === "x_charge" && !t.done ? chargeBtn(s) : ""}${t.key === "x_rule" || t.key === "x_rent" ? extBtn(s) : ""}${copyBtn(t.key, s)}${fdLink(t.key, s)}${abbLink(t.key, s)}${t.key === "i_campaign" && !t.done ? campBtn(s) : openFor(t.key, s)}<span class="who">${t.tick ? esc((t.tick.by || "Someone") + (t.tick.src !== "hub" ? " · via " + (t.tick.src === "asana" ? "Asana" : t.tick.src) : "") + " · " + when(t.tick.at)) : t.auto ? autoWho(s, t) : trkWait(t)}</span></label>`; }).join("")}</details>`; }).join("")}
      ${actBar(s)}
    </div>
  </div>`;
  v.querySelectorAll("[data-petinfo]").forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); petInfo(); });
  v.querySelectorAll("[data-svc]").forEach(b => b.onclick = async e => { e.preventDefault(); e.stopPropagation();
    const on = b.dataset.svc === "on"; let note = null, n = null;
    if(on){ note = await mmAsk("Service animal (trained to do a task, no pet fee, any home). What did the guest tell you? Emotional support animals are NOT service animals; they pay pet fees."); if(!note || note.trim().length < 3) return;
      const c = await mmAsk("How many service animals?", String((s._occ0 && s._occ0.pets) || 1)); if(c === null) return; n = Math.max(1, parseInt(c, 10) || 1); }
    else if(!(await mmConfirm("Take off the service animal mark? The pet steps and fees come back."))) return;
    b.disabled = true; const r = await sb.rpc("res_svc_set", { p_res:String(s.res), p_on:on, p_count:n, p_note:note });
    if(r.error){ b.disabled = false; $("#rx_msg").textContent = "Couldn't save: " + r.error.message; return; }
    await load(true); card(v, res); });
  saleBox(v, s);
  const msg = t => $("#rx_msg").textContent = t;
  const set = async args => { const r = await sb.rpc("res_set", { p_res:s.res, ...args }); if(r.error){ msg("Couldn't save: " + r.error.message); return false; } await load(true); card(v, res); return true; };
  v.querySelectorAll("[data-step]").forEach(cb => cb.onchange = async () => {
    cb.disabled = true;
    let note = null;
    if(cb.checked && cb.dataset.note){ note = await mmAsk("Write the reason (it's saved on this check list and in the Track notes):"); if(!note || !note.trim()){ cb.checked = false; cb.disabled = false; return; } }
    const r = await sb.rpc("res_tick", { p_res:s.res, p_step:cb.dataset.step, p_done:cb.checked, p_note:note });
    if(r.error){ cb.checked = !cb.checked; cb.disabled = false; return msg("Couldn't save: " + r.error.message); }
    s.ticks = { ...(s.ticks || {}), [cb.dataset.step]:r.data }; prep(s); card(v, res);
    if(note) ntPush(s.res, `Check list: "${stepLabel(cb.dataset.step)}" done. ${note.trim()}`);
  });
  v.querySelectorAll("[data-okhold],[data-unokhold]").forEach(b => b.onclick = async e => { e.preventDefault(); e.stopPropagation();
    const hold = b.dataset.okhold || b.dataset.unokhold, on = !!b.dataset.okhold;
    let why = null;
    if(on){ why = await mmAsk(`OK "${hold}" for this stay: how was it handled? (saved on this check list and in the Track notes)`); if(!why || why.trim().length < 3) return; }
    else if(!(await mmConfirm(`Undo the OK on "${hold}"? It will hold this stay again.`))) return;
    b.disabled = true;
    const r = await sb.rpc("res_override", { p_res:String(s.res), p_hold:hold, p_on:on, p_reason:why });
    if(r.error){ b.disabled = false; return msg("Couldn't save: " + r.error.message); }
    ntPush(s.res, on ? `Check list: manager OK'd "${hold}". ${why.trim()}` : `Check list: the OK on "${hold}" was undone.`);
    await load(true); card(v, res); });
  v.querySelectorAll("[data-ask]").forEach(b => b.onclick = async e => { e.preventDefault(); e.stopPropagation();
    const note = await mmAsk("What do you need from the manager? (sent to the managers on shift in Slack)");
    if(!note || !note.trim()) return;
    b.disabled = true;
    const r = await sb.rpc("res_ask", { p_res:s.res, p_step:b.dataset.ask, p_note:note });
    if(r.error){ b.disabled = false; return msg("Couldn't ask: " + r.error.message); }
    ntPush(s.res, `Asked a manager about "${stepLabel(b.dataset.ask)}": ${note.trim()}`);
    await load(true); card(v, res); });
  v.querySelectorAll("details.racc").forEach(d => d.ontoggle = () => {
    if(GOPEN[s.res] === "*") return;
    if(d.open){ GOPEN[s.res] = d.dataset.g; v.querySelectorAll("details.racc").forEach(o => { if(o !== d && o.open) o.open = false; }); }
    else if(GOPEN[s.res] === d.dataset.g || !(s.res in GOPEN)) GOPEN[s.res] = ""; });
  if($("#rx_gall")) $("#rx_gall").onclick = () => { const all = GOPEN[s.res] === "*"; GOPEN[s.res] = all ? "" : "*"; v.querySelectorAll("details.racc").forEach(d => d.open = !all); $("#rx_gall").textContent = all ? "Open all" : "Close all"; };
  v.querySelectorAll("[data-why]").forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); const x = v.querySelector(`[data-whyt="${b.dataset.why}"]`); if(x) x.hidden = !x.hidden; });
  v.querySelectorAll("[data-uaa]").forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); uaaPanel(s); });
  v.querySelectorAll("[data-copyform]").forEach(b => b.onclick = async e => { e.preventDefault(); e.stopPropagation();
    try { await navigator.clipboard.writeText(formText(s, b.dataset.copyform === "wg_form")); b.textContent = "Copied ✓"; } catch(_){ await mmAsk("Copy this:", formText(s, b.dataset.copyform === "wg_form")); } });
  // Note on a Breezeway cleaning / inspection task (Brandon 2026-11-06: checkout clean, owner pre-clean): res_bw_note -> Breezeway comment within a minute
  const bwNotes = async () => { const r = await sb.rpc("res_bw_notes", { p_res:s.res }); (r.data || []).forEach(n => { const box = v.querySelector(`[data-bwnotes="${n.task}"]`); if(!box) return;
    box.insertAdjacentHTML("beforeend", `<div class="muted" style="font-size:12.5px;padding:0 0 3px 100px">📝 “${esc(n.text)}” · ${esc(n.by || "")} · ${esc(when(n.at))} · ${n.status === "done" ? "in Breezeway ✓" : n.status === "failed" ? `<span style="color:var(--red,#c33)">not sent: ${esc(n.result || "")}</span>` : "on its way to Breezeway…"}</div>`); }); };
  bwNotes();
  v.querySelectorAll("[data-bwnote]").forEach(b => b.onclick = async e => { e.preventDefault(); e.stopPropagation();
    const txt = await mmAsk(`Note for the Breezeway task "${b.dataset.bwn}" (the cleaners see it in Breezeway):`); if(!txt || !txt.trim()) return;
    b.disabled = true; const r = await sb.rpc("res_bw_note", { p_res:s.res, p_task:Number(b.dataset.bwnote), p_text:txt.trim() }); b.disabled = false;
    if(r.error) return msg("Couldn't send the note: " + (window.niceErr ? niceErr(r.error) : r.error.message));
    msg("Note sent to Breezeway ✓ (it shows on the task within a minute)"); v.querySelectorAll("[data-bwnotes]").forEach(x => x.innerHTML = ""); bwNotes(); });
  v.querySelectorAll("[data-charge]").forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); charge(s, v, res); });
  { const rxs = v.querySelector("#rx_stage") || $("#rx_stage"); if(rxs) rxs.onchange = e => set({ p_stage:e.target.value }); }
  // Extend / Cancel the stay buttons (2026-11-06): the extension + cancellation steps only show once someone taps one
  v.querySelectorAll("[data-ext]").forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); return b.dataset.ext === "off" ? (confirm("Stop extending this stay? The extension steps go away (ticks are kept).") && set({ p_extending:false })) : extendBox(s, v, res); });
  v.querySelectorAll("[data-cxl]").forEach(b => b.onclick = () => cancelBox(s, v, res, set));
  v.querySelectorAll("[data-wait]").forEach(b => b.onclick = () => { const w = b.dataset.wait, now = s.waiting.includes(w) ? s.waiting.filter(x => x !== w) : [...s.waiting, w]; set({ p_waiting:now }); });
  v.querySelectorAll("[data-waitother]").forEach(b => b.onclick = () => { const w = (prompt("What is this check list waiting on? (short, e.g. \"Owner's OK on the pet\")") || "").trim().slice(0, 60);
    if(w && !s.waiting.includes(w)){ set({ p_waiting:[...s.waiting, w] }); ntPush(s.res, `Check list on hold, waiting on: ${w}`); } });
  if($("#rx_hold_s")) $("#rx_hold_s").onclick = async () => { if(await set({ p_hold:$("#rx_hold").value })) msg("Saved ✓"); };
  if($("#rx_hold_t")) $("#rx_hold_t").onclick = () => { const n = ntState(s.res); n.nw = { id:null, text:$("#rx_hold").value, expect:null, st:"" }; ntSave(s.res, "nw"); ntDraw(s.res); };
  ntDraw(s.res); if(!ntState(s.res).loaded) ntLoad(s.res);
  if($("#rx_h")) $("#rx_h").ontoggle = async () => { if(!$("#rx_h").open) return;
    const r = await sb.rpc("res_history", { p_res:s.res }); const h = r.data || { ticks:[], log:[] };
    const all = [...h.ticks.map(t => ({ at:t.at, t:`${t.d ? "Ticked" : "Unticked"} “${t.label || t.step}”`, by:t.by, src:t.src })),
                 ...h.log.map(l => ({ at:l.at, t:{ stage:"Stage → " + (STAGE[l.text] || l.text), waiting:"Waiting on: " + (l.text || "nothing"), extending:"Extending " + l.text, hold:"Note: " + (l.text || "(cleared)"), note:"Note: " + l.text, import:l.text }[l.kind] || l.text, by:l.by, src:l.src }))]
      .sort((a, b) => b.at < a.at ? -1 : 1);
    $("#rx_hl").innerHTML = all.length ? all.map(x => `<div class="rhist">${esc(when(x.at))} · <b>${esc(x.by || "")}</b>${x.src && x.src !== "hub" ? " (" + esc(x.src) + ")" : ""} — ${esc(x.t)}</div>`).join("") : "Nothing yet."; };
}

/* ---------- Notes = the stay's Track reservation notes (Brandon 2026-11-06; res-notes function + hub_res_track_notes.sql).
   Read live from Track each time the check list opens (nothing stored). Typing saves to Track by itself (2 s after you stop,
   or when you leave the box): a new note is made once, then the same note is edited. Every hub note ends "- Name via Moose Hub".
   State lives here (NT) so a redraw of the check list (ticks) never loses what someone is typing. A draft is also kept on the
   device until Track has it. */
const NT = {};
const ntState = res => NT[res] || (NT[res] = { notes:[], who:[], loaded:false, err:"", nw:{ id:null, text:ntDraft(res, "nw"), expect:null, st:"" }, ed:{} });
function ntDraft(res, k, v){ const key = `mm_resnote_${res}_${k}`;
  try { if(v === undefined) return localStorage.getItem(key) || ""; if(v) localStorage.setItem(key, v); else localStorage.removeItem(key); } catch(_){ } return ""; }
async function ntBody(r){ if(r.data) return r.data; try { if(r.error && r.error.context && r.error.context.json) return await r.error.context.json(); } catch(_){ } return {}; }
const ntWho = u => String(u || "").replace(/^\d+-/, "");
async function ntLoad(res){
  const n = ntState(res);
  const r = await sb.functions.invoke("res-notes", { body:{ action:"list", res } });
  const d = await ntBody(r);
  if(r.error || !d.ok){ n.err = d.error || "Couldn't read the Track notes. Check your signal and open the check list again."; }
  else { n.err = ""; n.notes = d.notes || []; n.who = d.who || []; }
  n.loaded = true; ntDraw(res);
}
function ntStatus(e){ return e.st === "saving" ? `<span class="rntst">Saving to Track…</span>` : e.st === "ok" ? `<span class="rntst ok">Saved to Track ✓ ${esc(when(e.at))}</span>`
  : e.st === "wait" ? `<span class="rntst">Will save when you stop typing…</span>` : e.st ? `<span class="rntst err">${esc(e.st)} <button class="btn small" data-ntretry>Try again</button></span>` : ""; }
function ntDraw(res){
  const box = document.getElementById("rx_nt"); if(!box) return;
  const n = ntState(res), act = document.activeElement, focusK = act && act.dataset ? act.dataset.ntk : null, pos = focusK ? [act.selectionStart, act.selectionEnd] : null;
  const hubBy = {}; n.who.forEach(w => { hubBy[w.note_id] = w; });
  const one = x => { const e = n.ed[x.id], w = hubBy[x.id];
    return `<div class="rnt">${e ? `<textarea data-ntk="${esc(x.id)}">${esc(e.text)}</textarea><div class="mt">${ntStatus(e)}<button class="btn small" data-ntdone="${esc(x.id)}">Done</button></div>`
      : `<div class="tx">${esc(x.text)}</div>`}
      <div class="mt"><span>${x.hub ? "Moose Hub" : esc(ntWho(x.by) || "Track")} · ${esc(when(x.at))}</span>${x.updatedAt && x.updatedAt !== x.at ? `<span>edited ${esc(when(x.updatedAt))}${w ? " by " + esc(w.by_name || "") : ""}</span>` : ""}
      ${x.isPublic ? `<span class="pill amber" style="font-size:11px;padding:1px 7px">Public</span>` : ""}${e ? "" : `<button class="btn small" data-nted="${esc(x.id)}">✎ Edit</button>`}</div></div>`; };
  box.innerHTML = `<div class="rntnew"><textarea data-ntk="nw" placeholder="Add a note (what the next person needs to know). It saves to Track by itself.">${esc(n.nw.text)}</textarea>
      <div class="mt" style="font-size:12.5px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${ntStatus(n.nw)}${n.nw.id ? `<button class="btn small" data-ntnext>Done, start another note</button>` : ""}</div></div>
    ${n.err ? `<div class="rrule warn">${esc(n.err)}</div>` : !n.loaded ? `<div class="muted">Loading the Track notes…</div>`
      : n.notes.filter(x => x.id !== n.nw.id).length ? n.notes.filter(x => x.id !== n.nw.id).map(one).join("") : `<div class="muted">No notes in Track yet.</div>`}`;
  box.querySelectorAll("textarea[data-ntk]").forEach(t => {
    const k = t.dataset.ntk;
    t.oninput = () => { const e = k === "nw" ? n.nw : n.ed[k]; e.text = t.value; e.st = "wait"; ntDraft(res, k, t.value);
      clearTimeout(e.tm); e.tm = setTimeout(() => ntSave(res, k), 2000); const s = t.parentElement.querySelector(".rntst"); if(s){ s.className = "rntst"; s.textContent = "Will save when you stop typing…"; } };
    t.onblur = () => { const e = k === "nw" ? n.nw : n.ed[k]; if(e && e.st === "wait"){ clearTimeout(e.tm); ntSave(res, k); } };
    if(k === focusK){ t.focus(); try { t.setSelectionRange(pos[0], pos[1]); } catch(_){ } } });
  box.querySelectorAll("[data-nted]").forEach(b => b.onclick = () => { const x = n.notes.find(y => y.id === b.dataset.nted);
    n.ed[x.id] = { id:x.id, text:x.body, expect:x.updatedAt, st:"" }; ntDraw(res); const t = box.querySelector(`textarea[data-ntk="${x.id}"]`); if(t) t.focus(); });
  box.querySelectorAll("[data-ntdone]").forEach(b => b.onclick = () => { const e = n.ed[b.dataset.ntdone];
    if(e && (e.st === "wait" || e.st === "saving")){ clearTimeout(e.tm); e.close = true; ntSave(res, b.dataset.ntdone); return; } delete n.ed[b.dataset.ntdone]; ntDraw(res); });
  box.querySelectorAll("[data-ntnext]").forEach(b => b.onclick = () => { if(n.nw.st === "wait" || n.nw.st === "saving") return;
    ntDraft(res, "nw", ""); n.nw = { id:null, text:"", expect:null, st:"" }; ntDraw(res); });
  box.querySelectorAll("[data-ntretry]").forEach(b => b.onclick = () => { const k = b.closest(".rnt,.rntnew").querySelector("textarea").dataset.ntk; ntSave(res, k); });
}
const stepLabel = k => ((B && B.steps || []).find(t => t.key === k) || {}).label || k;
// a note written somewhere else on the check list (a tick's reason, an ask) -> its own Track note, shown in the Notes list
async function ntPush(res, text){
  const n = ntState(res), r = await sb.functions.invoke("res-notes", { body:{ action:"save", res, text } }), d = await ntBody(r);
  if(d.ok && d.note){ n.notes.unshift(d.note); ntDraw(res); }
  else { n.err = "That note is saved in the hub but didn't reach Track: " + (d.error || "no answer") + ". Add it in the Notes box to try again."; ntDraw(res); }
}
async function ntSave(res, k){
  const n = ntState(res), e = k === "nw" ? n.nw : n.ed[k]; if(!e) return;
  if(e.busy){ e.again = true; return; }
  const text = e.text.trim();
  if(text.length < 2){ e.st = ""; ntDraw(res); return; }
  e.busy = true; e.again = false; e.st = "saving"; ntDraw(res);
  const r = await sb.functions.invoke("res-notes", { body:{ action:"save", res, id:e.id || null, text, expect:e.expect || null } });
  const d = await ntBody(r); e.busy = false;
  if(d.ok && d.note){
    const x = d.note, i = n.notes.findIndex(y => y.id === x.id); if(i >= 0) n.notes[i] = x; else n.notes.unshift(x);
    e.id = x.id; e.expect = x.updatedAt; e.at = new Date().toISOString(); e.st = "ok";
    if(e.text.trim() === text) ntDraft(res, k, "");
    if(e.again){ ntSave(res, k); return; }
    if(e.close){ delete n.ed[k]; }
  } else {
    let msg = d.error || (r.error && r.error.message) || "Not saved.";
    if(d.changed) msg = "Someone changed this note in Track while you were typing. Try again saves your words over theirs, or tap Done to keep theirs.";
    if(d.changed && d.note){ const i = n.notes.findIndex(y => y.id === d.note.id); if(i >= 0) n.notes[i] = d.note; e.expect = d.note.updatedAt; }
    if(/non-2xx|Failed to fetch|network/i.test(msg)) msg = "Not saved yet (no signal or Track didn't answer). Your words are kept on this device.";
    e.st = msg.slice(0, 200); e.close = false;
  }
  ntDraw(res);
}

const isTrk = t => t.autoKey && /^Track/.test(AUTO_SRC[t.autoKey] || "Track");
// a Track step not done yet: grey Track logo = Track hasn't done it, a person does it
const trkWait = t => isTrk(t) || TRK_STEP[t.key] ? `${trkLogo(false, "Not done in Track yet - a person does it (it ticks itself once Track shows it)")}` : "";
function autoWho(s, t){
  const w = autoWhen(s, t);
  if(t.auto !== "Earlier rule" && isTrk(t))
    return `<span style="display:inline-flex;gap:6px;align-items:center">${trkLogo(true, w && w.exact ? "Track did this" : "Track shows it done (first seen by the hub)")}${w ? `<span>${w.exact ? "" : "by "}${esc(whenAny(w.at))}</span>` : ""}</span>`;
  return `<span class="pill green">${esc(t.auto)} ✓</span>${w ? ` <span title="${w.exact ? "When it happened" : "First time the hub saw it done"}">· ${w.exact ? "" : "by "}${esc(whenAny(w.at))}</span>` : ""}`;
}
/* ---------- Extend the stay / Cancel the stay (Brandon, Janae, Pyper, Kim 2026-11-06; walkthrough "Final questions" F1-F6, L6, L10).
   The extension + cancellation steps only show once someone taps a button (or Track shows the stay cancelled). Anyone can do either.
   Extend = an all-in quote first (res-extend: live Track rates, fees, taxes; read only), adjustable with a small discount (budget 5% of the
   rent, never shown to the guest as a %), then copy the text / email, save it to the Track notes, or "Guest said yes" = the steps. */
const isCx = s => s.status === "Cancelled" || (s.list && s.list.stage === "cancelling");
const actBar = s => { const ex = !!(s.list && s.list.extending), cx = isCx(s), by = s.list && s.list.cancelBy;
  return `<div class="ractbar"><button class="btn" data-ext="go">➕ ${ex ? "Extension quote" : "Extend the stay"}</button>${ex && !s.list.extQuote ? "" : ""}
    ${ex ? `<button class="btn small" data-ext="off">Stop extending</button>` : ""}
    ${s.chan === "owner" ? "" : `<a class="btn" target="_blank" rel="noopener" href="damage_claims.html#new&res=${encodeURIComponent(s.res)}&home=${encodeURIComponent(s.unit || "")}&guest=${encodeURIComponent(s.guest || "")}&damage_on=${encodeURIComponent(s.depart || "")}">🛡 Start a damage claim ↗</a>`}
    <button class="btn" data-cxl="1">✖ ${cx ? `Cancellation: ${by === "us" ? "we're cancelling" : "guest cancelled"} · change` : "Cancel the stay"}</button></div>`; };
const extBtn = s => `<button class="btn small" data-ext="go" style="min-height:28px;padding:0 9px;font-size:12px">${s.list && s.list.extQuote ? "See the quote" : "Get the price"}</button>`;
const isHopper = s => /hopper/i.test(s.type || "");
const CXL_WHAT = {
  abnb:{ guest:"The guest cancels in Airbnb; Airbnb's policy decides the refund. We follow up: Track shows it cancelled, pet fees, folio $0, Cheree + Breezeway.",
         us:"Call Airbnb for permission first; a manager approves (write who / when). Then the follow-up steps." },
  vrbo:{ guest:"Ask the guest to cancel through VRBO (or cancel it in Track as \"Canceled by guest\"). Every payment is non-refundable once made: $0 back.",
         us:"Home problem or double booking: offer a relocation first. Then refund what we owe (Refund Transaction, never Void) and write why." },
  ws:  { guest:s => `The guest cancels with ${isHopper(s) ? "Hopper" : "Whimstay"}, never with us. ${isHopper(s) ? "Hopper (Strict): full refund within 48 h of booking when check-in is 14+ days away, 50% back 7+ days out, nothing inside 7 days." : "Whimstay (Moderate): full refund minus their fee 30+ days out, nothing under 30 days."} The site refunds the guest.`,
         us:s => `Offer a relocation first. Then ${isHopper(s) ? "cancel it yourself in the Hopper Host Portal (guest refunded in full, our payout adjusts; urgent: 1-800-328-7100)" : "email hostsupport@whimstay.com (or call)"} and write why.` },
  oguest:{ guest:"Cancel in Track. Owner guest money: check the agreement (damage insurance is kept if it's cancelled on/after check-in).", us:"Write why, refund what we owe." },
  owner:{ guest:"Cancel in Track; tell Cheree and remove the Breezeway cleans.", us:"Cancel in Track; tell Cheree and remove the Breezeway cleans." } };
function cancelBox(s, v, res, set){
  document.getElementById("rcxm")?.remove();
  const w = CXL_WHAT[s.chan] || CXL_WHAT.vrbo, txt = k => typeof w[k] === "function" ? w[k](s) : w[k], by = s.list && s.list.cancelBy;
  document.body.insertAdjacentHTML("beforeend", `<div class="modal on" id="rcxm" style="z-index:60"><div class="card" style="text-align:left;max-width:520px">
    <h3 style="margin:0 0 4px">✖ Cancel the stay</h3><p class="muted" style="margin:0 0 10px">${esc(s.unit || "")} · ${esc(s.guest || "")} · #${esc(s.res)} · ${esc(CH[s.chan] || "")}</p>
    <button class="btn" data-by="guest" style="width:100%;text-align:left;margin-bottom:8px;white-space:normal;height:auto;padding:10px 12px"><b>The guest is cancelling</b><div class="muted" style="font-weight:400;font-size:13px">${esc(txt("guest"))}</div></button>
    <button class="btn" data-by="us" style="width:100%;text-align:left;white-space:normal;height:auto;padding:10px 12px"><b>We're cancelling</b> (home problem, double booking)<div class="muted" style="font-weight:400;font-size:13px">${esc(txt("us"))}</div></button>
    <p class="muted" style="font-size:12.5px;margin:10px 0 0">This opens the cancellation steps on the check list. It doesn't cancel anything in Track${s.status === "Cancelled" ? " (Track already shows it cancelled)" : ""}.</p>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">${isCx(s) && s.status !== "Cancelled" ? `<button class="btn small" data-by="none">Not cancelling after all</button>` : ""}<button class="btn small" id="rcx_x">Close</button></div></div></div>`);
  const m = document.getElementById("rcxm"), close = () => m.remove();
  m.querySelector("#rcx_x").onclick = close; m.onclick = e => { if(e.target === m) close(); };
  m.querySelectorAll("[data-by]").forEach(b => b.onclick = async () => { const k = b.dataset.by; close();
    GOPEN[s.res] = "Cancellation";
    if(k === "none") return set({ p_stage:"in_progress", p_cancel_by:"" });
    await set({ p_stage:"cancelling", p_cancel_by:k });
    ntPush(s.res, k === "us" ? "Cancellation started on the check list: WE are cancelling (home problem / double booking)." : "Cancellation started on the check list: the guest is cancelling."); });
  if(by) m.querySelector(`[data-by="${by}"]`)?.classList.add("primary");
}
const firstName = g => String(g || "").trim().split(/\s+/)[0] || "there";
const usd = n => "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits:2, maximumFractionDigits:2 });
async function extFn(body){ const r = await sb.functions.invoke("res-extend", { body }); if(!r.error) return r.data || {};
  try { return await r.error.context.json(); } catch(_){ return { ok:false, error:"Couldn't reach the hub. Check your signal and try again." }; } }
function extendBox(s, v, res){
  document.getElementById("rexm")?.remove();
  const L = s.list || {}, saved = L.extQuote || null, ws = s.chan === "ws", ab = s.chan === "abnb";
  const intro = ab ? "Airbnb guests extend in Airbnb (before or during the stay) and Airbnb collects. We send the change addendum and get it back; if it goes past 29 nights, check the damage insurance + monthly cleaning. You can still look up the price below."
    : ws && s.arrive > B.today ? `Before check-in, Whimstay / Hopper guests change their stay with ${isHopper(s) ? "Hopper" : "Whimstay"}, not with us. You can still look up the price below.`
    : ws ? "The guest is in house: Kim, Janae or Pyper handles a Whimstay / Hopper extension." : "Anybody can extend a VRBO / direct stay. Get the all-in price, adjust it if you need to, then send it to the guest.";
  document.body.insertAdjacentHTML("beforeend", `<div class="modal on" id="rexm" style="z-index:60"><div class="card" style="text-align:left;max-width:620px;max-height:90vh;overflow:auto">
    <h3 style="margin:0 0 4px">➕ Extend the stay</h3><p class="muted" style="margin:0 0 8px">${esc(s.unit || "")} · ${esc(s.guest || "")} · #${esc(s.res)} · now ${esc(day(s.arrive))} → ${esc(day(s.depart))} (${esc(s.nights)} nights)</p>
    <div class="rrule info" style="margin:0 0 10px">${esc(intro)}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
      <label style="flex:1;min-width:150px">New check-out<input type="date" id="rex_to" value="${esc(saved && saved.to || L.extTo || addDay(s.depart, 1))}" min="${esc(s.depart)}"></label>
      <label style="flex:1;min-width:150px">New check-in <span class="muted">(only if earlier)</span><input type="date" id="rex_from" value="${esc(saved && saved.from || L.extFrom || s.arrive)}" max="${esc(s.arrive)}"></label>
      <button class="btn primary" id="rex_go">Get the price</button></div>
    <div id="rex_out" style="margin-top:12px">${saved ? `<p class="muted">Saved quote from ${esc(when(saved.at))} by ${esc(saved.by || "")}: <b>${usd(saved.total)}</b> for ${esc(saved.added)} more night${saved.added > 1 ? "s" : ""} to ${esc(day(saved.to))}. Get the price again for today's numbers.</p>` : ""}</div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn small" id="rex_x">Close</button></div></div></div>`);
  const m = document.getElementById("rexm"), out = m.querySelector("#rex_out"), close = () => m.remove();
  m.querySelector("#rex_x").onclick = close; m.onclick = e => { if(e.target === m) close(); };
  let Q = null;
  m.querySelector("#rex_go").onclick = async () => {
    out.innerHTML = `<p class="muted">Asking Track for the price…</p>`;
    const q = await extFn({ res:s.res, from:m.querySelector("#rex_from").value, to:m.querySelector("#rex_to").value });
    if(!q.ok){ out.innerHTML = `<div class="rrule warn">${esc(q.error || "Couldn't get a price.")}</div>`; return; }
    Q = q; draw();
  };
  const draw = () => {
    const q = Q, dv = Math.max(0, Number((m.querySelector("#rex_disc") || {}).value || 0)), as = (m.querySelector("#rex_as") || {}).value || "small";
    const over = dv > q.discountBudget + 0.005, total = Math.max(0, q.total - dv);
    const lines = q.nights.map(n => `<div class="rqline"><span>${esc(day(n.d))}</span><span>${n.rate == null ? "no price in Track" : usd(n.rate)}${n.high ? ` <span class="pill amber" title="Well above this stay's usual ${usd(q.typicalRate)} a night">holiday / prime rate</span>` : ""}${n.open ? "" : ` <span class="pill red">taken</span>`}</span></div>`).join("");
    const disc = dv > 0 ? (as === "cleaning" ? ` That includes ${usd(dv)} off your cleaning fee.` : as === "nightly" ? ` We took ${usd(dv)} off the nightly rate for you.` : " We gave you a small discount.") : "";
    const text = `Hi ${firstName(s.guest)}, your price to extend your stay to ${new Date(q.to + "T12:00").toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric" })}${q.from < q.arrive ? ` (arriving ${new Date(q.from + "T12:00").toLocaleDateString("en-US", { month:"long", day:"numeric" })})` : ""} is ${usd(total)}, all in (taxes and fees included).${disc} Reply YES and we'll set it up. - Moose Management`;
    const mail = `Subject: Extending your stay at ${s.unit}\n\n${text.replace(" - Moose Management", "")}\n\nOnce you say yes we'll send a short change addendum to sign${q.chargeNow ? ", then charge the card on file" : ""}.\n\nThank you,\nMoose Management\n435-714-6544 · hello@moosemanagement.com`;
    out.innerHTML = `${q.available ? "" : `<div class="rrule stop">Not open for all of those nights${q.blocked.length ? ": " + esc(q.blocked.map(day).join(", ")) : ""}. Don't quote it; pick other dates.</div>`}
      ${q.noPrice.length ? `<div class="rrule warn">Track has no price for ${esc(q.noPrice.map(day).join(", "))}.</div>` : ""}
      <div class="rquote">${lines}
        <div class="rqline b"><span>Rent, ${q.addedNights} more night${q.addedNights > 1 ? "s" : ""}</span><span>${usd(q.rentNew)}</span></div>
        ${q.fees.map(f => `<div class="rqline"><span>${esc(f.name)}</span><span>${usd(f.amount)}</span></div>`).join("")}
        ${q.taxes.map(t => `<div class="rqline"><span>${esc(t.name)}</span><span>${usd(t.amount)}</span></div>`).join("")}${q.taxNote ? `<div class="rqline"><span class="muted">${esc(q.taxNote)}</span><span></span></div>` : ""}
        ${dv > 0 ? `<div class="rqline"><span>Discount</span><span>−${usd(dv)}</span></div>` : ""}
        <div class="rqline tot"><span>All in for the guest</span><span>${usd(total)}</span></div></div>
      <p class="muted" style="font-size:12.5px;margin:4px 0 10px">${q.chargeNow ? "In house or 14 days or less to arrival: once the addendum is signed, charge this in full. In Track the admin fee becomes " + usd(q.adminNew) + " (11.1% of the whole rent)." : "More than 14 days out: update the charges in Track; it follows the 10/40/50 schedule."} Track may be off by a few cents.</p>
      <div class="rqdisc"><label>Discount <span class="muted">(up to ${usd(q.discountBudget)} without a manager)</span><input type="number" id="rex_disc" min="0" step="1" value="${dv || ""}" placeholder="0"></label>
        <label>Tell the guest it's<select id="rex_as"><option value="small" ${as === "small" ? "selected" : ""}>a small discount</option><option value="cleaning" ${as === "cleaning" ? "selected" : ""}>$ off the cleaning fee</option><option value="nightly" ${as === "nightly" ? "selected" : ""}>$ off the nightly rate</option></select></label></div>
      ${over ? `<div class="rrule stop">That's over the discount budget (${usd(q.discountBudget)}). Ask a manager first (Janae / Pyper weekdays, Charmayne weekends). ${!B.canMgr ? askBtn("x_rule") : ""}</div>` : ""}
      <label style="display:block;margin-top:8px">Text for the guest (send it from the office text line, 435-714-7760)<textarea id="rex_txt" style="min-height:74px">${esc(text)}</textarea></label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        <button class="btn small" id="rex_ct" ${over && !B.canMgr ? "disabled" : ""}>📋 Copy text</button>
        <button class="btn small" id="rex_ce" ${over && !B.canMgr ? "disabled" : ""}>✉ Copy email</button>
        <button class="btn small" id="rex_sv" ${over && !B.canMgr ? "disabled" : ""}>📝 Save to the Track notes</button>
        <button class="btn small primary" id="rex_yes" ${!q.available || (over && !B.canMgr) ? "disabled" : ""}>✅ Guest said yes: start the steps</button></div>
      <p class="muted" id="rex_m" style="font-size:12.5px;margin:6px 0 0"></p>`;
    const msg = t => m.querySelector("#rex_m").textContent = t;
    m.querySelector("#rex_disc").oninput = () => { clearTimeout(draw.t); draw.t = setTimeout(() => { const el = m.querySelector("#rex_disc"), pos = el.selectionStart; draw(); const n = m.querySelector("#rex_disc"); n.focus(); try { n.setSelectionRange(pos, pos); } catch(_){ } }, 400); };
    m.querySelector("#rex_as").onchange = draw;
    m.querySelectorAll("[data-ask]").forEach(b => b.onclick = async () => { const note = await mmAsk("What do you need from the manager?", `Extension discount of ${usd(dv)} on ${usd(q.total)} (budget ${usd(q.discountBudget)})`); if(!note) return;
      const r = await sb.rpc("res_ask", { p_res:s.res, p_step:"x_rule", p_note:note }); msg(r.error ? "Couldn't ask: " + r.error.message : "Asked ✓ (the manager on shift gets a Slack message)"); });
    const cp = async (t, b) => { try { await navigator.clipboard.writeText(t); b.textContent = "Copied ✓"; } catch(_){ await mmAsk("Copy this:", t); } };
    const quote = () => ({ at:new Date().toISOString(), from:q.from, to:q.to, added:q.addedNights, rent:q.rentNew, fees:q.feesTotal, taxes:q.taxTotal,
      discount:dv, discountAs:dv ? as : null, total, adminNew:q.adminNew, chargeNow:q.chargeNow,
      summary:`Extension quote: ${q.addedNights} more night${q.addedNights > 1 ? "s" : ""} to ${q.to}${q.from < q.arrive ? " (from " + q.from + ")" : ""}, ${usd(total)} all in${dv ? " incl. " + usd(dv) + " discount" : ""}` });
    const note = qq => `Extension quote (Moose Hub): ${qq.added} more night${qq.added > 1 ? "s" : ""}, ${q.from < q.arrive ? "check-in " + q.from + ", " : ""}new check-out ${q.to}. Rent ${usd(q.rentNew)} + fees ${usd(q.feesTotal)} + taxes ${usd(q.taxTotal)}${dv ? " − discount " + usd(dv) : ""} = ${usd(total)} all in. Admin fee in Track = ${usd(q.adminNew)} (11.1% of the whole rent). ${q.chargeNow ? "Charge in full once the addendum is signed." : "Before arrival: update the charges; it follows 10/40/50."}`;
    m.querySelector("#rex_ct").onclick = e => cp(m.querySelector("#rex_txt").value, e.target);
    m.querySelector("#rex_ce").onclick = e => cp(mail.replace(text.replace(" - Moose Management", ""), m.querySelector("#rex_txt").value.replace(/ - Moose Management$/, "")), e.target);
    m.querySelector("#rex_sv").onclick = async e => { e.target.disabled = true; const qq = quote();
      const r = await sb.rpc("res_set", { p_res:s.res, p_ext_quote:qq, p_ext_from:q.from < q.arrive ? q.from : null, p_ext_to:q.to });
      if(r.error){ e.target.disabled = false; return msg("Couldn't save: " + r.error.message); }
      ntPush(s.res, note(qq)); msg("Saved to the check list and the Track notes ✓"); };
    m.querySelector("#rex_yes").onclick = async e => { e.target.disabled = true; const qq = quote();
      const r = await sb.rpc("res_set", { p_res:s.res, p_extending:true, p_ext_quote:qq, p_ext_from:q.from < q.arrive ? q.from : null, p_ext_to:q.to });
      if(r.error){ e.target.disabled = false; return msg("Couldn't save: " + r.error.message); }
      ntPush(s.res, "Guest said yes. " + note(qq)); close(); GOPEN[s.res] = "Extending"; await load(true); card(v, res); };
  };
}

/* ---------- Charge the balance to the card on file (Brandon 2026-10-29; res-charge function + hub_res_charge.sql).
   Amount only, never the breakdown; Track is re-read live and the person confirms the exact amount first. */
const chargeBtn = s => B.canCharge && s.status !== "Cancelled" && (s.balance || 0) > 0
  ? `<button class="btn small" data-charge="1" style="margin-left:auto">💳 Charge balance</button>` : "";
async function fnCall(body){
  const r = await sb.functions.invoke("res-charge", { body });
  if(!r.error) return r.data || {};
  try { return await r.error.context.json(); } catch(_) { return { ok:false, error:"Couldn't reach the hub. Try again." }; }
}
async function charge(s, v, res){
  document.getElementById("rchm")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="modal on" id="rchm" style="z-index:60"><div class="card" style="text-align:left">
    <h3 style="margin:0 0 8px">💳 Charge the balance</h3><div id="rch_b"><p class="muted">Checking the balance in Track…</p></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn small" id="rch_x">Cancel</button><button class="btn small primary" id="rch_go" style="display:none"></button></div></div></div>`);
  const m = document.getElementById("rchm"), body = m.querySelector("#rch_b"), go = m.querySelector("#rch_go"), close = () => m.remove();
  m.querySelector("#rch_x").onclick = close; m.onclick = e => { if(e.target === m) close(); };
  const q = await fnCall({ action:"quote", res:s.res });
  if(!q.ok) return body.innerHTML = `<p>${esc(q.error || "Couldn't check Track.")}</p>`;
  if(!q.card) return body.innerHTML = `<p>There is no card on file in Track for this stay, so the hub can't charge it.</p>`;
  if(!(q.balance > 0)) return body.innerHTML = `<p>The balance in Track is $0 — nothing to charge.</p>`;
  const amt = Number(q.balance).toFixed(2);
  body.innerHTML = `<p style="margin:0 0 6px"><b>${esc(s.unit || "")} · ${esc(s.guest || "")}</b> · Res #${esc(s.res)}</p>
    <p style="font-size:22px;margin:6px 0"><b>$${esc(Number(amt).toLocaleString("en-US", { minimumFractionDigits:2 }))}</b></p>
    <p class="muted" style="margin:0">This is the balance in Track right now. The guest's card on file in Track is charged straight away, and it's logged on this stay's history with your name.</p>`;
  go.style.display = ""; go.textContent = `Charge $${Number(amt).toLocaleString("en-US", { minimumFractionDigits:2 })}`;
  go.onclick = async () => {
    go.disabled = true; m.querySelector("#rch_x").disabled = true; go.textContent = "Charging…";
    const c = await fnCall({ action:"charge", res:s.res, amount:Number(amt) });
    m.querySelector("#rch_x").disabled = false; m.querySelector("#rch_x").textContent = "Close"; go.style.display = "none";
    body.innerHTML = c.ok ? `<p>✅ Charged <b>$${esc(Number(c.charged).toLocaleString("en-US", { minimumFractionDigits:2 }))}</b> to the card on file.${c.payment ? ` Track payment #${esc(c.payment)}.` : ""}</p><p class="muted" style="margin:0">It shows in Track now; the check list catches up on the next pull.</p>`
      : `<p>${c.unknown ? "⚠️" : "❌"} ${esc(c.error || "Not charged.")}</p>`;
    m.querySelector("#rch_x").onclick = async () => { close(); await load(true); card(v, res); };
  };
}

/* ---------- + Start a check list (Brandon 2026-11-06): type a Track res #. Already in the hub = open it; otherwise res_pull.py on the office PC
   reads that one stay from Track (hub_res_pull.sql, about a minute) and then it opens. Track can't be booked from here: book in Track first. */
function startList(){
  document.getElementById("rnewm")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="modal on" id="rnewm"><div class="card" style="text-align:left;max-width:440px">
    <h3 style="margin:0 0 6px">Start a check list</h3>
    <p class="muted" style="margin:0 0 10px">Book it in Track first, then type its reservation number. If the hub doesn't have it yet, it gets it from Track now (about a minute).</p>
    <label class="field"><span>Track reservation #</span><input id="rnew_q" inputmode="numeric" autocomplete="off" placeholder="e.g. 321439"></label>
    <div id="rnew_b" style="margin-top:8px"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn small" id="rnew_x" type="button">Cancel</button><button class="btn small primary" id="rnew_go" type="button">Start</button></div></div></div>`);
  const m = document.getElementById("rnewm"), q = m.querySelector("#rnew_q"), body = m.querySelector("#rnew_b"), go = m.querySelector("#rnew_go");
  let stop = false; const close = () => { stop = true; m.remove(); };
  m.querySelector("#rnew_x").onclick = close; m.onclick = e => { if(e.target === m) close(); };
  const say = (h, bad) => body.innerHTML = `<p style="margin:0;${bad ? "color:var(--red,#c0392b)" : ""}">${h}</p>`;
  const open = res => { close(); location.hash = "#/reservations/" + encodeURIComponent(res); };
  const has = res => B && B.stays.some(s => String(s.res) === res);
  q.onkeydown = e => { if(e.key === "Enter") go.click(); }; setTimeout(() => q.focus(), 30);
  go.onclick = async () => {
    const res = (q.value || "").replace(/\D/g, "");
    if(!/^\d{3,9}$/.test(res)) return say("Type the Track reservation number (numbers only).", true);
    go.disabled = true; q.disabled = true; say("Looking for #" + esc(res) + "…");
    const again = () => { go.disabled = false; q.disabled = false; };
    try {
      if(has(res) || (await load(true), has(res))) return open(res);
      const r = await sb.rpc("res_pull_request", { p_res:res });
      if(r.error){ again(); return say(esc(window.niceErr ? niceErr(r.error) : r.error.message), true); }
      say("Getting #" + esc(res) + " from Track… This usually takes under a minute. You can leave this open.");
      const t0 = Date.now();
      while(!stop && Date.now() - t0 < 4 * 60000){
        await new Promise(ok => setTimeout(ok, 4000)); if(stop) return;
        const st = await sb.rpc("res_pull_status", { p_id:r.data });
        const d = st.data || {};
        if(d.status === "done"){ await load(true);
          if(has(res)) return open(res);
          again(); return say("Got #" + esc(res) + " from Track, but it doesn't get a check list here (for example a lease or a stay the hub leaves out).", true); }
        if(d.status === "not_found" || d.status === "failed"){ again(); return say(esc(d.note || "Couldn't get it from Track."), true); }
      }
      if(!stop){ again(); say("Still waiting on the office computer. It will show on Check lists as soon as it's in. Try again in a few minutes.", true); }
    } catch(e){ again(); say(esc(window.niceErr ? niceErr(e) : e.message), true); }
  };
}

/* ---------- Returning guests (Janae, Bugs & upgrades #5, Brandon 2026-11-23): look up a caller while on the phone + guests coming back.
   Search = Edge Function guest-lookup (phone / email / name live in Track's contacts, res # in the hub copy) -> guest_find();
   list = guest_returning(days). Data = mkt_guests (every Track guest since 2020, rebuilt nightly): stays, reviews, VIP / do not rent. */
const GV = { days:30, q:"", res:null, open:{} };
const CHN = { airbnb:"Airbnb", vrbo:"Vrbo", direct:"Direct", other:"Other site" };
function gvCard(g){ const S = (g.stays_j || []).slice().sort((a, b) => String(b[0]).localeCompare(String(a[0]))), t = B && B.today || new Date().toISOString().slice(0, 10);
  const next = S.filter(x => !x[6] && x[0] >= t).slice(-1)[0], open = GV.open[g.contact];
  const flags = [g.vip ? `<span class="pill blue">VIP</span>` : "", g.excluded === "dnr" ? `<span class="pill red">Do not rent</span>` : g.excluded ? `<span class="pill amber">${esc(g.excluded)}</span>` : "",
    g.low ? `<span class="pill red">${g.low} low review${g.low > 1 ? "s" : ""}</span>` : "", g.five ? `<span class="pill green">${g.five}× 5★</span>` : ""].join(" ");
  return `<div class="card" style="margin:0 0 10px;padding:12px 14px">
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:baseline"><b style="font-size:16px">${esc(g.name || "Guest")}</b>
      <span class="muted">${esc([g.city, g.state].filter(Boolean).join(", "))}</span> ${flags}
      <a class="muted" style="margin-left:auto;font-size:12.5px" href="https://moosemanagement.trackhs.com/crm/contacts/view/${encodeURIComponent(g.contact)}/" target="_blank" rel="noopener">Track contact ↗</a></div>
    <div style="margin:6px 0;font-size:14px"><b>${g.past || 0}</b> past stay${g.past === 1 ? "" : "s"}${g.first_in ? ` since ${esc(dayY(g.first_in))}` : ""}${g.nights ? ` · ${g.nights} nights` : ""}
      ${(g.homes || []).length ? ` · ${esc(g.homes.slice(0, 5).join(", "))}${g.homes.length > 5 ? " +" + (g.homes.length - 5) : ""}` : ""}${(g.channels || []).length ? ` · booked on ${esc(g.channels.map(c => CHN[c] || c).join(", "))}` : ""}</div>
    ${next ? `<div class="rrule ok" style="margin:4px 0">Coming back <b>${esc(day(next[0]))}</b> · ${esc(next[2] || "")} · ${next[1]} night${next[1] === 1 ? "" : "s"} · ${esc(CHN[next[3]] || next[3] || "")} · <a href="#/reservations/${encodeURIComponent(next[5])}">check list #${esc(next[5])}</a></div>` : ""}
    ${g.reviews ? `<div class="muted" style="font-size:13px">Reviews: ${g.reviews}${g.stars_avg ? ` · average ${Number(g.stars_avg).toFixed(1)}★` : ""}${g.review_excerpt ? ` · “${esc(String(g.review_excerpt).slice(0, 220))}”` : ""}</div>` : ""}
    <button type="button" class="btn small ghost" data-gvopen="${g.contact}" style="margin-top:6px">${open ? "Hide stays" : `See all ${S.length} stay${S.length === 1 ? "" : "s"}`}</button>
    ${open ? `<table style="width:100%;margin-top:6px;font-size:13.5px"><tr><th align="left">Arrive</th><th align="left">Home</th><th>Nights</th><th align="left">Booked on</th><th align="left">Res #</th></tr>
      ${S.map(x => `<tr${x[6] ? ' style="opacity:.55"' : ""}><td>${esc(dayY(x[0]))}</td><td>${esc(x[2] || "")}</td><td align="center">${x[1] ?? ""}</td><td>${esc(CHN[x[3]] || x[3] || "")}${x[6] ? " · cancelled" : ""}</td>
        <td><a href="https://moosemanagement.trackhs.com/pms/reservations/view/${encodeURIComponent(x[5])}/" target="_blank" rel="noopener">${esc(x[5])} ↗</a></td></tr>`).join("")}</table>` : ""}
  </div>`; }
/* ---------- Arrivals & departures (Kim #76, 2026-11-30; like Track's check-in report): one day's check-ins + check-outs from the check list board
   (Track reservations; cancelled left out). "✓ Checked in" = the guest's own Moose Locks code opened a door (lock_events unlock_code, who_kind stay),
   so only homes on Moose Locks show it (Brivo homes don't report here). Tap a row = its check list. */
const AD = { day:null };
async function arrivalsView(v){
  if(!B) { try { await load(); } catch(e){} }
  const day = AD.day || (B && B.today) || new Date().toLocaleDateString("en-CA");
  const all = ((B && B.stays) || []).filter(s => s.status !== "Cancelled");
  const arr = all.filter(s => s.arrive === day), dep = all.filter(s => s.depart === day), inH = all.filter(s => s.arrive < day && s.depart > day);
  let used = {};
  try { const ids = [...new Set(arr.map(s => String(s.res)))]; if(ids.length){
      const ev = await sb.from("lock_events").select("who_id,at").eq("kind", "unlock_code").eq("who_kind", "stay").in("who_id", ids).gte("at", day + "T00:00:00-07:00").order("at");
      (ev.data || []).forEach(e => { if(!used[e.who_id]) used[e.who_id] = e.at; }); } } catch(e){}
  const tm = t => new Date(t).toLocaleTimeString([], { hour:"numeric", minute:"2-digit" });
  const fd = d => new Date(d + "T12:00:00").toLocaleDateString([], { weekday:"long", month:"long", day:"numeric" });
  const shift = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toLocaleDateString("en-CA"); };
  const ppl = s => { const o = s.occ || {}; return [o.adults ? o.adults + " adult" + (o.adults === 1 ? "" : "s") : "", o.children ? o.children + " kid" + (o.children === 1 ? "" : "s") : "", o.pets ? o.pets + " pet" + (o.pets === 1 ? "" : "s") : ""].filter(Boolean).join(", "); };
  const left = s => (s.steps || []).filter(t => !t.opt && !t.done).length;
  const row = (s, kind) => `<a class="adrow" href="#/reservations/${encodeURIComponent(s.res)}">
      <div class="adh"><b>${esc(s.unit || "")}</b><span class="kpill k-${kindOf(s)}">${esc(KIND[kindOf(s)] || "")}</span>
        ${kind === "a" ? (used[String(s.res)] ? `<span class="pill green" title="The guest's own code opened a door">✓ Checked in ${tm(used[String(s.res)])}</span>` : "") : ""}</div>
      <div>${esc(s.guest || "Guest")} <span class="muted">· ${esc(String(s.res))}</span></div>
      <div class="muted" style="font-size:12.5px">${kind === "a" ? `${s.nights || "?"} night${s.nights === 1 ? "" : "s"} · leaves ${esc(new Date(s.depart + "T12:00:00").toLocaleDateString([], { month:"short", day:"numeric" }))}` : `arrived ${esc(new Date(s.arrive + "T12:00:00").toLocaleDateString([], { month:"short", day:"numeric" }))}`}${ppl(s) ? " · " + esc(ppl(s)) : ""}${s.chan !== "owner" && left(s) ? ` · <span style="color:var(--amber,#b45309)">${left(s)} check list step${left(s) === 1 ? "" : "s"} left</span>` : ""}</div></a>`;
  const lockHomes = arr.length && Object.keys(used).length < arr.length;
  const sort = L => L.slice().sort((p, q) => String(p.unit || "").localeCompare(String(q.unit || ""), undefined, { numeric:true }));
  v.innerHTML = `<style>.adrow{display:block;padding:10px 12px;border:1px solid var(--line,#e5e7eb);border-radius:12px;margin:8px 0;color:inherit;text-decoration:none;background:var(--card,#fff)}
    .adrow:hover{border-color:var(--green,#2f6b3a)} .adh{display:flex;gap:8px;align-items:center;flex-wrap:wrap} .adcols{display:grid;grid-template-columns:1fr 1fr;gap:16px} @media(max-width:760px){.adcols{grid-template-columns:1fr}}</style>
    <div class="page rlk" style="max-width:1200px"><p><a href="#/reservations">← Check lists</a></p>
    <h2 style="margin:4px 0">Arrivals &amp; departures</h2>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0 4px">
      <button class="btn small" data-adday="${shift(day, -1)}">‹ Day before</button>
      <button class="btn small ${day === (B && B.today) ? "primary" : ""}" data-adday="${(B && B.today) || ""}">Today</button>
      <button class="btn small" data-adday="${shift((B && B.today) || day, 1)}">Tomorrow</button>
      <button class="btn small" data-adday="${shift(day, 1)}">Day after ›</button>
      <input type="date" id="adpick" value="${esc(day)}" style="max-width:170px"></div>
    <p class="muted" style="margin:0 0 10px"><b>${esc(fd(day))}</b> · ${arr.length} arriving · ${dep.length} leaving · ${inH.length} staying through. From Track reservations (cancelled stays and long-term leases left out). Tap one for its check list.</p>
    <div class="adcols"><div><h3 style="margin:8px 0">🛬 Arriving (${arr.length})</h3>${sort(arr).map(s => row(s, "a")).join("") || `<p class="muted">No check-ins.</p>`}
      ${arr.length ? `<p class="muted" style="font-size:12px">✓ Checked in shows when the guest's own Moose Locks code opens a door. Homes still on Brivo don't report it here${lockHomes ? ", so no tag doesn't mean they haven't arrived" : ""}.</p>` : ""}</div>
      <div><h3 style="margin:8px 0">🛫 Leaving (${dep.length})</h3>${sort(dep).map(s => row(s, "d")).join("") || `<p class="muted">No check-outs.</p>`}</div></div></div>`;
  v.querySelectorAll("[data-adday]").forEach(b => b.onclick = () => { if(!b.dataset.adday) return; AD.day = b.dataset.adday; arrivalsView(v); });
  const pk = v.querySelector("#adpick"); if(pk) pk.onchange = () => { if(pk.value){ AD.day = pk.value; arrivalsView(v); } };
}
async function guestsView(v){
  if(!B) { try { await load(); } catch(e){} }
  const lst = await sb.rpc("guest_returning", { p_days: GV.days });
  const L = lst.error ? [] : (lst.data || []);
  const draw = () => {
    v.innerHTML = `<div class="page rlk" style="max-width:1100px"><p><a href="#/reservations">← Check lists</a></p>
    <h2 style="margin:4px 0">🔁 Returning guests</h2><p class="muted" style="margin:0 0 10px">Look up a caller while you're on the phone, and see who's coming back. Every guest since 2020 from Track, updated each night.</p>
    <div class="card" style="padding:12px 14px"><b>Look up a guest</b>
      <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap"><input id="gvq" style="flex:1;min-width:220px" placeholder="Phone, email, name or res #" value="${esc(GV.q)}" autocomplete="off">
      <button class="btn pri" id="gvgo">Look up</button></div><div id="gvres" style="margin-top:10px">${GV.res == null ? "" : GV.res}</div></div>
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:16px 0 8px"><h3 style="margin:0">Coming back in the next</h3>
      ${[14, 30, 60, 90].map(d => `<button class="rchip ${GV.days === d ? "on" : ""}" data-gvd="${d}">${d} days</button>`).join("")}<span class="muted">${L.length} guest${L.length === 1 ? "" : "s"} who stayed with us before</span></div>
    ${lst.error ? `<div class="card"><p class="muted">Couldn't load: ${esc(lst.error.message)}</p></div>` : L.length ? L.map(gvCard).join("") : `<div class="card"><p class="muted">No returning guests booked in the next ${GV.days} days.</p></div>`}
    <p class="muted" style="font-size:12.5px">Source: Track reservations + contacts (stays since 2020, owner stays left out) and guest reviews; rebuilt every night. Phone and email searches ask Track live.</p></div>`;
    const go = async () => { GV.q = $("#gvq").value.trim(); if(GV.q.length < 3){ GV.res = `<p class="muted">Type at least 3 letters or numbers.</p>`; return draw(); }
      $("#gvres").innerHTML = `<p class="muted">Looking…</p>`;
      const r = await sb.functions.invoke("guest-lookup", { body:{ q: GV.q } });
      const d = r.data || {};
      if(r.error || !d.ok){ GV.res = `<p class="muted">Couldn't look that up: ${esc(d.error || (r.error && r.error.message) || "error")}</p>`; return draw(); }
      GV.found = d.guests || [];
      GV.extra = ((d.track_only || []).length ? `<p class="muted" style="font-size:13px">In Track with no stays since 2020: ${d.track_only.map(o => esc(o.name || "(no name)")).join(", ")}</p>` : "") +
        (d.track_error ? `<p class="muted" style="font-size:12.5px">Track search didn't answer (${esc(d.track_error)}); names and res #s still work.</p>` : "");
      GV.res = (GV.found.length ? GV.found.map(gvCard).join("") : `<p class="muted">No past stays found for “${esc(GV.q)}”.</p>`) + GV.extra;
      draw(); };
    $("#gvgo").onclick = go; $("#gvq").onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); go(); } };
    v.querySelectorAll("[data-gvd]").forEach(b => b.onclick = () => { GV.days = +b.dataset.gvd; guestsView(v); });
    v.querySelectorAll("[data-gvopen]").forEach(b => b.onclick = () => { const c = b.dataset.gvopen; GV.open[c] = !GV.open[c];
      if(GV.found && GV.found.length) GV.res = GV.found.map(gvCard).join("") + (GV.extra || "");
      draw(); });
  };
  draw();
}
/* ---------- Asana check (Brandon 2026-11-09: "go through asana once more on the checklists and make sure all the work is accounted for").
   res_asana_snap = what each stay's Asana Rental Checklist shows done (res_asana_compare.py after every Asana pull); the hub side comes
   from prep() (manual + auto ticks), so only real gaps show. "Looked at" = res_asana_look (append-only). */
async function asanaCheck(v){
  v.innerHTML = `<div class="page rpage"><p class="muted">Loading…</p></div>`;
  try { await load(true); } catch(e){ v.innerHTML = `<div class="page"><div class="card"><p>Couldn't load: ${esc(e.message)}</p></div></div>`; return; }
  if(!B){ location.hash = "#/home"; return; }
  const [sn, lk, rn] = await Promise.all([sb.from("res_asana_snap").select("*").range(0, 4999), sb.from("res_asana_looked").select("res,item,note,by_name,at").range(0, 9999),
    sb.from("res_asana_runs").select("at,stats").order("at", { ascending:false }).limit(1)]);
  if(sn.error){ v.innerHTML = `<div class="page"><div class="card"><p>Couldn't load: ${esc(window.niceErr ? niceErr(sn.error) : sn.error.message)}</p></div></div>`; return; }
  const looked = {}; (lk.data || []).forEach(r => looked[r.res + "|" + r.item] = r);
  const stays = {}; B.stays.forEach(s => stays[s.res] = s);
  const SD = {}; B.steps.forEach(t => SD[t.key] = t);
  const rows = [];   // one per stay with gaps
  (sn.data || []).forEach(a => {
    const s = stays[a.res];
    if(!s){ if(!a.completed) rows.push({ a, s:null, gaps:[{ item:"stay", what:"Open in Asana, but not in the hub's check lists (lease, checked out 90+ days ago, or not in Track's copy)" }] }); return; }
    const gaps = [];
    (a.done_steps || []).forEach(x => { const h = (s.steps || []).find(t => t.key === x.step);
      if(h && !h.done) gaps.push({ item:"step:" + x.step, step:h, what:"Done in Asana, not ticked in the hub", x }); });
    (a.part_steps || []).forEach(x => { const h = (s.steps || []).find(t => t.key === x.step);
      if(h && !h.done) gaps.push({ item:"part:" + x.step, step:h, what:"Started in Asana (some items ticked), not ticked in the hub", x }); });
    (a.unmapped || []).forEach(x => gaps.push({ item:"item:" + x.name, what:"Ticked in Asana, no matching hub step", x }));
    if(gaps.length) rows.push({ a, s, gaps });
  });
  let showLooked = false, fWhen = "up", fKind = "";
  const today = B.today || new Date().toISOString().slice(0, 10);
  const kindOf = g => g.item.slice(0, g.item.indexOf(":") + 1 || 99);   // step: / part: / item: / stay
  const isUp = r => !r.s || (r.s.depart || r.s.arrive || "") >= today;
  const draw = () => {
    const all = rows.map(r => ({ ...r, g:r.gaps.filter(g => (showLooked || !looked[r.a.res + "|" + g.item]) && (!fKind || kindOf(g) === fKind)) })).filter(r => r.g.length);
    const nUp = all.filter(isUp).length, nPast = all.length - nUp;
    const list = all.filter(r => fWhen === "all" || (fWhen === "up") === isUp(r))
      .sort((x, y) => { const ux = isUp(x), uy = isUp(y), ax = (x.s && x.s.arrive) || "9", ay = (y.s && y.s.arrive) || "9";
        return ux !== uy ? (ux ? -1 : 1) : ux ? (ax < ay ? -1 : 1) : (ax > ay ? -1 : 1); });   // upcoming soonest first, then past newest first
    const nG = list.reduce((n, r) => n + r.g.length, 0), nL = Object.keys(looked).length;
    const run = (rn.data || [])[0];
    v.innerHTML = `<div class="page rpage"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><a class="btn small" href="#/reservations">← Back</a><h2 style="margin:0">Asana check</h2></div>
      <p class="muted">Work the team ticked in Asana's Rental Checklists that the hub check list doesn't show as done. Auto ticks from Track, Breezeway and the rest already count.
      Fix each one on the check list (tick it, or leave it open if it really isn't done), then press <b>Looked at</b>. Asana read ${esc(run ? when(run.at) : "–")}${run && run.stats ? ` · ${run.stats.stays} Asana check lists` : ""}.</p>
      <div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><b>${list.length} stays · ${nG} items to look at</b>
        <select id="raq_w" style="width:auto"><option value="up"${fWhen === "up" ? " selected" : ""}>Here now + upcoming (${nUp})</option><option value="past"${fWhen === "past" ? " selected" : ""}>Checked out (${nPast})</option><option value="all"${fWhen === "all" ? " selected" : ""}>All</option></select>
        <select id="raq_k" style="width:auto"><option value="">Every kind</option><option value="step:"${fKind === "step:" ? " selected" : ""}>Done in Asana, not in hub</option><option value="part:"${fKind === "part:" ? " selected" : ""}>Started in Asana</option><option value="stay"${fKind === "stay" ? " selected" : ""}>No hub check list</option></select>
        <label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="raq_l" ${showLooked ? "checked" : ""} style="width:auto"> Show ones already looked at (${nL})</label></div>
      ${list.map(r => { const s = r.s, a = r.a;
        return `<div class="card"><div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:6px">
          <b>${esc(s ? (s.unit || "") + " · " + (s.guest || "") : "Res #" + a.res)}</b><span class="muted">#${esc(a.res)}${s ? ` · arrives ${esc(day(s.arrive))}` : ""} · Asana: ${esc(a.section || "-")}${a.completed ? " (completed)" : ""}</span>
          <span style="flex:1"></span>${s ? `<a class="btn small" href="#/reservations/${encodeURIComponent(a.res)}">Open check list</a>` : ""}${a.link ? `<a class="btn small" href="${esc(a.link)}" target="_blank" rel="noopener">Asana ↗</a>` : ""}</div>
          ${r.g.map(g => { const lo = looked[a.res + "|" + g.item];
            return `<div style="display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--line,#e5e5e5)">
              <div style="flex:1;min-width:0"><div><b>${esc(g.step ? (g.step.grp ? g.step.grp + ": " : "") + g.step.label : (g.x && g.x.name) || "")}</b> <span class="pill amber">${esc(g.what)}</span></div>
              ${g.x && g.x.items ? `<div class="muted" style="font-size:12.5px">Asana: ${esc(g.x.items.join(" · "))}${g.x.by ? ` — ${esc(g.x.by)}` : ""}${g.x.at ? `, ${esc(when(g.x.at))}` : ""}</div>` : ""}
              ${g.x && g.x.done ? `<div class="muted" style="font-size:12.5px">Ticked in Asana: ${esc(g.x.done.join(" · "))}<br>Not ticked: ${esc(g.x.open.join(" · "))}</div>` : ""}
              ${g.x && g.x.name && !g.step ? `<div class="muted" style="font-size:12.5px">${g.x.by ? esc(g.x.by) : ""}${g.x.at ? `, ${esc(when(g.x.at))}` : ""}</div>` : ""}
              ${lo ? `<div class="muted" style="font-size:12px">✓ Looked at by ${esc(lo.by_name)} ${esc(when(lo.at))}${lo.note ? `: ${esc(lo.note)}` : ""}</div>` : ""}</div>
              ${lo ? "" : `<button class="btn small" type="button" data-raq="${esc(a.res)}" data-it="${esc(g.item)}">Looked at</button>`}</div>`; }).join("")}</div>`; }).join("")
      || `<div class="card"><p class="muted">Everything done in Asana shows as done in the hub. 🎉</p></div>`}</div>`;
    v.querySelector("#raq_l").onchange = e => { showLooked = e.target.checked; draw(); };
    v.querySelector("#raq_w").onchange = e => { fWhen = e.target.value; draw(); };
    v.querySelector("#raq_k").onchange = e => { fKind = e.target.value; draw(); };
    v.querySelectorAll("[data-raq]").forEach(b => b.onclick = async () => {
      const note = await mmAsk("Anything to note? (optional — e.g. \"ticked it\", \"not really done\")", "");
      if(note === null) return;
      b.disabled = true;
      const r = await sb.rpc("res_asana_look", { p_res:b.dataset.raq, p_item:b.dataset.it, p_note:note || null });
      if(r.error){ b.disabled = false; await mmAlert(window.niceErr ? niceErr(r.error) : r.error.message); return; }
      looked[b.dataset.raq + "|" + b.dataset.it] = { by_name:"you", at:new Date().toISOString(), note };
      const y = window.scrollY; draw(); window.scrollTo(0, y); });
  };
  draw();
}

/* ---------- Held up report: open check lists by what holds them up */
async function held(v){
  v.innerHTML = `<div class="page rpage"><p class="muted">Loading…</p></div>`;
  try { await load(true); } catch(e){ v.innerHTML = `<div class="page"><div class="card"><p>Couldn't load: ${esc(e.message)}</p></div></div>`; return; }
  if(!B){ v.innerHTML = `<div class="page"><div class="card"><h2>No access</h2><p class="muted">This desk isn't on your teams. Ask Brandon or Kim.</p></div></div>`; return; }
  const open = B.stays.filter(s => s.stage === "in_progress" || s.stage === "cancelling"), by = {};
  open.forEach(s => [...s.blockers, ...s.waiting].forEach(b => (by[b] = by[b] || []).push(s)));
  v.innerHTML = `<div class="page rpage"><div style="display:flex;align-items:center;gap:10px"><a class="btn small" href="#/reservations">← Back</a><h2 style="margin:0">Held up reservations</h2></div>${fresh()}
    <p class="muted">${open.length} open check lists · ${open.filter(s => s.blockers.length || s.waiting.length).length} held up. A stay shows under every step it is waiting on.</p>
    ${Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([b, ss]) => `<div class="card"><h3 style="margin:0 0 6px">${esc(b)} <span class="pill amber">${ss.length}</span></h3>
      ${ss.sort((x, y) => x.arrive < y.arrive ? -1 : 1).map(s => `<a class="rrow" href="#/reservations/${encodeURIComponent(s.res)}"><span class="u">${esc(s.unit || "")}</span><span class="g">${esc(s.guest || "#" + s.res)}</span><span class="d">arrives ${esc(day(s.arrive))}</span></a>`).join("")}</div>`).join("")
      || `<div class="card"><p class="muted">Nothing is held up.</p></div>`}</div>`;
}

/* ---------- check list as a pop-up (Brandon 2026-11-03: "when you click onto a check list we would like it to pop up as a pop up window").
   The address stays #/reservations/<res #> (links, Penny's nudge). The list (or Held up report) stays underneath with its filters + scroll;
   closing redraws it only when something was saved. */
let UNDER = null;
const underOk = v => UNDER && UNDER.node && UNDER.node.isConnected && v.contains(UNDER.node);
const scrollKeep = v => { const els = [document.scrollingElement, v, v.parentElement].filter(Boolean), tops = els.map(e => e.scrollTop); return () => els.forEach((e, i) => e.scrollTop = tops[i]); };
function popClose(go){ const p = document.getElementById("rpop"); if(p) p.remove(); document.body.classList.remove("rpopen");
  if(go) location.hash = UNDER && UNDER.kind === "held" ? "#/reservations/held" : "#/reservations"; }
/* ---------- Returning guests (2026-11-23, build item fb-5, Brandon: "yes, start the returning guest one"). hub_res_returning.sql:
   res_returning(from, to) = guests with an earlier stay who have one arriving; res_guest_history(res) = one stay's guest (past stays,
   reviews, VIP / do-not-rent); res_guest_find(name). Source = mkt_guests (Track contacts + stays since 2020, rebuilt each morning;
   no emails/phones/money). Reservations desk only; names only for people who see guest names. ---------- */
let RG = { at:0, map:{}, list:[] };
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const rgIso = d => d.toISOString().slice(0, 10);
async function rgLoad(force){
  if(!force && Date.now() - RG.at < 600000) return RG;
  const t = new Date(), f = new Date(t - 60 * 864e5), to = new Date(+t + 330 * 864e5);
  try { const r = await sb.rpc("res_returning", { p_from: rgIso(f), p_to: rgIso(to) });
    if(!r.error){ RG = { at: Date.now(), list: r.data || [], map: {} }; RG.list.forEach(x => RG.map[String(x.res)] = x); } } catch(e){}
  return RG; }
function rgPill(res){ const x = RG.map[String(res)]; if(!x) return "";
  return `<span class="pill green" title="Stayed with us before: ${esc(x.past)} time${x.past > 1 ? "s" : ""}, last ${esc(dayY(x.last_in))} at ${esc(x.last_home || "")}">↩ ${esc(ord(x.past + 1))} stay</span>`; }
const rgSite = c => ({ airbnb:"Airbnb", vrbo:"Vrbo", direct:"Direct", other:"Other site" })[c] || c || "";
function rgStars(g){ if(!g.reviews) return `<span class="muted">no reviews from them</span>`;
  return `${g.stars_avg != null ? `<b>${(+g.stars_avg).toFixed(1)}★</b> average · ` : ""}${g.reviews} review${g.reviews > 1 ? "s" : ""}${g.five ? ` · ${g.five}×5★` : ""}${g.low ? ` · <span style="color:var(--red)">${g.low} low (3★ or less)</span>` : ""}`; }
function rgStays(list, here){
  const rows = list.map(st => `<tr${st.cancelled ? ' style="opacity:.55"' : ""}><td>${esc(dayY(st.arrive))}</td><td>${esc(st.nights)} nights</td><td><b>${esc(st.home)}</b>${here && st.home === here ? ' <span class="pill green">same home</span>' : ""}</td><td>${esc(rgSite(st.site))}</td><td>${st.cancelled ? "cancelled" : `<a href="#/reservations/${encodeURIComponent(st.res)}" title="Open its check list (if it's still in the hub)">#${esc(st.res)}</a>`}</td></tr>`).join("");
  return `<table class="rgt"><tr><th>Arrived</th><th>Stay</th><th>Home</th><th>Booked on</th><th>Res</th></tr>${rows}</table>`; }
async function rgCard(v, s){ const el = v.querySelector("#rx_rg"); if(!el) return;
  let r; try { r = await sb.rpc("res_guest_history", { p_res: +s.res }); } catch(e){ return; }
  if(r.error || !r.data || !r.data.found) return;
  const g = r.data, now = new Date().toISOString().slice(0, 10), here = s.arrive || now;
  const past = g.stays.filter(x => !x.cancelled && x.arrive < here), next = g.stays.filter(x => !x.cancelled && x.arrive > here);
  const where = [g.city, g.state, g.country && g.country !== "US" ? g.country : ""].filter(Boolean).join(", ");
  if(!past.length && !next.length && !g.excluded){ el.innerHTML = `<div class="rmoney"><span class="muted">Guest</span><span>First stay with us${where ? ` · from ${esc(where)}` : ""}</span></div>`; return; }
  el.innerHTML = `<details class="rgbox"${past.length ? " open" : ""}><summary><b>${past.length ? `↩ Returning guest: ${esc(ord(past.length + 1))} stay with us` : "Guest"}</b>
      ${g.vip ? ' <span class="pill blue">VIP</span>' : ""}${g.excluded ? ` <span class="pill red">${esc(g.excluded === "dnr" ? "Do not rent" : g.excluded)}</span>` : ""}
      <span class="muted"> · ${past.length ? `first stayed ${esc(dayY(g.first_in))}` : "no earlier stays"}${where ? ` · from ${esc(where)}` : ""}</span></summary>
    <div class="rgin"><div>${rgStars(g)}${g.max_people ? ` · groups up to ${esc(g.max_people)}` : ""}${g.pets ? " · has brought a pet" : ""}</div>
      ${g.review_excerpt ? `<div class="rgq">“${esc(g.review_excerpt)}”</div>` : ""}
      ${past.length ? `<div class="muted" style="margin-top:6px">Earlier stays</div>${rgStays(past, s.unit)}` : ""}
      ${next.length ? `<div class="muted" style="margin-top:6px">Also booked</div>${rgStays(next, s.unit)}` : ""}
      <div class="muted" style="font-size:12px;margin-top:4px">From Track guest stays since 2020 (owner stays and leases left out), updated each morning.</div></div></details>`; }
async function returningView(v){
  const days = +(sessionStorage.getItem("rg_days") || 60);
  v.innerHTML = `<div class="page rpage"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><a class="btn small" href="#/reservations">← Back</a><h2 style="margin:0;flex:1">Returning guests</h2></div>
    <div class="card"><b>Look up a guest</b> <span class="muted" style="font-size:12.5px">· type a name while they're on the phone</span>
      <input id="rg_q" type="search" placeholder="First and/or last name" autocomplete="off" style="margin-top:6px"><div id="rg_r"></div></div>
    <div class="card"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="flex:1">Arriving and have stayed with us before</b>
      ${[14, 30, 60, 120, 330].map(n => `<button type="button" class="btn small${n === days ? " primary" : ""}" data-rgd="${n}">Next ${n} days</button>`).join("")}</div><div id="rg_l" class="muted">Loading…</div></div></div>`;
  v.querySelectorAll("[data-rgd]").forEach(b => b.onclick = () => { sessionStorage.setItem("rg_days", b.dataset.rgd); returningView(v); });
  let tm; const q = v.querySelector("#rg_q"), out = v.querySelector("#rg_r");
  q.oninput = () => { clearTimeout(tm); tm = setTimeout(async () => { const t = q.value.trim(); if(t.length < 3){ out.innerHTML = ""; return; }
    const r = await sb.rpc("res_guest_find", { p_q: t }); if(q.value.trim() !== t) return;
    if(r.error){ out.innerHTML = `<p class="muted">${esc(window.niceErr ? niceErr(r.error) : r.error.message)}</p>`; return; }
    const G = r.data || [];
    out.innerHTML = G.length ? G.map(g => { const ok = g.stays.filter(x => !x.cancelled), where = [g.city, g.state].filter(Boolean).join(", ");
      return `<details class="rgbox"><summary><b>${esc(g.name)}</b>${g.vip ? ' <span class="pill blue">VIP</span>' : ""}${g.excluded ? ' <span class="pill red">Do not rent</span>' : ""}
        <span class="muted"> · ${ok.length} stay${ok.length === 1 ? "" : "s"}${ok[0] ? `, latest ${esc(dayY(ok[0].arrive))} at ${esc(ok[0].home)}` : ""}${where ? ` · ${esc(where)}` : ""}</span></summary>
        <div class="rgin"><div>${rgStars(g)}</div>${g.review_excerpt ? `<div class="rgq">“${esc(g.review_excerpt)}”</div>` : ""}${rgStays(g.stays, "")}</div></details>`; }).join("")
      : `<p class="muted">No past guest by that name (stays since 2020).</p>`; }, 300); };
  q.focus();
  await rgLoad(true); const t0 = new Date().toISOString().slice(0, 10), t1 = new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
  const L = RG.list.filter(x => x.arrive >= t0 && x.arrive <= t1), el = v.querySelector("#rg_l"); if(!el) return;
  el.classList.remove("muted");
  el.innerHTML = L.length ? `<table class="rgt"><tr><th>Arrives</th><th>Guest</th><th>Home</th><th>Stays</th><th>Last time</th><th>Reviews</th></tr>${L.map(x => `<tr>
      <td>${esc(dayY(x.arrive))}<div class="muted">${esc(x.nights)} nights · ${esc(rgSite(x.site))}</div></td>
      <td><a href="#/reservations/${encodeURIComponent(x.res)}"><b>${esc(x.name || "#" + x.res)}</b></a>${x.vip ? ' <span class="pill blue">VIP</span>' : ""}${x.excluded ? ' <span class="pill red">Do not rent</span>' : ""}</td>
      <td><b>${esc(x.home)}</b>${x.same_home ? ' <span class="pill green">same home</span>' : ""}</td><td>${esc(ord(x.past + 1))} stay</td>
      <td>${esc(dayY(x.last_in))}<div class="muted">${esc(x.last_home || "")}</div></td><td>${rgStars(x)}</td></tr>`).join("")}</table>`
    : `<p class="muted">No returning guests arriving in the next ${days} days.</p>`; }
async function popOpen(v, res){
  if(!underOk(v)){ await queue(v); UNDER = { kind:"queue", node:v.firstElementChild, b:B }; }
  if(!document.getElementById("rpop")) UNDER.keep = scrollKeep(v);   // where the list was when the pop-up opened
  let p = document.getElementById("rpop");
  if(!p){ p = document.createElement("div"); p.id = "rpop"; p.className = "rpop";
    p.innerHTML = `<div class="rpbox" role="dialog" aria-modal="true" aria-label="Check list"><button class="rpx" type="button" aria-label="Close" title="Close (Esc)">✕</button><div class="rpin"></div></div>`;
    document.body.appendChild(p);
    p.addEventListener("click", e => { if(e.target === p) popClose(true); });
    p.querySelector(".rpx").onclick = () => popClose(true); }
  document.body.classList.add("rpopen");
  const box = p.querySelector(".rpin"); box.innerHTML = ""; p.scrollTop = 0;
  await card(box, res); p.scrollTop = 0;
}
window.addEventListener("hashchange", () => { if(!/^#\/reservations\/\d+/.test(location.hash)) popClose(false); });
document.addEventListener("keydown", e => { if(e.key !== "Escape" || !document.getElementById("rpop")) return;
  if([...document.querySelectorAll("body > div")].some(d => d.id !== "rpop" && /z-index:\s*60/.test(d.style.cssText))) return;   // a box opened on top (charge, UAA form) closes first
  popClose(true); });
window.resCheckView = async function(v){ css(); const a = hashArg();
  if(a === "asana") return asanaCheck(v);
  if(a === "returning") return guestsView(v);
  if(a === "arrivals") return arrivalsView(v);
  if(a && a !== "held") return popOpen(v, a);
  const kind = a === "held" ? "held" : "queue";
  const back = underOk(v) && UNDER.kind === kind ? UNDER.keep || scrollKeep(v) : null;
  if(back && UNDER.b === B){ popClose(false); back(); return; }   // nothing changed: just close the pop-up
  popClose(false); await (kind === "held" ? held(v) : queue(v));
  UNDER = { kind, node:v.firstElementChild, b:B }; if(back) back(); };
})();
