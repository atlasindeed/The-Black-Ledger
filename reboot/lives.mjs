import {releaseOpeningOccupancyForAdoption} from './opening-occupancy.mjs';
import {reconcileCorporateOfficeDeath} from './organizations.mjs';
import {dueMonthlyProvision} from './monthly-provision.mjs';
import {clearEmploymentPointer} from './employment.mjs';
import {seededDisposition} from './disposition.mjs';
import {event,chance,bond} from './actor-records.mjs';
export {event,chance,bond} from './actor-records.mjs'; // compatibility only; implementation lives in one shared module.
import {reconcileBankDebt,settleCombinedDebt} from './liability-settlement.mjs';
import { transitSuccession,preservePromotedTransitAttendance } from './mobility.mjs';
import { industrySuccession } from './industry.mjs';
import { schedule } from './action-time.mjs';
import { identity, related, marriageNames, newbornName, adoptName, immigration } from './genealogy.mjs';
import { initHealth, healthWeek } from "./health.mjs";
import { pay } from "./market.mjs";
import { settledProvision } from "./ward-production.mjs";
import { Rng } from "./vendor/rng.mjs";


export function detail(p) {
  // Detail changes simulation resolution, not the person's existing appointment.

  Object.assign(
    p,
    {
      skill: 0,
      rep: { 0: 0, 1: 0, 2: 0 },
      house: 0,
      debt: 0,
      heat: 0,
      record: 0,
      sick: 0,
      school: 0,
      job: null,
      trust: {},
      parents: [],
      children: [],
      experience: {},
      service: 0,
      rank: 0,
      barred: 0,
      ...seededDisposition(p),
    },
    { ...p },
  );
  schedule(p);return p;
}

