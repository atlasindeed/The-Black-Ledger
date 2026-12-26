import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {startCampaign} from '../../../reboot/campaign-start.mjs';import {act,actTravelForActor,census} from '../../../reboot/game.mjs';
import {clockUnits,forced,isOccupied,timeOf,calendar} from '../../../reboot/action-time.mjs';import {visibleLessons} from '../../../reboot/staffed-education.mjs';
import {save,load} from '../../../reboot/save.mjs';import {projectPlayer} from '../../player-slice/player_projection.mjs';import {dayOrder} from '../bridge.mjs';
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const bridge=fileURLToPath(new URL('../bridge.mjs',import.meta.url));
function earnTeaching(s){const p=s.people[s.playerId];const run=cmd=>{if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 2');act(s,cmd);};
 for(let i=0;i<1000&&!p.qualifications?.teaching;i++){if(p.sick){run('next');continue;}if(p.cash<16){const f=[10,11,12,13].map(i=>s.firms[i]).find(x=>!x.closed&&x.cash>=24);if(!f){run('next');continue;}run('work '+f.id);continue;}if(!p.school){run('study');continue;}if(p.training?.teaching?.lastWeek===s.week){run('next');continue;}run('study teaching');}
 assert.equal(p.qualifications?.teaching,true);while(p.locationWard!==5)run('walk 5');for(let n=0;n<16&&p.job!==13;n++){try{run('apply 13')}catch{run('work 13')}}assert.equal(p.job,13);run('wait 2');return p;
}
function can(s,q){return q?.rep&&!q.dead&&!q.departed&&!q.sick&&q.age>=18&&!q.school&&q.cash>=16&&!forced(q)&&!isOccupied(q,clockUnits(s));}
const witness=(s,p)=>()=>s.people.filter(q=>q!==p&&can(s,q)&&q.locationWard===5).sort((a,b)=>Number(a.job!=null)-Number(b.job!=null))[0];
function reachBooking(s,p,post){const b=s.firms[13],find=witness(s,p);for(let n=0;n<900;n++){
 const t=timeOf(clockUnits(s));let q=find();if(p.locationWard!==5&&!forced(p)){act(s,'walk 5');continue;}
 if(t.weekday<=5&&t.dayUnit>=32&&t.dayUnit<=46&&!forced(p)&&p.schedule.workDayUnits<=14&&q){
   try{let o=b.teachingOffers?.[p.id];if(!o||o.completed||o.expires<clockUnits(s)+16)post();q=find();if(q&&visibleLessons(s,q).some(x=>x.teacher===p.id))return q;}catch{}
 }
 if(!q&&t.dayUnit>=24&&t.dayUnit<40){const q=s.people.find(q=>q!==p&&can(s,q)&&q.job==null);if(q&&q.locationWard!==5){try{actTravelForActor(s,q,5);continue;}catch{}}}
 if(forced(p)||t.dayUnit>=88||t.dayUnit<20)act(s,'sleep 1h');else act(s,'idle 30m');
 }throw Error('no actual local adult accepted opening opportunity');
}

export function fixture(){
 let s=startCampaign(1851);const money=census(s).money,packets={},dir=mkdtempSync(join(tmpdir(),'school-ui-proof-')),file=join(dir,'life.json');
 const teacher=s.playerId,school=13;assert.equal(s.people[teacher].cash,6);
 function packet(tag,id){const previous=s.playerId;s.playerId=id;const before=hash(s);packets[tag]=projectPlayer(s,calendar);assert.equal(hash(s),before);s.playerId=previous;return packets[tag].staffed_education;}
 function replay(cmd,arg,tag,id){
  const previous=s.playerId;s.playerId=id;save(s,file);
  // Compare three exact independent executions without replacing the live
  // object used by the ordinary career search.
  const t=load(file),result=act(t,cmd+' '+arg),expected=hash(t),u=load(file),receipt=dayOrder(u,cmd,arg);assert.equal(hash(u),expected);
  const proc=spawnSync(process.execPath,[bridge,'life','day-'+cmd,file,arg,'existing'],{encoding:'utf8',timeout:120000,maxBuffer:12000000});assert.equal(proc.status,0,proc.stdout+proc.stderr);
  const out=JSON.parse(proc.stdout);assert.ok(!out.error,out.error);assert.equal(out.receipt,receipt);assert.equal(hash(load(file)),expected);
  const actual=dayOrder(s,cmd,arg);assert.equal(actual,receipt);assert.equal(hash(s),expected);assert.equal(census(s).money,money);packet(tag,id);s.playerId=previous;return{result,receipt};
 }
 try{
  assert.equal(packet('opening',teacher),undefined);
  const p=earnTeaching(s);let postedReceipt='',postUnit=0;
  const q=reachBooking(s,p,()=>{const a=packet('canPost',teacher);assert.ok(a.teacher.canPost);postUnit=clockUnits(s);const posted=replay('offerlesson',String(school),'posted',teacher);postedReceipt=posted.receipt;assert.equal(clockUnits(s),postUnit+2);assert.match(posted.receipt,/No pupil has booked or paid/);});
  // Existing authored qualified adult and actual local unschooled adult.
  const pupil=q.id,a=packet('available',pupil);assert.ok(a.offers.some(o=>o.teacher===teacher&&o.canBook));const b=s.firms[school],learnerCash=q.cash,schoolCash=b.cash,teacherCash=p.cash,at=clockUnits(s);
  const old=s;s=structuredClone(s);s.people[pupil].locationWard=0;assert.ok(!packet('remote',pupil)?.offers.some(o=>o.teacher===teacher));s.playerId=pupil;const before=hash(s);assert.throws(()=>dayOrder(s,'staffedstudy',String(teacher)));assert.equal(hash(s),before);s=old;
  const purchase=replay('staffedstudy',String(teacher),'completed',pupil);assert.equal(clockUnits(s),at+16);assert.equal(q.cash,learnerCash-16);assert.equal(b.cash,schoolCash+16);assert.equal(p.cash,teacherCash);assert.equal(q.school,1);assert.match(purchase.receipt,/16d/);
  assert.equal(packet('teacherCompleted',teacher).teacherReceipt.payroll,null);
  s.playerId=pupil;const done=hash(s);assert.throws(()=>dayOrder(s,'staffedstudy',String(teacher)));assert.equal(hash(s),done);s.playerId=teacher;
  const other=s.people.find(x=>x.id!==teacher&&x.id!==pupil&&x.age>=18&&!x.dead&&x.rep);assert.ok(other);const otherView=packet('outsider',other.id);assert.ok(!otherView?.ownReceipt&&!otherView?.teacherReceipt);
  act(s,'next');const linked=packet('payroll',teacher).teacherReceipt.payroll;assert.ok(linked.paid>0);assert.equal(census(s).money,money);save(s,file);assert.equal(hash(load(file)),hash(s));
  const summary={teacher,pupil,school,teacherName:p.name,pupilName:q.name,postUnit,at,after:at+16,fee:16,learnerCash,learnerAfter:learnerCash-16,schoolCash,schoolAfter:schoolCash+16,teacherCash,postedReceipt,paymentReceipt:purchase.receipt,linked,money,saveHash:hash(s)};return {packets,summary};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[2]){const x=fixture();for(const [tag,packet] of Object.entries(x.packets))writeFileSync(join(process.argv[2],tag+'.json'),JSON.stringify(packet));writeFileSync(join(process.argv[2],'summary.json'),JSON.stringify(x.summary,null,2));console.log(JSON.stringify(x.summary));}
