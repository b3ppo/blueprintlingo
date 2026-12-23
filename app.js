{
/* ================= Grundlagen ================= */
const SPK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="w1" d="M16.5 8.5a5 5 0 0 1 0 7"/><path class="w2" d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const XI='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="#A9B1C0" stroke-width="2.2" stroke-linecap="round"/></svg>';
const LANGS=['en','es','sv','it'];
const COL={de:0,en:1,es:2,sv:3,it:4};
const TL={B:'Bedeutung',S:'Schreibweise',A:'Aussprache',W:'Wortstellung'};
const IV=[0,1,3,7,14,30,60];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ds=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ds(new Date());
const addDays=(s,n)=>{const [y,m,d]=s.split('-').map(Number);return ds(new Date(y,m-1,d+n))};
const yday=()=>addDays(today(),-1);
const fmtD=(s,o)=>new Date(s+'T12:00').toLocaleDateString('de-DE',o||{day:'numeric',month:'short'});
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[-–_']/g,' ').replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
function lev(a,b){const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
const sim=(a,b)=>{const L=Math.max(a.length,b.length);return L?1-lev(a,b)/L:1};
const ld=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){aud('Speichern fehlgeschlagen – ist der Speicher voll?')}};
const S2=x=>typeof x==='string'?x.trim().slice(0,400):'';

let CFG=Object.assign({key:'',model:'gemini-flash-latest',rate:.9,lvl:'B',auto:true},ld('bs.cfg')||{});
let lang=ld('bs.lang');
let P=null,BW=[],PH=[],words=[],byId={},S=null;
let view='home',L=null,plan=null,tick=null;
const IM={text:'',busy:false,res:null,err:'',mode:'dict'};
const CV={busy:false,err:'',hint:null};

function strip(s){return norm(s).replace(P.art,'')}
function newS(){return{p:{next:0,last:'',streak:0,days:[]},e:{},c:{},s:null,chat:null,g:[],talks:[],r:{}}}
function loadLang(code){
  lang=code;sv('bs.lang',code);P=window.PACKS[code];
  BW=[];P.cats.forEach(([c,l])=>l.forEach(w=>BW.push({id:'w'+BW.length,t:w[0],de:w[1],ex:w[2]||'',ls:w[3]||'',tip:w[4]||'',cat:c})));
  PH=[];const pr=(window.PHR||{})[code]||{};Object.keys(pr).forEach(c=>pr[c].forEach(x=>PH.push({id:'p'+PH.length,t:x[0],de:x[1],cat:c,kind:'phr',ex:'',ls:'',tip:''})));
  words=BW.slice();byId=Object.fromEntries(words.concat(PH).map(w=>[w.id,w]));
  S=Object.assign(newS(),ld('bs.'+code)||{});['c','e','r'].forEach(k=>{S[k]=S[k]||{}});S.g=S.g||[];S.talks=S.talks||[];
  for(const k in S.c)addCustom(S.c[k]);
  // Übernahme älterer Stände: Gelerntes bekommt einen Wiederholungstermin
  BW.slice(0,S.p.next).forEach((w,i)=>{if(!S.r[w.id])S.r[w.id]={b:1,due:addDays(today(),i%5)}});
  cust().filter(c=>c.learned&&!S.r[c.id]).forEach((c,i)=>{S.r[c.id]={b:1,due:addDays(today(),i%5)}});
  plan=null;L=null;IM.res=null;CV.busy=false;CV.err='';CV.hint=null;
  document.documentElement.lang='de';document.title='BlueprintLingo';
}
const save=()=>sv('bs.'+lang,S);
function addCustom(c){if(!c||!c.id||byId[c.id])return;const w={id:c.id,t:c.t,de:c.de,ex:c.ex||'',tip:c.tip||'',ls:c.ls||'',cat:'Importiert'};words.push(w);byId[c.id]=w}
const cust=()=>Object.values(S.c).filter(c=>byId[c.id]);
const isPh=w=>w&&w.kind==='phr';
const nLearned=()=>Math.min(S.p.next,BW.length)+cust().filter(c=>c.learned).length;
const lsH=w=>esc(w.ls||'').replace(/([A-ZÄÖÜ]{2,}|\b[A-ZÄÖÜ]\b)/g,'<b>$1</b>');
const lsBlock=w=>w.ls?`<div class="lsx"><span>Sprich:</span>${lsH(w)}</div>`:'';
const LEG=()=>`<details class="leg"><summary>So liest du die Lautschrift</summary><ul>${P.legend.map(x=>'<li>'+x+'</li>').join('')}</ul></details>`;
const sayBtn=(t,l,cls)=>`<button class="ico ${cls||''}" data-say="${esc(t)}">${SPK}${l||'Anhören'}</button>`;

/* ================= Ton ================= */
function aud(m){const el=$('#aud');el.textContent=m;el.className=m?'show':'';clearTimeout(aud.t);if(m)aud.t=setTimeout(()=>{el.className=''},4500)}
function voice(){try{const v=speechSynthesis.getVoices(),c=P.voice.toLowerCase().replace('_','-');return v.find(x=>x.lang.toLowerCase().replace('_','-')===c)||v.find(x=>x.lang.toLowerCase().startsWith(P.code))||null}catch(e){return null}}
let playing=null;
function markPlay(){document.querySelectorAll('[data-say]').forEach(b=>{const on=playing!==null&&b.dataset.say===playing;b.classList.toggle('playing',on);b.setAttribute('aria-pressed',on?'true':'false')})}
function stopSay(){try{speechSynthesis.cancel()}catch(e){}try{stopG()}catch(e){}playing=null;markPlay()}
function say(t,rate){
  if(playing===t){stopSay();return}
  if(gOn()){
    stopSay();playing=t;markPlay();acUnlock();
    const r=rate||CFG.rate,end=()=>{if(playing===t){playing=null;markPlay()}};
    gSynth(t,r).then(buf=>{if(playing!==t)return;return playBuf(buf,end)}).catch(e=>{if(playing!==t)return;playing=null;GV.last=gErrMsg(e);aud(GV.last+' Ich nehme die iPhone-Stimme.');sayIOS(t,rate)});
    return;
  }
  sayIOS(t,rate);
}
function sayIOS(t,rate){
  if(!('speechSynthesis' in window)){aud('Dieses Gerät kann keinen Text vorlesen.');return}
  try{
    const u=new SpeechSynthesisUtterance(t);u.lang=P.voice;u.rate=rate||CFG.rate;const v=voice();if(v)u.voice=v;
    let ok=false;u.onstart=()=>{ok=true;playing=t;markPlay()};
    const end=()=>{if(playing===t){playing=null;markPlay()}};u.onend=end;u.onerror=end;
    speechSynthesis.cancel();playing=t;markPlay();speechSynthesis.speak(u);
    setTimeout(()=>{if(!ok){end();aud(`Kein Ton? Lautstärke hochdrehen und den Stummschalter ausschalten. Fehlt die ${P.name}-Stimme: Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen.`)}},1800);
  }catch(e){aud('Vorlesen hat nicht geklappt.')}
}
/* ================= Premium-Stimmen (Google Cloud) ================= */
let AC=null,SRC=null;
function acUnlock(){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  try{
    if(AC&&AC.state==='closed')AC=null;
    if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();
    if(AC.state!=='running')AC.resume().catch(()=>{});
  }catch(e){}
}
/* iOS legt den Audio-Kanal nach Hintergrund/Anruf still ("interrupted") – dann frisch anlegen */
function acFresh(){try{if(AC)AC.close()}catch(e){}AC=null;acUnlock()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&AC&&AC.state!=='running')acFresh()});
document.addEventListener('pointerdown',acUnlock,true);document.addEventListener('click',acUnlock,true);
let DBP=null;
function idb(){if(DBP)return DBP;DBP=new Promise((res,rej)=>{const r=indexedDB.open('bl-tts',1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return DBP}
async function ttsGet(k){try{const d=await idb();return await new Promise(res=>{const q=d.transaction('a').objectStore('a').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})}catch(e){return null}}
async function ttsPut(k,v){try{const d=await idb();await new Promise(res=>{const t=d.transaction('a','readwrite');t.objectStore('a').put(v,k);t.oncomplete=res;t.onerror=res})}catch(e){}}
async function ttsClear(){try{const d=await idb();await new Promise(res=>{const t=d.transaction('a','readwrite');t.objectStore('a').clear();t.oncomplete=res;t.onerror=res})}catch(e){}}
async function ttsCount(){try{const d=await idb();return await new Promise(res=>{const q=d.transaction('a').objectStore('a').count();q.onsuccess=()=>res(q.result);q.onerror=()=>res(0)})}catch(e){return 0}}
const GV={list:{},err:''};
async function gVoices(code){
  if(GV.list[code])return GV.list[code];
  const loc=window.PACKS[code].voice;
  const r=await fetch(`https://texttospeech.googleapis.com/v1/voices?languageCode=${encodeURIComponent(loc)}&key=${encodeURIComponent(CFG.gkey)}`);
  if(!r.ok){const e=new Error('http');e.status=r.status;throw e}
  const j=await r.json();
  const rank=n=>/Chirp3-HD/.test(n)?0:/Chirp-HD/.test(n)?1:/Studio/.test(n)?2:/Neural2/.test(n)?3:/Wavenet/.test(n)?4:9;
  const v=(j.voices||[]).filter(x=>(x.languageCodes||[]).includes(loc)).map(x=>({name:x.name,g:x.ssmlGender,r:rank(x.name)})).filter(x=>x.r<9).sort((a,b)=>a.r-b.r||a.name.localeCompare(b.name));
  GV.list[code]=v;return v;
}
async function gVoiceName(){
  CFG.gv=CFG.gv||{};
  if(CFG.gv[P.code])return CFG.gv[P.code];
  const v=await gVoices(P.code);if(!v.length)throw new Error('novoice');
  CFG.gv[P.code]=v[0].name;sv('bs.cfg',CFG);return v[0].name;
}
async function gSynth(text,rate){
  const name=await gVoiceName(),k=name+'|'+rate+'|'+text;
  let buf=await ttsGet(k);if(buf)return buf;
  const body=r=>JSON.stringify({input:{text},voice:{languageCode:P.voice,name},audioConfig:Object.assign({audioEncoding:'MP3'},r?{speakingRate:r}:{})});
  const url=`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(CFG.gkey)}`;
  let res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:body(rate)});
  if(res.status===400&&rate)res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:body(null)});
  if(!res.ok){const e=new Error('http');e.status=res.status;throw e}
  const j=await res.json(),bin=atob(j.audioContent||'');const u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  buf=u8.buffer;await ttsPut(k,buf);return buf;
}
function stopG(){try{if(SRC){SRC.onended=null;SRC.stop()}}catch(e){}SRC=null}
async function playBuf(buf,onend){
  acUnlock();if(!AC)throw new Error('noac');
  if(AC.state!=='running'){try{await Promise.race([AC.resume(),new Promise(r=>setTimeout(r,400))])}catch(e){}}
  if(AC.state!=='running'){acFresh();try{await Promise.race([AC.resume(),new Promise(r=>setTimeout(r,400))])}catch(e){}}
  if(AC.state!=='running')throw new Error('noac');
  const ab=await AC.decodeAudioData(buf.slice(0));
  stopG();const s=AC.createBufferSource();s.buffer=ab;s.connect(AC.destination);s.onended=onend;SRC=s;s.start(0);
}
const gOn=()=>!!(CFG.gkey&&CFG.gtts!==false);
function gErrMsg(e){const s=e&&e.status;return s===403?'Google-Stimmen: Schlüssel nicht freigegeben (Text-to-Speech-API aktiviert und Schlüssel für diese Seite erlaubt?).':s===400?'Google-Stimmen: Der Schlüssel wird nicht akzeptiert.':s===429?'Google-Stimmen: gerade zu viele Anfragen.':e&&e.message==='novoice'?`Google hat für ${P.name} keine passende Stimme gefunden.`:e&&e.message==='noac'?'Der Audio-Kanal ist blockiert (App einmal ganz schließen und neu öffnen).':!navigator.onLine?'Offline – neue Sätze brauchen Internet, gespeicherte laufen offline.':'Google-Stimme nicht erreichbar.'}

