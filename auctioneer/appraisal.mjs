import {startCampaign} from '../reboot/campaign-start.mjs';
import {advanceWorld,census} from '../reboot/game.mjs';
import {lawfulStandaloneFirm} from '../reboot/market.mjs';
import {evidenceDocument,readerEvidence} from '../reboot/evidence-view.mjs';
import {occupiesCommercialSite} from '../reboot/property-sites.mjs';
import {crew} from '../reboot/careers.mjs';
const copy=x=>structuredClone(x);
function observe(s,b){
 const q=b.statement;if(q?.week!==s.week)return null;
 return {week:s.week,id:b.id,lawful:lawfulStandaloneFirm(b),name:b.name,market:b.market,ward:b.ward,owner:s.people[b.owner]?.name??'Unrecorded',cash:b.cash,open:!b.closed,site:b.premise?.siteId??null,staff:crew(s,b).map(p=>({name:p.name,role:'Employee'})),stock:copy(b.stock??{}),received:copy(q.received),spent:copy(q.spent),earnedNet:q.earnedNet??null,level:b.asset?.level??1,repairDebt:b.repairDebt??0,rent:b.rent,placed:occupiesCommercialSite(s,b)};
}
export function appraisalArchive(seed=1851,weeks=65){
 const s=startCampaign(seed,{fullWorld:true}),money=census(s).money,history=[];
 for(let i=1;i<=weeks;i++){advanceWorld(s,1);if(census(s).money!==money)throw Error('Broken ledger');history.push({week:s.week,firms:s.firms.map(b=>observe(s,b)).filter(Boolean)});}
 return history;
}
export function lots(history){
 const out=[];for(let i=3;i+13<history.length;i+=4){
  const at=history[i],eligible=at.firms.filter(b=>b.lawful&&b.open&&b.placed&&history.slice(i-3,i+1).every(h=>h.firms.some(x=>x.id===b.id)));
  for(const b of eligible){
   const past=history.slice(i-3,i+1).map(h=>h.firms.find(x=>x.id===b.id));
   const future=history.slice(i+1,i+14).map(h=>{const f=h.firms.find(x=>x.id===b.id);return {week:h.week,distribution:f?.spent?.dividend??0,net:f?.earnedNet??null,open:!!f?.open,recorded:!!f};});
   out.push({id:'lot:'+at.week+':'+b.id,week:at.week,firm:b,past,future});
  }
 }
 return out;
}
export function lotView(r){
 const b=r.firm,rows=[['Trade',b.market],['District',b.ward],['Owner',b.owner],['Cash (d)',b.cash],['Recorded repairs owed (d)',b.repairDebt],['Weekly rent (d)',b.rent],['Premise level',b.level],['Named staff',b.staff.length],['Premise ID',b.site]];
 for(const [item,n] of Object.entries(b.stock))rows.push(['Stock · '+item,n]);
 return {id:r.id,name:b.name,week:r.week,horizon:13,document:readerEvidence(evidenceDocument({id:r.id,title:b.name+' · appraisal dossier',source:'Recorded firm accounts and title',week:r.week,scope:'dossier',rows}),{audience:'dossier',opened:true,throughWeek:r.week}),staff:b.staff,past:r.past.map(x=>({week:x.week,received:x.received,spent:x.spent,net:x.earnedNet,cash:x.cash,open:x.open}))};
}
export function gradeAppraisal(r,bid){
 if(!Number.isSafeInteger(bid)||bid<0||bid>10000000)throw Error('Enter a nonnegative valuation in whole pence');
 const realized=r.future.reduce((n,x)=>n+x.distribution,0),error=bid-realized;
 return {id:r.id,bid,realized,error,absoluteError:Math.abs(error),score:realized===0?(bid===0?100:0):Math.max(0,Math.round(100*(1-Math.abs(error)/realized))),future:r.future.map(copy),closedWeeks:r.future.filter(x=>!x.open).length};
}
