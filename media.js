/* media.js - photos and videos load the best way on every Moose Hub page (Brandon 2026-11-23: "we need to have photos and videos
   load the best possible in the crew desk hub as whole"). Load it early on any page: <script src="media.js?v=..."></script>.
   What it does to every <img> / <video> on the page, including ones drawn later (it watches the page):
   - Photos off screen wait until you scroll to them (loading=lazy) and are decoded off the main thread (decoding=async).
   - Track listing photos + Breezeway task photos (full 250-400 KB pictures, public on Amazon) are swapped for a WebP at the size the
     page actually shows (Supabase render/image of a copy in the public bucket img-cache, made once by the Edge Function img-cache).
   - Our public bucket photos (mkt-images) get the same resize. Airbnb photos ask Airbnb for the right width (im_w).
   - Signed photo links from our private buckets are asked for as WebP (render/image/sign, same token; about half the size).
   - Anything that fails falls back to the original photo; if that fails too, a grey "Tap to try again" box instead of a broken icon.
   - A soft grey shimmer shows while a photo loads.
   - Videos load only their first frame + length until someone presses play (preload=metadata) and play in the page on phones.
   Opt out: put data-mm-keep on the <img> (or any parent), e.g. pictures inside email designers. contentEditable areas are skipped.
   The page's own code is never changed: the original link stays in data-msrc. */
