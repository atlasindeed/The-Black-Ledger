import {controllingOwnerId} from './title-holder.mjs';
import {occupiesCommercialSite} from './property-sites.mjs';
// Interpret only an already recorded fictional enterprise ledger reference.
// No party is selected, substituted, or made eligible by this check.
export const recordedEnterpriseMarkets=new Set(['fraud','extortion','protection racket']);
const alive=p=>!!p&&!p.dead&&!p.departed;
function currentTitle(s,b){
 if(!b||b.closed||b.corporateCustody||!Number.isSafeInteger(b.id)||s.firms[b.id]!==b||!occupiesCommercialSite(s,b))return null;
 const owner=s.people[b.owner],controller=s.people[controllingOwnerId(s,'firm',b)];
 if(!alive(owner)||!alive(controller)||!(b.shares?.[owner.id]>0)||b.corporate&&!s.orgs[b.org]?.active)return null;
 return {owner,controller};
}
export function recordedEnterpriseParty(s,b){
 const denied=status=>({party:null,status});
 if(!recordedEnterpriseMarkets.has(b?.market))return denied('not an enterprise obligation');
 const own=currentTitle(s,b);if(!own)return denied('inactive enterprise title');
 if(!Number.isSafeInteger(b.client))return denied('missing recorded party');
 const party=s.firms[b.client],other=currentTitle(s,party);
 if(!other)return denied('inactive or stale party');
 if(party===b||own.owner.id===other.owner.id||own.controller.id===other.controller.id||(b.org!=null&&b.org===party.org))return denied('conflicting ledger parties');
 const event=(s.events||[]).findLast(e=>e[2]?.kind==='assignment'&&e[2].firm===b.id);
 const facts=event?.[2];
 if(!facts||facts.target!==party.id||facts.actors?.[1]!==other.owner.id||event[0]>s.week)return denied('missing or stale assignment record');
 const author=s.people[facts.actors?.[0]],authorized=alive(author)&&(author.id===own.controller.id||b.org!=null&&s.orgs[b.org]?.active&&s.orgs[b.org].leader===author.id);
 if(!authorized)return denied('assignment authority no longer current');
 return {party,status:'recorded party verified'};
}
