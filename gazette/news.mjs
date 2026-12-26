// A strictly public editorial projection, based on recorded event rows.
// Newspaper significance uses only subsequent public records, not hidden
// wealth, criminal intent, private credit, or private family relationships.
import {evidenceDocument,readerEvidence} from '../reboot/evidence-view.mjs';
const publicKinds=new Map([
 ['birth','Family notice'],['marriage','Family notice'],['founding','Commerce'],['reopening','Commerce'],['closure','Commerce'],
 ['proclamation','Council'],['municipal credit','Council'],['public appropriation','Council'],['conviction','Court']
]);
const weight={'Family notice':1,Commerce:2,Council:3,Court:2,Obituary:1};
function eventNews(row,index){
 const [week,raw,f]=row;if(!f||!publicKinds.has(f.kind))return null;
 const section=publicKinds.get(f.kind),id='news:'+index,unit=f.unit??null;
 // A closure's private balance sheets are not public; the actual opening
 // or shuttered firm is reported, without its private cause or accounts.
 let headline=raw;
 if(f.kind==='closure')headline=raw.split(':')[0];
 const doc=evidenceDocument({id,title:headline,source:'Recorded public matter · '+section,week,unit,scope:'public',rows:[['Section',section],['Recorded event',f.kind]]});
 return {document:doc,section,firm:Number.isInteger(f.firm)?f.firm:null,actors:[...f.actors],weight:weight[section]};
}
export function newsroom(state){
 const items=state.events.map(eventNews).filter(Boolean);
 for(const e of state.estateRegistry??[]){
  const document=evidenceDocument({id:'obituary:'+e.id,title:e.subject.name+' died',source:'Recorded death notice',week:e.week,unit:e.unit,scope:'public',rows:[['Section','Obituary'],['Recorded event','death']]});
  items.push({document,section:'Obituary',firm:null,actors:[e.subject.id],weight:weight.Obituary});
 }
 return items.sort((a,b)=>a.document.asOf.week-b.document.asOf.week||a.document.id.localeCompare(b.document.id));
}
export function editions(state){
 const all=newsroom(state),byWeek=new Map();
 for(const item of all){const w=item.document.asOf.week;if(w+13>state.week)continue;const group=byWeek.get(w)??[];group.push(item);byWeek.set(w,group);}
 // A meaningful decision requires more eligible stories than available slots.
 return [...byWeek.entries()].filter(([,items])=>items.length>=3).map(([week,items])=>({week,items}));
}
export function editionView(edition){
 return {week:edition.week,slots:Math.min(3,edition.items.length-1),stories:edition.items.map(({document})=>readerEvidence(document,{audience:'public',throughWeek:edition.week}))};
}
export function gradeEdition(state,edition,selected){
 const view=editionView(edition);
 if(!Array.isArray(selected)||selected.length!==view.slots||new Set(selected).size!==selected.length||!selected.every(id=>edition.items.some(s=>s.document.id===id)))throw Error('Select the required number of different current-week stories');
 return rankEdition(state,edition,selected,edition.week+13,view.slots);
}
export const relatedNews=(x,y)=>x.firm!==null&&x.firm===y.firm||x.actors.some(id=>y.actors.includes(id));
export function rankEdition(state,edition,selected,throughWeek,slots){
 const horizon=Math.min(throughWeek,edition.week+13);
 const future=newsroom(state).filter(s=>s.document.asOf.week>edition.week&&s.document.asOf.week<=horizon);
 const ranked=edition.items.map(s=>({id:s.document.id,headline:s.document.title,section:s.section,base:s.weight,followups:future.filter(f=>relatedNews(s,f)).length}));
 for(const r of ranked)r.score=r.base+Math.min(r.followups,6);
 const possible=ranked.map(r=>r.score).sort((a,b)=>b-a).slice(0,slots).reduce((a,b)=>a+b,0);
 const stories=selected.map(id=>ranked.find(r=>r.id===id)),score=stories.reduce((a,b)=>a+b.score,0);
 return {week:edition.week,throughWeek:horizon,score,possible,stories,otherStories:ranked.filter(r=>!selected.includes(r.id)),method:'Recorded public importance plus up to six related public developments in the next 13 weeks.'};
}
