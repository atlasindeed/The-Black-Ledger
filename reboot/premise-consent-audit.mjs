import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import{tmpdir}from'node:os';
const weeks=Number(process.argv[2]||104),seed=Number(process.argv[3]||1851);
let s=startCampaign(seed),money=census(s).money;const d=mkdtempSync(tmpdir()+'/share-audit-');let counts={},sample=[],closures=0,foundings=0,receipts=0,wages=0,openFirmWeeks=0;
try{for(let i=1;i<=weeks;i++){
 const offset=s.events.length;advanceWorld(s,1);assert.equal(census(s).money,money);assert.ok(s.firms.filter(b=>!b.closed).every(b=>s.propertySites.sites.some(x=>x.occupant===b.id)));
 for(const b of s.firms){receipts+=b.statement?.received?.sales||0;wages+=(b.statement?.spent?.shift||0)+(b.statement?.spent?.payroll||0);if(!b.closed)openFirmWeeks++;}
 for(const [week,,e] of s.events.slice(offset)){
  if(e.kind==='closure')closures++;if(e.kind==='founding')foundings++;
  if(e.kind==='premise decision'&&e.outcome==='completed'){
   let k=e.decision==='buypremise'&&e.share<=50?'minority buy':e.decision;counts[k]=(counts[k]||0)+1;
   const actor=s.people[e.actors[0]],decision=actor?.premiseDecisions?.findLast(x=>x.unit===e.unit&&x.firm===e.firm&&x.kind===e.decision);
   if(k==='minority buy'||k==='retirepremise'||k==='reusepremise'||decision?.judgment?.reason==='idle title liquidity preference')sample.push({week,...e,judgment:decision?.judgment});
  }
 }
 if(i%52===0||i===weeks){save(s,d+'/save');let t=load(d+'/save');assert.deepEqual(t,s);s=t;console.log(JSON.stringify({seed,weeks:i,money,counts,closures,foundings,receipts,wages,openFirmWeeks,open:s.firms.filter(b=>!b.closed).length,retired:s.firms.filter(b=>b.premise?.retirement).length,hungry:s.people.filter(p=>!p.dead&&!p.departed&&p.hungry).length,sample:sample.slice(0,30)}));}
}}finally{rmSync(d,{recursive:true,force:true})}
