// Honest player-policy replay from a fresh game; no presets, grants, state edits,
// or hidden attraction/lifespan values are used to make decisions.
import { start, act, census } from './game.mjs';
import { calendar } from './clock.mjs';
import { socialView, visiblePeople, shortProfile, familyView, known } from './social.mjs';
import { timeline } from './story.mjs';
export function streetCourtship(seed=1851, ending='remain'){
  const s=start(seed),p=s.people[s.playerId],commands=[],findings=[];
  const opening=census(s).money;
  const doAction=cmd=>{commands.push(cmd);act(s,cmd);};
  const advance=()=>{const d=calendar(s);doAction(d.block===0||d.block===5||p.schedule.fatigue>=5?'sleep 1':'idle 1');};
  function until(predicate,message){for(let i=0;i<84;i++){if(predicate())return;advance();}throw Error(message);}
  function ready(q){return shortProfile(s,p,q).includes('available now')&&p.schedule.fatigue<5;}
  function evening(q){return calendar(s).block===4&&ready(q);}
  doAction('go garden');let partner;
  // Inspect only the same cards displayed by the terminal, then meet someone present.
  for(let i=0;i<70;i++){
    if([0,5].includes(calendar(s).block)||p.schedule.fatigue>=5){advance();continue;}
    const q=visiblePeople(s,p).find(q=>!known(p,q)&&shortProfile(s,p,q).includes('young adult woman, well dressed'));
    if(q){doAction('meet '+q.id);const description=shortProfile(s,p,q);findings.push(description);if(description.includes('wealthy')&&description.includes('seems interested')&&description.includes('intriguing')&&familyView(s,p,q).includes('opinion unknown')){partner=q;break;}}
    else doAction('go '+['market','garden','reading-room'][(i+1)%3]);
  }
  if(!partner)return {s,commands,findings,outcome:'no compatible heiress encountered',moneyConserved:census(s).money===opening};
  until(()=>ready(partner),'partner unavailable for courtship');doAction('court '+partner.id);
  if(!shortProfile(s,p,partner).includes('courting'))return {s,commands,findings,outcome:'romantic interest declined',moneyConserved:census(s).money===opening};
  until(()=>evening(partner),'family appointment unavailable');doAction('familyvisit '+partner.id);
  // A modest cash gift competes with the protagonist's actual six pennies.
  const parent=s.people[partner.parents[0]];until(()=>ready(parent),'parent unavailable');doAction('gift '+parent.id+' 1');
  until(()=>evening(partner),'family unavailable');doAction('askfamily '+partner.id);
  findings.push(familyView(s,p,partner));
  // Separate days and rest: repeated meetings on the same day do not grind affection.
  for(let i=0;i<20&&!shortProfile(s,p,partner).includes('deeply attached');i++){
    const day=calendar(s).day;until(()=>calendar(s).day>day&&ready(partner),'cannot arrange next visit');doAction('visit '+partner.id);
  }
  until(()=>ready(partner),'partner unavailable for proposal');doAction((ending==='depart'?'elope ':'marry ')+partner.id);
  if(p.partner!==partner.id)return {s,commands,findings,outcome:'proposal not accepted',moneyConserved:census(s).money===opening};
  if(ending==='depart')doAction('leavecity');
  if(ending==='rent')doAction('rentroom');
  if(ending==='reconcile'){
    // Continued family contact and a new conversation, not an injected relationship score.
    for(let i=0;i<16&&familyView(s,p,partner).includes('opposes the match');i++){
      until(()=>evening(partner),'family unavailable for reconciliation');doAction('familyvisit '+partner.id);
      until(()=>evening(partner),'family unavailable for reconciliation');doAction('reconcile '+partner.id);
    }
    findings.push(familyView(s,p,partner));
    if(familyView(s,p,partner).includes('supports the match'))doAction('familyhome');
  }
  return {s,commands,findings,outcome:s.gameOver?.type==='departure'?'left city':ending==='reconcile'?'sought reconciliation':ending==='rent'?'rented a shared room':'married in Blackwater',moneyConserved:census(s).money===opening,story:timeline(s)};
}