// Adapted Minerva depth chart. Include adopted children and restore spouse priority after children.
export function heirs(s, p) {
  const older = (a, b) => b.age - a.age || a.id - b.id;
  const siblings = s.people.filter(
    (q) => q !== p && q.parents?.some((id) => (p.parents||[]).includes(id)),
  );
  return [
    ...(p.children||[]).map((id) => s.people[id]).filter(Boolean).sort(older),
    s.people[p.partner],
    ...siblings.sort(older),
  ].filter((q) => q && !q.dead && !q.departed);
}
const relatives=(s,p,q)=>related(s,p,q);
function familyFields(p){p.parents??=[];p.children??=[];p.trust??={};return p;}
function pair(s,p,q,choice){
  familyFields(p);familyFields(q);
  marriageNames(s,p,q,choice);
  event(s,p.name+" married "+q.name,"marriage",[p.id,q.id]);
}
export function visit(s,p,q){
  if(!q||q.dead||p===q||(!q.rep&&!(p.children||[]).includes(q.id))||(q.age<18&&!(p.children||[]).includes(q.id)))throw Error("Choose a living adult contact or your own child");
  bond(p,q,1);event(s,p.name+" spent time with "+q.name,"visit",[p.id,q.id]);
}
export function educate(s,p,q){
  if(!q||q.dead||!(p.children||[]).includes(q.id)||q.age<6||q.age>=18||q.lastSchoolYear===Math.floor(s.week/52)||s.firms[13].closed)throw Error("Choose your school-age child who has not been enrolled this year");
  pay(p,s.firms[13],16,"tuition");q.school=1;q.schoolYears=(q.schoolYears||0)+1;q.lastSchoolYear=Math.floor(s.week/52);bond(p,q,1);event(s,q.name+" enrolled at Union Hall with tuition paid by "+p.name,"school",[q.id,p.id],{tuition:16,year:q.lastSchoolYear});
}
export function fundChild(s,p,q,amount){
  if(!q||q.dead||!(p.children||[]).includes(q.id)||!Number.isSafeInteger(amount)||amount<1)throw Error("Choose a living child and a positive number of pennies");
  pay(p,q,amount);bond(p,q,1);event(s,p.name+" gave "+q.name+" "+amount+"d family support","family support",[p.id,q.id],{amount});
}
export function marry(s, p, q, choice) {
  if (
    !q?.rep ||
    q.dead ||
    relatives(s,p,q) ||
    p.partner != null ||
    q.partner != null ||
    p.age < 18 ||
    q.age < 18 ||
    !(p.trust[q.id] >= 2)
  )
    throw Error("Choose an unrelated single adult with two trust");
  pair(s,p,q,choice);
}
export function child(s, p, q, adopt = false) {
  familyFields(p);if(q)familyFields(q);
  if(p.age<18||p.children.length>=6)throw Error("No space for another dependent");
  const kid = adopt
    ? s.people.find((x) => !x.rep && !x.dead && !x.departed && x.age < 16 && !(x.parents||[]).some(id=>!s.people[id]?.dead))
    : {
        id: s.people.length,
        ...newbornName(s,p,q,s.people.length),
        age: 0,
        cash: 0,
      };
  if (!kid) throw Error("No ward available");
  let departedOpeningUnit=null;
  if (adopt) {pay(p, s.town, 30);departedOpeningUnit=releaseOpeningOccupancyForAdoption(s,kid);adoptName(s,kid,p,q);}
  else s.people.push(kid);
  familyFields(kid);identity(kid);
  kid.homeWard=p.homeWard??p.locationWard??2;kid.locationWard=kid.homeWard;
  // A child can exist as a lightweight record when the detailed-cast budget is full.
  if (p.rep && s.people.filter(x=>x.rep).length<50) detail(kid);
  if (!adopt) { kid.biologicalParents=[p.id,...(q?[q.id]:[])]; initHealth(s,kid,[p,q].filter(Boolean)); }
  else { kid.adopted=true; initHealth(s,kid); }
  for (const parent of [p, q].filter(Boolean)) {
    parent.children.push(kid.id);
    if(!kid.parents.includes(parent.id))kid.parents.push(parent.id);
    bond(parent, kid, 5);
  }
  event(
    s,
    kid.name +
      (adopt ? " adopted by " : " born to ") +
      p.name +
      (q ? " and " + q.name : ""),
    adopt ? "adoption" : "birth",
    [kid.id, ...kid.parents],
    ...(departedOpeningUnit?[{openingOccupancyEnded:departedOpeningUnit,newHomeWard:kid.homeWard,currentRoom:null}]:[]),
  );
}
export function eligibleHeirs(s,p) {
  return (p.children||[]).map(id=>s.people[id]).filter(q=>q&&!q.dead&&!q.departed&&q.age>=18).sort((a,b)=>b.age-a.age||a.id-b.id);
}
function newResident(s) {
  const p=immigration(s);if(p)initHealth(s,p);return p;
}
import {personalFirmTitle} from './title-holder.mjs';
import {settleNotes,inheritNotes} from './private-credit.mjs';
import {captureEstate,archiveEstate,playerSuccessionText} from './estate-evidence.mjs';
import {inheritSavings,custodyUnclaimedSavings} from './savings.mjs';
import {inheritPossessions} from './possessions.mjs';
import {held,transfer} from "./custody.mjs";
// Corporate/industrial title still requires a living person; outstanding
// third-party claims and stock also lack an unclaimed-estate settlement.
export function cleanPersonalEstate(s,p){
  const titled=a=>a.owner===p.id||a.shares?.[p.id]!=null;
  return !(s.firms??[]).some(b=>personalFirmTitle(s,b,p))&&!(s.industry?.facilities??[]).some(titled)
    &&!(p.debt||p.bankDebt)&&!Object.values(p.tableDebt??{}).some(n=>n>0)
    &&!(s.privateNotes??[]).some(n=>n.balance>0&&(n.lender===p.id||n.borrower===p.id))
    &&!p.repairRequest&&!(s.industry?.forwardOrders??[]).some(o=>o.cash>0&&[o.buyerOwner,o.sellerOwner,o.carrierOwner].includes(p.id))
    &&!Object.values(p.stock??{}).some(n=>n>0)&&!held(s,'person',p.id).length;
}
export function death(s,p,cause,{weeklySettlement=false}={}) {
  if(p.dead||s.people[p.id]!==p)return;
  const wasPlayer=p.id===s.playerId && !s.gameOver;
  const successor=wasPlayer?eligibleHeirs(s,p)[0]:null;
  const relatives=heirs(s,p).filter(q=>!p.excludedChildren?.includes(q.id));
  const legalHeir=(successor&&!p.excludedChildren?.includes(successor.id)?successor:null)||relatives.find(q=>q.age>=18)||relatives[0]||null;
  reconcileBankDebt(s,p);
  const unclaimed=!legalHeir&&cleanPersonalEstate(s,p);
  const heir=legalHeir||(unclaimed?null:s.people.find(q=>q!==p&&!q.dead&&!q.departed&&!q.rep&&q.age>=18)||s.people.find(q=>q!==p&&!q.dead&&!q.departed&&q.age>=18)||newResident(s));
  if(!heir&&!unclaimed)throw Error("No estate custodian available");
  if(heir)reconcileBankDebt(s,heir);
  const probate=captureEstate(s,p,{mode:"detailed",heir,successor});
  if(heir&&!heir.rep){if(weeklySettlement)preservePromotedTransitAttendance(s,heir);detail(heir);}
  const industryTransfers=industrySuccession(s,p,heir,{recipientBasis:legalHeir?'legal-heir':'legacy-fallback'});transitSuccession(s,p,heir);
  const estate=p.cash;
  let unclaimedSavings=0,unclaimedPossessions=[];
  if(heir){
    pay(p,heir,estate);
    for(const [firm,n] of Object.entries(p.tableDebt||{})){heir.tableDebt??={};heir.tableDebt[firm]=(heir.tableDebt[firm]||0)+n;}
    inheritNotes(s,p,heir);
    inheritSavings(s,p,heir);
    inheritPossessions(s,p,heir);
    heir.debt+=(p.debt||0);
    if(p.bankDebt)heir.bankDebt=(heir.bankDebt||0)+p.bankDebt;
    for(const lot of held(s,"person",p.id))transfer(s,lot,"person",heir.id);
    if(p.stock)for(const [k,v] of Object.entries(p.stock)){heir.stock??={};heir.stock[k]=(heir.stock[k]||0)+v;}
  }else{
    pay(p,s.town,estate,'unclaimed personal estate custody');
    unclaimedSavings=custodyUnclaimedSavings(s,p);
    unclaimedPossessions=inheritPossessions(s,p,null);
  }
  if(p.partner!=null)s.people[p.partner].partner=null;
  const titles=[];
  for(const b of s.firms){
    if(s.corporateTitleCustodyPolicy===true&&b.corporate){if(b.deputy===p.id)b.deputy=null;continue;}
    if(b.owner===p.id){
      b.owner=heir.id;
      // Corporate title will be reconciled by the organization's own leadership rules.
      if(!b.corporate)titles.push(b.name);
      if(heir.job===b.id){clearEmploymentPointer(heir,'firm');if(b.deputy===heir.id)b.deputy=null;}
    }
    if(b.shares[p.id]!=null){b.shares[heir.id]=(b.shares[heir.id]||0)+b.shares[p.id];delete b.shares[p.id];}
    if(b.deputy===p.id)b.deputy=null;
  }
  archiveEstate(s,probate,{cause,transferredCash:estate,transferredDebt:heir?p.debt||0:null,unclaimedPossessions,industryTransfers,...(unclaimed?{custody:'town',unclaimedSavings}:{})});
  if(heir)event(s,p.name+" died of "+cause+". "+estate+"d and "+(titles.join(", ")||"personal effects")+" passed to "+heir.name,"estate",[p.id,heir.id],{estate,titles,cause});
  else event(s,p.name+" died of "+cause+". Unclaimed personal estate placed in town custody.","estate",[p.id],{estate,titles,cause,custody:'town',unclaimedSavings});
  s.people[p.id]={id:p.id,name:p.name,gender:p.gender,givenName:p.givenName,surname:p.surname,birthSurname:p.birthSurname,marriages:p.marriages||[],age:Math.floor((p.health?.ageWeeks??p.age*52)/52),parents:p.parents||[],children:p.children||[],biologicalParents:p.biologicalParents||[],adopted:p.adopted||false,dead:s.week,cause,cash:0,debt:0,trust:p.trust||{},health:p.health,...(p.justiceCases?{justiceCases:p.justiceCases}:{}),...(p.incidentImpacts?{incidentImpacts:p.incidentImpacts}:{}),...(p.incidentArchive?{incidentArchive:p.incidentArchive}:{}),...(p.incidentSequence?{incidentSequence:p.incidentSequence}:{}),...(p.medicalReceipts?{medicalReceipts:p.medicalReceipts}:{}),excludedChildren:p.excludedChildren||[],estrangedFrom:p.estrangedFrom||[]};
  if(!weeklySettlement)reconcileCorporateOfficeDeath(s,p.id);
  if(wasPlayer){
    if(successor){s.playerId=successor.id;s.dynasty.push(successor.id);successor.residence??={kind:"unrecorded"};if(s.social)s.social.location="street";event(s,playerSuccessionText(successor.name,heir?.name,heir?.id===successor.id,unclaimed?'town':null),"player succession",[p.id,successor.id],{cause,playerSuccessor:successor.id,estateRecipient:heir?.id??null,...(unclaimed?{custody:'town'}:{})});}
    else{s.gameOver={week:s.week,player:p.id,cause};event(s,p.name+" died without a living adult child. The dynasty ended.","game over",[p.id],{cause});}
  }
}
// Coarse local introductions must use recorded presence instead of a numeric
// actor-ID proxy. Existing couples keep their homes; no relocation, title or
// financial transfer is implied by a marriage. Detailed social rules remain
// unchanged; this is the background local-courtship search policy.
export function backgroundLocalMatch(s,p,q){
 if(!p||!q||p===q||p.dead||q.dead||p.departed||q.departed||p.partner!=null||q.partner!=null||p.age<18||q.age<18||Math.abs(p.age-q.age)>15||relatives(s,p,q))return false;
 if(!s.transport)return q.id%s.wards.length===p.id%s.wards.length;
 return Number.isSafeInteger(p.homeWard)&&!!s.wards[p.homeWard]&&p.homeWard===q.homeWard&&p.locationWard===p.homeWard&&q.locationWard===q.homeWard;
}
export function lives(s) {
  const rng = new Rng(s.socialSeed);
  const active = s.people.filter((p) => p.rep);
  const backgroundAtStart=s.week%52===0?s.people.filter(q=>!q.rep&&!q.dead&&!q.departed):[];
  for (const p of active) {
    if (s.people[p.id]!==p || p.dead) continue;
    const cause=healthWeek(s,p,(msg,kind,actors,facts)=>event(s,msg,kind,actors,facts));
    if(cause){death(s,p,cause,{weeklySettlement:true});continue;}
    if (p.barred) p.barred--;
    if (p.sick) p.sick--;
    else if (rng.next() < 0.005) {
      p.sick = 2;
      event(s, p.name + " caught fever", "illness", [p.id]);
    }
    settleCombinedDebt(s,p,p,4);
    settleNotes(s,p);
    if (s.week % 4 === 0) {
      // Affluent households purchase domestic service and property upkeep.
      // Savings preference limits the share spent on staff.
      p.upkeep = pay(
        p,
        s.town,
        Math.floor(
          Math.max(0, p.cash - 1000) * (0.03 - 0.015 * p.tastes.savings),
        ),
      );
      const home =
        p.age < 18 ? s.people[p.parents.find((i) => s.people[i].rep)] || p : p;
      const baker = s.firms[12],
        cost = 2 + Math.floor(p.tastes.food * 3 + p.traits.gluttony * 2);
      if(settledProvision(s,p)){ /* Weekly need was already assessed before promotion. */ }
      else if(dueMonthlyProvision(s,p)){ /* Actual ordinary food work/travel/consumption, not settlement debit. */ }
      else if (!baker.closed && baker.loaves && home.cash >= cost) {
        pay(home, baker, cost,"household bread");
        baker.loaves--;
        p.hungry = false;
      } else p.hungry = true;
      if (p.age >= 18 && p.cash > 20 + 80 * p.tastes.savings) {
        const venue =
          s.firms[
            p.tastes.vice + p.traits.lust > p.tastes.entertainment + 0.5 ? 4 : 3
          ];
        if (!venue.closed) pay(p, venue, 3);
      }
      if (p.virtue === "mercy" && p.cash > 80) {
        const debtor = active.find(
          (q) => s.people[q.id] === q && q.debt && q !== p && p.trust[q.id] > 0,
        );
        if (debtor) {
          settleCombinedDebt(s,debtor,p,8);
          bond(p, debtor, 1);
        }
      }
      if (p.virtue === "charity" && p.cash > 80) {
        const poor = active.find((q) => s.people[q.id] === q && q.cash < 4);
        if (poor) {
          pay(p, poor, 4);
          bond(p, poor, 1);
        }
      }
    }
    if (s.week % 52) continue;
    p.age++;
    if (p.age < 18) {
      const sponsor = p.parents.map(i=>s.people[i]).find(x=>x&&!x.dead&&!x.departed&&x.cash>=16);
      if(p.age>=6&&sponsor&&!s.firms[13].closed&&p.lastSchoolYear!==Math.floor(s.week/52))educate(s,sponsor,p);
      if (p.age >= 14 && p.school && !s.firms[11].closed) {
        p.skill++;
        bond(p, s.people[s.firms[11].owner], 1);
        event(s, p.name + " apprenticed at the mill", "apprentice", [p.id]);
      }
      continue;
    }
    const mate = s.people[p.partner];
    if (mate && p.debt){
      settleCombinedDebt(s,p,mate,p.debt);
    }
    if (p.id !== s.playerId && p.partner == null && rng.next() < chance(0.15, p.traits.lust)) {
      const q = active.find(
        (q) =>
          q.id !== s.playerId &&
          s.people[q.id] === q &&
          q.rep &&
          q.partner == null &&
          q.age >= 18 &&
          p.trust[q.id] >= 2 &&
          !p.children.includes(q.id) &&
          !q.children.includes(p.id) &&
          !relatives(s,p,q),
      );
      if (q) marry(s, p, q);
    }
    if (
      Math.min(p.age,mate?.age??p.age) < 43 &&
      p.children.length < 4 &&
      (!mate || (p.id < mate.id && (mate.children||[]).length<4)) &&
      rng.next() < (mate ? 0.48 : 0.025)
    )
      child(s, p, mate);
  }
  if(s.week%4===0){
    for(const p of s.people.filter(q=>!q.rep&&!q.dead&&!q.departed&&q.age<18&&(q.parents||[]).length)){
      if(settledProvision(s,p))continue;
      const sponsor=p.parents.map(id=>s.people[id]).find(q=>q&&!q.dead&&!q.departed&&q.cash>=3)||p;
      const baker=s.firms[12];
      if(!baker.closed&&baker.loaves&&sponsor.cash>=3){pay(sponsor,baker,3,"household bread");baker.loaves--;p.hungry=false;}else p.hungry=true;
    }
  }
  if(s.week%52===0){
    const familyRng=new Rng(s.familySeed??(s.healthSeed^0x51ac4e));
    for(const p of backgroundAtStart){
      if(p.rep||p.dead)continue;familyFields(p);p.age++;
      const cause=healthWeek(s,p,()=>{},52);
      if(cause){
        const heir=heirs(s,p)[0],estate=p.cash;const probate=captureEstate(s,p,{mode:"background",heir});const industryTransfers=industrySuccession(s,p,heir,{recipientBasis:heir?'legal-heir':'legacy-fallback'});transitSuccession(s,p,heir);pay(p,heir||s.town,estate);
        const unclaimedPossessions=inheritPossessions(s,p,heir);
        archiveEstate(s,probate,{cause,transferredCash:estate,unclaimedPossessions,industryTransfers});
        if(p.partner!=null)s.people[p.partner].partner=null;
        s.people[p.id]={id:p.id,name:p.name,gender:p.gender,givenName:p.givenName,surname:p.surname,birthSurname:p.birthSurname,marriages:p.marriages||[],age:p.age,cash:0,dead:s.week,cause,parents:p.parents,children:p.children,biologicalParents:p.biologicalParents||[],adopted:p.adopted||false,health:p.health};continue;
      }
      if(p.age>=6&&p.age<18){
        const sponsor=p.parents.map(i=>s.people[i]).find(q=>q&&!q.dead&&!q.departed&&q.cash>=16);
        if(sponsor&&!s.firms[13].closed&&p.lastSchoolYear!==Math.floor(s.week/52))educate(s,sponsor,p);
        if(p.age>=14&&p.school&&!s.firms[11].closed)p.skill=(p.skill||0)+1;
      }
    }
    const adults=s.people.filter(p=>!p.rep&&!p.dead&&!p.departed&&p.age>=18&&p.age<55);
    for(const p of familyRng.shuffle(adults)){
      familyFields(p);
      if(p.partner==null&&familyRng.next()<.18){
        const q=adults.find(q=>backgroundLocalMatch(s,p,q));
        if(q){bond(p,q,2);pair(s,p,q);}
      }
    }
    let living=s.people.filter(p=>!p.dead&&!p.departed).length;
    for(const p of adults){
      const mate=s.people[p.partner];
      if(p.age>=43&&(!mate||mate.age>=43))continue;
      if(p.children.length+(p.untrackedChildren||0)>=4||(mate&&(mate.id<p.id||(mate.children||[]).length+(mate.untrackedChildren||0)>=4)))continue;
      if(familyRng.next()<(mate ? .36 : .02)){
        if(living<400){child(s,p,mate);living++;}
        else { // Beyond the named cast budget, newborns enter the ward aggregate.
          s.wards[p.id%s.wards.length].residents++;
          p.untrackedChildren=(p.untrackedChildren||0)+1;
          if(mate)mate.untrackedChildren=(mate.untrackedChildren||0)+1;
        }
      }
    }
    const backgroundAdults=s.people.filter(q=>!q.rep&&!q.dead&&!q.departed&&q.age>=18).length;
    for(let i=backgroundAdults;i<200&&living<400;i++){if(!newResident(s))break;living++;}
    s.familySeed=familyRng.state;
  }
  s.socialSeed = rng.state;
}
