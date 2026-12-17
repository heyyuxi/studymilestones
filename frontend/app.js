"use strict";
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const add=(p,...c)=>{p.append(...c);return p};
const NS="http://www.w3.org/2000/svg";
const paths={settings:"M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8 M10 3h4l1 3 3 1 3 2-1 3 1 3-3 2-3 1-1 3h-4l-1-3-3-1-3-2 1-3-1-3 3-2 3-1z",chevron:"M9 6l6 6-6 6",calendar:"M4 5h16v15H4z M4 10h16 M8 3v4 M16 3v4",journey:"M4 19V5 M4 19h16 M7 15l4-4 3 2 5-7",award:"M8 4h8v7a4 4 0 0 1-8 0z M8 6H4v2a4 4 0 0 0 4 4 M16 6h4v2a4 4 0 0 1-4 4 M12 15v5 M8 20h8",refresh:"M20 7v5h-5 M4 17v-5h5 M5 8a8 8 0 0 1 14-2l1 6 M4 12l1 6a8 8 0 0 0 14-2",clock:"M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18 M12 7v5l3 2",code:"M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16",external:"M14 4h6v6 M20 4l-9 9 M10 4H4v16h16v-6",check:"M5 12l4 4L19 6",lock:"M7 10V7a5 5 0 0 1 10 0v3 M5 10h14v11H5z",file:"M6 3h8l4 4v14H6z M14 3v5h4 M9 13h6 M9 17h6",grid:"M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z"};
function icon(name){const s=document.createElementNS(NS,"svg");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("class","ico");s.setAttribute("aria-hidden","true");const p=document.createElementNS(NS,"path");p.setAttribute("d",paths[name]||paths.file);s.append(p);return s}
document.querySelectorAll("[data-icon]").forEach(n=>n.append(icon(n.dataset.icon)));
const invoke=window.__TAURI__?.core?.invoke;
// The native window API is limited to the local main window capability.
const nativeWindow=window.__TAURI__?.window?.getCurrentWindow?.();
if(nativeWindow){
 document.documentElement.classList.add("native-chrome");
 $("window-chrome").hidden=false;
 const max=$("win-max");
 const syncWindow=async()=>{try{const m=await nativeWindow.isMaximized();max.setAttribute("aria-label",m?"Restore window":"Maximize window");max.title=m?"Restore":"Maximize";$("win-max-symbol").setAttribute("d",m?"M6 4h6v6M4 6h6v6H4z":"M4 4h8v8H4z")}catch{}};
 const run=async(fn)=>{try{await fn();await syncWindow()}catch{showError("Window action unavailable.")}};
 $("win-min").addEventListener("click",()=>run(()=>nativeWindow.minimize()));
 max.addEventListener("click",()=>run(()=>nativeWindow.toggleMaximize()));
 $("win-close").addEventListener("click",()=>run(()=>nativeWindow.close()));
 window.addEventListener("resize",syncWindow);syncWindow();
}

