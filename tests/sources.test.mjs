import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCES,anchorList,allowedUrl,explicitDeadline,makeItem,scanAll} from '../supabase/functions/kpss-listings/sources.mjs';
const osym=SOURCES[0],ilan=SOURCES[1];
const link='<a href="/kpss-20263-saglik-bakanligi-tercih">30 Aralık 2026 KPSS-2026/3: Sağlık Bakanlığının Sözleşmeli Personel Pozisyonlarına Yerleştirme Yapmak İçin Adaylardan Tercih Alınması</a>';
const job='<a href="/ilan/2344810/kamu-personel-alimi">Malatya Turgut Özal Üniversitesi Sözleşmeli Personel Alım İlanı</a>';
test('only authorized public source hosts and listing paths',()=>{
 assert.equal(allowedUrl('https://attacker.example/ilan/1234',ilan),null);
 assert.equal(anchorList(link+'<a href="/kpss-sonuc">KPSS yerleştirme sonuçları açıklandı</a>',osym).length,1);
 assert.equal(anchorList(job+'<a href="https://elsewhere.example/ilan/8">Memur alım ilanı</a>',ilan).length,1)
});
test('explicit date parse and ambiguity',()=>{
 assert.equal(explicitDeadline("Tercih işlemleri 7 Ocak 2027 tarihinde saat 23.59'da sona erecektir."),'2027-01-07');
 assert.equal(explicitDeadline('Başvurular, elektronik ortamda 30.12.2026-13.01.2027 tarihleri arasında e-Devlet üzerinden alınacaktır.'),'2027-01-13');
 assert.equal(explicitDeadline('İlan yayın tarihi 30.12.2026.'),'');
 assert.equal(explicitDeadline("31 Şubat 2027 tarihinde sona erecektir."),'');
});
test('education indication is conservative; no fabricated deadline or threshold',()=>{
 const item=makeItem(anchorList(job,ilan)[0],ilan,'Ön lisans mezunları için KPSS P93 puanı. Başvuru koşulları ilandadır.');
 assert.deepEqual(item.levels,['assoc']);assert.equal(item.deadline,'');assert.equal(item.kpssMentioned,true);
 assert.equal(makeItem(anchorList(job,ilan)[0],ilan,'').levels.length,0);
});
test('partial source failure is represented, not mistaken for zero active vacancies',async()=>{
 const r=await scanAll(async url=>{
 if(url===osym.url)return new Response(link);
 if(url===ilan.url)throw Error('network');
 return new Response("KPSS P93 ve P94. 7 Ocak 2027 tarihinde saat 23.59'da sona erecektir.");
 });
 assert.equal(r.sources.find(s=>s.id==='ilan').status,'error');
 assert.equal(r.sources.find(s=>s.id==='osym').status,'ok');
 assert.deepEqual(r.items[0].levels,['high','assoc']);assert.equal(r.items[0].deadline,'2027-01-07');
});

test('explicit score hints and trusted PDF links remain non-definitive and scoped',async()=>{
 const {scoreHints,officialGuideDocs}=await import('../supabase/functions/kpss-listings/sources.mjs');
 assert.deepEqual(scoreHints('KPSS P94 puan türünden en az 68,40 puan. P93 puanından asgari 70 puan.'),{high:68.4,assoc:70});
 assert.deepEqual(scoreHints('P94 en az 60 puan. P94 en az 70 puan. KPSS en az 50 puan.'),{});
 const docs=officialGuideDocs('<a href="https://dokuman.osym.gov.tr/web/test/t1.pdf">TABLO-1 Ortaöğretim Mezunları</a><a href="https://dokuman.osym.gov.tr/web/test/t2.pdf">TABLO-2 Ön Lisans Mezunları</a><a href="https://attacker.example/web/test/n.pdf">Aranan nitelikler</a><a href="https://dokuman.osym.gov.tr/web/test/g.pdf">Genel Bilgiler</a>','https://www.osym.gov.tr/');
 assert.deepEqual(Object.keys(docs).sort(),['assoc','general','high']);
});
