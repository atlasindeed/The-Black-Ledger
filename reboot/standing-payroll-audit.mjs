import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const base=process.argv[2]||'../evidence-slices';
async function sim(root,seed,candidate){
 const {startCampaign}=await import(pathToFileURL(resolve(root,'reboot/campaign-start.mjs'))),{advanceWorld,census}=await import(pathToFileURL(resolve(root,'reboot/game.mjs'))),s=startCampaign(seed,{fullWorld:true}),money=census(s).money,hashes=[];
 const d=mkdtempSync(tmpdir()+'/payroll-audit-'),stat={ordinaryWages:0,ordinaryNamedPayments:0,zeroWorkPaid:0,zeroWorkPence:0,sickZeroWorkPaid:0,actualWorkPaid:0,ordinaryRent:0,reloads:0};
 try{for(let i=1;i<=104;i++){advanceWorld(s,1);assert.equal(census(s).money,money);
 if(candidate)for(const b of s.firms){const r=b.payrollReceipt;if(r?.week!==s.week)continue;
 assert.equal(r.opening-r.rent-r.paid,r.closing);assert.equal(r.paid,b.statement.spent.payroll??0);assert.equal(r.rent,b.statement.spent.rent??0);
 if(!b.illicit&&!b.house&&!b.corporate){stat.ordinaryRent+=r.rent;for(const x of r.employees){assert.equal(x.workerClosing-x.workerOpening,x.paid);if(x.paid<=0)continue;stat.ordinaryNamedPayments++;stat.ordinaryWages+=x.paid;if(x.recordedWorkUnits===0){stat.zeroWorkPaid++;stat.zeroWorkPence+=x.paid;if(x.sick)stat.sickZeroWorkPaid++;}else stat.actualWorkPaid++;}}}
 if(candidate&&i%26===0){save(s,d+'/s');assert.deepEqual(load(d+'/s'),s);stat.reloads++;}
 const snapshot=structuredClone(s);for(const b of snapshot.firms)delete b.payrollReceipt;
 hashes.push(createHash('sha256').update(JSON.stringify(snapshot)).digest('hex'));
 }return {hashes,money,stat};}finally{rmSync(d,{recursive:true,force:true});}
}
for(const seed of [1851,1853]){const [a,b]=await Promise.all([sim(base,seed,false),sim('.',seed,true)]);assert.deepEqual(a.hashes,b.hashes);assert.equal(a.money,b.money);console.log(JSON.stringify({seed,weeklyExact:a.hashes.length,money:a.money,finalHash:a.hashes.at(-1),...b.stat}));}
