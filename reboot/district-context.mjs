// General observed district context: read-only actor knowledge, never hidden holdings.
import {known,venueFor} from './social.mjs';
import {calendar,clockUnits,forced,isOccupied} from './action-time.mjs';
import {actionUnits} from './action-time.mjs';
import {Rng} from './vendor/rng.mjs';
const types=new Set(['bakery','textile mill','railway','school']);
const check=(ok,message)=>{if(!ok)throw Error(message);};
const adult=p=>p&&!p.dead&&!p.departed&&p.age>=18&&!!p.rep&&!p.sick&&!forced(p);
const safeSign=x=>({site:x.site,name:x.name,type:x.type,ward:x.ward,open:x.open,observedWeek:x.observedWeek,observedUnit:x.observedUnit});
const responses=[
 {response:'interest',words:'I welcome this ordinary local service.'},
 {response:'neutral',words:'I have no particular view on this local service.'},
 {response:'disengagement',words:'I would rather not discuss this.'}
];
// Only actual acquired information is discussed, never the private live site,
// a resident's hidden affiliation, or an imagined neighborhood consensus.
export function runDistrictConversation(s,p,line,advance){
 const [cmd,personArg,siteArg,extra]=line.trim().split(/\s+/),q=s.people[Number(personArg)],site=Number(siteArg),now=clockUnits(s);
 check(cmd==='discussdistrict'&&personArg!=null&&siteArg!=null&&extra==null&&Number.isSafeInteger(Number(personArg))&&Number.isSafeInteger(site)&&site>=0,'Choose a known present adult and recorded public sign');
 check(s.people[p?.id]===p&&adult(p)&&adult(q)&&p.id!==q.id&&!isOccupied(p,now)&&!isOccupied(q,now)&&p.locationWard===q.locationWard&&known(p,q)&&known(q,p)&&venueFor(s,q)!=null,'Discuss ordinary local services with an introduced, present and available adult');
 const seen=p.knownSigns?.[site];
 check(seen?.site===site&&seen.ward===p.locationWard&&types.has(seen.type)&&typeof seen.open==='boolean'&&Number.isFinite(seen.observedUnit)&&seen.observedUnit<=now,'Choose an actually observed ordinary public sign in this ward');
 check(!p.localServiceConversations?.some(x=>x.speaker===q.id&&x.sign.site===site&&Math.floor(x.unit/96)===Math.floor(now/96)),'You already discussed that observed sign with this contact today');
 const sign=safeSign(seen),ward=p.locationWard,speakerName=q.name;
 advance(p,{action:'meet',people:[q.id]},actionUnits('meet'));
 check(clockUnits(s)===now+actionUnits('meet')&&adult(p)&&adult(q)&&p.locationWard===ward&&q.locationWard===ward,'The ordinary conversation was interrupted');
 // A standalone game-only opinion from the recipient; no score, privilege,
 // relationship transfer, pressure or cash. The speaker does not attest to
 // the actual current site, only responds to the worker's dated observation.
 const rng=new Rng((q.personalitySeed??q.id)^Math.imul(p.id+1,0x9e3779b1)^Math.imul(calendar(s).day+103,0x85ebca6b)^Math.imul(site+1,0x27d4eb2d));
 const response=responses[Math.min(2,Math.floor(rng.next()*3))];
 const record={speaker:q.id,speakerName,ward,unit:clockUnits(s),sign,...response};
 p.localServiceConversations??=[];p.localServiceConversations.push(record);
 return record;
}
export function districtContext(s,p,ward=p.locationWard??p.homeWard){
 if(s.people[p.id]!==p)throw Error('Choose an actual ledger actor');
 if(!Number.isInteger(ward)||!s.wards[ward])throw Error('Choose a district');
 const records=Object.values(p.knownSigns??{}).filter(r=>r.ward===ward&&types.has(r.type)&&typeof r.open==='boolean');
 const counts={};
 for(const r of records){const c=counts[r.type]??={observedOpen:0,observedClosed:0};c[r.open?'observedOpen':'observedClosed']++;}
 const dates=records.map(r=>r.observedWeek).filter(Number.isFinite);
 const announcements=s.events.slice(-25).filter(([,raw,f])=>f?.kind==='proclamation'&&raw==='Council proclaimed temporary local business recovery support').map(([week,,f])=>({week,label:'Council proclaimed temporary local business recovery support',until:f.until}));
 const own=s.orgs?.[p.house];
 const individualConversations=(p.localServiceConversations??[]).filter(x=>x.ward===ward).map(x=>({speaker:x.speaker,speakerName:x.speakerName,ward:x.ward,unit:x.unit,sign:safeSign(x.sign),response:x.response,words:x.words}));
 return {ward:{id:ward,name:s.wards[ward].name},
 signs:{status:records.length?'last observations':'unknown',counts,oldestWeek:dates.length?Math.min(...dates):null,newestWeek:dates.length?Math.max(...dates):null},
 affiliation:{own:own?.active?own.name:null,district:'unknown',contestedInterest:'unknown'},
 community:{response:'unknown',reason:'No acquired district-level response record.'},
 ...(individualConversations.length?{individualConversations}:{}),
 announcements:{scope:'citywide recent bulletin',items:announcements}};
}
export function districtContextView(s,p,ward=p.locationWard??p.homeWard){
 const x=districtContext(s,p,ward), counts=Object.entries(x.signs.counts);
 return ['DISTRICT CONTEXT · '+x.ward.name,'Public signs: '+x.signs.status,...counts.map(([kind,c])=>kind+' · '+c.observedOpen+' observed open, '+c.observedClosed+' observed closed'),
 ...(counts.length?['Observations week '+x.signs.oldestWeek+'–'+x.signs.newestWeek]:[]),
 'Own affiliation: '+(x.affiliation.own??'none recorded'),
 'District affiliations and contested interests: unknown',
 'Community response: unknown — no acquired district response record',
 ...(x.individualConversations??[]).map(y=>y.speakerName+' said at unit '+y.unit+' about '+y.sign.name+' (last seen '+(y.sign.open?'open':'closed')+' at unit '+y.sign.observedUnit+'): '+y.words+' Individual opinion, not district consensus.'),
 ...x.announcements.items.map(y=>'Citywide bulletin: '+y.label+' (week '+y.week+', until '+y.until+')')].join('\n');
}
