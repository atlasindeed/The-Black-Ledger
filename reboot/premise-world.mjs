import {outstandingFirmWages} from './standing-firm-claims.mjs';
import {retainedCommercialSite,availableCommercialSite,claimCommercialSite,releasableCommercialSite,releaseCommercialSite,syncPropertySites,occupiesCommercialSite} from "./property-sites.mjs";
// Isolated opt-in candidate: generic closed property titles. A trade type is
// never used to decide purchase, listing, or finance. No operational recipe.
import {pay,lawfulStandaloneFirm} from './market.mjs';
import {prepareBusinessInput} from './local-business-input.mjs';
import {found,lines,label,inputs} from './commerce.mjs';
import {appraise,budget,FOUND_CAPITAL,REOPEN_CAPITAL} from './business-judgment.mjs';
import {event} from "./actor-records.mjs";
import {resign,crew} from './careers.mjs';
import {actionUnits,timeOf} from './action-time.mjs';

export const PREMISE_COMMANDS=new Set(['holdpremise','listpremise','readpremise','buypremise','reopenpremise','closepremise','retirepremise','reusepremise']);
const now=s=>s.clock?.units??0;
const live=p=>p?.rep&&!p.dead&&!p.departed&&p.age>=18&&!p.sick&&!p.barred;
const ward=(s,b)=>s.wards.findIndex(w=>w.name===b.ward);
const reject=(ok,m)=>{if(!ok)throw Error(m);};
const local=(s,p,b)=>p.locationWard===ward(s,b);
const sole=(b,p)=>!b.corporate&&b.owner===p.id&&b.shares?.[p.id]>50;
const shareholder=(b,p)=>!b.corporate&&(b.shares?.[p.id]||0)>0;
const titleState=b=>({owner:b.owner,org:b.org??null,shares:{...b.shares},open:!b.closed,level:b.asset?.level??1,ward:b.ward});
export function syncPremises(s){
 if(!s.premiseWorld?.enabled)return;
 for(const b of s.firms){
  const current=titleState(b);
  if(!b.premise)b.premise={id:'premise:'+b.id,history:[],state:null};
  const a=b.premise,old=a.state;
  // An old business account may have a historical title record but no
  // physical shell. Keep its accounting/history without offering it as a
  // saleable address.
  a.siteId=retainedCommercialSite(s,b)?.id??null;
  if(a.siteId===null)delete a.listing;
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
function premises(s,p,id,open=false){
 const b=s.firms[id];
 reject(s.premiseWorld?.enabled&&live(p)&&s.people[p.id]===p,'Actor is unavailable');
 reject(b?.premise&&local(s,p,b)&&(open?!b.closed&&occupiesCommercialSite(s,b):b.closed&&retainedCommercialSite(s,b)),open?'Visit an existing operating premise in person':'Visit an existing closed premise in person');
 return b;
}
const wageNotice=b=>b.firmWageClaims?.length?{wageLiability:outstandingFirmWages(b)}:{};
const wageNoticeCurrent=(b,n)=>!b.firmWageClaims?.length||n?.wageLiability===outstandingFirmWages(b);
function currentListing(s,b){const l=b.premise.listing;return l&&l.expires>s.week&&!b.corporate&&b.shares?.[l.owner]===l.share&&l.share>0&&!s.people[l.owner]?.dead&&!s.people[l.owner]?.departed?l:null;}
export function preparePremise(s,p,line){
 const [cmd,idText,value,...extra]=line.trim().split(/\s+/),id=Number(idText);
 reject(PREMISE_COMMANDS.has(cmd)&&idText!=null&&Number.isSafeInteger(id)&&id>=0&&!extra.length,'Choose an existing premise');
 const b=premises(s,p,id,cmd==='closepremise'),a=b.premise,l=currentListing(s,b);
 readiness(s,p);
 if(cmd==='readpremise'){
  reject(value==null&&l&&l.owner!==p.id,'No public title offer at this premise');
 }else if(cmd==='buypremise'){
  const n=p.knownPremises?.[id];
  reject(value==null&&l&&n?.nonce===l.nonce&&n.price===l.price&&n.owner===l.owner&&wageNoticeCurrent(b,n)&&l.owner!==p.id&&p.cash>=l.price,'Need an acquired current title notice and sufficient funds');
 }else{
  reject(['listpremise','holdpremise'].includes(cmd)?shareholder(b,p):sole(b,p),'Only an entitled individual shareholder can make this title decision');
  reject(!b.asset?.project,'An active funded construction contract must settle first');
  if(cmd==='listpremise'){reject(!l||l.owner===p.id,'Another shareholder has an active notice');reject(Number.isSafeInteger(Number(value))&&Number(value)>0,'State a positive voluntary share price');}
  else if(cmd==='reusepremise'){
   reject(Object.hasOwn(lines,value)&&releasableCommercialSite(s,p,b)&&p.cash+b.cash>=FOUND_CAPITAL,'Need a valid new trade, 100d and sole local empty settled premises');
  }else{
   reject(value==null,'No extra argument required');
   if(cmd==='closepremise')reject(!b.contract&&!(b.freight||[]).some(d=>d.qty>0),'Outstanding obligations must settle first');
   if(cmd==='retirepremise')reject(releasableCommercialSite(s,p,b),'Need sole local title and empty settled premises');
  }
  if(cmd==='reopenpremise')reject(p.cash>=REOPEN_CAPITAL,'Insufficient personal capital to reopen the property');
 }
 return {action:cmd,site:id,owner:b.owner,nonce:l?.nonce??null,...(cmd==='listpremise'?{price:Number(value)}:{}),...(cmd==='reusepremise'?{trade:value}:{}),units:actionUnits(cmd)};
}
export function finishPremise(s,p,act){
 if(!PREMISE_COMMANDS.has(act.action))return;
 const out={kind:act.action,firm:act.site,unit:now(s),week:s.week,amount:0};
 try{
  const b=premises(s,p,act.site,act.action==='closepremise'),a=b.premise,l=currentListing(s,b);
  reject(b.owner===act.owner,'Title changed before completion');
  switch(act.action){
   case 'readpremise':
    reject(l&&l.nonce===act.nonce,'Public title offer changed');
    (p.knownPremises??={})[b.id]={premise:a.id,firm:b.id,ward:b.ward,owner:l.owner,share:l.share,price:l.price,nonce:l.nonce,observedUnit:now(s),name:"Closed commercial premise",...wageNotice(b)};
    break;
   case 'buypremise':{
    const n=p.knownPremises?.[b.id],seller=s.people[l?.owner];
    reject(l&&n?.nonce===l.nonce&&l.nonce===act.nonce&&wageNoticeCurrent(b,n)&&seller&&!seller.dead&&!seller.departed&&p.cash>=l.price&&!b.asset?.project,'Title offer no longer valid');
    pay(p,seller,l.price,'voluntary closed title sale');out.amount=l.price;
    out.previousOwner=b.owner;out.seller=seller.id;out.buyer=p.id;
    out.share=l.share;delete b.shares[seller.id];b.shares[p.id]=(b.shares[p.id]||0)+l.share;
    if(b.shares[p.id]>50&&b.owner!==p.id){
     // A controlling title sale does not confer organizational membership.
     b.owner=p.id;b.org=null;b.house=0;b.corporate=false;delete b.contract;delete b.authority;delete b.plan;delete b.deputy;
    }
    out.owner=b.owner;
    delete a.listing;if(b.owner===p.id)a.ownerReview={owner:p.id,week:s.week,choice:'purchase'};syncPremises(s);
    break;
   }
   default:
    reject((['listpremise','holdpremise'].includes(act.action)?shareholder(b,p):sole(b,p))&&!b.asset?.project,'Title changed before decision');
    if(act.action==='holdpremise'){
     if(a.listing?.owner===p.id)delete a.listing;
     if(b.owner===p.id)a.ownerReview={owner:p.id,week:s.week,choice:'hold'};
    }
    if(act.action==='listpremise'){
     reject(!l||l.owner===p.id,'Another shareholder has an active notice');
     const sequence=(a.sequence||0)+1;a.sequence=sequence;
     a.listing={nonce:b.id+':'+sequence,owner:p.id,share:b.shares[p.id],price:act.price,issued:s.week,expires:s.week+4};
     if(b.owner===p.id)a.ownerReview={owner:p.id,week:s.week,choice:'list'};
     (a.shareReview??={})[p.id]=s.week;
    }
    if(act.action==='closepremise'){
     reject(!b.contract&&!(b.freight||[]).some(d=>d.qty>0),'Outstanding obligations must settle first');
     b.closed=4;b.closureReason='voluntary owner closure';b.shift=false;
     for(const worker of crew(s,b))resign(s,worker,'voluntary closure');
     syncPropertySites(s);syncPremises(s);
     a.ownerReview={owner:p.id,week:s.week,choice:'close'};
     event(s,b.name+' closed by proprietor','closure',[p.id],{firm:b.id,reason:b.closureReason,cash:b.cash});
    }
    if(act.action==='retirepremise'){
     const site=releaseCommercialSite(s,p,b);
     const residual=b.cash;
     pay(b,p,residual,"retirement distribution");b.retainedEarnings=0;
     b.premise.retirement.distributed=residual;
     out.siteId=site.id;out.distributed=residual;syncPremises(s);
    }
    if(act.action==='reusepremise'){
     const carried=found(s,p,act.trade,ward(s,b),false,b);
     out.amount=FOUND_CAPITAL;out.successorFirm=carried.id;out.siteId=b.premise.retirement.siteId;out.distributed=b.premise.retirement.distributed;
     syncPremises(s);
    }
    if(act.action==='reopenpremise'){
     reject(p.cash>=REOPEN_CAPITAL,'Insufficient personal capital at completion');
     const site=availableCommercialSite(s,b.ward,b.id);
     reject(site&&site===retainedCommercialSite(s,b),'No retained physical premises available');
     claimCommercialSite(s,b,site);
     pay(p,b,REOPEN_CAPITAL,'owner reopening capital');out.amount=REOPEN_CAPITAL;b.closed=0;b.retainedEarnings=0;delete a.listing;
     a.ownerReview={owner:p.id,week:s.week,choice:'reopen'};syncPremises(s);
     event(s,p.name+' reopened '+b.name,'reopening',[p.id],{firm:b.id,cost:REOPEN_CAPITAL,voluntary:true});
    }
  }
  out.outcome='completed';
 }catch(e){out.outcome='lapsed';out.reason=e.message;}
 (p.premiseDecisions??=[]).push(act.judgment?{...out,judgment:act.judgment}:out);
 event(s,p.name+' completed a premise decision','premise decision',[...new Set([p.id,out.seller,out.previousOwner].filter(id=>id!=null))],{...out,decision:out.kind,kind:'premise decision'});
}
// Independent owner and buyer behavior. The buyer only looks at actual
// publicly posted local generic title offers, never private business state.
export function choosePremise(s,p){
 if(!s.premiseWorld?.enabled||!live(p)||p.id===s.playerId)return null;
 const t=timeOf(now(s));if(!(t.dayUnit>=24&&t.dayUnit<32||t.dayUnit>=68&&t.dayUnit<80))return null;
 const owned=s.firms.find(b=>b.closed&&b.premise&&retainedCommercialSite(s,b)&&sole(b,p)&&local(s,p,b)&&!b.asset?.project&&(!b.premise.ownerReview||b.premise.ownerReview.owner!==p.id||s.week>=b.premise.ownerReview.week+4));
 if(owned){
  const other=currentListing(s,owned);
  if(other&&other.owner!==p.id){
   const n=p.knownPremises?.[owned.id];
   if(n?.nonce!==other.nonce||!wageNoticeCurrent(owned,n))try{return preparePremise(s,p,'readpremise '+owned.id);}catch{return null;}
   const a=budget(s,p);
   // A consented buyout only from actual quoted funds, not a privileged
   // estimate. The controlling owner can consolidate existing title.
   const consolidates=(owned.shares[p.id]||0)+n.share===100;
   const empty=!Object.values(owned.stock||{}).some(q=>q>0)&&!(owned.loaves>0);
   if(a.cash>=n.price+a.reserve&&(a.risk>=.45||consolidates&&empty&&a.risk>=.30))
    try{return {...preparePremise(s,p,'buypremise '+owned.id),judgment:{reason:consolidates?'consented title consolidation':'share investment',ownShare:owned.shares[p.id],noticeShare:n.share,price:n.price,reserve:a.reserve,cash:a.cash}};}catch{return null;}
   return null;
  }
  if(releasableCommercialSite(s,p,owned)){
   const repeated=owned.premise.history.filter(h=>h.previous?.open&&!h.open).length>1;
   const evidence=Object.values(p.workplaces||{}).filter(w=>w.market!==owned.market);
   // New markets are not conjured from privileged global demand. Local
   // paid work is necessary before a proprietor repurposes an address.
   if(repeated){
    const choices=Object.keys(lines).filter(key=>evidence.some(w=>w.market===label(key))).map(key=>({key,...appraise(s,p,{cost:FOUND_CAPITAL,market:label(key),experience:0})})).filter(x=>x.invest);
    if(choices.length)try{return preparePremise(s,p,'reusepremise '+owned.id+' '+choices[0].key);}catch{}
    // Only release after repeated voluntary unsuccessful offers, when the
    // proprietor chooses not to retain an unusable empty title.
    const a=budget(s,p);
    if((owned.premise.sequence||0)>=2&&!currentListing(s,owned)&&a.cash<a.reserve+FOUND_CAPITAL)
     try{return preparePremise(s,p,'retirepremise '+owned.id);}catch{}
   }
  }
  // For an ordinary physical-input title which never produced an offered
  // order, repeated closure under this same owner warrants a real visit to
  // the known local counter before voluntarily spending capital yet again.
  // Absence of a current offer is not proof no supply exists anywhere.
  const previousFailures=owned.premise.history.filter(h=>h.previous?.open&&!h.open&&h.reason==='no receipts'&&h.owner===p.id&&h.previous.owner===p.id).length;
  if(s.ordinaryReopeningEvidence===true&&lawfulStandaloneFirm(owned)&&inputs[owned.market]&&owned.lawfulFulfillment?.offered===0&&previousFailures>=2&&p.cash>=REOPEN_CAPITAL+24&&(p.traits?.pride||0)>.45){
   const known=p.knownBusinessInputs?.[owned.id];
   if(known?.week!==s.week||known.ward!==p.locationWard||known.closedOwner!==p.id){
    try{return prepareBusinessInput(s,p,'inspectbusinessinput '+owned.id);}catch{return null;}
   }
   const liabilities=outstandingFirmWages(owned),payroll=(owned.payrollReceipt?.employees||[]).reduce((n,x)=>n+x.due,0);
   const usableCapital=Math.max(0,owned.cash+REOPEN_CAPITAL-owned.rent-payroll-liabilities);
   const held=owned.stock[inputs[owned.market]]||0;
   const affordable=known.offers.filter(q=>q.quantity>0&&q.price<=usableCapital);
   const reopening=held>0||affordable.length>0;
   const judgment={reason:reopening?'observed accessible input or retained stock; uncertain trade prospect':'no accessible affordable local input observed after repeated zero-output failure',previousFailures,observedWeek:known.week,observedUnit:known.unit,offers:known.offers.map(q=>({supplier:q.supplier,quantity:q.quantity,price:q.price})),held,usableCapital,rent:owned.rent,payroll,liabilities};
   try{return {...preparePremise(s,p,(reopening?'reopenpremise':'holdpremise')+' '+owned.id),judgment};}catch{return null;}
  }
  const act=p.cash>=REOPEN_CAPITAL+24&&(p.traits?.pride||0)>.45?'reopenpremise':p.cash<REOPEN_CAPITAL?'listpremise':'holdpremise';
  try{return preparePremise(s,p,act+' '+owned.id+(act==='listpremise'?' '+Math.max(20,owned.land):''));}catch{return null;}
 }
 const minority=s.firms.find(b=>b.closed&&b.premise&&retainedCommercialSite(s,b)&&local(s,p,b)&&shareholder(b,p)&&b.owner!==p.id&&!b.asset?.project&&!currentListing(s,b)&&
   (b.premise.shareReview?.[p.id]==null||s.week>=b.premise.shareReview[p.id]+4));
 if(minority){
  const a=budget(s,p),closedAt=minority.premise.history.findLast(h=>!h.open&&h.previous?.open)?.week??s.week;
  const closedWeeks=s.week-closedAt,ownShare=minority.shares[p.id];
  // A shareholder can know how long their own title has stood shuttered.
  // Prudent owners may voluntarily turn an idle stake into household funds;
  // attached or speculative holders can continue to hold even if others sell.
  const need=a.cash<a.reserve+40&&(p.traits?.greed??.5)>.4;
  const idle=closedWeeks>=8&&(p.tastes?.savings??.5)>.45&&(p.traits?.pride??.5)<.65;
  if(need||idle){
   const quote=Math.max(1,Math.ceil(minority.land*ownShare/100));
   try{return {...preparePremise(s,p,'listpremise '+minority.id+' '+quote),judgment:{reason:need?'household cash need':'idle title liquidity preference',closedWeeks,ownShare,cash:a.cash,reserve:a.reserve,price:quote}};}catch{}
  }
 }
 const posted=s.firms.find(b=>b.closed&&b.premise&&retainedCommercialSite(s,b)&&local(s,p,b)&&currentListing(s,b)&&currentListing(s,b).owner!==p.id&&(currentListing(s,b).share>50||shareholder(b,p)));
 if(!posted)return null;
 const l=currentListing(s,posted),n=p.knownPremises?.[posted.id];
 // Observation is a separate time reservation and never buys a property.
 if(n?.nonce!==l.nonce||!wageNoticeCurrent(posted,n)){try{return preparePremise(s,p,'readpremise '+posted.id);}catch{return null;}}
 const a=budget(s,p),incumbent=shareholder(posted,p)&&p.id===posted.owner;
 if(p.cash>=n.price+(incumbent&&n.share<=50?a.reserve:24)&&((p.traits?.greed||0)>.55||incumbent&&n.share<=50&&a.risk>=.3)){
  try{return {...preparePremise(s,p,'buypremise '+posted.id),...(incumbent&&n.share<=50?{judgment:{reason:'consented title consolidation',ownShare:posted.shares[p.id],noticeShare:n.share,price:n.price,reserve:a.reserve,cash:a.cash}}:{})};}catch{return null;}
 }
 return null;
}
export function premiseView(s,p){
 const owned=s.firms.filter(b=>b.premise&&shareholder(b,p)&&retainedCommercialSite(s,b)).map(b=>b.premise.id+' '+b.name+' · '+(b.closed?'closed':'open')+' · '+(currentListing(s,b)?'listed':'retained title'));
 const unmapped=s.firms.filter(b=>b.premise&&b.owner===p.id&&!retainedCommercialSite(s,b)).map(b=>b.name+' · historical account, no physical premise');
 const learned=Object.values(p.knownPremises||{}).map(n=>n.premise+' '+n.name+' · '+n.share+'% quoted '+n.price+'d · observed '+n.observedUnit+(n.wageLiability===undefined?'':' · firm wage claims '+n.wageLiability+'d'));
 return ['OWNED PREMISES',...owned,'UNMAPPED HISTORICAL ACCOUNTS',...unmapped,'ACQUIRED TITLE NOTICES',...learned,'OWN DECISIONS',...(p.premiseDecisions||[]).slice(-8).map(d=>d.unit+' '+d.kind+' '+d.outcome+' '+d.amount+'d')].join('\n');
}
