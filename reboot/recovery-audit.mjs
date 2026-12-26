import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {occupiesCommercialSite} from './property-sites.mjs';
const seed=Number(process.argv[2]||1851),weeks=Number(process.argv[3]||104),s=startCampaign(seed,{fullWorld:true}),opening=census(s).money,dir=mkdtempSync(tmpdir()+'/rec-audit-');
let closure=0,reopening=0,founding=0,firmWeeks=0,receipts=0,wages=0,missed=0,unplaced=0,reloads=0,exits=0;
try{for(let i=1;i<=weeks;i++){
 const before=s.events.length;advanceWorld(s,1);assert.equal(census(s).money,opening);
 for(const [,,e] of s.events.slice(before)){if(e.kind==='closure')closure++;if(e.kind==='reopening')reopening++;if(e.kind==='founding')founding++;if(e.kind==='unpaid industrial departure')exits++;}
 for(const b of s.firms){if(!b.closed){firmWeeks++;if(!occupiesCommercialSite(s,b))unplaced++;}const statement=b.statement;if(statement?.week!==s.week)continue;receipts+=statement.received.sales||0;wages+=(statement.spent.payroll||0)+(statement.spent.shift||0);}
 missed+=s.wards.reduce((n,w)=>n+(w.production?.last?.unmetNamed||0),0);
 if(i%26===0||i===weeks){save(s,dir+'/save');assert.deepEqual(load(dir+'/save'),s);reloads++;console.log(JSON.stringify({seed,weeks:i,money:census(s).money,closure,reopening,founding,firmWeeks,receipts,wages,missed,unplaced,reloads,exits,hungry:s.people.filter(p=>!p.dead&&!p.departed&&p.hungry).length,open:s.firms.filter(b=>!b.closed).length,treasury:s.government.cash,town:s.town.cash,relief:s.government.relief||0}));}
}}finally{rmSync(dir,{recursive:true,force:true});}
