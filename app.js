"use strict";
(function(){
if(!window.PYTANIA){document.getElementById("app").innerHTML="<h1>Nie udało się wczytać pytań</h1><p>Sprawdź połączenie i odśwież stronę.</p>";return}
const Q=window.PYTANIA, BY=Object.fromEntries(Q.map(q=>[q.id,q]));
const SRC={t:"Teoria 2022/23",z:"Zadania 2022/23",s1:"Sprawdzian 1, 2020/21",s2:"Sprawdzian 2, 2020/21"};
const PDF={t:"AK_teoria_baza_22_23.pdf",z:"AK_zadania_baza_22_23.pdf",s1:"Sprawdzian_1_-_baza_pytań.pdf",s2:"Sprawdzian_2_-_baza_pytań.pdf"};
const ST=["IF","RD","ALU","MEM","WB"], STN=["nowe","do powtórki","raz dobrze","dwa razy dobrze","opanowane"];
const $=(s,r=document)=>r.querySelector(s), app=$("#app");
/* ---------- zapis postępów ---------- */
let S={p:{},d:{},fav:{},plan:null,day:null,cur:{},hist:[],f:null,exam:null,theme:null}, canSave=true;
S=Object.assign(S,POSTEP.load());
function save(){canSave=POSTEP.save(S)}
save();POSTEP.renew();
const stage=q=>S.p[q.id]||0;
/* ---------- powtórki rozłożone w czasie ---------- */
const TOP=Object.fromEntries(DZIALY.list),topic=q=>DZIALY.of[q.id];
const STEP=[0,0,1,3,7],AGAIN=21,ROUND=20; /* za ile dni wraca pytanie po wejściu na dany etap */
const today=()=>{const n=new Date();return Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/864e5};
if(!S.plan)S.plan={src:Object.keys(SRC),n:20,ex:0};
/* licznik dnia: new = nowe pytania, a = odpowiedzi, ok = dobre, x = dobrane ponad plan, run = dni z rzędu */
function roll(){const t=today(),D=S.day;if(!D||D.d!==t)S.day={d:t,new:0,a:0,ok:0,x:0,run:D&&D.a&&D.d===t-1?D.run+1:1};return S.day}
/* termin; nic nie zostaje na później niż dzień przed egzaminem */
const due=q=>{const d=S.d[q.id]||0,e=S.plan.ex;return e>today()&&d>=e?e-1:d};
const isDue=q=>stage(q)>0&&due(q)<=today();
function learn(q,ok){
  const t=today(),s=stage(q),D=roll();D.a++;if(ok)D.ok++;if(!s)D.new++;
  if(!ok){S.p[q.id]=1;S.d[q.id]=t}
  /* dobra odpowiedź przed terminem nie daje awansu, bo niczego jeszcze nie sprawdza */
  else if(s<2||isDue(q)){
    let g=s===4?AGAIN:STEP[Math.max(1,s)+1];const left=S.plan.ex-t;if(left>1)g=Math.min(g,Math.max(1,Math.floor(left/2)));
    S.p[q.id]=Math.min(4,Math.max(1,s)+1);S.d[q.id]=t+g}
  save()}
function plan(){
  const t=today(),D=roll(),P=Q.filter(q=>S.plan.src.some(k=>q.src[k])),D1=P.filter(isDue),N=P.filter(q=>!stage(q)),left=S.plan.ex-t;
  /* ostatni dzień przed egzaminem zostaje na same powtórki */
  const quota=left>0?Math.ceil((N.length+D.new)/Math.max(1,left-1)):S.plan.n;
  return{P,due:D1,fresh:N,quota,left,now:Math.min(N.length,Math.max(0,quota+D.x-D.new)),tom:P.filter(q=>stage(q)>0&&due(q)===t+1).length}}
/* ---------- pomocnicze ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rich=s=>esc(s).replace(/\^\{([^}]*)\}/g,"<sup>$1</sup>").replace(/_\{([^}]*)\}/g,"<sub>$1</sub>");
const plain=s=>String(s).replace(/([\^_])\{([^}]*)\}/g,"$1$2").replace(/\ue200\d+\ue201/g,"…");
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const num=(n,one,few,many)=>{const d=n%10,h=n%100;return n+" "+(n===1?one:d>1&&d<5&&!(h>11&&h<15)?few:many)};
const pytan=n=>num(n,"pytanie","pytania","pytań");
const fmt=x=>(Math.round(x*100)/100).toString().replace(".",",");
const say=t=>{$("#live").textContent="";setTimeout(()=>$("#live").textContent=t,50)};
const text=q=>plain(q.b.map(b=>b.p||b.c||"").join(" "));
const stem=q=>text(q).toLowerCase().replace(/[^\p{L}\p{N}-]+/gu," ").trim();
const isTest=q=>q.type==="mc"||q.type==="tf";
function ask(msg,ok){return new Promise(r=>{const d=$("#ask");$("p",d).textContent=msg;$("button",d).textContent=ok;d.returnValue="";d.onclose=()=>r(d.returnValue==="ok");d.showModal()})}
/* ---------- ocenianie ---------- */
const norm=s=>String(s==null?"":s).toLowerCase().replace(/[\s\u2009\u00a0]/g,"").replace(/[–−‑]/g,"-").replace(/\./g,",").replace(/^#/,"");
function same(v,f){
  const a=norm(v);if(a==="")return false;
  return [f.a].concat(f.alt||[]).some(x=>{
    const b=norm(x);if(a===b)return true;
    if(/^(-|0,)/.test(b)&&/^-?\d+(,\d+)?$/.test(a)&&/^-?\d+(,\d+)?$/.test(b))return parseFloat(a.replace(",","."))===parseFloat(b.replace(",","."));
    if(/[kp]/.test(b)&&/^[\dkp+\-*()^]+$/.test(a)&&/^[\dkp+\-*()^]+$/.test(b)){
      try{const g=e=>new Function("k","p","return "+e.replace(/\^/g,"**"));const A=g(a),B=g(b);return[[12,4],[16,5],[9,3]].every(z=>A(...z)===B(...z))}catch(e){return false}}
    return false});
}
/* zwraca ułamek 0..1; null = zadanie otwarte. Jak w Moodle: błędny wybór zeruje pytanie testowe */
function grade(q,a){
  if(q.type==="op")return a&&a.self!=null?a.self:null;
  if(!a)return 0;
  if(isTest(q)){const s=a.sel||[];if(!s.length||s.some(i=>!q.a.includes(i)))return 0;return s.length/q.a.length}
  const v=a.v||[];return q.f.filter((f,i)=>same(v[i],f)).length/q.f.length;
}
const answered=(q,a)=>!!a&&(isTest(q)?(a.sel||[]).length>0:q.type==="op"?!!(a.t||"").trim():(a.v||[]).some(x=>x&&String(x).trim()));
/* ---------- rysowanie pytania ---------- */
function where(q){return Object.entries(q.src).map(([k,v])=>SRC[k]+", str. "+v[0]).join("; ")}
function figure(im,cls){
  const m=(im.m||[]).map((p,i)=>`<span class="n" style="left:${p[0]}%;top:${p[1]}%">${i+1}</span>`).join("");
  const w=Math.round(im.w<260?im.w*1.35:Math.min(im.w,760));
  return `<div class="fig ${cls||""}"><button type="button" data-zoom="img/${im.s}" data-w="${im.w*2}" aria-label="Powiększ rysunek"><img src="img/${im.s}" width="${w}" height="${Math.round(w*im.h/im.w)}" alt="${esc(im.alt||"Rysunek do pytania")}">${m}</button></div>`;
}
function field(q,i,a,show){
  const f=q.f[i],v=(a.v||[])[i]||"",ok=same(v,f),c=show?(ok?" good":" wrong"):"",dis=show?" disabled":"";
  const fix=show&&!ok?`<span class="fix">${esc(f.a)}</span>`:"";
  if(f.o)return `<select class="f${c}" data-i="${i}" aria-label="Pole ${i+1}"${dis}><option value="">…</option>${f.o.map(o=>`<option${o===v?" selected":""}>${esc(o)}</option>`).join("")}</select>${fix}`;
  return `<input type="text" class="f${c}" style="--n:${Math.max(2,Math.min(26,f.a.length+1))}" data-i="${i}" value="${esc(v)}" aria-label="Pole ${i+1}" autocomplete="off" spellcheck="false"${dis}>${fix}`;
}
function blocks(q,a,show){
  const R=s=>rich(s).replace(/\ue200(\d+)\ue201/g,(m,i)=>field(q,+i,a,show));
  const long=q.b.filter(b=>b.p).length>2||text(q).length>260;
  let h=`<div class="body${long?" long":""}">`;
  const figs=(q.img||[]).map(x=>figure(x)).join("");
  /* rysunek po treści, przed polami do uzupełnienia pod nim */
  let cut=q.b.length;
  if((q.img||[]).some(x=>x.m)||(q.type==="cl"&&q.img)){cut=q.b.findIndex(b=>/\ue200/.test(b.p||"")||(b.t&&b.t.flat().some(c=>/\ue200/.test(c)))||b.h);if(cut<0)cut=q.b.length}
  q.b.forEach((b,i)=>{
    if(i===cut)h+=figs;
    if(b.p!=null)h+=b.h?`<h4>${esc(b.p)}</h4>`:`<p>${R(b.p)}</p>`;
    else if(b.c!=null)h+=`<pre>${esc(b.c)}</pre>`;
    else{const n=Math.max(...b.t.map(r=>r.length));h+=`<div class="tw"><table>${b.t.map((r,j)=>"<tr>"+Array.from({length:n},(_,k)=>{const t=(b.hd||/^(adres|x\/y|xy|cd|z \\|v \\|C$|Na wej|indeks|znak$|\d{3}$)/i.test(b.t[0][0]))&&j===0?"th":"td";return`<${t}>${R(r[k]||"")}</${t}>`}).join("")+"</tr>").join("")}</table></div>`}
  });
  if(cut>=q.b.length)h+=figs;
  return h+"</div>";
}
function options(q,a,show,order){
  const type=q.type==="tf"?"radio":"checkbox";
  return `<ul class="opts${show?" done":""}">${order.map((i,n)=>{
    const o=q.o[i],on=(a.sel||[]).includes(i),good=q.a.includes(i);
    let c="",t="";
    if(show){if(good){c="good";t=on?"dobrze":"poprawna"}else if(on){c="wrong";t="błędnie"}}else if(on)c="sel";
    const body=typeof o==="string"?rich(o):`<img class="gate" src="img/${o.i}" alt="Bramka ${n+1}">${show?" "+esc(o.t):""}`;
    return `<li><label class="${c}"><input type="${type}" name="o" value="${i}"${on?" checked":""}${show?" disabled":""}><span>${body}</span>${t?`<em>${t}</em>`:""}</label></li>`}).join("")}</ul>`;
}
function students(q){
  return (q.st||[]).map(s=>`<div class="st"><strong>${s.p?"Ocena "+esc(s.p):"Bez oceny w PDF"}</strong> <span class="dim">(${SRC[s.s[0]]}, str. ${s.s[1]})</span><pre>${rich(s.t)}</pre>${s.k?`<p><strong>Komentarz prowadzącego:</strong> ${s.k.map(rich).join("; ")}</p>`:""}</div>`).join("");
}
/* ---------- podobne pytania ---------- */
const key=q=>isTest(q)?q.a.map(i=>typeof q.o[i]==="string"?q.o[i]:q.o[i].t):[q.f[0].a];
let WORDS=null;
function similar(q){
  if(!isTest(q)&&q.type!=="in"||q.img)return[];
  if(!WORDS)WORDS=Q.filter(x=>(isTest(x)||x.type==="in")&&!x.img).map(x=>({q:x,s:stem(x),w:new Set(stem(x).split(" ").filter(w=>w.length>1||/\d/.test(w)))}));
  const me=WORDS.find(x=>x.q===q),sig=x=>stem(x)+"|"+key(x).slice().sort().join("|").toLowerCase(),seen=new Set([sig(q)]);
  return WORDS.filter(x=>x!==me&&topic(x.q)===topic(q)).map(x=>{let c=0;x.w.forEach(w=>{if(me.w.has(w))c++});return[x.s===me.s?2:c/(x.w.size+me.w.size-c),x.q]})
    .filter(x=>x[0]>=.55).sort((a,b)=>b[0]-a[0]).filter(x=>{const k=sig(x[1]);return seen.has(k)?false:seen.add(k)}).slice(0,4).map(x=>x[1]);
}
const answers=q=>q.type==="op"?"":q.type==="cl"?"":`<ul>${key(q).map(x=>`<li>${rich(x)}</li>`).join("")}</ul>`;
function related(q,open){const L=similar(q);return L.length?`<details class="sim"${open?" open":""}><summary>Porównaj z podobnymi (${L.length})</summary><p class="dim">Odpowiedzi do wyboru bywają inne, więc poprawne też mogą się różnić.</p>${L.map(x=>`<div><p>${rich(text(x))}</p>${answers(x)}</div>`).join("")}</details>`:""}
function solution(q){
  let h="";
  if(q.note)h+=`<p>${rich(q.note)}</p>`;
  if(q.sol)h+=figure(q.sol);
  if(q.st&&q.st.length)h+=`<h3>Odpowiedzi studentów z oceną prowadzącego</h3><p class="dim">W PDF nie ma klucza do tego zadania. Odpowiedzi są ułożone od najlepiej ocenionej i nie wszystkie są poprawne.</p>`+students(q);
  return h;
}
/* całe pytanie; show = pokaż rozwiązanie */
function view(q,a,show,order){
  let h=blocks(q,a,show);
  if(isTest(q))h+=(q.type==="mc"?`<p class="dim">Zaznacz wszystkie poprawne.</p>`:"")+options(q,a,show,order||q.o.map((_,i)=>i));
  else if(q.type==="in")h+=`<label class="single">Odpowiedź<br><input type="text" class="${show?(same((a.v||[])[0],q.f[0])?"good f":"wrong f"):""}" style="--n:22" data-i="0" value="${esc((a.v||[])[0]||"")}" autocomplete="off" spellcheck="false"${show?" disabled":""}></label>${show&&!same((a.v||[])[0],q.f[0])?`<p>Poprawna odpowiedź: <span class="fix">${esc(q.f[0].a)}</span></p>`:""}`;
  else if(q.type==="op")h+=`<label>Twoje rozwiązanie<textarea spellcheck="false"${show?" readonly":""}>${esc(a.t||"")}</textarea></label>`;
  return h;
}
function read(root,q,a){
  if(isTest(q))a.sel=[...root.querySelectorAll(".opts input:checked")].map(x=>+x.value);
  else if(q.type==="op"){const t=$("textarea",root);if(t)a.t=t.value}
  else{a.v=a.v||[];root.querySelectorAll("[data-i]").forEach(x=>a.v[+x.dataset.i]=x.value)}
  return a;
}
const orderOf=q=>isTest(q)?(q.type==="tf"?[0,1]:(q.o.some(o=>/^(żadna z|inna$)/.test(o))?q.o.map((_,i)=>i):shuffle(q.o.map((_,i)=>i)))):null;
const bar=q=>`<span class="stage" role="img" aria-label="Etap: ${STN[stage(q)]}" title="${ST[stage(q)]}: ${STN[stage(q)]}">${ST.map((_,i)=>`<i class="${i<=stage(q)?"on s"+i:""}"></i>`).join("")}</span>`;
const favBtn=q=>`<button type="button" class="quiet" data-fav="${q.id}" aria-pressed="${!!S.fav[q.id]}">${S.fav[q.id]?"Oznaczone":"Oznacz"}</button>`;
/* ---------- start ---------- */
const toIso=d=>d?new Date(d*864e5).toISOString().slice(0,10):"";
const bars=L=>{const n=[0,0,0,0,0];L.forEach(q=>n[stage(q)]++);return`<span class="bar" role="img" aria-label="${n.map((x,i)=>STN[i]+": "+x).join(", ")}">${n.map((x,i)=>i&&x?`<i class="s${i}" style="flex:${x}"></i>`:"").join("")}<i style="flex:${n[0]}"></i></span>`};
function todayBox(){
  const p=plan(),D=S.day,n=p.due.length+p.now,run=D.a?D.run:D.run-1;
  const when=p.left>0?`Do egzaminu: ${num(p.left,"dzień","dni","dni")}. `:"";
  let h=n?`<h1>Na dziś: ${pytan(n)}</h1><p class="intro">${when}Powtórki: ${p.due.length}, nowe: ${p.now}. Sesja idzie rundami po ${ROUND}, więc możesz przerwać po każdej.</p>
    <div class="row"><a class="btn main link" href="#sesja">${D.a?"Ucz się dalej":"Zacznij naukę"}</a></div>`
   :`<h1>Plan na dziś zrobiony</h1><p class="intro">${when}Na jutro czeka już ${pytan(p.tom)} do powtórki.${p.fresh.length?"":" Nie ma już nowych pytań w wybranych bazach."}</p>
    <div class="row">${p.fresh.length?`<button type="button" class="btn main" id="extra">Dobierz 10 nowych</button>`:""}<a class="btn link" href="#egzamin">Sprawdź się na egzaminie</a></div>`;
  h+=`<p class="dim stat">${D.a?`Dzisiaj: ${num(D.a,"odpowiedź","odpowiedzi","odpowiedzi")}, dobrych ${Math.round(100*D.ok/D.a)}%.`:""}${run>1?` Nauka ${num(run,"dzień","dni","dni")} z rzędu.`:""}</p>`;
  h+=`<details class="plan"><summary>Ustaw plan nauki</summary><form class="filters" id="plan">
    <div><label class="l" for="pex">Data egzaminu</label><input type="date" id="pex" name="ex" min="${toIso(today()+1)}" value="${p.left>0?toIso(S.plan.ex):""}"><br><small class="dim">Aplikacja rozłoży nowe pytania na pozostałe dni</small></div>
    <div><label class="l" for="pn">Nowe pytania dziennie</label><input type="number" id="pn" name="n" min="0" max="200" value="${p.left>0?p.quota:S.plan.n}"${p.left>0?" disabled":""}>${p.left>0?`<br><small class="dim">Wyliczone z daty egzaminu</small>`:""}</div>
    <fieldset><legend>Z jakich baz</legend>${Object.entries(SRC).map(([k,v])=>`<label class="c"><input type="checkbox" name="src" value="${k}"${S.plan.src.includes(k)?" checked":""}>${v}</label>`).join("")}</fieldset></form></details>`;
  return h}
function wireToday(){
  const x=$("#extra");if(x)x.onclick=()=>{const p=plan();S.day.x=S.day.new+10-p.quota;save();L=null;location.hash="sesja"};
  $("#plan").onchange=e=>{const F=new FormData(e.currentTarget);let s=F.getAll("src");if(!s.length){e.target.checked=true;s=[e.target.value]}
    const ex=F.get("ex")?Date.parse(F.get("ex")+"T00:00:00Z")/864e5:0;
    S.plan={src:s,ex:ex>today()?ex:0,n:F.has("n")?Math.max(0,Math.min(200,Math.round(+F.get("n"))||0)):S.plan.n};S.day.x=0;save();L=null;
    const id=e.target.id,v=e.target.value,nm=e.target.name;home();$(".plan").open=true;const b=id?$("#"+id):$(`#plan [name=${nm}][value=${v}]`);if(b)b.focus()}}
function home(){
  const seen=Q.filter(q=>stage(q)>0).length,done=Q.filter(q=>stage(q)===4).length;
  let g="";
  Object.keys(SRC).forEach((k,r)=>{
    const L=Q.filter(q=>q.src[k]),n=[0,0,0,0,0];L.forEach(q=>n[stage(q)]++);
    g+=`<div class="lab"><strong>${SRC[k]}</strong><small>${pytan(L.length)}</small></div>`;
    for(let c=0;c<8;c++){const i=c-r;g+=i<0||i>4?`<span class="gap"></span>`:`<button type="button" class="cell s${i}" data-cell="${k},${i}"${n[i]?"":" disabled"} aria-label="${SRC[k]}, ${STN[i]}: ${n[i]}"><span>${ST[i]}</span><b>${n[i]}</b></button>`}
  });
  app.innerHTML=`${todayBox()}
  <h2 class="sec">Działy</h2>
  <ul class="topics">${DZIALY.list.map(([k,n])=>{const L=Q.filter(q=>topic(q)===k),m=L.filter(q=>stage(q)===4).length,b=L.filter(q=>stage(q)===1).length;return`<li><button type="button" data-topic="${k}"><strong>${n}</strong><small>opanowane ${m} z ${L.length}${b?`, do powtórki ${b}`:""}</small>${bars(L)}</button></li>`}).join("")}</ul>
  <h2 class="sec">Każde pytanie przechodzi przez potok</h2>
  <p class="intro">Dobra odpowiedź przesuwa pytanie o etap dalej, a następna powtórka wypada po 1, 3 i 7 dniach. Zła cofa je do RD. Kliknij pole, żeby ćwiczyć właśnie te pytania. ${seen?`Masz za sobą ${pytan(seen)} z ${Q.length}, opanowane: ${done}.`:""}</p>
  <div class="pipe">${g}</div>
  <ul class="legend">${ST.map((s,i)=>`<li><i class="s${i}"></i>${s}: ${STN[i]}</li>`).join("")}</ul>
  ${canSave?"":`<p class="res no">Przeglądarka nie pozwala zapisać postępów dla tej strony. Po zamknięciu karty licznik zacznie od nowa.</p>`}
  ${seen?`<p style="margin-top:2.5rem"><button type="button" class="quiet" id="reset">Wyczyść postępy</button></p>`:""}`;
  wireToday();
  app.querySelectorAll("[data-topic]").forEach(b=>b.onclick=()=>{S.f=Object.assign(defF(),{topic:b.dataset.topic});save();L=null;location.hash="nauka"});
  app.querySelectorAll("[data-cell]").forEach(b=>b.onclick=()=>{const[k,i]=b.dataset.cell.split(",");S.f=Object.assign(defF(),{src:[k],what:"e"+i});save();L=null;location.hash="nauka"});
  const r=$("#reset");if(r)r.onclick=async()=>{if(await ask("Wyczyścić etapy wszystkich pytań i historię egzaminów? Tego nie da się cofnąć. Oznaczone pytania zostaną.","Wyczyść postępy")){S.p={};S.d={};S.day=null;L=null;S.cur={};S.hist=[];save();home()}};
}
/* ---------- nauka ---------- */
const defF=()=>({src:Object.keys(SRC),kind:"all",what:"todo",order:"rand",img:false,topic:""});
let L=null;
function pool(f){return Q.filter(q=>f.src.some(k=>q.src[k])&&(f.kind==="all"||(f.kind==="test")===isTest(q))&&(!f.img||q.img)&&(!f.topic||topic(q)===f.topic)&&
  (f.what==="all"||(f.what==="todo"?stage(q)<4:f.what==="fav"?!!S.fav[q.id]:f.what==="due"?isDue(q):f.what==="bad"?stage(q)===1:stage(q)===+f.what[1])))}
const curKey=f=>f.src.join()+f.kind+(f.topic||"");
function build(first){
  const f=S.f;let p=pool(f);
  if(f.order==="rand")p=shuffle(p);
  else{const pos=q=>{for(const[i,k]of Object.keys(SRC).entries())if(f.src.includes(k)&&q.src[k])return i*1e6+q.src[k][0]*100};p=p.map((q,i)=>[pos(q),i,q]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
    const c=S.cur[curKey(f)],i=p.findIndex(q=>q.id===c);if(i>=0)p=p.slice(i).concat(p.slice(0,i))}
  if(first)p=[first].concat(p.filter(q=>q!==first));
  start("free",p);
}
/* runda: ROUND pytań, reszta puli czeka */
function start(mode,p){L={mode,rest:p.slice(),total:p.length};round()}
function round(){
  /* dwie wersje tego samego pytania nie trafiają do jednej rundy, bo jedna zdradzałaby drugą */
  const q=[],later=[],seen=new Set();
  for(const x of L.rest){const s=stem(x);if(q.length<ROUND&&(L.mode==="free"&&S.f&&S.f.order==="seq"||!seen.has(s))){q.push(x);seen.add(s)}else later.push(x)}
  Object.assign(L,{q,rest:later,size:q.length,n:0,good:0,miss:[]});next(true)}
function buildDay(){
  const p=plan(),k=q=>Object.keys(q.src).length,d=shuffle(p.due).sort((a,b)=>due(a)-due(b)),n=shuffle(p.fresh).sort((a,b)=>k(b)-k(a)).slice(0,p.now);
  /* każda runda miesza powtórki z nowymi w tej samej proporcji co cały dzień */
  const all=d.length+n.length,out=[];
  while(d.length||n.length){const c=Math.min(ROUND,d.length+n.length),m=Math.min(n.length,Math.max(c-d.length,Math.round(c*n.length/(d.length+n.length))));out.push(...shuffle(n.splice(0,m).concat(d.splice(0,c-m))))}
  start("day",out)}
function session(){
  if(!L||L.mode!=="day"||L.d!==today()||!L.q.length){buildDay();L.d=today()}
  app.innerHTML=`<h1 class="sr">Dzisiejsza nauka</h1><section id="card"></section>`;card()}
function next(init){if(!init)L.q.shift();const q=L.q[0];L.a={};L.show=false;L.ord=q&&orderOf(q);
  if(q&&L.mode==="free"&&S.f&&S.f.order==="seq"){S.cur[curKey(S.f)]=q.id;save()}}
function study(){
  if(!S.f)S.f=defF();if(!L||L.mode!=="free")build();
  const f=S.f,opt=(v,t)=>`<option value="${v}"${f.what===v?" selected":""}>${t}</option>`;
  app.innerHTML=`<h1 class="sr">Ćwiczenia</h1><details class="fd"${L.n||L.solo||innerWidth<820?"":" open"}><summary style="cursor:pointer;margin-bottom:.6rem">Wybór pytań: ${pytan(pool(f).length)}</summary>
  <form class="filters">
   <fieldset><legend>Baza</legend>${Object.entries(SRC).map(([k,v])=>`<label class="c"><input type="checkbox" name="src" value="${k}"${f.src.includes(k)?" checked":""}>${v}</label>`).join("")}</fieldset>
   <fieldset><legend>Rodzaj</legend>${[["all","Wszystkie"],["test","Testowe"],["task","Zadania i wpisywane"]].map(([v,t])=>`<label class="c"><input type="radio" name="kind" value="${v}"${f.kind===v?" checked":""}>${t}</label>`).join("")}<label class="c"><input type="checkbox" name="img"${f.img?" checked":""}>Tylko z rysunkiem</label></fieldset>
   <fieldset><legend>Kolejność</legend>${[["rand","Losowo"],["seq","Jak w PDF"]].map(([v,t])=>`<label class="c"><input type="radio" name="order" value="${v}"${f.order===v?" checked":""}>${t}</label>`).join("")}</fieldset>
   <div><label class="l" for="topic">Dział</label><select id="topic" name="topic"><option value="">Wszystkie</option>${DZIALY.list.map(([k,n])=>`<option value="${k}"${f.topic===k?" selected":""}>${n}</option>`).join("")}</select></div>
   <div><label class="l" for="what">Etap</label><select id="what" name="what">${opt("todo","Wszystkie nieopanowane")+opt("all","Wszystkie, także opanowane")+opt("due","Powtórki na dziś")+opt("fav","Oznaczone przeze mnie")+ST.map((s,i)=>opt("e"+i,s+": "+STN[i])).join("")}</select></div>
  </form></details><section id="card"></section>`;
  $(".filters").onchange=e=>{const F=new FormData(e.currentTarget);let s=F.getAll("src");if(!s.length){e.target.checked=true;s=[e.target.value]}
    S.f={src:s,kind:F.get("kind"),what:F.get("what"),order:F.get("order"),topic:F.get("topic"),img:!!F.get("img")};save();build();$(".fd>summary").textContent="Wybór pytań: "+pytan(L.total);card()};
  card();
}
function summary(c){
  if(!L.size){c.innerHTML=L.mode==="day"?`<h2>Na dziś to wszystko</h2><p>Wróć jutro albo ćwicz wybrany dział.</p><div class="acts"><a class="btn main link" href="#start">Wróć do planu</a></div>`:`<h2>Brak pytań dla tego wyboru</h2><p>Zmień bazę, dział, rodzaj albo etap powyżej.</p>`;return}
  const day=L.mode==="day",more=L.rest.length,first=L.size-L.miss.length;
  c.innerHTML=`<article class="q"><h2>Koniec rundy</h2><p class="score">${first} z ${L.size}</p><p>Tyle pytań udało się od pierwszego razu.${more?` W tej puli czeka jeszcze ${pytan(more)}.`:day?" Plan na dziś zrobiony.":" To już cała pula."}</p>
  <div class="acts">${more?`<button class="btn main" id="more">Następna runda</button>`:day?`<a class="btn main link" href="#start">Wróć do planu</a>`:`<button class="btn main" id="again">Jeszcze raz ta pula</button>`}${more?`<a class="btn link" href="#start">Przerwij</a>`:""}</div>
  ${L.miss.length?`<h3 class="sec">Przejrzyj jeszcze raz pytania z błędem</h3><p class="dim">Przypomnij sobie odpowiedź, zanim ją odsłonisz.</p>${L.miss.map(q=>`<details class="item" data-miss="${q.id}" style="--c:var(--rd)"><summary><span>${esc(text(q).slice(0,170))}</span></summary><div></div></details>`).join("")}`:""}</article>`;
  const on=(s,f)=>{const b=$(s,c);if(b)b.onclick=f};
  on("#more",()=>{round();card();top()});on("#again",()=>{if(L.solo)start("free",L.solo);else build();card();top()});
  c.querySelectorAll("[data-miss]").forEach(d=>d.ontoggle=()=>{const b=d.lastElementChild;if(d.open&&!b.firstChild)b.innerHTML=model(BY[d.dataset.miss])})}
/* pytanie z zaznaczoną poprawną odpowiedzią */
function model(q){
  const a=isTest(q)?{sel:q.a}:{v:(q.f||[]).map(f=>f.a)};let v=q.type==="op"?blocks(q,a,true):view(q,a,true);
  if(isTest(q))v=v.replace(/<em>dobrze<\/em>/g,"<em>poprawna</em>");const s=solution(q);return`<div class="q">${v}${s?`<div class="res">${s}</div>`:""}</div>`}
function card(){
  const c=$("#card"),q=L.q[0];
  if(!q)return summary(c);
  const op=q.type==="op",s=L.show;let r="";
  if(s){const v=L.v;
    if(op)r=`<div class="res">${solution(q)||"<p>W PDF nie ma rozwiązania tego zadania.</p>"}</div>${L.self==null?`<div class="acts"><span>Jak poszło?</span><button class="btn" data-self="0">Nie umiem</button><button class="btn" data-self=".5">Częściowo</button><button class="btn" data-self="1">Umiem</button></div>`:""}`;
    else r=`<div class="res ${v===1?"ok":"no"}"><p><strong>${L.peek?"Rozwiązanie":v===1?"Dobrze":v>0?`Częściowo: ${Math.round(v*100)}%`:"Źle"}</strong>${L.peek||v===1?"":". Pytanie wróci za chwilę."}</p>${solution(q)}</div>${related(q,v!==1)}`}
  const left=new Set(L.q.slice(s&&(!op||L.self!=null)?1:0)).size;
  c.innerHTML=`<article class="q"><div class="prog"><progress max="${L.size}" value="${L.size-left}" aria-label="Postęp rundy"></progress><span>${L.size-left} z ${L.size}</span></div><div class="meta">${bar(q)}<span>${TOP[topic(q)]}</span><span class="src">${where(q)}</span><span class="sp">${favBtn(q)}</span></div>
   <div id="qb">${view(q,L.a,s,L.ord)}</div>${r}
   <div class="acts">${s?(op&&L.self==null?"":`<button class="btn main" id="nx">Następne pytanie</button>${op||L.peek?"":L.v===1?`<button class="btn" id="gu">To był strzał</button>`:q.type==="in"||q.type==="cl"?`<button class="quiet" id="ov">Uznaj moją odpowiedź</button>`:""}`):`<button class="btn main" id="ck">${op?"Pokaż rozwiązanie":"Sprawdź"}</button>${op?"":`<button class="btn" id="pk">Nie wiem, pokaż</button>`}<button class="quiet" id="sk">Pomiń</button>`}</div>${s||!isTest(q)?"":`<p class="dim keys">Klawisze: 1–${Math.min(9,q.o.length)} zaznacza odpowiedź, Enter sprawdza i przechodzi dalej.</p>`}</article>`;
  const on=(i,fn)=>{const b=$(i,c);if(b)b.onclick=fn};
  on("#ck",()=>check(false));on("#pk",()=>check(true));on("#nx",()=>{next();card();top()});on("#gu",()=>{redo(false);next();card();top()});on("#ov",()=>{redo(true);L.v=1;card();$("#nx").focus()});
  on("#sk",()=>{L.q.push(L.q[0]);next();card();top()});
  c.querySelectorAll("[data-self]").forEach(b=>b.onclick=()=>{L.self=+b.dataset.self;finish(L.self);card();$("#nx").focus()});
  c.querySelector("#qb").onchange=e=>{if(isTest(q)&&!L.show){read(c,q,L.a);c.querySelectorAll(".opts label").forEach(l=>l.classList.toggle("sel",$("input",l).checked))}};
}
function top(){const c=$("#card");if(c.getBoundingClientRect().top<0)c.scrollIntoView();app.focus({preventScroll:true})}
/* zmiana oceny ostatniej odpowiedzi: cofa jej skutki i liczy ją od nowa */
function redo(ok){const q=L.q[0],b=L.back;
  if(b.p)S.p[q.id]=b.p;else delete S.p[q.id];if(b.d)S.d[q.id]=b.d;else delete S.d[q.id];S.day=b.day;L.n--;if(b.v===1)L.good--;
  L.miss=b.miss;L.q=b.q;finish(ok?1:0)}
function finish(v){const q=L.q[0];
  L.back={p:S.p[q.id],d:S.d[q.id],day:Object.assign({},roll()),v,miss:L.miss.slice(),q:L.q.slice()};
  L.n++;if(v===1)L.good++;else if(!L.miss.includes(q))L.miss.push(q);learn(q,v===1);
  if(v!==1&&!L.q.slice(1).includes(q))L.q.splice(Math.min(7,L.q.length),0,q)}
function check(peek){
  const q=L.q[0];read($("#card"),q,L.a);
  if(!peek&&q.type!=="op"&&!answered(q,L.a)){say("Najpierw zaznacz albo wpisz odpowiedź.");let h=$("#hint");if(!h){h=document.createElement("p");h.id="hint";h.className="dim";h.textContent="Najpierw zaznacz albo wpisz odpowiedź.";$(".acts").append(h)}return}
  L.show=true;L.peek=peek;L.self=null;
  if(q.type!=="op"){L.v=grade(q,L.a);if(peek)L.v=0;finish(L.v);say(L.v===1?"Dobrze":peek?"Pokazano rozwiązanie":"Źle lub częściowo")}
  card();const b=$("#nx");if(b)b.focus({preventScroll:true});
}
/* ---------- egzamin ---------- */
const pts=(q,k)=>k&&q.src[k]?(q.src[k][2]||1):isTest(q)?1:Math.max(...Object.values(q.src).map(v=>v[2]||1));
const SETS={
 e1:{n:"Część teoretyczna 2022/23",d:"45 pytań po 1 punkcie, 45 minut",min:45,mk:()=>shuffle(from("t")).slice(0,45).map(q=>[q,1])},
 e2:{n:"Część zadaniowa 2022/23",d:"7 zadań: 2 po 10 punktów i 5 po 5 punktów, 45 minut",min:45,mk:tasks},
 e3:{n:"Cały egzamin 2022/23",d:"Obie części razem: 45 pytań i 7 zadań, 90 punktów, 90 minut",min:90,mk:()=>SETS.e1.mk().concat(tasks())},
 e4:{n:"Sprawdzian 1, 2020/21",d:"30 pytań po 1 punkcie i zadanie otwarte za 10, 65 minut",min:65,mk:()=>mix("s1",30,1)},
 e5:{n:"Sprawdzian 2, 2020/21",d:"2 zadania po 10 punktów i 40 pytań po 1 punkcie, 95 minut",min:95,mk:()=>{const m=mix("s2",40,2);return m.slice(40).concat(m.slice(0,40))}}};
const from=k=>Q.filter(q=>q.src[k]);
function mix(k,a,b){const P=from(k);return shuffle(P.filter(q=>pts(q,k)<10)).slice(0,a).map(q=>[q,1]).concat(shuffle(P.filter(q=>pts(q,k)>=10)).slice(0,b).map(q=>[q,10]))}
function tasks(){const P=from("z"),b=shuffle(P.filter(q=>pts(q,"z")===10)).slice(0,2);return b.map(q=>[q,10]).concat(shuffle(P.filter(q=>pts(q,"z")<10)).slice(0,5).map(q=>[q,5]))}
function begin(name,items,min){
  S.exam={name,it:items.map(([q,p])=>({id:q.id,p,o:orderOf(q),a:{}})),i:0,end:min?Date.now()+min*6e4:0,t0:Date.now(),done:false};save();exam();scrollTo(0,0)}
function exam(){
  if(S.exam)return S.exam.done?result():run();
  app.innerHTML=`<h1>Wylosuj egzamin</h1><p class="intro">Punktacja jak w Moodle: częściowo dobra odpowiedź daje część punktów, ale jeden błędny wybór w pytaniu testowym zeruje całe pytanie.</p>
  <div class="sets">${Object.entries(SETS).map(([k,s])=>`<div class="set"><div><h3>${s.n}</h3><p>${s.d}</p></div><button class="btn main" data-set="${k}" aria-label="Losuj: ${s.n}">Losuj</button></div>`).join("")}</div>
  <h2>Własny zestaw</h2>
  <form class="filters" id="own" style="margin-top:.8rem">
   <fieldset><legend>Baza</legend>${Object.entries(SRC).map(([k,v])=>`<label class="c"><input type="checkbox" name="src" value="${k}" checked>${v}</label>`).join("")}</fieldset>
   <fieldset><legend>Rodzaj</legend><label class="c"><input type="checkbox" name="test" checked>Testowe</label><label class="c"><input type="checkbox" name="task" checked>Wpisywane i tabele</label><label class="c"><input type="checkbox" name="open">Otwarte (oceniasz samodzielnie)</label></fieldset>
   <div><label class="l" for="cnt">Liczba pytań</label><input type="number" id="cnt" name="n" min="1" max="200" value="20"></div>
   <div><label class="l" for="mins">Czas w minutach</label><input type="number" id="mins" name="m" min="0" max="300" value="20"><br><small class="dim">0 oznacza brak limitu</small></div>
   <div class="wide row"><button class="btn main">Losuj własny zestaw</button><span id="err" class="dim" role="alert"></span></div>
  </form>
  ${S.hist.length?`<h2>Ostatnie wyniki</h2><div class="tw" style="margin-top:.6rem"><table><tr><th>Data</th><th>Zestaw</th><th>Punkty</th><th>Wynik</th></tr>${S.hist.map(h=>`<tr><td>${new Date(h.d).toLocaleString("pl-PL",{dateStyle:"short",timeStyle:"short"})}</td><td>${esc(h.n)}</td><td>${fmt(h.s)} z ${h.m}</td><td>${Math.round(100*h.s/h.m)}%</td></tr>`).join("")}</table></div>`:""}`;
  app.querySelectorAll("[data-set]").forEach(b=>b.onclick=()=>{const s=SETS[b.dataset.set];begin(s.n,s.mk(),s.min)});
  $("#own").onsubmit=e=>{e.preventDefault();const F=new FormData(e.target),s=F.getAll("src");
    const P=Q.filter(q=>s.some(k=>q.src[k])&&(isTest(q)?F.get("test"):q.type==="op"?F.get("open"):F.get("task")));
    if(!P.length){$("#err").textContent="Zaznacz co najmniej jedną bazę i jeden rodzaj pytań.";return}
    const n=Math.max(1,Math.min(200,+F.get("n")||20));begin("Własny zestaw",shuffle(P).slice(0,n).map(q=>[q,1]),Math.max(0,Math.min(300,+F.get("m")||0)))};
}
let tick=null;
const mmss=s=>{s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(s%60).padStart(2,"0")};
function run(){
  const E=S.exam;clearInterval(tick);
  app.innerHTML=`<h1 class="sr">${esc(E.name)}</h1><div class="exam"><section id="eq"></section><aside class="side"><p class="dim" style="margin:0">${esc(E.name)}</p>${E.end?`<div class="clock" id="clk" role="timer"></div>`:""}<div class="map" id="map"></div><button class="btn" id="fin">Zakończ egzamin</button></aside></div>`;
  const T=()=>{const l=(E.end-Date.now())/1000,c=$("#clk");if(c){c.textContent=mmss(l);c.classList.toggle("low",l<300)}if(l<=0){clearInterval(tick);keep();close_(true)}};
  if(E.end){tick=setInterval(T,500);T();if(E.done)return}
  $("#fin").onclick=async()=>{keep();const left=E.it.filter(x=>!answered(BY[x.id],x.a)).length;if(await ask(left?`Bez odpowiedzi: ${left}. Zakończyć i zobaczyć wynik?`:"Zakończyć i zobaczyć wynik?","Zakończ egzamin"))close_()};
  item();
}
function keep(){const E=S.exam,r=$("#eq");if(!E||E.done||!r||!r.firstChild)return;const x=E.it[E.i];read(r,BY[x.id],x.a);save()}
function map(){const E=S.exam;$("#map").innerHTML=E.it.map((x,i)=>{const q=BY[x.id];let c=E.done?(x.s==null?"":x.s===1?"good":x.s>0?"part":"wrong"):answered(q,x.a)?"has":"";if(x.fl)c+=" fl";return`<button type="button" class="${c}" data-go="${i}"${i===E.i?' aria-current="true"':""} aria-label="Pytanie ${i+1}${answered(q,x.a)?", z odpowiedzią":""}${x.fl?", do sprawdzenia":""}">${i+1}</button>`}).join("");
  $("#map").querySelectorAll("button").forEach(b=>b.onclick=()=>go(+b.dataset.go))}
function go(i){keep();S.exam.i=i;save();item();const t=$("#eq");if(t.getBoundingClientRect().top<0)t.scrollIntoView()}
function item(){
  const E=S.exam,x=E.it[E.i],q=BY[x.id],n=E.it.length,r=$("#eq"),d=E.done;
  let extra="";
  if(d){extra=`<div class="res ${x.s==null?"":x.s===1?"ok":"no"}"><p><strong>${x.s==null?"Oceń swoje rozwiązanie":`${fmt(x.s*x.p)} z ${x.p} pkt`}</strong></p>${solution(q)}</div>`;
    if(q.type==="op")extra+=`<div class="grade"><label for="own-p">Punkty za to zadanie (0–${x.p})</label><input id="own-p" type="number" min="0" max="${x.p}" step="0.5" value="${x.s==null?"":x.s*x.p}"><button class="btn" id="gs">Zapisz punkty</button></div>`}
  r.innerHTML=`<article class="q"><div class="meta"><strong>Pytanie ${E.i+1} z ${n}</strong><span>${num(x.p,"punkt","punkty","punktów")}</span>${d?`<span>${where(q)}</span>`:""}<span class="sp"></span>${d?favBtn(q):`<button type="button" class="quiet" id="fl" aria-pressed="${!!x.fl}">${x.fl?"Do sprawdzenia":"Zaznacz do sprawdzenia"}</button>`}</div>
   <div>${view(q,x.a,d,x.o)}</div>${extra}
   <div class="acts"><button class="btn" id="pv"${E.i?"":" disabled"}>Poprzednie</button><button class="btn main" id="nx"${E.i<n-1?"":" disabled"}>Następne</button></div></article>`;
  $("#pv").onclick=()=>go(E.i-1);$("#nx").onclick=()=>go(E.i+1);
  if(!d){$("#fl").onclick=()=>{keep();x.fl=!x.fl;save();item()};r.oninput=()=>{keep();r.querySelectorAll(".opts label").forEach(l=>l.classList.toggle("sel",$("input",l).checked));map()}}else r.oninput=null;
  const g=$("#gs");if(g)g.onclick=()=>{const v=Math.max(0,Math.min(x.p,parseFloat($("#own-p").value.replace(",","."))||0));x.s=v/x.p;x.a.self=x.s;learn(q,x.s>=.8);score();save();result(E.i)};
  map();
}
function score(){const E=S.exam;E.s=E.it.reduce((a,x)=>a+(x.s||0)*x.p,0);E.m=E.it.reduce((a,x)=>a+x.p,0);const h=S.hist.find(h=>h.d===E.t0);if(h){h.s=E.s;h.m=E.m}}
function close_(late){
  const E=S.exam;clearInterval(tick);E.done=true;E.late=!!late;E.used=Math.round(((late?E.end:Date.now())-E.t0)/1000);
  E.it.forEach(x=>{const q=BY[x.id];x.s=grade(q,x.a);if(x.s!=null&&answered(q,x.a))learn(q,x.s===1);else if(!answered(q,x.a))x.s=0});
  S.hist.unshift({d:E.t0,n:E.name,s:0,m:1});S.hist=S.hist.slice(0,10);score();save();E.i=0;result();scrollTo(0,0);
}
function byTopic(E){
  const T={};E.it.forEach(x=>{const t=T[topic(BY[x.id])]=T[topic(BY[x.id])]||[0,0];t[0]+=(x.s||0)*x.p;t[1]+=x.p});
  return Object.entries(T).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).map(([k,[s,m]])=>`<li><button type="button" data-topic="${k}"><strong>${TOP[k]}</strong><small>${fmt(s)} z ${m} pkt</small><span class="bar"><i class="okb" style="flex:${s}"></i><i style="flex:${m-s}"></i></span></button></li>`).join("")}
function result(i){
  const E=S.exam;clearInterval(tick);if(i!=null)E.i=i;
  const wait=E.it.filter(x=>x.s==null).length,g=E.it.filter(x=>x.s===1).length,b=E.it.filter(x=>x.s===0).length;
  app.innerHTML=`<h1>${esc(E.name)}</h1><p class="score">${fmt(E.s)} z ${E.m}</p>
  <p>${Math.round(100*E.s/E.m)}% punktów w ${mmss(E.used)}. Dobrze: ${g}, częściowo: ${E.it.length-g-b-wait}, źle lub bez odpowiedzi: ${b}.${E.late?" Czas się skończył.":""}</p>
  ${wait?`<p class="res">Do samodzielnej oceny: ${wait}. Otwórz zadanie, porównaj je z odpowiedziami z PDF i wpisz punkty.</p>`:""}
  <div class="acts" style="margin-bottom:2rem"><button class="btn main" id="new">Wylosuj kolejny egzamin</button><button class="btn" id="fixb">Ćwicz pytania z błędem</button></div>
  <h2>Wynik według działów</h2><p class="dim">Najsłabsze na górze. Kliknij dział, żeby go poćwiczyć.</p><ul class="topics res-t">${byTopic(E)}</ul>
  <h2 style="margin-bottom:1rem">Przegląd odpowiedzi</h2><div class="exam"><section id="eq"></section><aside class="side"><div class="map" id="map"></div></aside></div>`;
  $("#new").onclick=()=>{S.exam=null;save();exam();scrollTo(0,0)};
  $("#fixb").onclick=()=>{const p=E.it.filter(x=>x.s!==1).map(x=>BY[x.id]);S.f=defF();start("free",p);L.solo=p;location.hash="nauka"};
  app.querySelectorAll("[data-topic]").forEach(b=>b.onclick=()=>{S.f=Object.assign(defF(),{topic:b.dataset.topic});save();L=null;location.hash="nauka"});
  item();
}
/* ---------- baza ---------- */
let D={t:"",k:"",n:40};
function base(){
  app.innerHTML=`<h1>Baza pytań</h1><form class="filters" style="margin-top:1rem" onsubmit="return false"><div><label class="l" for="fs">Szukaj</label><input type="search" id="fs" value="${esc(D.t)}" placeholder="np. kieszeń, U2, potok" style="width:100%"></div>
  <div><label class="l" for="fk">Baza</label><select id="fk"><option value="">Wszystkie</option>${Object.entries(SRC).map(([k,v])=>`<option value="${k}"${D.k===k?" selected":""}>${v}</option>`).join("")}<option value="img"${D.k==="img"?" selected":""}>Tylko z rysunkiem</option></select></div><div><label class="l" for="ft">Dział</label><select id="ft"><option value="">Wszystkie</option>${DZIALY.list.map(([k,n])=>`<option value="${k}"${D.t2===k?" selected":""}>${n}</option>`).join("")}</select></div></form><div id="ls"></div>`;
  const go=()=>{D.t=$("#fs").value;D.k=$("#fk").value;D.t2=$("#ft").value;D.n=40;list()};$("#fs").oninput=go;$("#fk").onchange=$("#ft").onchange=go;list();
}
const IDX=new Map(Q.map(q=>[q.id,(text(q)+" "+(q.o||[]).map(o=>typeof o==="string"?plain(o):o.t).join(" ")+" "+(q.b.filter(b=>b.t).map(b=>b.t.flat().join(" ")).join(" "))).toLowerCase()]));
function list(){
  const w=D.t.toLowerCase().split(/\s+/).filter(Boolean),R=Q.filter(q=>(!D.k||(D.k==="img"?q.img:q.src[D.k]))&&(!D.t2||topic(q)===D.t2)&&w.every(x=>IDX.get(q.id).includes(x)));
  const hi=s=>{let h=esc(s);w.forEach(x=>{if(x.length>1)h=h.replace(new RegExp("("+esc(x).replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")(?![^<]*>)(?![^&]*;)","gi"),"<mark>$1</mark>")});return h};
  $("#ls").innerHTML=`<p class="dim">${R.length?"Znaleziono "+pytan(R.length)+".":"Nic nie pasuje. Spróbuj krótszego słowa albo innej bazy."}</p>`+R.slice(0,D.n).map(q=>{const t=text(q);return`<details class="item" data-id="${q.id}" style="--c:var(--${ST[stage(q)].toLowerCase()})"><summary><span>${hi(t.length>170?t.slice(0,170)+"…":t)}</span><small>${Object.keys(q.src).map(k=>SRC[k].replace(/,? 20/," 20")).slice(0,2).join(", ")}</small></summary><div></div></details>`}).join("")+(R.length>D.n?`<p><button class="btn" id="more">Pokaż kolejne</button></p>`:"");
  const m=$("#more");if(m)m.onclick=()=>{D.n+=60;list()};
  $("#ls").querySelectorAll("details").forEach(d=>d.ontoggle=()=>{const b=d.lastElementChild;if(!d.open||b.firstChild)return;const q=BY[d.dataset.id];
    b.innerHTML=`<div class="q"><div class="meta">${bar(q)}<span>${TOP[topic(q)]}</span><span>${where(q)}</span>${favBtn(q)}</div>${model(q)}${related(q,false)}<div class="acts"><button class="btn" data-one="${q.id}">Ćwicz to pytanie</button></div></div>`;
    $("[data-one]",b).onclick=()=>{S.f=S.f||defF();start("free",[q]);L.solo=[q];location.hash="nauka"}});
}
/* ---------- nawigacja i zdarzenia ---------- */
function route(first){
  if($("#eq")&&S.exam&&!S.exam.done)keep();clearInterval(tick);
  const h=location.hash.slice(1)||"start";({sesja:session,nauka:study,egzamin:exam,baza:base}[h]||home)();
  document.querySelectorAll(".top nav a").forEach(a=>a.getAttribute("href")==="#"+(h==="sesja"?"start":h)?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  if(first!==true){scrollTo(0,0);app.focus({preventScroll:true})}
}
addEventListener("hashchange",route);addEventListener("pagehide",()=>keep());
document.addEventListener("click",e=>{
  const f=e.target.closest("[data-fav]");if(f){const i=f.dataset.fav;S.fav[i]?delete S.fav[i]:S.fav[i]=1;save();f.setAttribute("aria-pressed",!!S.fav[i]);f.textContent=S.fav[i]?"Oznaczone":"Oznacz"}
  const z=e.target.closest("[data-zoom]");if(z){const d=$("#zoom"),i=$("img",d);i.src=z.dataset.zoom;i.alt=$("img",z).alt;i.style.setProperty("--w",z.dataset.w+"px");d.showModal()}
  if(e.target.id==="zoom")e.target.close();
});
document.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector("dialog[open]"))return;
  const t=e.target,typing=/^(TEXTAREA|SELECT)$/.test(t.tagName)||(t.tagName==="INPUT"&&!/checkbox|radio/.test(t.type)),r=$("#card")||$("#eq");
  if(!r||t.closest(".filters"))return;
  if(e.key==="Enter"&&t.tagName!=="TEXTAREA"&&!/^(BUTTON|A|SUMMARY)$/.test(t.tagName)){const b=$("#ck",r)||$("#nx",r);if(b&&!b.disabled){e.preventDefault();b.click()}return}
  if(typing)return;
  const n=/^[1-9]$/.test(e.key)?+e.key-1:/^[a-o]$/i.test(e.key)?e.key.toLowerCase().charCodeAt(0)-97:-1,i=r.querySelectorAll(".opts input:not(:disabled)")[n];
  if(i){e.preventDefault();i.click();return}
  if(e.key==="ArrowRight"&&$("#eq")&&!$("#nx").disabled)$("#nx").click();
  if(e.key==="ArrowLeft"&&$("#eq")&&!$("#pv").disabled)$("#pv").click();
});
function theme(t){document.documentElement.dataset.theme=t;$("#theme").textContent=t==="dark"?"Jasny motyw":"Ciemny motyw"}
theme(S.theme||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));
$("#theme").onclick=()=>{S.theme=document.documentElement.dataset.theme==="dark"?"light":"dark";theme(S.theme);save()};
route(true);
})();
