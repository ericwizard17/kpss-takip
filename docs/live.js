'use strict';
let liveData=null,liveBusy=false,liveLastRequest=0,liveLimit=12;
const sourceNames={osym:'ÖSYM',ilan:'İlan.gov.tr',kariyer:'Kariyer Kapısı'};
const stamp=d=>d?new Date(d).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'bilinmiyor';
const liveStore='kpss-live-last-v1';
try{const last=JSON.parse(localStorage.getItem(liveStore)||'null');if(last&&Array.isArray(last.items)&&Array.isArray(last.sources))liveData=last}catch{}
function liveAssessment(j,source){
 const tracked=state.jobs.filter(x=>x.url===j.url&&!x.demo);
 // A user can validate a specific position in their own tracker; do not apply one
 // position's answers to another. Stale or changed deadlines invalidate the signal.
 if(tracked.length===1&&tracked[0].requirementsConfirmed){
  const p=tracked[0],changed=!!j.deadline&&!!p.deadline&&j.deadline!==p.deadline;
  const result=window.KPSSFit.evaluate(p,state.profile,{stale:source?.status!=='ok'||changed});
  if(changed)result.checks.unshift({state:'warn',text:'Kaynak son tarihi değişti; kişisel kaydını resmî ilanla güncelle.'});
  return {...result,personal:true};
 }
 return window.KPSSFit.evaluate(j,state.profile,{live:true,stale:source?.status!=='ok'});
}
function guideMarkup(j){const names={high:'P94 kadro tablosu',assoc:'P93 kadro tablosu',general:'Genel kılavuz',qualifications:'Nitelik kodları'};return Object.entries(j.guideDocs||{}).filter(([k,u])=>names[k]&&/^https:\/\/dokuman\.osym\.gov\.tr\/web\/[^?#]+\.pdf(?:\?[^#]*)?$/i.test(u)).map(([k,u])=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(names[k])+'</a>').join('')}
function liveRender(){
 if(!liveData)return;
 const all=liveData.items,sourceMap=Object.fromEntries(liveData.sources.map(s=>[s.id,s]));
 const ok=liveData.sources.filter(s=>s.status==='ok').length;
 $('liveSummary').textContent=liveBusy?'Kaynaklar yeniden kontrol ediliyor…':ok===liveData.sources.length?'Son sorgu: '+stamp(liveData.fetchedAt)+' • '+all.length+' kaynak duyurusu':ok>0?'Bazı kaynaklar yenilendi. Erişilemeyen kaynaklarda önceki kayıtlar gösteriliyor. Son deneme: '+stamp(liveData.fetchedAt):'Kaynaklara canlı erişilemedi. Önceki veya başlangıç kayıtları gösteriliyor; güncel oldukları doğrulanmadı.';
 $('liveSummary').classList.toggle('error',ok!==liveData.sources.length&&!liveBusy);
 $('liveSources').innerHTML=liveData.sources.map(s=>'<span class="source-state '+(s.status==='ok'?'ok':'error')+'">'+esc(s.name)+' · '+(s.status==='ok'?'Kontrol: '+esc(stamp(s.updatedAt)):(s.previousAt||s.updatedAt?'Son doğrulanmış veri: '+esc(stamp(s.previousAt||s.updatedAt)):'Canlı veri alınamadı'))+'</span>').join('');
 const l=$('liveLevel').value,period=$('livePeriod').value,sourceFilter=$('liveSource').value,query=normalize($('liveSearch').value),fitFilter=$('liveFit').value||'all',order=$('liveSort').value||'match';
 const assessment=new Map(all.map(j=>[j.id,liveAssessment(j,sourceMap[j.source])]));
 const counts={fit:0,review:0,unknown:0,no:0};for(const j of all){if(!j.deadline||daysLeft(j.deadline)>=0)counts[assessment.get(j.id).status]++}for(const [k,id] of Object.entries({fit:'matchFit',review:'matchReview',unknown:'matchUnknown',no:'matchNo'}))$(id).textContent=counts[k];
 let items=all.filter(j=>(sourceFilter==='all'||j.source===sourceFilter)&&normalize([j.title,j.org,j.kind,sourceNames[j.source]].join(' ')).includes(query)&&(l==='all'||l==='unknown'&&!j.levels.length||j.levels.includes(l))&&(fitFilter==='all'||assessment.get(j.id).status===fitFilter)&&(period==='all'||period==='current'&&(!j.deadline||daysLeft(j.deadline)>=0)||period==='unknown'&&!j.deadline||period==='open'&&j.deadline&&daysLeft(j.deadline)>=0||period==='expired'&&j.deadline&&daysLeft(j.deadline)<0));
 items.sort((a,b)=>{const old=Number(a.source==='kariyer')-Number(b.source==='kariyer')||(b.publishedAt||'').localeCompare(a.publishedAt||'');return order==='deadline'?((a.deadline||'9999').localeCompare(b.deadline||'9999')||old):order==='newest'?((b.publishedAt||'').localeCompare(a.publishedAt||'')||old):window.KPSSFit.compare(assessment.get(a.id),assessment.get(b.id))||old});
 $('liveCount').textContent=items.length;let kariyerHeader=false; $('liveList').innerHTML=items.length?items.slice(0,liveLimit).map(j=>{
 const source=sourceMap[j.source],known=j.levels.map(l=>levels[l]).join(' / '),result=assessment.get(j.id);
 const isTracked=state.jobs.some(x=>x.url===j.url&&!x.demo);
 let timeLabel=j.deadline?dateText(j.deadline)+' · '+deadlineText(j):'Tarih doğrulanmadı';
 const isKariyer=j.source==='kariyer';let header='';
 if(isKariyer&&!kariyerHeader){kariyerHeader=true;header='<div class="kariyer-feed-head"><img src="https://kariyerkapisi.gov.tr/img/logo-kariyerkapisi.png" alt="Kariyer Kapısı" referrerpolicy="no-referrer" loading="lazy"><div><h3>Kamu İşe Alım İlanları</h3><p>Resmî RSS · Eğitim, KPSS ve son başvuru şartını ilan detayında kontrol et.</p></div></div>'}
 const title=isKariyer&&j.title.length>100?j.title.slice(0,97)+'…':j.title;
 const logo=isKariyer&&/^https:\/\/kariyerkapisi\.gov\.tr\/UPS\/[0-9a-f-]+\.(png|jpe?g|webp)$/i.test(j.logo||'')?'<img src="'+esc(j.logo)+'" alt="" referrerpolicy="no-referrer" loading="lazy">':'';
 const organization=isKariyer?'<div class="kariyer-org">'+logo+'<strong>'+esc(j.org)+'</strong></div>':'';
 const guides=guideMarkup(j);const brief=result.checks.find(c=>c.state==='fail')||result.checks.find(c=>c.key==='score')||result.checks.find(c=>c.state==='warn');
 return header+'<article class="live-card'+(isKariyer?' kariyer-card':'')+'"><div><p>'+esc(sourceNames[j.source]||'Resmî kaynak')+' · '+esc(j.kind)+'</p>'+organization+'<h3 title="'+esc(j.title)+'">'+esc(title)+'</h3>'+(isKariyer?'<p class="rss-deadline">Son Başvuru Tarihi: '+esc(j.deadline?dateText(j.deadline):'Resmî ilandan doğrula')+'</p>':'')+'<div class="job-tags"><span class="pill '+result.status+'">'+esc(result.label)+'</span>'+(result.personal?'<span class="pill local">Kişisel değerlendirme</span>':'')+(source?.status!=='ok'?'<span class="pill demo">Önceki kayıt</span>':'')+'<span class="pill '+(known?'':'unknown')+'">'+esc(known?known+' işareti':'Eğitim düzeyi belirsiz')+'</span>'+(!isKariyer?'<span class="pill">'+esc(timeLabel)+'</span>':'')+(isTracked?'<span class="pill local">Takip listende</span>':'')+'</div><p class="assessment-brief">'+esc(brief?.text||'Koşulları resmî ilandan doğrula.')+'</p><details class="live-assessment"><summary>Uygunluk ayrıntıları</summary>'+assessmentMarkup(result)+'</details>'+(guides?'<div class="guide-links">'+guides+'</div>':'')+'</div><div class="live-card-actions"><a href="'+esc(safeUrl(j.url))+'" target="_blank" rel="noopener noreferrer">Resmî ilanı aç</a><button class="view-btn" data-live-add="'+esc(j.id)+'">'+(isTracked?'İncele':'Takibe al')+'</button></div></article>'
 }).join(''):'<div class="empty"><b>Bu filtrede kaynak kaydı yok.</b><p>Başka bir filtre seçebilir veya doğrudan resmî kaynağı açabilirsin.</p></div>';
 $('liveMore').classList.toggle('hidden',items.length<=liveLimit);$('liveMore').textContent='Daha fazla ilan göster ('+Math.max(0,items.length-liveLimit)+' kaldı)';
}
async function liveRefresh(){
 if(liveBusy)return;
 liveBusy=true;liveLastRequest=Date.now();$('liveRefresh').disabled=true;$('liveRefresh').innerHTML='<span class="refresh-icon" aria-hidden="true">↻</span> Kontrol ediliyor…';
 $('liveSummary').textContent='Kaynaklar kontrol ediliyor… Bu işlem biraz sürebilir.';
 try{
 const config=window.KPSS_API;const response=await fetch(config?.endpoint||'/api/listings',{headers:config?{apikey:config.publishableKey}:{},cache:'no-store',signal:AbortSignal.timeout(90_000)});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();
 if(!Array.isArray(data.items)||!Array.isArray(data.sources))throw Error('Geçersiz yanıt');
 // If local previous result is newer than server's fallback, preserve that explicitly stale source.
 if(liveData)for(const source of data.sources.filter(s=>s.status==='error')){
  const old=liveData.sources.find(x=>x.id===source.id),prior=old?.updatedAt||old?.previousAt;
  if(prior&&(!source.previousAt||new Date(prior)>new Date(source.previousAt))){
   data.items=data.items.filter(x=>x.source!==source.id).concat(liveData.items.filter(x=>x.source===source.id));source.previousAt=prior;
  }
 }
 liveData=data;try{localStorage.setItem(liveStore,JSON.stringify(data))}catch{}
 }catch{
 if(liveData){liveData.sources=liveData.sources.map(s=>({...s,status:'error',previousAt:s.updatedAt||s.previousAt}));}
 else{$('liveSummary').textContent='Canlı akış sunucusuna bağlanılamadı. Bağlantını kontrol edip Yenile düğmesini kullan.';$('liveList').innerHTML='<div class="empty"><b>Kaynaklara erişilemedi.</b><p>Bağlantını kontrol edip Yenile düğmesini kullanabilirsin.</p></div>';}
 }finally{liveBusy=false;$('liveRefresh').disabled=false;$('liveRefresh').innerHTML='<span class="refresh-icon" aria-hidden="true">↻</span> Yenile';liveRender()}
}
$('liveRefresh').onclick=liveRefresh;
function liveFilter(){liveLimit=12;liveRender()}
$('liveLevel').onchange=liveFilter;$('livePeriod').onchange=liveFilter;$('liveSource').onchange=liveFilter;$('liveFit').onchange=liveFilter;$('liveSort').onchange=liveFilter;$('liveSearch').oninput=liveFilter;
$('liveMore').onclick=()=>{liveLimit+=12;liveRender()};
$('liveList').addEventListener('click',e=>{
 const b=e.target.closest('[data-live-add]');if(!b||!liveData)return;
 const j=liveData.items.find(x=>x.id===b.dataset.liveAdd);if(!j)return;
 const old=state.jobs.find(x=>x.url===j.url&&!x.demo&&x.level===(j.levels.length===1?j.levels[0]:state.profile.education))||state.jobs.find(x=>x.url===j.url&&!x.demo);
 if(old){openEditor(old.id);toast('İlan zaten takipte. Bilgilerini doğrulayıp düzenleyebilirsin.');return}
 openEditor();const f=$('editForm').elements;
 f.title.value=j.title;f.org.value=j.org;f.url.value=j.url;
 f.level.value='unknown';f.category.value=window.KPSSFit.category(j);f.deadline.value=j.deadline||'';f.min.value='';f.scoreRule.value='unknown';
 f.requirements.value='Resmî kılavuzdaki eğitim düzeyi ve bölüm şartını kontrol et\nKPSS puan türünü ve asgari puanı kontrol et\nÖzel şartlar ve başvuru tarihini doğrula';
 f.notes.value='Kaynak akışından eklendi. İlgili kadronun düzeyini, KPSS şartını ve tarihi resmî ilandan doğrula.'+(j.levels.length?' Kaynakta eğitim işareti: '+j.levels.map(l=>levels[l]).join(' / ')+'.':'')+(Object.keys(j.minHints||{}).length?' Metinde görülen eşikler (kadro bazında doğrulanmadı): '+Object.entries(j.minHints).map(([k,v])=>levels[k]+' '+fmt(v)).join(', ')+'.':'');
});
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async(e)=>{
 const file=e.target.files[0];if(!file)return;
 try{
 const v=JSON.parse(await file.text());if(!v||!v.profile||!Array.isArray(v.jobs)||v.jobs.length>2500)throw Error('Geçersiz dosya');
 const p=normalizeProfile(v.profile);if(!['','high','assoc'].includes(p.education))throw Error('Geçersiz eğitim düzeyi');if(p.rolePref&&!categories.includes(p.rolePref))p.rolePref='';
 const jobs=v.jobs.map(j=>{if(!j||typeof j.id!=='string'||typeof j.title!=='string'||typeof j.org!=='string'||!['high','assoc','both','unknown'].includes(j.level)||!Array.isArray(j.requirements)||!j.requirements.every(r=>typeof r==='string')||!Array.isArray(j.checked))throw Error('Geçersiz ilan');
 const valid=i=>Number.isInteger(i)&&i>=0&&i<j.requirements.length;return normalizeJob({id:j.id,title:j.title,org:j.org,level:j.level,category:categories.includes(j.category)?j.category:'Diğer',city:String(j.city??''),min:score(j.min),scoreRule:j.scoreRule,scoreYear:j.scoreYear,qualification:j.qualification,deadline:window.KPSSFit.isoDate(j.deadline),url:safeUrl(j.url),notes:String(j.notes??''),requirements:j.requirements,checked:j.checked.filter(valid),failed:(Array.isArray(j.failed)?j.failed:[]).filter(valid),requirementsConfirmed:j.requirementsConfirmed===true,demo:!!j.demo,saved:!!j.saved,status:statuses.includes(j.status)?j.status:'Takipte',updated:Number(j.updated)||0})});
 if(!confirm('İçe aktarma mevcut kişisel takip kayıtlarını ve tercihleri değiştirir. Devam edilsin mi?'))return;
 state={profile:p,jobs};for(const k of Object.keys(p))$(k).value=p[k];profileMessage();saveAndRender();liveRender();toast('Verilerin içe aktarıldı.');
 }catch{toast('Dosya geçersiz veya okunamadı.')}finally{e.target.value=''}
};
if(liveData)liveRender();liveRefresh();setInterval(()=>{if(!document.hidden)liveRefresh()},5*60*1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-liveLastRequest>120_000)liveRefresh()});
