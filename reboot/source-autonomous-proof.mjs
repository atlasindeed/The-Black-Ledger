import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {enableOrdinarySources} from './source-land.mjs';import {act,advanceWorld,census} from './game.mjs';import {forced} from './action-time.mjs';import {save,load} from './save.mjs';
const seed=+process.argv[2],s=startCampaign(seed),p=s.people[0],money=census(s).money;enableOrdinarySources(s);
const run=c=>{for(let n=0;n<20;n++){if(forced(p))act(s,'sleep 8h');const r=act(s,c);if(!r?.forcedRest&&!r?.travelOnly)return r;}throw Error('Blocked '+c);};
let shifts=0;while(p.cash<240&&shifts<100){try{run('work 10');shifts++;}catch(e){run('next');if(s.week>30)throw e;}}
while(p.locationWard!==5)run('walk 5');const formed=run('found cloth 5'),b=s.firms[formed.firm];assert.equal(b.market,'cloth');console.log(JSON.stringify({phase:'actual buyer',seed,week:s.week,firm:b.id,owner:p.id,cash:b.cash,shifts}));
for(let n=0;n<26;n++){const offset=s.events.length;
 if(!b.closed&&p.job==null&&b.cash>=20)try{run('work '+b.id);}catch{}run('next');
 assert.equal(census(s).money,money);
 const events=s.events.slice(offset).filter(e=>['ordinary source decision','ordinary source observation','local business input'].includes(e[2].kind));
 const founders=s.industry.chains.filter(c=>c.directSource).map(c=>{const f=s.industry.facilities[c.facilities[0]];return {id:f.id,owner:f.owner,name:f.name,land:f.sourceLand,cash:f.cash,stock:f.stock,workers:f.workers,created:c.created,wages:c.wages,flow:c.businessInputFlow};});
 console.log(JSON.stringify({phase:'settle',week:s.week,buyerCash:b.cash,closed:b.closed,founders,events,regionFlax:s.region.stock.flax}));
 if(founders.some(x=>x.flow?.paid>0)){assert.ok(founders.every(x=>x.owner!==p.id));break;}
}
save(s,'source-npc-'+seed+'.save');assert.deepEqual(load('source-npc-'+seed+'.save'),s);console.log(JSON.stringify({done:true,week:s.week,money,farms:s.industry.chains.filter(c=>c.directSource).map(c=>({owner:s.industry.facilities[c.facilities[0]].owner,created:c.created,paid:c.businessInputFlow?.paid,wages:c.wages}))}));
