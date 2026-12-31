const SOURCES = [
 {id:'osym',name:'ÖSYM',url:'https://www.osym.gov.tr/SinavGrubu/Menu/335'},
 {id:'ilan',name:'İlan.gov.tr',url:'https://www.ilan.gov.tr/ilan/kategori/44/kamu-personel-alim-ve-sinavlari?currentPage=1'},
 {id:'kariyer',name:'Kariyer Kapısı',url:'https://kariyerkapisi.gov.tr/RSS'}
];
const SNAPSHOT = {
 fetchedAt:'2026-12-31T23:43:04+03:00',snapshot:true,
 items:[
 {id:'osym-2026-3',source:'osym',title:'KPSS-2026/3 Sağlık Bakanlığı sözleşmeli personel yerleştirmesi',url:'https://www.osym.gov.tr/kpss-20263-saglik-bakanliginin-sozlesmeli-personel-pozisyonlarina-yerlestirme-yapmak-icin-adaylardan-tercih-alinmasi-20261230092040714',org:'Sağlık Bakanlığı / ÖSYM',levels:['high','assoc'],deadline:'2027-01-07',kind:'Merkezî yerleştirme',kpssMentioned:true},
 {id:'ilan-2344810',source:'ilan',title:'Malatya Turgut Özal Üniversitesi sözleşmeli personel alımı',url:'https://www.ilan.gov.tr/ilan/2344810/kamu-akademik-personel-kamu-personel-alim-ve-sinavlari-malatya-turgut-ozal-universitesi-rektorlugu-sozlesmeli-personel-alim-ilani',org:'Malatya Turgut Özal Üniversitesi',levels:['assoc'],deadline:'2027-01-13',kind:'Kurum ilanı',kpssMentioned:true}
 ],sources:SOURCES.map(s=>({...s,status:'snapshot'}))
};
const decode = s=>String(s??'').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,x)=>{const n=x[0].toLowerCase()==='x'?parseInt(x.slice(1),16):Number(x);return Number.isInteger(n)&&n<=0x10ffff?String.fromCodePoint(n):''}).replace(/&(amp|quot|apos|lt|gt|nbsp|ndash|mdash|ouml|Ouml|uuml|Uuml|ccedil|Ccedil|iacute|Iacute|scedil|Scedil|gbreve|Gbreve);/g,(_,x)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',ndash:'–',mdash:'—',ouml:'ö',Ouml:'Ö',uuml:'ü',Uuml:'Ü',ccedil:'ç',Ccedil:'Ç',iacute:'ı',Iacute:'İ',scedil:'ş',Scedil:'Ş',gbreve:'ğ',Gbreve:'Ğ'})[x]||' ');
const text = html=>decode(String(html).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
const norm = t=>t.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ı/g,'i');
function allowedUrl(input,source) {
 try {const u=new URL(input,source.url);if(u.protocol!=='https:')return null;
 const hosts=source.id==='osym'?['www.osym.gov.tr','osym.gov.tr']:source.id==='ilan'?['www.ilan.gov.tr','ilan.gov.tr']:source.id==='kariyer'?['kariyerkapisi.gov.tr']:[];if(!hosts.includes(u.hostname)||u.username||u.password||u.port)return null;
 u.hash='';return u.href;
 } catch { return null; }
}
function anchorList(html,source){
 const found=new Map();
 for(const m of html.matchAll(/<a\b([^>]*?)>([\s\S]*?)<\/a\s*>/gi)){
  const h=m[1].match(/\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
  if(!h)continue;const url=allowedUrl(decode(h[1]||h[2]||h[3]),source);if(!url)continue;const path=new URL(url).pathname;let title=text(m[2]);const titleAttr=m[1].match(/(?:^|\s)title\s*=\s*(?:"([^"]+)"|'([^']+)')/i);if(source.id==="osym"&&titleAttr&&(titleAttr[1]||titleAttr[2]))title=decode(titleAttr[1]||titleAttr[2]).trim();if(title.length<12||title.length>350)continue;
  const n=norm(title);
  if(source.id==='osym'){
   if(!/kpss/.test(n)||!/(tercih alinmasi|adaylardan tercih|tercih basvuru|yerlestirme.*basvuru)/.test(n)||/sonuclari|sonuclarina|kilavuzu ve tablolar/.test(n))continue;
   if(!/kpss/i.test(path))continue;
  }else{
   if(!/^\/ilan\/\d+(?:\/|$)/.test(path))continue;
   if(!/(personel|memur|zabita|itfaiye|is[cç]i|tekniker|guvenlik)/.test(n))continue;
  }
  const lookup=source.id==='osym'?norm(title):url;if(!found.has(lookup))found.set(lookup,{url,title});
 }
 return [...found.values()].slice(0,source.id==='osym'?4:12);
}
function dateISO(y,m,d){y=Number(y);m=Number(m);d=Number(d);const x=new Date(Date.UTC(y,m-1,d));return y>=2025&&y<=2100&&x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===d?`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`:null}
const months={ocak:1,subat:2,mart:3,nisan:4,mayis:5,haziran:6,temmuz:7,agustos:8,eylul:9,ekim:10,kasim:11,aralik:12};
function explicitDeadline(t){
 const n=norm(t);
 // Kesin bitiş fiiliyle belirtilen tek tarih; belirsiz metinlerde boş bırak.
 const matches=[];
 for(const m of n.matchAll(/(\d{1,2})[./](\d{1,2})[./](20\d{2})(?:\s+(?:tarihinde|tarihi|tarihine))?\s*(?:saat\s*\d{1,2}[.:]\d{2}\s*)?(?:['’]?da|['’]?de|['’]?te|['’]?ta)?\s*(?:sona erecektir|bitecektir|son bulacaktir|kadar)/g)){const d=dateISO(m[3],m[2],m[1]);if(d)matches.push(d)}
 for(const m of n.matchAll(/(\d{1,2})\s+(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)\s+(20\d{2})(?:\s+(?:tarihinde|tarihi|tarihine))?\s*(?:saat\s*\d{1,2}[.:]\d{2}\s*)?(?:['’]?da|['’]?de|['’]?te|['’]?ta)?\s*(?:sona erecektir|bitecektir|son bulacaktir|kadar)/g)){const d=dateISO(m[3],months[m[2]],m[1]);if(d)matches.push(d)}
 // İlan metninde açık başvuru/tercih aralığı ve hemen ardından "tarihleri arasında".
 for(const m of n.matchAll(/\b(?:basvurular|basvuru|tercihler|tercih)[^.!?]{0,100}?(\d{1,2})[./](\d{1,2})[./](20\d{2})\s*[-–—]\s*(\d{1,2})[./](\d{1,2})[./](20\d{2})\s+tarihleri\s+arasinda/g)){const d=dateISO(m[6],m[5],m[4]);if(d)matches.push(d)}
 const unique=[...new Set(matches)];return unique.length===1?unique[0]:'';
}
// A quoted score threshold can belong to another position in a multi-role notice.
// Store only a single unambiguous numeric mention per score type, as a hint.
function scoreHints(t){
 const n=norm(t),out={};
 for(const [level,type] of [['high','94'],['assoc','93']]){
  const re=new RegExp(`\\b(?:kpss\\s*p|p)\\s*${type}\\s*(?:puan\\s*turu(?:nden|nde)?|puanindan|puani)?\\s*(?:['’]?ten|['’]?dan)?\\s*(?:en az|asgari)\\s*(\\d{1,3}(?:[,.]\\d{1,2})?)\\s*puan`,'g');
  const hits=[...new Set([...n.matchAll(re)].map(m=>Number(m[1].replace(',','.'))).filter(x=>x>=0&&x<=100))];
  if(hits.length===1)out[level]=hits[0];
 }
 return out;
}
function officialGuideDocs(html,base){
 const docs={};
 for(const m of html.matchAll(/<a\b([^>]*?)>([\s\S]*?)<\/a\s*>/gi)){
  const h=m[1].match(/\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);if(!h)continue;
  let u;try{u=new URL(decode(h[1]||h[2]||h[3]),base)}catch{continue}
  if(u.protocol!=='https:'||u.hostname!=='dokuman.osym.gov.tr'||u.username||u.password||u.port||!/^\/web\/[^?#]+\.pdf$/i.test(u.pathname))continue;
  const label=norm(text(m[2]));let key='';
  if(/tablo\s*[-–]?\s*1\b/.test(label)&&/ortaogretim/.test(label))key='high';
  else if(/tablo\s*[-–]?\s*2\b/.test(label)&&/on\s*lisans/.test(label))key='assoc';
  else if(/genel bilgiler/.test(label))key='general';
  else if(/aranan nitelikler|nitelik kodlari/.test(label))key='qualifications';
  if(key&&!docs[key])docs[key]=u.href;
 }
 return docs;
}
function makeItem(row,source,html='',guideHtml=''){
 const t=text(html),n=norm(row.title+' '+t+' '+text(guideHtml));const levels=[];
 if(/\bp\s*94\b|\bkpssp\s*94\b|ortaogretim\s+mezun|ortaogretim\s+duzey/.test(n))levels.push('high');
 if(/\bp\s*93\b|\bkpssp\s*93\b|on\s*lisans\s+mezun|on\s*lisans\s+duzey/.test(n))levels.push('assoc');
 const isKPSS=/\bkpss\b|\bkpssp\s*9[34]\b|\bp\s*9[34]\b/.test(n);

 const guideDocs=source.id==='osym'?officialGuideDocs(guideHtml+' '+html,row.url):{};
 for(const l of ['high','assoc'])if(guideDocs[l]&&!levels.includes(l))levels.push(l);
 let id=source.id==='ilan'?'ilan-'+new URL(row.url).pathname.split('/')[2]:row.url;
 return {id,title:row.title,source:source.id,url:row.url,org:source.id==='osym'?'ÖSYM':'İlan.gov.tr — kurum ilanı',levels,deadline:html?explicitDeadline(t):'',kind:source.id==='osym'?'Merkezî yerleştirme':'Kurum ilanı',detailChecked:html.length>0,kpssMentioned:isKPSS,guideDocs,minHints:scoreHints(t)};
}
async function fetchHtml(url,source,fetcher=fetch) {
 let next=allowedUrl(url,source);if(!next)throw Error('Kaynak alan adı desteklenmiyor');
 const signal=AbortSignal.timeout(10000);
 for(let step=0;step<3;step++){
  const res=await fetcher(next,{headers:{accept:source.id==='kariyer'?'application/rss+xml,application/xml,text/xml':'text/html,application/xhtml+xml','accept-language':'tr-TR,tr;q=0.9'},redirect:'manual',signal});
  if(res.status>=300&&res.status<400){
   const loc=res.headers.get('location');next=loc?allowedUrl(new URL(loc,next).href,source):null;
   if(!next)throw Error('Desteklenmeyen yönlendirme');continue;
  }
  if(!res.ok)throw Error('HTTP '+res.status);
  const h=await res.text();if(h.length>5_000_000)throw Error('Kaynak yanıtı çok büyük');return h;
 }
 throw Error('Çok fazla yönlendirme');
}
// Official RSS is explicitly offered for publishing public listings. Use its fields,
// not the authenticated application endpoints; publication date is NOT a deadline.
function rssField(xml,name){
 const raw=xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}\\s*>`,'i'))?.[1]||'';
 return text(raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1'));
}
function kariyerLogo(url,source){
 const safe=allowedUrl(url,source);if(!safe)return '';
 const p=new URL(safe);return /^\/ups\/[0-9a-f-]+\.(?:png|jpg|jpeg|webp)$/i.test(p.pathname)&&!p.search?safe:'';
}
function kariyerRss(xml,source=SOURCES[2]){
 if(!/<rss\b/i.test(xml)||!/<channel\b/i.test(xml)||!/<\/rss\s*>/i.test(xml))throw Error('RSS biçimi doğrulanamadı');
 const matches=[...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item\s*>/gi)];
 if(/<item\b/i.test(xml)&&!matches.length)throw Error('RSS kayıtları eksik');
 const found=new Map();let valid=0;
 for(const [,block] of matches){
  const fullTitle=rssField(block,'title'),category=rssField(block,'category'),url=allowedUrl(rssField(block,'link'),source);
  if(!fullTitle||!url||fullTitle.length>500||!category)continue;
  const link=new URL(url),guid=link.searchParams.get('i');
  if(!/^\/IlanDetay$/i.test(link.pathname)||!guid||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(guid))continue;
  valid++;
  // Scope is public staff/worker recruitment. Exclude document submission, A-group,
  // study abroad and central placements already accounted for at ÖSYM.
  if(!/b grubu memur|sozlesmeli personel|isci ilanlari|surekli isci/.test(norm(category)))continue;
  const [org,...parts]=fullTitle.split(/\s+-\s+/);const title=parts.length?parts.join(' - '):fullTitle;
  const n=norm(fullTitle+' '+rssField(block,'description')),levels=[];
  if(/\bp\s*94\b|\bkpssp\s*94\b|ortaogretim\s+mezun|ortaogretim\s+duzey/.test(n))levels.push('high');
  if(/\bp\s*93\b|\bkpssp\s*93\b|on\s*lisans\s+mezun|on\s*lisans\s+duzey/.test(n))levels.push('assoc');
  const published=new Date(rssField(block,'pubDate'));
  const img=block.match(/<enclosure\b[^>]*?\burl\s*=\s*["']([^"']+)["']/i)?.[1];
  const id='kariyer-'+guid.toLowerCase();
  if(!found.has(id))found.set(id,{id,source:source.id,url:'https://kariyerkapisi.gov.tr/IlanDetay?i='+guid.toLowerCase(),title,org:parts.length?org:'Kariyer Kapısı',kind:category,levels,deadline:explicitDeadline(rssField(block,'description')),kpssMentioned:/\bkpss\b|\bkpssp\s*9[34]\b|\bp\s*9[34]\b/.test(n),detailChecked:false,publishedAt:Number.isNaN(published.valueOf())?'':published.toISOString(),logo:kariyerLogo(img,source),minHints:scoreHints(rssField(block,'description'))});
 }
 if(matches.length&&!valid)throw Error('RSS kayıtları tanınmadı');
 return [...found.values()].sort((a,b)=>(b.publishedAt||'').localeCompare(a.publishedAt||'')).slice(0,100);
}
function guideLink(html,source) {
 if(source.id!=="osym")return null;
 for(const m of html.matchAll(/<a\b([^>]*?)>([\s\S]*?)<\/a\s*>/gi)){
  const label=norm(text(m[2]));if(!label.includes("tercih kilavuzu")||!label.includes("tablolar"))continue;
  const h=m[1].match(/\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);if(!h)continue;
  const url=allowedUrl(decode(h[1]||h[2]||h[3]),source);if(url)return url;
 }
 return null;
}
async function scanSource(source,fetcher=fetch){
 try{
 const html=await fetchHtml(source.url,source,fetcher);
 if(source.id==='kariyer')return {...source,status:'ok',updatedAt:new Date().toISOString(),items:kariyerRss(html,source)};
 const rows=anchorList(html,source);
 if(!rows.length)throw Error('İlan bağlantıları okunamadı; kaynak sayfa yapısı değişmiş olabilir.');
 const items=[];
 for(let i=0;i<rows.length;i+=3){
 const batch=await Promise.all(rows.slice(i,i+3).map(async row=>{let detail='',guide='';try{detail=await fetchHtml(row.url,source,fetcher);const guideUrl=guideLink(detail,source);if(guideUrl)try{guide=await fetchHtml(guideUrl,source,fetcher)}catch{}}catch{}return makeItem(row,source,detail,guide)}));items.push(...batch.filter(Boolean));
 }
 return {...source,status:'ok',updatedAt:new Date().toISOString(),items};
 }catch(e){console.warn('KPSS source',source.id,e instanceof Error?e.message:'unknown');return {...source,status:'error',error:'Kaynağa erişilemedi veya ilanlar ayrıştırılamadı.',items:[]}}
}
async function scanAll(fetcher=fetch){
 const scans=await Promise.all(SOURCES.map(s=>scanSource(s,fetcher)));
 return {fetchedAt:new Date().toISOString(),snapshot:false,items:scans.flatMap(s=>s.items),sources:scans.map(({items,...s})=>s)};
}
export {SOURCES,SNAPSHOT,anchorList,makeItem,explicitDeadline,scanAll,allowedUrl,kariyerRss,scoreHints,officialGuideDocs};