(function(){
  if(window.MMMedia) return;
  var SB = "https://ogugdhhiajebfdwpzofp.supabase.co", ST = SB + "/storage/v1";
  var FN = SB + "/functions/v1/img-cache";
  var CACHE = { "track-pm.s3.amazonaws.com":"track", "brzw-photos.s3.amazonaws.com":"bw" };
  var SIZES = [160, 320, 480, 800, 1200, 1600];
  var FAIL = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160"><rect width="240" height="160" fill="#eef0ec"/><g fill="none" stroke="#8a9584" stroke-width="5" stroke-linejoin="round"><rect x="88" y="52" width="64" height="46" rx="7"/><circle cx="120" cy="75" r="12"/></g><text x="120" y="126" font-family="Arial,sans-serif" font-size="15" fill="#5b6656" text-anchor="middle">Tap to try again</text></svg>');

  var css = document.createElement("style");
  css.textContent =
    "@keyframes mmshim{0%{background-position:100% 0}100%{background-position:0 0}}" +
    ":where(img.mm-ld){background-color:rgba(128,128,128,.12);background-image:linear-gradient(90deg,rgba(128,128,128,.10) 25%,rgba(128,128,128,.22) 45%,rgba(128,128,128,.10) 65%);background-size:300% 100%;animation:mmshim 1.3s ease-in-out infinite}" +
    ":where(img.mm-fail){cursor:pointer;object-fit:contain;background:#eef0ec}" +
    "@media (prefers-reduced-motion:reduce){:where(img.mm-ld){animation:none}}";
  (document.head || document.documentElement).appendChild(css);

  function keep(el){ return !!(el.closest && el.closest("[data-mm-keep],[contenteditable=''],[contenteditable=true]")) || document.designMode === "on"; }
  function width(img){
    var w = img.__mmw != null ? img.__mmw : 0;
    if(img.__mmw == null) try { w = img.getBoundingClientRect().width; } catch(e){}
    if(!w){ var a = parseFloat(img.getAttribute("width")); if(a) w = a; }
    if(!w){ var s = img.style && img.style.width; if(s && /px$/.test(s)) w = parseFloat(s); }
    if(!w){ var h = parseFloat(img.style && img.style.height) || parseFloat(img.getAttribute("height")); if(h) w = h * 1.5; }
    if(!w) w = 480;
    w = w * Math.min(window.devicePixelRatio || 1, 2);
    for(var i = 0; i < SIZES.length; i++) if(SIZES[i] >= w) return SIZES[i];
    return 0;   // shown bigger than 1600: keep the original
  }
  function better(src, img){
    var u; try { u = new URL(src, location.href); } catch(e){ return null; }
    if(u.protocol !== "https:") return null;
    var pre = CACHE[u.hostname];
    if(pre){
      var w = width(img); if(!w) return null;
      var p = decodeURIComponent(u.pathname).replace(/^\/+/, "").replace(/[^A-Za-z0-9._\/-]/g, "_");
      if(!p || p.indexOf("..") > -1) return null;
      return { src: ST + "/render/image/public/img-cache/" + pre + "/" + p + "?width=" + w + "&quality=72",
               fill: FN + "?u=" + encodeURIComponent(u.href) + "&w=" + w };
    }
    if(u.origin === SB && u.pathname.indexOf("/storage/v1/object/public/") === 0 && /\.(jpe?g|png|webp)$/i.test(u.pathname)){
      var w2 = width(img); if(!w2) return null;
      return { src: ST + "/render/image/public/" + u.pathname.slice("/storage/v1/object/public/".length) + "?width=" + w2 + "&quality=75" };
    }
    if(u.origin === SB && u.pathname.indexOf("/storage/v1/object/sign/") === 0 && u.searchParams.get("token") && !/\.(gif|svg|heic|heif|pdf)$/i.test(u.pathname)){
      var rest = u.pathname.slice("/storage/v1/object/sign/".length), cut = rest.indexOf("/");
      return { src: ST + "/render/image/sign/" + rest + u.search,
               sign: cut > 0 ? { bucket: decodeURIComponent(rest.slice(0, cut)), path: decodeURIComponent(rest.slice(cut + 1)), w: width(img) } : null };
    }
    if(/(^|\.)muscache\.com$/.test(u.hostname) && !u.searchParams.has("im_w")){
      var w3 = width(img); if(!w3) return null;
      u.searchParams.set("im_w", String(Math.min(w3, 1440))); return { src: u.href };
    }
    return null;
  }
  function set(img, src){ img.setAttribute("data-mset", src); img.setAttribute("src", src); }
  /* Private photos (signed links): a real small copy needs the size inside the signed token, so the page's own sign-in asks
     Supabase for a new link with that size, only when the photo is about to come on screen. Links are reused for 50 minutes. */
  var BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==", SIGNED = {};
  function client(){
    var c = window.MM_SB || window.__sb; if(c && c.storage) return c;
    try { if(typeof sb !== "undefined" && sb && sb.storage) return sb; } catch(e){}
    return null;
  }
  var IO = ("IntersectionObserver" in window) ? new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ IO.unobserve(e.target); thumb(e.target); } });
  }, { rootMargin: "600px" }) : null;
  function thumb(img){
    var d = img.__mmsign; if(!d) return; img.__mmsign = null;
    var k = d.bucket + "/" + d.path + "@" + d.w, hit = SIGNED[k];
    if(hit && Date.now() - hit.t < 50 * 60000){ set(img, hit.u); return; }
    var c = client();
    if(!c){ set(img, d.swap); return; }
    c.storage.from(d.bucket).createSignedUrl(d.path, 3600, { transform: { width: d.w, quality: 72 } }).then(function(r){
      var u = r && r.data && r.data.signedUrl;
      if(img.getAttribute("src") !== BLANK) return;                       // the page moved on to another photo
      if(u){ SIGNED[k] = { u: u, t: Date.now() }; set(img, u); } else set(img, d.swap);
    }, function(){ if(img.getAttribute("src") === BLANK) set(img, d.swap); });
  }
  function done(img){ img.classList.remove("mm-ld"); }

  function fix(img){
    if(!img || img.tagName !== "IMG") return;
    var src = img.getAttribute("src") || "";
    if(src && src === img.getAttribute("data-mset")) return;          // our own change
    if(!img.hasAttribute("loading")) img.setAttribute("loading", "lazy");
    if(!img.hasAttribute("decoding")) img.setAttribute("decoding", "async");
    img.classList.remove("mm-fail");
    if(!src || /^(data:|blob:)/.test(src)){ done(img); return; }
    img.setAttribute("data-msrc", src); img.removeAttribute("data-mstep"); img.removeAttribute("data-mfill");
    if(!img.complete || !img.naturalWidth){
      var w = img.__mmw || 0;
      if(w > 40 || !w) img.classList.add("mm-ld");
    }
    if(keep(img)) return;
    var b = better(src, img);
    if(b && b.sign && b.sign.w && client()){
      img.classList.add("mm-ld"); b.sign.swap = b.src; img.__mmsign = b.sign; set(img, BLANK);
      if(IO) IO.observe(img); else thumb(img);
      return;
    }
    if(b){ if(b.fill) img.setAttribute("data-mfill", b.fill); set(img, b.src); }
  }
  function err(img){
    var orig = img.getAttribute("data-msrc"); if(!orig) return;
    var step = +(img.getAttribute("data-mstep") || 0); img.setAttribute("data-mstep", step + 1);
    var fill = img.getAttribute("data-mfill");
    if(step === 0 && fill && img.getAttribute("src") !== fill){ set(img, fill); return; }    // make the small copy, then show it
    if(img.getAttribute("src") !== orig && step < 3){ set(img, orig); return; }              // the original photo
    done(img); img.classList.add("mm-fail"); img.setAttribute("title", "This photo didn't load. Tap to try again.");
    set(img, FAIL);
  }
  function vid(v){
    if(!v || v.tagName !== "VIDEO" || v.getAttribute("data-mvid")) return;
    v.setAttribute("data-mvid", "1");
    if(!v.hasAttribute("preload") && !v.autoplay) v.setAttribute("preload", "metadata");
    v.setAttribute("playsinline", ""); if(!v.hasAttribute("controls") && !v.autoplay && !v.muted) v.setAttribute("controls", "");
  }
  function collect(root, imgs){
    if(!root || root.nodeType !== 1) return;
    if(root.tagName === "IMG"){ imgs.push(root); return; }
    if(root.tagName === "VIDEO"){ vid(root); return; }
    var a = root.getElementsByTagName("img"); for(var i = 0; i < a.length; i++) imgs.push(a[i]);
    var v = root.getElementsByTagName("video"); for(var j = 0; j < v.length; j++) vid(v[j]);
  }
  /* all the measuring first, then all the changes: one page layout for the whole batch instead of one per photo */
  function run(imgs){
    var todo = [];
    for(var i = 0; i < imgs.length; i++){ var im = imgs[i], s = im.getAttribute("src") || "";
      if(s && s === im.getAttribute("data-mset")) continue; todo.push(im); }
    for(var k = 0; k < todo.length; k++){ try { todo[k].__mmw = todo[k].getBoundingClientRect().width; } catch(e){ todo[k].__mmw = 0; } }
    for(var n = 0; n < todo.length; n++){ fix(todo[n]); todo[n].__mmw = null; }
  }
  function scan(root){ var imgs = []; collect(root, imgs); run(imgs); }

  document.addEventListener("load", function(e){ var t = e.target; if(t && t.tagName === "IMG" && t.getAttribute("src") !== FAIL && t.getAttribute("src") !== BLANK) done(t); }, true);
  document.addEventListener("error", function(e){ var t = e.target; if(t && t.tagName === "IMG") err(t); }, true);
  document.addEventListener("click", function(e){
    var t = e.target; if(!t || t.tagName !== "IMG" || !t.classList.contains("mm-fail")) return;
    e.preventDefault(); e.stopPropagation();
    var o = t.getAttribute("data-msrc"); if(!o) return;
    t.classList.remove("mm-fail"); t.classList.add("mm-ld"); t.removeAttribute("title"); t.setAttribute("data-mstep", "2"); set(t, o);
  }, true);

  new MutationObserver(function(list){
    var imgs = [];
    for(var i = 0; i < list.length; i++){
      var m = list[i];
      if(m.type === "attributes"){ if(m.target.tagName === "IMG") imgs.push(m.target); }
      else for(var j = 0; j < m.addedNodes.length; j++) collect(m.addedNodes[j], imgs);
    }
    if(imgs.length) run(imgs);
  }).observe(document.documentElement, { childList:true, subtree:true, attributes:true, attributeFilter:["src"] });
  if(document.body) scan(document.body);
  document.addEventListener("DOMContentLoaded", function(){ scan(document.body); });

  window.MMMedia = { better: better, scan: scan };
})();

