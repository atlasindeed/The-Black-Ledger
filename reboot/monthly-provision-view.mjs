// Actor-owned read-only provision record. No stock, cash or other person is
// queried. A recorded fulfillment proves held food actually consumed, not
// necessarily purchased by this actor, so no unsupported price is displayed.
import {timeOf} from './action-time.mjs';
const stamp=u=>{const t=timeOf(u);return {unit:u,week:t.week,weekday:t.weekday,hour:t.hour,minute:t.minute};};
export function monthlyProvisionView(p){
 const r=p.monthlyProvision;
 if(!r||!['pending','missed','fulfilled'].includes(r.status))return null;
 return {status:r.status,due:stamp(r.dueUnit),deadline:stamp(r.deadline),...(Number.isSafeInteger(r.missedAt)?{missed:stamp(r.missedAt)}:{}),...(Number.isSafeInteger(r.fulfilledAt)?{fulfilled:stamp(r.fulfilledAt)}:{})};
}
export function monthlyProvisionText(p){
 const r=monthlyProvisionView(p);if(!r)return '';
 const at=t=>'week '+t.week+' day '+t.weekday+' '+String(t.hour).padStart(2,'0')+':'+String(t.minute).padStart(2,'0');
 const base='YOUR MONTHLY PROVISION · due '+at(r.due)+' · deadline '+at(r.deadline);
 if(r.status==='pending')return base+' · pending: acquire/consume a held serving in ordinary time. No automatic purchase.';
 if(r.status==='missed')return base+' · missed '+at(r.missed)+'; obtain and consume actual food to recover.';
 return base+' · fulfilled: held serving consumed '+at(r.fulfilled)+(r.missed?' (after missed deadline)':'')+'.';
}
