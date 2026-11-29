/* guest_actions.js (2026-11-29, Brandon: QR magnets in every home): the button row + "tell us" form on guest.html.
   Fix / ran out / idea / loved it -> guest_report_add (hub_guest_reports.sql), photos -> private bucket guest-report-photos/<token>/.
   Review: Airbnb/Vrbo guests review through their app; everyone sees the Google button AND the "tell us" button the same
   (Google + FTC rules: never steer only happy guests to reviews). Deep links: #fix #supply #idea #loved #review */
(function(){
  "use strict";
  const PHONE = "435-714-6544", TEL = "tel:+14357146544", EMAIL = "hello@moosemanagement.com";
  const GOOGLE = "https://search.google.com/local/writereview?placeid=ChIJ1ynwMRNsUocR6k9xuXP2WEY";  // Moose Management Vacation Rentals (SerpApi, 2026-11-29)
  const KINDS = [["fix","🛠","Something needs fixing"],["supply","🧺","We ran out of something"],["idea","💡","An idea for this home"],["praise","💚","Something we loved"],["other","💬","Something else"]];
  const ASK = { fix:"What's not working?", supply:"What ran out or is missing?", idea:"What would make this home better?", praise:"What did you love?", other:"What would you like us to know?" };

  function css(){ return `
.gbact{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:720px;margin:14px auto 0;padding:0 14px}
.gbact button,.gbact a{appearance:none;border:1px solid var(--gbline);background:var(--gbcard);color:var(--gbink);border-radius:14px;padding:12px 6px;font:inherit;font-weight:800;font-size:13.5px;line-height:1.25;text-align:center;cursor:pointer;text-decoration:none;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:0 1px 2px rgba(20,40,20,.05)}
.gbact b{font-size:22px;line-height:1}
.gbact .hot{background:var(--gbf);color:#fff;border-color:var(--gbf)}
@media (min-width:640px){.gbact{grid-template-columns:repeat(6,1fr)}}
.gbov{position:fixed;inset:0;background:rgba(10,20,10,.55);z-index:50;display:flex;align-items:flex-end;justify-content:center}
@media (min-width:640px){.gbov{align-items:center}}
.gbsheet{background:var(--gbcard);color:var(--gbink);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px 18px 22px;box-shadow:0 -8px 30px rgba(0,0,0,.25)}
@media (min-width:640px){.gbsheet{border-radius:20px}}
.gbsheet h3{margin:0 0 4px;font-size:21px}.gbsheet .x{float:right;border:0;background:none;font-size:24px;color:var(--gbmut);cursor:pointer;line-height:1}
.gbsheet label{display:block;font-weight:800;font-size:14px;margin:12px 0 4px}
.gbsheet textarea,.gbsheet input[type=text]{width:100%;box-sizing:border-box;border:1px solid var(--gbline);border-radius:12px;padding:10px 12px;font:inherit;font-size:16px;background:var(--gbbg);color:var(--gbink)}
.gbsheet textarea{min-height:96px;resize:vertical}
.gbkinds{display:flex;flex-wrap:wrap;gap:6px}
.gbkinds button{border:1px solid var(--gbline);background:var(--gbbg);color:var(--gbink);border-radius:999px;padding:7px 12px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.gbkinds button.on{background:var(--gbf);color:#fff;border-color:var(--gbf)}
.gburg{display:flex;gap:10px;align-items:flex-start;background:#fff4e5;color:#7a4a00;border-radius:12px;padding:10px 12px;margin-top:12px;font-size:14px}
.gburg input{width:20px;height:20px;margin-top:2px;flex:none}
.gbwarn{background:#fde8e6;color:#8a1c12;border-radius:12px;padding:10px 12px;margin-top:10px;font-size:14px}
.gbwarn a{color:#8a1c12;font-weight:800}
.gbphotos{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.gbphotos span{position:relative}.gbphotos img{width:72px;height:72px;object-fit:cover;border-radius:10px;border:1px solid var(--gbline)}
.gbphotos button{position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:50%;border:0;background:#b42318;color:#fff;font-size:13px;cursor:pointer}
.gbrow2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gbsend{width:100%;margin-top:16px;padding:13px;font-size:16px!important}
.gbsmall{font-size:13px;color:var(--gbmut);margin-top:8px}
.gbrev a.gbbtn{display:block;text-align:center;margin:10px 0;padding:12px}
.gbrev .alt{background:var(--gbbg);color:var(--gbink);border:1px solid var(--gbline)}
.gbok{text-align:center;padding:20px 6px}.gbok b{font-size:44px;display:block}
@media (prefers-color-scheme:dark){.gb:not(.gblight) .gburg{background:#3a2a10;color:#f3d9a6}.gb:not(.gblight) .gbwarn{background:#3a1512;color:#f6c6c0}.gb:not(.gblight) .gbwarn a{color:#f6c6c0}}
`; }

  function shrink(file){
    return new Promise((ok, no) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const m = 1600, s = Math.min(1, m / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(b => b ? ok(b) : no(new Error("photo")), "image/jpeg", 0.82); };
      img.onerror = () => { URL.revokeObjectURL(u); no(new Error("That photo couldn't be read.")); };
      img.src = u;
    });
  }
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(36).padStart(2, "0")).join("").slice(0, 16);

  function setup(root, ctx){
    const esc = ctx.esc, C = ctx.config, token = ctx.token, gb = root.querySelector(".gb") || root;
    const st = document.createElement("style"); st.textContent = css(); document.head.appendChild(st);
    const hasWifi = !!root.querySelector("#gb-wifi"), hasEm = !!root.querySelector("#gb-emergency");
    const bar = document.createElement("div"); bar.className = "gbact";
    bar.innerHTML = (hasWifi ? `<button type="button" data-ga="wifi"><b>📶</b>Wi-Fi</button>` : "") +
      `<button type="button" data-ga="fix" class="hot"><b>🛠</b>Something need fixing?</button>
       <button type="button" data-ga="supply"><b>🧺</b>Ran out of something?</button>
       <button type="button" data-ga="review"><b>⭐</b>Leave a review</button>
       <button type="button" data-ga="idea"><b>💡</b>Ideas for this home</button>
       <a href="${TEL}"><b>📞</b>Call us</a>`;
    const anchor = gb.querySelector(".gbtimes") || gb.querySelector(".gbhero");
    anchor.insertAdjacentElement("afterend", bar);

    let ov = null, F = null;
    const close = () => { if(ov){ ov.remove(); ov = null; } if(/^#(fix|supply|idea|loved|review)$/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); };
    function sheet(html){ close(); ov = document.createElement("div"); ov.className = "gbov";
      ov.innerHTML = `<div class="gbsheet" role="dialog" aria-modal="true"><button class="x" data-gx aria-label="Close">×</button>${html}</div>`;
      gb.appendChild(ov); ov.addEventListener("click", e => { if(e.target === ov || e.target.closest("[data-gx]")) close(); }); return ov; }

    function form(kind){
      F = { kind:kind || "fix", photos:[] };
      sheet(`<h3>Tell us</h3><div class="gbsmall" style="margin-top:0">It goes straight to our team. No sign-in needed.</div>
        <label>What's this about?</label><div class="gbkinds">${KINDS.map(([k, ic, t]) => `<button type="button" data-gk="${k}">${ic} ${esc(t)}</button>`).join("")}</div>
        <label for="gwhat" id="gask"></label><textarea id="gwhat" maxlength="1500"></textarea>
        <label for="gwhere">Where in the home? <span style="font-weight:600;color:var(--gbmut)">(optional)</span></label><input type="text" id="gwhere" maxlength="120" placeholder="e.g. main bathroom, hot tub, kitchen">
        <div id="gurgbox"></div>
        <label>Photo <span style="font-weight:600;color:var(--gbmut)">(optional, helps us fix it faster)</span></label>
        <input type="file" id="gfile" accept="image/*" multiple style="font-size:14px"><div class="gbphotos" id="gph"></div>
        <label>So we can get back to you <span style="font-weight:600;color:var(--gbmut)">(optional)</span></label>
        <div class="gbrow2"><input type="text" id="gname" maxlength="80" placeholder="Your name" autocomplete="name"><input type="text" id="gcon" maxlength="120" placeholder="Phone or email" autocomplete="tel"></div>
        <div id="gerr"></div>
        <button type="button" class="gbbtn gbsend" data-gsend>Send to Moose Management</button>
        <div class="gbsmall">Rather talk? Call <a href="${TEL}">${PHONE}</a>.</div>`);
      drawKind();
    }
    function drawKind(){
      ov.querySelectorAll("[data-gk]").forEach(b => b.classList.toggle("on", b.dataset.gk === F.kind));
      ov.querySelector("#gask").textContent = ASK[F.kind];
      ov.querySelector("#gurgbox").innerHTML = F.kind === "fix" ? `<label class="gburg" style="font-weight:600"><input type="checkbox" id="gurg">
        <span><b>It's urgent</b>: no heat, no water, a leak, a door that won't lock, or we can't get in.</span></label><div id="gurgmsg"></div>` : "";
    }
    function urgMsg(on){ const m = ov && ov.querySelector("#gurgmsg"); if(!m) return;
      m.innerHTML = on ? `<div class="gbwarn">If anyone is in danger (fire, gas smell, flooding) <a href="tel:911">call 911</a> first.<br>
        For anything urgent please also call us: <a href="${TEL}">${PHONE}</a>.${hasEm ? ` <a href="#gb-emergency" data-gemer>Emergency contacts</a>` : ""}</div>` : ""; }
    function drawPhotos(){ ov.querySelector("#gph").innerHTML = F.photos.map((p, i) => `<span><img src="${p.url}" alt=""><button type="button" data-gpx="${i}" aria-label="Remove">×</button></span>`).join(""); }

    async function send(btn){
      const what = ov.querySelector("#gwhat").value.trim(), err = ov.querySelector("#gerr");
      if(what.length < 3){ err.innerHTML = `<div class="gbwarn">Tell us a little more.</div>`; return; }
      btn.disabled = true; btn.textContent = "Sending…"; err.innerHTML = "";
      const paths = [];
      for(const p of F.photos){
        const path = token + "/" + rid() + ".jpg";
        try { const r = await fetch(C.url + "/storage/v1/object/guest-report-photos/" + path, { method:"POST",
                headers:{ apikey:C.anonKey, authorization:"Bearer " + C.anonKey, "content-type":"image/jpeg", "x-upsert":"false" }, body:p.blob });
              if(r.ok) paths.push(path); } catch(e){}
      }
      let r = null;
      try { const res = await fetch(C.url + "/rest/v1/rpc/guest_report_add", { method:"POST",
          headers:{ "content-type":"application/json", apikey:C.anonKey, authorization:"Bearer " + C.anonKey },
          body:JSON.stringify({ p_token:token, p_kind:F.kind, p_what:what, p_where:ov.querySelector("#gwhere").value, p_urgent:!!(ov.querySelector("#gurg") || {}).checked,
            p_name:ov.querySelector("#gname").value, p_contact:ov.querySelector("#gcon").value, p_photos:paths }) });
        if(res.ok) r = await res.json(); } catch(e){}
      if(!r || !r.ok){ btn.disabled = false; btn.textContent = "Send to Moose Management";
        err.innerHTML = `<div class="gbwarn">${esc((r && r.msg) || "It didn't send. Check your signal and try again, or call us at " + PHONE + ".")}</div>`; return; }
      const urg = !!(ov.querySelector("#gurg") || {}).checked;
      sheet(`<div class="gbok"><b>${F.kind === "praise" ? "💚" : "✅"}</b><h3>Thank you!</h3>
        <p>${F.kind === "praise" ? "That made our day. We'll pass it on to the team." : F.kind === "idea" ? "Our team will look at it." : "Our team has it and will take care of it."}</p>
        ${urg ? `<div class="gbwarn" style="text-align:left">Since it's urgent, please also call us now: <a href="${TEL}">${PHONE}</a>.</div>` : ""}
        <button type="button" class="gbbtn gbsend" data-gx>Done</button></div>`);
    }

    function review(){
      sheet(`<h3>Thanks for staying with us!</h3><div class="gbrev">
        <p>Reviews help other families find a great Park City stay, and they mean a lot to our small local team.</p>
        <p><b>Booked on Airbnb or Vrbo?</b> They'll send you a review link after check-out. We'd be grateful for a review there.</p>
        <a class="gbbtn" href="${GOOGLE}" target="_blank" rel="noopener noreferrer">⭐ Review us on Google</a>
        <p style="margin-top:14px"><b>Something not right?</b> Tell us now and we'll fix it while you're here.</p>
        <a class="gbbtn alt" href="#fix" data-gform="fix">🛠 Tell us what to fix</a>
        <a class="gbbtn alt" href="#loved" data-gform="praise">💚 Tell us what you loved</a></div>`);
    }

    function go(what){
      if(what === "wifi"){ const d = root.querySelector("#gb-wifi"); if(d){ d.open = true; d.scrollIntoView({ behavior:"smooth", block:"start" }); } return; }
      if(what === "review") return review();
      form(what === "loved" ? "praise" : what);
    }

    root.addEventListener("click", e => {
      const a = e.target.closest("[data-ga]"); if(a){ e.preventDefault(); go(a.dataset.ga); return; }
      const f = e.target.closest("[data-gform]"); if(f){ e.preventDefault(); form(f.dataset.gform); return; }
      if(!ov) return;
      const k = e.target.closest("[data-gk]"); if(k){ F.kind = k.dataset.gk; drawKind(); return; }
      const px = e.target.closest("[data-gpx]"); if(px){ const p = F.photos.splice(+px.dataset.gpx, 1)[0]; if(p) URL.revokeObjectURL(p.url); drawPhotos(); return; }
      const s = e.target.closest("[data-gsend]"); if(s){ send(s); return; }
      if(e.target.closest("[data-gemer]")){ e.preventDefault(); close(); const d = root.querySelector("#gb-emergency"); if(d){ d.open = true; d.scrollIntoView({ behavior:"smooth" }); } }
    });
    root.addEventListener("change", async e => {
      if(e.target.id === "gurg") urgMsg(e.target.checked);
      if(e.target.id === "gfile"){ for(const file of Array.from(e.target.files || []).slice(0, 4 - F.photos.length)){
          try { const blob = await shrink(file); F.photos.push({ blob, url:URL.createObjectURL(blob) }); } catch(err){} }
        e.target.value = ""; drawPhotos(); }
    });
    document.addEventListener("keydown", e => { if(e.key === "Escape") close(); });
    const h = (location.hash || "").slice(1);
    if(/^(fix|supply|idea|loved|review)$/.test(h)) go(h);
  }
  window.GuestActions = { setup };
})();
