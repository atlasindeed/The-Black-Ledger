import {load,save} from './save.mjs';
import {advanceWorld,census} from './game.mjs';
import {employmentConflicts} from './employment.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import assert from 'node:assert/strict';
const s=load(process.argv[2]),money=census(s).money,initial=s.week; s.ordinaryIndustrialApplications=true;s.ordinaryIndustrialWageOffers=true;
for(let i=0;i<Number(process.argv[3]??13);i++){
 advanceWorld(s,1);assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);
 const a=s.events.filter(e=>e[0]>=initial&&['industrial wage offer','industrial wage agreement'].includes(e[2].kind)).map(e=>e[2]);
 const workers=[...new Set(a.filter(x=>x.kind==='industrial wage agreement').map(x=>x.actors[0]))].map(id=>({id,job:s.people[id].industryJob??null,pay:s.people[id].lastLawfulPay??null,decision:s.people[id].lastAppointmentDecision??null}));
 console.log(JSON.stringify({week:s.week,offers:a.filter(x=>x.kind==='industrial wage offer').length,agreements:a.filter(x=>x.kind==='industrial wage agreement').length,workers,latest:a.slice(-3)}));
}
const d=mkdtempSync(join(tmpdir(),'industrial-wage-natural-'));try{const f=join(d,'s.save');save(s,f);const t=load(f);assert.deepEqual(s,t);advanceWorld(s,1);advanceWorld(t,1);assert.deepEqual(s,t);console.log(JSON.stringify({verified:true,money,next:s.week}));}finally{rmSync(d,{recursive:true,force:true});}
