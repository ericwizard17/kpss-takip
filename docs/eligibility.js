'use strict';
// Pure local evaluation: never submits a profile, guesses an official minimum,
// or treats an eligibility estimate as a placement probability.
(function(root){
 const SCORE_TYPES={high:'P94',assoc:'P93'};
 const LABELS={high:'Ortaöğretim',assoc:'Önlisans'};
 const STATUSES={fit:'Girilen koşullarla uyumlu',review:'Ön incelemeye uygun',unknown:'Bilgi eksik',no:'Uyumsuz / süre doldu'};
 const RANK={fit:0,review:1,unknown:2,no:3};
 const normalize=x=>String(x??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ı/g,'i').trim();
 const score=x=>{const s=String(x??'').trim().replace(',','.');if(!/^\d{1,3}(?:\.\d{1,2})?$/.test(s))return null;const n=Number(s);return n>=0&&n<=100?n:null};
 const year=x=>/^20\d{2}$/.test(String(x??''))?Number(x):null;
 const isoDate=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(x??'')))return '';const d=new Date(x+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===x?x:''};
 const today=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const x=Object.fromEntries(p.map(v=>[v.type,v.value]));return `${x.year}-${x.month}-${x.day}`};
 const days=(deadline,now=today())=>isoDate(deadline)&&isoDate(now)?Math.round((Date.parse(deadline+'T00:00:00Z')-Date.parse(now+'T00:00:00Z'))/86400000):null;
 const levelOf=j=>Array.isArray(j.levels)?j.levels.filter(l=>l in SCORE_TYPES):j.level==='both'?['high','assoc']:j.level in SCORE_TYPES?[j.level]:[];
 const fmt=x=>Number(x).toLocaleString('tr-TR',{maximumFractionDigits:2});
 function category(j){if(j.category)return j.category;const n=normalize(j.title);if(/guvenlik|koruma/.test(n))return 'Güvenlik';if(/saglik|hemsire|ebe\b|paramedik/.test(n))return 'Sağlık';if(/tekniker|teknisyen|bilisim|makinist|muhendis/.test(n))return 'Teknik';if(/destek personel|hizmetli|temizlik|sofor|surekli isci/.test(n))return 'Destek hizmetleri';if(/buro|memur|idari|veri hazirlama/.test(n))return 'Büro / İdari';return 'Diğer';}
 function evaluate(job,profile={},options={}){
  const live=!!options.live,stale=!!options.stale;const checks=[];
  const put=(key,state,text)=>checks.push({key,state,text});
  const edu=profile.education in SCORE_TYPES?profile.education:null;
  const avail=levelOf(job),included=!!edu&&avail.includes(edu),n=edu?score(profile[edu==='high'?'highScore':'assocScore']):null;
  const pType=edu?SCORE_TYPES[edu]:'P93 / P94';
  const cutoff=score(job.min);const rule=live?'unknown':cutoff!==null?'min':['required','none'].includes(job.scoreRule)?job.scoreRule:'unknown';
  const deadline=days(job.deadline,options.today||today());
  if(stale)put('source','warn','Kaynak güncel doğrulanamadı; önceki kayıt kesin karar verdirmez.');
  if(deadline===null)put('deadline','warn','Son başvuru tarihi doğrulanmadı.');
  else if(deadline<0)put('deadline',stale?'warn':'fail',stale?'Önceki kayıtta süre dolmuş; güncel tarih kontrol edilmeli.':'Son başvuru tarihi geçti.');
  else if(deadline===0)put('deadline','warn','Bugün son gün; resmî kapanış saatini kontrol et.');
  else put('deadline','pass',`${deadline} gün kaldı.`);
  if(!edu)put('education','warn','Mezuniyet düzeyini profilinde seç.');
  else if(!avail.length)put('education','warn','İlanın eğitim düzeyi henüz doğrulanmadı.');
  else if(!included)put('education',live||stale?'warn':'fail',live?'İlanda kendi düzeyin için doğrulanmış işaret yok; diğer kadroları incele.':'Girilen ilan düzeyi profilindeki mezuniyetle uyuşmuyor.');
  else put('education','pass',`${LABELS[edu]} / ${pType} ${live?'işareti':'düzeyi'} eşleşiyor.`);
  if(rule==='none')put('score','pass','Kişisel kayıtta KPSS şartı olmadığı belirtilmiş.');
  else if(n===null)put('score','warn',`Profilde geçerli ${pType} puanı eksik.`);
  else if(rule==='min'&&included)put('score',n<cutoff?(stale?'warn':'fail'):'pass',`${pType} puanın ${fmt(n)}; asgari ${fmt(cutoff)} (${n<cutoff?'yetersiz':`+${fmt(n-cutoff)} puan fark`}).`);
  else if(rule==='required'&&included)put('score','pass',`${pType} puanın ${fmt(n)}; kayıtta ayrı asgari eşik olmadığı belirtilmiş.`);
  else {
   const hint=edu?score(job.minHints?.[edu]):null;
   if(hint!==null&&included)put('score','warn',`${pType} puanın ${fmt(n)}; kaynak metninde ${fmt(hint)} eşiği görülüyor (${n>=hint?'eşik karşılanıyor gibi':'eşik altında gibi'}). İlgili kadroyu doğrula.`);
   else put('score','warn',`${pType} puanın ${fmt(n)}; ilgili kadro için asgari puan bilinmiyor.`);
  }
  if(rule!=='none'){
   const requiredYear=year(job.scoreYear),ownYear=edu?year(profile[edu==='high'?'highYear':'assocYear']):null;
   if(requiredYear&&ownYear)put('year',requiredYear===ownYear?'pass':live||stale?'warn':'fail',requiredYear===ownYear?`KPSS yılı ${ownYear} eşleşiyor.`:`İlanda ${requiredYear}, profilinde ${ownYear} KPSS yılı var; geçerliliği kontrol et.`);
   else if(requiredYear)put('year','warn',`İlanda ${requiredYear} KPSS yılı belirtilmiş; profilindeki yılı gir.`);
   else if(live||!job.requirementsConfirmed)put('year','warn','Geçerli sınav yılı resmî ilandan doğrulanmalı.');
  }
  if(live)put('conditions','warn','Bölüm, nitelik kodu ve diğer özel koşullar resmî ilandan kontrol edilmeli.');
  else {
   const req=Array.isArray(job.requirements)?job.requirements:[],checked=new Set(job.checked||[]),failed=new Set(job.failed||[]);
   const done=req.filter((_,i)=>checked.has(i)&&!failed.has(i)).length,miss=req.filter((_,i)=>failed.has(i)).length;
   if(miss)put('conditions','fail',`${miss} özel koşulu karşılamadığını işaretledin.`);
   else if(job.requirementsConfirmed&&done===req.length)put('conditions','pass','Özel koşulları kontrol edip karşılandığını işaretledin.');
   else put('conditions','warn',`${done}/${req.length} koşul karşılanıyor olarak işaretlendi; tüm koşulları doğrula.`);
  }
  const fail=checks.some(c=>c.state==='fail'),warn=checks.some(c=>c.state==='warn');
  const plausible=!!edu&&included&&(n!==null||rule==='none');
  const status=fail?'no':!live&&!stale&&!warn&&plausible?'fit':plausible?'review':'unknown';
  const city=normalize(profile.cityPref),role=profile.rolePref||'',cityExact=!!city&&normalize(job.city)===city;
  const cityHint=!!city&&!cityExact&&normalize([job.city,job.title,job.org].join(' ')).includes(city);
  const roleMatch=!!role&&category(job)===role;
  const preferences=(cityExact?3:cityHint?1:0)+(roleMatch?2:0);
  const prefNotes=[cityExact?'Şehir tercihinle eşleşiyor.':cityHint?'Şehir adın başlık/kurumda geçiyor.':'',roleMatch?'Kadro tercihinle eşleşiyor.':''].filter(Boolean);
  return {status,label:STATUSES[status],checks,preferences,prefNotes,deadline,score:n,scoreType:pType};
 }
 function compare(a,b){return RANK[a.status]-RANK[b.status]||b.preferences-a.preferences||(a.deadline===null?Infinity:Math.max(a.deadline,0))-(b.deadline===null?Infinity:Math.max(b.deadline,0))||0;}
 root.KPSSFit={evaluate,compare,score,year,isoDate,today,days,category,levelOf,STATUSES};
})(typeof window!=='undefined'?window:globalThis);