/* Text boxes (Brandon 2026-11-23 from Kim's #45, every page): each <textarea> gets the corner grabber (drag it bigger) and grows as
   you type, up to 60% of the screen, then scrolls. It never shrinks a box someone dragged bigger. A page that sets resize:none keeps
   it (the rule is :where = lowest priority). Opt out: data-mm-keep on the box or a parent. Code editors (CodeMirror) are skipped. */
(function(){
  if(window.MMText) return; window.MMText = 1;
  var st = document.createElement("style");
  st.textContent = ":where(textarea){resize:vertical;max-height:60vh;overflow-y:auto}";
  (document.head || document.documentElement).appendChild(st);
  function grow(t){
    if(!t || t.tagName !== "TEXTAREA" || !t.getClientRects().length) return;
    if(t.closest && t.closest("[data-mm-keep],.CodeMirror")) return;
    var cs = getComputedStyle(t); if(cs.resize === "none" && t.dataset.mmGrow !== "1") return;
    var max = Math.round(window.innerHeight * 0.6), need = t.scrollHeight + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    if(need > t.clientHeight + 2 && t.offsetHeight < max) t.style.height = Math.min(need, max) + "px";
  }
  document.addEventListener("input", function(e){ grow(e.target); }, true);
  document.addEventListener("focusin", function(e){ grow(e.target); }, true);
})();