function unlockAudio(){try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
try{speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>speechSynthesis.getVoices()}catch(e){}

/* ================= Kluges Wiederholen ================= */
function srUpd(id,ok){const r=S.r[id]||{b:0};r.b=ok?Math.min(6,(r.b||0)+1):1;r.due=addDays(today(),IV[r.b]);S.r[id]=r}
function dueItems(){const t=today();return Object.keys(S.r).filter(id=>byId[id]&&S.r[id].due<=t).sort((a,b)=>S.r[a].due.localeCompare(S.r[b].due)||S.r[a].b-S.r[b].b).map(id=>byId[id])}
const stage=id=>S.r[id]?S.r[id].b:0;

/* ================= Lernlogik ================= */
function openErrs(){return Object.values(S.e).filter(e=>!e.res&&byId[e.id]).sort((a,b)=>b.tot-a.tot||String(b.last[0]&&b.last[0].d).localeCompare(String(a.last[0]&&a.last[0].d)))}
function phrCat(cat){
  if(PH.some(p=>p.cat===cat))return cat;
  const nw=BW[Math.min(S.p.next,BW.length-1)];return nw?nw.cat:PH[0]&&PH[0].cat;
}
function makePlan(mode){
  if(mode==='errors'){const r=openErrs().slice(0,6).map(e=>byId[e.id]);return{mode,neu:[],nph:[],rev:r,theme:'Deine Fehler',cat:r[0]&&r[0].cat}}
  if(mode==='review'){const r=dueItems().slice(0,8);return{mode,neu:[],nph:[],rev:r,theme:'Wiederholung',cat:r[0]&&r[0].cat}}
  const errs=openErrs().slice(0,2).map(e=>byId[e.id]);
  const due=dueItems().filter(w=>!errs.includes(w));
  const rev=errs.concat(due).slice(0,3);
  const room=6-rev.filter(w=>!isPh(w)).length;
  const cn=cust().filter(c=>!c.learned).map(c=>byId[c.id]).slice(0,room);
  const neu=cn.concat(BW.slice(S.p.next,S.p.next+Math.max(0,Math.min(room-cn.length,BW.length-S.p.next)))).filter(w=>!rev.includes(w));
  const theme=neu[0]?neu[0].cat:'Wiederholung';
  const cat=phrCat(neu[0]?neu[0].cat:(rev[0]&&rev[0].cat));
  let nph=PH.filter(p=>p.cat===cat&&!S.r[p.id]).slice(0,2);
  if(!nph.length)nph=PH.filter(p=>!S.r[p.id]).slice(0,2);
  let r2=rev;
  if(!neu.length&&!nph.length){const learned=Object.keys(S.r).map(id=>byId[id]).filter(Boolean);r2=rev.concat(shuf(learned.filter(w=>!rev.includes(w))).slice(0,6-rev.length))}
  return{mode:'daily',neu,nph,rev:r2,theme,cat};
}
function steps(p){
  const st=[],ws=p.neu.concat(p.rev.filter(w=>!isPh(w))),ps=p.nph.concat(p.rev.filter(isPh));
  p.neu.forEach(w=>st.push({k:'learn',w}));
  p.nph.forEach(w=>st.push({k:'plearn',w}));
  shuf(ws).forEach(w=>st.push({k:'mc',w}));
  shuf(ws).forEach(w=>st.push({k:'type',w}));
  ws.slice(0,3).forEach(w=>st.push({k:'speak',w}));
  shuf(ps).forEach(w=>st.push({k:'build',w}));
  return st;
}
const estMin=st=>Math.max(3,Math.round(st.length*.27));
function rec(w,t,a){
  const e=S.e[w.id]||{id:w.id,n:{B:0,S:0,A:0,W:0},tot:0,last:[],ok:0,res:false};
  e.n=Object.assign({B:0,S:0,A:0,W:0},e.n);e.n[t]++;e.tot++;e.ok=0;e.res=false;
  e.last=[{t,a:String(a).slice(0,100),d:today()}].concat(e.last||[]).slice(0,5);
  S.e[w.id]=e;L.err++;L.okm[w.id]=false;save();
}
function good(w){const e=S.e[w.id];if(e&&!e.res){e.ok++;if(e.ok>=4)e.res=true}if(L.okm[w.id]!==false)L.okm[w.id]=true}

/* ================= Zwischenspeicher ================= */
function ser(){return L?{mode:L.p.mode,neu:L.p.neu.map(w=>w.id),nph:L.p.nph.map(w=>w.id),rev:L.p.rev.map(w=>w.id),theme:L.p.theme,cat:L.p.cat,st:L.st.map(x=>({k:x.k,id:x.w.id,o:x.o?x.o.map(o=>o.id):null})),i:resumeIdx(),err:L.err,ok:L.ok,okm:L.okm,el:Date.now()-L.t0,d:today(),at:Date.now()}:null}
function saveS(){S.s=ser();save()}
const hasS=()=>!!(S.s&&S.s.st&&S.s.st.length);
function newL(p,st,o){const l=Object.assign({p,st,i:0,err:0,ok:0,okm:{},t0:Date.now(),ans:null,res:null,tries:0,heard:'',why:null,sel:[]},o||{});l.far=l.i;return l}
const STK=['ans','res','tries','heard','why','sel'];
function keepStep(){const s=L.st[L.i];if(s)s.sv=Object.fromEntries(STK.map(k=>[k,k==='sel'?L.sel.slice():L[k]]))}
function loadStep(){const s=L.st[L.i];Object.assign(L,{ans:null,res:null,tries:0,heard:'',why:null,sel:[]});if(s&&s.sv)STK.forEach(k=>{L[k]=k==='sel'?s.sv.sel.slice():s.sv[k]})}
function resumeIdx(){if(L.i<L.far)return L.far;return L.ans!==null?L.i+1:L.i}
function resume(){
  const s=S.s;if(!hasS())return;const g=id=>byId[id];
  const p={mode:s.mode,neu:s.neu.map(g).filter(Boolean),nph:(s.nph||[]).map(g).filter(Boolean),rev:s.rev.map(g).filter(Boolean),theme:s.theme,cat:s.cat};
  const st=s.st.filter(x=>g(x.id)).map(x=>({k:x.k,w:g(x.id),o:x.o?x.o.map(g).filter(Boolean):undefined}));
  L=newL(p,st,{i:s.i,err:s.err||0,ok:s.ok||0,okm:s.okm||{},t0:Date.now()-(s.el||0)});
  if(L.i>=st.length)return finish();
  view='lesson';startTick();render();
}
function pause(){if(!L)return;stopTick();saveS();L=null;plan=null;view='home';render();aud('Gespeichert – du machst später genau hier weiter.')}
function startLesson(mode){
  const p=mode==='daily'?(plan||makePlan('daily')):makePlan(mode);
  if(!p.neu.length&&!p.rev.length&&!p.nph.length){aud('Gerade gibt es dafür nichts zu üben.');return}
  unlockAudio();L=newL(p,steps(p));view='lesson';startTick();saveS();render();window.scrollTo(0,0);
}
function startTick(){stopTick();tick=setInterval(()=>{const el=$('#tmr');if(el&&L){const s=Math.floor((Date.now()-L.t0)/1000);el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}},1000)}
function stopTick(){if(tick)clearInterval(tick);tick=null}
function next(){stopSay();keepStep();L.i++;if(L.i>=L.st.length)return finish();loadStep();L.far=Math.max(L.far,L.i);saveS();render();window.scrollTo(0,0)}
function back(){if(!L||L.i<=0)return;stopSay();keepStep();L.i--;loadStep();render();window.scrollTo(0,0)}
function finish(){
  stopTick();const t=today(),p=L.p;
  const items=[...new Set(p.neu.concat(p.nph,p.rev))];
  items.forEach(w=>srUpd(w.id,L.okm[w.id]!==false));
  if(p.mode==='daily'){
    S.p.next=Math.min(BW.length,S.p.next+p.neu.filter(w=>w.id[0]==='w').length);
    p.neu.forEach(w=>{if(S.c[w.id])S.c[w.id].learned=true});
  }
  markDay();S.s=null;save();
  L.secs=Math.round((Date.now()-L.t0)/1000);plan=null;view='done';render();window.scrollTo(0,0);
}
function markDay(){const t=today();if(S.p.last!==t){S.p.streak=S.p.last===yday()?(S.p.streak||0)+1:1;S.p.last=t}S.p.days=Array.from(new Set((S.p.days||[]).concat(t))).slice(-60)}

/* ================= Startseite ================= */
const CAT_TASK={
 "Pläne & Zeichnungen":"Erkläre einer Kollegin eine Änderung im Grundriss und vereinbare, wer die Pläne neu herausgibt.",
 "Projekt & Planung":"Bitte deine Projektpartnerin, die Abgabefrist um eine Woche zu verschieben, und begründe es.",
 "Bauherr & Vertrag":"Der Bauherr will Kosten sparen. Verteidige deinen Entwurf und biete eine Alternative an.",
 "Genehmigung & Vorschriften":"Erkläre dem Bauherrn, warum sich die Baugenehmigung verzögert und was als Nächstes passiert.",
 "Tragwerk":"Kläre mit dem Statiker, ob ein Durchbruch in einer tragenden Wand möglich ist.",
 "Material & Ausbau":"Bitte den Lieferanten um ein Muster und frage nach Preis und Lieferzeit.",
 "Gebäudetechnik":"Löse mit dem TGA-Planer eine Kollision zwischen Lüftungskanal und Träger.",
 "Baustelle":"Melde dem Bauleiter Mängel und vereinbare einen Termin zur Behebung.",
 "Kommunikation":"Fasse am Ende einer Besprechung die Ergebnisse zusammen und kläre die nächsten Schritte.",
 "Maße & Aussprache-Klassiker":"Gib einem Handwerker am Telefon wichtige Maße durch und lass sie bestätigen.",
 "Maße & Aussprache":"Gib einem Handwerker am Telefon wichtige Maße durch und lass sie bestätigen."};
const taskFor=c=>CAT_TASK[c]||'Sprich mit einer Projektpartnerin über den aktuellen Stand deines Projekts.';
function weekCount(){const d=new Date(),wd=(d.getDay()+6)%7;let n=0;for(let i=0;i<=wd;i++)if((S.p.days||[]).includes(addDays(today(),-i)))n++;return n}
function homeV(){
  const t=today(),doneToday=S.p.last===t,h=new Date().getHours();
  if(!plan)plan=makePlan('daily');
  const st=steps(plan),due=dueItems().length,ne=openErrs().length,sv0=hasS()?S.s:null;
  const no=Math.floor(S.p.next/6)+1,tot=Math.ceil(BW.length/6),live=S.p.last===t||S.p.last===yday()?S.p.streak:0;
  const days=[];for(let i=6;i>=0;i--){const k=addDays(t,-i);const d=new Date(k+'T12:00');days.push(`<div class="${(S.p.days||[]).includes(k)?'done':''} ${k===t?'today':''}"><i></i><span>${['So','Mo','Di','Mi','Do','Fr','Sa'][d.getDay()]}</span></div>`)}
  const sc=SCN[Math.floor(Date.now()/864e5)%SCN.length];
  return `<section class="hello"><div class="r1"><span class="mute" style="font-size:15px">${new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</span><button class="lang" id="bLang" aria-label="Sprache wechseln (jetzt ${P.name})">${P.code.toUpperCase()}</button></div>
  <h1>${h<11?'Guten Morgen':h<18?'Guten Tag':'Guten Abend'}</h1>
  <p class="mute" style="margin:4px 0 0">${live?`<span style="color:var(--mint);font-weight:600">${live} ${live===1?'Tag':'Tage'} in Folge</span> · `:''}Wochenziel ${Math.min(weekCount(),5)} von 5 · ${nLearned()} Wörter gelernt</p>
  <div class="week">${days.join('')}</div></section>
  ${sv0?`<section class="card" style="border-color:var(--blue)"><div class="kick">Angefangen · ${esc(sv0.theme)}</div><h2 style="font-size:22px">Weiter bei Übung ${Math.min(sv0.i+1,sv0.st.length)} von ${sv0.st.length}</h2>
    <div class="bar0" style="margin:12px 0"><i style="width:${Math.round(sv0.i/sv0.st.length*100)}%"></i></div>
    <p class="mute" style="margin:0;font-size:14px">Gespeichert ${sv0.d===t?'heute':'am '+fmtD(sv0.d,{day:'numeric',month:'long'})} um ${new Date(sv0.at||Date.now()).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})} Uhr</p>
    <div class="row"><button class="pri" id="bResume">Weitermachen</button><button id="bDrop">Verwerfen</button></div></section>`:''}
  <section class="card"><div class="kick">${doneToday?'Heute geschafft':'Weiterlernen'}</div>
    <h2 style="font-size:24px">${doneToday?'Lust auf eine Zusatzrunde?':esc(plan.theme)}</h2>
    <p class="mute" style="margin:4px 0 0;font-size:14px">${esc(P.title)} · Lektion ${Math.min(no,tot)} von ${tot}</p>
    <div class="bar0" style="margin-top:14px"><i style="width:${Math.round(Math.min(S.p.next,BW.length)/BW.length*100)}%"></i></div>
    <div class="chips">${plan.neu.map(w=>`<span class="chip">${esc(w.t)}</span>`).join('')}${plan.nph.length?`<span class="chip ok">+${plan.nph.length} Wendung${plan.nph.length>1?'en':''}</span>`:''}${plan.rev.length?`<span class="chip r">${plan.rev.length} Wiederholung${plan.rev.length>1?'en':''}</span>`:''}</div>
    <div class="row" style="justify-content:space-between;margin-top:6px"><span class="mute" style="font-size:14px">${st.length} Übungen · ca. ${estMin(st)} Min.${CFG.key?' + Gespräch':''}</span><button class="pri" id="bStart">${doneToday?'Zusatzlektion':'Starten'}</button></div></section>
  <h2 class="h2s">Heute empfohlen</h2>
  <div class="list">
    <button class="li" data-sc="${sc.id}"><span class="av" style="background:var(--bluebg);color:var(--blue2)">${sc.av}</span><span><b>Gespräch: ${esc(sc.n)}</b><small>Rollenspiel · ${LVL[CFG.lvl].n} · ca. 6 Min.</small></span><span class="gt">›</span></button>
    ${due?`<button class="li" id="bReview"><span class="av" style="background:var(--bluebg)"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" fill="none" stroke="#8DB4FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><b>Wiederholung fällig</b><small>${due} ${due===1?'Eintrag':'Einträge'}, bevor sie vergessen sind</small></span><span class="gt">›</span></button>`:''}
    ${ne?`<button class="li" id="bErr"><span class="av" style="background:var(--redbg)"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5M12 16.5v.5" stroke="#FF8B8B" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="9" fill="none" stroke="#FF8B8B" stroke-width="2"/></svg></span><span><b>Fehler üben</b><small>${ne} offene${ne===1?'r':''} Fehler aus deinem Tagebuch</small></span><span class="gt">›</span></button>`:''}
    <button class="li" id="bImp"><span class="av" style="background:var(--okbg)"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6l8 6 8-6M4 6h16v12H4z" fill="none" stroke="#3DDC97" stroke-width="2" stroke-linejoin="round"/></svg></span><span><b>Wörter aus einer Mail</b><small>Text einfügen, Fachwörter übernehmen</small></span><span class="gt">›</span></button>
  </div>`;
}

/* ================= Lektion ================= */
/* Übersetzungen erst auf Antippen */
const revDe=(de,lab)=>de?`<details class="htr rev"><summary>${lab||'Übersetzung zeigen'}</summary><div class="de">${esc(de)}</div></details>`:'';
const trBox=t=>`<details class="htr" data-tr="${esc(t)}"><summary>Übersetzung</summary><div class="trv"></div></details>`;
function trCache(){return ld('bs.tr.'+P.code)||{}}
async function fillTr(d){
  const t=d.dataset.tr,box=d.querySelector('.trv');if(!box||box.dataset.done)return;
  const c=trCache();if(c[t]){box.textContent=c[t];box.dataset.done=1;return}
  if(!CFG.key){box.textContent='Für Satz-Übersetzungen den Gemini-Schlüssel unter Profil › KI-Funktionen eintragen.';return}
  box.textContent='Wird übersetzt …';
  try{
    const v=await gem(null,[{role:'user',parts:[{text:`Übersetze diesen ${P.name}en Satz aus dem Bauwesen natürlich ins Deutsche. Antworte NUR mit JSON {"de":"…"}.\n\n${t}`}]}],.2);
    const de=S2(v&&v.de);if(!de)throw new Error('empty');
    const c2=trCache();c2[t]=de;sv('bs.tr.'+P.code,c2);box.textContent=de;box.dataset.done=1;
  }catch(e){box.textContent=gemErr(e)+' Zum Wiederholen zu- und wieder aufklappen.'}
}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.tr!==undefined&&d.open)fillTr(d)},true);
function lessonV(){
  const s=L.st[L.i],w=s.w,done=L.ans!==null;
  const slow=`<button class="sm" id="bSlow" aria-pressed="${CFG.rate<.8}">${CFG.rate<.8?'Langsam: an':'Langsam: aus'}</button>`;
  const spk=lsBlock(w)+`<div class="row" style="margin-top:12px">${sayBtn(w.t)}${slow}</div>`;
  const tip=w.tip?`<div class="tip"><b>Achtung:</b> ${esc(w.tip)}</div>`:'';
  let b='';
  if(s.k==='learn'){
    b=`<div class="kick">Neues Wort · ${esc(w.cat)}</div><div class="big" lang="${P.code}">${esc(w.t)}</div>${revDe(w.de)}${spk}
    ${w.ex?`<div class="ex"><span lang="${P.code}">${esc(w.ex)}</span><div style="margin-top:6px">${sayBtn(w.ex,'Satz anhören','sm')}</div>${trBox(w.ex)}</div>`:''}${tip}${L.i===0?LEG():''}<div class="row"><button class="pri" id="bNext" autofocus>Weiter</button></div>`;
  }else if(s.k==='plearn'){
    b=`<div class="kick">Neue Wendung · ${esc(w.cat)}</div><h2 lang="${P.code}" style="font-size:clamp(26px,7vw,34px);margin:8px 0 10px">${esc(w.t)}</h2>${revDe(w.de)}
    <div class="row">${sayBtn(w.t)}${slow}</div><div class="info">Wendungen sind fertige Bausteine fürs Gespräch. Am Ende der Lektion setzt du sie im Abschlussgespräch ein.</div><div class="row"><button class="pri" id="bNext" autofocus>Weiter</button></div>`;
  }else if(s.k==='mc'){
    if(!s.o){const pool=shuf(words.filter(x=>x.id!==w.id&&x.cat===w.cat)).concat(shuf(words.filter(x=>x.id!==w.id&&x.cat!==w.cat)));s.o=shuf([w].concat(pool.slice(0,3)))}
    b=`<div class="kick">Was heißt auf ${P.name} …</div><div class="big">${esc(w.de)}</div><div class="opts">${s.o.map(o=>`<button data-opt="${o.id}" lang="${P.code}" ${done?'disabled':''} class="${done&&o.id===w.id?'right':''} ${done&&L.ans===o.id&&o.id!==w.id?'wrong':''}">${esc(o.t)}</button>`).join('')}</div>${done?fb(w,s):''}`;
  }else if(s.k==='type'){
    b=`<div class="kick">Schreib das Wort auf ${P.name}</div><div class="big">${esc(w.de)}</div>
    <form id="fType" class="row" style="flex-wrap:nowrap"><input type="text" id="iType" lang="${P.code}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${done?'disabled':'autofocus'} value="${done?esc(L.ans):''}" aria-label="Wort auf ${P.name}"><button class="pri" ${done?'disabled':''}>Prüfen</button></form>${done?fb(w,s):''}`;
  }else if(s.k==='speak'){
    b=`<div class="kick">Aussprache – sag das Wort laut</div><div class="big" lang="${P.code}">${esc(w.t)}</div><div class="de">${esc(w.de)}</div>${spk}${L.tries&&w.tip?tip:''}
    <div class="kbd"><b>So geht's:</b> Anhören, ins Feld tippen, dann auf das <b>Mikrofon deiner Tastatur</b> und nachsprechen. Tastatur auf <b>${P.kbd}</b> (Globus-Taste).</div>
    <form id="fSpeak" class="row" style="flex-wrap:nowrap;margin-top:10px"><input type="text" id="iSpeak" lang="${P.code}" autocomplete="off" autocapitalize="off" ${done?'disabled':''} aria-label="Erkannter Text"><button class="pri" ${done?'disabled':''}>Prüfen</button></form>
    <div class="heard" id="heard">${L.heard?heardH(w):''}</div>${done?fb(w,s):''}`;
  }else if(s.k==='build'){
    if(!s.tok)s.tok=shuf(w.t.split(' ').map((x,i)=>({x,i})));
    const sel=L.sel;
    b=`<div class="kick">Bau die Wendung</div><div class="de" style="font-size:20px;color:var(--ink)">${esc(w.de)}</div>
    <div class="ans tiles" lang="${P.code}">${sel.length?sel.map((k,j)=>`<button data-rm="${j}" ${done?'disabled':''}>${esc(s.tok[k].x)}</button>`).join(''):'<span class="mute" style="padding:10px 0">Tippe die Wörter in der richtigen Reihenfolge an.</span>'}</div>
    <div class="tiles" lang="${P.code}">${s.tok.map((o,k)=>`<button data-tk="${k}" class="${sel.includes(k)?'used':''}" ${done?'disabled':''}>${esc(o.x)}</button>`).join('')}</div>
    ${done?fb(w,s):`<div class="row"><button class="pri" id="bBuild" ${sel.length===s.tok.length?'':'disabled'}>Prüfen</button>${sel.length?'<button id="bBuildClr">Zurücksetzen</button>':''}</div>`}`;
  }
  const pct=Math.round(L.i/L.st.length*100);
  return `<div class="top"><button class="x" id="bQuit" aria-label="Pause – später weitermachen">${XI}</button>${L.i>0?`<button class="x" id="bBack" aria-label="Zurück zur vorigen Übung"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="#A9B1C0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`:''}<div class="bar0"><i style="width:${pct}%"></i></div><span class="mute" style="font-size:14px;font-variant-numeric:tabular-nums"><span id="tmr">0:00</span> · ${L.i+1}/${L.st.length}</span></div>
  <section class="card" style="margin-top:8px">${b}</section>
  <p class="mute" style="font-size:13px;margin-top:12px">Jede Übung wird sofort gespeichert. Mit ‹ gehst du eine Übung zurück, mit × pausierst du und machst später hier weiter.</p>`;
}
function quickWhy(w,s){
  const a=L.ans;
  if(s.k==='mc'){const c=byId[a];return c?`Du hast „<b lang="${P.code}">${esc(c.t)}</b>“ gewählt – das heißt „${esc(c.de)}“. Gesucht war „${esc(w.de)}“ = „<b lang="${P.code}">${esc(w.t)}</b>“.`:''}
  if(s.k==='type'){
    const other=words.find(x=>x.id!==w.id&&strip(x.t)===strip(a));
    if(other)return `„<b lang="${P.code}">${esc(other.t)}</b>“ gibt es auch – es heißt aber „${esc(other.de)}“.`;
    return `Vergleich: <span class="dif" style="font-size:20px">${diffH(a,w.t)}</span><br><span class="mute">Rot unterstrichen = fehlt oder ist anders.</span>`;
  }
  if(s.k==='speak')return `Erkannt wurde „${esc(L.heard)}“. ${w.ls?`Sprich: <b>${lsH(w)}</b>. `:''}${esc(w.tip||'')}`;
  if(s.k==='build')return `Richtige Reihenfolge: „<b lang="${P.code}">${esc(w.t)}</b>“`;
  return '';
}
function fb(w,s){
  const r=L.res,msg=r==='ok'?'Richtig.':r==='near'?'Fast – achte auf die Schreibweise.':'Nicht ganz.';
  const why=r==='ok'?'':`<div class="why">${quickWhy(w,s)}${L.why&&L.why.txt?`<div style="margin-top:8px">${esc(L.why.txt)}</div>${L.why.ex?`<div style="margin-top:6px"><i lang="${P.code}">${esc(L.why.ex)}</i> <span class="mute">– ${esc(L.why.exde)}</span></div>`:''}`:''}${L.why&&L.why.err?`<div class="mute" style="margin-top:6px">${esc(L.why.err)}</div>`:''}</div>`;
  return `<div class="fb ${r==='ok'?'good':'bad'}"><b class="h">${msg}</b> ${r!=='ok'?`Richtig ist: <b lang="${P.code}">${esc(w.t)}</b>`:''}${w.ex&&r==='ok'?`<div style="margin-top:6px;font-size:15px"><span lang="${P.code}">${esc(w.ex)}</span>${trBox(w.ex)}</div>`:''}${why}</div>
  <div class="row">${sayBtn(w.t)}${r!=='ok'&&CFG.key&&!(L.why&&L.why.txt)?`<button id="bWhy" ${L.why&&L.why.busy?'disabled':''}>${L.why&&L.why.busy?'Erklärt …':'Warum? – KI erklärt'}</button>`:''}<button class="pri" id="bNext" autofocus>Weiter</button></div>`;
}
async function askWhy(){
  const s=L.st[L.i],w=s.w,kind={mc:'Auswahl',type:'Schreiben',speak:'Aussprache (per Diktat erkannt)',build:'Wendung in richtige Reihenfolge bringen'}[s.k];
  const ans=s.k==='mc'?(byId[L.ans]?byId[L.ans].t:L.ans):s.k==='speak'?L.heard:s.k==='build'?L.sel.map(k=>s.tok[k].x).join(' '):L.ans;
  L.why={busy:true};render();
  try{
    const v=await gem(null,[{role:'user',parts:[{text:`Ein deutschsprachiger Architekt lernt ${P.name}. Übung: ${kind}. Gesucht war „${w.t}“ (Bedeutung: ${w.de}). Seine Antwort: „${ans}“.
