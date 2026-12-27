// Observations and shortcuts only. A reservation is already in the actor's
// schedule. Following it must make exactly the same calls as individual ticks.
import {clockUnits,actionUnits,timeOf,isOccupied,UNITS_PER_WEEK,PUBLIC_VENUES} from '../../reboot/action-time.mjs';
import {wardRoundTripUnits} from '../../reboot/mobility.mjs';
import {breadPrice} from '../../reboot/provisions.mjs';

function span(n){
 const h=Math.floor(n/4),minutes=n%4*15;
 return [h?h+'h':'',minutes?minutes+' min':''].filter(Boolean).join(' ')||'Free';
}
function time(unit){
 const t=timeOf(unit);
 return [t.hour,t.minute].map(n=>String(n).padStart(2,'0')).join(':');
}
const activityNames={'forced rest':'forced rest',sleep:'sleep',work:'shift',travel:'journey',
 leisure:'visit',idle:'break',recovery:'recovery',study:'lesson'};

export function currentBooking(s){
 const p=s.people[s.playerId],a=p?.schedule?.current,now=clockUnits(s);
 if(!a||a.start>now||a.until<=now||!Number.isSafeInteger(a.until)||p.dead||p.departed||s.gameOver)return null;
 const end=Math.min(a.until,(Math.floor(now/UNITS_PER_WEEK)+1)*UNITS_PER_WEEK);
 const label=activityNames[a.action]??'activity';
 return {line:'follow '+now+' '+end,occupied:isOccupied(p,now),
  label:label[0].toUpperCase()+label.slice(1)+' until '+time(a.until)+
   (timeOf(a.until).day!==timeOf(now).day?' on day '+timeOf(a.until).day:''),
  button:(end<a.until?'Follow until settlement':'Finish '+label)+' · '+span(end-now)};
}
export function followBooking(s,line,step){
 const p=s.people[s.playerId],now=clockUnits(s);
 const row=currentBooking(s);
 if(!row||row.line!==line||typeof step!=='function')throw Error('That reservation has changed.');
 const stop=Number(row.line.split(' ')[2]),reserved=p.schedule.current;
 const status=()=>[p.sick,p.barred,p.restrictedUntil,p.job,p.residence?.kind,p.hungry].join('|');
 const before=status();
 while(clockUnits(s)<stop&&p.schedule.current===reserved&&!p.dead&&!p.departed&&
   !s.gameOver&&s.playerId===p.id&&before===status()){
  const at=clockUnits(s);
  step(s);
  if(clockUnits(s)!==at+1)throw Error('The clock did not advance by one quarter hour.');
 }
 const elapsed=clockUnits(s)-now;
 const complete=clockUnits(s)===reserved.until;
 return (complete?'Finished the '+(activityNames[reserved.action]??'activity'):'Paused at '+time(clockUnits(s)))+
  ' · '+span(elapsed)+'.';
}

export function describeOrder(s,line,label){
 const verb=line.split(' ')[0],p=s.people[s.playerId];
 if(verb==='go')return label+' · '+span(wardRoundTripUnits(p.locationWard,PUBLIC_VENUES.market)/2);
 if(verb==='walk')return label+' · '+span(actionUnits({action:'travel',route:null}));
 if(verb==='buybread')label+=' · '+breadPrice+'d';
 // The municipal room notice reflects the two prices in social.mjs.
 if(verb==='rentroom')label+=' · 8d now, 4d weekly';
 const action={askduty:'meet',meet:'meet',dutyshift:'work',eat:'eat',buybread:'buybread',rentroom:'rentroom'}[verb];
 return action?label+' · '+span(actionUnits(action)):label;
}
