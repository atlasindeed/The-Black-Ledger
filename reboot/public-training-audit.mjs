// Reusable matched continuation from an actual saved city, without editing input.
// node reboot/public-training-audit.mjs SAVE OUTPUT.jsonl [weeks] [runtime-repo-root]
import assert from 'node:assert/strict';
import {existsSync,appendFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const [input,out,weeksArg='104',runtimeRoot]=process.argv.slice(2);
const weeks=Number(weeksArg);
assert(input&&out&&Number.isInteger(weeks)&&weeks>0&&weeks<=10400);
assert(!existsSync(out)&&!existsSync(out+'.save.json'),'Choose new output files');
const root=runtimeRoot?resolve(runtimeRoot,'reboot'):fileURLToPath(new URL('.',import.meta.url));
const {load,save}=await import(pathToFileURL(join(root,'save.mjs')));
const {advanceWorld,census}=await import(pathToFileURL(join(root,'game.mjs')));
const s=load(resolve(input)),money=census(s).money,initialAppointments=s.government.clinic.appointments;
let firstProvider=null,firstConsultation=null;
for(let i=0;i<weeks;i++){
 advanceWorld(s,1);assert.equal(census(s).money,money);
 const g=s.government,c=g.clinic,doctor=s.people[c.provider],support=g.trainingSupport?.medicine,student=support?.student;
 if(c.provider!=null&&!firstProvider){assert(doctor.qualifications.medicine);firstProvider={week:s.week,id:doctor.id,name:doctor.name};}
 if(c.appointments>initialAppointments&&!firstConsultation)firstConsultation={week:s.week,count:c.appointments-initialAppointments};
 if(support){assert.equal(support.paid,support.terms*16);assert(g.cash>=0);}
 if(i%13===12||i===weeks-1)appendFileSync(out,JSON.stringify({week:s.week,money,treasury:g.cash,clinicAppointments:c.appointments,clinicFees:c.receipts,provider:c.provider,doctor:doctor?.name,student,studentTerms:s.people[student]?.training?.medicine?.terms,paidTuition:support?.paid??0,firstProvider,firstConsultation,awardHistory:support?.awards??[]})+'\n');
}
save(s,out+'.save.json');assert.deepEqual(load(out+'.save.json'),s);
console.log('PASS exact '+weeks+'-week ledger and reload');
