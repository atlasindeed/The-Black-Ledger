import {venueWorkView,venueWorkAction} from './venue-work.mjs';
import {street,streetOrder,policies} from "./ledger.mjs";
import {startPrototype} from "../../reboot/prototype-profile.mjs";
import {localEmploymentPreparation} from '../player-slice/local_employment_projection.mjs';
import {wardJobsView} from '../../reboot/ward-production.mjs';
import {transitPreparation} from '../player-slice/transit_projection.mjs';
import {wardrobeAppearance} from "../../reboot/wardrobe.mjs";
import { outletWholesaleView } from "../../reboot/industry.mjs";
import { provisionBakery } from "../../reboot/provisions.mjs";
// Local source client. All time, reservations and transactions belong to reboot.
import { start, act } from "../../reboot/game.mjs";
import {startCampaign} from "../../reboot/campaign-start.mjs";
import {
  advanceUnits,
  calendar,
  clockUnits,
  UNITS_PER_WEEK,
} from "../../reboot/clock.mjs";
import { sceneFrame, compileSceneSlots } from "../../reboot/scene-presence.mjs";
import { profileProjection, known, venueFor, gender } from "../../reboot/social.mjs";
import { load, save } from "../../reboot/save.mjs";
import { projectPlayer } from "../player-slice/player_projection.mjs";
import { cityMapProjection } from "./city-map.mjs";
import { pathToFileURL } from "node:url";
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const scenes = JSON.parse(
  readFileSync(new URL("plates.json", import.meta.url)),
);
export const campaignProfiles=JSON.parse(readFileSync(new URL("campaign-profiles.json",import.meta.url)));
export function campaignOptions(profile = "") {
  const choices=profile ? profile.split("+") : [];
  if(new Set(choices).size!==choices.length || choices.some(id=>!campaignProfiles.some(p=>p.id===id)))
    throw Error("Unknown campaign policy selection.");
  return Object.fromEntries(campaignProfiles.map(p=>[p.property,choices.includes(p.id)]));
}
export function campaignDetails(s) {
  return Object.fromEntries(campaignProfiles.map(p=>[p.id,(p.savedProperties??[{property:p.property,label:p.label}]).map(v=>({label:v.label,enabled:s[v.property]===true}))]));
}
export function campaignSummary(s) {
  return Object.fromEntries(Object.entries(campaignDetails(s)).map(([id,details])=>[id,details.every(v=>v.enabled)]));
}
export function step(s) {
  // Let the ordinary scheduler choose for everyone, including the protagonist.
  // Only game.act owns weekly settlement.
  if ((clockUnits(s) + 1) % UNITS_PER_WEEK === 0) act(s, "next");
  else
    advanceUnits(
      s,
      () => {
        throw Error("Unexpected settlement");
      },
      1,
    );
}
export function opening(key, proof = false, profile = "") {
  if (key === "life") { assert(!proof); return startCampaign(1851,campaignOptions(profile)); }
  if(profile)throw Error("Campaign policies apply only to Your life.");
  const s = start();
  assert(scenes[key]?.demo !== false, "Choose Your life to arrive at a workplace");
  for (const command of scenes[key][proof ? "proof" : "route"]) act(s, command);
  if (!proof) step(s);
  return s;
}
export function validate(f) {
  const { presence: p, layout: l } = f;
  assert.equal(f.schema, "blackwater.scene-frame.v1");
  assert(["player", "developer"].includes(f.mode));
  assert.equal(l.unit, p.unit);
  assert.equal(l.venue, p.venue);
  const slots = compileSceneSlots(f.templateId),
    used = [],
    ids = new Set(p.people.map((x) => x.actorId));
  assert.equal(ids.size, p.people.length);
  if (f.mode === "player") assert(ids.has(p.viewerId));
  for (const a of p.people)
    assert(
      a.artAnchorOnly &&
        a.from <= p.unit &&
        a.until > p.unit &&
        a.ward === p.ward &&
        a.venue === p.venue &&
        (a.identityKnown || a.name === null),
    );
  for (const x of l.posed) {
    const slot = slots.find((t) => t.id === x.slotId);
    assert(
      ids.delete(x.actorId) && x.illustrative && slot?.poses.includes(x.pose),
    );
    assert.deepEqual(x.anchor, slot.anchor);
    assert.equal(x.layer, slot.layer);
    const person = p.people.find((a) => a.actorId === x.actorId);
    assert(!slot.actions || slot.actions.includes(person.action));
    for (const t of used)
      assert(
        Math.hypot(
          t.anchor[0] - slot.anchor[0],
          t.anchor[1] - slot.anchor[1],
        ) >=
          t.radius + slot.radius,
      );
    used.push(slot);
  }
  assert.deepEqual([...ids].sort(), [...l.omitted].sort());
}
// A life is one actual save. Art plates are selected from compatible live
// reservations, never from a button that moves the player or creates a crowd.
export function currentPlate(s) {
  const p = s.people[s.playerId], hud = projectPlayer(s, calendar);
  const current = p.schedule?.current;
  // This is a real occupied site, not the fixed reference plate's site.
  // Scene lookup is by the current reservation and compatible artwork; the
  // authored model must not describe a different tenant after a conversion.
  if (current && current.start <= clockUnits(s) && current.until > clockUnits(s)) {
    for (const [key,cfg] of Object.entries(scenes)) {
      const binding=cfg.binding;
      if (!binding) continue;
      let scope=null;
      if (binding.venue==="workplace" && current.action==="work") {
        const firm=s.firms[current.firm];
        const site=s.propertySites.sites.find(t=>t.occupant===firm?.id);
        const sign=hud.signs.find(t=>t.id===firm?.id && t.nearby && t.type===binding.signType);
        const personallyKnown=binding.ownWork && firm && (p.job===firm.id || firm.owner===p.id);
        if (firm && !firm.closed && site && (sign || personallyKnown) && firm.market===binding.market && (!binding.authoredSign || sign?.name===binding.authoredSign) && site.ward===s.wards[p.locationWard].name)
          scope={ward:p.locationWard,venue:"workplace",siteId:site.id,templateId:cfg.scope.templateId};
      } else if (binding.venue===current.venue && binding.ward===p.locationWard)
        scope={...cfg.scope,ward:p.locationWard};
      if (!scope) continue;
      const candidate=view(s,key,false,scope);
      if (!candidate.away) return {...candidate,plate:key};
    }
  }
  const action = current && current.start <= clockUnits(s) && current.until > clockUnits(s) ? current.action : null;
  return {clock:hud.clock,title:hud.location.name,away:true,plate:null,ownActivity:action};
}
export function view(s, key, proof = false, scopeOverride = null) {
  if (key === "life") { assert(!proof); return currentPlate(s); }
  const cfg = scenes[key];
  assert(cfg && (proof || cfg.demo !== false || scopeOverride), "Choose Your life to arrive at a workplace");
  const me = s.people[s.playerId],
    hud = projectPlayer(s, calendar);
  const scope = scopeOverride ?? cfg.scope;
  let f;
  try {
    f = sceneFrame(s, {
      ...scope,
      mode: proof ? "developer" : "player",
      viewerId: proof ? null : me.id,
      ...(scopeOverride ? {focusActorId:me.id} : {}),
    });
  } catch (e) {
    if (!proof && e.message.includes("no current reservation"))
      return { clock: hud.clock, title: hud.location.name, away: true };
    throw e;
  }
  validate(f);
  const site = s.propertySites.sites.find((t) => t.id === f.presence.siteId);
  const firm = s.firms[site?.occupant];
  const sign = hud.signs.find((t) => t.id === firm?.id && t.nearby);
  const personallyKnown = !!(scopeOverride && cfg.binding?.ownWork && firm && (me.job===firm.id || firm.owner===me.id));
  if(scopeOverride && cfg.binding?.venue==="workplace") {
    assert(firm?.market===cfg.binding.market && !firm.closed);
    assert(personallyKnown || (sign?.type===cfg.binding.signType && (!cfg.binding.authoredSign || sign.name===cfg.binding.authoredSign)));
  }
  const title = site
    ? ((proof || personallyKnown ? firm?.name : sign?.name) ?? "Workshop")
    : cfg.title;
  // Scene-frame remains canonical. A smaller, authored room has a fixed
  // number of checked art-only placements; never stack bodies in furniture.
  const artSlots=cfg.artSlots;
  if (artSlots) {
    assert(artSlots.every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)));
    for(let i=0;i<artSlots.length;i++)for(let j=0;j<i;j++)
      assert(Math.hypot(artSlots[i][0]-artSlots[j][0],artSlots[i][1]-artSlots[j][1])>=.86);
  }
  const visible = artSlots ? f.layout.posed.slice(0,artSlots.length) : f.layout.posed;
  const actors = visible.map((x,i) => {
    const a = f.presence.people.find((t) => t.actorId === x.actorId),
      q = s.people[x.actorId];
    const meet =
      !proof &&
      q !== me &&
      q.age >= 18 &&
      !!q.rep &&
      !known(me, q) &&
      venueFor(s, q) === s.social.location &&
      s.social.location === scope.venue;
    const appearance = profileProjection(s, me, q)?.appearance;
    const observed = appearance
      ? [appearance.ageBand, appearance.gender, "·", appearance.dress].join(" ")
      : a.identityKnown
        ? "Known by name"
        : "No introduction yet";
    return {
      ...x,
      ...(artSlots ? {artAnchor:artSlots[i]} : {}),
      look: appearance?.gender ?? gender(q),
      label: a.name ?? "A stranger",
      activity: a.action,
      detail: proof
        ? firm?.owner === q.id
          ? "Proprietor"
          : "Recorded reservation"
        : q === me
          ? "You"
          : observed,
      meet,
      ...(wardrobeAppearance(s,q).length?{wardrobe:wardrobeAppearance(s,q)}:{}),
    };
  });
  // Send only the camera packet, never a save or private reservation fields.
  return {
    schema: f.schema,
    mode: f.mode,
    template: f.templateId,
    clock: hud.clock,
    title,
    actors,
    site: site?.id,
    building: site?.buildingId,
    district: s.wards[scope.ward].name,
    omitted: f.layout.omitted.length+f.layout.posed.length-visible.length,
    ...(proof && firm?.market === "bread" && !firm.closed
      ? { loaves: firm.loaves ?? 0 }
      : {}),
    canBuy:
      !proof &&
      sign?.type === "bakery" &&
      sign.open &&
      provisionBakery(s, me) === firm,
  };
}
// The existing player-slice controls issue these same local orders.
export function dayOrder(s, action, arg) {
  if(action==="refresh")return "Current life refreshed.";
  if(['venue-observe','venue-shift','venue-affiliation','venue-appointment'].includes(action)){
    const choice=action.slice(6);
    const result=venueWorkAction(s,choice,arg);
    if(choice==='observe')return "Observed "+result.observation.name+" · public tavern frontage.";
    if(choice==='shift')return result.actualWage>0?"Actual venue shift paid "+result.actualWage+"d.":"Shift not completed or unpaid.";
    if(choice==='affiliation')return result.affiliationHeld?"Recorded affiliation accepted.":"Affiliation not accepted.";
    return result.appointed?"Regular venue appointment recorded.":"Appointment not accepted.";
  }
  const before = projectPlayer(s, calendar);
  if(action==="wardjobs"){
    if(arg||!before.local_employment.canObserve)throw Error("Visit the local cooperative notice.");
    return wardJobsView(s,s.people[s.playerId]);
  }
  if(action==="wholesalenotices"){
    if(!before.own_outlets.canObserve)throw Error("Visit Market Ward to read the public wholesale notice.");
    const p=s.people[s.playerId];outletWholesaleView(s,p);
    return p.outletWholesaleObservation?.week===s.week?"Read the posted wholesale notice. Availability can change; no order has been placed.":"No current weekly wholesale notice is recorded.";
  }
  let reopening=null,teachingBefore=null;
  const commands = { eat: "eat", sleep: "sleep 8h", rentroom: "rentroom", market: "go market", savingsdesk:"go reading-room", buyshoes:"buyshoes", wait4h: "idle 4h" };
  let line;
  if(action==='searchprovision'&&before.provision_search?.available)line='searchprovision';
  else if(action==='shareprovision'&&before.family_provisions?.contacts.some(x=>String(x.person)===arg))line=action+' '+arg;
  else if (Object.hasOwn(commands, action)) line = commands[action];
  else if(action==='reopenstall'){
    const row=before.own_outlets.owned.find(x=>String(x.id)===arg);
    if(!row)throw Error('Choose your own recorded provision outlet title.');
    if(!row.reopening.available)throw Error(row.reopening.reason||'This outlet cannot currently reopen.');
    line='reopenstall '+arg;
    const f=s.industry.facilities[Number(arg)];reopening={facility:f.id,reopenings:f.outlet.reopenings||0,capital:f.outlet.recapitalized||0};
  }
  else if(action==='fundstall'){
    const row=before.own_outlets.owned.find(x=>String(x.id)===arg);
    if(!row)throw Error('Choose your own recorded provision outlet title.');
    if(!row.payrollFunding.available)throw Error(row.payrollFunding.reason||'Payroll funding is not currently available.');
    line='fundstall '+arg;
  }
  else if(['offercapital','fundwork','declinecapital'].includes(action)){
    const row=before.processor_capital.opportunities.find(x=>String(x.id)===arg&&x.actions[action]);
    if(!row)throw Error('Choose your available local titled processor capital decision.');
    line=action+' '+arg;
  }
  else if(['industryresign','wardapply','wardwork','wardresign'].includes(action)){
    const data=before.local_employment,p=s.people[s.playerId];
    if(action==='wardapply'&&data.acquired?.action&&String(data.acquired.ward)===arg)line=action+' '+arg;
    else if(action!=='wardapply'&&!arg&&data.actions[action])line=action;
    if(!line||!localEmploymentPreparation(s,p,line))throw Error('Choose an available current local employment decision.');
  }
  else if(['transitjobs','transitapply','transitresign','transitretire','transitwages','transitwagerequest','transitwageapprove','transitwagerefuse'].includes(action)){
    const data=before.transit_employment,p=s.people[s.playerId];
    if(['transitjobs','transitwages','transitresign','transitretire'].includes(action)&&!arg&&data.actions[action])line=action;
    else if(action==='transitapply'&&data.vacancies.some(x=>String(x.route)===arg&&x.action))line=action+' '+arg;
    else if(action==='transitwagerequest'&&/^\d+$/.test(arg??'')&&data.actions[action])line=action+' '+arg;
    else if(['transitwageapprove','transitwagerefuse'].includes(action)&&data.proposals.some(x=>x.route+' '+x.worker===arg&&x.actions[action]))line=action+' '+arg;
    if(!line||!transitPreparation(s,p,line))throw Error('Choose an available observed local omnibus employment decision.');
  }
  else if(['inspectbusinessinput','buybusinessinput'].includes(action)){
    const args=arg?.split(' ')??[],row=before.business_inputs?.rows.find(r=>String(r.buyer)===args[0]);
    if(action==='inspectbusinessinput'&&args.length===1&&row?.canInspect)line=action+' '+arg;
    else if(action==='buybusinessinput'&&args.length===3&&/^\d+$/.test(args[2])&&Number(args[2])>0&&row?.current&&row.observed?.offers.some(o=>String(o.supplier)===args[1]&&Number(args[2])<=o.maxAttempt))line=action+' '+arg;
    else throw Error('Choose an authorized local workplace and your acquired current offer.');
  }
  else if(['offerlesson','staffedstudy'].includes(action)){
    const data=before.staffed_education;
    if(action==='offerlesson'&&data?.teacher?.canPost&&String(data.teacher.firm)===arg){
      line=action+' '+arg;
      teachingBefore=s.firms[Number(arg)].teachingOffers?.[s.playerId]?.posted??-1;
    }else if(action==='staffedstudy'&&data?.offers.some(o=>o.canBook&&String(o.teacher)===arg)){
      line=action+' '+arg;
      teachingBefore=s.people[s.playerId].lastStaffedLesson?.until??-1;
    }else throw Error('Choose your current funded local adult teaching appointment or available lesson.');
  }
  else if(action==='consultclinic'&&before.medical?.available)line='consultclinic';
  else if(action==='counterwait')line='idle 15m';
  else if(action==='inspectcounter'&&before.local_market.counters.some(x=>String(x.firm)===arg))line=action+' '+arg;
  else if(['localbuy','localsell'].includes(action)&&/^\d+ [1-9]\d*$/.test(arg??'')&&before.local_market.counters.some(x=>x.offer&&String(x.firm)===arg.split(' ')[0]))line=action+' '+arg;
  else if(action==='buytool'&&before.tools?.offers.some(x=>x.facility+' '+x.product===arg&&x.available))line='buytool '+arg;
  else if(action==='selecttool'&&before.tools?.owned.some(x=>x.id===arg&&x.canSelect))line='selecttool '+arg;
  else if(action==='cleartool'&&!arg&&before.tools?.canClear)line='cleartool';
  else if (action==="buygear" &&before.wardrobe.offers.some(x=>x.product===arg&&x.available)) line="buygear "+arg;
  else if (["equipitem","putawayitem","collectitem"].includes(action)&&/^(item-\d+|legacy-footwear-\d+-\d+)$/.test(arg??"")) line=action+" "+arg;
  else if (["bankdeposit","bankwithdraw"].includes(action) && /^\d+$/.test(arg??"")) line=action+" "+arg;
  else if (
    action === "walk" &&
    before.districts.some((w) => String(w.id) === arg)
  )
    line = "walk " + arg;
  else if (
    ["work", "apply"].includes(action) &&
    before.signs.some((b) => String(b.id) === arg && b.open && b.nearby) &&
    s.firms[arg]?.illicit === false
  )
    line = action + " " + arg;
  else if (
    action === "buybread" &&
    before.signs.some((b) => b.type === "bakery" && b.open && b.nearby)
  )
    line = "buybread 1";
  else throw Error("Select a nearby observed sign or a valid destination.");
  const result = act(s, line);
  if(result?.text)return result.text;
  if(reopening){
    const f=s.industry.facilities[reopening.facility],a=f.outlet;
    if((a.reopenings||0)>reopening.reopenings)return "Recapitalized "+f.name+" for "+((a.recapitalized||0)-reopening.capital)+"d; existing title retained.";
    return result?.forcedRest?"Rest was required; outlet not reopened.":"Outlet not reopened.";
  }
  if(action==='fundstall')return result?.facility===Number(arg)&&result?.capital>0
    ?"Funded "+before.own_outlets.owned.find(x=>x.id===result.facility).name+"'s payroll reserve for "+result.capital+"d; stock and title retained. Service not guaranteed."
    :"Payroll capitalization interrupted; no contribution recorded.";
  if(action==='offercapital')return result?.owner===s.playerId&&result?.cost>0
    ?"Authorized a voluntary "+result.cost+"d working-capital offer through the current week. No payment or title transfer."
    :"Consent interrupted; no new offer recorded.";
  if(action==='fundwork')return result?.contributor===s.playerId&&result?.facility===Number(arg)&&result?.capital>0
    ?"Contributed "+result.capital+"d working capital; processor cash "+result.opening+"d → "+result.closing+"d. Title unchanged; sales not guaranteed."
    :"Contribution interrupted; no payment recorded.";
  if(action==='declinecapital')return result?.contributor===s.playerId&&result?.facility===Number(arg)&&result?.decision==='declined'
    ?"Declined the voluntary working-capital contribution. No payment or title transfer."
    :"Decision interrupted; no new decline recorded.";
  if(action==='industryresign')return result?.facility!=null&&s.people[s.playerId].industryJob==null?'Local industrial appointment ended · no current recorded work forfeited.':'Departure interrupted; appointment unchanged.';
  if(action==='wardapply')return result?.ward===Number(arg)?('Cooperative appointment accepted · '+result.wage+'d for full attendance, not a payment.'):'Application interrupted.';
  if(action==='wardwork'){const prior=before.local_employment.attendance,units=prior?.week===result?.week&&prior?.ward===result?.ward?prior.units:0;return result?.units>units?('Recorded '+(result.units-units)*15+' minutes of cooperative attendance. Pay not yet settled.'):'Cooperative work interrupted; no new attendance recorded.';}
  if(action==='wardresign')return result?.ward!=null&&s.people[s.playerId].wardJob==null?'Local cooperative resignation recorded. Prior earned work is not erased.':'Departure interrupted.';
  if(action==='transitjobs')return result?.notices?('Observed current local omnibus vacancies. No appointment has been granted.'):'Observation interrupted.';
  if(action==='transitapply')return result?.route!=null?('Omnibus appointment accepted · '+result.rate+'d per full work week. Service capacity changes next period.'):'Application interrupted; no appointment recorded.';
  if(['transitresign','transitretire'].includes(action))return result?.kind?('Omnibus '+result.kind+' recorded · earned wages due '+result.earnedWages+'d.'):'Exit interrupted; no appointment changed.';
  if(action==='transitwages')return result?.status==='observed'?'Read local wage notices. No wage terms changed.':'Observation interrupted.';
  if(action==='transitwagerequest')return result?.status==='requested'?('Requested '+result.rate+'d per full work week. No wage terms changed until an actual owner decision.'):'Proposal interrupted.';
  if(['transitwageapprove','transitwagerefuse'].includes(action))return ['approved','refused'].includes(result?.status)?('Wage proposal '+result.status+' · '+result.rate+'d per full work week'+(result.terms?' · effective paid week '+result.terms.effectiveSettlementWeek:' · no new wage terms')+'.'):'Decision interrupted; no new terms recorded.';
  if(action==='inspectbusinessinput')return result?.offers?('Observed '+result.offers.length+' current local supply offer(s). Nothing purchased; availability can change.'):'Observation interrupted.';
  if(action==='buybusinessinput')return result?.paid>0?('Purchased '+result.quantity+' '+result.item+' for '+result.paid+'d from workplace funds. Paid receipt recorded.'):'Purchase interrupted; no payment recorded.';
  if(action==='offerlesson')return result?.teacher===s.playerId&&result.posted>teachingBefore?('Posted one local adult general education lesson. No pupil has booked or paid yet.'):'Lesson offer interrupted; no new appointment posted.';
  if(action==='staffedstudy')return result?.learner===s.playerId&&result.until>teachingBefore?('Completed adult general education with '+s.people[result.teacher].name+' for '+result.tuition+'d. Four-hour attendance and payment recorded.'):'Lesson interrupted; no completion or tuition recorded.';
  if(action==='searchprovision')return result?.kind==="funded local search"?"Local provision search recorded; no money spent and no stock promised.":"Search interrupted or stock became available.";
  if(action==='shareprovision')return result?.quantity===1?'Shared one held serving with '+before.family_provisions.contacts.find(x=>String(x.person)===arg).name+'.':'The family meal was interrupted; no serving lost.';
  if(action==="consultclinic"&&result?.status==="completed")return "Consulted "+result.providerName+" for "+result.fee+"d. A receipt is in your medical record.";
  if(action==="consultclinic")return "Consultation interrupted; no fee paid.";
  if(["bankdeposit","bankwithdraw"].includes(action)&&result?.kind)return (result.kind==="deposit"?"Deposited ":"Withdrew ")+result.amount+"d · savings "+result.balance+"d.";
  if(action==='buytool')return result?.item&&result.paid?'Tool purchased for '+result.paid+'d.':'Tool purchase interrupted or unavailable.';
  if(action==='selecttool')return result?.selected?'Selected the carried tool.':'Tool selection interrupted.';
  if(action==='cleartool')return result?.selected===false?'Cleared the selected tool.':'Tool selection unchanged.';
  if(action==="buygear"&&result?.paid)return "Bought "+result.label+" for "+result.paid+"d.";
  if(action==="buyshoes"&&result?.paid)return "Bought a pair of shoes for "+result.paid+"d.";
  if(["equipitem","putawayitem","collectitem"].includes(action)&&result?.item)return "Possession updated.";
  return result?.forcedRest ? "You needed rest." : "Action resolved.";
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [key, cmd, file, arg, saveMode, profile = ""] = process.argv.slice(2);
  try {
    assert(key === "life" || (Object.hasOwn(scenes, key) && scenes[key].demo !== false));
    const ledgerMode=saveMode==="ledger"||saveMode==="ledger-legacy";
    if(ledgerMode&&(key!=="life"||cmd==="proof"||profile))throw Error("Ledger is a view of an ordinary life.");
    if(saveMode==="existing")assert(existsSync(file)&&cmd!=="new"&&cmd!=="proof","Selected life save is missing");
    assert(key !== "life" || cmd !== "proof");
    const proof = cmd === "proof";
    // Selected policies only affect creation of a brand-new life. An existing
    // selected or imported file always retains exactly its stored choices.
    campaignOptions(profile);
    if((profile||saveMode==="profile")&&(key!=="life"||proof||saveMode==="existing"||cmd==="new"))throw Error("Choose policies only for a fresh separate life; existing saves are unchanged.");
    const s =
      proof || cmd === "new" || !existsSync(file)
        ? (ledgerMode ? (saveMode==="ledger-legacy"?startCampaign(1851,policies):startPrototype(1851)) : opening(key, proof, profile))
        : load(file);
    let receipt = "";
    const me = s.people[s.playerId],
      before = me.cash;
    if(ledgerMode && cmd==="street")receipt=streetOrder(s,projectPlayer(s,calendar),arg,step);
    else if (cmd.startsWith("day-") && !proof)
      receipt = dayOrder(s, cmd.slice(4), arg);
    else if (cmd === "step") step(s);
    else if (cmd === "meet") {
      assert(
        view(s, key).actors?.some((x) => x.actorId === Number(arg) && x.meet),
      );
      act(s, "meet " + Number(arg));
      if (known(me, s.people[arg]))
        receipt = "Introduced to " + s.people[arg].name + ".";
    } else if (cmd === "bread") {
      assert(view(s, key).canBuy);
      act(s, "buybread 1");
      if (before > me.cash)
        receipt =
          "Bought bread for " +
          (before - me.cash) +
          "d. You have " +
          me.cash +
          "d left.";
    } else assert(["new", "proof", "resume"].includes(cmd));
    const packet = view(s, key, proof);
    if (!proof) {
      packet.player = projectPlayer(s, calendar);
      packet.player.venue_work=venueWorkView(s);
      if(ledgerMode)packet.street=street(s,packet.player);
      packet.campaign = campaignSummary(s);
      packet.campaignDetails = campaignDetails(s);
      packet.cityMap = cityMapProjection(s, packet);
      save(s, file);
    }
    console.log(JSON.stringify({ ...packet, receipt }));
  } catch (e) {
    console.log(
      JSON.stringify({
        error:
          e.code === "ERR_ASSERTION"
            ? "Scene unavailable. Reload the current life."
            : e.message,
      }),
    );
  }
}
