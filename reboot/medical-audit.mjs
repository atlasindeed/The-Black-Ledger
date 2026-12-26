// Standalone deterministic service audit, no fixtures or injected money/illness.
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const years=Number(process.argv[2]??5),seed=Number(process.argv[3]??1851);
assert(Number.isInteger(years)&&years>=1&&years<=200);
let s=startCampaign(seed),money=census(s).money,payroll=0,providerIds=new Set();
const dir=mkdtempSync(join(tmpdir(),'blackwater-medical-audit-'));
try{
 for(let y=1;y<=years;y++){
  for(let w=0;w<52;w++){
   advanceWorld(s,1);assert.equal(census(s).money,money);
   const c=s.government.clinic;
   if(c.lastPayroll?.week===s.week){payroll+=c.lastPayroll.wage;providerIds.add(c.lastPayroll.person);}
   const patients=s.people.flatMap(p=>(p.medicalReceipts??[]).map(r=>({patient:p.id,...r})));
   assert.equal(patients.length,c.appointments);assert.equal(patients.reduce((n,r)=>n+r.fee,0),c.receipts);
   const distinct=new Set(patients.map(r=>r.patient+':'+r.week));assert.equal(distinct.size,patients.length);
   for(const r of patients)assert(r.restAfter<r.restBefore||r.illnessAfter<r.illnessBefore);
  }
  const path=join(dir,'save.json');save(s,path);const copy=load(path);assert.deepEqual(copy,s);s=copy;
  console.log(JSON.stringify({year:y,week:s.week,money,consultations:s.government.clinic.appointments,clinicFees:s.government.clinic.receipts,physicianWages:payroll,providerIds:[...providerIds],activeProvider:s.government.clinic.provider}));
 }
 console.log('PASS actual clinic ledger, no duplicate patient/week, annual exact reload');
}finally{rmSync(dir,{recursive:true,force:true});}
