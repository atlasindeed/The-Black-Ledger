// Shared reader boundary. The document body is explicitly authored from
// recorded facts; no raw source object, answer or private metadata is spread.
const scalar=x=>typeof x==='string'||typeof x==='number'||typeof x==='boolean'||x===null;
export function evidenceDocument({id,title,source,week,unit=null,scope,rows}){
 if(typeof id!=='string'||!id||typeof title!=='string'||typeof source!=='string'||!Number.isInteger(week)||!['public','dossier','sealed'].includes(scope)||!Array.isArray(rows)||rows.some(r=>!Array.isArray(r)||r.length!==2||typeof r[0]!=='string'||!scalar(r[1])))throw Error('Invalid evidence document');
 return {id,title,source,asOf:{week,unit},scope,rows:rows.map(r=>[...r])};
}
export function readerEvidence(document,{audience,opened=false,throughWeek=Infinity}={}){
 if(!document||document.asOf.week>throughWeek||document.scope==='sealed'||(document.scope==='dossier'&&audience!=='dossier')||!['public','dossier'].includes(audience))return null;
 const {id,title,source,asOf}=document;
 return {id,title,source,asOf:{...asOf},...(opened||document.scope==='public'?{rows:document.rows.map(r=>[...r])}:{})};
}
