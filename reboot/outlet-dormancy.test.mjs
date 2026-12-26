import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,advanceWorld,census} from './game.mjs';import {outletWholesaleView,reviewOutletDormancy} from './industry.mjs';import {pay} from './market.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
function ordinaryStall(){
 const s=start(),p=s.people[0],money=census(s).money;
 const run=cmd=>{for(let i=0;i<30;i++){if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 8h');const r=act(s,cmd);if(!r?.forcedRest&&!r?.travelOnly)return;}throw Error('Blocked '+cmd);};
 for(let i=0;i<30&&p.cash<70;i++)run('work 10');run('next');
 while(p.locationWard!==3)run('walk 3');outletWholesaleView(s,p);while(p.locationWard!==2)run('walk 2');run('openstall');const f=s.industry.facilities.find(x=>x.outlet&&x.owner===p.id);assert.ok(f&&f.cash===60);return {s,p,f,run,money};
}
test('an actual empty unfunded cart suspends after four observed weeks, preserving title and money, then reuses its ID on funded owner recapitalization',()=>{
 const {s,p,f,run,money}=ordinaryStall(),id=f.id,originalOpened=f.outlet.opened;
 // Controlled actual depletion of working capital; no internal cash created.
 pay(f,s.town,f.cash-5,'fixture operating funds spent');assert.equal(f.cash,5);
 for(let i=1;i<=4;i++){run('next');assert.equal(census(s).money,money);assert.equal(f.outlet.dormancyObservation.count,i);assert.equal(f.closed,i===4);}
 assert.equal(f.owner,p.id);assert.equal(f.cash,5);assert.equal(f.outlet.opened,originalOpened);assert.equal(f.outlet.purchased,0);assert.ok(f.outlet.inTransit.length===0);
 assert.ok(s.events.some(e=>e[2].kind==='outlet dormancy'&&e[2].facility===id));
 for(let i=0;i<30&&p.cash<60;i++)run('work 10');
 while(p.locationWard!==3)run('walk 3');outletWholesaleView(s,p);
 const remote=structuredClone(s);assert.throws(()=>act(s,'reopenstall '+id),/local sole dormant outlet/);assert.deepEqual(s,remote);
 while(p.locationWard!==2)run('walk 2');
 // At the first actual review there is no unsold wholesale supply, so
 // the owner cannot recapitalize merely because they have cash.
 if(!p.outletWholesaleObservation.goods.length){const noSupply=structuredClone(s);assert.throws(()=>act(s,'reopenstall '+id),/observed demand\/supply/);assert.deepEqual(s,noSupply);}
 for(let i=0;i<156;i++){
  if(p.outletWholesaleObservation?.week===s.week&&p.outletWholesaleObservation.goods.some(x=>x.quantity>0)&&s.wards[2].production.last.regionalNamed>0&&p.cash>=55)break;
  run('next');for(let j=0;j<30&&p.cash<60;j++)run('work 10');while(p.locationWard!==3)run('walk 3');outletWholesaleView(s,p);while(p.locationWard!==2)run('walk 2');
 }
 assert.ok(p.outletWholesaleObservation?.week===s.week&&p.outletWholesaleObservation.goods.some(x=>x.quantity>0)&&s.wards[2].production.last.regionalNamed>0&&p.cash>=55,'actual later funded reopening opportunity');
 console.log('actual later reopening at week',s.week);const cash=p.cash,unit=s.clock.units,facilities=s.industry.facilities.length;run('reopenstall '+id);
 assert.equal(s.industry.facilities.length,facilities);assert.equal(f.id,id);assert.equal(f.closed,false);assert.equal(f.cash,60);assert.equal(p.cash,cash-55);assert.equal(f.outlet.recapitalized,55);assert.equal(f.outlet.reopenings,1);assert.equal(f.outlet.opened,originalOpened);assert.equal(s.clock.units-unit,4);assert.equal(census(s).money,money);
 const dir=mkdtempSync(join(tmpdir(),'outlet-dormancy-'));try{save(s,join(dir,'s'));assert.deepEqual(load(join(dir,'s')),s);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('actual stock or committed shipments prevent dormancy, regardless of lack of cash',()=>{
 const {s,p,f,money}=ordinaryStall();pay(f,s.town,f.cash-5,'fixture operating funds spent');
 const held=structuredClone(s);const x=held.industry.facilities[f.id];x.stock.eggs=1; // controlled held-stock condition
 for(let i=0;i<5;i++){held.week++;assert.equal(reviewOutletDormancy(held,x),false);}assert.equal(x.closed,false);
 const reserved=structuredClone(s);const y=reserved.industry.facilities[f.id];y.outlet.forwardOrderId=0;
 for(let i=0;i<5;i++){reserved.week++;assert.equal(reviewOutletDormancy(reserved,y),false);}assert.equal(y.closed,false);assert.equal(census(s).money,money);
});
