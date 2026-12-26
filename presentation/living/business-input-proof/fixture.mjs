import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {startCampaign} from '../../../reboot/campaign-start.mjs';
import {advanceWorld,act,census} from '../../../reboot/game.mjs';
import {clockUnits,calendar} from '../../../reboot/action-time.mjs';
import {save,load} from '../../../reboot/save.mjs';
import {projectPlayer} from '../../player-slice/player_projection.mjs';
import {dayOrder} from '../bridge.mjs';
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const d=JSON.parse(readFileSync(new URL('../../../reboot/industry-local-coal-example.json',import.meta.url),'utf8'));
const bridge=fileURLToPath(new URL('../bridge.mjs',import.meta.url));
export function fixture(){
 let s=startCampaign(1851,{fullWorld:true,extraIndustries:[d]});advanceWorld(s,4);act(s,'idle 6h');
 const buyer=10,owner=s.firms[buyer].owner,supplier=s.industry.facilities.find(x=>x.chain===d.id&&x.stage===2).id;
 const p=()=>s.people[owner],b=()=>s.firms[buyer],f=()=>s.industry.facilities[supplier];
 s.playerId=owner;
 const money=census(s).money,packets={},dir=mkdtempSync(join(tmpdir(),'business-input-native-')),file=join(dir,'life.json');
 const want=(x)=>{const before=hash(s);packets[x]=projectPlayer(s,calendar);assert.equal(hash(s),before);return packets[x].business_inputs.rows.find(r=>r.buyer===buyer);};
 function replay(cmd,arg,tag){
  save(s,file);s=load(file);const initial=hash(s);
  const result=act(s,cmd+' '+arg),expected=hash(s);
  s=load(file);assert.equal(hash(s),initial);
  const receipt=dayOrder(s,cmd,arg);assert.equal(hash(s),expected);
  const proc=spawnSync(process.execPath,[bridge,'life','day-'+cmd,file,arg,'existing'],{encoding:'utf8',timeout:120000,maxBuffer:12000000});assert.equal(proc.status,0,proc.stdout+proc.stderr);
  const packet=JSON.parse(proc.stdout);assert.ok(!packet.error,packet.error);assert.equal(packet.receipt,receipt);
  s=load(file);assert.equal(hash(s),expected);assert.equal(census(s).money,money);
  want(tag);return{result,receipt};
 }
 try{
  assert.equal(p().name,'Mary Lane');assert.equal(b().name,'Fen Railway');
  const row=want('before');assert.equal(row.observed,null);assert.ok(row.canInspect);
  const original=hash(s);assert.throws(()=>dayOrder(s,'buybusinessinput',buyer+' '+supplier+' 1'));assert.equal(hash(s),original);
  const at=clockUnits(s),inspect=replay('inspectbusinessinput',String(buyer),'observed');assert.equal(clockUnits(s),at+2);assert.match(inspect.receipt,/Nothing purchased/);
  const offer=packets.observed.business_inputs.rows.find(r=>r.buyer===buyer).observed.offers.find(o=>o.supplier===supplier);assert.ok(offer.maxAttempt>0);
  // Counter changes after observation are not reflected in projection.
  const snapshot=s;s=structuredClone(s);f().stock.coal=0;assert.deepEqual(want('changed'),packets.observed.business_inputs.rows.find(r=>r.buyer===buyer));const old=hash(s);assert.throws(()=>dayOrder(s,'buybusinessinput',buyer+' '+supplier+' 1'));assert.equal(hash(s),old);s=snapshot;
  const cash=b().cash,sellerCash=f().cash,stock=f().stock.coal,buyerStock=b().stock.coal,personal=p().cash;
  const purchased=replay('buybusinessinput',buyer+' '+supplier+' 1','purchased');assert.equal(clockUnits(s),at+6);assert.equal(b().cash,cash-6);assert.equal(f().cash,sellerCash+6);assert.equal(f().stock.coal,stock-1);assert.equal(b().stock.coal,buyerStock+1);assert.equal(p().cash,personal);assert.equal(packets.purchased.business_inputs.receipt.paid,6);
  const saved=s;s=structuredClone(s);p().locationWard=0;assert.equal(want('remote'),undefined);s=saved;
  const other=s.people.find(q=>q.id!==owner&&q.id!==b().plan?.manager&&!q.dead&&q.age>=18&&q.locationWard===p().locationWard&&q.rep);assert.ok(other);s.playerId=other.id;assert.equal(want('other'),undefined);assert.equal(packets.other.business_inputs.receipt,null);s=saved;s.playerId=owner;
  const normal=startCampaign(1851,{fullWorld:true});assert.ok(!('business_inputs' in projectPlayer(normal,calendar)));
  return {packets,summary:{buyer,supplier,owner,money,at,after:clockUnits(s),cash,closing:b().cash,sellerCash,sellerClosing:f().cash,stock,stockAfter:f().stock.coal,buyerStock,buyerStockAfter:b().stock.coal,personal,offer,inspection:inspect.receipt,purchase:purchased.receipt,saveHash:hash(s)}};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[2]){const x=fixture();for(const [tag,packet] of Object.entries(x.packets))writeFileSync(join(process.argv[2],tag+'.json'),JSON.stringify(packet));writeFileSync(join(process.argv[2],'summary.json'),JSON.stringify(x.summary,null,2));console.log(JSON.stringify(x.summary));}
