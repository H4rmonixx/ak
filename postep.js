"use strict";
/* Zapis postępów w cookies.
   ak_t  czas zapisu
   ak_q0, ak_q1  pytania po 7 znaków: 4 to skrót id, 1 etap i oznaczenie, 2 dzień powtórki
   ak_p, ak_o    etapy i oznaczenia w starszym zapisie, tylko do odczytu
   ak_u  ustawienia, plan nauki, miejsce w bazie i historia egzaminów
   ak_e0, ak_e1...  bieżący egzamin
   Pełna kopia jest też w localStorage; przy starcie wygrywa nowszy zapis. */
(function(){
const KEY="ak-nauka-1", AGE=400*24*60*60, PART=3800, TOTAL=12000; /* Vercel odrzuca nagłówek Cookie większy niż 16 KB */
const Q=window.PYTANIA||[];
const b64=s=>btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const enc=x=>b64(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x))));
const dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))));
/* 6 pierwszych cyfr szesnastkowych id = 4 znaki; skrót zależy od id, więc zmiana kolejności pytań nic nie psuje */
const short=id=>b64(id.slice(0,6).match(/../g).map(h=>String.fromCharCode(parseInt(h,16))).join(""));
const ID={},SH={};Q.forEach(q=>{const s=short(q.id);SH[q.id]=s;ID[s]=q.id});
const ids=s=>((s||"").match(/.{4}/g)||[]).map(x=>ID[x]).filter(Boolean);
const n36=a=>a.map(i=>i.toString(36)).join(""), un36=s=>[...s].map(c=>parseInt(c,36));

/* dzień powtórki jako liczba dni od 1.12.2026, dwie cyfry w systemie 36; 00 = od razu */
const DAY0=Date.UTC(2026,11,1)/864e5;
const day2=d=>Math.max(0,Math.min(1295,(d||0)-DAY0)).toString(36).padStart(2,"0");
function put(C,name,s){for(let i=0;i*PART<s.length;i++)C[name+i]=s.slice(i*PART,(i+1)*PART)}
function get(C,name){let s="";for(let i=0;C[name+i];i++)s+=C[name+i];return s}

/* ---------- egzamin ---------- */
function packExam(E,room){
  const head=enc([E.name,E.i,E.end,E.t0,E.done?1:0,E.late?1:0,E.used||0,E.s||0,E.m||0]);
  const it=E.it.filter(x=>SH[x.id]).map(x=>{const a=x.a||{};
    return [SH[x.id],x.p,x.o?n36(x.o):"",
      a.sel?"s"+n36(a.sel):a.t?"t"+enc(a.t):a.v&&a.v.some(Boolean)?"v"+enc(a.v):"",
      x.fl?1:"",x.s===undefined?"":x.s===null?"n":Math.round(x.s*1e6)/1e6]});
  const join=()=>[head].concat(it.map(x=>x.join("~"))).join("!");
  let s=join();
  /* za długie rozwiązania zostają tylko w localStorage, od najdłuższego */
  const long=it.filter(x=>/^[tv]/.test(x[3])).sort((a,b)=>b[3].length-a[3].length);
  while(s.length>room&&long.length){long.shift()[3]="";s=join()}
  return s.length>room?"":s;
}
function unpackExam(s){
  const L=s.split("!"),h=dec(L.shift());
  const E={name:h[0],i:h[1],end:h[2],t0:h[3],done:!!h[4],late:!!h[5],used:h[6],s:h[7],m:h[8]};
  E.it=L.map(r=>{const[c,p,o,a,fl,sc]=r.split("~"),x={id:ID[c],p:+p,o:o?un36(o):null,a:{}};
    if(a[0]==="s")x.a.sel=un36(a.slice(1));else if(a[0]==="t")x.a.t=dec(a.slice(1));else if(a[0]==="v")x.a.v=dec(a.slice(1));
    if(fl)x.fl=true;if(sc!=="")x.s=sc==="n"?null:+sc;return x}).filter(x=>x.id);
  if(!E.it.length)return null;
  E.i=Math.min(E.i,E.it.length-1);return E;
}

/* ---------- cały stan ---------- */
function pack(S){
  const C={ak_t:S.ts.toString(36)};
  put(C,"ak_q",[...new Set(Object.keys(S.p).concat(Object.keys(S.fav)))].filter(id=>SH[id]&&(S.p[id]||S.fav[id]))
    .map(id=>SH[id]+((S.p[id]||0)+(S.fav[id]?5:0))+day2(S.p[id]?S.d[id]:0)).join(""));
  C.ak_u=enc({cur:S.cur,hist:S.hist,f:S.f,theme:S.theme,plan:S.plan,day:S.day});
  if(S.exam)put(C,"ak_e",packExam(S.exam,TOTAL-Object.values(C).join("").length));
  return C;
}
function unpack(C){
  const S=C.ak_u?dec(C.ak_u):{};S.ts=parseInt(C.ak_t,36);S.p={};S.fav={};S.d={};
  (get(C,"ak_q").match(/.{7}/g)||[]).forEach(r=>{const id=ID[r.slice(0,4)],n=+r[4],d=parseInt(r.slice(5),36);if(!id)return;
    if(n%5)S.p[id]=n%5;if(n>4)S.fav[id]=1;if(d)S.d[id]=DAY0+d});
  (C.ak_p||"").split(".").forEach((g,i)=>ids(g).forEach(id=>S.p[id]=i+1));
  ids(C.ak_o).forEach(id=>S.fav[id]=1);
  const e=get(C,"ak_e");
  S.exam=null;if(e)try{S.exam=unpackExam(e)}catch(x){}
  return S;
}
function readCookies(){const C={};document.cookie.split(/; */).forEach(c=>{const i=c.indexOf("=");if(c.startsWith("ak_"))C[c.slice(0,i)]=c.slice(i+1)});return C}
function writeCookies(C){
  const now=readCookies(),end="; Path=/; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");
  for(const k in now)if(!(k in C))document.cookie=k+"=; Max-Age=0"+end;
  for(const k in C)if(now[k]!==C[k])document.cookie=k+"="+C[k]+"; Max-Age="+AGE+end;
  const after=readCookies();return Object.keys(C).every(k=>after[k]===C[k]);
}

let last=null,dirty=false;
function save(S){
  S.ts=Math.max(Date.now(),(S.ts||0)+1);dirty=true;
  let a=false,b=false;
  try{localStorage.setItem(KEY,JSON.stringify(S));a=true}catch(e){}
  try{last=pack(S);b=writeCookies(last)}catch(e){}
  return a||b;
}
function load(){
  let a=null,b=null;
  try{a=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  try{const C=readCookies();if(C.ak_t)b=unpack(C)}catch(e){}
  return b&&(!a||b.ts>(a.ts||0))?b:a;
}
/* przedłuża ważność cookies przez serwer */
function renew(){
  if(!/^http/.test(location.protocol)||!last)return;
  dirty=false;
  /* odpowiedź mogła cofnąć zapis zrobiony w trakcie żądania, więc na końcu poprawiamy różnice */
  fetch("/api/zapis",{method:"POST",keepalive:true}).then(()=>writeCookies(last)).catch(()=>{});
}
addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&dirty)renew()});
window.POSTEP={load,save,renew,pack,unpack};
})();
