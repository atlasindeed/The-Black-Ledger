// All forecasts are scored against actual future observations from one
// deterministic timeline. A reader's packet contains no future values.
import {startCampaign} from '../reboot/campaign-start.mjs';import {advanceWorld,census} from '../reboot/game.mjs';
const metrics={open:'Open businesses',employed:'Named employed residents',hungry:'Named residents missing provisions',town:'Municipal purchasing account (d)',population:'Total city population',region:'Regional exchange cash (d)'};
export function observation(s){const c=census(s);return {week:s.week,open:c.open,employed:c.named,hungry:s.people.filter(p=>!p.dead&&!p.departed&&p.hungry).length,town:s.town.cash,population:c.population,region:s.region.cash};}
export function archive(seed=1851,quarters=12){const s=startCampaign(seed),money=census(s).money,records=[observation(s)];for(let q=0;q<quarters;q++){advanceWorld(s,13);if(census(s).money!==money)throw Error('Unbalanced world');records.push(observation(s));}return records;}
const sign=(a,b)=>b>a?'rise':b<a?'fall':'same';
export function rounds(records){return records.slice(4,-1).map((at,i)=>{
 const index=i+4;return {id:'oracle:'+at.week,at,history:records.slice(0,index+1),future:records[index+1],questions:Object.keys(metrics)};
});}
export const convictionRules={budget:12,min:1,max:3,correctRule:'+p',incorrectRule:'-p²',description:'Allocate exactly 12 evidence points across all six forecasts, 1–3 each. Correct earns +p; wrong loses p². These are not currency and do not carry over.'};
export function forecastView(r){return {id:r.id,conviction:{...convictionRules},week:r.at.week,throughWeek:r.future.week,questions:r.questions.map(key=>({key,label:metrics[key],current:r.at[key]})),history:r.history.map(x=>({...x}))};}
export function gradeForecast(r,answers){
 if(!answers||Object.keys(answers).length!==r.questions.length||r.questions.some(k=>!['rise','fall','same'].includes(answers[k])))throw Error('Commit one forecast for each question');
 const results=r.questions.map(k=>{const actual=sign(r.at[k],r.future[k]);return {key:k,label:metrics[k],forecast:answers[k],actual,before:r.at[k],after:r.future[k],correct:answers[k]===actual};});
 return {week:r.at.week,throughWeek:r.future.week,correct:results.filter(x=>x.correct).length,total:results.length,results};
}


// Conviction is a finite round-only evidence allocation, not a monetary
// stake or a probability estimate. Validate the whole allocation before
// calling the same sealed actual-outcome grader used by basic forecasts.
export function gradeConvictionForecast(r,answers,confidence){
 const {budget,min,max}=convictionRules;
 if(!confidence||typeof confidence!=='object'||Array.isArray(confidence)||Object.keys(confidence).length!==r.questions.length||
    r.questions.some(k=>!Number.isInteger(confidence[k])||confidence[k]<min||confidence[k]>max))
  throw Error('Allocate one whole 1–3 evidence point value to every prediction');
 if(r.questions.reduce((n,k)=>n+confidence[k],0)!==budget)throw Error('Commit exactly 12 evidence points across all six predictions');
 const basic=gradeForecast(r,answers);
 const results=basic.results.map(x=>({...x,points:confidence[x.key],convictionScore:x.correct?confidence[x.key]:-(confidence[x.key]**2)}));
 const levels=Array.from({length:max-min+1},(_,i)=>i+min).map(points=>{
  const group=results.filter(x=>x.points===points);
  return {points,count:group.length,correct:group.filter(x=>x.correct).length,score:group.reduce((n,x)=>n+x.convictionScore,0)};
 });
 const earned=results.filter(x=>x.correct).reduce((n,x)=>n+x.points,0),penalty=results.filter(x=>!x.correct).reduce((n,x)=>n+x.points**2,0);
 return {...basic,results,conviction:{budget,score:earned-penalty,maximum:budget,minimum:-results.reduce((n,x)=>n+x.points**2,0),
  correctPoints:earned,wrongPoints:budget-earned,penalty,levels}};
}
