// A business application is a shared actor reservation. Economic eligibility
// and payment remain the existing founding transaction.
import {found,validateFounding,lines,marketFor} from './commerce.mjs';
import {actionUnits,clockUnits,timeOf,isOccupied,forced} from './action-time.mjs';
import {syncPremises} from "./premise-world.mjs";
import {event} from './actor-records.mjs';
export const FORMATION_COMMANDS=new Set(['found','branch']);
// The title-only historical comparison remains the prior isolated policy.
// Actual full-world campaigns enable both markets and physical titles.
export const formationEnabled=s=>!!(s.premiseWorld?.enabled&&s.criminalMarkets);
const reject=(ok,msg)=>{if(!ok)throw Error(msg);};
const eligible=(s,p)=>formationEnabled(s)&&p&&s.people[p.id]===p&&p.rep&&p.age>=18&&!p.dead&&!p.departed&&!p.sick&&!p.barred&&!(p.restrictedUntil>clockUnits(s));
export function prepareFormation(s,p,line){
 const [cmd,key,w,...extra]=line.trim().split(/\s+/),ward=Number(w);
 reject(FORMATION_COMMANDS.has(cmd)&&key&&w!=null&&Number.isSafeInteger(ward)&&!extra.length,'Use found TRADE WARD or branch TRADE WARD');
 reject(eligible(s,p),'Actor is unavailable');
 // Pure validation of ward, proposed trade, actual funds and available shell
 // before any reservation. Another actor may fill it while this one applies.
 validateFounding(s,p,key,ward,cmd==='branch');
 reject(!isOccupied(p,clockUnits(s)),'Actor is occupied');
 reject(!forced(p),'Actor needs rest');
 return {action:cmd,trade:key,ward,units:actionUnits(cmd)};
}
export function finishFormation(s,p,a){
 if(!FORMATION_COMMANDS.has(a.action)||!formationEnabled(s))return;
 const result={action:a.action,trade:a.trade,ward:a.ward,start:a.start,unit:clockUnits(s),amount:0};
 try{
  reject(eligible(s,p),'Actor is unavailable at completion');
  const b=found(s,p,a.trade,a.ward,a.action==='branch');
  result.firm=b.id;result.amount=100;result.siteId=s.propertySites.sites.find(x=>x.occupant===b.id)?.id;
  syncPremises(s);
  result.outcome='completed';
 }catch(e){result.outcome='lapsed';result.reason=e.message;}
 (p.formationDecisions??=[]).push(result);
 if(a.intent||result.outcome==='completed'){delete p.formationIntent;}
 event(s,p.name+' completed a business application','formation',[p.id],result);
 return result;
}
// Reuse an actor's own paid workplace history and visible public signs,
// never a privileged census of rival enterprises. No new market is invented.
export function knownFormationTrade(s,p){
 const worked=new Set(Object.values(p.workplaces||{}).map(w=>w.market));
 for(const b of s.firms)if(b.lastShift?.worker===p.id)worked.add(b.market);
 const actual=Object.keys(lines).filter(k=>worked.has(marketFor(k)));
 if(actual.length)return actual[(p.id+s.week)%actual.length];
 const publicMarkets={railway:'freight','textile mill':'cloth'};
 const seen=[...new Set(Object.values(p.knownSigns||{}).filter(x=>x.ward===p.locationWard).map(x=>publicMarkets[x.type]).filter(Boolean))];
 return seen.length?seen[(p.id+s.week)%seen.length]:null;
}
// The existing eight-week autonomous review becomes an intention, not an
// instantaneous founder. A nominated actor can complete only a genuine
// action in their own schedule under the same rules as an explicit player.
export function queueFormation(s,p,trade,ward){
 if(!eligible(s,p)||!trade||s.people[p.id].formationIntent)return false;
 try{validateFounding(s,p,trade,ward,false);}catch{return false;}
 p.formationIntent={trade,ward,issuedWeek:s.week,expiresWeek:s.week+1};return true;
}
export function chooseFormation(s,p){
 const i=p.formationIntent;
 if(!formationEnabled(s)||!i||p.id===s.playerId)return null;
 if(s.week>=i.expiresWeek){delete p.formationIntent;return null;}
 const t=timeOf(clockUnits(s));
 if(t.dayUnit<24||t.dayUnit+actionUnits('found')>68)return null;
 try{return {...prepareFormation(s,p,'found '+i.trade+' '+i.ward),intent:true};}catch{return null;}
}
