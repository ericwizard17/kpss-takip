import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {SNAPSHOT} from '../supabase/functions/kpss-listings/sources.mjs';
const root=new URL('../docs/',import.meta.url);
const html=fs.readFileSync(new URL('index.html',root),'utf8');
const js=file=>fs.readFileSync(new URL(file,root),'utf8');
function makeNode(id=''){
  const cls=new Set();
  return {id,value:'',textContent:'',innerHTML:'',dataset:{},style:{},disabled:false,children:[],attrs:{},handlers:{},
  classList:{toggle(c,b){if(b??!cls.has(c))cls.add(c);else cls.delete(c)},contains:c=>cls.has(c),add:c=>cls.add(c),remove:c=>cls.delete(c)},
  setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},addEventListener(k,fn){this.handlers[k]=fn},add(x){this.children.push(x)},focus(){},scrollIntoView(){},click(){this.onclick?.()},showModal(){this.open=true},close(){this.open=false}};
}
function mock(payload=SNAPSHOT){
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'HTML IDs are unique');
 const nodes=Object.fromEntries(ids.map(id=>[id,makeNode(id)]));
 nodes.editForm.elements={category:makeNode('edit-category')};
 const nav=[...html.matchAll(/<button data-view="([^"]+)"/g)].map(m=>({...makeNode(),dataset:{view:m[1]}}));
 const tabs=[...html.matchAll(/<button data-level="([^"]+)"/g)].map(m=>({...makeNode(),dataset:{level:m[1]}}));
 for(const id of ['liveLevel','livePeriod','liveSource','liveFit'])nodes[id].value='all';
 nodes.liveSort.value='match';
 nodes.sort.value='deadline';
 const doc={documentElement:makeNode(),hidden:false,getElementById:id=>nodes[id]||null,querySelectorAll:s=>s==='.nav'?nav:s==='.tab'?tabs:[],addEventListener(){}};
 const data=new Map();
 const ctx=vm.createContext({document:doc,window:{scrollTo(){}},localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},Option:function(t,v){this.text=t;this.value=v},setTimeout:()=>1,clearTimeout(){},setInterval(){},fetch:async()=>({ok:true,json:async()=>({ ...payload,sources:payload.sources.map(s=>({...s,status:'ok',updatedAt:payload.fetchedAt})) })}),AbortSignal,URL,console});
 vm.runInContext(js('eligibility.js'),ctx);vm.runInContext(js('app.js'),ctx);vm.runInContext(js('live.js'),ctx);vm.runInContext(js('ui.js'),ctx);
 return {ctx,doc,nodes,nav,tabs,data};
}
test('initial view opens live tab and examples do not inflate real-record stats',async()=>{
 const {nodes,nav}=mock();await new Promise(r=>setImmediate(r));
 assert.equal(nodes.pageTitle.textContent,'Güncel ilanlar');
 assert.equal(nodes.total.textContent,0);assert.equal(nodes.liveCount.textContent,2);
 assert.equal(nodes.board.classList.contains('hidden'),true);
 assert.equal(nav.find(x=>x.dataset.view==='live').attrs['aria-current'],'page')
});
test('filter live listings by education, source and text',async()=>{
 const {nodes}=mock();await new Promise(r=>setImmediate(r));
 nodes.liveLevel.value='high';nodes.liveLevel.onchange();assert.equal(nodes.liveCount.textContent,1);
 nodes.liveLevel.value='all';nodes.liveSource.value='ilan';nodes.liveSource.onchange();assert.equal(nodes.liveCount.textContent,1);
 assert.match(nodes.liveList.innerHTML,/Malatya/);
 nodes.liveSearch.value='olmayan kayıt';nodes.liveSearch.oninput();assert.equal(nodes.liveCount.textContent,0);
});
test('personal navigation, profile access, and dark theme work',()=>{
 const {nodes,nav,doc,data,tabs}=mock();
 nav.find(x=>x.dataset.view==='all').handlers.click();assert.equal(nodes.liveBoard.classList.contains('hidden'),true);
 assert.equal(nodes.personalCount.textContent,4);
 tabs.find(x=>x.dataset.level==='assoc').handlers.click();assert.equal(nodes.personalCount.textContent,2);
 nav.find(x=>x.dataset.view==='types').handlers.click();assert.equal(nodes.profilePanel.classList.contains('hidden'),true);
 nodes.profileButton.onclick();assert.equal(nodes.profilePanel.classList.contains('hidden'),false);
 nodes.themeButton.onclick();assert.equal(doc.documentElement.dataset.theme,'dark');assert.equal(data.get('kpss-theme'),'dark')
});
test('all external script and CSS entrypoints exist in package',()=>{
 for(const m of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))(?:\?[^"]*)?"/g))assert.ok(fs.existsSync(new URL(m[1],root)),m[1])
});
test('Kariyer RSS cards label unknown conditions and page the list without losing filters',async()=>{
 const items=Array.from({length:15},(_,i)=>({id:'kariyer-'+i,source:'kariyer',title:'Kurum ilanı '+i,org:'Kurum',kind:'B Grubu Memur',levels:[],deadline:'',publishedAt:'2026-12-31T10:00:00.000Z',kpssMentioned:false,url:'https://kariyerkapisi.gov.tr/isealim'}));
 const {nodes}=mock({...SNAPSHOT,items:[...SNAPSHOT.items,...items]});await new Promise(r=>setImmediate(r));
 nodes.liveSource.value='kariyer';nodes.liveSource.onchange();assert.equal(nodes.liveCount.textContent,15);
 assert.match(nodes.liveList.innerHTML,/Kamu İşe Alım İlanları/);assert.match(nodes.liveList.innerHTML,/Son Başvuru Tarihi: Resmî ilandan doğrula/);assert.equal((nodes.liveList.innerHTML.match(/<article/g)||[]).length,12);
 nodes.liveMore.onclick();assert.equal((nodes.liveList.innerHTML.match(/<article/g)||[]).length,15);assert.equal(nodes.liveMore.classList.contains('hidden'),true);
 nodes.liveLevel.value='high';nodes.liveLevel.onchange();assert.equal(nodes.liveCount.textContent,0);
});

test('live profile and suitability filters recompute without hard eligibility claims',async()=>{
 const item={id:'test-fit',source:'osym',title:'Örnek kaynak duyurusu',org:'ÖSYM',kind:'Tercih',levels:['high'],deadline:'2099-12-31',minHints:{high:60},guideDocs:{high:'https://dokuman.osym.gov.tr/web/test/t1.pdf'},url:'https://www.osym.gov.tr/duyuru'};
 const {nodes}=mock({...SNAPSHOT,items:[item]});await new Promise(r=>setImmediate(r));
 assert.equal(nodes.matchUnknown.textContent,1);
 nodes.education.value='high';nodes.education.handlers.input();nodes.highScore.value='68.40';nodes.highScore.handlers.input();
 assert.equal(nodes.matchReview.textContent,1);assert.equal(nodes.matchFit.textContent,0);
 assert.match(nodes.liveList.innerHTML,/P94 kadro tablosu/);assert.match(nodes.liveList.innerHTML,/Uygunluk ayrıntıları/);
 nodes.liveFit.value='fit';nodes.liveFit.onchange();assert.equal(nodes.liveCount.textContent,0);
 nodes.liveFit.value='review';nodes.liveFit.onchange();assert.equal(nodes.liveCount.textContent,1);
});
