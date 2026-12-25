import { startCampaign } from "./campaign-start.mjs";
import {streetBook} from './street-book.mjs';
import {impactView} from './incident-impacts.mjs';
import {justiceView,benchNews} from './justice.mjs';
import {associationView,enableAssociationWorld} from './association-world.mjs';
import {enablePremiseWorld,premiseView} from './premise-world.mjs';
import {publicDeskView} from './public-desk.mjs';
import {localRouteView} from './route-status.mjs';
import {districtContextView} from './district-context.mjs';
import {assignmentView,assignmentRoleCatalog} from './assignments.mjs';
import {forwardOfferView,forwardOrderView} from './forward-orders.mjs';
import {provisionsView} from './provisions.mjs';
import {mandateView,listingView} from './delegation.mjs';
import {offerView,observeSiteSigns,signView} from './information.mjs';
import { livelihoodView } from './livelihoods.mjs';
import { transitView } from './mobility.mjs';
import { civicView } from './civic.mjs';
import { industryView,footwearView,lawfulJobsView,outletWholesaleView } from './industry.mjs';
import { productionView } from './ward-production.mjs';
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
const path=args[0] || "blackwater.save.json";
const existing=existsSync(path);const s=existing?load(path):startCampaign(seed,{fullWorld});if(assoc)enableAssociationWorld(s);if(pw)enablePremiseWorld(s);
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
      p.debt +
      "d · skill " +
      p.skill +
      (p.school ? " · educated" : " · no schooling") +
      " · unable to work through illness or injury for " +
      p.sick +
      " weeks · heat " +
      p.heat +
      "/8 · convictions " +
      p.record,
  );
  console.log(
    role(s, p) +
      "   •   Reputation " +
      s.orgs
        .filter((g) => g?.active)
        .map((g) => g.name + " " + (p.rep[g.id] || 0))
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
  const job = s.firms[p.job];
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
  console.log(
    "Shifts pay 12d plus experience, schooling and membership. Crime shifts and shipments add 2 heat, tournaments add 3. At 8 you lose your post and pay 18d.",
  );
  if (!rlStarted)
    for (const row of milestones(s).slice(-3))
      console.log("Week " + row[0] + "  " + describe(s, row));
  console.log(
    "\nsocial  •  go market|garden|reading-room  •  meet PERSON  •  profile PERSON  •  court PERSON  •  familyof PERSON  •  familytree [PERSON]  •  researchfamily PERSON  •  familyvisit PERSON  •  askfamily PERSON  •  gift PERSON PENNIES  •  meal PERSON  •  elope PERSON  •  reconcile PERSON  •  rentroom  •  familyhome  •  leavecity\nmap   •   district [WARD]   •   discussdistrict PERSON SITE   •   transit   •   routes   •   walk WARD   •   ride ROUTE WARD   •   transitbuy ROUTE   •   civic   •   desk   •   consultdesk works|relief|education   •   study law|commerce|engineering|teaching   •   publicapply ROLE   •   publicresign   •   jobnotices   •   lawfulapply FACILITY   •   lawfulresign   •   petition works|relief|education   •   industries [ID]   •   bulletin   •   industryinvest ID   •   mandates   •   delegate TYPE:ID PERSON LIMIT   •   listings   •   listshare TYPE:ID PRICE   •   buyshare TYPE:ID SELLER   •   wardledger WARD   •   portfolio   •   books FIRM   •   manage FIRM volume|margin|off   •   wagon FIRM\nCRIME   •   street for local actions and debts   /   crime for help   /   people   /   record   /   cases   /   benchnews   /   impacts  /   market   /   groups\nwork #  •  join GROUP after two reputation points  •  leave  •  buy # (25% for 40d, control at 75%)\nhire # (12d/week)  •  study (16d, unlock fraud)  •  loan (40d or 60d by class, cost 8d)\napply # (two reputation points, trust and membership)  •  resign  •  jobs  •  contacts  •  visit PERSON  •  marry PERSON [keep|take]  •  adopt (30d)  •  educate CHILD  •  fund CHILD PENNIES  •  askfamilyaid PERSON (basic family assistance)  •  family  •  livelihood\nWith promotion and 4 experience use ship (cargo) or host (schooled tables). Study to qualify for deputy.\nexpand # (120d)  •  central # (1200d)  •  harbour # (2400d)  •  toll central|harbour 0–10  •  river\nhealth  •  exercise  •  timeline  •  sleep 8h  •  idle 30m  •  buybread [portions]  •  provisions  •  buyprovision [ITEM]  •  wholesalenotices (Market Ward)  •  openstall (local cart/stall, 60d)  •  forwardoffers (Market Ward)  •  forwardorder CART PROCESSOR  •  forwardcancel CART  •  forwardorders  •  shoes  •  buyshoes [CHILD]  •  eat (legacy numeric blocks still accepted)  •  next (weekly close)  •  wait 1–52 (weeks, routine rest/work)  •  inspect #  •  news  •  quit    /    auto-saved",
  );
}
if (!existsSync(path)) save(s, path);
show();
if(s.associationWorld?.enabled)console.log('Association candidate: associations · readassociation VENUE · associationreply VENUE renew|decline|withdraw · incidentchoice VENUE attempt|decline');
if(s.premiseWorld?.enabled)console.log('Closed title candidate: premises · holdpremise FIRM · listpremise FIRM PRICE · readpremise FIRM · buypremise FIRM · reopenpremise FIRM');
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
  if(line==='district'||line.startsWith('district ')){try{const arg=line.split(/\s+/)[1];console.log(districtContextView(s,me,arg==null?undefined:Number(arg)));}catch(e){console.log('Rejected: ',e.message);}rl.prompt();continue;}
  if(line==="jobnotices"){console.log(lawfulJobsView(s,me));save(s,path);rl.prompt();continue;}
  if(line==="shoes"){console.log(footwearView(s,me));rl.prompt();continue;}
  if(line==="provisions"){console.log(provisionsView(s,me));rl.prompt();continue;}
  if(line==="forwardoffers"){try{console.log(forwardOfferView(s,me));save(s,path);}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
  if(line==="forwardorders"){console.log(forwardOrderView(s,me));rl.prompt();continue;}
  if(line==="wholesalenotices"){try{console.log(outletWholesaleView(s,me));save(s,path);}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
  if(line==="industries"||line.startsWith("industries ")){try{console.log(industryView(s,line.split(/\s+/)[1],me));}catch(e){console.log("Rejected:",e.message);}rl.prompt();continue;}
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
      const [command, index] = line.trim().split(/\s+/);
      const subject = s.firms[Number(index)];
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
