import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {startCampaign} from '../../../reboot/campaign-start.mjs';import {advanceWorld,act,census} from '../../../reboot/game.mjs';import {calendar,clockUnits} from '../../../reboot/action-time.mjs';import {save,load} from '../../../reboot/save.mjs';import {monthlyProvisionText} from '../../../reboot/monthly-provision-view.mjs';import {projectPlayer} from '../../player-slice/player_projection.mjs';import {dayOrder} from '../bridge.mjs';
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex'),bridge=fileURLToPath(new URL('../bridge.mjs',import.meta.url)),terminal=fileURLToPath(new URL('../../../reboot/play.mjs',import.meta.url));
export function fixture(){
 let s=startCampaign(1851,{fullWorld:true});s.monthlyProvisionPolicy=true;const money=census(s).money,packets={},dir=mkdtempSync(join(tmpdir(),'monthly-provision-ui-')),file=join(dir,'life.json');
 function capture(tag){
  const before=hash(s);packets[tag]=projectPlayer(s,calendar);assert.equal(hash(s),before);return packets[tag].monthly_provision;
 }
 function observe(tag){
  const r=capture(tag),p=s.people[s.playerId],expected=monthlyProvisionText(p);save(s,file);const before=hash(s);
  const proc=spawnSync(process.execPath,[terminal,file],{input:'provisions\nquit\n',encoding:'utf8',timeout:120000,maxBuffer:12000000});assert.equal(proc.status,0,proc.stdout+proc.stderr);if(expected)assert.ok(proc.stdout.includes(expected));assert.equal(hash(load(file)),before);return r;
 }
 function replay(command,arg,terminalCommand,tag){
  save(s,file);const a=load(file),b=load(file);act(a,terminalCommand);const receipt=dayOrder(b,command,arg);assert.equal(hash(a),hash(b));
  const proc=spawnSync(process.execPath,[bridge,'life','day-'+command,file,arg,'existing'],{encoding:'utf8',timeout:120000,maxBuffer:12000000});assert.equal(proc.status,0,proc.stdout+proc.stderr);assert.equal(JSON.parse(proc.stdout).receipt,receipt);
  s=load(file);assert.equal(hash(s),hash(a));assert.equal(census(s).money,money);capture(tag);return receipt;
 }
 try{
  assert.equal(observe('opening'),undefined);advanceWorld(s,3);const p=s.people[s.playerId];assert.equal(p.cash,6);assert.ok(!p.hungry);
  assert.equal(observe('due').status,'pending');const dueState=structuredClone(s);
  act(s,'idle 95u');assert.equal(capture('stillPending').status,'pending');act(s,'idle 1u');assert.equal(observe('missed').status,'missed');assert.equal(s.people[s.playerId].cash,6);
  s=dueState;act(s,'sleep 6h');while(s.people[s.playerId].locationWard!==3)replay('walk','3','walk 3','arrival');
  assert.ok(s.people[s.playerId].knownSigns?.[12]);const cash=s.people[s.playerId].cash,b=s.firms[12],loaves=b.loaves,at=clockUnits(s);
  replay('buybread','','buybread 1','bought');assert.equal(clockUnits(s),at+2);assert.equal(s.people[s.playerId].cash,cash-3);assert.equal(s.people[s.playerId].foodStock,1);assert.equal(s.firms[12].loaves,loaves-1);assert.equal(capture('bought').status,'pending');
  replay('eat','','eat','fulfilled');assert.equal(observe('fulfilled').status,'fulfilled');assert.equal(clockUnits(s),at+4);
  const after=hash(s),oldId=s.playerId;s.playerId=1;const other=capture('other');assert.equal(other.status,'pending');s.playerId=oldId;assert.equal(hash(s),after);
  const legacy=startCampaign(1851,{fullWorld:false});assert.ok(!('monthly_provision' in projectPlayer(legacy,calendar)));
  return {packets,summary:{money,person:p.name,due:packets.due.monthly_provision,missed:packets.missed.monthly_provision,fulfilled:packets.fulfilled.monthly_provision,cash:cash-3,buyAt:at,saveHash:hash(s)}};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[2]){const {packets,summary}=fixture();for(const [tag,p] of Object.entries(packets))writeFileSync(join(process.argv[2],tag+'.json'),JSON.stringify(p));writeFileSync(join(process.argv[2],'summary.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));}
