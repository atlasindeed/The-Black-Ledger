import assert from 'node:assert/strict';
import {startHistoricalSources} from './historical-source-start.mjs';
import {enableOrdinaryExternal,verifyOrdinaryExternal} from './ordinary-external.mjs';
import {act,advanceWorld,census} from './game.mjs';
import {forced} from './action-time.mjs';
import {save,load} from './save.mjs';
const seed=Number(process.argv[2]),autonomousBids=process.argv[3]==='on',weeks=Number(process.argv[4]||26),s=startHistoricalSources(seed),p=s.people[0],money=census(s).money;
enableOrdinaryExternal(s,{autonomousBids});
const run=cmd=>{for(let i=0;i<20;i++){if(forced(p))act(s,'sleep 8h');const r=act(s,cmd);if(!r?.forcedRest&&!r?.travelOnly)return r;}throw Error('Blocked '+cmd);};
let shifts=0;while(p.cash<240&&shifts<100){try{run('work 10');shifts++;}catch(e){run('next');if(s.week>30)throw e;}}
while(p.locationWard!==7)run('walk 7');
const formed=run('found cloth 7'),b=s.firms[formed.firm];assert.equal(b.market,'cloth');
console.log(JSON.stringify({phase:'actual buyer',seed,autonomousBids,week:s.week,firm:b.id,owner:p.id,cash:b.cash,shifts}));
const snapshot=()=>{const farms=s.industry.chains.filter(c=>c.directSource).map(c=>{const f=s.industry.facilities[c.facilities[0]],q=s.people[f.owner];assert.equal(c.created,c.delivered+(f.stock.flax||0));return {id:f.id,owner:f.owner,location:q.locationWard,home:q.homeWard,workerCount:f.weekly?.length,ask:f.commodityAsk?.price,cash:f.cash,ownerCash:q.cash,stock:f.stock,created:c.created,delivered:c.delivered,wages:c.wages,local:c.businessInputFlow?.quantity||0,localCash:c.businessInputFlow?.paid||0}});const orders=s.industry.forwardOrders.filter(o=>o.kind==='ordinary external freight'&&o.direction!=='outside').map(o=>({id:o.id,facility:o.facility,firm:o.firm,direction:o.direction,owner:o.owner,acceptedBid:o.acceptedBid,quote:o.postedPrice,standingAsk:o.standingAsk,quantity:o.quantity,status:o.status,price:o.price,cartFee:o.cartFee,outsideFee:o.outsideFee,cash:o.cash,orderedWeek:o.orderedWeek,paid:o.paid,workers:o.workers,used:o.used}));return {phase:'settle',seed,autonomousBids,week:s.week,farms,orders,external:s.ordinaryExternal.accounts.filter(a=>a.kind==='processor'||a.kind==='household').map(a=>({id:a.id,cash:a.cash,stock:a.stock,paidWages:a.paidWages,produced:a.produced,consumed:a.consumed})),buyer:{cash:b.cash,stock:b.stock,closed:b.closed,paid:b.lawfulFulfillment?.last?.paid},hungry:s.people.filter(q=>!q.dead&&!q.departed&&q.hungry).length,money:census(s).money};};
for(let n=0;n<weeks;n++){
 if(!b.closed&&p.job==null&&b.cash>=20)try{run('work '+b.id);}catch{}
 run('next');assert.equal(census(s).money,money);assert.ok(verifyOrdinaryExternal(s));
 console.log(JSON.stringify(snapshot()));
}
const file='regional-bid-'+seed+'-'+autonomousBids+'.save';save(s,file);
const q=load(file);assert.deepEqual(q,s);advanceWorld(q,1);advanceWorld(s,1);assert.deepEqual(q,s);assert.equal(census(q).money,money);
console.log(JSON.stringify({phase:'exact replay',seed,autonomousBids,week:q.week,money}));
