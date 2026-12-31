import test from 'node:test';
import assert from 'node:assert/strict';
import {kariyerRss,SOURCES,scanAll,allowedUrl} from '../supabase/functions/kpss-listings/sources.mjs';

const link='https://kariyerkapisi.gov.tr/IlanDetay?i=8b68c185-3965-4745-8d95-c855af9ef0ca';
const item=(url=link,category='B Grubu Memur',title='ÖRNEK KURUM - SÖZLEŞMELİ PERSONEL ALIMI',pub='Mon, 21 Dec 2026 09:00:00 +0300')=>`<item><link>${url}</link><title>${title}</title><category>${category}</category><description>${title}</description><pubDate>${pub}</pubDate><enclosure url="https://kariyerkapisi.gov.tr/UPS/608b37d0-4304-47d4-8cfd-679ee1f10d71.png" type="image/png" /></item>`;
const feed=(...items)=>`<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Kariyer Kapısı</title>${items.join('')}</channel></rss>`;

test('Kariyer Kapısı RSS uses the official link, organization, logo and publication date; it does not infer a deadline or education',()=>{
 const [x]=kariyerRss(feed(item(),item()));
 assert.equal(x.source,'kariyer');assert.equal(x.org,'ÖRNEK KURUM');assert.equal(x.title,'SÖZLEŞMELİ PERSONEL ALIMI');assert.equal(x.url,link);assert.equal(x.publishedAt,'2026-12-21T06:00:00.000Z');assert.equal(x.deadline,'');assert.deepEqual(x.levels,[]);assert.equal(x.kpssMentioned,false);assert.match(x.logo,/^https:\/\/kariyerkapisi\.gov\.tr\/UPS\//);
 assert.equal(kariyerRss(feed(item(),item())).length,1);
});
test('RSS category and strict URL checks avoid unrelated announcements and invalid URLs',()=>{
 assert.equal(kariyerRss(feed(item(link,'A Grubu Memur (Kariyer Meslek)'))).length,0);
 assert.equal(kariyerRss(feed(item(link,'Merkezi Yerleştirme (ÖSYM)'))).length,0);
 assert.throws(()=>kariyerRss(feed(item('https://attacker.example/IlanDetay?i=8b68c185-3965-4745-8d95-c855af9ef0ca'))));
 assert.equal(allowedUrl('https://kariyerkapisi.gov.tr:9876/RSS',SOURCES[2]),null);
 assert.throws(()=>kariyerRss('<html>Service error</html>'));
});
test('explicit P93/P94 markers and actual closing date are preserved, RSS publication is never reused as deadline',()=>{
 const [x]=kariyerRss(feed(item(link,'Sözleşmeli Personel İlanları','ÖRNEK KURUM - KPSS P93 ve P94 başvuruları 7 Ocak 2027 tarihinde sona erecektir.')));
 assert.deepEqual(x.levels,['high','assoc']);assert.equal(x.deadline,'2027-01-07');assert.equal(x.kpssMentioned,true);
});
test('RSS source independently succeeds if the other feeds fail',async()=>{
 const r=await scanAll(async url=>{if(url===SOURCES[2].url)return new Response(feed(item()));throw Error('network');});
 assert.equal(r.sources.find(x=>x.id==='kariyer').status,'ok');assert.equal(r.items.length,1);assert.equal(r.sources.filter(x=>x.status==='error').length,2);
});
