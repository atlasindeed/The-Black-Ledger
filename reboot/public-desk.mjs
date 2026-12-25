// Bounded ordinary municipal desk: one actual named clerk, no social promotion,
// no private records, and no changed petition eligibility or financial outcome.
import {calendar,clockUnits,forced,isOccupied} from './action-time.mjs';
import {actionUnits} from './action-time.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const eligible=p=>alive(p)&&p.civicJob==='clerk'&&p.age>=18&&p.age<70&&!p.rep&&p.job==null&&p.industryJob==null&&p.transitJob==null&&!p.wardJob;
const topics=new Set(['works','relief','education']);
export const publicDeskClerk=(s,p)=>eligible(p)&&s.government?.publicDesk?.clerk===p.id;
// Called at opening or a weekly boundary before any new commute reservation.
// No move of a clerk, reassigned employment, or generated person.
export function choosePublicDesk(s){
 if(!s.government)return;
 const old=s.people[s.government.publicDesk?.clerk];
 if(publicDeskClerk(s,old))return;
 const q=s.people.find(p=>eligible(p)&&(p.homeWard==null||p.locationWard===p.homeWard));
 if(q)s.government.publicDesk={clerk:q.id,since:s.week};
 else delete s.government.publicDesk;
}
export function publicDeskSlot(s,p){
 const now=clockUnits(s),q=s.people[s.government?.publicDesk?.clerk],a=q?.schedule?.current;
 if(!alive(p)||p.locationWard!==0||!publicDeskClerk(s,q)||q.sick||q.locationWard!==0||!a||a.action!=='work'||a.firm!=='civic:clerk'||a.publicDesk!==true||a.until-now<actionUnits('meet'))return null;
 if(s.people.some(a=>a.schedule?.current?.until>now&&(a.schedule.current.publicDeskVisitor===q.id||a.schedule.current.impactResponse?.clerk===q.id)))return null;
 return q;
}
export function publicDeskView(s,p){
 if(s.people[p?.id]!==p)throw Error('Choose an actual visitor');
 const q=publicDeskSlot(s,p);
 return ['PUBLIC SERVICE DESK · ordinary works, relief and education information',
 ...(p.locationWard!==0?['Visit Old Borough to observe actual desk availability.']:q?['Available now: '+q.name+' · public clerk']:['No clerk available at the observed desk now.']),
 ...(p.publicDeskReceipts??[]).map(r=>r.clerkName+' · '+r.topic+' · received unit '+r.unit+' · ordinary information only')].join('\n');
}
export function consultPublicDesk(s,p,topic,advance){
 if(!topics.has(topic))throw Error('Choose works, relief or education');
 const q=visitDesk(s,p,advance);
 const r={clerk:q.id,clerkName:q.name,role:'public clerk',topic,ward:0,unit:clockUnits(s),notice:'ordinary information only; the existing petition is separate'};
 p.publicDeskReceipts??=[];p.publicDeskReceipts.push(r);return r;
}

export function visitDesk(s,p,advance){
 if(s.people[p?.id]!==p||!alive(p)||p.age<18||!p.rep||p.sick||forced(p)||isOccupied(p,clockUnits(s)))throw Error('The visitor is unavailable');
 const q=publicDeskSlot(s,p);if(!q||q.id===p.id)throw Error('No actual available public clerk; visit the desk during its service hours');
 const now=clockUnits(s),reservation=q.schedule.current;
 // The clerk is already working a real reserved service window. Only the
 // visitor receives a new meeting reservation; the clock advances the clerk's
 // original work concurrently, once, without a second attendance credit.
 advance(p,{action:'meet',publicDeskVisitor:q.id},actionUnits('meet'));
 if(clockUnits(s)!==now+actionUnits('meet')||!alive(p)||p.locationWard!==0||!publicDeskClerk(s,q)||q.locationWard!==0||q.schedule.last?.unit!==reservation.until||q.schedule.last?.action!=='work'||q.schedule.last?.firm!=='civic:clerk')throw Error('The public desk conversation was interrupted');
 return q;
}
