// One ordinary sixpence outlet life produces the actual projection packets
// used by both the browser/bridge checks and the native Daybook proof.
import assert from 'node:assert/strict';
import {start,act,census} from '../../reboot/game.mjs';
import {calendar,clockUnits} from '../../reboot/clock.mjs';
import {forced} from '../../reboot/action-time.mjs';
import {outletPortfolioView,outletReopeningQuote,outletWholesaleView} from '../../reboot/industry.mjs';
import {pay} from '../../reboot/market.mjs';
import {save,load} from '../../reboot/save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {dayOrder} from './bridge.mjs';
export function outletDaybookScenario(){
 const s=start(),p=s.people[s.playerId],money=census(s).money,packets={};
 assert.equal(p.cash,6);
 const capture=(name,state=s)=>{const before=structuredClone(state),viewer=state.people[state.playerId];assert.deepEqual(outletPortfolioView(state,viewer),outletPortfolioView(state,viewer));assert.deepEqual(state,before,'portfolio projection must be read-only');packets[name]=projectPlayer(state,calendar);return packets[name].own_outlets;};
 const row=(tag,id)=>packets[tag].own_outlets.owned.find(x=>x.id===id);
 const run=cmd=>{for(let i=0;i<30;i++){if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 8h');const r=act(s,cmd);if(!r?.forcedRest&&!r?.travelOnly)return;}throw Error('Blocked '+cmd);};
 const walk=ward=>{for(let i=0;i<20&&p.locationWard!==ward;i++)run('walk '+ward);assert.equal(p.locationWard,ward);};
 const blocked=(name,id,message)=>{const before=structuredClone(s);assert.throws(()=>dayOrder(s,name,String(id)),message);assert.deepEqual(s,before);};
 assert.deepEqual(capture('fresh').owned,[]);
 assert.equal(packets.fresh.own_outlets.notice,null);
 for(let i=0;i<30&&p.cash<70;i++)run('work 10');run('next');walk(3);
 assert.ok(capture('beforeNotice').canObserve);assert.equal(packets.beforeNotice.own_outlets.notice,null);
 assert.ok(s.outletSupplyBulletin?.goods.length>0,'actual weekly board exists');
 const observedTerminal=structuredClone(s),at=clockUnits(s),cash=p.cash;
 outletWholesaleView(observedTerminal,observedTerminal.people[observedTerminal.playerId]);
 assert.match(dayOrder(s,'wholesalenotices',''),/posted wholesale notice/);
 assert.deepEqual(s,observedTerminal,'GUI reads the same terminal notice');assert.equal(clockUnits(s),at);assert.equal(p.cash,cash);
 const firstNotice=capture('observedNotice');assert.ok(firstNotice.notice.current&&firstNotice.notice.goods.length>0);
 walk(2);run('openstall');const f=s.industry.facilities.find(x=>x.outlet&&x.owner===p.id),id=f.id,titleWeek=f.outlet.opened;
 assert.ok(f&&f.cash===60);capture('founded');
 assert.equal(row('founded',id).share,100);assert.equal(row('founded',id).cash,60);assert.equal(row('founded',id).status,'idle');
 assert.equal(row('founded',id).reopening.available,false);assert.equal(row('founded',id).titleWeek,titleWeek);
 blocked('wholesalenotices','',/Visit Market Ward/);
 // Explicit controlled outflow, same narrow existing lifecycle fixture:
 // establish the dormant case without creating or deleting any money.
 pay(f,s.town,f.cash-5,'fixture operating funds spent');
 for(let i=1;i<=4;i++){run('next');assert.equal(f.closed,i===4);assert.equal(census(s).money,money);}
 capture('dormant');assert.equal(row('dormant',id).status,'dormant');assert.equal(row('dormant',id).cash,5);assert.equal(row('dormant',id).reopening.cost,55);assert.equal(row('dormant',id).reopening.available,false);assert.equal(packets.dormant.own_outlets.notice.current,false);
 // An ordinary other adult sees neither this title/account nor the owner's
 // observed board merely because a packet is requested for their life.
 const stranger=s.people.find(q=>q.id!==p.id&&!q.dead&&!q.departed&&q.age>=18&&!q.outletWholesaleObservation&&!(f.shares[q.id]>0));
 assert.ok(stranger);const outsider=structuredClone(s);outsider.playerId=stranger.id;
 const other=capture('outsider',outsider);assert.ok(!other.owned.some(x=>x.id===id));assert.equal(other.notice,null);
 const otherBefore=structuredClone(outsider);assert.throws(()=>dayOrder(outsider,'reopenstall',String(id)),/your own recorded/);assert.deepEqual(outsider,otherBefore);
 // Visit the notice, then return to the actual outlet district. Genuine
 // market weeks are allowed to settle if supply is not currently published.
 for(let i=0;i<30&&p.cash<60;i++)run('work 10');walk(3);
 dayOrder(s,'wholesalenotices','');capture('remote');
 assert.equal(row('remote',id).reopening.available,false);assert.match(row('remote',id).reopening.reason,/Visit your outlet district/);
 blocked('reopenstall',id,/Visit your outlet district/);
 walk(2);
 if(!p.outletWholesaleObservation.goods.length){capture('noSupply');assert.match(row('noSupply',id).reopening.reason,/notice with actual unsold lots/);blocked('reopenstall',id,/notice with actual unsold lots/);}
 for(let i=0;i<156;i++){
  if(forced(p))run('sleep 8h');
  if(outletPortfolioView(s,p).owned.find(x=>x.id===id).reopening.available)break;
  run('next');for(let j=0;j<30&&p.cash<60;j++)run('work 10');
  walk(3);dayOrder(s,'wholesalenotices','');walk(2);
 }
 capture('ready');assert.equal(row('ready',id).reopening.available,true,'actual funded reopening opportunity');
 assert.equal(row('ready',id).reopening.eligible,outletReopeningQuote(s,p,f).eligible);
 assert.equal(row('ready',id).reopening.durationUnits,4);
 const readyState=structuredClone(s),terminal=structuredClone(s),facilities=s.industry.facilities.length,beforeCash=p.cash,beforeUnit=clockUnits(s);
 act(terminal,'reopenstall '+id);
 const receipt=dayOrder(s,'reopenstall',String(id));
 assert.match(receipt,/55d; existing title retained/);
 assert.deepEqual(s,terminal,'Daybook action has the exact terminal result');
 assert.equal(s.industry.facilities.length,facilities);assert.equal(p.cash,beforeCash-55);assert.equal(clockUnits(s),beforeUnit+4);assert.equal(census(s).money,money);
 capture('reopened');assert.equal(row('reopened',id).cash,60);assert.notEqual(row('reopened',id).status,'dormant');assert.equal(row('reopened',id).titleWeek,titleWeek);assert.equal(row('reopened',id).reopenings,1);
 const dir=mkdtempSync(join(tmpdir(),'outlet-daybook-save-'));try{save(s,join(dir,'world'));assert.deepEqual(load(join(dir,'world')),s);}finally{rmSync(dir,{recursive:true,force:true});}
 return {packets,readyState,reopenedState:s,fixture:{id,name:f.name,receipt,titleWeek,money,beforeCash,afterCash:p.cash,beforeUnit,afterUnit:clockUnits(s),noticeWeek:packets.ready.own_outlets.notice.week,week:s.week}};
}
