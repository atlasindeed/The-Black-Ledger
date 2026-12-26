import {startPrototype} from './prototype-profile.mjs';
import {toolOffers,toolView} from './ordinary-tool.mjs';
import {repairRequests} from './durable-repair.mjs';
import {sellerAskView} from './seller-commodity-ask.mjs';
import {civicPolicyView} from './civic-policy.mjs';
import {monthlyProvisionText} from './monthly-provision-view.mjs';
import {visibleLessons} from './staffed-education.mjs';
import {businessInputView} from './local-business-input.mjs';
import {transitFullWage} from './employment-exit.mjs';
import { startCampaign } from "./campaign-start.mjs";
import {streetBook} from './street-book.mjs';
import {impactView} from './incident-impacts.mjs';
import {justiceView,benchNews} from './justice.mjs';
import {associationView,enableAssociationWorld} from './association-world.mjs';
import {enablePremiseWorld,premiseView} from './premise-world.mjs';
import {publicDeskView} from './public-desk.mjs';
import {savingsView} from './savings.mjs';
import {possessionView} from './possessions.mjs';
import {carryingView} from './carrying.mjs';
import {localRouteView} from './route-status.mjs';
import {districtContextView} from './district-context.mjs';
import {assignmentView,assignmentRoleCatalog} from './assignments.mjs';
import {forwardOfferView,forwardOrderView} from './forward-orders.mjs';
import {provisionsView} from './provisions.mjs';
import {processorCapitalView} from './processor-capital.mjs';
import {mandateView,listingView} from './delegation.mjs';
import {offerView,observeSiteSigns,signView} from './information.mjs';
import { livelihoodView } from './livelihoods.mjs';
import { transitView } from './mobility.mjs';
import { civicView } from './civic.mjs';
import { industryView,footwearView,wardrobeOffers,lawfulJobsView,outletWholesaleView } from './industry.mjs';
import { productionView,wardJobsView } from './ward-production.mjs';
import { treeView } from './genealogy.mjs';
import { socialView, familyView, shortProfile, profileContacts, socialClass } from "./social.mjs";
import { visibleHealth } from "./health.mjs";
import { calendar, schedule } from "./action-time.mjs";
import { business, quantity, person, group, role, firmAt } from "./words.mjs";
import { visibleEvent,describe, personal, timeline, milestones } from "./story.mjs";
import { view } from "./guide.mjs";
import { title, vacancies, track } from "./careers.mjs";
import {eligibleHeirs} from "./lives.mjs";

