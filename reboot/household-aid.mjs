// Ordinary voluntary adult family assistance. Fixed basic need amount, actual
// shared contact/time, independent consent, existing personal money only.
import {known,venueFor} from './social.mjs';
import {clockUnits,forced,isOccupied,calendar} from './action-time.mjs';
import {actionUnits} from './action-time.mjs';
import {pay} from './market.mjs';
import {Rng} from './vendor/rng.mjs';
const amount=4;
const adult=p=>p&&!p.dead&&!p.departed&&p.age>=18&&!!p.rep&&!p.sick&&!forced(p);
const closeFamily=(p,q)=>(p.partner===q.id&&q.partner===p.id)||(p.parents||[]).includes(q.id)||(q.parents||[]).includes(p.id)||(p.parents||[]).some(id=>(q.parents||[]).includes(id));
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
export function requestFamilyAid(s,p,line,advance){
 const [cmd,arg,extra]=line.trim().split(/\s+/),q=s.people[Number(arg)],now=clockUnits(s);
 check(cmd==='askfamilyaid'&&arg!=null&&extra==null&&Number.isSafeInteger(Number(arg)),'Choose one known adult family contact');
 check(s.people[p?.id]===p&&adult(p)&&adult(q)&&p.id!==q.id&&closeFamily(p,q)&&known(p,q)&&known(q,p)&&p.locationWard===q.locationWard&&!isOccupied(p,now)&&!isOccupied(q,now)&&venueFor(s,q)!=null,'Discuss basic assistance with a known, present and available adult family contact');
 check(p.cash<=8,'This modest assistance is for immediate basic needs');
 check(!p.familyAid?.some(x=>x.direction==='received'&&x.requestWeek===s.week),'One ordinary family assistance request per week');
 const requestWeek=s.week,ward=p.locationWard,donorName=q.name,recipientName=p.name;
 advance(p,{action:'meet',people:[q.id]},actionUnits('meet'));
 check(clockUnits(s)===now+actionUnits('meet')&&adult(p)&&adult(q)&&p.locationWard===ward&&q.locationWard===ward,'The ordinary family conversation was interrupted');
 // The actual relative decides independently; a refusal never discloses
 // private funds, threshold, preferences or a reason. No score or reward.
 const rng=new Rng((q.personalitySeed??q.id)^Math.imul(p.id+1,0x9e3779b1)^Math.imul(calendar(s).day+137,0x85ebca6b));
 const accepted=p.cash<=8&&q.cash>=16+amount&&!q.familyAid?.some(x=>x.direction==='given'&&x.status==='given'&&x.week===s.week)&&rng.next()>=.25;
 const paid=accepted?pay(q,p,amount,'voluntary household aid'):0,status=accepted?'given':'declined';
 const receipt={direction:'received',person:q.id,name:donorName,requestWeek,week:s.week,unit:clockUnits(s),ward,status,paid};
 const outgoing={...receipt,direction:'given',person:p.id,name:recipientName};
 (p.familyAid??=[]).push(receipt);(q.familyAid??=[]).push(outgoing);
 return receipt;
}
