'use strict';
const $=id=>document.getElementById(id), key='kpss-takip-v1';
const categories=['Güvenlik','Büro / İdari','Teknik','Destek hizmetleri','Sağlık','Diğer'];
const levels={high:'Ortaöğretim',assoc:'Önlisans'};
const statuses=['Takipte','Hazırlanıyor','Başvuruldu','Sonuçlandı'];
const seed=[
 {id:'demo1',title:'Koruma ve güvenlik görevlisi',org:'Örnek kamu kurumu',level:'high',category:'Güvenlik',city:'Konya',min:60,requirements:['İlanda istenen mezuniyet düzeyi','İlanda belirtilen güvenlik kimlik kartı şartı','Diğer özel koşulların kontrolü']},
 {id:'demo2',title:'Destek personeli',org:'Örnek kamu kurumu',level:'high',category:'Destek hizmetleri',city:'Ankara',min:70,requirements:['İlanda belirtilen mezuniyet şartı','İlanda belirtilen görev ve çalışma şartları']},
 {id:'demo3',title:'Büro personeli',org:'Örnek kamu kurumu',level:'assoc',category:'Büro / İdari',city:'Konya',min:65,requirements:['İlanda istenen önlisans programı','İlanda belirtilen belge veya sertifikalar']},
 {id:'demo4',title:'Tekniker / bilgisayar destek',org:'Örnek kamu kurumu',level:'assoc',category:'Teknik',city:'İstanbul',min:70,requirements:['İlanda belirtilen önlisans programından mezuniyet','İlana özgü nitelik kodları ve belgeler']}
].map(x=>({...x,demo:true,deadline:'',url:'',notes:'Bu bir örnektir. Puan eşiği temsili, kurum ve tarih gerçek ilan bilgisi değildir.',checked:[],saved:false,status:'Takipte',updated:0}));
let state={profile:{highScore:'',assocScore:'',education:'',cityPref:''},jobs:seed};
try{const raw=localStorage.getItem(key);if(raw){const v=JSON.parse(raw);if(v.profile&&Array.isArray(v.jobs))state=v}}catch{}
let view='live',level='all',editing=null,detailId=null;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s??'').toLocaleLowerCase('tr-TR').trim();
const score=x=>{if(!String(x??'').trim())return null;const str=String(x).trim().replace(',','.');if(!/^\d{1,3}(\.\d{1,2})?$/.test(str))return null;const n=Number(str);return n>=0&&n<=100?n:null};
const fmt=n=>n===null||n===''||n===undefined?'Belirtilmemiş':Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()};
const daysLeft=date=>{if(!date)return null;const [y,m,d]=date.split('-').map(Number);const now=new Date(today());return Math.round((Date.UTC(y,m-1,d)-Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/86400000)};
const dateText=date=>date?date.split('-').reverse().join('.'):'Tarih girilmedi';
const deadlineText=j=>{const d=daysLeft(j.deadline);return d===null?'Tarih girilmedi':d<0?'Süre doldu':d===0?'Bugün son gün':d===1?'Yarın son gün':d+' gün kaldı'};
const safeUrl=s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}};
function fit(j){const p=state.profile;const n=score(p[j.level==='high'?'highScore':'assocScore']);if(daysLeft(j.deadline)!==null&&daysLeft(j.deadline)<0)return ['no','Süre doldu'];if(p.education&&p.education!==j.level)return ['no','Düzey uyuşmuyor'];if(n!==null&&j.min!==null&&j.min!==''&&j.min!==undefined&&n<Number(j.min))return ['no','Puan yetersiz'];if(!p.education||n===null||j.min===null||j.min===''||j.min===undefined)return ['unknown','Bilgi eksik'];return ['fit','Puan / düzey uyumlu']}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.remove('show'),2400)}
function persist(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{toast('Tarayıcı depolamasına erişilemiyor. Kayıt yalnızca bu oturumda tutuluyor.');return false}}
function saveAndRender(){persist();render()}
function profileMessage(){let invalid=['highScore','assocScore'].some(k=>String(state.profile[k]).trim()&&score(state.profile[k])===null);$('scoreMessage').textContent=invalid?'Puan 0–100 arasında, en fazla iki ondalık basamaklı olmalı.':'Uygunluk, girilen puan ve eğitim düzeyine dayalı ön değerlendirmedir; atama garantisi değildir.';$('scoreMessage').style.color=invalid?'var(--red)':''}
for(const k of Object.keys(state.profile)){if(!$(k))continue;$(k).value=state.profile[k];$(k).addEventListener('input',()=>{state.profile[k]=$(k).value;profileMessage();saveAndRender()})}
for(const c of categories){$('category').add(new Option(c,c));$('editForm').elements.category.add(new Option(c,c))}
for(const e of document.querySelectorAll('.nav'))e.addEventListener('click',()=>{view=e.dataset.view;render();window.scrollTo({top:0,behavior:'smooth'})});
for(const e of document.querySelectorAll('.tab'))e.addEventListener('click',()=>{level=e.dataset.level;render()});
for(const k of ['search','category','fit','statusFilter','sort'])$(k).addEventListener('input',render);
function render(){
 const jobs=state.jobs,real=jobs.filter(j=>!j.demo);
 $('total').textContent=$('trackedCount').textContent=real.length;
 $('eligible').textContent=real.filter(j=>fit(j)[0]==='fit').length;
 $('soon').textContent=real.filter(j=>{const d=daysLeft(j.deadline);return d!==null&&d>=0&&d<=7}).length;
 $('savedStat').textContent=real.filter(j=>j.saved).length;
 $('savedCount').textContent=jobs.filter(j=>j.saved).length;
 document.querySelectorAll('.nav').forEach(e=>{const active=e.dataset.view===view;e.classList.toggle('active',active);if(active)e.setAttribute('aria-current','page');else e.removeAttribute('aria-current')});
 document.querySelectorAll('.tab').forEach(e=>{const active=e.dataset.level===level;e.classList.toggle('active',active);e.setAttribute('aria-pressed',String(active))});
 const pages={live:['Güncel ilanlar','Resmî kaynakları kontrol et, fırsatları incele ve uygun ilanları takibine ekle.'],all:['Takip panom','Kişisel ilanlarını, puan uyumunu ve şart kontrol listeni yönet.'],saved:['Kaydedilenler','Daha sonra incelemek istediğin ilanlar bir arada.'],applied:['Başvurularım','Hazırlık, başvuru ve sonuç durumlarını takip et.'],types:['Kadro rehberi','İlgilendiğin kadro türlerini incele ve ilgili kişisel ilanlarını filtrele.']};
 $('pageTitle').textContent=$('breadcrumb').textContent=pages[view][0];$('pageSubtitle').textContent=pages[view][1];
 $('personalTitle').textContent=pages[view][0];
 const personal=['all','saved','applied'].includes(view);
 $('liveBoard').classList.toggle('hidden',view!=='live');
 $('board').classList.toggle('hidden',!personal);$('typePanel').classList.toggle('hidden',view!=='types');
 $('profilePanel').classList.toggle('hidden',!['live','all'].includes(view));
 $('statsPanel').classList.toggle('hidden',!['live','all'].includes(view));
 if(typeof liveRender==='function')liveRender();
 if(view==='live')return;
 if(view==='types'){renderTypes();return}
 let filtered=jobs.filter(j=>{
 if(view==='saved'&&!j.saved)return false;
 if(view==='applied'&&!['Hazırlanıyor','Başvuruldu','Sonuçlandı'].includes(j.status))return false;
 if(level!=='all'&&j.level!==level)return false;
 if($('category').value&&j.category!==$('category').value)return false;
 if($('fit').value&&fit(j)[0]!==$('fit').value)return false;
 if($('statusFilter').value&&j.status!==$('statusFilter').value)return false;
 if(!normalize([j.title,j.org,j.city,j.category].join(' ')).includes(normalize($('search').value)))return false;
 if(state.profile.cityPref.trim()&&!normalize(j.city).includes(normalize(state.profile.cityPref)))return false;
 return true
 });
 const order=$('sort').value;filtered.sort((a,b)=>order==='newest'?b.updated-a.updated:order==='score'?(a.min??Infinity)-(b.min??Infinity):((a.deadline||'9999').localeCompare(b.deadline||'9999')));
 $('personalCount').textContent=filtered.length;$('demoNotice').classList.toggle('hidden',!filtered.some(j=>j.demo));
 $('countText').textContent=filtered.length+' kayıt gösteriliyor'+(state.profile.cityPref.trim()?' • Şehir tercihi uygulanıyor':'');
 $('list').innerHTML=filtered.length?filtered.map(j=>{const [cls,label]=fit(j),done=j.requirements.filter((_,i)=>j.checked.includes(i)).length;return '<article class="job"><div class="job-main"><span class="job-icon">'+({Güvenlik:'◈','Büro / İdari':'▤',Teknik:'⚙','Destek hizmetleri':'▦',Sağlık:'✚'}[j.category]||'▣')+'</span><div><h3>'+esc(j.title)+'</h3><p>'+esc(j.org)+' · '+esc(j.city||'Şehir belirtilmedi')+' · '+levels[j.level]+'</p><div class="job-tags">'+(j.demo?'<span class="pill demo">Örnek</span>':'')+'<span class="pill '+cls+'">'+label+'</span><span class="pill">Asgari: '+fmt(j.min)+'</span><span class="pill">'+esc(j.status)+'</span></div></div></div><div class="job-actions"><small>'+esc(deadlineText(j))+(j.deadline?' · '+dateText(j.deadline):'')+' · Şartlar '+done+'/'+j.requirements.length+'</small><div class="job-buttons"><button class="heart '+(j.saved?'on':'')+'" data-save="'+esc(j.id)+'" aria-label="'+(j.saved?'Kaydetmeyi kaldır':'İlanı kaydet')+'" aria-pressed="'+j.saved+'">'+(j.saved?'♥':'♡')+'</button><button class="view-btn" data-detail="'+esc(j.id)+'">İlan detayı</button></div></div></article>'}).join(''):'<div class="empty"><b>Bu filtrelerle eşleşen ilan yok.</b><p>Filtreleri değiştirebilir veya yeni bir ilan ekleyebilirsin.</p><button class="secondary" id="clearFilters">Filtreleri temizle</button></div>';
}
$('list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.save){const j=state.jobs.find(x=>x.id===b.dataset.save);j.saved=!j.saved;saveAndRender();toast(j.saved?'İlan kaydedildi.':'İlan kayıtlardan çıkarıldı.')}else if(b.dataset.detail)openDetail(b.dataset.detail);else if(b.id==='clearFilters'){level='all';for(const k of ['search','category','fit','statusFilter'])$(k).value='';state.profile.cityPref='';$('cityPref').value='';saveAndRender()}});
function renderTypes(){const descriptions={'Güvenlik':'Koruma ve güvenlik görevlisi; geçerli kimlik kartı ve ilandaki özel koşullar kontrol edilir.','Büro / İdari':'Büro personeli, memur ve veri hazırlama gibi kadrolar; mezuniyet ve nitelik kodlarına dikkat edilir.','Teknik':'Tekniker, teknisyen ve bilgisayar destek gibi kadrolar; bölüm şartı belirleyici olabilir.','Destek hizmetleri':'Destek personeli ve hizmetli gibi kadrolar; çalışma koşulları ve görev tanımı incelenir.','Sağlık':'Sağlık alanındaki kadrolar; ilgili program ve mesleki belgeler ilanda belirtilir.','Diğer':'Kurumlara özgü farklı kadrolar; özel şartlar ayrı değerlendirilir.'};$('typesList').innerHTML=categories.map(c=>'<article class="type-card"><h3>'+esc(c)+'</h3><p>'+esc(descriptions[c])+'</p><button class="secondary" data-type="'+esc(c)+'">İlanları göster</button></article>').join('')}
$('typesList').addEventListener('click',e=>{const b=e.target.closest('button[data-type]');if(b){view='all';level='all';$('category').value=b.dataset.type;render()}});
function openEditor(id=null){editing=id;const f=$('editForm');f.reset();$('editTitle').textContent=id?'İlanı düzenle':'Yeni ilan ekle';if(id){const j=state.jobs.find(x=>x.id===id);for(const k of ['title','org','level','category','city','min','deadline','status','url','notes'])f.elements[k].value=j[k]??'';f.elements.requirements.value=j.requirements.join('\n');f.elements.demo.checked=j.demo}else{if(level!=='all')f.elements.level.value=level;else if(state.profile.education)f.elements.level.value=state.profile.education;if($('category').value)f.elements.category.value=$('category').value}
 if($('details').open)$('details').close();$('editor').showModal()}
$('addBtn').onclick=()=>openEditor();document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('editForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target,old=state.jobs.find(x=>x.id===editing),d=Object.fromEntries(new FormData(f));if(!d.title.trim()||!d.org.trim()){toast('Kadro ve kurum adı boş olamaz.');return}if(d.url&&!safeUrl(d.url)){toast('Geçerli bir http veya https bağlantısı gir.');return}const requirements=d.requirements.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);const j={...d,id:editing||crypto.randomUUID(),title:d.title.trim(),org:d.org.trim(),city:d.city.trim(),min:d.min===''?null:Number(d.min),demo:f.elements.demo.checked,requirements,checked:requirements.reduce((a,r,i)=>{if(old&&old.requirements.some((v,k)=>v===r&&old.checked.includes(k)))a.push(i);return a},[]),saved:old?.saved||false,updated:Date.now()};if(old)state.jobs=state.jobs.map(x=>x.id===editing?j:x);else state.jobs.unshift(j);$('editor').close();if(persist())toast(old?'İlan güncellendi.':'Yeni ilan eklendi.');render();openDetail(j.id)});
function openDetail(id){detailId=id;renderDetail();if(!$('details').open)$('details').showModal()}
function renderDetail(){const j=state.jobs.find(x=>x.id===detailId);if(!j)return;const [cls,label]=fit(j),count=j.requirements.filter((_,i)=>j.checked.includes(i)).length,percent=j.requirements.length?count/j.requirements.length*100:0;const url=safeUrl(j.url);$('detailBody').innerHTML='<div class="dialog-head"><div><h2>'+esc(j.title)+'</h2><p>'+esc(j.org)+'</p></div><button class="close" data-command="close" aria-label="Kapat">×</button></div><div class="job-tags" style="margin-bottom:14px"><span class="pill '+cls+'">'+label+'</span>'+(j.demo?'<span class="pill demo">Örnek / gerçek ilan değil</span>':'')+'</div><div class="detail-grid"><div><small>Eğitim düzeyi</small><b>'+levels[j.level]+'</b></div><div><small>Asgari KPSS</small><b>'+fmt(j.min)+'</b></div><div><small>Şehir</small><b>'+esc(j.city||'Belirtilmemiş')+'</b></div><div><small>Son başvuru</small><b>'+dateText(j.deadline)+'</b><p>'+deadlineText(j)+'</p></div></div><div class="detail-section"><label>Başvuru durumu<select id="detailStatus">'+statuses.map(s=>'<option '+(s===j.status?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div><div class="detail-section"><h3>Başvuru şartları</h3><p>'+count+' / '+j.requirements.length+' şart işaretlendi. Kendi kontrol listendir; resmî uygunluk onayı değildir.</p><div class="progress"><div style="width:'+percent+'%"></div></div>'+(j.requirements.length?j.requirements.map((r,i)=>'<label class="requirement"><input type="checkbox" data-req="'+i+'" '+(j.checked.includes(i)?'checked':'')+'><span>'+esc(r)+'</span></label>').join(''):'<p>Şart eklenmemiş. İlanı düzenleyerek ekleyebilirsin.</p>')+'</div><div class="detail-section"><h3>Kaynak ve notlar</h3>'+(url?'<a class="source-link" href="'+esc(url)+'" target="_blank" rel="noopener">Resmî ilan bağlantısını aç</a>':'<p>Kaynak bağlantısı eklenmemiş.</p>')+'<p class="detail-notes">'+esc(j.notes||'Not yok.')+'</p><p>Son güncelleme: '+(j.updated?new Date(j.updated).toLocaleString('tr-TR'):'Başlangıç örneği')+'</p></div><div class="dialog-actions"><button class="secondary danger" data-command="delete">Sil</button><button class="secondary" data-command="save">'+(j.saved?'♥ Kaydedildi':'♡ Kaydet')+'</button><button class="primary" data-command="edit">İlanı düzenle</button></div>'}
$('detailBody').addEventListener('change',e=>{const j=state.jobs.find(x=>x.id===detailId);if(!j)return;if(e.target.id==='detailStatus')j.status=e.target.value;else if(e.target.dataset.req!==undefined){const i=Number(e.target.dataset.req);j.checked=e.target.checked?[...new Set([...j.checked,i])]:j.checked.filter(k=>k!==i)}else return;j.updated=Date.now();persist();render();renderDetail()});
$('detailBody').addEventListener('click',e=>{const b=e.target.closest('[data-command]');if(!b)return;const j=state.jobs.find(x=>x.id===detailId);if(b.dataset.command==='close')$('details').close();if(b.dataset.command==='edit')openEditor(detailId);if(b.dataset.command==='save'){j.saved=!j.saved;saveAndRender();renderDetail()}if(b.dataset.command==='delete'&&confirm('Bu ilan ve ilerlemesi silinsin mi?')){state.jobs=state.jobs.filter(x=>x.id!==detailId);$('details').close();saveAndRender();toast('İlan silindi.')}});
$('exportBtn').onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='kpss-takip-veriler.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Veriler dışa aktarıldı.')};
profileMessage();render();
