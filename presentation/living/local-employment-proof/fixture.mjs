import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {startCampaign} from '../../../reboot/campaign-start.mjs';
import {act,actTravelForActor,actTransitExit,advanceWorld,census} from '../../../reboot/game.mjs';
import {clockUnits,calendar,forced} from '../../../reboot/action-time.mjs';
import {industryPolicy} from '../../../reboot/industry-definitions.mjs';
import {wageEvidence,dividendEvidence} from '../../../reboot/named-income.mjs';
import {wardJobsView} from '../../../reboot/ward-production.mjs';
import {load,save} from '../../../reboot/save.mjs';
import {projectPlayer} from '../../player-slice/player_projection.mjs';
import {localEmploymentPreparation} from '../../player-slice/local_employment_projection.mjs';
import {dayOrder} from '../bridge.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),hash=s=>sha(JSON.stringify(s));
export function fixture({cli=false}={}){
 const packets={},summary={commands:[]},dir=mkdtempSync(join(tmpdir(),'local-employment-proof-'));
 function capture(s,p,tag){const prior=s.playerId;s.playerId=p.id;const h=hash(s);packets[tag]=projectPlayer(s,calendar);assert.equal(hash(s),h,'Projection must not mutate state');assert.deepEqual(packets[tag].own_wage_evidence,wageEvidence(p));assert.deepEqual(packets[tag].own_dividend_evidence??[],dividendEvidence(p));assert.deepEqual(packets[tag].own_provision_evidence??null,p.lastOwnProvision??null);assert.equal(packets[tag].food_portions,p.foodStock||0);s.playerId=prior;return packets[tag].local_employment;}
 function reject(s,p,cmd,arg=''){const prior=s.playerId;s.playerId=p.id;const h=hash(s);assert.throws(()=>dayOrder(s,cmd,arg),/available current local employment/);assert.equal(hash(s),h);s.playerId=prior;}
 function command(s,p,cmd,arg,tag){
  const old=s.playerId,file=join(dir,'life.json'),line=cmd+(arg?' '+arg:'');s.playerId=p.id;save(s,file);s.playerId=old;
  const expected=load(file),direct=cmd==='wardjobs'?wardJobsView(expected,expected.people[p.id]):act(expected,line);
  const result=load(file),receipt=dayOrder(result,cmd,arg);assert.equal(hash(result),hash(expected),'Native adapter and ordinary action differ');
  capture(result,result.people[p.id],tag);summary[tag+'Receipt']=receipt;
  if(cli){
   const a=spawnSync(process.execPath,[fileURLToPath(new URL('../bridge.mjs',import.meta.url)),'life','day-'+cmd,file,arg,'existing'],{encoding:'utf8',timeout:120000,maxBuffer:12_000_000});
   assert.equal(a.status,0,a.stdout+a.stderr);const packet=JSON.parse(a.stdout);assert.equal(packet.receipt,receipt);assert.equal(sha(readFileSync(file)),hash(expected),'Actual CLI bridge persisted different state');
   s.playerId=p.id;save(s,file);s.playerId=old;
   const b=spawnSync(process.execPath,[fileURLToPath(new URL('../../../reboot/play.mjs',import.meta.url)),file],{input:line+'\nquit\n',encoding:'utf8',timeout:120000,maxBuffer:12_000_000});
   assert.equal(b.status,0,b.stdout+b.stderr);assert.doesNotMatch(b.stdout,/Rejected:/);assert.equal(sha(readFileSync(file)),hash(expected),'Actual terminal command persisted different state');
  }
  summary.commands.push({actor:p.name,command:line,receipt,hash:hash(result),terminal:cli,bridge:cli});
  result.playerId=old;return result;
 }
 function walk(s,p,ward){for(let i=0;i<16&&p.locationWard!==ward;i++)actTravelForActor(s,p,ward);assert.equal(p.locationWard,ward);}
 try{
  let s=startCampaign(1851),money=census(s).money;
  const p=s.people.find(p=>!p.rep&&!p.dead&&!p.departed&&p.age>=18&&p.industryJob!=null&&!industryPolicy(s.industry.facilities[p.industryJob]).local&&!s.industry.facilities[p.industryJob].outside&&p.locationWard===industryPolicy(s.industry.facilities[p.industryJob]).ward&&localEmploymentPreparation(s,p,'industryresign'));
  assert.ok(p);summary.industrial=p.name;summary.industry=s.industry.facilities[p.industryJob].name;
  const ward=p.locationWard;assert.ok(capture(s,p,'localIndustry').actions.industryresign);
  const remote=structuredClone(s);walk(remote,remote.people[p.id],(ward+1)%s.wards.length);assert.ok(!capture(remote,remote.people[p.id],'remoteIndustry').actions.industryresign);reject(remote,remote.people[p.id],'industryresign');
  const left=command(s,p,'industryresign','','leftIndustry');assert.equal(left.people[p.id].industryJob,undefined);assert.equal(census(left).money,money);assert.equal(left.people[p.id].cash,p.cash);
  s=startCampaign(1853);money=census(s).money;advanceWorld(s,13);
  const dividend=s.people[1],provision=s.people[66];assert.equal(dividend.name,'Nell Hart');assert.ok(dividendEvidence(dividend).length);capture(s,dividend,'actualDividend');assert.equal(provision.name,'Ben Murguia');assert.equal(provision.lastOwnProvision.item,'eggs');capture(s,provision,'actualProvision');
  const unpaid=s.people[81];assert.equal(unpaid.name,'Anastasia Fleming');assert.equal(unpaid.lastLawfulPay.amount,0);assert.ok(capture(s,unpaid,'unpaidIndustry').pay.some(r=>r.kind==='industry'&&r.amount===0));
  const owner=s.people[14];assert.equal(owner.name,'Caleb Moss');const own=capture(s,owner,'inactiveOwner');assert.ok(own.retainedTitles.some(r=>r.name==='Crown Tables'));summary.closedTitle=own.retainedTitles.find(r=>r.name==='Crown Tables');
  assert.ok(!capture(s,s.people[104],'outsider').retainedTitles.some(r=>r.name===summary.closedTitle.name));
  const w=s.people[104];assert.equal(w.homeWard,4);assert.equal(w.transitJob!=null,true);act(s,'idle 512u');walk(s,w,3);const exit=actTransitExit(s,w,'transitresign');assert.equal(exit.kind,'resignation');walk(s,w,4);
  assert.equal(capture(s,w,'beforeNotice').acquired,null);reject(s,w,'wardapply','4');
  s=command(s,w,'wardjobs','','observed');assert.ok(packets.observed.local_employment.acquired.action);
  s=command(s,s.people[104],'wardapply','4','appointed');assert.equal(s.people[104].cash,2);assert.equal(s.people[104].wardJob.ward,4);
  assert.equal(census(s).money,money);
  // A separate branch of the exact same actual worker at the first
  // available shared-clock slot demonstrates paid attendance is not assumed.
  let duty=structuredClone(s);const prior=duty.playerId;duty.playerId=104;
  for(let i=0;i<200&&!localEmploymentPreparation(duty,duty.people[104],'wardwork');i++)act(duty,forced(duty.people[104])?'sleep 8h':'idle 15m');
  duty.playerId=prior;assert.ok(localEmploymentPreparation(duty,duty.people[104],'wardwork'),'Actual weekday shift available after ordinary rest/wait');
  capture(duty,duty.people[104],'beforeShift');const worked=command(duty,duty.people[104],'wardwork','','worked');assert.equal(worked.people[104].wardWorkEarned.units,16);
  if(localEmploymentPreparation(worked,worked.people[104],'wardresign')){const left=command(worked,worked.people[104],'wardresign','','leftWard');assert.equal(left.people[104].wardJob,undefined);assert.equal(left.people[104].wardWorkEarned.units,16);}
  act(s,'next');assert.equal(s.people[104].lastWardPay.amount,0);capture(s,s.people[104],'zeroPay');
  advanceWorld(s,1);assert.equal(s.people[104].lastWardPay.amount,6);assert.ok(capture(s,s.people[104],'paid').actualWages.some(r=>r.channel==='cooperative'&&r.paid===6));
  assert.equal(census(s).money,money);summary.worker=s.people[104].name;summary.hasShift=!!packets.worked;summary.hasWardExit=!!packets.leftWard;summary.money=money;
  return {packets,summary};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