let data=null,view="today",refreshing=false,error="";
const labels={calendar:"Calendar",achievements:"Achievements",journal:"GitHub journal",dashboard:"Dashboard",activity:"GitHub activity"};
function link(url,label){try{if(data?.mode==="demo"||!url)return null;const u=new URL(url);if(u.protocol!=="https:"||!["docs.google.com","www.google.com","github.com","drive.google.com"].includes(u.hostname))return null;const a=el("a",undefined,"action");a.append(document.createTextNode(label),icon("external"));a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";if(invoke)a.addEventListener("click",async e=>{e.preventDefault();try{await invoke("open_verified_link",{url:u.href})}catch{showError("Link could not be opened.")}});return a}catch{return null}}
function button(text,i,handler,primary=false){const b=add(el("button",undefined,"action"+(primary?" primary":"")),icon(i),document.createTextNode(text));b.type="button";b.addEventListener("click",handler);return b}
function actions(p,links){const r=el("div",undefined,"actions");for(const [u,t] of links){const a=link(u,t);if(a)r.append(a)}if(r.childElementCount)p.append(r);return r}
function panel(title,meta="",cls=""){return add(el("section",undefined,"panel "+cls),add(el("div",undefined,"panel-head"),el("h2",title),el("span",meta,"label")))}
function empty(p,t){p.append(el("p",t,"empty"))}
function showError(t){error=t;$("sync").textContent=t}
function source(name){return data?.sources?.[name]}
function get(name){const s=source(name);return ["ok","stale"].includes(s?.status)?s.data:null}
function stale(name){return source(name)?.status==="stale"?" · stale":""}
function metric(label,value,hint,i){return add(el("div",undefined,"metric"),add(el("div",undefined,"metric-head"),el("span",label,"label"),icon(i)),el("b",value),el("p",hint))}
function time(v){return new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Shanghai"}).format(new Date(v))}
function duration(e){const n=(Date.parse(e.end)-Date.parse(e.start))/60000;return Number.isFinite(n)&&n>=0?n:0}
function durationLabel(n){return n%60===0?n/60+"h":Math.floor(n/60)?Math.floor(n/60)+"h "+n%60+"m":n+"m"}
// GitHub activity: read-only default-branch commit evidence, independent of check-in/mastery.
const activityStyles=["enamel","pearl","inlay"];
let activityStyle="enamel",activitySelected=null;
try{const saved=localStorage.getItem("studymilestones.activity.style");if(activityStyles.includes(saved))activityStyle=saved}catch{}
// Local appearance preferences; never part of learning evidence.
const themes=[
 {id:"graphite",name:"Graphite",desc:"Cool graphite and steel blue",colors:["#131619","#1d2228","#bed6eb"]},
 {id:"midnight",name:"Midnight",desc:"Deep navy and periwinkle",colors:["#101522","#202b41","#b0baff"]},
 {id:"ember",name:"Ember",desc:"Warm charcoal and brass",colors:["#1b1715","#302722","#e5c19a"]}
];
let theme="graphite",motion="system";
try{const t=localStorage.getItem("studymilestones.theme");if(themes.some(x=>x.id===t))theme=t;const m=localStorage.getItem("studymilestones.motion");if(["system","reduced"].includes(m))motion=m}catch{}
function savePref(k,v){try{localStorage.setItem(k,v)}catch{}}
function applyAppearance(){document.documentElement.dataset.theme=theme;document.documentElement.dataset.motion=motion}
applyAppearance();
function settings(){
 const p=panel("Appearance","Local preferences","settings-panel");
 p.append(el("p","Choose a surface and accent that feel right. Changes apply immediately.","settings-intro"));
 const cards=el("div",undefined,"theme-options");cards.setAttribute("role","group");cards.setAttribute("aria-label","App theme");
 const themeButtons=[];
 for(const t of themes){
  const b=el("button",undefined,"theme-option");b.type="button";b.dataset.themeChoice=t.id;b.setAttribute("aria-pressed",String(t.id===theme));
  const sample=el("div",undefined,"theme-sample "+t.id);sample.append(el("i"),add(el("div"),el("b"),el("span"),el("small")));
  b.append(sample,el("strong",t.name),el("span",t.desc,"theme-description"));
  b.addEventListener("click",()=>{theme=t.id;applyAppearance();savePref("studymilestones.theme",theme);for(const x of themeButtons)x.setAttribute("aria-pressed",String(x.dataset.themeChoice===theme))});themeButtons.push(b);cards.append(b)
 }
 p.append(cards);
 const controls=el("div",undefined,"settings-controls");
 function setting(label,description,items,current,change){
  const row=el("div",undefined,"setting-row"),copy=add(el("div",undefined,"setting-copy"),el("h3",label),el("p",description)),choices=el("div",undefined,"setting-options");choices.setAttribute("role","group");choices.setAttribute("aria-label",label);
  const bs=[];for(const [id,name] of items){const b=el("button",name,"setting-choice");b.type="button";b.setAttribute("aria-pressed",String(id===current));b.addEventListener("click",()=>{change(id);for(const [key,x] of bs)x.setAttribute("aria-pressed",String(key===id))});bs.push([id,b]);choices.append(b)}row.append(copy,choices);controls.append(row)
 }
 setting("Activity style","Shape and color of the GitHub activity graph.",activityStyles.map(x=>[x,x[0].toUpperCase()+x.slice(1)]),activityStyle,v=>{activityStyle=v;savePref("studymilestones.activity.style",v)});
 setting("Motion","Follow Windows reduced-motion preference, or reduce motion in StudyMilestones.",[["system","System"],["reduced","Reduced"]],motion,v=>{motion=v;applyAppearance();savePref("studymilestones.motion",v)});
 p.append(controls);
 const end=el("div",undefined,"settings-end");end.append(el("p","Appearance only. Learning records and GitHub data stay unchanged."),button("Reset appearance","refresh",()=>{theme="graphite";motion="system";activityStyle="enamel";applyAppearance();for(const [k,v] of [["studymilestones.theme",theme],["studymilestones.motion",motion],["studymilestones.activity.style",activityStyle]])savePref(k,v);renderSettings();document.querySelector('[data-theme-choice="graphite"]').focus()}));p.append(end);
 $("content").append(p)
}
function renderSettings(){$("title").textContent="Settings";$("subtitle").textContent="Make StudyMilestones yours.";$("summary").replaceChildren();$("summary").hidden=true;$("content").replaceChildren();settings()}
let dismissActivity=()=>{};
document.addEventListener("click",e=>{if(!e.target.closest(".activity-cell,.activity-commit"))dismissActivity()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")dismissActivity()});

function activityLevel(n){return n===0?0:n===1?1:n<=3?2:n<=6?3:4}
function dateLabel(s){return new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(s+"T00:00:00Z"))}
function activityOverview(metrics){
 const a=get("activity");
 const root=el("section",undefined,"activity-overview");root.setAttribute("aria-label","Learning activity");
 const graph=el("div",undefined,"activity-graph");graph.dataset.style=activityStyle;
 const title=add(el("div",undefined,"activity-heading"),add(el("div",undefined,"activity-title"),el("h2","GitHub activity"),el("span",a? a.total+" commits / "+a.active_days+" active days"+stale("activity"):"GitHub unavailable","activity-count")));
 const picker=el("div",undefined,"activity-picker");picker.setAttribute("role","group");picker.setAttribute("aria-label","Activity visual style");
 const buttons=[];
 for(const name of activityStyles){
  const b=el("button",name[0].toUpperCase()+name.slice(1),"style-choice");b.type="button";b.dataset.styleChoice=name;b.setAttribute("aria-pressed",String(name===activityStyle));
  b.addEventListener("click",()=>{activityStyle=name;graph.dataset.style=name;for(const x of buttons)x.setAttribute("aria-pressed",String(x.dataset.styleChoice===name));try{localStorage.setItem("studymilestones.activity.style",name)}catch{}});
  buttons.push(b);picker.append(b)
 }
 title.append(picker);graph.append(title);
 if(!a||!Array.isArray(a.days)||!a.days.length){
  const e=el("div",undefined,"activity-unavailable");e.append(icon("grid"),el("p","GitHub activity unavailable. Refresh to retry."));graph.append(e)
 }else{
  const map=el("div",undefined,"activity-map");
  const months=el("div",undefined,"activity-months");
  const days=el("div",undefined,"activity-days");for(const t of ["Mon","","Wed","","Fri","","Sun"])days.append(el("span",t));
  const grid=el("div",undefined,"activity-grid");grid.setAttribute("role","group");grid.setAttribute("aria-label","Daily commit activity, Monday to Sunday");
  const cells=[];
  const selected=el("span",undefined,"activity-inspect");
  const commitSlot=el("span",undefined,"activity-commit");
  const info=add(el("div",undefined,"activity-info"),selected,commitSlot);
  let active=-1, cursor=a.days.findLastIndex(x=>x.count>0);if(cursor<0)cursor=a.days.length-1;
  function describe(i){const row=a.days[i];selected.textContent=row?dateLabel(row.date)+" / "+row.count+(row.count===1?" commit":" commits"):""}
  function showSelection(){for(const [k,b] of cells.entries()){b.tabIndex=k===cursor?0:-1;b.setAttribute("aria-pressed",String(k===active))}describe(active);commitSlot.classList.remove("hover-preview");commitSlot.replaceChildren();const sha=a.days[active]?.latest_sha;if(/^[a-f0-9]{40}$/.test(sha||"")){const l=link(data.links?.repo ? data.links.repo+"/commit/"+sha : null,"View commit");if(l)commitSlot.append(l)}}
  function clear(){active=-1;activitySelected=null;showSelection()}
  function choose(i,focus=false){if(i<0||i>=cells.length)return;active=i;cursor=i;activitySelected=a.days[i].date;showSelection();if(focus)cells[i].focus()}
  dismissActivity=()=>{if(active!==-1)clear()};
  let lastMonth="";
  for(let w=0;w<13;w++){const day=a.days[w*7];const m=day?day.date.slice(0,7):"";months.append(el("span",m&&m!==lastMonth?new Intl.DateTimeFormat("en-GB",{month:"short",timeZone:"UTC"}).format(new Date(day.date+"T00:00:00Z")):""));if(m)lastMonth=m}
  for(const [i,row] of a.days.entries()){
   const b=el("button",undefined,"activity-cell");b.type="button";b.dataset.level=String(activityLevel(row.count));b.dataset.date=row.date;
   if(row.date===data.date)b.classList.add("activity-today");
   b.setAttribute("aria-label",dateLabel(row.date)+(row.date===data.date?", today":"")+", "+row.count+(row.count===1?" commit":" commits"));b.append(el("span",undefined,"activity-key"));
   b.addEventListener("mouseenter",()=>{describe(i);commitSlot.classList.toggle("hover-preview",i!==active)});b.addEventListener("mouseleave",()=>{describe(active);commitSlot.classList.remove("hover-preview")});b.addEventListener("focus",()=>{cursor=i;for(const [k,c] of cells.entries())c.tabIndex=k===i?0:-1});b.addEventListener("click",()=>{if(active===i)clear();else choose(i)});
   b.addEventListener("keydown",ev=>{const delta={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1}[ev.key];if(delta!==undefined){ev.preventDefault();ev.stopPropagation();choose(Math.max(0,Math.min(cells.length-1,i+delta)),true)}else if(ev.key==="Home"||ev.key==="End"){ev.preventDefault();choose(ev.key==="Home"?0:cells.length-1,true)}});
   cells.push(b);grid.append(b)
  }
  map.append(months,days,grid);graph.append(map,info);
  showSelection();
  const legend=el("div",undefined,"activity-legend");
  legend.append(el("span","0"));for(let i=0;i<5;i++){const sw=el("span",undefined,"legend-key");sw.dataset.level=String(i);sw.title=["0","1","2-3","4-6","7+"][i]+" commits";legend.append(sw)}legend.append(el("span","7+"));
  const meta=add(el("div",undefined,"activity-meta"),el("span","Learning Lab / "+a.branch+" / through "+a.end.slice(5)+" (Beijing)"),legend);graph.append(meta)
 }
 const stats=el("div",undefined,"activity-metrics");stats.append(...metrics);
 root.append(graph,stats);return root
}

function today(){
 const events=get("calendar"), awards=get("achievements"), journal=get("journal"), diag=get("dashboard");
 
 const p=panel("Your schedule",events===null?"Unavailable":events.length+" planned"+stale("calendar"),"schedule");
 if(events===null)empty(p,"Calendar unavailable. Refresh to retry.");
 else if(!events.length)empty(p,"No learning sessions scheduled.");
 else {
  for(const e of events){
   const t=add(el("div",time(e.start),"time"),el("small",time(e.end)),el("small",durationLabel(duration(e)),"session-duration"));
   const b=add(el("div",undefined,"session-body"),el("h3",e.title),el("p",e.description||"No additional details"));
   const a=actions(b,[[e.material_url,"Teaching pack"],[e.event_url,"Calendar"]]);
   if(!e.material_url)b.append(el("p",data.mode==="demo"?"Example session":"Material link unavailable","session-note"));
   p.append(add(el("article",undefined,"session"),t,el("div",undefined,"rail"),b))
  }
 }
 const w=el("section",undefined,"desk");
 const launch=el("div",undefined,"launch-area");
 launch.append(add(el("div",undefined,"launch-top"),add(el("div",undefined,"workspace-icon"),icon("code")),el("h2","Learning Lab"),el("span",data.mode==="demo"?"Demo":data.workspace.available?"Local":"Unavailable","desk-status")),el("p",data.mode==="demo"?"Example workspace; launching is disabled.":data.workspace.notebook_available?"Your practice notebook is ready.":data.workspace.available?"Your programming workspace.":"Local workspace unavailable.","workspace-copy"));
 const r=el("div",undefined,"actions");
 if(invoke&&data.workspace.available)r.append(button("Open VS Code","code",async()=>{try{await invoke("open_workspace")}catch{showError("VS Code could not be opened.")}},true));
 const repo=link(data.links?.repo,"GitHub");if(repo)r.append(repo);
 launch.append(r,el("p",data.mode==="demo"?"Fictional data. No connected accounts.":"AI tutor link and check-in are not configured.","workspace-note"));
 const ach=el("div",undefined,"desk-section");
 const earned=awards===null?[]:awards.filter(a=>a.unlocked);
 ach.append(add(el("div",undefined,"desk-heading"),el("h2","Achievements"),button("View all","chevron",()=>select("collection"))));
 if(awards===null)empty(ach,"Achievements unavailable.");
 else {
  const rows=el("div",undefined,"achievement-preview");
  for(const a of earned.slice(0,3))rows.append(achievementRow(a,true));
  if(earned.length)ach.append(rows);else empty(ach,"No achievements unlocked.");
  if(stale("achievements"))ach.append(el("p","Achievement data is stale.","desk-note"));
 }
 const log=el("div",undefined,"desk-section journal-preview");
 log.append(add(el("div",undefined,"desk-heading"),el("h2","Journey"),button("View log","chevron",()=>select("journey"))));
 if(journal===null)empty(log,"Journal unavailable.");else if(!journal.length)empty(log,"No recorded learning yet.");else log.append(el("p",journal[0].date+stale("journal"),"desk-note"),el("h3",journal[0].title));
 log.append(el("p",diag?diag.diagnostic_modules+" diagnostic modules"+stale("dashboard")+" · not mastery":"Diagnostics unavailable","desk-note"));
 w.append(launch,ach,log);
 $("content").append(add(el("div",undefined,"today-grid"),p,w))
}
function journey(){const list=get("journal"),p=panel("Learning journal",list===null?"Unavailable":list.length+" entries"+stale("journal"));if(list===null)empty(p,"Journal unavailable.");else if(!list.length)empty(p,"No recognized dated entries.");else for(const j of list)p.append(add(el("article",undefined,"journal-row"),el("span",j.date,"label"),el("h3",j.title)));actions(p,[[data.links?.journal,"View original journal"]]);$("content").append(p);const q=panel("Diagnostic assessment",get("dashboard")?"Source: Dashboard"+stale("dashboard"):"Unavailable");const d=get("dashboard");q.append(el("p",d?d.diagnostic_modules+" modules · "+d.diagnostic_progress+" diagnostic progress. This is not a mastery score.":"Dashboard unavailable."));$("content").append(q)}
const motifs={"First Step":"M22 38l8-12 6 6 6-9 10 15 M21 44h32","Consistency":"M23 26h28v25H23z M23 34h28 M30 21v10 M44 21v10 M29 40h4 M37 40h4 M45 40h2","Bug Hunter":"M30 29h14v16a7 7 0 0 1-14 0z M32 29l-5-5 M42 29l5-5 M23 34h7 M44 34h7 M23 43h7 M44 43h7 M37 30v18","Trust but Verify":"M37 22l14 6v10c0 7-6 13-14 17-8-4-14-10-14-17V28z M30 37l5 5 10-11","No Copilot Needed":"M23 27h28v20H23z M28 32l5 5-5 5 M37 42h8","The Scientist":"M32 21h10 M34 21v13L24 49q-1 3 3 3h20q4 0 3-3L40 34V21 M30 43h14 M35 38h1","From Scratch":"M25 28l12-6 12 6v17l-12 7-12-7z M25 28l12 7 12-7 M37 35v17","Beyond the Tutorial":"M23 50l12-12 7 5 10-17 M43 26h9v9"};
function medal(name,unlocked){const svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 74 74");svg.setAttribute("aria-hidden","true");function path(d,fill,stroke,w){const p=document.createElementNS(NS,"path");p.setAttribute("d",d);p.setAttribute("fill",fill);p.setAttribute("stroke",stroke);p.setAttribute("stroke-width",w);p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");svg.append(p)}path("M37 4 60 17 65 43 49 63 25 63 9 43 14 17Z",unlocked?"#393025":"#20252d","currentColor","1.6");path("M37 11 54 21 58 42 46 56 28 56 16 42 20 21Z","none","currentColor",".65");path(motifs[name]||"M37 23l4 11 12 1-9 8 3 12-10-7-10 7 3-12-9-8 12-1z","none","currentColor","2");return add(el("div",undefined,"medal"),svg)}
// Challenge tiers are curated difficulty judgments, never population unlock rates.
const awardDifficulty={
 "First Step":{tier:"Common",reason:"A first independent exercise."},
 "Consistency":{tier:"Rare",reason:"Sustained effort across seven planned learning days; planned rest days do not break the sequence."},
 "Bug Hunter":{tier:"Uncommon",reason:"Independent diagnosis and repair of a bug."},
 "Trust but Verify":{tier:"Uncommon",reason:"Independently design effective tests."},
 "No Copilot Needed":{tier:"Uncommon",reason:"Independent execution without generative AI; task complexity is unspecified."},
 "The Scientist":{tier:"Uncommon",reason:"Reproducible scientific computing, with no advanced complexity requirement."},
 "From Scratch":{tier:"Rare",reason:"Independent implementation of a basic machine learning model."},
 "Beyond the Tutorial":{tier:"Rare",reason:"Transfer knowledge to a genuinely unfamiliar problem."}
};
// Proposed roadmap challenge definitions, not an authoritative unlock ledger.
// Existing GitHub records always take precedence by exact name.
const roadmapChallenges=[["Foundations", "Function Forge", "Common", "Write and explain a reusable function with tests."], ["Foundations", "Data Tamer", "Uncommon", "Clean and summarize a new sample dataset."], ["Practice", "Branch Tactician", "Rare", "Resolve a practice merge conflict and verify the result."], ["Practice", "Green Pipeline", "Rare", "Build a reproducible project with meaningful automated tests."], ["Milestones", "Reproducibility Seal", "Rare", "Reproduce a documented result and record its limitations."], ["Milestones", "Portfolio Ready", "Legendary", "Complete and independently explain a substantial verified project."]].map(([group,name,tier,description])=>({group,name,tier,description,planned:true,unlocked:false}));
function roadmapPreview(list){
 const names=new Set((list||[]).map(a=>a.name));
 const pending=roadmapChallenges.filter(a=>!names.has(a.name));
 const p=panel("Roadmap challenges",pending.length+" planned","achievement-panel roadmap-panel");
 p.append(el("p","Illustrative challenge ideas. Planned challenges do not count towards recorded unlocks until adopted in the source record.","rarity-explainer"));
 const groups=new Map();for(const a of pending){if(!groups.has(a.group))groups.set(a.group,[]);groups.get(a.group).push(a)}
 for(const [group,items] of groups){const section=el("section",undefined,"challenge-group");section.append(el("h3",group,"challenge-heading"));const rows=el("div",undefined,"achievement-list");for(const a of items)rows.append(achievementRow(a));section.append(rows);p.append(section)}
 if(!pending.length)empty(p,"All roadmap challenges are represented in the source record.");
 return p
}

// Stable hit area keeps the tilt from moving its own pointer target.
function tactileAchievement(row){
 const hit=el("div",undefined,"achievement-hit");
 const sheen=el("span",undefined,"achievement-sheen");sheen.setAttribute("aria-hidden","true");
 row.prepend(sheen);hit.append(row);
 const fine=matchMedia("(hover:hover) and (pointer:fine)"), reduced=matchMedia("(prefers-reduced-motion:reduce)");
 let frame=0,point=null;
 function allowed(){return fine.matches&&!reduced.matches&&document.documentElement.dataset.motion!=="reduced"}
 function reset(){if(frame)cancelAnimationFrame(frame);frame=0;point=null;hit.classList.remove("is-tilting");row.style.removeProperty("transform");sheen.style.removeProperty("transform")}
 function draw(){frame=0;if(!point||!allowed()||!hit.isConnected){reset();return}
  const r=hit.getBoundingClientRect();if(!r.width||!r.height){reset();return}
  const x=Math.max(-1,Math.min(1,(point.x-r.left)/r.width*2-1));
  const y=Math.max(-1,Math.min(1,(point.y-r.top)/r.height*2-1));
  const locked=row.classList.contains("locked"),compact=row.classList.contains("compact-award"),factor=locked?.45:({common:.8,uncommon:1,rare:1.12,legendary:1.25}[row.dataset.rarity]??.8);
  hit.classList.add("is-tilting");
  row.style.transform="perspective(700px) translate3d("+(x*2*factor).toFixed(2)+"px,"+(-1.5*factor).toFixed(2)+"px,0) rotateX("+(-y*(compact?6:7)*factor).toFixed(2)+"deg) rotateY("+(x*(compact?3:2.5)*factor).toFixed(2)+"deg) scale("+(compact?1.012:1.008)+")";
  sheen.style.transform="translate3d("+((x+1)*r.width/2-100).toFixed(1)+"px,"+((y+1)*r.height/2-70).toFixed(1)+"px,0)";
 }
 function move(e){if(e.pointerType!=="mouse"||!allowed()){reset();return}point={x:e.clientX,y:e.clientY};if(!frame)frame=requestAnimationFrame(draw)}
 hit.addEventListener("pointerenter",move);hit.addEventListener("pointermove",move);hit.addEventListener("pointerleave",reset);hit.addEventListener("pointercancel",reset);
 return hit
}

function achievementRow(a,compact=false){
 const definition=roadmapChallenges.find(x=>x.name===a.name);const difficulty=Object.hasOwn(awardDifficulty,a.name)?awardDifficulty[a.name]:definition?{tier:definition.tier,reason:definition.description}:{tier:"Unrated",reason:"Difficulty not yet reviewed."};
 const row=el("article",undefined,"achievement-row"+(compact?" compact-award":"")+(a.unlocked?" earned":a.planned?" locked planned":" locked"));
 row.dataset.rarity=difficulty.tier.toLowerCase();
 const emblem=add(el("div",undefined,"achievement-emblem"),medal(a.name,a.unlocked));
 const details=add(el("div",undefined,"achievement-copy"),el("h3",a.name));
 if(!compact){details.append(el("p",a.description))}
 const meta=add(el("div",undefined,"achievement-meta"),el("span",difficulty.tier,"rarity-label"),add(el("span",undefined,"award-state"),icon(a.unlocked?"check":"lock"),document.createTextNode(a.unlocked?"Unlocked":a.planned?"Planned":"Locked")));
 row.append(emblem,details,meta);row.title=(a.planned?"Proposed challenge: ":"Difficulty rationale: ")+difficulty.reason;
 return tactileAchievement(row)
}
function collection(){
 const list=get("achievements"),p=panel("Achievements",list===null?"Unavailable":list.filter(a=>a.unlocked).length+" of "+list.length+" unlocked"+stale("achievements"),"achievement-panel");
 p.append(el("p","Difficulty-based rarity reflects technical challenge, independence and sustained effort, not player unlock percentages.","rarity-explainer"));
 if(list===null)empty(p,"Achievements unavailable.");
 else if(!list.length)empty(p,"No achievements recorded.");
 else{const grid=el("div",undefined,"achievement-list");for(const a of list)grid.append(achievementRow(a));p.append(grid)}
 actions(p,[[data.links?.achievements,"View source record"]]);
 $("content").append(p,roadmapPreview(list))
}
function render(){dismissActivity=()=>{};const demo=data.mode==="demo";$("mode").textContent=demo?"DEMO / Sample data":invoke?"Personal / Read-only":"Personal / Browser preview";document.body.dataset.mode=demo?"demo":"personal";$("demo-notice").hidden=!demo;document.body.dataset.view=view;if(view==="settings"){renderSettings();return}$("summary").hidden=false;const e=get("calendar"),a=get("achievements"),j=get("journal"),d=get("dashboard");const unlocked=a===null?"—":a.filter(x=>x.unlocked).length;const n={today:"Today",journey:"Journey",collection:"Achievements"}[view];$("date").textContent=data.date+" · Beijing time";$("title").textContent=n;$("subtitle").textContent={today:"Your plan, practice and progress.",journey:"A record of the work you have actually done.",collection:"Earned through practice, not activity."}[view];const metrics={today:[metric("Planned time",e===null?"—":durationLabel(e.reduce((s,x)=>s+duration(x),0)),"From Calendar"+stale("calendar"),"clock"),metric("Sessions",e===null?"—":e.length,"Scheduled, not completed","calendar"),metric("Achievements",a===null?"—":unlocked+"/"+a.length,"Evidence-backed"+stale("achievements"),"award")],journey:[metric("Recorded days",j===null?"—":new Set(j.map(x=>x.date)).size,"From learning journal"+stale("journal"),"calendar"),metric("Journal entries",j===null?"—":j.length,"Actual recorded work","file"),metric("Diagnostics",d===null?"—":d.diagnostic_progress,"Assessment, not mastery"+stale("dashboard"),"journey")],collection:[metric("Unlocked",unlocked,"Confirmed by source"+stale("achievements"),"award"),metric("Locked",a===null?"—":a.length-unlocked,"Not yet unlocked","lock"),metric("Total",a===null?"—":a.length,"Recorded achievements","grid")]};$("summary").replaceChildren(...(view==="today"?[activityOverview(metrics.today)]:metrics[view]));$("content").replaceChildren();({today,journey,collection}[view])();$("sources").replaceChildren();for(const [name,s] of Object.entries(data.sources))$("sources").append(add(el("span",undefined,"source "+(s.status==="ok"?"ok":s.status==="stale"?"bad stale":"bad unavailable")),el("i",undefined,"source-dot"),document.createTextNode((labels[name]||name)+" · "+s.status)));$("sync").textContent=error||(data.mode==="demo"?"Illustrative sample / No live accounts / Read-only":"Snapshot "+new Date(data.generated_at).toLocaleString("en-GB",{timeZone:"Asia/Shanghai"})+" · Beijing time · Read-only")}
function validate(x){if(x?.schema_version!==1||!["demo","personal"].includes(x.mode)||!x.sources||!x.workspace||!x.date)throw new Error("Unsupported schema");return x}
function merge(next){if(!data||data.mode!==next.mode)return next;for(const [name,s] of Object.entries(next.sources)){const prev=data.sources[name];if(s.status==="unavailable"&&prev&&["ok","stale"].includes(prev.status)&&(name!=="calendar"||data.date===next.date))next.sources[name]={...prev,status:"stale"}}return next}
async function refresh(){if(refreshing)return;refreshing=true;const b=$("refresh");b.disabled=true;b.setAttribute("aria-busy","true");$("refresh-label").textContent="Refreshing";error="";try{data=merge(validate(await invoke("get_snapshot")));render()}catch{if(data){for(const s of Object.values(data.sources))if(s.status==="ok")s.status="stale";error="Refresh failed; showing previous snapshot.";render()}else{$("title").textContent="Data unavailable";$("content").replaceChildren(el("p","No data loaded. Refresh to retry.","empty"));showError("Refresh failed. Retry when sources are available.")}}finally{refreshing=false;b.disabled=false;b.removeAttribute("aria-busy");$("refresh-label").textContent="Refresh"}}
function select(v){dismissActivity();view=v;document.body.dataset.view=v;for(const n of document.querySelectorAll("button[data-view]")){if(n.dataset.view===v)n.setAttribute("aria-current","page");else n.removeAttribute("aria-current")}if(data)render();else if(v==="settings")renderSettings();else{$("summary").hidden=false;$("content").replaceChildren(el("p","No data loaded. Refresh to retry.","empty"))}}
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",()=>select(b.dataset.view));
document.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;const v={"1":"today","2":"journey","3":"collection"}[e.key];if(v){e.preventDefault();select(v)}});
if(invoke){$("mode").textContent="Desktop · read-only";$("refresh").hidden=false;$("refresh").addEventListener("click",refresh);refresh()}else{try{data=validate(JSON.parse($("snapshot").textContent));render()}catch{$("title").textContent="Data unavailable";$("content").replaceChildren(el("p","Preview could not load a valid snapshot. Refresh to retry.","empty"))}}
