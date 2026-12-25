// Reusable, fictional workplace assignment record. No force, collection,
// targeted criminal conduct or special action advantages. Templates describe
// ordinary duties; the existing lawful work path settles the actual wage.
import { lawfulStandaloneFirm } from './market.mjs';
import {unappointed,soleFirmEmployment} from './employment.mjs';
import { known, venueFor } from './social.mjs';
import { calendar, clockUnits, forced, isOccupied } from './action-time.mjs';
import { actionUnits,WORK_DAYS_PER_WEEK } from './action-time.mjs';
import {event} from "./actor-records.mjs";
import { Rng } from './vendor/rng.mjs';

import {ASSIGNMENT_ROLES,sceneArchetypeFor,assignmentRoleCatalog} from './assignment-roles.mjs';
export {ASSIGNMENT_ROLES,assignmentRoleCatalog};
export const ASSIGNMENT_COMMANDS=new Set(['askduty','asksupplement','dutyshift','reviewduty','closeconcern','seekconcern','declineduty']);
const alive=p=>!!p&&!p.dead&&!p.departed;
// Shared contract is for already detailed actors (rep); coarse NPCs do not
// gain a separate scheduler or access to detailed offers.
const adult=p=>alive(p)&&p.age>=18&&!!p.rep&&!p.sick&&!forced(p);
// First supplemental slice: an actual standing ordinary firm job has reliable
// weekday scheduled attendance. Civic/industry/transit/coarse jobs are not
// assumed equivalent, and employee overtime at the same employer is excluded.
const supplementMatches=(s,p,rec,b)=>{const standing=soleFirmEmployment(s,p);return !!standing&&standing.id===rec.standingFirm&&standing.id!==b.id&&standing.owner!==b.owner&&lawfulStandaloneFirm(b);};
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const ward=(s,b)=>s.wards.findIndex(w=>w.name===b?.ward);
// Fictional contexts are ordinary paid presence at already modeled venues,
// halls, warehouses or offices. No actual enforcement, collection, weapons,
// illicit supply or fraud procedures are added. The original abstract game
// shift consequences apply; no special access or optimized behavior.
const roleAllows=(b,role)=>lawfulStandaloneFirm(b)&&role.markets.includes(b.market)||
  !!b.house&&!b.corporate&&role.fictionalMarkets.includes(b.market);
