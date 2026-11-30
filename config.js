// Filled in by deploy_maint.py. The anon key is meant to be public; RLS protects the data.
window.MM_CONFIG = { url: "https://ogugdhhiajebfdwpzofp.supabase.co", anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ndWdkaGhpYWplYmZkd3B6b2ZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1NzM3MzUsImV4cCI6MjEwNzE0OTczNX0.r0vpJJxGcywfGV0hU3pYNBdeJFFhmsO-exEWDiW60qI", breezewayTaskUrl: "https://app.breezeway.io/task/" };
// Data-request timing for Hub usage (2026-11-23): notes how long each request to our database takes and whether it failed.
// Kept in this page's memory only; track.js sends just the request's name (rpc/home_quick...). Remove with the lines below to stop it.
(function(){try{var F=window.fetch;if(!F||F.__mm)return;var B=window.__mmCalls=[];B.busy=0;var W=function(i){var u="";try{u=typeof i==="string"?i:(i&&i.url)||String(i);}catch(e){}var t=performance.now(),p=F.apply(window,arguments);if(u.indexOf(".supabase.co/")<0||u.indexOf("hub_click_log")>=0)return p;B.busy++;p.then(function(r){B.busy--;B.push([u,r.status,performance.now()-t,t]);if(B.length>400)B.shift();},function(x){B.busy--;B.push([u,x&&x.name==="AbortError"?-1:0,performance.now()-t,t]);if(B.length>400)B.shift();});return p;};W.__mm=1;window.fetch=W;}catch(e){}})();
// Same request twice at once (2026-11-29, Brandon "do the same for the other pages"): some pages draw twice on open and ask for the
// exact same data a few ms apart (Set rates, Locks, the calendar). A read that matches one still running or answered in the last
// 3 s (same address, body and sign-in) gets that answer instead of a second trip. Saves are never shared, and any save wipes them all.
(function(){try{var F=window.fetch;if(!F||F.__mmShare)return;var M={},WR=/(_set|_add|_save|_tick|_mark|punch|_send|_decide|_off|_edit|_log|_ask|_answer|_claim|_begin|_end|_upload|_refresh|_request|_cancel|_note|_move|_pin|_link|_combine|_dismiss|_review|_approve|_switch|_auto|_seen|_delete|_remove|_reveal|_start|_stop|_update|_toggle|_give|_do|_vote|_like|_done|_reset|_lock|_unlock|_create|_import|_rename|_assign|_queue|_post|_reply|_record)$/;
var S=function(i,o){try{var u=typeof i==="string"?i:null;if(!u||u.indexOf(".supabase.co/rest/v1/")<0)return F.apply(window,arguments);o=o||{};if(o.signal)return F.apply(window,arguments);
var m=(o.method||"GET").toUpperCase(),b=o.body==null?"":o.body;if(typeof b!=="string")return F.apply(window,arguments);
var rpc=u.match(/\/rest\/v1\/rpc\/([a-z0-9_]+)/i),get=m==="GET"||m==="HEAD";if(!get&&!(m==="POST"&&rpc&&!WR.test(rpc[1]))){M={};return F.apply(window,arguments);}
var h=new Headers(o.headers||{}),k=[m,u,b,h.get("authorization"),h.get("prefer"),h.get("range"),h.get("accept"),h.get("accept-profile"),h.get("content-profile")].join("\u0001");
var e=M[k],now=Date.now();if(e&&(e.busy||now-e.t<3000))return e.p.then(function(r){return r.clone();});
var x={busy:1,t:now};x.p=F.apply(window,arguments).then(function(r){x.busy=0;x.t=Date.now();if(!r.ok)delete M[k];return r;},function(er){delete M[k];throw er;});M[k]=x;
for(var q in M)if(!M[q].busy&&Date.now()-M[q].t>5000)delete M[q];
return x.p.then(function(r){return r.clone();});}catch(er){return F.apply(window,arguments);}};S.__mmShare=1;S.__mm=1;window.fetch=S;}catch(e){}})();
// Hub usage tracking (Jeff 2026-11-23): every page that loads this file also loads track.js (page opens, clicks and
// page errors of signed-in staff -> hub_clicks; admins read it on Reports > Admin > Hub usage). Remove this line to stop it.
(function(){try{if(window.__mmTrackLoad)return;window.__mmTrackLoad=1;var c=document.currentScript,s=document.createElement("script");s.src=c&&c.src?new URL("track.js?v=20261130n",c.src).href:"track.js?v=20261130n";s.async=true;(document.head||document.documentElement).appendChild(s);}catch(e){}})();