/* Typing saver (Brandon 2026-12-04: "make it so control v allows the user to redo their typing" -> picked "Both").
   1) If a box you were typing in gets wiped by a page redraw or refresh (not by you pressing a button / Enter), the hub
      copies what you typed to the clipboard and shows "Your typing was saved: press Ctrl+V to put it back" (+ a button).
   2) Ctrl+Z / Ctrl+Y (and Ctrl+Shift+Z) undo and redo your typing in every hub text box, even after the page redraws the box.
   Text boxes and textareas only; never password boxes, code-like boxes, or anything inside [data-mm-keep]. Drafts sit only
   in this tab's sessionStorage for 30 minutes. */
(function(){
  if(window.__mmTyping) return; window.__mmTyping = 1;
  var TYPES = /^(text|search|email|tel|url|number|)$/i, MAXH = 60, LIVE = 30*60*1000;
  var S = {}, lastAct = 0, shown = null, pend = {};
  function box(el){
    if(!el || !el.tagName) return false;
    var t = el.tagName;
    if(t !== "TEXTAREA" && !(t === "INPUT" && TYPES.test(el.getAttribute("type") || ""))) return false;
    if(el.readOnly || el.disabled) return false;
    if(el.closest && el.closest("[data-mm-keep],.CodeMirror")) return false;
    var hint = ((el.name||"") + " " + (el.id||"") + " " + (el.getAttribute("autocomplete")||"") + " " + (el.placeholder||"")).toLowerCase();
    if(/password|passcode|one-time|otp|\bpin\b|2-step|authenticator/.test(hint)) return false;
    return true;
  }
  function sig(el){
    var lbl = el.id && !/\d{4,}/.test(el.id) ? "#" + el.id : "";
    if(!lbl) lbl = el.name ? "n:" + el.name : el.placeholder ? "p:" + el.placeholder : el.getAttribute("aria-label") ? "a:" + el.getAttribute("aria-label") : "";
    if(!lbl){ var l = el.closest("label"); if(l) lbl = "l:" + (l.textContent || "").trim().slice(0, 40); }
    return el.tagName + "|" + lbl;
  }
  function key(el){
    var s = sig(el), n = 0, all = document.querySelectorAll(el.tagName);
    for(var i = 0; i < all.length; i++){ if(all[i] === el) break; if(sig(all[i]) === s) n++; }
    return location.pathname + location.hash.split("?")[0] + "|" + s + "|" + n;
  }
  function st(k){ return S[k] || (S[k] = { h: [""], i: 0, at: 0, el: null, used: false, last: "" }); }
  function snap(k, v, force){
    var s = st(k), now = Date.now();
    if(s.h[s.i] === v) return;
    if(!force && now - s.at < 800 && s.i > 0 && s.h.length - 1 === s.i){ s.h[s.i] = v; }
    else { s.h = s.h.slice(0, s.i + 1); s.h.push(v); if(s.h.length > MAXH) s.h.shift(); s.i = s.h.length - 1; }
    s.at = now;
  }
  function saveDraft(k, v){
    try{ var d = JSON.parse(sessionStorage.getItem("mm_typing") || "{}"), now = Date.now();
      Object.keys(d).forEach(function(x){ if(now - d[x].at > LIVE) delete d[x]; });
      if(v && v.trim().length >= 3) d[k] = { v: v, at: now }; else delete d[k];
      sessionStorage.setItem("mm_typing", JSON.stringify(d)); }catch(e){}
  }
  function drafts(){ try{ return JSON.parse(sessionStorage.getItem("mm_typing") || "{}"); }catch(e){ return {}; } }
  function used(){ Object.keys(S).forEach(function(k){ S[k].used = true; }); try{ sessionStorage.removeItem("mm_typing"); }catch(e){} }
  // A tap on a button / link or Enter = the person did something on purpose (saving, sending, searching): no note after that.
  document.addEventListener("click", function(e){
    var b = e.target && e.target.closest && e.target.closest("button,a,[role=button],input[type=submit],input[type=button],[data-act],summary");
    if(b && !(b.closest && b.closest("[data-mm-typing]"))){ lastAct = Date.now(); used(); }
  }, true);
  document.addEventListener("keydown", function(e){
    if(e.key === "Enter" && !(e.target && e.target.tagName === "TEXTAREA")){ lastAct = Date.now(); used(); }
  }, true);
  document.addEventListener("submit", function(){ lastAct = Date.now(); used(); }, true);
  document.addEventListener("input", function(e){
    var el = e.target; if(!e.isTrusted || !box(el)) return;
    var k = key(el), s = st(k); s.el = el; s.used = false;
    var force = /^(insertFromPaste|deleteByCut|insertFromDrop)$/.test(e.inputType || "") || / $/.test(el.value || "");
    snap(k, el.value, force); s.last = el.value;
    clearTimeout(pend[k]); pend[k] = setTimeout(function(){ saveDraft(k, el.value); }, 400);
  }, true);
  document.addEventListener("focusin", function(e){
    var el = e.target; if(!box(el)) return;
    var k = key(el), s = st(k); s.el = el;
    if(s.i === 0 && s.h.length === 1 && el.value){ s.h[0] = el.value; s.last = el.value; }
  }, true);
  function setVal(el, v){
    var p = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(p, "value").set.call(el, v);
    try{ el.setSelectionRange(v.length, v.length); }catch(e){}
    el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  // Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z: our own history per box (it lives on when the page redraws the box).
  document.addEventListener("keydown", function(e){
    if(!(e.ctrlKey || e.metaKey) || e.altKey) return;
    var kk = (e.key || "").toLowerCase(); if(kk !== "z" && kk !== "y") return;
    var el = e.target; if(!box(el)) return;
    var k = key(el), s = S[k]; if(!s) return;
    if(el.value !== s.h[s.i]) snap(k, el.value, true);
    var redo = kk === "y" || e.shiftKey, ni = redo ? s.i + 1 : s.i - 1;
    if(ni < 0 || ni >= s.h.length) return;          // nothing of ours: the browser does its own
    e.preventDefault(); s.i = ni; s.at = 0; s.last = s.h[ni]; s.el = el;
    setVal(el, s.h[ni]); saveDraft(k, s.h[ni]);
  }, true);
  // The note: "Your typing was saved".
  function hide(){ if(shown){ shown.remove(); shown = null; } }
  function findBox(k){
    var cand = document.querySelectorAll("textarea,input");
    for(var i = 0; i < cand.length; i++){ if(box(cand[i]) && key(cand[i]) === k) return cand[i]; }
    return null;
  }
  function note(k, text){
    if(!text || text.trim().length < 3 || !document.body) return;
    try{ if(navigator.clipboard) navigator.clipboard.writeText(text).catch(function(){}); }catch(e){}
    hide();
    var d = document.createElement("div");
    d.setAttribute("data-mm-keep", "1"); d.setAttribute("data-mm-typing", "1");
    d.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:2147483000;max-width:420px;background:#1f3a12;color:#fff;border-radius:12px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.3);font:13.5px/1.35 system-ui,-apple-system,Segoe UI,sans-serif";
    var short = text.replace(/\s+/g, " ").trim(); if(short.length > 70) short = short.slice(0, 70) + "…";
    d.innerHTML = '<div style="font-weight:700;margin-bottom:3px">✍️ Your typing was saved</div>'
      + '<div style="opacity:.85;margin-bottom:7px"></div>'
      + '<div style="margin-bottom:8px">Click the box and press <b>Ctrl+V</b> to put it back, or tap the button.</div>'
      + '<button type="button" style="background:#fff;color:#1f3a12;border:0;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer;margin-right:6px">↩ Put it back</button>'
      + '<button type="button" style="background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:8px;padding:6px 10px;cursor:pointer">✕</button>';
    d.children[1].textContent = "“" + short + "”";
    var bs = d.querySelectorAll("button");
    bs[0].onclick = function(ev){ ev.stopPropagation();
      var el = findBox(k) || (document.activeElement && box(document.activeElement) ? document.activeElement : null);
      if(!el){ bs[0].textContent = "Click the box, then Ctrl+V"; return; }
      var cur = el.value || "", v = cur && cur.indexOf(text) < 0 ? cur + (/\s$/.test(cur) ? "" : " ") + text : (cur || text);
      el.focus(); snap(k, v, true); var s = st(k); s.last = v; s.el = el; setVal(el, v); hide(); };
    bs[1].onclick = function(ev){ ev.stopPropagation(); hide(); };
    document.body.appendChild(d); shown = d;
    setTimeout(function(){ if(shown === d) hide(); }, 90000);
  }
  function lost(s){
    if(!s || s.used || !s.last || s.last.trim().length < 3) return false;
    if(Date.now() - lastAct < 2500) return false;
    if(Date.now() - s.at > LIVE) return false;
    return true;
  }
  function flag(s, k){ s.flag = true; note(k, s.last); setTimeout(function(){ s.flag = false; }, 5000); }
  // Every second: a box we were typing in that was removed (redraw) or emptied without the person doing it.
  setInterval(function(){
    Object.keys(S).forEach(function(k){
      var s = S[k]; if(!s.el || s.flag) return;
      if(!s.el.isConnected){
        var nel = findBox(k);
        if(nel && (nel.value || "") === s.last){ s.el = nel; return; }   // redrawn with the text kept: fine
        if(lost(s)) flag(s, k);
        s.el = nel; s.last = nel ? (nel.value || "") : "";
      } else {
        var now = s.el.value || "";
        if(now !== s.last && now.length < s.last.length && s.last.indexOf(now) === 0 && document.activeElement !== s.el){
          if(lost(s)) flag(s, k);
          s.last = now;
        }
      }
    });
  }, 1000);
  // After a full page refresh: a saved draft for an empty box on this page = offer it back once.
  setTimeout(function(){
    var d = drafts(), now = Date.now(), cand = document.querySelectorAll("textarea,input");
    for(var i = 0; i < cand.length; i++){
      var el = cand[i]; if(!box(el)) continue; var k = key(el), x = d[k];
      if(x && now - x.at < LIVE && !(el.value || "").trim()){ note(k, x.v); return; }
    }
  }, 2500);
})();