const roleEligible=(p,b,role,eligible)=>eligible(p,b)&&(!role.requiresSchool||!!p.school);
const roleFirm=(s,q,role,lawfulOnly=false)=>s.firms.find(b=>b.owner===q.id&&!b.closed&&roleAllows(b,role)&&(!lawfulOnly||lawfulStandaloneFirm(b)));
const contact=(s,p,q)=>adult(p)&&adult(q)&&p.id!==q.id&&!isOccupied(p,clockUnits(s))&&!isOccupied(q,clockUnits(s))&&p.locationWard===q.locationWard&&known(p,q)&&known(q,p)&&venueFor(s,q)!=null;
function response(s,q,p,salt){
  // An independent, deterministic game decision. Not a visible score, not a
  // persuasion modifier. The actor cannot purchase or force acceptance.
  const rng=new Rng((q.personalitySeed??q.id)^Math.imul(p.id+1,0x9e3779b1)^Math.imul(calendar(s).day+salt,0x85ebca6b));
  return rng.next()>=.22;
}
const disclosed=r=>r.disclosed===true||r.offeredUnit!=null;
const get=(p,id)=>p.dutyRecords?.find(r=>r.id===id);
const all=p=>p.dutyRecords??[];
function note(s,p,q,msg,kind,record,extra={}){
  event(s,msg,kind,[p.id,q.id],{duty:record.id,role:record.role,...(record.contractKind==='supplemental'?{contractKind:'supplemental'}:{}),...(disclosed(record)?{firm:record.firm}:{}),unit:clockUnits(s),...extra});
}
function checkFirm(s,p,rec,eligible,quote){
  const q=s.people[rec.employer],b=s.firms[rec.firm];
  if(!(alive(q)&&known(p,q)&&b&&b.owner===q.id&&!b.closed&&ASSIGNMENT_ROLES[rec.role]&&roleAllows(b,ASSIGNMENT_ROLES[rec.role])&&ward(s,b)===rec.ward))return null;
  check((rec.contractKind==='supplemental'?supplementMatches(s,p,rec,b):unappointed(s,p))&&roleEligible(p,b,ASSIGNMENT_ROLES[rec.role],eligible),'Need an eligible worker and compatible standing assignment');
  return {b,q,wage:quote(p,b)};
}
// The entry function is actor-parameterized: both an NPC and the player use
// exactly the same knowledge, availability, clock cost and existing payroll.
export function runAssignment(s,p,line,{advance,settleShift,eligible,quote}){
  const [cmd,arg,extra,surplus]=line.trim().split(/\s+/);
  if(!ASSIGNMENT_COMMANDS.has(cmd))return false;
  check(s.people[p?.id]===p&&adult(p)&&!isOccupied(p,clockUnits(s)),'The worker is unavailable; rest or finish the current action');
  const n=Number(arg);check(Number.isSafeInteger(n)&&n>=0&&!surplus,'Choose a recorded contact or assignment ID');
  if(cmd==='askduty'||cmd==='asksupplement'){
    const role=ASSIGNMENT_ROLES[extra],q=s.people[n];
    check(role&&contact(s,p,q),'Discuss ordinary work with an introduced, present and available adult');
    const supplemental=cmd==='asksupplement',standing=supplemental?soleFirmEmployment(s,p):null;
    if(supplemental){
     check(standing,'Need an actual standing ordinary firm post for a supplemental offer');
     const now=calendar(s);
     check(now.weekday!==7||now.dayUnit+actionUnits('meet')+actionUnits('work')<=72,'No off-duty weekend shift remains this week');
    }
    else check(unappointed(s,p),'A standing post already occupies the worker');
    const b=roleFirm(s,q,role,supplemental);
    check(b&&roleEligible(p,b,role,eligible),role.requiresSchool&&!p.school?'This ordinary office role requires existing schooling':'The contact does not have that ordinary work available');
    if(supplemental)check(b.id!==standing.id&&b.owner!==standing.owner,'A supplemental offer needs a different lawful employer');
    check(!all(p).some(r=>r.employer===q.id&&r.role===extra&&r.requestDay===calendar(s).day),'Already discussed that assignment today');
    const now=clockUnits(s),day=calendar(s).day,id=p.dutyNext??1;
    const rec={id,role:extra,label:role.label,firm:b.id,firmName:b.name,ward:ward(s,b),employer:q.id,employerName:q.name,worker:p.id,requestDay:day,requestedUnit:now,status:'requested',wage:0,...(supplemental?{contractKind:'supplemental',standingFirm:standing.id}:{})};
    // A conversation reserves both people on the standard meeting clock.
    advance(p,{action:'meet',people:[q.id]},actionUnits('meet'));
    if(clockUnits(s)!==now+actionUnits('meet')||!alive(p)||!alive(q)||p.locationWard!==q.locationWard)throw Error('The conversation ended before the offer was agreed');
    p.dutyRecords??=[];p.dutyNext=id+1;p.dutyRecords.push(rec);
    const wage=quote(p,b);
    if(b.closed||b.owner!==q.id||b.cash<wage+b.rent){
      rec.status='unfunded';note(s,p,q,q.name+' could not fund the ordinary assignment','assignment declined',rec,{reason:'unfunded'});return rec;
    }
    if(!response(s,q,p,17)){
      rec.status='declined';note(s,p,q,q.name+' declined the request for available work','assignment declined',rec,{reason:'employer decision'});return rec;
    }
    rec.status='offered';rec.disclosed=true;rec.sceneArchetype=sceneArchetypeFor(b);rec.offeredUnit=clockUnits(s);rec.expiresUnit=supplemental?(Math.floor(rec.offeredUnit/672)+1)*672:Math.min(rec.offeredUnit+2*96,(Math.floor(rec.offeredUnit/672)+1)*672);
    rec.quotedWage=wage;
    note(s,p,q,q.name+' offered '+p.name+(supplemental?' a voluntary weekend ':' an ordinary ')+role.label.toLowerCase()+' shift','assignment offered',rec,{wage,expiresUnit:rec.expiresUnit});
    return rec;
  }
  check(['reviewduty','seekconcern'].includes(cmd)||!extra,'Choose one recorded assignment ID');
  const rec=get(p,n);check(rec&&rec.worker===p.id,'No assignment recorded for this worker');
  if(cmd==='declineduty'){
    // A worker may withdraw their own acquired offer, even after its quoted
    // deadline or a previously observed withdrawal. A completed shift is
    // immutable. No employer can veto the decision, and no fact about an
    // absent workplace is checked or disclosed.
    check(disclosed(rec)&&['offered','withdrawn'].includes(rec.status)&&!rec.workerDecision,'No acquired outstanding assignment to decline');
    const now=clockUnits(s),priorStatus=rec.status==='offered'&&now>=rec.expiresUnit?'expired':rec.status;
    const q=s.people[rec.employer],inPerson=contact(s,p,q),duration=inPerson?actionUnits('meet'):2,from=p.locationWard;
    advance(p,inPerson?{action:'meet',people:[q.id]}:{action:'career reflection'},duration);
    check(clockUnits(s)===now+duration&&alive(p),'The decision was interrupted');
    const decision={kind:'declined',unit:clockUnits(s),priorStatus,mode:'private withdrawal'};
    if(inPerson&&alive(q)&&p.locationWard===q.locationWard&&p.locationWard===from){
      decision.mode='employer conversation';
      decision.employerResponse=response(s,q,p,91)?'acknowledged':'review deferred';
      // A real conversation with the issuer can establish only the generic
      // availability of the old record. No new owner, cash or site details.
      const b=s.firms[rec.firm];
      decision.offerState=priorStatus==='expired'||priorStatus==='withdrawn'||clockUnits(s)>=rec.expiresUnit||!b||b.closed||b.owner!==q.id||ward(s,b)!==rec.ward||b.cash<rec.quotedWage+b.rent?'recorded offer unavailable':'recorded offer still available';
    }
    if(rec.status==='offered')rec.status='worker declined';
    rec.workerDecision=decision;
    const text=p.name+' declined an acquired ordinary assignment'+(decision.mode==='employer conversation'?'; the employer '+(decision.employerResponse==='acknowledged'?'acknowledged':'deferred the response'):' privately');
    event(s,text,'assignment worker decision',decision.mode==='employer conversation'?[p.id,q.id]:[p.id],{duty:rec.id,decision:{...decision}});
    return rec;
  }
  if(cmd==='closeconcern'||cmd==='seekconcern'){
    check(rec.status==='completed'&&rec.incident&&rec.incident.closedUnit==null,'No open workplace concern owned by this worker');
    const incident=rec.incident,now=clockUnits(s);
    check(!incident.concernActions?.some(x=>Math.floor(x.unit/96)===Math.floor(now/96)),'The worker already attended to this concern today');
    if(cmd==='closeconcern'){
      advance(p,{action:'concern reflection'},2);
      check(clockUnits(s)===now+2&&alive(p),'The reflection was interrupted');
      incident.closedUnit=clockUnits(s);incident.concernActions??=[];
      incident.concernActions.push({kind:'disengaged',unit:clockUnits(s)});
      event(s,p.name+' chose to disengage from an ordinary workplace concern','workplace concern',[p.id],{duty:rec.id,unit:clockUnits(s),status:'disengaged'});
      return rec;
    }
    const q=s.people[Number(extra)];
    check(extra!=null&&Number.isSafeInteger(Number(extra))&&contact(s,p,q),'Seek support from an introduced, present and available adult');
    advance(p,{action:'meet',people:[q.id]},actionUnits('meet'));
    check(clockUnits(s)===now+actionUnits('meet')&&alive(p)&&alive(q)&&p.locationWard===q.locationWard,'The support conversation was interrupted');
    const status=response(s,q,p,79)?'heard concern':'declined conversation';
    incident.concernActions??=[];
    incident.concernActions.push({kind:'support conversation',unit:clockUnits(s),contact:q.id,contactName:q.name,status,ward:p.locationWard});
    event(s,status==='heard concern'?p.name+' discussed an ordinary workplace concern with '+q.name:q.name+' declined an ordinary support conversation','workplace concern',[p.id,q.id],{duty:rec.id,unit:clockUnits(s),status});
    return rec;
  }
  if(cmd==='dutyshift'){
    check(rec.status==='offered'&&clockUnits(s)<rec.expiresUnit,'No current offered assignment; the offer is stale or already used');
    // Resolve acquired address and ordinary shift time BEFORE inspecting the
    // live venue. Remote attempts cannot reveal closure, changed ownership,
    // funding or a new address. Actual arrival is a genuine local observation
    // and can withdraw a stale offer without wages or extra simulated time.
    check(p.locationWard===rec.ward,'Travel to the recorded workplace before the shift');
    const duration=actionUnits('work'),time=calendar(s);
    check(time.dayUnit>=24&&time.dayUnit+duration<=72&&clockUnits(s)+duration<=rec.expiresUnit,'Choose an available daytime shift within the offer');
    const supplemental=rec.contractKind==='supplemental';
    if(supplemental)check(time.weekday>WORK_DAYS_PER_WEEK,'Supplemental shifts require an actual off-duty weekend');
    const current=checkFirm(s,p,rec,eligible,quote);
    if(!current){
      rec.status='withdrawn';rec.arrivalCheck={unit:clockUnits(s),ward:p.locationWard,status:'recorded workplace unavailable'};
      event(s,'The recorded ordinary assignment was unavailable on arrival','assignment unavailable',[p.id,rec.employer],{duty:rec.id,role:rec.role,firm:rec.firm,ward:rec.ward,status:'withdrawn',source:'observed recorded ward'});
      return rec;
    }
    const {b,q,wage}=current;
    check(wage===rec.quotedWage,'The wage has changed; request a new offer');
    check(b.cash>=wage,'The employer cannot currently fund the wage');
    const now=clockUnits(s);
    // A real timed work reservation. Settlement is after attendance, never a
    // second payment. Do not place or teleport the employer or other people.
    rec.status='in progress';rec.startUnit=now;
    // A distinct action label prevents casual weekend attendance from being
    // counted as the standing employer's daily or weekly work credit.
    advance(p,{action:supplemental?'supplemental work':'work',firm:b.id,executed:true},duration);
    rec.endUnit=clockUnits(s);rec.endWard=p.locationWard;
    if(rec.endUnit!==now+duration||!alive(p)||p.locationWard!==rec.ward){
      rec.status='interrupted';note(s,p,q,'The ordinary assignment was interrupted','assignment interrupted',rec);return rec;
    }
    if(b.closed||b.owner!==q.id||b.cash<wage||!roleEligible(p,b,ASSIGNMENT_ROLES[rec.role],eligible)||!(supplemental?supplementMatches(s,p,rec,b):unappointed(s,p))){
      rec.status='unfunded';note(s,p,q,'The ordinary assignment could not settle','assignment interrupted',rec);return rec;
    }
    const opening=b.cash,before=p.cash,heatBefore=p.heat,recordBefore=p.record;
    settleShift(p,b);rec.status='completed';rec.wage=wage;rec.employerOpening=opening;rec.employerClosing=b.cash;rec.workerOpening=before;rec.workerClosing=p.cash;
    check(b.cash===opening-wage&&b.lastShift?.worker===p.id&&b.lastShift?.wage===wage,'Assignment must settle exactly one existing wage');
    rec.workerNet=p.cash-before;
    if(p.heat!==heatBefore||p.record!==recordBefore)rec.consequence={kind:'existing abstract shift consequence',heatChange:p.heat-heatBefore,recordChange:p.record-recordBefore};
    if(!rec.consequence)check(rec.workerNet===wage,'Ordinary wage must settle without invented deductions');
    // A generic issue may be pending manager review. This is an abstract
    // workplace event, not an instruction or a payment request to a customer.
    rec.incident={kind:ASSIGNMENT_ROLES[rec.role].issueKind,status:'awaiting review',description:ASSIGNMENT_ROLES[rec.role].issue,unit:clockUnits(s)};
    note(s,p,q,'An ordinary '+rec.label.toLowerCase()+' shift was completed','assignment completed',rec,{wage,ward:rec.ward});
    note(s,p,q,rec.incident.description,'workplace incident',rec,{ward:rec.ward,status:rec.incident.status});
    return rec;
  }
  check(rec.status==='completed'&&rec.incident?.closedUnit==null&&['awaiting review','review deferred'].includes(rec.incident?.status),'No unresolved workplace review');
  check(rec.incident.reviewedUnit==null||Math.floor(rec.incident.reviewedUnit/96)<Math.floor(clockUnits(s)/96),'The review was already discussed today');
  const reviewerId=extra==null?rec.employer:Number(extra),q=s.people[reviewerId],b=s.firms[rec.firm];
  check(Number.isSafeInteger(reviewerId)&&reviewerId>=0&&contact(s,p,q),'The review contact must be introduced, present and available');
  // Optional independent opinion from a known actual storefront proprietor.
  // No target payments, obligations, pressure or reward: just an ordinary
  // conversation about the abstract service question. The engine only knows
  // wards/public presence, never invented building-level coordinates.
  const independent=reviewerId!==rec.employer;
  if(independent)check(s.firms.some(site=>site.owner===q.id&&!site.closed&&lawfulStandaloneFirm(site)&&['bread','cloth','freight','tuition'].includes(site.market)&&ward(s,site)===p.locationWard),'An independent review needs a known, present local ordinary proprietor');
  else check(b?.owner===q.id,'The responsible proprietor is no longer available');
  const now=clockUnits(s),reviewWard=p.locationWard;
  advance(p,{action:'meet',people:[q.id]},actionUnits('meet'));
  if(clockUnits(s)!==now+actionUnits('meet')||!alive(q)||!alive(p)||p.locationWard!==q.locationWard)throw Error('The ordinary review was interrupted');
  // Keep a prior real deferral rather than overwriting the known encounter.
  if(!rec.incident.reviews){
   rec.incident.reviews=[];
   if(rec.incident.reviewedUnit!=null&&rec.incident.reviewer!=null)rec.incident.reviews.push({status:rec.incident.status,unit:rec.incident.reviewedUnit,reviewer:rec.incident.reviewer,reviewerName:rec.incident.reviewerName,reviewWard:rec.incident.reviewWard,reviewBasis:rec.incident.reviewBasis});
  }
  rec.incident.status=response(s,q,p,53)?'acknowledged':'review deferred';rec.incident.reviewedUnit=clockUnits(s);
  rec.incident.reviewer=q.id;rec.incident.reviewerName=q.name;rec.incident.reviewWard=reviewWard;rec.incident.reviewBasis=independent?'independent local proprietor in observed public ward':'responsible proprietor in observed public ward';
  rec.incident.reviews.push({status:rec.incident.status,unit:rec.incident.reviewedUnit,reviewer:q.id,reviewerName:q.name,reviewWard,reviewBasis:rec.incident.reviewBasis});
  note(s,p,q,q.name+(rec.incident.status==='acknowledged'?' acknowledged the ordinary workplace question':' deferred the ordinary workplace question'),'workplace review',rec,{status:rec.incident.status,reviewer:q.id,reviewWard,independent});
  return rec;
}
// Safe UI projection: only the actor's acquired offer/history; do not expose
// the employer's account snapshots, other actors' records, hidden preferences,
// exact building coordinates or any unlearned identity.
export function assignmentProjection(s,p){
 check(s.people[p?.id]===p,'Choose the actual actor');
 return all(p).map(r=>({
  id:r.id,role:r.role,label:r.label,...(r.contractKind==='supplemental'?{contractKind:'supplemental',standingFirm:r.standingFirm}:{}),
  ...(disclosed(r)?{firm:r.firm,firmName:r.firmName,ward:r.ward,...(r.sceneArchetype?{sceneArchetype:r.sceneArchetype}:{})}:{}),
  employer:r.employer,employerName:r.employerName,
  status:r.status==='offered'&&clockUnits(s)>=r.expiresUnit?'expired':r.status,
  requestedUnit:r.requestedUnit,
  ...(disclosed(r)?{offeredUnit:r.offeredUnit,expiresUnit:r.expiresUnit,startUnit:r.startUnit,endUnit:r.endUnit,endWard:r.endWard,quotedWage:r.quotedWage,wage:r.wage,workerNet:r.workerNet}:{}),
  ...(disclosed(r)&&r.arrivalCheck?{arrivalCheck:{...r.arrivalCheck}}:{}),
  ...(r.workerDecision?{workerDecision:{...r.workerDecision}}:{}),
  ...(r.consequence?{consequence:{...r.consequence}}:{}),
  ...(r.incident?{incident:{kind:r.incident.kind,description:r.incident.description,status:r.incident.status,unit:r.incident.unit,reviewedUnit:r.incident.reviewedUnit,
    ...(r.incident.reviewer!=null?{reviewer:r.incident.reviewer,reviewerName:r.incident.reviewerName,reviewWard:r.incident.reviewWard,reviewBasis:r.incident.reviewBasis}:{}),
    ...(r.incident.closedUnit!=null?{closedUnit:r.incident.closedUnit}:{}),
    ...(r.incident.concernActions?{concernActions:r.incident.concernActions.map(x=>({kind:x.kind,unit:x.unit,...(x.contact!=null?{contact:x.contact,contactName:x.contactName,status:x.status,ward:x.ward}:{})}))}:{}),
    ...(r.incident.reviews?{reviews:r.incident.reviews.map(x=>({status:x.status,unit:x.unit,reviewer:x.reviewer,reviewerName:x.reviewerName,reviewWard:x.reviewWard,reviewBasis:x.reviewBasis}))}:{})}}:{})
 }));
}
export function assignmentView(s,p){
 const rows=assignmentProjection(s,p);
 return ['ORDINARY ASSIGNMENTS · your acquired offers and completed shifts',...rows.map(r=>'['+r.id+'] '+r.label+(r.contractKind==='supplemental'?' (supplemental weekend)':'')+' · '+r.employerName+(r.firmName?' · '+r.firmName+' · '+s.wards[r.ward]?.name:' · venue undisclosed')+' · '+r.status+(r.status==='offered'?' · '+r.quotedWage+'d quoted':'')+(r.wage?' · '+r.wage+'d paid':'')+(r.workerDecision?' · '+r.workerDecision.mode+(r.workerDecision.employerResponse?' · employer '+r.workerDecision.employerResponse:'')+(r.workerDecision.offerState?' · '+r.workerDecision.offerState:''):'')+(r.incident?' · '+r.incident.status+(r.incident.reviewerName?' · reviewed with '+r.incident.reviewerName:'')+(r.incident.closedUnit!=null?' · concern closed':r.incident.concernActions?.length?' · '+r.incident.concernActions.at(-1).status:''):'')),...(rows.length?[]:['No records yet. Ask an introduced locally present proprietor about ordinary work.'])].join('\n');
}
