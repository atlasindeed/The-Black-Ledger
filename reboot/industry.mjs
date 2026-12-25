import {WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {coarseAttendance} from './mobility.mjs';
// Representative fictional industries. Units are invented gameplay lots; conversion
// is an abstract change of inventory category, never a real manufacturing method.
import { pay,trade } from './market.mjs';
import { postedQuote, knowsOffer, facilityWard } from './information.mjs';
import { Rng } from './vendor/rng.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const capable=p=>alive(p)&&p.age>=18&&p.age<65&&!p.sick&&p.job==null;
const templates=[
  {id:'apothecary',raw:'imported apothecary lot',goods:['opium','laudanum'],main:'opium',limit:80,names:['Overseas Merchants','Harbour Freight Office','Blackwater Apothecary Works'],roles:['regional supplier','freight clerk','processing worker'],workers:[3,3,6],outside:true},
  {id:'livestock',raw:'cattle lots',goods:['meat','leather'],main:'meat',limit:40,names:['Northfields Stock Farm','Market Ward Carriers','Cobb Provisions Works'],roles:['farm worker','cartage worker','processing worker'],workers:[5,3,5],outside:false},
  {id:'grain',raw:'harvest lots',goods:['grain','corn'],main:'grain',limit:32,names:['Riverbend Arable Farm','Hargreaves Cartage','Guild Grain Mill'],roles:['field hand','cartage worker','miller'],workers:[5,3,5],outside:false,localRetail:true,seasonal:true},
  {id:'dairy',raw:'raw milk lots',goods:['milk','cheese'],main:'milk',limit:32,names:['Meadowbrook Dairy Farm','Dairy Cart Company','Market Dairy Works'],roles:['dairy hand','cartage worker','dairy worker'],workers:[5,3,5],outside:false,localRetail:true,perishable:true},
  {id:'poultry',raw:'poultry produce lots',goods:['eggs','chickens'],main:'eggs',limit:32,names:['Moorland Poultry Farm','Southbank Market Carts','Holt Poultry Market'],roles:['poultry hand','cartage worker','market worker'],workers:[5,3,5],outside:false,localRetail:true},
  {id:'roots',raw:'root crop harvest lots',goods:['potatoes','turnips'],main:'potatoes',limit:32,names:['Willowbank Market Gardens','Garden District Cartage','Westward Greengrocery'],roles:['garden hand','cartage worker','produce sorter'],workers:[5,3,5],outside:false,localRetail:true,seasonal:true}
];
const workerOk=(s,p,id)=>!!p&&(capable(p)||(s.industry.facilities[id].outside&&p.departed===-1&&p.age<65))&&p.industryJob===id;
function staffing(s,f,preferred=[]){
  f.workers=f.workers.filter(id=>workerOk(s,s.people[id],f.id));
  if(f.workers.length>=f.capacityWorkers)return;
  const owned=new Set(s.firms.map(b=>b.owner));
  const selected=new Set(f.workers);const pool=s.people.filter(p=>(f.outside?p.departed===-1&&p.age<65:capable(p))&&p.id!==s.playerId&&p.id!==f.owner&&p.industryJob==null&&!p.civicJob&&p.transitJob==null&&!p.rep&&p.id>=66&&!owned.has(p.id));
  const rng=new Rng((s.seed^Math.imul(f.id+1,0x9e3779b1))>>>0);
  const candidates=[...pool.filter(p=>preferred.includes(p.id)),...rng.shuffle(pool.filter(p=>!preferred.includes(p.id)))];
  for(const p of candidates){if(f.workers.length>=f.capacityWorkers)break;if(selected.has(p.id))continue;delete p.wardJob;p.industryJob=f.id;f.workers.push(p.id);selected.add(p.id);}
}
export function initIndustry(s){
  if(s.industry)return s;
  s.industry={facilities:[],chains:[],journal:[],totals:{}};
  const ownerPool=s.people.filter(p=>alive(p)&&p.id>=66&&p.age>=35&&p.age<65&&!p.rep);
  let oi=0;
  for(const t of templates){
    const chain={id:t.id,raw:t.raw,goods:t.goods,main:t.main,limit:t.limit,sourceOutside:t.outside,localRetail:!!t.localRetail,seasonal:!!t.seasonal,perishable:!!t.perishable,facilities:[],created:0,converted:0,delivered:0,byGood:{},wages:0,consumed:{},transfers:0};
    s.industry.chains.push(chain);
    for(let stage=0;stage<3;stage++){
      const outside=t.outside&&stage===0;const p=outside?s.people.find(p=>p.departed===-1):ownerPool[oi++];const f={id:s.industry.facilities.length,chain:t.id,stage,name:t.names[stage],role:t.roles[stage],outside,owner:p.id,shares:{[p.id]:100},workers:[],capacityWorkers:t.workers[stage],offered:25,capacity:t.seasonal&&stage===0?1200:120,cash:0,stock:{},weekly:[],closed:false};
      s.industry.facilities.push(f);chain.facilities.push(f.id);
      // Finite capitalization comes from existing accounts, not new money.
      pay(t.outside?s.region:s.wards[6],f,t.seasonal&&stage===0?1000:240,'industrial capital');
    }
  }
  // A stable opening family may all take one trade; other positions cross household lines.
  for(const f of s.industry.facilities){
    if(f.stage===0&&f.chain==='livestock')staffing(s,f,[76,77,78,79,80,81]);
    else if(f.stage===2&&f.chain==='apothecary')staffing(s,f,[92,93,94,95,96,97]);
    else staffing(s,f);
  }
  // Opening imported/harvested lots are existing inventory from pregame history.
  for(const c of s.industry.chains){const transport=s.industry.facilities[c.facilities[1]];transport.stock[c.raw]=c.limit;c.opening=c.limit;if(c.seasonal){const source=s.industry.facilities[c.facilities[0]];source.stock[c.raw]=600;c.opening+=600;}}
  return s;
}
function receipt(s,chain,kind,from,to,item,qty,amount,actors=[]){
  if(!qty)return;
  const row={week:s.week,chain:chain.id,kind,from,to,item,qty,amount,actors};
  s.industry.journal.push(row);if(s.industry.journal.length>1000)s.industry.journal.shift();chain.transfers++;
}
function wage(s,f,c){
  staffing(s,f);
  const paid=[],rate=c.localRetail?6:2;let effort=0;for(const id of f.workers){const p=s.people[id];if(!workerOk(s,p,f.id))continue;const fraction=f.outside||!s.clock?1:p.rep?Math.min(1,(p.schedule?.work?.['industry:'+f.id]||0)/(WORK_DAYS_PER_WEEK*2)):coarseAttendance(s,p);const wage=Math.floor(rate*fraction);if(wage&&f.cash>=wage){pay(f,p,wage,'industrial payroll');paid.push(id);c.wages+=wage;effort+=fraction;}}
  f.weekly=paid;f.weeklyEffort=effort;return effort;
}
function move(s,c,from,to,item,wanted,kind){
  const price=from.stage===0?1:from.stage===1?2:4; // fictional game-accounting margins
  const qty=trade(from,to,item,price,Math.max(0,wanted));
  receipt(s,c,kind,from.name||'regional exchange',to.name||'regional exchange',item,qty,qty*price,[from.owner,to.owner].filter(x=>x!=null));
  return qty;
}
export function industryWeek(s){
  const d=s.industry;if(!d)return;
  for(const c of d.chains){
    const [source,carrier,processor]=c.facilities.map(id=>d.facilities[id]);
    const sc=wage(s,source,c),cc=wage(s,carrier,c),pc=wage(s,processor,c);
    const desired=Math.max(0,Math.min(c.limit-((c.localRetail?processor:s.region).stock[c.main]||0),25));
    // The preexisting carrier inventory is delivered; newly sourced lots wait for the next weekly settlement.
    move(s,c,carrier,processor,c.raw,Math.min(Math.floor(pc*8),carrier.stock[c.raw]||0),'delivered');
    const raw=processor.stock[c.raw]||0;
    const n=Math.min(raw,Math.floor(pc*8),desired);
    if(n){
      processor.stock[c.raw]-=n;processor.stock[c.main]=(processor.stock[c.main]||0)+n;c.converted+=n;c.byGood[c.main]=(c.byGood[c.main]||0)+n;
      receipt(s,c,'abstract conversion',processor.name,processor.name,c.main,n,0,processor.weekly);
    }
    // Additional products are game inventory categories, not manufacturing recipes.
    const secondary=c.goods[1],extra=Math.min(processor.stock[c.raw]||0,Math.max(0,Math.floor(pc*8)-n),Math.max(0,5-((c.localRetail?processor:s.region).stock[secondary]||0)));
    if(extra){processor.stock[c.raw]-=extra;processor.stock[secondary]=(processor.stock[secondary]||0)+extra;c.converted+=extra;c.byGood[secondary]=(c.byGood[secondary]||0)+extra;receipt(s,c,'abstract conversion',processor.name,processor.name,secondary,extra,0,processor.weekly);}
    if(c.localRetail){
      // Named local buyers pay the actual producer. A bakery is an industrial
      // customer; households purchase only from available physical inventory.
      if(c.id==='grain'){
        const bakery=s.firms.find(b=>b.market==='bread'&&!b.closed);
        if(bakery){const qty=move(s,c,processor,bakery,'grain',Math.min(processor.stock.grain||0,Math.max(0,12-(bakery.stock.grain||0))),'local business supply');c.delivered+=qty;}
      }
      const customers=s.people.filter(p=>alive(p)&&p.age>=18&&!p.rep&&p.cash>=16&&(p.id+s.week)%7===0).sort((a,b)=>a.id-b.id);
      for(const p of customers){
        const good=(c.id==='grain'?['corn','grain']:p.id%2?[...c.goods].reverse():c.goods).find(g=>(processor.stock[g]||0)>0);
        if(!good)break;
        pay(p,processor,4,'household provisions');processor.stock[good]--;c.delivered++;c.consumed[good]=(c.consumed[good]||0)+1;
        receipt(s,c,'household consumption',processor.name,p.name,good,1,4,[processor.owner,p.id]);
      }
      // Milk is perishable; track spoiled lots as material departures rather than
      // silently deleting them. Cheese remains available for later purchasers.
      if(c.perishable&&(processor.stock.milk||0)>0){const spoiled=processor.stock.milk;processor.stock.milk=0;c.spoiled=(c.spoiled||0)+spoiled;receipt(s,c,'spoilage',processor.name,processor.name,'milk',spoiled,0);}
    }else for(const good of c.goods){const q=move(s,c,processor,s.region,good,processor.stock[good]||0,'exchange sale');c.delivered+=q;}
    const harvestWeek=s.week%52;const yieldPerWorker=c.seasonal?(harvestWeek>=28&&harvestWeek<=43?24:0):12;
    const made=Math.min(Math.floor(sc*yieldPerWorker),Math.max(0,source.capacity-Object.values(source.stock).reduce((a,b)=>a+b,0)));
    if(made){source.stock[c.raw]=(source.stock[c.raw]||0)+made;c.created+=made;receipt(s,c,c.sourceOutside?'external sourced lots':'farm output',source.name,source.name,c.raw,made,0,source.weekly);}
    move(s,c,source,carrier,c.raw,Math.min(Math.floor(cc*12),source.stock[c.raw]||0),'transport departure');
    // Actual household purchases from the conventional exchange, with named payers.
    if(c.id==='livestock'){
      const customers=s.people.filter(p=>alive(p)&&p.age>=18&&!p.rep&&p.cash>=3&&p.id%13===s.week%13);
      for(const p of customers){if(!(s.region.stock.meat>0))break;pay(p,s.region,3);s.region.stock.meat--;c.consumed.meat=(c.consumed.meat||0)+1;receipt(s,c,'household consumption','regional exchange',p.name,'meat',1,3,[p.id]);}
    }else if(!c.localRetail){
      const clients=s.people.filter(p=>alive(p)&&p.age>=18&&!p.rep&&p.cash>=3&&p.id%29===s.week%29);
      for(const p of clients.slice(0,2)){if(!(s.region.stock.laudanum>0))break;pay(p,s.region,3);s.region.stock.laudanum--;c.consumed.laudanum=(c.consumed.laudanum||0)+1;receipt(s,c,'fictional apothecary purchase','regional exchange',p.name,'laudanum',1,3,[p.id]);}
    }
  }
  for(const f of d.facilities)dividend(s,f);
}
export function exchangeShipment(s,item,buyer,qty,amount,kind='business purchase'){
  const c=s.industry?.chains.find(c=>c.goods.includes(item));if(!c||!qty)return;
  receipt(s,c,kind,'regional exchange',buyer.name||s.people[buyer.owner]?.name||'player inventory',item,qty,amount,[buyer.owner??buyer.id].filter(x=>x!=null));
}
export function settleNamedRetail(s,item,seller,qty,price,account=seller,channel='venue'){
  const c=s.industry?.chains.find(c=>c.goods.includes(item));if(!c)return pay(s.town,account,qty*price,'sales');
  const candidates=s.people.filter(p=>alive(p)&&p.age>=18&&!p.rep&&p.cash>=price&&p.id!==seller.id);
  const rng=new Rng((s.seed^s.week^Math.imul((seller.owner??seller.id??0)+1,76541))>>>0);
  let sold=0;
  for(const p of rng.shuffle(candidates)){if(sold>=qty)break;pay(p,account,price,'sales');sold++;receipt(s,c,channel,seller.name,p.name,item,1,price,[seller.owner??seller.id,p.id].filter(x=>x!=null));}
  const remainder=qty-sold;if(remainder){pay(s.town,account,remainder*price,'sales');receipt(s,c,'aggregate '+channel,seller.name,'city aggregate market',item,remainder,remainder*price,[seller.owner??seller.id].filter(x=>x!=null));}
  c.consumed[item]=(c.consumed[item]||0)+qty;return qty*price;
}
export function industryQuote(f){return postedQuote(f);}
export function investIndustry(s,p,f){
  if(!f||f.closed||p.age<18||p.dead||p.id===f.owner||!(f.offered>=25)||!(f.shares[f.owner]>=25))throw Error('No valid public share offering');
  const price=industryQuote(f),foreign=p.departed===-1&&!f.outside,levy=foreign&&s.government?.policy?Math.ceil(price*(s.government.policy.foreignEntryTax||0)):0;
  if(p.cash<price+levy)throw Error('Insufficient funds for share subscription and any applicable levy');
  pay(p,f,price,'share capital');if(levy){pay(p,s.government,levy);s.government.taxes+=levy;s.government.foreignTaxes=(s.government.foreignTaxes||0)+levy;}
  f.shares[f.owner]-=25;f.shares[p.id]=(f.shares[p.id]||0)+25;f.offered-=25;
  if(f.shares[p.id]>50)f.owner=p.id;
  return {price,levy};
}
function dividend(s,f){
  const receipts=Object.entries(f.pending?.received||{}).filter(([k])=>!k.includes('capital')).reduce((n,[,v])=>n+v,0);
  const spent=Object.values(f.pending?.spent||{}).reduce((n,v)=>n+v,0);
  const surplus=receipts-spent;
  f.retainedEarnings=Math.max(0,(f.retainedEarnings||0)+surplus);
  const ordinary=Math.max(0,surplus)*.5,prior=Math.max(0,f.retainedEarnings-Math.max(0,surplus));
  const pool=Math.min(Math.floor(ordinary+(s.week%13===0?prior*.5:0)),f.retainedEarnings,Math.max(0,f.cash-300));
  let distributed=0;for(const [id,share] of Object.entries(f.shares)){const p=s.people[id],amount=Math.floor(pool*share/100);if(p&&amount){pay(f,p,amount,'dividend');distributed+=amount;}}
  f.retainedEarnings-=distributed;
}
export function releaseIndustryJob(s,p){if(p.industryJob==null)return;const f=s.industry?.facilities[p.industryJob];if(f)f.workers=f.workers.filter(id=>id!==p.id);delete p.industryJob;}
export function industrySuccession(s,p,heir){
  releaseIndustryJob(s,p);
  for(const f of s.industry?.facilities||[]){if(f.shares[p.id]!=null){const q=heir||s.people.find(x=>alive(x)&&x.age>=18&&x.id!==p.id);if(q){f.shares[q.id]=(f.shares[q.id]||0)+f.shares[p.id];delete f.shares[p.id];if(f.owner===p.id)f.owner=q.id;}}}
}
export function industryView(s,id,viewer=null){
  const d=s.industry;if(!d)return 'No industrial records yet';
  const selected=id==null?d.facilities:d.facilities.filter(f=>String(f.id)===id||f.chain===id);
  if(!selected.length)throw Error('Choose an industry or facility ID');
  if(viewer)return selected.filter(f=>!f.outside).map(f=>{if(!(f.shares[viewer.id]>0)&&!knowsOffer(viewer,f.id))return '['+f.id+'] '+f.name+' · district '+facilityWard(f)+' · consult public notices';if(!(f.shares[viewer.id]>0)){const e=viewer.knownOffers[f.id];return '['+f.id+'] '+f.name+' · last public quote '+e.quote+'d (week '+e.observedWeek+')';}return '['+f.id+'] '+f.name+' · proprietor '+s.people[f.owner]?.name+' · '+f.cash+'d · '+f.workers.map(i=>s.people[i]?.name+' ('+f.role+')').join(', ')+' · inventory '+JSON.stringify(f.stock);}).join('\n');
  return selected.map(f=>'['+f.id+'] '+f.name+' · proprietor '+s.people[f.owner]?.name+' · '+f.cash+'d · '+f.workers.map(i=>s.people[i]?.name+' ('+f.role+')').join(', ')+' · inventory '+JSON.stringify(f.stock)+' · '+(f.offered>=25?'25% offering '+industryQuote(f)+'d':'no public offering')).join('\n');
}
