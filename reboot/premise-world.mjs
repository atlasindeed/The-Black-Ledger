// Isolated opt-in candidate: generic closed property titles. A trade type is
// never used to decide purchase, listing, or finance. No operational recipe.
import {pay} from './market.mjs';
import {event} from "./actor-records.mjs";
import {actionUnits,timeOf} from './action-time.mjs';

export const PREMISE_COMMANDS=new Set(['holdpremise','listpremise','readpremise','buypremise','reopenpremise']);
const now=s=>s.clock?.units??0;
const live=p=>p?.rep&&!p.dead&&!p.departed&&p.age>=18&&!p.sick&&!p.barred;
const ward=(s,b)=>s.wards.findIndex(w=>w.name===b.ward);
const REOPEN_CAPITAL=240; // existing game title-reopening capital requirement
const reject=(ok,m)=>{if(!ok)throw Error(m);};
const local=(s,p,b)=>p.locationWard===ward(s,b);
const sole=(b,p)=>!b.corporate&&b.owner===p.id&&b.shares?.[p.id]>50;
const titleState=b=>({owner:b.owner,org:b.org??null,shares:{...b.shares},open:!b.closed,level:b.asset?.level??1,ward:b.ward});
export function syncPremises(s){
 if(!s.premiseWorld?.enabled)return;
 for(const b of s.firms){
  const current=titleState(b);
  if(!b.premise)b.premise={id:'premise:'+b.id,history:[],state:null};
  const a=b.premise,old=a.state;
  if(!old||JSON.stringify(old)!==JSON.stringify(current)){
   a.history.push({week:s.week,unit:now(s),...current,...(old?{previous:old}:{}),...(b.closed&&b.closureReason?{reason:b.closureReason}:{})});
   a.state=current;
   if(old&&(old.owner!==current.owner||current.open))delete a.listing;
  }
 }
}
export function enablePremiseWorld(s){s.premiseWorld??={enabled:true};syncPremises(s);return s;}
function readiness(s,p){
 const a=p.schedule||{};
 reject(!a.current||a.current.until<=now(s)||['idle','leisure','recovery'].includes(a.current.action),'Actor is occupied');
 reject((a.fatigue||0)<8&&(a.awake||0)<6,'Actor needs rest');
}
function premises(s,p,id){
 const b=s.firms[id];
 reject(s.premiseWorld?.enabled&&live(p)&&s.people[p.id]===p,'Actor is unavailable');
 reject(b?.premise&&b.closed&&local(s,p,b),'Visit an existing closed premise in person');
 return b;
}
function currentListing(s,b){const l=b.premise.listing;return l&&l.owner===b.owner&&l.expires>s.week&&!b.corporate&&b.shares?.[l.owner]===l.share&&l.share>50?l:null;}
export function preparePremise(s,p,line){
 const [cmd,idText,value,...extra]=line.trim().split(/\s+/),id=Number(idText);
 reject(PREMISE_COMMANDS.has(cmd)&&idText!=null&&Number.isSafeInteger(id)&&id>=0&&!extra.length,'Choose an existing premise');
 const b=premises(s,p,id),a=b.premise,l=currentListing(s,b);
 readiness(s,p);
 if(cmd==='readpremise'){
  reject(value==null&&l&&l.owner!==p.id,'No public title offer at this premise');
 }else if(cmd==='buypremise'){
  const n=p.knownPremises?.[id];
  reject(value==null&&l&&n?.nonce===l.nonce&&n.price===l.price&&n.owner===l.owner&&l.owner!==p.id&&p.cash>=l.price,'Need an acquired current title notice and sufficient funds');
 }else{
  reject(sole(b,p),'Only the controlling individual shareholder can make this title decision');
  reject(!b.asset?.project,'An active funded construction contract must settle first');
  if(cmd==='listpremise')reject(Number.isSafeInteger(Number(value))&&Number(value)>0,'State a positive voluntary title price');
  else reject(value==null,'No extra argument required');
  if(cmd==='reopenpremise')reject(p.cash>=REOPEN_CAPITAL,'Insufficient personal capital to reopen the property');
 }
 return {action:cmd,site:id,owner:b.owner,nonce:l?.nonce??null,...(cmd==='listpremise'?{price:Number(value)}:{}),units:actionUnits(cmd)};
}
export function finishPremise(s,p,act){
 if(!PREMISE_COMMANDS.has(act.action))return;
 const out={kind:act.action,firm:act.site,unit:now(s),week:s.week,amount:0};
 try{
  const b=premises(s,p,act.site),a=b.premise,l=currentListing(s,b);
  reject(b.owner===act.owner,'Title changed before completion');
  switch(act.action){
   case 'readpremise':
    reject(l&&l.nonce===act.nonce,'Public title offer changed');
    (p.knownPremises??={})[b.id]={premise:a.id,firm:b.id,ward:b.ward,owner:l.owner,share:l.share,price:l.price,nonce:l.nonce,observedUnit:now(s),name:"Closed commercial premise"};
    break;
   case 'buypremise':{
    const n=p.knownPremises?.[b.id],seller=s.people[l?.owner];
    reject(l&&n?.nonce===l.nonce&&l.nonce===act.nonce&&seller&&!seller.dead&&!seller.departed&&p.cash>=l.price&&!b.asset?.project,'Title offer no longer valid');
    pay(p,seller,l.price,'voluntary closed title sale');out.amount=l.price;
    out.previousOwner=seller.id;out.owner=p.id;
    out.share=l.share;delete b.shares[seller.id];b.shares[p.id]=(b.shares[p.id]||0)+l.share;b.owner=p.id;
    // A private title sale does not confer membership or an organization's
    // relationships. The same premise stays closed and its accounts stay put.
    b.org=null;b.house=0;b.corporate=false;delete b.contract;delete b.authority;delete b.plan;delete b.deputy;
    delete a.listing;a.ownerReview={owner:p.id,week:s.week,choice:'purchase'};syncPremises(s);
    break;
   }
   default:
    reject(sole(b,p)&&!b.asset?.project,'Control changed before decision');
    if(act.action==='holdpremise'){delete a.listing;a.ownerReview={owner:p.id,week:s.week,choice:'hold'};}
    if(act.action==='listpremise'){
     const sequence=(a.sequence||0)+1;a.sequence=sequence;
     a.listing={nonce:b.id+':'+sequence,owner:p.id,share:b.shares[p.id],price:act.price,issued:s.week,expires:s.week+4};
     a.ownerReview={owner:p.id,week:s.week,choice:'list'};
    }
    if(act.action==='reopenpremise'){
     reject(p.cash>=REOPEN_CAPITAL,'Insufficient personal capital at completion');
     pay(p,b,REOPEN_CAPITAL,'owner reopening capital');out.amount=REOPEN_CAPITAL;b.closed=0;b.retainedEarnings=0;delete a.listing;
     a.ownerReview={owner:p.id,week:s.week,choice:'reopen'};syncPremises(s);
     event(s,p.name+' reopened '+b.name,'reopening',[p.id],{firm:b.id,cost:REOPEN_CAPITAL,voluntary:true});
    }
  }
  out.outcome='completed';
 }catch(e){out.outcome='lapsed';out.reason=e.message;}
 (p.premiseDecisions??=[]).push(out);
 event(s,p.name+' completed a premise decision','premise decision',[p.id,...(out.previousOwner!=null?[out.previousOwner]:[])],{...out,decision:out.kind,kind:'premise decision'});
}
// Independent owner and buyer behavior. The buyer only looks at actual
// publicly posted local generic title offers, never private business state.
export function choosePremise(s,p){
 if(!s.premiseWorld?.enabled||!live(p)||p.id===s.playerId)return null;
 const t=timeOf(now(s));if(!(t.dayUnit>=24&&t.dayUnit<32||t.dayUnit>=68&&t.dayUnit<80))return null;
 const owned=s.firms.find(b=>b.closed&&b.premise&&sole(b,p)&&local(s,p,b)&&!b.asset?.project&&(!b.premise.ownerReview||b.premise.ownerReview.owner!==p.id||s.week>=b.premise.ownerReview.week+4));
 if(owned){
  const act=p.cash>=REOPEN_CAPITAL+24&&(p.traits?.pride||0)>.45?'reopenpremise':p.cash<REOPEN_CAPITAL?'listpremise':'holdpremise';
  try{return preparePremise(s,p,act+' '+owned.id+(act==='listpremise'?' '+Math.max(20,owned.land):''));}catch{return null;}
 }
 const posted=s.firms.find(b=>b.closed&&b.premise&&local(s,p,b)&&currentListing(s,b)&&b.owner!==p.id);
 if(!posted)return null;
 const l=currentListing(s,posted),n=p.knownPremises?.[posted.id];
 // Observation is a separate time reservation and never buys a property.
 if(n?.nonce!==l.nonce){try{return preparePremise(s,p,'readpremise '+posted.id);}catch{return null;}}
 if(p.cash>=n.price+24&&(p.traits?.greed||0)>.55){try{return preparePremise(s,p,'buypremise '+posted.id);}catch{return null;}}
 return null;
}
export function premiseView(s,p){
 const owned=s.firms.filter(b=>b.premise&&b.owner===p.id).map(b=>b.premise.id+' '+b.name+' · '+(b.closed?'closed':'open')+' · '+(currentListing(s,b)?'listed':'retained title'));
 const learned=Object.values(p.knownPremises||{}).map(n=>n.premise+' '+n.name+' · '+n.share+'% quoted '+n.price+'d · observed '+n.observedUnit);
 return ['OWNED PREMISES',...owned,'ACQUIRED TITLE NOTICES',...learned,'OWN DECISIONS',...(p.premiseDecisions||[]).slice(-8).map(d=>d.unit+' '+d.kind+' '+d.outcome+' '+d.amount+'d')].join('\n');
}