Erkläre in 2–3 kurzen, freundlichen deutschen Sätzen, warum seine Antwort nicht passt und woran er sich das richtige Wort merken kann (Eselsbrücke, falscher Freund, Aussprache-Tipp – was hilft). Antworte NUR mit JSON: {"erklaerung": "...", "beispiel": kurzer Beispielsatz auf ${P.name} mit dem richtigen Wort, "beispiel_de": deutsche Übersetzung}`}]}],.4);
    L.why={txt:S2(v.erklaerung),ex:S2(v.beispiel),exde:S2(v.beispiel_de)};
  }catch(e){L.why={err:gemErr(e)}}
  if(view==='lesson')render();
}
function diffH(heard,target){
  const a=norm(target),b=norm(heard),m=a.length,n=b.length;
  const T=Array.from({length:m+1},()=>new Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)T[i][j]=a[i]===b[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
  let i=0,j=0,out='';
  while(i<m){if(j<n&&a[i]===b[j]){out+=esc(a[i]);i++;j++}else if(j<n&&T[i][j+1]>=T[i+1][j])j++;else{out+='<u>'+(a[i]===' '?'&nbsp;':esc(a[i]))+'</u>';i++}}
  return out;
}
const heardH=w=>`Erkannt: „<b>${esc(L.heard)}</b>“<div class="dif">${diffH(L.heard,w.t)}</div><div class="mute" style="font-size:13px">Rot unterstrichen = Laute, die nicht erkannt wurden.</div>`;
function answerMC(id){const w=L.st[L.i].w;if(L.ans!==null)return;L.ans=id;if(id===w.id){L.res='ok';L.ok++;good(w)}else{L.res='bad';rec(w,'B','gewählt: '+(byId[id]?byId[id].t:''))}saveS();render()}
function answerType(v){
  const w=L.st[L.i].w;v=v.trim();if(!v||L.ans!==null)return;L.ans=v;
  const a=strip(v),b=strip(w.t);
  if(a===b){L.res='ok';L.ok++;good(w)}
  else if(lev(a,b)<=Math.max(1,Math.floor(b.length*.25))){L.res='near';rec(w,'S','geschrieben: '+v)}
  else{L.res='bad';rec(w,'B','geschrieben: '+v)}
  saveS();render();
}
function evalSpeak(){
  const w=L.st[L.i].w,h=norm(L.heard),t=norm(w.t),t2=strip(w.t);
  if(!h)return;
  const pass=h.includes(t2)||sim(h,t)>=.75||sim(h,t2)>=.75||(t2.indexOf(' ')<0&&h.split(' ').some(x=>sim(x,t2)>=.8));
  L.tries++;
  if(pass){L.ans=h;L.res='ok';L.ok++;good(w);saveS();render()}
  else if(L.tries>=2){L.ans=h;L.res='bad';rec(w,'A','erkannt: '+L.heard);saveS();render()}
  else{render();const el=$('#heard');if(el)el.insertAdjacentHTML('afterbegin','<b style="color:var(--red)">Noch ein Versuch.</b> Hör dir das Wort an und achte auf die hervorgehobene Silbe.<br>')}
}
function checkBuild(){
  const s=L.st[L.i],w=s.w,got=L.sel.map(k=>s.tok[k].x).join(' ');
  if(L.ans!==null)return;L.ans=got;
  if(norm(got)===norm(w.t)){L.res='ok';L.ok++;good(w)}else{L.res='bad';rec(w,'W','gebaut: '+got)}
  saveS();render();
}
function doneV(){
  const m=Math.floor(L.secs/60),s=L.secs%60,tot=L.ok+L.err,p=L.p;
  const errs=[...new Set(L.st.map(x=>x.w))].filter(w=>S.e[w.id]&&S.e[w.id].last[0]&&S.e[w.id].last[0].d===today()&&!S.e[w.id].res);
  const tm=dueItemsOn(addDays(today(),1));
  const useW=p.neu.concat(p.rev.filter(w=>!isPh(w))).slice(0,2),useP=(p.nph[0]||p.rev.find(isPh)||PH.find(x=>x.cat===p.cat&&S.r[x.id]));
  const cat=p.cat||(useW[0]&&useW[0].cat);
  return `<section class="card"><div class="kick">Lektion geschafft · ${m}:${String(s).padStart(2,'0')} Min.</div>
  <h2 class="big" style="font-size:clamp(34px,9vw,46px)">${tot?Math.round(L.ok/tot*100):100} % richtig</h2>
  <p style="margin:0">${S.p.streak} ${S.p.streak===1?'Tag':'Tage'} in Folge. ${tm?`Morgen kommen ${tm} Wiederholungen dran – kurz bevor du sie vergessen würdest.`:''}</p>
  ${errs.length?`<p class="mute" style="margin:12px 0 0">Ins Fehler-Tagebuch:</p><div class="chips">${errs.map(w=>`<span class="chip r">${esc(w.t)}</span>`).join('')}</div>`:''}</section>
  <section class="card" style="border-color:var(--blue)"><div class="kick">Jetzt anwenden · ca. 3 Min.</div><h2 style="font-size:22px">Abschlussgespräch</h2>
  <p style="margin:8px 0 0">${esc(taskFor(cat))}</p>
  <div class="goals"><div class="g"><i></i><span>Situation lösen</span></div>${useW.map(w=>`<div class="g"><i></i><span>Nutze „<b lang="${P.code}">${esc(w.t)}</b>“</span></div>`).join('')}${useP?`<div class="g"><i></i><span>Nutze „<span lang="${P.code}">${esc(useP.t)}</span>“</span></div>`:''}</div>
  ${CFG.key?`<div class="row"><button class="pri" id="bMini" data-cat="${esc(cat||'')}" data-use="${useW.map(w=>w.id).join(',')}" data-ph="${useP?useP.id:''}">Gespräch starten</button><button id="bHome">Später</button></div>`:`<p class="info">Für Gespräche brauchst du einen kostenlosen Gemini-Schlüssel (Profil).</p><div class="row"><button class="pri" id="bHome">Fertig</button></div>`}</section>`;
}
function dueItemsOn(d){return Object.keys(S.r).filter(id=>byId[id]&&S.r[id].due<=d&&S.r[id].due>today()).length}

/* ================= Gemini ================= */
const KS={st:'',msg:''};
async function testKey(){
  KS.st='busy';KS.msg='Schlüssel wird geprüft …';render();
  try{
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(CFG.model||'gemini-flash-latest')}`,{headers:{'x-goog-api-key':CFG.key}});
    if(r.ok){KS.st='on';KS.msg='✓ Schlüssel funktioniert.'}
    else{KS.st='off';KS.msg=r.status===404?'✗ Schlüssel ist gültig, aber das Modell gibt es nicht. Trag ein aktuelles Modell ein.':r.status===429?'✗ Schlüssel gültig, aber das Kontingent ist gerade aufgebraucht.':(r.status===400||r.status===401||r.status===403)?'✗ Google nimmt diesen Schlüssel nicht an. Bitte prüfen und neu einfügen.':(r.status>=500?'✗ Gemini ist gerade überlastet (Fehler '+r.status+'). Der Schlüssel wurde gespeichert – bitte später nochmal prüfen.':'✗ Prüfung fehlgeschlagen (Fehler '+r.status+').')}
  }catch(e){KS.st='off';KS.msg=navigator.onLine?'✗ Google ist gerade nicht erreichbar.':'✗ Kein Internet – Schlüssel konnte nicht geprüft werden.'}
  if(view==='settings')render();
}
const FALLBACK_MODELS=['gemini-flash-lite-latest'];
async function gemOnce(model,body){
  const url=`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),30000);
  let r;
  try{r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':CFG.key},body:JSON.stringify(body),signal:ac.signal})}
  catch(e){const x=new Error('net');x.status=ac.signal.aborted?'timeout':'net';throw x}
  finally{clearTimeout(to)}
  if(!r.ok){const e=new Error('http');e.status=r.status;throw e}
  const j=await r.json();
  const parts=(((j.candidates||[])[0]||{}).content||{}).parts;
  const txt=(parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('')||'{}';
  return JSON.parse(txt.replace(/^\s*```(json)?/,'').replace(/```\s*$/,'').trim());
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function gem(system,contents,temp){
  if(!CFG.key){const e=new Error('nokey');e.status='nokey';throw e}
  if(!navigator.onLine){const e=new Error('off');e.status='off';throw e}
  const body={contents,generationConfig:{responseMimeType:'application/json',temperature:temp==null?.7:temp}};
  if(system)body.systemInstruction={parts:[{text:system}]};
  const main=CFG.model||'gemini-flash-latest';
  const busy=e=>e&&(e.status===503||e.status===500||e.status===502||e.status===504||e.status==='timeout');
  let first;
  /* Google meldet bei Überlastung 503 – kurz warten, nochmal, dann auf ein kleineres Modell ausweichen */
  for(const [m,delay] of [[main,0],[main,1500]].concat(FALLBACK_MODELS.filter(x=>x!==main).map(x=>[x,0]))){
    if(delay)await wait(delay);
    try{return await gemOnce(m,body)}
    catch(e){if(!first)first=e;if(!busy(e)&&m===main)throw e}
  }
  throw first;
}
function gemErr(e){
  const s=e&&e.status;
  if(s==='nokey')return 'Dafür brauchst du einen kostenlosen Gemini-Schlüssel (Profil).';
  if(s==='off')return 'Dafür braucht die App Internet.';
  if(s===503||s===500||s===502||s===504)return 'Gemini ist gerade überlastet (Fehler '+s+'). Bitte in ein, zwei Minuten nochmal versuchen.';
  if(s==='timeout')return 'Gemini hat nach 30 Sekunden nicht geantwortet. Bitte nochmal versuchen.';
  if(s==='net')return 'Gemini ist gerade nicht erreichbar. Bitte nochmal versuchen.';
  if(s===429)return 'Das Gratis-Kontingent von Gemini ist gerade aufgebraucht. Bitte in ein paar Minuten nochmal.';
  if(s===400||s===401||s===403)return 'Der Gemini-Schlüssel oder das Modell wird nicht akzeptiert. Bitte unter Profil prüfen.';
  if(s===404)return 'Das Gemini-Modell gibt es so nicht (mehr). Bitte unter Profil den Modellnamen prüfen.';
  return 'Das hat nicht geklappt'+(typeof s==='number'?' (Fehler '+s+')':'')+'. Bitte nochmal versuchen.';
}

/* ================= Gesprächstrainer ================= */
const SCN=[
 {id:'client',av:'BH',n:'Bauherr will sparen',d:'Baubesprechung: Der Bauherr will 10 % Kosten sparen und stellt die Fassade infrage.',role:'Du bist der Bauherr eines neuen Bürogebäudes. Du willst 10 Prozent der Baukosten einsparen und stellst die teure Fassade, die Dachbegrünung und den Zeitplan infrage. Du bist freundlich, aber hartnäckig.'},
 {id:'eng',av:'TW',n:'Telefonat mit dem Statiker',d:'Ein 2,5 m breiter Durchbruch in einer tragenden Wand – geht das?',role:'Du bist Tragwerksplaner und telefonierst mit dem Architekten. Er möchte einen 2,5 Meter breiten Durchbruch in einer tragenden Wand im Erdgeschoss. Du fragst nach Lasten, Plänen und Termin und schlägst einen Stahlträger vor.'},
 {id:'defect',av:'BL',n:'Mängel auf der Baustelle',d:'Die Dachterrasse ist undicht. Der Bauleiter der Firma blockt ab.',role:'Du bist Bauleiter der ausführenden Baufirma. Der Architekt meldet eine undichte Dachterrasse. Du bist zuerst defensiv, schiebst es auf die Planung oder das Wetter und sprichst von Nachträgen, lässt dich bei guten Argumenten aber auf einen Termin zur Mängelbeseitigung ein.'},
 {id:'jury',av:'JU',n:'Entwurf vor der Jury',d:'Wettbewerb Stadtbibliothek: kritische Fragen zu Konzept, Kosten und Nachhaltigkeit.',role:'Du bist Mitglied einer Wettbewerbsjury für eine neue Stadtbibliothek. Du stellst kritische, aber faire Fragen zu Konzept, Städtebau, Nachhaltigkeit, Barrierefreiheit und Kosten.'},
 {id:'supplier',av:'LF',n:'Lieferverzug',d:'Die Fenster kommen vier Wochen später. Du verhandelst mit dem Lieferanten.',role:'Du bist Vertriebsmitarbeiter eines Fensterherstellers. Die Fenster für das Projekt kommen wegen Materialengpässen vier Wochen später als vereinbart. Du entschuldigst dich, bietest aber zunächst wenig an.'},
 {id:'small',av:'PP',n:'Small Talk beim Ortstermin',d:'Lockeres Gespräch mit einer Projektpartnerin, während ihr auf den Termin wartet.',role:'Du bist eine freundliche Projektpartnerin aus einem Ingenieurbüro. Ihr wartet vor einem Ortstermin und plaudert über die Anreise, das Projekt, das Wochenende und Hobbys.'}
];
const LVL={A:{n:'Leicht',r:.8,p:'Sprich sehr einfach: kurze Sätze, häufige Wörter, höchstens zwei Sätze pro Antwort, keine Redewendungen.'},
 B:{n:'Mittel',r:.9,p:'Sprich klar und normal, zwei bis drei Sätze pro Antwort, Fachwörter sind ausdrücklich erwünscht.'},
 C:{n:'Schwer',r:1,p:'Sprich natürlich und zügig wie ein Muttersprachler, mit Redewendungen, Einwänden und Nachfragen, bis zu vier Sätze.'}};
const ART=['Grammatik','Wortwahl','Ausdruck','Aussprache'];
const NOTEN=[['verstaendlichkeit','Verständlichkeit'],['genauigkeit','Genauigkeit'],['satzbau','Satzbau'],['wortschatz','Fachwortschatz']];
const scOf=c=>c.sc==='custom'?{n:'Eigene Situation',d:c.custom,av:'DU'}:c.sc==='mini'?{n:'Abschlussgespräch',d:c.task,av:'AB'}:SCN.find(x=>x.id===c.sc)||SCN[0];
const scKey=c=>c.sc==='custom'?'custom:'+c.custom:c.sc==='mini'?'mini:'+c.task:c.sc;
function sayTalk(t){if(CFG.auto)say(t,LVL[S.chat.lvl].r)}
function sysPrompt(c){
  const role=c.sc==='custom'?`Situation, vom Lernenden beschrieben: „${c.custom}“. Übernimm die passende Gegenrolle.`:c.sc==='mini'?`Situation: ${c.task} Übernimm die passende Gegenrolle (zum Beispiel Bauherr, Statiker, Bauleiter oder Lieferant – je nach Situation). Halte es kurz: Nach etwa vier Wechseln führst du das Gespräch freundlich zum Abschluss.`:scOf(c).role;
  return `Rollenspiel zum Sprachenlernen. ${role}
Dein Gegenüber ist ein deutschsprachiger Architekt, der ${P.name} übt. Sprich ausschließlich ${P.name} (Sprachcode ${P.code}). ${LVL[c.lvl].p}
Bleib immer in deiner Rolle und halte das Gespräch mit Fragen in Gang. Korrigiere keine Fehler – die Auswertung kommt am Ende. Verstehst du etwas nicht, frag so nach, wie es ein Mensch tun würde. Die Eingaben kommen aus einer Diktierfunktion: Ignoriere fehlende Satzzeichen und Großschreibung.
Antworte NUR mit JSON: {"reply": deine Äußerung auf ${P.name}, "de": deutsche Übersetzung deiner Äußerung}`;
}
const START={role:'user',parts:[{text:'(Beginne jetzt das Gespräch mit deiner ersten Äußerung.)'}]};
const toContents=msgs=>[START].concat(msgs.map(m=>({role:m.r==='ai'?'model':'user',parts:[{text:m.t}]})));
const transcript=c=>c.msgs.map(m=>(m.r==='ai'?'Gegenüber: ':'Lernender: ')+m.t).join('\n');
const mineText=c=>c.msgs.filter(m=>m.r==='me').map(m=>m.t).join(' ');
function usedWord(c,w){const h=' '+norm(mineText(c))+' ',t=strip(w.t);return t&&h.includes(' '+t)}
function usedPhrase(c,w){const h=new Set(norm(mineText(c)).split(' ')),tk=norm(w.t).split(' ').filter(x=>x.length>2);return tk.length&&tk.filter(x=>h.has(x)).length/tk.length>=.7}
async function aiTurn(){
  const c=S.chat;CV.busy=true;CV.err='';render();
  try{
    const v=await gem(sysPrompt(c),toContents(c.msgs),.8);
    const t=S2(v&&v.reply);if(!t)throw new Error('empty');
    if(S.chat!==c)return;
    c.msgs.push({r:'ai',t,de:S2(v.de)});save();CV.busy=false;render();scrollChat();sayTalk(t);
  }catch(e){CV.busy=false;CV.err=gemErr(e);render()}
}
function startTalk(sc,o){
  if(!CFG.key){view='talk';CV.err=gemErr({status:'nokey'});render();return}
  unlockAudio();
  S.chat=Object.assign({sc,custom:'',lvl:CFG.lvl,msgs:[],at:Date.now()},o||{});
  const prev=S.talks.find(t=>t.key===scKey(S.chat)&&t.noten);if(prev)S.chat.prev=prev.noten;
  CV.hint=null;CV.err='';save();view='talk';window.scrollTo(0,0);aiTurn();
}
function startMini(btn){
  const cat=btn.dataset.cat||'',use=(btn.dataset.use||'').split(',').filter(id=>byId[id]),ph=btn.dataset.ph&&byId[btn.dataset.ph]?[btn.dataset.ph]:[];
  L=null;startTalk('mini',{cat,task:taskFor(cat),use,phr:ph});
}
function again(){const c=S.chat;if(!c)return;startTalk(c.sc,{custom:c.custom,cat:c.cat,task:c.task,use:c.use,phr:c.phr,lvl:c.lvl})}
function sendMsg(){
  const ta=$('#taMsg');const v=(ta&&ta.value||'').trim();if(!v||CV.busy)return;
  unlockAudio();S.chat.msgs.push({r:'me',t:v.slice(0,1000)});S.chat.draft='';CV.hint=null;save();aiTurn();
}
async function askHint(){
  if(CV.busy)return;const n=S.chat.msgs.length;
  if(CV.hint&&CV.hint.n===n){CV.hint.lv=Math.min(3,CV.hint.lv+1);render();scrollChat();return}
  CV.busy=true;CV.err='';render();
  try{
    const v=await gem(null,[{role:'user',parts:[{text:`Ein deutschsprachiger Architekt (Niveau: ${LVL[S.chat.lvl].n}) übt ${P.name} in diesem Rollenspiel:\n${transcript(S.chat)}\n\nHilf ihm mit der nächsten Antwort, aber gestuft, damit er selbst formuliert. Antworte NUR mit JSON: {"stichworte": 2–4 hilfreiche Stichwörter auf ${P.name}, durch Komma getrennt, "stichworte_de": dieselben Stichwörter auf Deutsch in gleicher Reihenfolge, "anfang": ein Satzanfang auf ${P.name} mit 3–6 Wörtern, der mit „…“ endet, "anfang_de": deutsche Übersetzung des Satzanfangs, "t": eine vollständige, natürliche Antwort auf ${P.name} (ein bis zwei Sätze), "de": deutsche Übersetzung davon}`}]}],.6);
    CV.hint={n,lv:1,kw:S2(v.stichworte),kwde:S2(v.stichworte_de),start:S2(v.anfang),startde:S2(v.anfang_de),t:S2(v.t),de:S2(v.de)};
  }catch(e){CV.err=gemErr(e)}
  CV.busy=false;render();scrollChat();
}
async function review(){
  const c=S.chat;if(!c.msgs.some(m=>m.r==='me')||CV.busy)return;
  CV.busy=true;CV.err='';render();
  const known=words.map(w=>w.t).slice(0,200).join(', ');
  const goal=c.sc==='mini'?`\nAufgabe des Lernenden: ${c.task}${(c.use||[]).length?` Er sollte diese Wörter nutzen: ${c.use.map(id=>byId[id]?byId[id].t:'').join(', ')}.`:''}${(c.phr||[]).length?` Und diese Wendung: ${c.phr.map(id=>byId[id]?byId[id].t:'').join(', ')}.`:''}`:'';
  try{
    const v=await gem(null,[{role:'user',parts:[{text:`Werte dieses Rollenspiel aus. Der Lernende ist ein deutschsprachiger Architekt und übt ${P.name} (gewähltes Niveau: ${LVL[c.lvl].n}). Situation: ${scOf(c).d}${goal}
Seine Beiträge stammen aus einer Diktierfunktion: Ignoriere Satzzeichen und Großschreibung. Offensichtlich falsch erkannte Wörter deuten auf Aussprache hin – ordne sie als "Aussprache" ein.
GESPRÄCH:
${transcript(c)}

Antworte NUR mit JSON:
{"fazit": 2–3 ermutigende, ehrliche Sätze auf Deutsch,
 "niveau": geschätztes Niveau nach GER (A1–C2) für diese Beiträge,
 "noten": {"verstaendlichkeit": 1–5, "genauigkeit": 1–5, "satzbau": 1–5, "wortschatz": 1–5} (5 = sehr gut; wortschatz = Fachwortschatz und Wortvielfalt),
 "ziel_erreicht": true oder false – hat er die Situation inhaltlich gelöst?,
 "stark": bis zu 3 kurze deutsche Sätze, was gut war,
 "korrekturen": bis zu 8 Einträge {"du": wörtliches Zitat des Lernenden, "besser": natürliche Formulierung auf ${P.name}, "warum": kurze deutsche Erklärung, "art": eine von ${ART.join(', ')}},
 "woerter": bis zu 6 nützliche Fachwörter oder Wendungen auf ${P.name} aus diesem Gespräch, die er üben sollte und die nicht in dieser Liste stehen: ${known}. Jeweils {"t": Wort, "de": deutsche Bedeutung, "ex": kurzer Beispielsatz, "ls": Aussprache in deutscher Lautschrift (${P.lsRule}), "tip": kurzer deutscher Hinweis oder ""}}`}]}],.3);
    const nt={};NOTEN.forEach(([k])=>{const x=Math.round(Number(v.noten&&v.noten[k]));if(x>=1&&x<=5)nt[k]=x});
    const corr=(Array.isArray(v.korrekturen)?v.korrekturen:[]).map(k=>({du:S2(k.du),besser:S2(k.besser),warum:S2(k.warum),art:ART.includes(k.art)?k.art:'Ausdruck'})).filter(k=>k.du&&k.besser).slice(0,8);
    const have=new Set(words.map(w=>norm(w.t)));
    const ws=(Array.isArray(v.woerter)?v.woerter:[]).map(x=>({t:S2(x.t).slice(0,60),de:S2(x.de).slice(0,80),ex:S2(x.ex),ls:S2(x.ls).slice(0,60),tip:S2(x.tip),on:true})).filter(x=>{const k=norm(x.t);if(!k||!x.de||have.has(k))return false;have.add(k);return true}).slice(0,6);
    c.review={fazit:S2(v.fazit),niveau:S2(v.niveau).slice(0,6),noten:nt,ziel:v.ziel_erreicht===true,stark:(Array.isArray(v.stark)?v.stark:[]).map(S2).filter(Boolean).slice(0,3),corr,ws};
    const d=today(),sn=scOf(c).n;
    S.g=(corr.map(k=>Object.assign({d,sc:sn},k)).concat(S.g||[])).slice(0,80);
    S.talks=[{d,sc:sn,key:scKey(c),lvl:c.lvl,niveau:c.review.niveau,noten:nt,n:c.msgs.filter(m=>m.r==='me').length}].concat(S.talks||[]).slice(0,40);
    (c.use||[]).forEach(id=>{if(byId[id]&&usedWord(c,byId[id])&&S.r[id])S.r[id].due=addDays(today(),IV[Math.min(6,(S.r[id].b||0)+1)])});
    markDay();save();
  }catch(e){CV.err=gemErr(e)}
  CV.busy=false;render();window.scrollTo(0,0);
}
function finishTalk(take){
  const r=S.chat&&S.chat.review;let n=0;
  if(take&&r){const t=Date.now().toString(36);r.ws.forEach((w,i)=>{if(!w.on)return;const id='c'+t+'g'+i;S.c[id]={id,t:w.t,de:w.de,ex:w.ex,ls:w.ls,tip:w.tip,learned:false,d:today()};addCustom(S.c[id]);n++})}
  S.chat=null;CV.hint=null;CV.err='';save();plan=null;view='home';render();window.scrollTo(0,0);
  if(n)aud(`${n} Wörter übernommen – sie kommen in deiner nächsten Lektion dran.`);
}
function scrollChat(){const el=$('#chatEnd');if(el)el.scrollIntoView({block:'end',behavior:'smooth'})}
function talkV(){
  const c=S.chat;
  if(c&&c.review)return reviewV(c);
  if(c)return chatV(c);
  const lv=CFG.lvl,past=(S.talks||[]).slice(0,5);
  return `<section class="hello"><div class="kick">Sprechen · ${P.name}</div><h1>Übe echte Gespräche</h1>
  <p class="mute" style="margin:6px 0 0">Die KI spielt dein Gegenüber und spricht laut. Du antwortest per Diktat. Am Ende gibt es Teilnoten, Korrekturen und neue Wörter.</p></section>
  ${CFG.key?'':`<p class="info">Für Gespräche brauchst du einen kostenlosen Gemini-Schlüssel. <button class="link" id="tabSet2">Zum Profil</button></p>`}
  ${CV.err?`<p class="tip">${esc(CV.err)}</p>`:''}
  <label class="f">Niveau</label>
  <div class="seg" role="group" aria-label="Niveau">${Object.keys(LVL).map(k=>`<button data-lvl="${k}" aria-pressed="${lv===k}">${LVL[k].n}</button>`).join('')}</div>
  <label class="f">Situation</label>
  <div class="list" style="margin-top:0">${SCN.map(s=>`<button class="li" data-sc="${s.id}" ${CFG.key&&!CV.busy?'':'disabled'}><span class="av" style="background:var(--bluebg);color:var(--blue2)">${s.av}</span><span><b>${esc(s.n)}</b><small>${esc(s.d)}</small></span><span class="gt">›</span></button>`).join('')}</div>
  <label class="f" for="taCustom">Oder eigene Situation (auf Deutsch)</label>
  <textarea id="taCustom" rows="3" placeholder="z. B. Ich erkläre einem Kunden aus Stockholm, warum sich der Bauantrag verzögert."></textarea>
  <div class="row"><button class="pri" id="bCustom" ${CFG.key&&!CV.busy?'':'disabled'}>Eigene Situation starten</button></div>
  ${past.length?`<label class="f">Letzte Gespräche</label><ul class="past">${past.map(t=>`<li>${fmtD(t.d)} · ${esc(t.sc)}${t.niveau?` · <b style="color:var(--ink)">${esc(t.niveau)}</b>`:''}${t.noten&&Object.keys(t.noten).length?` · Ø ${(Object.values(t.noten).reduce((a,b)=>a+b,0)/Object.keys(t.noten).length).toFixed(1)}`:''}</li>`).join('')}</ul>`:''}`;
}
function goalsH(c){
  if(c.sc!=='mini')return '';
  const ws=(c.use||[]).map(id=>byId[id]).filter(Boolean),ps=(c.phr||[]).map(id=>byId[id]).filter(Boolean);
  return `<div class="goals"><b>Deine Ziele</b><div class="g"><i></i><span>${esc(c.task)}</span></div>${ws.map(w=>`<div class="g ${usedWord(c,w)?'on':''}"><i></i><span>Nutze „<b lang="${P.code}">${esc(w.t)}</b>“</span></div>`).join('')}${ps.map(w=>`<div class="g ${usedPhrase(c,w)?'on':''}"><i></i><span>Nutze „<span lang="${P.code}">${esc(w.t)}</span>“</span></div>`).join('')}</div>`;
}
function chatV(c){
  const sc=scOf(c),mine=c.msgs.filter(m=>m.r==='me').length,h=CV.hint&&CV.hint.n===c.msgs.length?CV.hint:null;
  const msg=m=>m.r==='ai'?`<div class="msg ai"><div lang="${P.code}">${esc(m.t)}</div><div class="mrow"><button class="ico sm link" data-say="${esc(m.t)}">${SPK}Nochmal hören</button>${m.de?`<details><summary>Übersetzung</summary>${esc(m.de)}</details>`:''}</div></div>`:`<div class="msg me" lang="${P.code}">${esc(m.t)}</div>`;
  const tr=d=>d?`<details class="htr"><summary>Übersetzung</summary><div>${esc(d)}</div></details>`:'';
  const hb=h?`<div class="hint">${h.lv>=1?`<div><b>Stichworte:</b> <span lang="${P.code}">${esc(h.kw)}</span>${tr(h.kwde)}</div>`:''}${h.lv>=2?`<div style="margin-top:6px"><b>Satzanfang:</b> <span lang="${P.code}">${esc(h.start)}</span>${tr(h.startde)}</div>`:''}${h.lv>=3?`<div style="margin-top:6px"><b>Vorschlag:</b> <span lang="${P.code}">${esc(h.t)}</span>${tr(h.de)}<div style="margin-top:6px">${sayBtn(h.t,'Anhören','sm')}</div></div>`:''}</div>`:'';
  const hl=!h?'Hilfe':h.lv===1?'Satzanfang zeigen':h.lv===2?'Ganzen Vorschlag zeigen':'Hilfe';
  return `<div class="top"><span class="av" style="width:40px;height:40px;border-radius:50%;background:var(--bluebg);color:var(--blue2);display:grid;place-items:center;font-family:var(--hd);font-weight:700;font-size:14px">${sc.av}</span><div style="flex:1"><b>${esc(sc.n)}</b><div class="mute" style="font-size:13px">${LVL[c.lvl].n} · ${P.name}</div></div><button class="link" id="bEval" ${mine&&!CV.busy?'':'disabled'}>Auswerten</button></div>
  ${goalsH(c)}
  <div class="chat">${c.msgs.map(msg).join('')}${CV.busy?'<div class="msg ai typing">…</div>':''}</div>
  ${CV.err?`<p class="tip">${esc(CV.err)} ${!c.msgs.length||c.msgs[c.msgs.length-1].r==='me'?'<button class="link" id="bRetry">Nochmal versuchen</button>':''}</p>`:''}
  ${hb}
  ${c.sc==='mini'&&mine>=4&&!CV.busy?'<p class="info">Gut gemacht – du kannst jetzt auswerten oder noch weitersprechen.</p>':''}
  <form id="fMsg" style="margin-top:14px"><textarea id="taMsg" rows="3" lang="${P.code}" autocapitalize="sentences" placeholder="Tippen, dann Mikrofon der Tastatur (${P.kbd}) und sprechen." aria-label="Deine Antwort">${esc(c.draft||'')}</textarea>
  <div class="row" style="margin-top:10px"><button class="pri" ${CV.busy?'disabled':''}>Senden</button><button type="button" id="bHint" ${CV.busy||!c.msgs.length||(h&&h.lv>=3)?'disabled':''}>${hl}</button><button type="button" class="sm" id="bAuto" aria-pressed="${!!CFG.auto}">${CFG.auto?'Vorlesen: an':'Vorlesen: aus'}</button></div></form>
  <div class="row"><button class="pri" id="bReview2" ${mine&&!CV.busy?'':'disabled'}>Beenden & auswerten</button><button id="bTalkDrop">Verwerfen</button></div>
  <div id="chatEnd"></div>`;
}
function notesH(nt,prev){
  return `<div class="notes">${NOTEN.filter(([k])=>nt[k]).map(([k,l])=>{const d=prev&&prev[k]?nt[k]-prev[k]:0;return `<div class="note"><span>${l}</span><div class="t"><i style="width:${nt[k]*20}%"></i></div><span class="n">${nt[k]}<small style="font-size:12px;color:${d>0?'var(--mint)':d<0?'var(--red)':'var(--dim)'}">${d>0?' +'+d:d<0?' '+d:''}</small></span></div>`}).join('')}</div>`;
}
function reviewV(c){
  const r=c.review,ws=(c.use||[]).map(id=>byId[id]).filter(Boolean),ps=(c.phr||[]).map(id=>byId[id]).filter(Boolean);
  return `<section class="hello"><div class="kick">Auswertung · ${esc(scOf(c).n)}</div><h1>${r.niveau?`Niveau ca. ${esc(r.niveau)}`:'Deine Auswertung'}</h1><p style="margin:8px 0 0">${esc(r.fazit)}</p></section>
  <section class="card"><div class="kick">Teilnoten (1–5)${c.prev?' · Vergleich zum letzten Mal':''}</div>${notesH(r.noten,c.prev)}
  ${c.sc==='mini'?`<div class="goals" style="margin-top:4px"><div class="g ${r.ziel?'on':''}"><i></i><span>Situation gelöst</span></div>${ws.map(w=>`<div class="g ${usedWord(c,w)?'on':''}"><i></i><span>„${esc(w.t)}“ genutzt</span></div>`).join('')}${ps.map(w=>`<div class="g ${usedPhrase(c,w)?'on':''}"><i></i><span>Wendung genutzt</span></div>`).join('')}</div>`:''}
  <div class="row"><button class="pri" id="bAgain">Gespräch nochmal führen</button></div></section>
  ${r.stark.length?`<section class="card"><div class="kick">Das war gut</div><ul style="margin:0;padding-left:18px">${r.stark.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></section>`:''}
  <section class="card"><div class="kick">So klingt es besser</div>${r.corr.length?r.corr.map(k=>`<div class="corr"><span class="st r">${esc(k.art)}</span><div class="du" lang="${P.code}">${esc(k.du)}</div><div class="bs" lang="${P.code}">${esc(k.besser)}</div><div class="mute" style="font-size:15px">${esc(k.warum)}</div><div style="margin-top:6px">${sayBtn(k.besser,'Anhören','sm')}</div></div>`).join('')+'<p class="mute" style="font-size:14px">Diese Punkte stehen jetzt auch im Fehler-Tagebuch.</p>':'<p style="margin:0"><b>Keine Korrekturen nötig.</b></p>'}</section>
  ${r.ws.length?`<section class="card"><div class="kick">Wörter zum Üben</div>${r.ws.map((w,i)=>`<label class="imp"><input type="checkbox" data-wi="${i}" ${w.on?'checked':''}><span><b lang="${P.code}">${esc(w.t)}</b> – ${esc(w.de)}${w.ls?`<span class="lsc" style="display:block">${lsH(w)}</span>`:''}${w.ex?`<span class="mute" style="display:block;font-size:14px">${esc(w.ex)}</span>`:''}</span></label>`).join('')}</section>`:''}
  <div class="row"><button class="pri" id="bTalkTake">${r.ws.length?'Wörter übernehmen & fertig':'Fertig'}</button>${r.ws.length?'<button id="bTalkDone">Ohne Wörter beenden</button>':''}</div>
  <details><summary>Gespräch nachlesen</summary>${c.msgs.map(m=>`<p style="margin:6px 0"><b>${m.r==='ai'?'Gegenüber':'Du'}:</b> <span lang="${P.code}">${esc(m.t)}</span></p>`).join('')}</details>`;
}
function talkDiary(){
  const g=S.g||[];if(!g.length)return '';
  const cnt={};g.forEach(k=>cnt[k.art]=(cnt[k.art]||0)+1);const T=g.length,top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  return `<section class="card"><div class="kick">Aus deinen Gesprächen · ${T} Korrekturen</div>
  <h2 class="ins">Häufigstes Thema: ${esc(top)}</h2>
  <div class="bars">${ART.filter(a=>cnt[a]).map(a=>`<div class="barr"><span>${a}</span><div class="t"><i style="width:${Math.round(cnt[a]/T*100)}%"></i></div><span class="n">${cnt[a]}</span></div>`).join('')}</div>
  ${g.slice(0,12).map(k=>`<div class="corr"><span class="mute" style="font-size:13px">${fmtD(k.d)} · ${esc(k.sc)} · ${esc(k.art)}</span><div class="du" lang="${P.code}">${esc(k.du)}</div><div class="bs" lang="${P.code}">${esc(k.besser)}</div><div class="mute" style="font-size:15px">${esc(k.warum)}</div></div>`).join('')}</section>`;
}

/* ================= Fehler & Wörter ================= */
function diaryV(){
  const all=Object.values(S.e).filter(e=>byId[e.id]),open=openErrs(),res=all.filter(e=>e.res);
  const head=`<section class="hello"><div class="kick">Fehler-Tagebuch · ${P.name}</div><h1>Was immer wiederkommt</h1></section>`;
  if(!all.length)return head+((S.g&&S.g.length)?'':`<section class="card"><p style="margin:0">Noch leer. Jeder Fehler aus Lektionen und Gesprächen wird hier eingetragen – mit dem, was du gewählt, geschrieben oder gesagt hast.</p></section>`)+talkDiary();
  const sum={B:0,S:0,A:0,W:0};all.forEach(e=>{for(const k in sum)sum[k]+=(e.n&&e.n[k])||0});
  const T=sum.B+sum.S+sum.A+sum.W||1,top=Object.keys(sum).sort((a,b)=>sum[b]-sum[a])[0];
  const hint={B:'Du verwechselst vor allem Bedeutungen. Nutze den „Warum?“-Knopf und lies die Beispielsätze laut.',S:'Meistens weißt du das Wort, aber die Schreibweise hakt. Tippe in der Wiederholung bewusst Buchstabe für Buchstabe.',A:'Die Aussprache ist dein Hauptthema. Erst anhören, auf die hervorgehobene Silbe achten, dann nachsprechen.',W:'Bei den Wendungen hakt die Wortstellung. Sprich sie dir laut vor – Satzmelodie hilft beim Merken.'}[top];
  const ent=e=>{const w=byId[e.id];return `<div class="ent"><h3><span lang="${P.code}">${esc(w.t)}</span> <small>${esc(w.de)}</small><span class="cnt">${e.tot}× falsch</span></h3>
    <div class="chips" style="margin:6px 0">${Object.keys(TL).filter(k=>e.n[k]).map(k=>`<span class="st r">${TL[k]} ${e.n[k]}×</span>`).join(' ')}${e.ok?`<span class="st g">${e.ok}/4 richtig in Folge</span>`:''}</div>
    <ul>${e.last.map(l=>{const p=String(l.a).split(': ');return `<li>${fmtD(l.d)} · ${TL[l.t]}: ${esc(p[0])}: <span>${esc(p.slice(1).join(': '))}</span></li>`}).join('')}</ul>
    ${lsBlock(w)}${w.tip?`<div class="tip"><b>Tipp:</b> ${esc(w.tip)}</div>`:''}<div style="margin-top:8px">${sayBtn(w.t,'Anhören','sm')}</div></div>`};
  const rep=open.filter(e=>e.tot>=2);
  return head+`<section class="card"><div class="kick">${T} Fehler in Lektionen</div>
  <h2 class="ins">Dein Muster: ${TL[top]} (${Math.round(sum[top]/T*100)} %)</h2><p style="margin:0">${hint}</p>
  <div class="bars">${Object.keys(TL).filter(k=>sum[k]).map(k=>`<div class="barr"><span>${TL[k]}</span><div class="t"><i style="width:${Math.round(sum[k]/T*100)}%"></i></div><span class="n">${sum[k]}</span></div>`).join('')}</div>
  ${rep.length?`<p><b>Dauerbrenner:</b> ${rep.slice(0,5).map(e=>esc(byId[e.id].t)).join(', ')}</p>`:''}
  ${open.length?`<div class="row" style="margin-bottom:10px"><button class="pri" id="bErr">Diese Fehler jetzt üben (${Math.min(open.length,6)})</button></div>`:'<p>Alle Fehler sind überwunden.</p>'}
  ${open.map(ent).join('')}
  ${res.length?`<details><summary>Überwunden (${res.length}) – 4× in Folge richtig</summary>${res.map(e=>`<div class="ent"><h3>${esc(byId[e.id].t)} <small>${esc(byId[e.id].de)}</small><span class="cnt" style="color:var(--mint)">war ${e.tot}× falsch</span></h3></div>`).join('')}</details>`:''}
  </section>`+talkDiary();
}
function stH(id,isNew){const e=S.e[id];if(e&&!e.res)return '<span class="st r">Fehler</span>';const b=stage(id);if(b)return `<span class="st g">Stufe ${b}/6</span>`;return isNew?'<span class="st">neu</span>':''}
const WF={q:'',sort:'cat'};
function wRow(w){return `<tr data-k="${esc(norm(w.t+' '+w.de+' '+(w.cat||'')))}"><td><b lang="${P.code}">${esc(w.t)}</b><div class="mute" style="font-size:14px">${esc(w.de)}${WF.sort==='az'&&w.cat?' · '+esc(w.cat):''}</div>${w.ls?`<div class="lsc">${lsH(w)}</div>`:''}</td><td>${stH(w.id,true)}</td><td><button data-say="${esc(w.t)}" aria-label="${esc(w.t)} anhören">${SPK.replace('<svg','<svg width="18" height="18"')}</button>${S.c[w.id]?`<button data-del="${esc(w.id)}" aria-label="${esc(w.t)} entfernen" style="margin-top:4px">×</button>`:''}</td></tr>`}
function wordsV(){
  let h='',last='';
  const list=WF.sort==='az'?words.slice().sort((a,b)=>strip(a.t).localeCompare(strip(b.t),P.code)):words;
  list.forEach(w=>{
    if(WF.sort==='az'){const L1=(strip(w.t)[0]||'#').toUpperCase();if(L1!==last){last=L1;h+=`<tr class="grp"><td colspan="3" class="cat">${esc(L1)}</td></tr>`}}
    else if(w.cat!==last){last=w.cat;h+=`<tr class="grp"><td colspan="3" class="cat">${esc(w.cat)}</td></tr>`}
    h+=wRow(w);
  });
  const phl=WF.sort==='az'?PH.slice().sort((a,b)=>strip(a.t).localeCompare(strip(b.t),P.code)):PH;
  const ph=phl.map(w=>`<tr data-k="${esc(norm(w.t+' '+w.de+' '+w.cat))}"><td><span lang="${P.code}">${esc(w.t)}</span><div class="mute" style="font-size:14px">${esc(w.de)} · ${esc(w.cat)}</div></td><td>${stH(w.id,true)}</td><td><button data-say="${esc(w.t)}" aria-label="Anhören">${SPK.replace('<svg','<svg width="18" height="18"')}</button></td></tr>`).join('');
  const due=dueItems().length;
  return `<section class="hello"><div class="kick">${P.name}</div><h1>Wörter & Wendungen</h1>
  <p class="mute" style="margin:6px 0 0">${nLearned()} von ${words.length} Wörtern gelernt · ${PH.filter(p=>S.r[p.id]).length} von ${PH.length} Wendungen${cust().length?` · ${cust().length} importiert`:''}. Die Stufe zeigt, wie sicher du ein Wort kannst: je höher, desto seltener kommt es wieder.</p>
  <div class="row"><button class="pri" id="bImp">Wörter aus Mail/Text importieren</button>${due?`<button id="bReview">${due} fällig – wiederholen</button>`:''}</div></section>
  <section class="card wsearch"><label class="f" for="iWSearch" style="margin-top:0">Suchen (${P.name} oder Deutsch)</label>
  <input type="search" id="iWSearch" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="z. B. Fassade" value="${esc(WF.q)}">
  <div class="seg" role="group" aria-label="Sortierung"><button data-wsort="cat" aria-pressed="${WF.sort==='cat'}">Kategorien</button><button data-wsort="az" aria-pressed="${WF.sort==='az'}">A–Z</button></div>
  <p class="mute" id="wHits" style="margin:0;font-size:14px"></p></section>
  <section class="card"><table class="wl" id="wlW"><colgroup><col><col style="width:86px"><col style="width:56px"></colgroup>${h}</table></section>
  <section class="card" id="wlPC"><div class="kick">Wendungen</div><table class="wl" id="wlP"><colgroup><col><col style="width:86px"><col style="width:56px"></colgroup>${ph}</table></section>`;
}
/* Filter ohne Neuaufbau der Seite, damit die Tastatur offen bleibt */
function applyWF(){
  const q=norm(WF.q),tw=$('#wlW'),tp=$('#wlP');if(!tw)return;
  let n=0;
  [tw,tp].forEach(t=>{if(!t)return;let grp=null,grpHit=false;
    t.querySelectorAll('tr').forEach(r=>{
      if(r.classList.contains('grp')){if(grp)grp.style.display=grpHit?'':'none';grp=r;grpHit=false;return}
      const hit=!q||(r.dataset.k||'').includes(q);r.style.display=hit?'':'none';if(hit){grpHit=true;if(t===tw)n++}
    });if(grp)grp.style.display=grpHit?'':'none'});
  const pc=$('#wlPC');if(pc&&tp)pc.style.display=[...tp.querySelectorAll('tr')].some(r=>r.style.display!=='none')?'':'none';
  const h=$('#wHits');if(h)h.textContent=q?(n?`${n} ${n===1?'Wort':'Wörter'} gefunden`:'Keine Wörter gefunden – vielleicht über „Importieren“ hinzufügen?'):'';
}

/* ================= Import ================= */
function reEsc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function dictFind(txt){
  const low=txt.toLowerCase(),ci=COL[P.code],have=new Set(words.map(w=>norm(w.t))),out=[];
  for(const row of window.GLOSS){
    const tgt=row[ci]&&row[ci][0];if(!tgt||have.has(norm(tgt)))continue;
    let hit=null;
    for(let c=0;c<row.length&&!hit;c++)for(const v of row[c]){
      const t=v.toLowerCase();let at=-1;
      if(c===0&&t.length>=5)at=low.indexOf(t);
      else{const m=new RegExp('(^|[^\\p{L}])'+reEsc(t),'u').exec(low);if(m)at=m.index+m[1].length}
      if(at>=0){hit={v,at,len:t.length};break}
    }
    if(hit){have.add(norm(tgt));out.push({t:tgt,de:row[0].join(' / '),ex:'',ls:'',tip:'',found:hit.v,at:hit.at,len:hit.len,on:true})}
  }
  return out.filter(a=>!out.some(b=>b!==a&&b.len>a.len&&a.at>=b.at&&a.at+a.len<=b.at+b.len)).sort((a,b)=>a.at-b.at).slice(0,15);
}
async function aiFind(txt){
  const known=words.map(w=>w.t).join(', ');
  const v=await gem(null,[{role:'user',parts:[{text:`Du hilfst einem deutschsprachigen Architekten, Fachvokabular auf ${P.name} (Sprachcode ${P.code}) für seinen Beruf zu lernen. Unten steht ein Text (zum Beispiel eine E-Mail) in irgendeiner Sprache.
Wähle bis zu 10 Wörter oder kurze Wendungen, die er im Berufsalltag auf ${P.name} braucht: Fachbegriffe aus Architektur, Bau, Planung, Verträgen und Projektkommunikation. Nimm jeweils die ${P.name}e Entsprechung der wichtigen Begriffe aus dem Text. Lass Allerweltswörter, Namen und diese schon bekannten Begriffe weg: ${known}.
Antworte NUR mit JSON: einem Array von Objekten mit den Feldern "t" (Begriff auf ${P.name}), "de" (kurze deutsche Bedeutung), "ex" (kurzer, neutraler Beispielsatz auf ${P.name} ohne Namen, Firmen, Adressen, Beträge oder Details aus dem Text), "ls" (Aussprache in deutscher Lautschrift: ${P.lsRule}), "tip" (kurzer deutscher Hinweis zu falschen Freunden oder Aussprache, sonst "").
TEXT:
"""${txt.slice(0,12000)}"""`}]}],.3);
  let arr=Array.isArray(v)?v:(v&&(v.words||v.items))||[];
  const have=new Set(words.map(w=>norm(w.t)));
  return arr.map(x=>({t:S2(x&&(x.t||x.word)).slice(0,60),de:S2(x&&x.de).slice(0,80),ex:S2(x&&x.ex),ls:S2(x&&x.ls).slice(0,60),tip:S2(x&&x.tip),on:true}))
    .filter(x=>{if(!x.t||!x.de)return false;const k=norm(x.t);if(!k||have.has(k))return false;have.add(k);return true}).slice(0,10);
}
async function findWords(){
  const ta=$('#taImp');if(ta)IM.text=ta.value;
  const txt=IM.text.trim();if(!txt||IM.busy)return;
  IM.err='';
  if(IM.mode==='dict'){IM.res=dictFind(txt);render();return}
  IM.busy=true;render();
  try{IM.res=await aiFind(txt)}catch(e){IM.err=gemErr(e)}
  IM.busy=false;render();
}
function takeWords(){
  if(!IM.res)return;let n=0;const t=Date.now().toString(36);
  IM.res.forEach((w,i)=>{if(!w.on)return;const id='c'+t+i;S.c[id]={id,t:w.t,de:w.de,ex:w.ex,ls:w.ls,tip:w.tip,learned:false,d:today()};addCustom(S.c[id]);n++});
  save();IM.res=null;IM.text='';plan=null;render();
  aud(n?`${n} Wörter übernommen – sie kommen in deiner nächsten Lektion dran.`:'Nichts übernommen.');
}
function delCustom(id){
  if(!S.c[id])return;delete S.c[id];delete byId[id];delete S.r[id];const i=words.findIndex(w=>w.id===id);if(i>=0)words.splice(i,1);
  delete S.e[id];save();plan=null;render();
}
function importV(){
  const c=cust(),open=c.filter(x=>!x.learned).length;
  let r='';
  if(IM.res){
    r=IM.res.length?`<section class="card"><div class="kick">${IM.res.length===1?'1 Wort':IM.res.length+' Wörter'} gefunden</div><p class="mute" style="margin:0 0 8px;font-size:15px">Haken weg bei allem, was du nicht lernen willst.</p>
    ${IM.res.map((w,i)=>`<label class="imp"><input type="checkbox" data-i="${i}" ${w.on?'checked':''}><span><b lang="${P.code}">${esc(w.t)}</b> – ${esc(w.de)}${w.ls?`<span class="lsc" style="display:block">${lsH(w)}</span>`:''}${w.ex?`<span class="mute" style="display:block;font-size:14px">${esc(w.ex)}</span>`:''}${w.found?`<span class="mute" style="display:block;font-size:13px">im Text: „${esc(w.found)}“</span>`:''}</span></label>`).join('')}
    <div class="row"><button class="pri" id="bTake">Ausgewählte übernehmen</button><button id="bClearImp">Neuer Text</button></div></section>`
    :`<section class="card"><p style="margin:0">Keine neuen Fachwörter gefunden.${IM.mode==='dict'?' Versuch es mit der KI-Suche – sie findet auch Begriffe außerhalb des Wörterbuchs.':''}</p><div class="row"><button id="bClearImp">Neuer Text</button></div></section>`;
  }
  return `<section class="hello"><div class="kick">Import · ${P.name} · ${c.length} eigene Wörter${open?`, ${open} offen`:''}</div><h1>Wörter aus deinen Texten</h1>
  <p class="mute" style="margin:6px 0 0">E-Mail, Protokoll oder anderer Text – in jeder Sprache. Gefundene Fachwörter kommen in deinen nächsten Lektionen zuerst dran.</p></section>
  ${IM.res?'':`<section class="card"><div class="seg" role="group" aria-label="Suchart"><button id="mDict" aria-pressed="${IM.mode==='dict'}">Wörterbuch</button><button id="mAi" aria-pressed="${IM.mode==='ai'}">KI-Suche</button></div>
  <p class="mute" style="font-size:14px;margin:0 0 10px">${IM.mode==='dict'?`Kostenlos, offline und privat: Dein Text verlässt das Gerät nicht. Rund ${window.GLOSS.length} Fachbegriffe.`:'Findet auch Begriffe außerhalb des Wörterbuchs, mit Beispielsatz und Lautschrift. Der Text geht an Google; im Gratis-Zugang kann Google ihn nutzen. Vertrauliche Mails lieber mit dem Wörterbuch.'}</p>
  <textarea id="taImp" rows="8" placeholder="Text hier einfügen …" aria-label="Text zum Importieren">${esc(IM.text)}</textarea>
  <div class="row"><button class="pri" id="bFind" ${IM.busy?'disabled':''}>${IM.busy?'Suche läuft …':'Fachwörter finden'}</button><label class="fbtn">Textdatei<input type="file" id="fImp" accept=".txt,.eml,.md,.html,.htm,text/*" hidden></label></div>
  ${IM.err?`<p class="tip">${esc(IM.err)}</p>`:''}</section>`}${r}`;
}

/* ================= Profil & Sicherung ================= */
function pickV(first){
  return `<section class="hello"><div class="kick">${first?'Willkommen bei BlueprintLingo':'Sprache'}</div><h1>${first?'Welche Sprache willst du lernen?':'Sprache wechseln'}</h1>
  <p class="mute" style="margin:6px 0 0">Fortschritt und Fehler-Tagebuch werden für jede Sprache getrennt gespeichert.</p>
  <div class="langs">${LANGS.map(c=>{const p=window.PACKS[c],s=ld('bs.'+c);return `<button data-lang="${c}" aria-pressed="${lang===c}">${p.name}<small>${esc(p.title)}${s&&s.p&&s.p.next?` · ${s.p.next} gelernt`:''}</small></button>`}).join('')}</div></section>`;
}
function setV(){
  return pickV(false)+`<section class="card"><div class="kick">KI-Funktionen</div><h2 class="ins">Gemini-Schlüssel</h2>
  <p style="margin:0">Für Gespräche, „Warum?“-Erklärungen, Hilfe und KI-Import. Ohne Schlüssel funktioniert alles andere. So bekommst du einen kostenlosen Schlüssel: auf <b>aistudio.google.com</b> mit einem Google-Konto anmelden, „Get API key“ wählen, kopieren und hier einfügen.</p>
  <label class="f" for="iKey">API-Schlüssel</label><input type="password" id="iKey" autocomplete="off" value="${esc(CFG.key)}" placeholder="AIza…">
  <label class="f" for="iModel">Modell</label><input type="text" id="iModel" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(CFG.model)}">
  <p class="mute" style="font-size:14px">Google benennt seine Modelle öfter um. Meldet die App „Modell gibt es nicht“, trag den aktuellen Namen eines kostenlosen Flash-Modells aus AI Studio ein.</p>
  <div class="row"><button class="pri" id="bSaveKey" ${KS.st==='busy'?'disabled':''}>Speichern</button>${CFG.key?'<button id="bDelKey">Schlüssel löschen</button>':''}</div>
  ${KS.msg?`<p class="gst ${KS.st==='on'?'on':KS.st==='off'?'off':''}" role="status">${esc(KS.msg)}</p>`:''}
  <p class="mute" style="font-size:14px">Der Schlüssel bleibt nur auf diesem Gerät.</p></section>
  ${gSection()}
  <section class="card"><div class="kick">Sicherung</div><h2 class="ins">Fortschritt sichern</h2>
  <p style="margin:0">Dein Fortschritt liegt nur auf diesem Gerät. Lade ab und zu eine Sicherung herunter, zum Beispiel in iCloud Drive.</p>
  <div class="row"><button class="pri" id="bExport">Sicherung herunterladen</button><label class="fbtn">Sicherung laden<input type="file" id="fBackup" accept=".json,application/json" hidden></label></div>
  <p class="mute" style="font-size:14px">Enthält alle Sprachen, aber nicht deinen Gemini-Schlüssel.</p></section>`;
}

const PL={busy:false,n:0,tot:0,err:''};
function preTexts(){const a=[];BW.concat(cust().map(c=>byId[c.id]).filter(Boolean)).forEach(w=>{a.push(w.t);if(w.ex)a.push(w.ex)});PH.forEach(w=>a.push(w.t));return [...new Set(a)]}
function gSection(){
  const k=!!CFG.gkey,v=GV.list[P.code],cur=(CFG.gv||{})[P.code]||'',tx=preTexts(),ch=tx.reduce((a,b)=>a+b.length,0);
  const lab=n=>n.replace(P.voice+'-','').replace('Chirp3-HD-','Chirp 3 HD · ').replace('Neural2-','Neural2 · ').replace('Wavenet-','WaveNet · ').replace('Studio-','Studio · ');
  return `<section class="card"><div class="kick">Premium-Stimmen</div><h2 class="ins">Natürliche Google-Stimmen</h2>
  <p style="margin:0">Mit einem Google-Cloud-Schlüssel spricht die App mit sehr natürlichen KI-Stimmen. Jeder Satz wird nur einmal erzeugt und dann auf diesem Gerät gespeichert – danach läuft er auch offline und kostet nichts mehr. Ohne Schlüssel nutzt die App die iPhone-Stimmen.</p>
  <label class="f" for="iGKey">Google-Cloud-Schlüssel (Text-to-Speech)</label><input type="password" id="iGKey" autocomplete="off" value="${esc(CFG.gkey||'')}" placeholder="AIza…">
  <div class="row"><button class="pri" id="bSaveG">Speichern</button>${k?`<button id="bGOn">${gOn()?'Ausschalten':'Einschalten'}</button><button id="bDelG">Schlüssel löschen</button>`:''}</div>
  ${k?`${GV.err?'':`<p class="gst ${gOn()?'on':'off'}" role="status">${gOn()?'✓ An – die App spricht mit der Google-Stimme.':'✗ Aus – die App spricht gerade mit der iPhone-Stimme. Tippe auf „Einschalten“.'}</p>`}
  ${GV.last?`<p class="tip">Letzter Fehler: ${esc(GV.last)}</p>`:''}
  <label class="f" for="selV">Stimme für ${P.name}</label>
  ${v?(v.length?`<select id="selV">${v.map(x=>`<option value="${esc(x.name)}" ${x.name===cur?'selected':''}>${esc(lab(x.name))}${x.g==='FEMALE'?' (weiblich)':x.g==='MALE'?' (männlich)':''}</option>`).join('')}</select>`:`<p class="tip">Für ${P.name} wurde keine passende Stimme gefunden.</p>`):(GV.err?`<p class="gst off" role="status">✗ ${esc(GV.err)}</p><div class="row"><button id="bRetryG">Erneut versuchen</button></div>`:`<p class="mute" style="margin:0">Stimmen werden geladen …</p>`)}
  <div class="row">${sayBtn(BW[2]?BW[2].ex||BW[2].t:P.title,'Probe hören')}</div>
  <label class="f">Einmal alles vorab laden</label>
  <p class="mute" style="margin:0 0 6px;font-size:14px">${tx.length} Wörter, Sätze und Wendungen für ${P.name}, zusammen rund ${Math.round(ch/1000)}.000 Zeichen. Danach funktioniert die Sprachausgabe dieser Sprache komplett offline.</p>
  ${PL.busy?`<div class="bar0"><i style="width:${PL.tot?Math.round(PL.n/PL.tot*100):0}%"></i></div><p class="mute" style="font-size:14px">${PL.n} von ${PL.tot} geladen …</p>`:`<div class="row" style="margin-top:6px"><button id="bPre">Alles für ${P.name} laden</button><button id="bClrTTS">Gespeicherte Stimmen löschen</button></div>`}
  ${PL.err?`<p class="tip">${esc(PL.err)}</p>`:''}
  <p class="mute" style="font-size:13px">Gespeichert auf diesem Gerät: <span id="ttsN">…</span> Sätze.</p>`:''}
  <p class="mute" style="font-size:13px">Der Schlüssel bleibt nur auf diesem Gerät. Abgerechnet wird über dein Google-Cloud-Konto – die Mengen dieser App liegen weit unter der kostenlosen Monatsgrenze.</p></section>`;
}
async function preloadAll(){
  if(PL.busy||!CFG.gkey)return;const tx=preTexts();Object.assign(PL,{busy:true,n:0,tot:tx.length,err:''});render();
  try{for(const t of tx){await gSynth(t,CFG.rate);PL.n++;if(view==='settings'&&PL.n%5===0)render()}}
  catch(e){PL.err=gErrMsg(e)+` (${PL.n} von ${PL.tot} geschafft – du kannst später weitermachen.)`}
  PL.busy=false;render();if(!PL.err)aud(`Fertig: alle ${PL.tot} Sätze für ${P.name} sind gespeichert.`);
}
function afterSet(){
  if(view!=='settings')return;
  ttsCount().then(n=>{const el=$('#ttsN');if(el)el.textContent=n});
  if(CFG.gkey&&!GV.list[P.code]&&!GV.loading&&GV.fail!==CFG.gkey+'|'+P.code){GV.loading=true;GV.err='';gVoices(P.code).then(v=>{GV.loading=false;if(!(CFG.gv||{})[P.code]&&v[0]){CFG.gv=CFG.gv||{};CFG.gv[P.code]=v[0].name;sv('bs.cfg',CFG)}render()}).catch(e=>{GV.loading=false;GV.err=gErrMsg(e);GV.fail=CFG.gkey+'|'+P.code;render()})}
}
function exportBackup(){
  const data={app:'bau-sprachen',v:2,at:new Date().toISOString(),cfg:{model:CFG.model,rate:CFG.rate,lvl:CFG.lvl,auto:CFG.auto},lang,data:{}};
  LANGS.forEach(c=>{const s=ld('bs.'+c);if(s)data.data[c]=s});
  const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`blueprintlingo-sicherung-${today()}.json`;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
function importBackup(f){
  f.text().then(x=>{
    const d=JSON.parse(x);if(!d||d.app!=='bau-sprachen'||!d.data)throw 0;
    LANGS.forEach(c=>{if(d.data[c])sv('bs.'+c,d.data[c])});
    if(d.cfg)CFG=Object.assign(CFG,d.cfg,{key:CFG.key,gkey:CFG.gkey});sv('bs.cfg',CFG);
    loadLang(d.lang&&window.PACKS[d.lang]?d.lang:lang);view='home';render();aud('Sicherung geladen.');
  }).catch(()=>aud('Diese Datei ist keine gültige Sicherung.'));
}

/* ================= Rahmen ================= */
function tabs(){const m={Home:['home','lesson','done'],Talk:['talk'],Diary:['diary'],Words:['words','import'],Set:['settings','pick']};for(const n in m)$('#tab'+n).setAttribute('aria-selected',String(m[n].includes(view)))}
function render(){
  tabs();const a=$('#app');
  document.querySelector('nav.tabs').style.display=P?'':'none';
  if(!P){a.innerHTML=pickV(true);return}
  a.innerHTML=view==='lesson'?lessonV():view==='done'?doneV():view==='diary'?diaryV():view==='words'?wordsV():view==='import'?importV():view==='talk'?talkV():view==='settings'?setV():homeV();
  const f=a.querySelector('[autofocus]');if(f)f.focus({preventScroll:true});
  markPlay();
  afterSet();if(view==='words')applyWF();
}
function go(v){
  if(v!==view)stopSay();
  if(view==='lesson'&&v!=='lesson'){stopTick();if(L)saveS()}
  if(v==='home'&&L&&L.i<L.st.length&&view!=='done'){view='lesson';startTick();render();return}
  view=v;render();window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.say){say(t.dataset.say);return}
  if(t.dataset.lang){if(L)saveS();loadLang(t.dataset.lang);view='home';render();window.scrollTo(0,0);return}
  if(!P)return;
  if(t.dataset.opt){answerMC(t.dataset.opt);return}
  if(t.dataset.tk!==undefined){const k=+t.dataset.tk;if(L&&L.ans===null&&!L.sel.includes(k)){L.sel.push(k);render()}return}
  if(t.dataset.rm!==undefined){if(L&&L.ans===null){L.sel.splice(+t.dataset.rm,1);render()}return}
  if(t.dataset.del){delCustom(t.dataset.del);return}
  if(t.dataset.lvl){CFG.lvl=t.dataset.lvl;sv('bs.cfg',CFG);render();return}
  if(t.dataset.wsort){WF.sort=t.dataset.wsort;render();return}
  if(t.dataset.sc){startTalk(t.dataset.sc);return}
  switch(t.id){
    case 'tabHome':go('home');break;
    case 'tabWords':go('words');break;
    case 'tabTalk':go('talk');break;
    case 'tabDiary':go('diary');break;
    case 'tabSet':case 'tabSet2':case 'bLang':go('settings');break;
    case 'bStart':startLesson('daily');break;
    case 'bErr':startLesson('errors');break;
    case 'bReview':startLesson('review');break;
    case 'bNext':next();break;
    case 'bBack':back();break;
    case 'bQuit':pause();break;
    case 'bResume':resume();break;
    case 'bDrop':S.s=null;save();render();break;
    case 'bHome':L=null;go('home');break;
    case 'bSlow':CFG.rate=CFG.rate<.8?.9:.65;sv('bs.cfg',CFG);render();break;
    case 'bWhy':askWhy();break;
    case 'bBuild':checkBuild();break;
    case 'bBuildClr':L.sel=[];render();break;
    case 'bMini':startMini(t);break;
    case 'bImp':go('import');break;
    case 'mDict':IM.mode='dict';IM.err='';render();break;
    case 'mAi':IM.mode='ai';IM.err='';render();break;
    case 'bFind':findWords();break;
    case 'bTake':takeWords();break;
    case 'bClearImp':IM.res=null;IM.text='';IM.err='';render();break;
    case 'bCustom':{const v=($('#taCustom').value||'').trim();if(v)startTalk('custom',{custom:v.slice(0,500)});else aud('Beschreibe zuerst kurz die Situation.');break}
    case 'bHint':askHint();break;
    case 'bAuto':CFG.auto=!CFG.auto;sv('bs.cfg',CFG);render();break;
    case 'bReview2':case 'bEval':review();break;
    case 'bRetry':aiTurn();break;
    case 'bAgain':again();break;
    case 'bTalkDrop':S.chat=null;CV.hint=null;CV.err='';save();render();break;
    case 'bTalkTake':finishTalk(true);break;
    case 'bTalkDone':finishTalk(false);break;
    case 'bSaveKey':CFG.key=$('#iKey').value.trim();CFG.model=$('#iModel').value.trim()||'gemini-flash-latest';sv('bs.cfg',CFG);if(CFG.key)testKey();else{KS.st='';KS.msg='';render()}break;
    case 'bDelKey':CFG.key='';KS.st='';KS.msg='';sv('bs.cfg',CFG);render();aud('Schlüssel gelöscht.');break;
    case 'bExport':exportBackup();break;
    case 'bSaveG':CFG.gkey=$('#iGKey').value.trim();CFG.gtts=true;GV.list={};GV.err='';GV.fail='';sv('bs.cfg',CFG);render();aud(CFG.gkey?'Gespeichert – Stimmen werden geladen.':'Gespeichert.');break;
    case 'bGOn':CFG.gtts=!gOn();GV.last='';sv('bs.cfg',CFG);render();break;
    case 'bRetryG':GV.fail='';GV.err='';render();break;
    case 'bDelG':CFG.gkey='';CFG.gv={};GV.list={};GV.err='';GV.fail='';GV.last='';sv('bs.cfg',CFG);render();aud('Google-Schlüssel gelöscht.');break;
    case 'bPre':preloadAll();break;
    case 'bClrTTS':ttsClear().then(()=>{render();aud('Gespeicherte Stimmen gelöscht.')});break;
  }
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='fMsg'){sendMsg();return}
  if(!L)return;
  if(e.target.id==='fType')answerType($('#iType').value);
  if(e.target.id==='fSpeak'&&L.ans===null){const v=$('#iSpeak').value.trim();if(v){L.heard=v;evalSpeak()}}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&view==='lesson'&&L&&L.ans!==null&&e.target.tagName!=='BUTTON'&&$('#bNext')){e.preventDefault();next()}});
document.addEventListener('input',e=>{if(e.target.id==='iWSearch'){WF.q=e.target.value;applyWF();return}if(e.target.id==='taImp')IM.text=e.target.value;if(e.target.id==='taMsg'&&S&&S.chat)S.chat.draft=e.target.value});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.i!==undefined&&IM.res){IM.res[+t.dataset.i].on=t.checked}
  if(t.dataset&&t.dataset.wi!==undefined&&S.chat&&S.chat.review){S.chat.review.ws[+t.dataset.wi].on=t.checked}
  if(t.id==='fImp'&&t.files&&t.files[0]){const f=t.files[0];if(f.size>2e6){IM.err='Die Datei ist zu groß.';render();return}
    f.text().then(x=>{if(/html?$/i.test(f.name)||/<html/i.test(x))x=new DOMParser().parseFromString(x,'text/html').body.textContent||'';IM.text=x.slice(0,20000);IM.err='';render()}).catch(()=>{IM.err='Die Datei konnte nicht gelesen werden.';render()})}
  if(t.id==='fBackup'&&t.files&&t.files[0])importBackup(t.files[0]);
  if(t.id==='selV'){CFG.gv=CFG.gv||{};CFG.gv[P.code]=t.value;CFG.gtts=true;GV.last='';sv('bs.cfg',CFG);stopSay();render()}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden||!S)return;if(view==='lesson'&&L)saveS();else save()});

if(lang&&window.PACKS[lang])loadLang(lang);
render();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
