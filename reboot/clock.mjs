import { commute, travelStep,homeWard,workWard,travelPlan as commuteOwner } from './mobility.mjs';
// The calendar is shared by all detailed characters. Weekly accounting is a settlement, not a turn.
export const BLOCKS = ["Early morning", "Morning", "Noon", "Afternoon", "Evening", "Late night"];
export const WEEK_BLOCKS = 42;
export function schedule(p) {
  return (p.schedule ??= { fatigue: 0, awake: 0, slept: 0, last: null, work: {} });
}
export function initClock(s) {
  s.clock ??= { elapsed: Math.max(0, s.week - 1) * WEEK_BLOCKS };
  s.clock.aggregate ??= {sleep:0, work:0, idle:0};
  for (const p of s.people) if (p.rep) schedule(p);
  return s;
}
export function calendar(s) {
  const elapsed = s.clock.elapsed;
  return { day: Math.floor(elapsed / 6) + 1, block: elapsed % 6, label: BLOCKS[elapsed % 6], weekday: Math.floor(elapsed / 6) % 7 + 1, week: Math.floor(elapsed / WEEK_BLOCKS) + 1 };
}
export function forced(p) {
  const a = schedule(p);
  return a.fatigue >= 8 || a.awake >= 8;
}
export function fatigued(p) { return schedule(p).fatigue >= 6; }
function defaultActivity(p, block, own, elapsed,s) {
  if (block === 0 || block === 5) return "sleep";
  // Routine time uses discretionary blocks to recover missed sleep.
  // Without recovery, a missed block would persist indefinitely on a balanced day.
  if(block===4&&s.transport&&p.locationWard!==homeWard(s,p)){const trip=commute(s,p,block);if(trip)return trip;}
  if ((block === 3 || block === 4) && schedule(p).fatigue >= 4) return "sleep";
  if (p.sick) return "idle";
  if((p.civicJob||p.industryJob!=null||p.job!=null||p.transitJob!=null)&&s.transport){const trip=commute(s,p,block);if(trip)return trip;}
  if(p.civicJob&&((p.homeWard??0)===0?(block===1||block===2):(block===2||block===3))&&(!s.transport||p.locationWard===0))return {action:"work",firm:"civic:"+p.civicJob};
  if (p.job != null && (block === 1 || block === 2 || block===3) && (!s.transport||p.locationWard===workWard(s,p))) return { action:"work", firm:p.job };
  if(p.industryJob!=null&&(block===1||block===2||block===3)&&(!s.transport||p.locationWard===workWard(s,p)))return{action:'work',firm:'industry:'+p.industryJob};
  if(p.transitJob!=null&&(block===1||block===2||block===3)&&(!s.transport||p.locationWard===workWard(s,p)))return{action:'work',firm:'transit:'+p.transitJob};
  if (own?.length && (block === 3 || (p.job == null && block === 2))) {
    const id=own[(Math.floor(elapsed/6)+block)%own.length],destination=s.wards.findIndex(w=>w.name===s.firms[id]?.ward);
    if(s.transport&&destination>=0&&p.locationWard!==destination){const trip=commuteOwner(s,p,destination);if(trip)return trip;return 'idle';}
    return {action:'work',firm:id};
  }
  return "idle";
}
function use(p, activity, elapsed, s) {
  const a = schedule(p);
  let action = typeof activity === "string" ? activity : activity.action;
  const firm = typeof activity === "object" ? activity.firm : p.job;
  if (action !== "sleep" && forced(p)) action = "forced rest";
  if (action === "sleep" || action === "forced rest") {
    if (action === "forced rest") {
      if (a.fatigue >= 8) {p.sick = Math.max(p.sick || 0, 2);if(p.health)p.health.wear+=25;}
      if (p.id === s.playerId) s.events.push([s.week, p.name + " was forced to rest from exhaustion", {kind:"fatigue", actors:[p.id], block:elapsed}]);
    }
    a.fatigue = Math.max(0, a.fatigue - 2);
    a.awake = 0;
    a.slept++;
  } else {
    if(action==="travel"&&!travelStep(s,p,activity))action="idle";
    a.fatigue++;
    a.awake++;
    if (action === "work" && firm != null) a.work[firm] = (a.work[firm] || 0) + 1;
  }
  a.last = { block: elapsed, action, ...(action === "work" && firm != null ? {firm} : {}) };
  if (elapsed % 6 === 5) { a.lastDaySleep = a.slept; a.slept = 0; }
}
function prepareRoster(s,playerAction){
  const owned=new Map();
  for(const b of s.firms)if(!b.closed&&b.plan?.manager==null){if(!owned.has(b.owner))owned.set(b.owner,[]);owned.get(b.owner).push(b.id);}
  const participants=new Set(playerAction?.people||[]), people=[];
  let background=0;
  for(const p of s.people){if(p.dead||p.departed)continue;if(p.rep||participants.has(p.id))people.push(p);else background++;}
  return {owned,participants,people,residents:s.wards.reduce((n,w)=>n+w.residents,0)+background,workers:s.wards.reduce((n,w)=>n+w.workers,0)};
}
export function advanceBlock(s, settle, playerAction = null, roster=prepareRoster(s,playerAction)) {
  const { elapsed } = s.clock, block = elapsed % 6;
  const {owned,participants,people,residents,workers}=roster;
  for(const p of people)use(p,p.id===s.playerId&&playerAction!=null?playerAction:participants.has(p.id)?playerAction.action:defaultActivity(p,block,owned.get(p.id),elapsed,s),elapsed,s);
  // Aggregate person-block totals; only materialize detailed people and explicit participants.
  const totals=s.clock.aggregate;
  if (block === 0 || block === 5) totals.sleep += residents;
  else if (block === 1 || block === 2) { totals.work += workers; totals.idle += residents - workers; }
  else totals.idle += residents;
  s.clock.elapsed++;
  if (s.clock.elapsed % WEEK_BLOCKS === 0) {
    settle(s);
    initClock(s);
    s.clock.lastWeekAggregate = s.clock.aggregate;
    s.clock.aggregate = {sleep:0,work:0,idle:0};
    for (const p of s.people) if (p.schedule) {
      p.schedule.lastWeekWork = p.schedule.work;
      p.schedule.work = {};
    }
  }
}
export function advanceBlocks(s, settle, count, playerAction = null, worldOnly = false) {
  const original=s.playerId;
  let roster=prepareRoster(s,playerAction);
  for (let i = 0; i < count; i++) {
    advanceBlock(s, settle, playerAction,roster);
    if(!worldOnly&&(s.gameOver||s.playerId!==original))break;
    // Settlements can replace people, title or employment; rebuild after each boundary.
    if(s.clock.elapsed%WEEK_BLOCKS===0 && i+1<count)roster=prepareRoster(s,playerAction);
  }
}
export function attended(s, p, firm) {
  return !s.clock || (schedule(p).work[firm] || 0) > 0;
}
