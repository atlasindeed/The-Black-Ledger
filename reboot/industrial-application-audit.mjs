import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {employmentConflicts} from './employment.mjs';
import {load,save} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import assert from 'node:assert/strict';
const seed=Number(process.argv[2]??1851),weeks=Number(process.argv[3]??13),s=process.argv[4]?load(process.argv[4]):startIntegratedExperimental(seed,['industrial-applications']);
if(process.argv[4])s.ordinaryIndustrialApplications=true;
const money=census(s).money;
for(let i=0;i<weeks;i++){advanceWorld(s,1);assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);const decisions=s.events.filter(e=>e[2]?.kind==='industrial appointment acceptance');console.log(JSON.stringify({week:s.week,decisions:decisions.length,wardTransfers:decisions.filter(e=>e[2].fromWard!=null).length,last:decisions.slice(-3).map(e=>e[2]),actors:[...new Set(decisions.map(e=>e[2].actors[0]))].map(id=>{const p=s.people[id];return {id,ward:p.homeWard,industrialJob:p.industryJob??null,lastWardPay:p.lastWardPay??null,lastLawfulPay:p.lastLawfulPay??null,lastIndustrialApplication:p.lastIndustrialApplication,lastAppointmentDecision:p.lastAppointmentDecision??null}})}));}
const d=mkdtempSync(join(tmpdir(),'industrial-applications-'));try{const f=join(d,'w.save');save(s,f);const q=load(f);assert.deepEqual(q,s);advanceWorld(q,1);advanceWorld(s,1);assert.deepEqual(q,s);console.log(JSON.stringify({verified:true,money,next:s.week}));}finally{rmSync(d,{recursive:true,force:true});}
