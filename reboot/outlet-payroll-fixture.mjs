import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {outletWholesaleView,outletPayrollQuote} from './industry.mjs';
import {pay} from './market.mjs';
export function stockFixture(){
 const s=start(),p=s.people[0],money=census(s).money;
 const run=cmd=>{for(let i=0;i<30;i++){if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 8h');const r=act(s,cmd);if(!r?.forcedRest&&!r?.travelOnly)return r;}throw Error('Blocked '+cmd);};
 for(let i=0;i<30&&p.cash<70;i++)run('work 10');run('next');
 while(p.locationWard!==3)run('walk 3');outletWholesaleView(s,p);while(p.locationWard!==2)run('walk 2');run('openstall');
 const f=s.industry.facilities.find(x=>x.outlet&&x.owner===p.id);assert.ok(f);
 for(let i=0;i<36&&!f.outlet.inTransit.length;i++)run('next');
 assert.ok(f.outlet.inTransit.length>0&&f.outlet.purchased>0,'actual paid shipment, not invented inventory');
 const qty=f.outlet.inTransit.reduce((n,x)=>n+x.quantity,0),before=f.outlet.arrived;
 if(f.cash>5)pay(f,s.town,f.cash-5,'controlled operating expense');
 run('next');assert.equal(f.outlet.arrived-before,qty);assert.ok(Object.values(f.stock).some(x=>x>0));assert.equal(f.closed,false);assert.notEqual(f.outlet.openForWeek,s.week);
 while(p.locationWard!==2)run('walk 2');
 for(let i=0;i<10&&p.cash<6;i++)run('work 10');
 run('sleep 8h');assert.ok(outletPayrollQuote(s,p,f).eligible);
 return {s,p,f,run,money};
}
