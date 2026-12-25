// Records actual settled impacts of existing abstract fictional encounters.
// No new offence choices or methods, target advice, probabilities or plans.
import {clockUnits,forced,isOccupied,calendar} from './action-time.mjs';
import {actionUnits} from './action-time.mjs';
import {publicDeskSlot} from './public-desk.mjs';
import {requestFamilyAid} from './household-aid.mjs';
import {travelPlan} from './mobility.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
export function snapshotImpact(account,item=null){return {cash:account.cash,quantity:item?account.stock?.[item]||0:0};}
export function recordImpact(s,{target,subject=null,kind,accountType,firm=null,item=null,before,stock=target.stock}){
 const cashLoss=Math.max(0,before.cash-target.cash),quantity=item?Math.max(0,before.quantity-(stock?.[item]||0)):0;
 if(!cashLoss&&!quantity)return;
 const sequence=(target.incidentSequence??0)+1;target.incidentSequence=sequence;
 const incident={id:'impact-'+accountType+'-'+(firm??subject?.id??'bank')+'-'+sequence,week:s.week,unit:s.clock?clockUnits(s):null,
  accountType,firm,accountName:target.name??'Blackwater Mutual Bank',subject:subject?.id??null,subjectName:subject?.name??null,
  kind,cashLoss,cashAfter:target.cash,...(quantity?{stockLoss:{item,quantity,remaining:stock?.[item]||0}}:{}),visibility:'affected-account-holder',
  householdAtEntry:subject?{dependents:(subject.children||[]).filter(id=>alive(s.people[id])&&s.people[id].age<18).length,
    partner:alive(s.people[subject.partner])?subject.partner:null}:null,responses:[]};
 // Named account's existing asset balance is authoritative; no extra transfer.
 const list=target.incidentImpacts??=[];list.push(incident);
 if(subject)subject.incidentAware=true;
 // Bounded active history per account; older itemized records become a
 // subject-specific historical aggregate (not an accessible live claim).
 if(list.length>128){const old=list.shift(),key=String(old.subject??'unassigned'),archive=target.incidentArchive??={};const a=archive[key]??={count:0,cashLoss:0,stockLoss:{}};a.count++;a.cashLoss+=old.cashLoss;if(old.stockLoss)a.stockLoss[old.stockLoss.item]=(a.stockLoss[old.stockLoss.item]||0)+old.stockLoss.quantity;}
 return incident;
}
function deskFree(s,q){const now=clockUnits(s);return !s.people.some(a=>a.schedule?.current?.until>now&&(a.schedule.current.publicDeskVisitor===q.id||a.schedule.current.impactResponse?.clerk===q.id));}
function validate(s,p){if(s.gameOver||!alive(p)||s.people[p.id]!==p||p.age<18||!p.rep)throw Error('The affected adult is unavailable');}
function knownImpacts(s,p){validate(s,p);if(!p.incidentAware)return [];return [...(p.incidentImpacts||[]),...s.firms.flatMap(b=>(b.incidentImpacts||[]).filter(i=>i.subject===p.id))].filter(i=>i.subject===p.id);}
export function impactView(s,p){
 const cases=knownImpacts(s,p),q=publicDeskSlot(s,p);
 const archives=[p,...s.firms].map(a=>a.incidentArchive?.[String(p.id)]).filter(Boolean);
 return ['OWN LOSS RECORD · confirmed account impacts only; no private third-party case information',
  ...cases.flatMap(i=>[i.id+' · week '+i.week+' · '+i.accountName+' · '+i.kind,
  '  Net cash loss: '+i.cashLoss+'d · affected account after loss: '+i.cashAfter+'d'+(i.stockLoss?' · stock lost: '+i.stockLoss.quantity+' '+i.stockLoss.item+' · remaining '+i.stockLoss.remaining:''),
  ...(i.firm!=null&&s.firms[i.firm]?.owner===p.id?['  Current owned business: '+(s.firms[i.firm].closed?'closed':'open')+' · '+s.firms[i.firm].cash+'d cash (not proof that the loss caused subsequent changes).']:[]),
  ...(i.householdAtEntry?['  At entry: '+i.householdAtEntry.dependents+' minor dependents in affected adult’s family (not a measured loss of support).']:[]),
  ...i.responses.map(r=>'  '+r.kind+' · '+r.status+' · '+(r.name||r.clerkName||'own decision')+(r.paid?' · '+r.paid+'d voluntary assistance':''))]),
  ...(archives.length?['Older archived impacts: '+archives.reduce((n,a)=>n+a.count,0)+' · '+archives.reduce((n,a)=>n+a.cashLoss,0)+'d historical net losses; no longer individually actionable.']:[]),
  ...(q?['Public desk available: '+q.name]:['Public desk not currently observed available.']),
  'impactreport ID · personally report confirmed loss; impactaid ID PERSON · request ordinary basic family assistance; impactdefer ID · record own decision without further action.'].join('\n');
}
export function runImpact(s,p,line,advance){
 const words=line.trim().split(/\s+/),[cmd,id,person]=words;
 if(!['impactreport','impactaid','impactdefer'].includes(cmd)||words.length!==(cmd==='impactaid'?3:2))throw Error('Choose an accessible settled impact and response');
 const i=knownImpacts(s,p).find(x=>x.id===id);if(!i)throw Error('No accessible settled impact');
 if(p.sick||forced(p)||isOccupied(p,clockUnits(s)))throw Error('The affected adult is occupied');
 if(cmd==='impactaid'){
  // Do not override ordinary assistance eligibility/consent. An actual family
  // conversation may be refused; only a completed receipt is linked here.
  if(i.responses.some(r=>r.kind==='ordinary family assistance'&&r.week===s.week))throw Error('This incident already has an assistance response this week');
  const r=requestFamilyAid(s,p,'askfamilyaid '+person,advance);
  const receipt={kind:'ordinary family assistance',...r};i.responses.push(receipt);return receipt;
 }
 if(i.responses.some(r=>r.kind==='public loss report'||r.kind==='defer')&&cmd==='impactdefer')throw Error('This incident already has a recorded decision');
 const now=clockUnits(s);
 if(cmd==='impactdefer'){
  advance(p,{action:'prepare'},actionUnits('prepare'));
  if(!alive(p)||s.people[p.id]!==p||clockUnits(s)!==now+actionUnits('prepare'))return {status:'interrupted'};
  const r={kind:'defer',week:s.week,unit:clockUnits(s),status:'no further response chosen'};i.responses.push(r);return r;
 }
 if(i.responses.some(r=>r.kind==='public loss report'))throw Error('This impact was already reported');
 const q=publicDeskSlot(s,p);if(!q||q.id===p.id||!deskFree(s,q))throw Error('No actual available public clerk; visit Old Borough during desk hours');
 const reservation=q.schedule.current;
 advance(p,{action:'meet',publicDeskVisitor:q.id},actionUnits('meet'));
 if(clockUnits(s)!==now+actionUnits('meet')||!alive(p)||s.people[p.id]!==p||p.locationWard!==0||q.locationWard!==0||q.schedule.last?.unit!==reservation.until||q.schedule.last?.firm!=='civic:clerk')return {status:'interrupted'};
 const r={kind:'public loss report',clerk:q.id,clerkName:q.name,week:s.week,unit:clockUnits(s),status:'received; no automatic prosecution or recovery'};
 i.responses.push(r);return r;
}
// Optional autonomous response policy. The public player-facing actions remain
// unrestricted by personality; this simply lets NPCs prioritize their own
// known losses, after food/work/rest, in a genuine ordinary free-time slot.
// No automatic move, disclosures, forced contact, payment or finding of guilt.
export function chooseIncidentResponse(s,p,{beforeWork=false}={}){
 if(s.gameOver||!s.incidentResponsePolicy||p.id===s.playerId||!p.rep||p.age<18||!alive(p)||!p.incidentAware)return null;
 const i=knownImpacts(s,p).find(i=>!i.responses.some(r=>r.kind==='defer'||r.kind==='public loss report'));
 if(!i)return null;
 const q=publicDeskSlot(s,p);
 const wantsReport=(p.traits?.pride??0)+(p.traits?.wrath??0)>.65;
 if(beforeWork){
  const t=calendar(s);
  if(!wantsReport||t.weekday>5||t.dayUnit<32||t.dayUnit>52)return null;
  if(p.locationWard!==0&&s.transport){const trip=travelPlan(s,p,0,'walk');if(trip)return trip;}
  if((!q||!deskFree(s,q))&&p.locationWard===0)return {action:'idle',units:1};
 }
 if(wantsReport&&q&&q.id!==p.id&&deskFree(s,q))return {action:'meet',units:actionUnits('meet'),impactResponse:{id:i.id,kind:'public loss report',clerk:q.id,reservationEnd:q.schedule.current.until}};
 if(!beforeWork&&!wantsReport)return {action:'prepare',units:actionUnits('prepare'),impactResponse:{id:i.id,kind:'defer'}};
 // A wanted report waits for a real opportunity. No fabricated appointment.
 return null;
}
export function completeIncidentResponse(s,p,cur){
 const pending=cur.impactResponse;if(!pending||!alive(p)||s.people[p.id]!==p)return;
 const i=knownImpacts(s,p).find(i=>i.id===pending.id);if(!i)return;
 if(i.responses.some(r=>r.kind===pending.kind))return;
 if(pending.kind==='defer'){i.responses.push({kind:'defer',week:s.week,unit:clockUnits(s),status:'no further response chosen'});return;}
 const q=s.people[pending.clerk];
 if(!alive(q)||q.locationWard!==0||p.locationWard!==0||q.civicJob!=='clerk'||s.government.publicDesk?.clerk!==q.id)return;
 // complete() processes actors sequentially; the clerk may still have a
 // reservation ending now, or the identical real completed work slot.
 const actual=q.schedule?.current?.firm==='civic:clerk'&&q.schedule.current.until===pending.reservationEnd||q.schedule?.last?.firm==='civic:clerk'&&q.schedule.last.unit===pending.reservationEnd;
 if(actual)i.responses.push({kind:'public loss report',clerk:q.id,clerkName:q.name,week:s.week,unit:clockUnits(s),status:'received; no automatic prosecution or recovery'});
}
