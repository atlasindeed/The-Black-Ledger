import {currentBooking,followBooking,describeOrder} from './scene-time.mjs';
import {streetBookView,resolveCard,withConsequences} from './street-book-view.mjs';
import {venueWorkView,venueWorkAction} from './venue-work.mjs';
import {wardrobeAppearance} from '../../reboot/wardrobe.mjs';
import {wardAdjacency} from '../../reboot/mobility.mjs';
// One optional itinerary. Every suggestion still goes through normal validation.
import {act} from '../../reboot/game.mjs';
import {clockUnits} from '../../reboot/clock.mjs';
import {assignmentProjection} from '../../reboot/assignments.mjs';
import {visiblePeople,profileProjection,known,gender} from '../../reboot/social.mjs';
export const policies={competitiveWorkshops:true,ordinaryDurableRepair:true};
export const itinerary=[
 [0,'sleep 8h'],[32,'idle 11h'],[76,'go market'],[80,'meet 2'],[84,'walk 2'],
 [88,'sleep 8h'],[120,'idle 16h'],[184,'sleep 8h'],[216,'idle 16h'],[280,'sleep 8h'],
 [312,'idle 13h'],[364,'go market'],[368,'askduty 2 venue-reception'],[372,'walk 2'],
 [376,'sleep 3h'],[388,'sleep 6h'],[412,'idle 2h'],[420,'dutyshift 1'],[436,'walk 3'],
 [440,'buybread'],[442,'eat'],[444,'walk 2'],[448,'rentroom'],[452,'idle 5h'],[472,'sleep 9h']
];
// Detect the actual saved profile, never replace an existing life's policies.
export const unifiedProfile=s=>s.civicPolicyCharter===true&&s.monthlyProvisionPolicy===true&&s.ordinaryOpportunityPolicy===true;
function guide(s,venue){
 const now=clockUnits(s),stage={4:'shift',20:'shift',36:'affiliation',52:'appointment'}[now];
 if(stage){
  const site=venue.nearby[0]?.siteId;
  if(!site)return null;
  return 'venue-'+(venue.observed.some(x=>x.siteId===site)?stage:'observe')+' '+site;
 }
 if(now>=152&&now<164)return 'step';
 return ({0:'walk 1',68:'rentroom',72:'sleep 8h',104:'idle 4h',120:'idle 4h',136:'idle 4h',164:'walk 2',168:'walk 3',172:'buybread',174:'walk 2',178:'walk 1',182:'eat',184:'sleep 8h'})[now]??null;
}
export function street(s,hud){
 const p=s.people[s.playerId], duties=assignmentProjection(s,p);
 const people=visiblePeople(s,p).filter(q=>q!==p).map(q=>profileProjection(s,p,q)).filter(x=>x?.present);
 const options=[],unified=unifiedProfile(s),venueWork=venueWorkView(s);
 const booking=unified?currentBooking(s):null;
 function add(line,label){options.push({line,label:unified?describeOrder(s,line,label):label});}
 if(booking)add(booking.line,booking.button);
 for(const x of people){
   if(!known(p,s.people[x.id]))add('meet '+x.id,'Meet '+(x.name??'visitor '+(people.indexOf(x)+1)+' · '+x.appearance.dress));
   else add('askduty '+x.id+' venue-reception','Ask '+(/^Known contact #/.test(x.name)?'about reception work':x.name+' for reception work'));
 }
 for(const d of duties)if(d.status==='offered'&&d.ward===p.locationWard)add('dutyshift '+d.id,'Work shift · '+d.quotedWage+'d offered');
 const bakery=hud.signs.find(b=>b.type==='bakery'&&b.open&&b.nearby);
 if(bakery)add('buybread','Buy bread · '+bakery.name);
 if(hud.food_portions)add('eat','Eat a portion');
 if((unified||hud.home.id===p.locationWard)&&hud.home.kind==='street')add('rentroom','Rent a room');
 for(const d of hud.districts)if(wardAdjacency[p.locationWard].includes(d.id))add('walk '+d.id,'Walk to '+d.name);
 add('go market','Visit the market');
 for(const h of [8,3,6,9])add('sleep '+h+'h','Sleep · '+h+' hours');
 if(unified)add('idle 45m','Wait · 45 min');
 for(const h of (unified?[2,4,5,11,13,16]:[2,5,11,13,16]))add('idle '+h+'h','Wait · '+h+' hours');
 if(unified){
  for(const row of venueWork.nearby){
   const observed=venueWork.observed.find(x=>x.siteId===row.siteId);
   if(!observed)add('venue-observe '+row.siteId,'Observe public tavern frontage');
   else for(const [kind,label] of [['shift','Work a paid venue shift'],['affiliation','Accept earned affiliation'],['appointment','Apply for regular venue appointment']])if(observed.actions[kind])add('venue-'+kind+' '+row.siteId,label);
  }
  add('step','Advance time · 15 min');
 }
 const next=unified?guide(s,venueWork):itinerary.find(([u])=>u===clockUnits(s))?.[1];
 const now=clockUnits(s),d=duties.find(x=>x.endUnit===now&&x.status==='completed'&&x.ward===p.locationWard);
 const site=d&&s.propertySites.sites.find(x=>x.occupant===d.firm);
 const venue=site&&s.spatialLayout.plots[site.id]?.template==='commercial_row' ? {id:site.id,name:d.firmName}:null;
 const homes=s.openingHousing?.buildings??[];
 const local=homes.filter(x=>x.ward===p.locationWard&&x.template==='terrace_mid').slice(0,3).map(x=>x.id);
 const market=s.social.location==='market'&&p.locationWard===3;
 const cast=[p,...(market?people.map(x=>s.people[x.id]):[])].map(q=>({actorId:q.id,look:people.find(x=>x.id===q.id)?.appearance.gender??'neutral',wardrobe:wardrobeAppearance(s,q)}));
 // An inspected local quote is a separate encounter. Its named worker
 // must never be inserted in the market crowd or exported before inspection.
 const counter=hud.local_market.counters.find(row=>row.offer);
 let service=null;
 if(counter){
   const clerk=s.people[p.marketQuote.server];
   service={firm:counter.firm,clerk:{actorId:clerk.id,look:gender(clerk),wardrobe:wardrobeAppearance(s,clerk)}};
 }
 const streetBook=unified?streetBookView(s,hud,people):null;
 for(const person of people)if(/^Known contact #/.test(person.name))person.name='Familiar face';
 return {booking,streetBook,service,profile:unified?'unified':'legacy',venueWork,people,duties,options,local,market,cast,venue,bakery:bakery?.name,suggestion:options.find(x=>x.line===next)??null};
}
export function streetOrder(s,hud,line,step){
 return withConsequences(s,()=>dispatch(s,hud,line,step));
}
function dispatch(s,hud,line,step){
 const menu=street(s,hud),card=menu.streetBook?.actions.find(row=>row.order===line);
 if(card)return resolveCard(s,card);
 if(!menu.options.some(x=>x.line===line))throw Error('That opportunity is no longer here.');
 if(line===menu.booking?.line&&menu.booking)return followBooking(s,line,step);
 if(line.startsWith('venue-')){
  const [choice,site]=line.split(' '),kind=choice.slice(6),r=venueWorkAction(s,kind,site);
  if(kind==='observe')return 'Observed '+r.observation.name+' · public tavern frontage.';
  if(kind==='shift')return r.actualWage>0?'Earned '+r.actualWage+'d at '+menu.venueWork.observed.find(x=>x.siteId===site).name+'.':'Shift not completed or unpaid.';
  if(kind==='affiliation')return r.affiliationHeld?'Recorded affiliation accepted.':'Affiliation not accepted.';
  return r.appointed?'Regular venue appointment recorded.':'Appointment not accepted.';
 }
 if(line==='step'){if(typeof step!=='function')throw Error('Current scheduler unavailable');step(s);return 'Time advanced 15 minutes.';}
 const result=act(s,line),p=s.people[s.playerId],delta=p.cash-hud.cash;
 if(result?.forcedRest)return 'You needed rest.';
 if(line.startsWith('meet ')){
  const q=s.people[Number(line.split(' ')[1])];
  if(known(p,q))return 'Introduced to '+q.name;
 }
 if(line.startsWith('askduty ')||line.startsWith('dutyshift ')){
  const rows=assignmentProjection(s,p);
  const d=line.startsWith('ask')?rows.at(-1):rows.find(x=>line==='dutyshift '+x.id);
  if(d)return d.label+' · '+d.status+(d.wage?' · '+d.wage+'d paid':'');
 }
 const destination=hud.districts.find(x=>x.id===p.locationWard);
 const title=line.startsWith('walk ')?'Arrived in '+destination.name:({buybread:'Bought bread',rentroom:'Rented a room',eat:'Ate a portion','go market':'Visited the market'})[line]??line.replace(/^idle/,'Waited').replace(/^sleep/,'Slept');
 return title+(delta?'   /   '+(delta>0?'+':'')+delta+'d':'');
}
