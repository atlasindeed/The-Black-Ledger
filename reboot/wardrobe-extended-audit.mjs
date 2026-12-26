// Independent unattended wardrobe ledger and lifecycle audit. Exact source,
// actual weekly settlement and saved-state checks; no fixture assets.
import assert from 'node:assert/strict';
import {start,advanceWorld,census} from './game.mjs';
import {verifyPossessions,ownedPossessions} from './possessions.mjs';
import {verifySavings} from './savings.mjs';
import {wardrobeStock,wardrobeDesign} from './wardrobe.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const years=Number(process.argv[2]??200);assert.ok(Number.isSafeInteger(years)&&years>0&&years<=200);
const d=mkdtempSync(join(tmpdir(),'blackwater-wardrobe-audit-'));
let s=start();const money=census(s).money;
try{
 for(let year=1;year<=years;year++){
  advanceWorld(s,52);assert.equal(census(s).money,money);assert.equal(verifyPossessions(s),true);assert.equal(verifySavings(s),true);
  for(const route of s.transport.routes){assert.equal(Object.values(route.shares).reduce((n,v)=>n+v,0),100);for(const id of Object.keys(route.shares))if(id!=='public')assert.ok(s.people[id]&&!s.people[id].dead);}
  for(const b of s.firms){assert.equal(Object.values(b.shares).reduce((n,v)=>n+v,0),100);assert.ok(s.people[b.owner].rep);}
  const f=s.industry.facilities.find(f=>f.chain==='footwear'),a=f?.footwear;
  if(a?.byProduct){
   assert.equal(a.made,a.sold+wardrobeStock(f));assert.equal(a.bought,a.converted+(f.stock.leather||0));
   for(const [key,row] of Object.entries(a.byProduct)){assert.equal(row.made,row.sold+(f.stock[key]||0));assert.equal(row.receipts,row.sold*wardrobeDesign(key).price);}
  }
  if(year%50===0||year===years){save(s,join(d,'save'));const t=load(join(d,'save'));assert.deepEqual(t,s);s=t;}
  if(year===1||year%10===0||year===years)console.log(JSON.stringify({year,week:s.week,money:census(s).money,town:s.town.cash,localTreasury:s.government.cash,region:s.region.cash,outside:s.federal.cash,retired:s.retiredPossessions?.count??0,physical:s.people.reduce((n,p)=>n+ownedPossessions(p).length,0),wardrobe:a?.byProduct??{},reopenings:s.events.filter(e=>e[2].kind==='reopening').length}));
 }
 console.log('PASS '+years+'-year wardrobe invariants and exact checkpoint reopens');
}finally{rmSync(d,{recursive:true,force:true});}
