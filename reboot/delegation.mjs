import {registeredOwnerId,registeredOwner} from './title-holder.mjs';
// Generic lawful enterprise governance. Named employees, explicit recurring
// spending limits and voluntary share listings use the same finite accounts.
import {pay} from './market.mjs';
import {coarseAttendance} from './mobility.mjs';
import {facilityWard} from './information.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const lawfulIndustries=new Set(['livestock','grain','dairy','poultry','roots']);
export function delegatedAsset(s,token){
 const [kind,id,...extra]=String(token||'').split(':');if(extra.length||!['firm','industry','route'].includes(kind)||!/^\d+$/.test(id||''))return null;
 const n=Number(id),asset=kind==='firm'?s.firms[n]:kind==='industry'?s.industry?.facilities[n]:s.transport?.routes[n];
 if(!asset||asset.closed||kind==='firm'&&(asset.illicit||asset.house)||kind==='industry'&&(!lawfulIndustries.has(asset.chain)||asset.outside))return null;
 const ward=kind==='firm'?s.wards.findIndex(w=>w.name===asset.ward):kind==='industry'?facilityWard(asset):asset.wards[0];
 return {kind,id:n,token:kind+':'+n,asset,ward};
}
function all(s){return [...s.firms.map(x=>'firm:'+x.id),...(s.industry?.facilities||[]).map(x=>'industry:'+x.id),...(s.transport?.routes||[]).map(x=>'route:'+x.id)].map(x=>delegatedAsset(s,x)).filter(Boolean);}
function employee(s,record,id){
 const p=s.people[id];return alive(p)&&p.age>=18&&(record.kind==='firm'?p.job===record.id:record.kind==='industry'?p.industryJob===record.id&&record.asset.workers.includes(id):p.transitJob===record.id&&record.asset.workers.includes(id));
}
function validAuthority(s,r,m){return !!m&&alive(registeredOwner(s,r.asset))&&m.owner===registeredOwnerId(r.asset)&&employee(s,r,m.manager);}
function present(s,r,p){if(!employee(s,r,p.id)||p.sick)return false;if(!s.clock)return true;return p.rep?(p.schedule?.work?.[r.kind==='firm'?r.id:r.kind==='industry'?'industry:'+r.id:'transit:'+r.id]||0)>0:coarseAttendance(s,p,r.ward)>0;}
function staffCount(s,r){return r.kind==='firm'?s.people.filter(p=>employee(s,r,p.id)).length:r.asset.workers.length;}
function reserve(s,r){return r.kind==='firm'?2*((r.asset.rent||0)+staffCount(s,r)*(r.asset.rate||0)):r.kind==='industry'?2*staffCount(s,r)*6+24:2*staffCount(s,r)*6;}
function recordEvent(s,kind,actors,data){s.events.push([s.week,kind==='mandate'?'Named management authority recorded':kind==='delegated capital'?'Manager used approved working capital':'Voluntary share listing settled',{kind,actors,...data}]);}
export function authorize(s,p,token,manager,limit){
 const r=delegatedAsset(s,token);if(!r||registeredOwnerId(r.asset)!==p.id||!alive(p)||p.age<18)throw Error('Need a controlled lawful enterprise');
 if(!Number.isSafeInteger(limit)||limit<0)throw Error('Choose a nonnegative weekly limit');
 if(!limit){delete r.asset.authority;return;}
 if(manager===p.id||!employee(s,r,manager))throw Error('Choose an actual named adult employee');
 r.asset.authority={owner:p.id,manager,limit,created:s.week,lastWeek:null,total:0,last:null};
 recordEvent(s,'mandate',[p.id,manager],{asset:r.token,limit});
}
export function delegationWeek(s){
 if(!s.clock)return;
 const assigned=new Set();
 for(const r of all(s)){
  const a=r.asset,owner=registeredOwner(s,a),m=a.authority;
  if(m&&!validAuthority(s,r,m)){delete a.authority;continue;}
  if(!m&&alive(owner)&&owner.id!==s.playerId&&s.week%4===0&&a.cash<reserve(s,r)&&owner.cash>=48&&!assigned.has(owner.id)){
   const q=s.people.find(p=>p.id!==owner.id&&present(s,r,p));if(q){authorize(s,owner,r.token,q.id,Math.min(48,owner.cash-24));assigned.add(owner.id);}
  }
  const authority=a.authority;if(!authority||authority.lastWeek===s.week)continue;
  const manager=s.people[authority.manager];if(!alive(owner)||!present(s,r,manager))continue;
  authority.lastWeek=s.week;
  const target=reserve(s,r),amount=Math.min(authority.limit,Math.max(0,target-a.cash),Math.max(0,owner.cash-8));
  if(amount){pay(owner,a,amount,'authorized working capital');authority.total+=amount;recordEvent(s,'delegated capital',[owner.id,manager.id],{asset:r.token,amount});}
  authority.last={week:s.week,amount,target,closing:a.cash};
 }
 if(s.week%4===0){
  // Public secondary listings are voluntary. An NPC may use the same market
  // as the player, at most one decision per four-week review period.
  for(const r of all(s)){
   if(r.kind==='firm')continue; // legacy firm equity still uses the existing detailed-owner estate contract
   const a=r.asset;
   for(const [id,share] of Object.entries(a.shares||{})){
    const seller=s.people[id];if(!alive(seller)||seller.id===s.playerId||seller.sick||assigned.has(seller.id)||seller.cash>=40||share<25||!accessible(seller,r))continue;
    if(a.shareListings?.[id]?.expires>s.week)continue;
    if(a.offered>=share&&(r.kind==='industry'&&a.owner===seller.id||r.kind==='route'&&a.offerSeller===id))continue;
    listShare(s,seller,r.token,Math.max(40,Math.ceil((a.cash+120)/4)));assigned.add(seller.id);
   }
   for(const listing of Object.values(a.shareListings||{})){
    if(listing.expires<=s.week||!alive(s.people[listing.seller])||(a.shares[listing.seller]||0)<25)continue;
    const buyer=s.people.filter(p=>alive(p)&&p.id!==s.playerId&&p.id!==listing.seller&&!p.sick&&!assigned.has(p.id)&&p.age>=18&&p.cash>=listing.price+40&&accessible(p,r)).sort((p,q)=>(q.traits?.greed??.4)-(p.traits?.greed??.4)||p.id-q.id)[0];
    if(buyer){takeListedShare(s,buyer,r.token,listing.seller);assigned.add(buyer.id);break;}
   }
  }
 }
}
export function mandateView(s,p){
 const owned=all(s).filter(r=>registeredOwnerId(r.asset)===p.id);
 return ['MANAGEMENT AUTHORITY · actual employees and weekly limits',...owned.map(r=>{const a=r.asset,m=validAuthority(s,r,a.authority)?a.authority:null;return r.token+' '+a.name+' · cash '+a.cash+'d · '+(m?s.people[m.manager]?.name+' limit '+m.limit+'d/week; last '+(m.last?.amount??'pending')+'d':'direct management');}),...(owned.length?[]:['No controlled lawful assets.'])].join('\n');
}
function accessible(p,r){return alive(p)&&(p.locationWard===0||p.locationWard===r.ward||!p.rep&&(p.homeWard===0||p.homeWard===r.ward||p.lastCommute?.days>0&&p.lastCommute.work===r.ward));}
export function listShare(s,p,token,price){
 const r=delegatedAsset(s,token);if(!r||r.kind==='firm'||!alive(p)||p.age<18||!(r.asset.shares?.[p.id]>=25)||!accessible(p,r))throw Error('Need an owned quarter share and access to a public listing site');
 if(!Number.isSafeInteger(price)||price<=0)throw Error('Choose a positive listed price');
 if(r.asset.offered>=r.asset.shares[p.id]&&(r.kind==='industry'&&r.asset.owner===p.id||r.kind==='route'&&r.asset.offerSeller===String(p.id)))throw Error('That holding is already publicly offered');
 r.asset.shareListings??={};r.asset.shareListings[p.id]={seller:p.id,price,listed:s.week,expires:s.week+13};return r.asset.shareListings[p.id];
}
export function takeListedShare(s,p,token,seller){
 const r=delegatedAsset(s,token),listing=r?.asset.shareListings?.[seller],q=s.people[seller];
 if(!r||r.kind==='firm'||!listing||!alive(p)||!alive(q)||p.id===seller||p.age<18||listing.expires<=s.week||!accessible(p,r)||r.asset.shares[seller]<25||p.cash<listing.price)throw Error('No affordable valid share listed by that owner');
 pay(p,q,listing.price,'listed title sale');r.asset.shares[seller]-=25;r.asset.shares[p.id]=(r.asset.shares[p.id]||0)+25;delete r.asset.shareListings[seller];if(r.asset.shares[p.id]>50)r.asset.owner=p.id;
 recordEvent(s,'listed share sale',[seller,p.id],{asset:r.token,amount:listing.price});return listing.price;
}
export function listingView(s,p){
 const rows=[];for(const r of all(s).filter(r=>accessible(p,r)))for(const listing of Object.values(r.asset.shareListings||{}))if(listing.expires>s.week&&alive(s.people[listing.seller])&&r.asset.shares[listing.seller]>=25)rows.push(r.token+' '+r.asset.name+' · seller ['+listing.seller+'] '+s.people[listing.seller].name+' · 25% for '+listing.price+'d');
 return ['VOLUNTARY SHARE LISTINGS',...rows,...(rows.length?[]:['No accessible current listings.'])].join('\n');
}
