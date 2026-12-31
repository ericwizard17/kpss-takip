import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCES,anchorList} from '../supabase/functions/kpss-listings/sources.mjs';
test('ÖSYM duplicate announcements are merged by their title',()=>{
 const source=SOURCES[0],title='KPSS-2026/3: Sağlık Bakanlığının Sözleşmeli Personel Pozisyonlarına Yerleştirme Yapmak İçin Adaylardan Tercih Alınması';
 const html='<a title="'+title+'" href="/kpss-20263-1"><span>30 Aralık</span>'+title+'</a><a title="'+title+'" href="/kpss-20263-2">'+title+'</a>';
 assert.equal(anchorList(html,source).length,1);
});
