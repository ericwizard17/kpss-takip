import test from 'node:test';
import assert from 'node:assert/strict';
import '../docs/eligibility.js';
const {evaluate,score,isoDate,days,compare}=globalThis.KPSSFit;
const profile={education:'high',highScore:'68,40',highYear:'2026',assocScore:'82',assocYear:'2026',cityPref:'Konya',rolePref:'Güvenlik'};
const job={level:'high',min:68.4,scoreRule:'min',scoreYear:2026,deadline:'2027-01-08',title:'Güvenlik görevlisi',city:'Konya',requirements:['Kimlik kartı','Mezuniyet'],checked:[0,1],requirementsConfirmed:true};
const opts={today:'2027-01-01'};
test('exact threshold and both requirements with confirmed details are compatible',()=>{
 const r=evaluate(job,profile,opts);assert.equal(r.status,'fit');assert.equal(r.scoreType,'P94');assert.equal(r.preferences,5);
 assert.equal(evaluate({...job,level:'both'},profile,opts).status,'fit');
 assert.equal(evaluate({...job,min:68.41},profile,opts).status,'no');
 assert.equal(evaluate({...job,level:'assoc'},profile,opts).status,'no');
 assert.equal(evaluate({...job,level:'assoc',min:80},{...profile,education:'assoc'},opts).status,'fit');
});
test('missing or failed conditions, year mismatch, and dates never claim eligibility',()=>{
 assert.equal(evaluate({...job,checked:[0]},profile,opts).status,'review');
 assert.equal(evaluate({...job,failed:[1]},profile,opts).status,'no');
 assert.equal(evaluate({...job,requirementsConfirmed:false},profile,opts).status,'review');
 assert.equal(evaluate({...job,scoreYear:2024},profile,opts).status,'no');
 assert.equal(evaluate({...job,deadline:'2026-12-31'},profile,opts).status,'no');
 assert.equal(evaluate({...job,deadline:'2027-01-01'},profile,opts).status,'review');
 assert.equal(evaluate({...job,deadline:''},profile,opts).status,'review');
 assert.equal(evaluate({...job,level:'unknown'},profile,opts).status,'unknown');
 assert.equal(evaluate(job,{...profile,highScore:''},opts).status,'unknown');
});
test('no KPSS and no separate cutoff explicitly distinguished from unknown',()=>{
 assert.equal(evaluate({...job,min:null,scoreRule:'none'},{...profile,highScore:''},opts).status,'fit');
 assert.equal(evaluate({...job,min:null,scoreRule:'required'},profile,opts).status,'fit');
 assert.equal(evaluate({...job,min:null,scoreRule:'unknown'},profile,opts).status,'review');
 assert.equal(evaluate({...job,min:0},profile,opts).status,'fit');
});
test('live aggregate hints and stale records are never definitive',()=>{
 const live={levels:['high','assoc'],deadline:'2027-01-08',minHints:{high:70}};
 const e=evaluate(live,profile,{...opts,live:true});
 assert.equal(e.status,'review');assert.match(e.checks.find(c=>c.key==='score').text,/70/);
 assert.equal(evaluate({...live,levels:['assoc']},profile,{...opts,live:true}).status,'unknown');
 assert.equal(evaluate({...job,min:99,deadline:'2026-12-31'},profile,{...opts,stale:true}).status,'review');
});
test('score, time boundaries and preference sorting',()=>{
 for(const x of ['',null,undefined,'NaN','100.01','-1','68.424'])assert.equal(score(x),null);
 assert.equal(score('68,4'),68.4);assert.equal(score('0'),0);assert.equal(score('100'),100);
 assert.equal(isoDate('2027-02-31'),'');assert.equal(days('2027-01-01','2027-01-01'),0);
 assert.equal(days('2027-01-02','2027-01-01'),1);
 const a=evaluate(job,profile,opts),b=evaluate({...job,city:'İstanbul',title:'Büro personeli'},profile,opts);
 assert.equal(a.status,b.status);assert.ok(compare(a,b)<0);
 assert.equal(compare({...a,deadline:null},{...a,deadline:null}),0);
});