import { createInterface } from "node:readline";
import {potteryScenario} from './entry-scenario.mjs';
import { existsSync } from "node:fs";
import { start, act, census } from "./game.mjs";
import { save, load } from "./save.mjs";
const args=process.argv.slice(2), seedAt=args.indexOf("--seed");
const seed=seedAt<0 ? 1851 : Number(args[seedAt+1]);
if(seedAt>=0 && (!Number.isSafeInteger(seed) || seed<0 || seed>0xffffffff))throw Error("Seed must be an unsigned 32-bit integer");
if(seedAt>=0)args.splice(seedAt,2);
const assoc=args.includes('--association-world');if(assoc)args.splice(args.indexOf('--association-world'),1);
const pw=args.includes('--premise-world');if(pw)args.splice(args.indexOf('--premise-world'),1);
const fullWorld=args.includes("--full-world");if(fullWorld)args.splice(args.indexOf("--full-world"),1);
const monthlyProvisionPolicy=args.includes("--physical-provisions");if(monthlyProvisionPolicy)args.splice(args.indexOf("--physical-provisions"),1);
const appointmentExitAutonomy=args.includes("--voluntary-work");if(appointmentExitAutonomy)args.splice(args.indexOf("--voluntary-work"),1);
const teacherDevelopment=args.includes("--teacher-development");if(teacherDevelopment)args.splice(args.indexOf("--teacher-development"),1);
const ordinaryProprietorChoice=args.includes("--proprietor-choice");if(ordinaryProprietorChoice)args.splice(args.indexOf("--proprietor-choice"),1);
const ordinaryDurableRepair=args.includes("--durable-repair");if(ordinaryDurableRepair)args.splice(args.indexOf("--durable-repair"),1);
const competitiveWorkshops=args.includes('--workshop-pilot');
if(competitiveWorkshops)args.splice(args.indexOf('--workshop-pilot'),1);
const ordinaryTools=args.includes("--ordinary-tools");if(ordinaryTools)args.splice(args.indexOf("--ordinary-tools"),1);
const prototype=args.includes("--prototype");if(prototype)args.splice(args.indexOf("--prototype"),1);
const path=args[0] || "blackwater.save.json";
const existing=existsSync(path);
if(prototype&&existing)throw Error("--prototype is for a fresh save; resume without the flag.");
if(prototype&&(assoc||pw||monthlyProvisionPolicy||appointmentExitAutonomy||teacherDevelopment||ordinaryProprietorChoice||competitiveWorkshops||ordinaryDurableRepair||ordinaryTools))throw Error("--prototype already chooses one coherent profile; omit separate optional selectors.");
if(monthlyProvisionPolicy&&!fullWorld&&!existing)throw Error("--physical-provisions requires --full-world for a new campaign");
if(appointmentExitAutonomy&&!fullWorld&&!existing)throw Error("--voluntary-work requires --full-world for a new campaign");
if(teacherDevelopment&&!fullWorld&&!existing)throw Error("--teacher-development requires --full-world for a new campaign");
if(ordinaryProprietorChoice&&!fullWorld&&!existing)throw Error("--proprietor-choice requires --full-world for a new campaign");
if(competitiveWorkshops&&!existing&&!fullWorld)throw Error('Choose --full-world for the workshop pilot');
const s=existing?load(path):prototype?startPrototype(seed):startCampaign(seed,{fullWorld,competitiveWorkshops,extraIndustries:competitiveWorkshops?potteryScenario():[],monthlyProvisionPolicy,appointmentExitAutonomy,teacherDevelopment,ordinaryProprietorChoice,ordinaryDurableRepair,ordinaryTools});
if(ordinaryTools&&s.ordinaryTools!==true)throw Error("Ordinary tools require a new full-world campaign or an existing tool-policy save.");
if(competitiveWorkshops&&!s.workshops)throw Error('Choose a fresh save for the workshop pilot');
if(s.workshops)console.log('Market Ward workshops · makers to inspect · buyfrom NUMBER PRODUCT to purchase');
if(ordinaryDurableRepair&&s.ordinaryDurableRepair!==true)throw Error("Durable repair policy requires a new full-world campaign or an existing repair-policy save.");
if(ordinaryProprietorChoice&&s.ordinaryProprietorChoice!==true)throw Error("Proprietor choice policy is selected only at new campaign creation; use a new full-world save.");
if(teacherDevelopment&&!(s.teacherTrainingPolicy===true&&s.teacherJobApplicationPolicy===true))throw Error("Teacher development is selected only at new campaign creation; use a new full-world save.");
if(appointmentExitAutonomy&&s.appointmentExitAutonomy!==true)throw Error("Voluntary work policy is selected only at new campaign creation; use a new full-world save.");
if(monthlyProvisionPolicy&&s.monthlyProvisionPolicy!==true)throw Error("Physical provision policy is selected only at new campaign creation; use a new full-world save.");
if(assoc)enableAssociationWorld(s);if(pw)enablePremiseWorld(s);
function show(rlStarted = false) {
  const p = s.people[s.playerId],
    c = census(s), date = calendar(s);
  if (s.gameOver) {console.log(s.gameOver.type==="departure"?"\nCAMPAIGN ENDED · The household has left Blackwater. Type timeline, news or quit.":"\nGAME OVER · " + p.name + " died at age " + p.age + " without an adult heir. Type timeline, news or quit.");return;}
  const rest = schedule(p);
  console.log(
    "\n   THE BLACK LEDGER    /    BLACKWATER    •    Week " +
      s.week + " · Day " + date.day + " · " + date.label + " " + String(date.hour).padStart(2,"0")+":"+String(date.minute).padStart(2,"0")+
      "    /    " +
      (1851 + Math.floor((s.week - 1) / 52)),
  );
  console.log(
    c.population +
      " residents · " +
      c.employed +
      " working · Fen County imports " +
      s.importedFoodPortions +
      " food portions / exports " +
      s.exports +
      " textiles",
  );
  console.log(
    p.name +
      " · " +
      socialClass(s,p) + " · age " + p.age +
      " · " +
      p.cash +
      "d · debt " +
      (p.debt??"unrecorded") +
      "d · skill " +
      (p.skill??"unrecorded") +
      (p.school == null ? " · schooling unrecorded" : p.school ? " · educated" : " · no schooling") +
      " · unable to work through illness or injury for " +
      (p.sick??"unrecorded") +
      " weeks · heat " +
      (p.heat??"unrecorded") +
      "/8 · convictions " +
      (p.record??"unrecorded"),
  );
  console.log(
    role(s, p) +
      "   •   Reputation " +
      s.orgs
        .filter((g) => g?.active)
        .map((g) => g.name + " " + (p.rep ? p.rep[g.id] || 0 : "unrecorded"))
        .join(" / ") +
      "   •   d = pennies",
  );
  console.log(
    "\nBusiness numbers are command shortcuts. Try work 0 or books 0.\nOrdinary assignments: assignments · askduty PERSON ROLE (type dutyroles) · asksupplement PERSON ROLE (lawful weekend) · dutyshift ID · declineduty ID · reviewduty ID [PERSON] · seekconcern ID PERSON · closeconcern ID.",
  );
  for (const b of s.firms) {
    const title = b.corporate
      ? group(s, b.org) + " (trustee " + person(s, b.owner) + ")"
      : person(s, b.owner);
    console.log(
      "[" +
        b.id +
        "] " +
        business(s, b) +
        " · " +
        (b.closed ? "closed" : "price " + b.quote + "d") +
        " · " +
        b.cash +
        "d cash · owned by " +
        title +
        (b.shares[s.playerId] && !b.corporate
          ? " · your share " + b.shares[s.playerId] + "%"
          : ""),
    );
  }
  console.log("Residence · " + (p.residence?.kind || "unrecorded"));
  console.log("Fatigue " + rest.fatigue + " · Sleep " + rest.slept + "/2 blocks today · Awake " + rest.awake + " blocks");
  const job = s.firms[p.job],omnibus=s.transport?.routes[p.transitJob];
  console.log(
    job
      ? business(s, job) +
          " / " +
          title(p, job) +
          " / " +
          (job.rate + 4 * p.rank) +
          "d weekly / " +
          p.service +
          " weeks / " +
          track(job)
      : omnibus?.workers.includes(p.id)
        ? omnibus.name + " / omnibus worker / " + transitFullWage(omnibus,p,s.week+1) + "d per full work week"
        : "No standing post",
  );
  if (p.barred)
    console.log(
      "Court suspension • " +
        p.barred +
        " weeks left. Legitimate work is available.",
    );
  if (p.partner != null)
    console.log("Household with " + s.people[p.partner].name);
  const monthly=monthlyProvisionText(p);if(monthly)console.log(monthly);
  console.log(
    "Shifts pay 12d plus experience, schooling and membership. Crime shifts and shipments add 2 heat, tournaments add 3. At 8 you lose your post and pay 18d.",
  );
  if(s.teacherJobApplicationPolicy===true)console.log("Local school employment: readjob 13 • apply 13 (qualified adult, dated local vacancy, owner contact and marks).");
  if(s.teacherTrainingPolicy===true)console.log("Local vocational notice: readtraining SCHOOL • localtraining teaching (current acquired funded term; no job guarantee).");
  if (!rlStarted)
    for (const row of milestones(s).slice(-3))
      console.log("Week " + row[0] + "  " + describe(s, row));
  console.log(
    "\nsocial  •  go market|garden|reading-room  •  meet PERSON  •  profile PERSON  •  court PERSON  •  familyof PERSON  •  familytree [PERSON]  •  researchfamily PERSON  •  familyvisit PERSON  •  askfamily PERSON  •  gift PERSON PENNIES  •  meal PERSON  •  elope PERSON  •  reconcile PERSON  •  rentroom  •  familyhome  •  leavecity\nmap   •   district [WARD]   •   discussdistrict PERSON SITE   •   transit   •   routes   •   walk WARD   •   ride ROUTE WARD   •   transitbuy ROUTE   •   transitjobs   •   transitapply ROUTE   •   transitresign   •   transitretire   •   transitwages   •   transitwagerequest RATE   •   transitwageapprove ROUTE WORKER   •   transitwagerefuse ROUTE WORKER   •   civic   •   desk   •   consultdesk works|relief|education   •   bank   •   bankdeposit PENNIES   •   bankwithdraw PENNIES   •   study law|commerce|engineering|teaching|medicine   •  lessons (local posted staffed courses)  •  offerlesson SCHOOL  •  staffedstudy TEACHER   •   publicapply ROLE   •   publicresign   •   jobnotices   •   wardapply WARD   •   wardwork   •   wardresign   •   lawfulapply FACILITY   •   lawfulresign   •   industryresign (own current local workplace)   •   petition works|relief|education   •   reliefclaim (documented household need at the staffed desk)   •   industries [ID]   •   bulletin   •   industryinvest ID   •   mandates   •   delegate TYPE:ID PERSON LIMIT   •   listings   •   listshare TYPE:ID PRICE   •   buyshare TYPE:ID SELLER   •   wardledger WARD   •   portfolio   •   books FIRM   •   payroll FIRM (entitled receipts)   •   manage FIRM volume|margin|off   •   wagon FIRM\nCRIME   •   street for local actions and debts   /   crime for help   /   people   /   record   /   cases   /   benchnews   /   impacts  /   market   /   groups\nwork #  •  join GROUP after two reputation points  •  leave  •  buy # (25% for 40d, control at 75%)\nhire # (12d/week)  •  study (16d, unlock fraud)  •  loan (40d or 60d by class, cost 8d)\napply # (two reputation points, trust and membership)  •  resign  •  jobs  •  contacts  •  visit PERSON  •  marry PERSON [keep|take]  •  adopt (30d)  •  educate CHILD  •  fund CHILD PENNIES  •  askfamilyaid PERSON (basic family assistance)  •  family  •  livelihood\nWith promotion and 4 experience use ship (cargo) or host (schooled tables). Study to qualify for deputy.\nexpand # (120d)  •  central # (1200d)  •  harbour # (2400d)  •  toll central|harbour 0–10  •  river\nhealth  •  clinic  •  consultclinic (when staffed and you are unwell)  •  exercise  •  timeline  •  sleep 8h  •  idle 30m  •  buybread [portions]  •  provisions  •  buyprovision [ITEM]  •  searchprovision (record funded unmet local need)  •  shareprovision CHILD (one held serving, present family)  •  takeprovision FACILITY ITEM (sole owner draw)  •  retainprovision FACILITY (next funded source portion)  •  wholesalenotices (Market Ward)  •  openstall (local cart/stall, 60d)  •  reopenstall ID (actual dormant title recapitalization)  •  fundstall ID (stocked inactive payroll reserve)  •  processorcapital (actual titled quotes)  •  offercapital ID  •  fundwork ID  •  declinecapital ID  •  commodityasks (own acquired quote)  •  readcommodityask FACILITY  •  setcommodityask FACILITY PRICE  •  businessinputs (local acquired public commercial offers)  •  inspectbusinessinput FIRM  •  buybusinessinput FIRM SUPPLIER QUANTITY  •  forwardoffers (Market Ward)  •  forwardorder CART PROCESSOR  •  forwardcancel CART  •  forwardorders  •  shoes  •  buyshoes [CHILD]  •  wardrobe  •  buygear PRODUCT  •  possessions  •  equipitem ID  •  putawayitem ID  •  collectitem ID  •  repairs (optional local repair notices)  •  requestrepair ID  •  tools  •  buytool FACILITY PRODUCT  •  selecttool ID  •  cleartool  •  eat (legacy numeric blocks still accepted)  •  next (weekly close)  •  wait 1–52 (weeks, routine rest/work)  •  inspect #  •  news  •  quit    /    auto-saved",
  );
}
if (!existsSync(path)) save(s, path);
show();
if(s.associationWorld?.enabled)console.log('Association candidate: associations · readassociation VENUE · associationreply VENUE renew|decline|withdraw · incidentchoice VENUE attempt|decline');
if(s.premiseWorld?.enabled)console.log('Closed title candidate: premises · holdpremise FIRM · listpremise FIRM PRICE · readpremise FIRM · buypremise FIRM · reopenpremise FIRM · closepremise FIRM · reusepremise FIRM TRADE · retirepremise FIRM');
const rl = createInterface({ input: process.stdin, prompt: "Ledger › " });
rl.prompt();
for await (const line of rl) {
  if (line === "quit") break;
  const me = s.people[s.playerId];
  if(s.gameOver && !["timeline","news"].includes(line)){console.log("Campaign ended. Type timeline, news or quit.");rl.prompt();continue;}
  if(line==="mandates"){console.log(mandateView(s,me));rl.prompt();continue;}
  if(line==="listings"){console.log(listingView(s,me));rl.prompt();continue;}
  if(line==="bulletin"){console.log(offerView(s,me));rl.prompt();continue;}
  if(line==="places"||/^look [0-9]+$/.test(line)){observeSiteSigns(s,me);console.log(signView(s,me,line==="places"?null:Number(line.slice(5))));save(s,path);rl.prompt();continue;}
  if(line==="dutyroles"){console.log(assignmentRoleCatalog().map(r=>r.role+" · "+r.label+(r.requiresSchool?" · basic schooling required":"")).join("\n"));rl.prompt();continue;}
  if(line==="associations"){console.log(associationView(s,me));rl.prompt();continue;}
  if(line==="premises"){console.log(premiseView(s,me));rl.prompt();continue;}
  if(line==="assignments"){console.log(assignmentView(s,me));rl.prompt();continue;}
  if(line==="livelihood"){console.log(livelihoodView(s,me));rl.prompt();continue;}
  if(line==="help"){show(true);rl.prompt();continue;}
  if(line==="social"){console.log(socialView(s,me));rl.prompt();continue;}
  if(line==='routes'){console.log(localRouteView(s,me));rl.prompt();continue;}
  if(line==="transit"){console.log(transitView(s,me));rl.prompt();continue;}
  if(line==="impacts"){console.log(impactView(s,me));rl.prompt();continue;}
  if(line==="benchnews"){console.log(benchNews(s,me));rl.prompt();continue;}
  if(line==="street"){console.log(streetBook(s,me));rl.prompt();continue;}
  if(line==="cases"){console.log(justiceView(s,s.people[s.playerId]));rl.prompt();continue;}
  if(line==="civic"){console.log(s.government?civicView(s):"Civic records pending");rl.prompt();continue;}
  if(line==='desk'){console.log(publicDeskView(s,me));rl.prompt();continue;}
  if(line==='bank'){const b=savingsView(s,me);console.log(b.location+' · '+b.balance+'d personal savings · '+b.rate+'% annual funded interest · '+(b.available?'Available now: '+b.clerk:'Counter unavailable now'));if(b.receipt)console.log(b.receipt.kind+' '+b.receipt.amount+'d · balance '+b.receipt.balance+'d');rl.prompt();continue;}
  if(line==='district'||line.startsWith('district ')){try{const arg=line.split(/\s+/)[1];console.log(districtContextView(s,me,arg==null?undefined:Number(arg)));}catch(e){console.log('Rejected: ',e.message);}rl.prompt();continue;}
  if(line==="wardjobs"){console.log(wardJobsView(s,me));save(s,path);rl.prompt();continue;}
  if(line==="jobnotices"){console.log(lawfulJobsView(s,me));console.log(wardJobsView(s,me));save(s,path);rl.prompt();continue;}
  if(line==="shoes"){console.log(footwearView(s,me));rl.prompt();continue;}
  if(line==="wardrobe"){const w=wardrobeOffers(s,me);console.log(w.local?w.seller+"\n"+w.offers.map(x=>(x.seller?x.seller+" · ":"")+x.product+" · "+x.label+" · "+x.price+"d · "+x.stock+" available").join("\n"):"Visit Market Ward for actual wardrobe offers.");rl.prompt();continue;}
  if(line==="tools"){console.log(JSON.stringify({localOffers:toolOffers(s,me),ownedTools:toolView(s,me)},null,2));rl.prompt();continue;}
  if(line==="repairs"){const rows=repairRequests(s,me);console.log(rows.length?rows.map(q=>q.item+" · "+q.seller+" · "+q.price+"d on completed repair, possible condition "+q.condition+"→"+q.possibleCondition+"%, deposit now, collect locally after settlement").join("\n"):"No eligible observed local repair offers.");rl.prompt();continue;}
  if(line==="possessions"){const a=possessionView(s,me);console.log(a.length?a.map(x=>x.id+" · "+x.label+" · "+x.condition+" · "+(x.equipped?"equipped":x.custody)+(x.wardName?" in "+x.wardName:"")).join("\n"):"No recorded durable personal possessions.");const c=carryingView(me);console.log("Carried space "+c.used+"/"+c.limit);rl.prompt();continue;}
  if(line==="provisions"){console.log([monthlyProvisionText(me),provisionsView(s,me)].filter(Boolean).join("\n"));rl.prompt();continue;}
  if(line==="processorcapital"){
   const v=processorCapitalView(s,me);
   if(!v.opportunities.length)console.log("No available local titled processor capital decision.");
   for(const x of v.opportunities){
    console.log("["+x.id+"] "+x.name+" · "+x.share+"% held · "+x.cash+"d working cash");
    for(const [command,q] of Object.entries(x.actions))console.log("  "+command+" "+x.id+" · "+(q.durationUnits*15)+" min · "+q.cost+"d proposed contribution · "+q.wages+"d wage budget · "+q.inputs+"d input budget");
    if(x.ownConsent)console.log("  Your "+x.ownConsent.cost+"d consent is recorded for week "+x.ownConsent.week);
   }
   if(v.receipt)console.log("Your facility #"+v.receipt.facility+" · week "+v.receipt.week+" · "+v.receipt.decision+" · "+v.receipt.capital+"d");
   console.log("Authorizing or declining spends nothing; contributions retain title and guarantee no sale.");rl.prompt();continue;
  }
  if(line==="forwardoffers"){try{console.log(forwardOfferView(s,me));save(s,path);}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
  if(line==="lessons"){const rows=visibleLessons(s,me);console.log(rows.map(x=>s.firms[x.firm].name+" · "+s.people[x.teacher].name+" ["+x.teacher+"] · "+x.fee+"d · "+x.units*15+" minutes · staffedstudy "+x.teacher).join("\n")||"No available local staffed lesson currently posted.");rl.prompt();continue;}
  if(line==="commodityasks"){console.log(JSON.stringify(sellerAskView(s,me),null,2));rl.prompt();continue;}
  if(line==="businessinputs"){const rows=businessInputView(s,me);console.log(rows.map(b=>b.name+' ['+b.buyer+'] · inspectbusinessinput '+b.buyer+(b.observed?'\nObserved week '+b.observed.week+(b.current?'':' · stale')+'\n'+b.observed.offers.map(o=>o.name+' ['+o.supplier+'] '+o.item+' '+o.quantity+' at '+o.price+'d · buybusinessinput '+b.buyer+' '+o.supplier+' QUANTITY').join('\n'):' · no acquired counter quote')).join('\n')||'No local ordinary business under your authority.');rl.prompt();continue;}
  if(line==="forwardorders"){console.log(forwardOrderView(s,me));rl.prompt();continue;}
  if(line==="wholesalenotices"){try{console.log(outletWholesaleView(s,me));save(s,path);}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
  if(line==="industries"||line.startsWith("industries ")){try{console.log(industryView(s,line.split(/\s+/)[1],me));}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
  if(line==='policy'){console.log(JSON.stringify(civicPolicyView(s,s.people[s.playerId])));rl.prompt();continue;}
  if(line.startsWith("wardledger ")){try{console.log(productionView(s,Number(line.split(/\s+/)[1])));}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
  if(line==="familytree"||line.startsWith("familytree ")){try{const id=line.split(/\s+/)[1];const q=id===undefined?me:s.people[Number(id)];if(!q)throw Error("No such person");console.log(treeView(s,me,q));}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
  if(line.startsWith("profile ")||line.startsWith("familyof ")){try{const [verb,id]=line.split(/\s+/);const q=s.people[Number(id)];if(!profileContacts(s,me).includes(q))throw Error("Person not known or present");console.log(verb==="profile"?shortProfile(s,me,q):familyView(s,me,q));}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
  if (line === "health") {const h=visibleHealth(me);console.log("Health · "+h.condition+" · "+(h.diagnoses.join(", ")||"no diagnosed hereditary conditions"));console.log("Habits · "+Object.entries(h.habits).map(([k,v])=>k+" "+Math.round(v*100)+"%").join(", "));rl.prompt();continue;}
  if (view(s, line)) {
    rl.prompt();
    continue;
  }
  if (line === "jobs") {
    for (const b of s.firms)
      console.log(
        "[" +
          b.id +
          "] " +
          business(s, b) +
          " · " +
          vacancies(s, b) +
          " openings at " +
          b.rate +
          "d a week" +
          (b.market === "fraud" ? " · schooling required" : "") +
          (b.corporate
            ? " · held by " + group(s, b.org) + " through "
            : " · proprietor ") +
          person(s, b.owner) +
          " (trust " +
          (me.trust[b.owner] || 0) +
          ") · deputy " +
          (s.people[b.deputy]?.name || "none"),
      );
  } else if (line === "contacts") {
    for (const [id, v] of Object.entries(me.trust))
      console.log(
        id,
        s.people[id].name,
        "trust",
        v,
        s.people[id].dead
          ? "deceased"
          : s.people[id].partner != null
            ? "married"
            : "single",
      );
    for (const [title, values] of [
      ["Experience", me.experience],
      ["Preferences", me.tastes],
      ["Traits", me.traits],
    ])
      console.log(
        title +
          " · " +
          Object.entries(values)
            .map(
              ([k, n]) =>
                k +
                " " +
                (title === "Experience" ? n : Math.round(n * 100) + "%"),
            )
            .join(", "),
      );
    console.log("Virtue · " + (me.virtue || "none"));
  } else if (line === "family") {
    const ids = new Set(
      [me.id, me.partner, ...me.children, ...me.parents].filter((i) => i != null),
    );
    for (const id of ids) {
      const p = s.people[id];
      console.log(
        p.name +
          ", age " +
          p.age +
          (p.dead ? " (deceased)" : p.school ? " (educated)" : "") +
          " · parents " +
          ((p.parents||[]).map((i) => person(s, i)).join(" and ") || "unknown") +
          " · children " +
          ((p.children||[]).map((i) => person(s, i)).join(", ") || "none") +
          " · spouse " +
          (s.people[p.partner]?.name || "none") + (p.schoolYears ? " · school years " + p.schoolYears : ""),
      );
    }
    console.log(
      "Eligible adult heirs · " +
        (eligibleHeirs(s, me)
          .map((q) => q.name)
          .join(", ") || "none"),
    );
  } else if (line === "river") {
    console.log(
      "Blackwater River flows east to the sea. The Crown bridge is free but distant.",
    );
    for (const c of s.crossings)
      console.log(
        c.kind +
          " bridge · " +
          (c.firm == null ? "government crossing" : firmAt(s, c.firm)) +
          " · " +
          c.toll +
          "d toll · " +
          c.used +
          " of " +
          c.capacity +
          " trips",
      );
  } else if (line === "timeline") console.log(timeline(s));
  else if (line === "news") {
    for (const row of s.events.slice(-25).filter(row=>visibleEvent(s,row)))
      console.log("Week " + row[0] + "  " + describe(s, row));
  } else {
    try {
      const cursor = s.events.length;
      const result = act(s, line);
      if(line.startsWith('readdevelopment ')&&result?.id)console.log('Approved local municipal building right · '+result.price+'d · funded construction '+result.constructionCost+'d · '+result.materials+' timber lots. No building or business until work and separate founding complete.');
      if(line.startsWith('builddevelopment ')&&result?.contract!=null)console.log('Development commissioned · '+result.price+'d municipal right · '+result.cost+'d funded works · shell not yet completed.');
      if(line.startsWith('readjob ')&&result)console.log('Local school notice: '+(result.vacancies??0)+' funded vacancies at '+(result.weeklyRate??0)+'d base wage.');
      if(line==='apply 13'&&result?.status)console.log('Local timed job application: '+result.status+'.');
      if(line.startsWith('readtraining ')&&result)console.log(result.available?'Current acquired funded local teaching term; no appointment promised.':'No available term recorded.');
      if(line==='localtraining teaching'&&result?.tuition)console.log('Completed actual paid local term '+result.term+' · '+result.tuition+'d public tuition.');
      if(line==='transitwages'&&result?.status==='observed'){console.log(result.own?'Current full-week wage '+result.own.currentRate+'d':'No omnibus appointment.');console.log(result.notices.length?result.notices.map(n=>'Route '+n.route+' · worker '+n.worker+' requests '+n.rate+'d').join('\n'):'No current local wage proposals on your controlled route.');}
      if(line!=='transitwages'&&line.startsWith('transitwage')&&result?.status)console.log('Wage proposal '+result.status+' · '+(result.rate??'?')+'d/week'+(result.terms?' · effective paid week '+result.terms.effectiveSettlementWeek:''));
      if(line==='transitjobs'&&result?.notices)console.log(result.notices.length?result.notices.map(n=>'['+n.route+'] '+s.transport.routes[n.route].name+' · '+n.rate+'d for full work week · observed week '+n.week).join('\n'):'No currently funded local omnibus vacancy observed.');
      if(line==='industryresign'&&result?.facility!=null)console.log('Local industrial appointment ended · no current recorded work forfeited.');
      if(['transitresign','transitretire'].includes(line)&&result?.kind)console.log('Omnibus '+result.kind+' recorded · earned wages due '+result.earnedWages+'d.');
      if(line.startsWith('transitapply ')&&result?.route!=null)console.log('Omnibus appointment accepted · '+result.rate+'d full week · new service capacity next period.');
      const [command, index] = line.trim().split(/\s+/);
      const subject = s.firms[Number(index)];
      if(['found','branch'].includes(command)&&result?.outcome)
        console.log(result.outcome==='completed'?'Formation completed · '+result.amount+'d at '+result.siteId:'Formation '+result.outcome+' · '+(result.reason||'Application interrupted')+' · no capital charged');
      if(s.workshops&&['makers','buyfrom'].includes(command))console.log(result.text);
      if (result?.forcedRest) console.log("Exhausted: you were forced to rest; the requested action did not happen.");
      if (!result?.forcedRest && command === "price")
        console.log(
          me.name +
            " set the price at " +
            business(s, subject) +
            " to " +
            subject.ask +
            "d for " +
            quantity(1, subject.market) +
            ".",
        );
      if (!result?.forcedRest && command === "supply")
        console.log(
          me.name +
            (subject.auto ? " enabled" : " stopped") +
            " automatic purchases of " +
            subject.market +
            " for " +
            business(s, subject) +
            ".",
        );
      const rows = s.events.slice(cursor);
      if (!result?.forcedRest && command === "loan")
        console.log(
          me.name +
            " borrowed " +
            (me.debt - 8) +
            "d from Blackwater Mutual Bank and owes " +
            me.debt +
            "d including interest.",
        );
      const highlights = milestones(s, rows);
      for (const row of (highlights.length
        ? highlights
        : rows.filter((row) => personal(s, row))
      ).slice(0, 6))
        console.log("Week " + row[0] + "  " + describe(s, row));
    } catch (e) {
      console.log("Rejected:", e.message);
      rl.prompt();
      continue;
    }
    save(s, path);
    show(true);
  }
  rl.prompt();
}
