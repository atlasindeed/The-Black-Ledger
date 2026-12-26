// Observer works unchanged on control and candidate; no simulated actions
// beyond normal unattended time, no fixture injection.
import assert from 'node:assert/strict';
import {startCampaign} from "./campaign-start.mjs";
import {advanceWorld,census} from "./game.mjs";
import {save,load} from "./save.mjs";
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
const [weeksStr='104',seedStr='1851',mode='full']=process.argv.slice(2);
const weeks=Number(weeksStr),seed=Number(seedStr);assert(weeks>0&&Number.isSafeInteger(weeks));assert(Number.isSafeInteger(seed));
let s=startCampaign(seed,{fullWorld:mode==='full'});const money=census(s).money;
const out={seed,mode,weeks:0,closures:0,reopens:0,foundings:0,receipts:0,wages:0,openFirmWeeks:0,unplacedFirmWeeks:0,unplacedReceipts:0,unplacedWages:0,unplacedIds:[],exactReloads:0};
const seen=new Set(),d=mkdtempSync(tmpdir()+'/physical-audit-');
try{
 for(let i=1;i<=weeks;i++){
  const offset=s.events.length;
  advanceWorld(s,1);assert.equal(census(s).money,money);out.weeks=i;
  for(const [, ,e] of s.events.slice(offset)){
   if(e.kind==='closure')out.closures++;
   if(e.kind==='reopening')out.reopens++;
   if(e.kind==='founding')out.foundings++;
  }
  for(const b of s.firms){
   const r=b.statement?.received?.sales||0,w=(b.statement?.spent?.payroll||0)+(b.statement?.spent?.shift||0);
   out.receipts+=r;out.wages+=w;
   if(!b.closed){out.openFirmWeeks++;
    if(!s.propertySites.sites.some(x=>x.occupant===b.id&&x.ward===b.ward)){
     out.unplacedFirmWeeks++;out.unplacedReceipts+=r;out.unplacedWages+=w;seen.add(b.id);
    }
   }
  }
  if(i%52===0){save(s,d+'/save');const t=load(d+'/save');assert.deepEqual(t,s);out.exactReloads++;s=t;}
  if(i%52===0||i===weeks)console.log(JSON.stringify({...out,unplacedIds:[...seen],money,open:s.firms.filter(b=>!b.closed).length,firms:s.firms.length,town:s.town.cash,hungry:s.people.filter(p=>!p.dead&&!p.departed&&p.hungry).length}));
 }
}finally{rmSync(d,{recursive:true,force:true});}
