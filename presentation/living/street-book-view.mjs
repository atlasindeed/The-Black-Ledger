// A viewer's subset of the existing Street Book. The simulator's terminal
// labels can contain identities, offers or inventories the camera must not see.
import {playerChoices} from '../../reboot/street-book.mjs';
import {propertyCards} from '../../reboot/property-cards.mjs';
import {incidents} from '../../reboot/public-incidents.mjs';
import {clockUnits,timeOf} from '../../reboot/action-time.mjs';
import {held} from '../../reboot/custody.mjs';
import {quantity} from '../../reboot/words.mjs';
import {act} from '../../reboot/game.mjs';

const capital=s=>s[0].toUpperCase()+s.slice(1);
const knownName=x=>x?.name&&!/^Known contact #/.test(x.name);
const ownCases=p=>(p.justiceCases??[]).filter(c=>c.subject===p.id);
function siteTitle(sign){
 return sign.name+' · '+sign.type+' in '+sign.ward.name;
}
function moment(unit){
 const t=timeOf(unit);
 return 'Day '+t.day+' · '+String(t.hour).padStart(2,'0')+':'+String(t.minute).padStart(2,'0');
}
function judgment(c){
 const details=[capital(c.charge)+' at '+c.venue+' · '+c.outcome+'.'];
 if(c.fine)details.push(c.fine+'d fine, '+c.paidAtEntry+'d paid at entry by '+c.payerName+', '+c.balance+'d outstanding.');
 if(c.custodyWeeks)details.push('Prison term of '+c.custodyWeeks+' weeks.');
 if(c.jobLoss)details.push('Lost the post at '+c.jobLoss+'.');
 return details.join(' ');
}
// The owner of a watched shop, an undisclosed cargo or vehicle, a lending
// counterparty's finances and a witness list are not public knowledge.
function choices(s,p,hud,people){
 if(s.gameOver||p.restrictedUntil>clockUnits(s))return [];
 const present=new Map(people.filter(x=>x.present&&knownName(x)).map(x=>[x.id,x]));
 const sites=new Map(hud.signs.filter(x=>x.nearby&&x.open&&x.ward.id===p.locationWard&&
   p.knownSigns?.[x.id]?.name===x.name&&s.firms[x.id]?.name===x.name).map(x=>[x.id,x]));
 if(!sites.size&&!present.size)return [];
 const {districtActions,personActions}=playerChoices(s,p,new Set(present.keys()));
 const rows=[];
 for(const {command} of districtActions){
  const [verb,id]=command.split(' '),card=propertyCards[verb],sign=sites.get(+id);
  if(!sign||!card||card.asset||card.contact)continue;
  rows.push({order:command,site:+id,title:siteTitle(sign),label:capital(card.label),minutes:15*card.units,
   stakes:card.goods?'Disputed goods can follow you. You may leave empty-handed.':
    card.repairs?'Damage could interrupt trade and leave the business with repair costs.':
    'The business could lose money. There is no guaranteed return.'});
 }
 for(const {command} of personActions){
  const [verb,id]=command.split(' '),card=incidents[verb],person=present.get(+id);
  if(!person||!card||card.principal||card.witness)continue;
  rows.push({order:command,person:+id,title:person.name,label:capital(card.label),minutes:15*card.units,
   stakes:card.fatal||card.mutual?'A death is possible and permanent.':
    card.absence?'The other person could lose time at home and at work.':
    card.injury?'The other person risks injury and time away from work.':
    card.cash?'The other person could lose money.':'The encounter could cause distress and damage trust.'});
 }
 return rows;
}
export function streetBookView(s,hud,people){
 const p=s.people[s.playerId],records=[];
 for(const c of ownCases(p))records.push({when:c.unit==null?'Week '+c.week:moment(c.unit),text:judgment(c)});
 for(const c of s.publicIncidents??[]){
  if(c.subject!==p.id&&c.actor!==p.id)continue;
  const other=p.knownProfiles?.[c.actor===p.id?c.subject:c.actor]?.name;
  records.push({when:moment(c.unit),text:capital(c.charge)+(other?' involving '+other:'')+' · '+c.status+'.'});
 }
 for(const lot of held(s,'person',p.id)){
  const origin=hud.signs.find(x=>x.id===lot.origin);
  records.push({when:'In your possession',text:'Disputed property · '+quantity(1,lot.item)+(origin?' from '+siteTitle(origin):'')+'.'});
 }
 const limits=[];
 if(p.barred>0)limits.push('Suspended from restricted work · '+p.barred+' week'+(p.barred===1?'':'s')+' remaining.');
 if(p.restrictedUntil>clockUnits(s))limits.push('Currently in '+p.restriction+' until '+moment(p.restrictedUntil)+'.');
 return {actions:choices(s,p,hud,people),records,limits};
}

export function resolveCard(s,card){
 const p=s.people[s.playerId],start=clockUnits(s);
 const [verb]=card.order.split(' ');
 act(s,card.order);
 const event=s.events.findLast(([, ,r])=>r?.unit>start&&r.actors?.[0]===p.id&&
  (card.site!=null?(r.kind===verb&&r.firm===card.site):
   (r.kind==='personal incident'&&r.actors[1]===card.person)))?.[2];
 const subject=card.label+' · '+card.title;
 if(!event)return subject+' · No outcome recorded.';
 if(!event.success)return subject+' · Attempt failed.';
 const change=event.item?'Took '+quantity(1,event.item)+'.':
  propertyCards[verb]?.repairs?'The premises were damaged.':
  event.amount?'Received '+event.amount+'d.':'An incident was recorded.';
 return subject+' · '+change;
}

// Net pocket change alone can hide a wage and a same-shift fine. Report only
// posted outcomes for this protagonist, never a third party's docket.
export function withConsequences(s,perform){
 const p=s.people[s.playerId],cash=p.cash,prior=ownCases(p).length,room=p.residence?.kind;
 const unit=clockUnits(s),message=perform();
 if(s.playerId!==p.id)return 'The active character has changed.';
 const notices=[message];
 for(const c of ownCases(p).slice(prior)){
  notices.push(capital(c.outcome)+' · '+c.charge+' at '+c.venue+'.'+
   (c.fine?' '+c.fine+'d fine, '+c.paidAtEntry+'d paid.':''));
 }
 if(room==='rented'&&p.residence?.kind==='street')
  notices.push('Your household lost its room when rent came due.');
 else if(room==='rented'&&s.events.some(([, ,r])=>r?.unit>unit&&r.kind==='lodging rent'&&r.actors.includes(p.id)))
  notices.push('Your household renewed the room.');
 if(notices.length>1&&p.cash!==cash)notices.push('Purse '+cash+'d → '+p.cash+'d.');
 return notices.join(' ');
}
