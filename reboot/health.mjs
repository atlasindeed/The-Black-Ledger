// Fictional gameplay parameters, not clinical mortality predictions.
import { Rng } from './vendor/rng.mjs';
const VARIANTS=['familial frailty','familial heart vulnerability','familial lung vulnerability'];
const clamp=x=>Math.max(0,Math.min(1,x));
export function initHealth(s,p,biologicalParents=[]) {
  if(p.health || p.dead || p.departed) return p.health;
  const rng=new Rng((s.healthSeed ^ Math.imul(p.id+1,0x9e3779b1))>>>0);
  const baseline=rng.int(60,110);
  const variants=[];
  for(const v of VARIANTS) {
    const carriers=biologicalParents.filter(q=>q.health?.variants.includes(v)).length;
    if(rng.next()<(carriers?1-Math.pow(0.5,carriers):0.012)) variants.push(v);
  }
  const personality=p.traits || {};
  const habits={
    alcohol:clamp((p.tastes?.vice??rng.next())*.7+(personality.gluttony??rng.next())*.3),
    tobacco:clamp(rng.next()*.7+(personality.sloth??rng.next())*.3),
    substances:clamp((p.tastes?.vice??rng.next())*.7+rng.next()*.3),
    overeating:personality.gluttony??rng.next(),
    activity:clamp((1-(personality.sloth??rng.next()))*.7+rng.next()*.3),
  };
  return p.health={baseline,ageWeeks:p.age*52,wear:0,variants,conditions:[],illness:null,habits, rng:rng.state};
}
export function initPopulationHealth(s) {
  s.healthSeed ??= (s.seed^0x51eafade)>>>0;
  s.playerId ??=0;
  s.dynasty ??=[s.playerId];
  for(const p of s.people) if(!p.dead&&!p.departed) initHealth(s,p);
  return s;
}
export function healthWeek(s,p,notify,elapsed=1) {
  const h=initHealth(s,p), rng=new Rng(h.rng);
  h.ageWeeks+=elapsed;
  const a=h.habits;
  // High extremes are meaningful, ordinary habits contribute little. Wear is
  // measured in hundredths of a fictional life-week and is never shown as a countdown.
  const excess=x=>Math.max(0,x-.5)**2;
  const worked=Object.values(p.schedule?.work||{}).reduce((n,v)=>n+v,0);
  const actualActivity=clamp(a.activity*.7+Math.min(1,(worked+(h.exerciseBlocks||0)*2)/18)*.3);
  const activity=excess(Math.abs(actualActivity-.5)*2);
  h.exerciseBlocks=0;
  const sleep=p.schedule?.fatigue??0;
  const wear=40*(excess(a.alcohol)+excess(a.tobacco)+excess(a.substances)+excess(a.overeating)+activity)+(p.hungry?30:0)+Math.min(40,sleep*4)+h.conditions.length*12;
  h.wear+=Math.round(wear*elapsed);
  if(h.illness) {
    h.wear+=h.illness.severity==='serious'?180*elapsed:30*elapsed;
    h.illness.remaining-=elapsed;
    if(h.illness.remaining<=0) { notify(p.name+' recovered from '+h.illness.name,'recovery',[p.id],{});h.illness=null; }
  }
  // The inherited predisposition may remain latent throughout life; a diagnosis
  // does not create new genes in an adopted child or retroactively change ancestry.
  for(const v of h.variants) if(!h.conditions.includes(v)&&h.ageWeeks>=18*52&&rng.next()<.00025*elapsed) {
    h.conditions.push(v);notify(p.name+' developed '+v,'diagnosis',[p.id],{condition:v});
  }
  const chance=(.0015+(h.conditions.length*.0006)+(p.hungry ? .001 : 0))*elapsed;
  let cause=null;
  if(!h.illness && rng.next()<chance) {
    const serious=rng.next()<Math.min(.32,.07+.02*h.conditions.length+.001*p.age);
    const name=serious?'serious fever':'seasonal illness';
    h.illness={name,severity:serious?'serious':'mild',remaining:serious?4:1};
    if(p.rep)p.sick=Math.max(p.sick||0,h.illness.remaining);
    notify(p.name+' developed '+name,'illness',[p.id],{severity:h.illness.severity});
    if(serious&&rng.next()<.035)cause='serious illness';
  }
  h.rng=rng.state;
  if(!cause&&h.ageWeeks*100+h.wear>=h.baseline*52*100)cause='old age and accumulated wear';
  return cause;
}
export function visibleHealth(p) {
  const h=p.health;
  return {condition:h?.illness?.severity??(p.sick?'unwell':'no acute illness'),diagnoses:h?.conditions??[],habits:h?.habits??{}};
}
