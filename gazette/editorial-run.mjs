// Serial editorial desk over real consecutive public weeks. Publication is
// an editorial record only: it does not inject events into the city history.
import {editionView,newsroom,relatedNews,rankEdition} from './news.mjs';
export const RUN_LENGTH=3;
export function runStarts(issues){return [...issues.keys()].filter(w=>Array.from({length:RUN_LENGTH},(_,i)=>issues.has(w+i)).every(Boolean));}
export function beginRun(issues,week){
 if(!runStarts(issues).includes(week))throw Error('Choose a start with three actual consecutive crowded editions');
 return {start:week,published:[],corrections:[],links:[],reviewed:false};
}
export function runView(state,issues,run){
 const finished=run.published.length===RUN_LENGTH,week=run.start+Math.min(run.published.length,RUN_LENGTH-1);
 const throughWeek=run.reviewed?week+13:week;
 const publicArchive=newsroom(state).filter(item=>item.document.asOf.week<=throughWeek);
 const past=run.published.map(p=>{
  const e=issues.get(p.week),r=rankEdition(state,e,p.selected,throughWeek,editionView(e).slots);
  const followups=p.selected.map(id=>({id,records:publicArchive.filter(item=>item.document.asOf.week>p.week&&item.document.asOf.week<=r.throughWeek&&relatedNews(e.items.find(x=>x.document.id===id),item)).map(item=>({id:item.document.id,title:item.document.title,week:item.document.asOf.week}))}));
  return {week:p.week,followups,selected:p.selected.map(id=>editionView(e).stories.find(x=>x.id===id)),correction:p.correction,link:p.link,result:r};
 });
 return {start:run.start,week,throughWeek,finished,reviewed:run.reviewed,current:finished?null:editionView(issues.get(week)),published:past,
 openCorrections:run.links.filter(l=>!l.accurate&&!run.corrections.includes(l.id)).map(l=>({...l})),
 totals:{publications:past.length,score:past.reduce((n,p)=>n+p.result.score,0),possible:past.reduce((n,p)=>n+p.result.possible,0),accurateLinks:run.links.filter(l=>l.accurate).length,corrections:run.corrections.length,unresolved:run.links.filter(l=>!l.accurate&&!run.corrections.includes(l.id)).length},
 method:'Three consecutive editions. Each citation claims an earlier printed story is related to a current selected one by a shared recorded person or firm. An incorrect citation can be corrected in one later page slot. Significance grows only as subsequent public weeks open; a final archive review opens the full 13-week windows.'};
}
export function publishRun(state,issues,run,{week,selected,link=null,correction=null}){
 if(run.published.length===RUN_LENGTH)throw Error('All three editions are already committed');
 if(week!==run.start+run.published.length)throw Error('Stale edition; use current week');
 const e=issues.get(week),v=editionView(e);
 if(correction!==null&&!run.links.some(l=>l.id===correction&&!l.accurate&&!run.corrections.includes(l.id)))throw Error('Choose an outstanding correction');
 const slots=v.slots-(correction!==null?1:0);
 if(!Array.isArray(selected)||selected.length!==slots||new Set(selected).size!==slots||!selected.every(id=>e.items.some(x=>x.document.id===id)))throw Error('Fill available page slots with distinct current stories');
 let recordedLink=null;
 if(link!==null){
  if(typeof link!=='object'||!selected.includes(link.current))throw Error('Citation current story must be on this page');
  const prev=run.published.find(p=>p.selected.includes(link.prior));
  if(!prev)throw Error('Cite a story printed in an earlier edition');
  const a=issues.get(prev.week).items.find(x=>x.document.id===link.prior),b=e.items.find(x=>x.document.id===link.current);
  recordedLink={id:'citation:'+week,prior:a.document.id,priorHeadline:a.document.title,current:b.document.id,currentHeadline:b.document.title,accurate:relatedNews(a,b),week};
 }
 if(correction!==null)run.corrections.push(correction);
 if(recordedLink)run.links.push(recordedLink);
 run.published.push({week,selected:[...selected],link:recordedLink,correction});
 return runView(state,issues,run);
}
export function reviewRun(state,issues,run){
 if(run.published.length!==RUN_LENGTH)throw Error('Publish all editions before opening the final archive');
 run.reviewed=true;return runView(state,issues,run);
}
