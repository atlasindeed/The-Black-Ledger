import assert from 'node:assert/strict';
import {load,save} from './save.mjs';
import {act,actIndustrialHiringOffer,actIndustrialApplication,advanceWorld,census} from './game.mjs';
import {localIndustrialOpportunity} from './industrial-application.mjs';
import {industrialOfferBudget,currentIndustrialHiringOffer} from './industrial-hiring-offer.mjs';
import {lawfulJobNotice} from './industry.mjs';
import {facilityWard} from './information.mjs';
import {forced,isOccupied,clockUnits} from './action-time.mjs';
import {employmentConflicts} from './employment.mjs';
import {contractedWage} from './wage-contract.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const s=load(process.argv[2]),money=census(s).money; s.ordinaryIndustrialApplications=true;s.ordinaryIndustrialWageOffers=true;
const candidates=s.industry.facilities.filter(f=>{const q=lawfulJobNotice(s,f),p=s.people[f.owner];return q&&p&&!p.dead&&!p.departed&&p.locationWard===facilityWard(f)&&p.rep&&industrialOfferBudget(s,f,q.rate+1)?.affordable;});
assert(candidates.length>0,'Need an actual local funded owner');
const f=candidates[0],owner=s.people[f.owner],rate=lawfulJobNotice(s,f).rate+1,original=s.playerId;
console.log(JSON.stringify({stage:'found actual',week:s.week,facility:f.id,owner:owner.id,ward:owner.locationWard,budget:industrialOfferBudget(s,f,rate)}));
s.playerId=owner.id;
for(let i=0;i<8&&(forced(owner)||isOccupied(owner,clockUnits(s)));i++)act(s,'sleep 8h');
assert.equal(owner.locationWard,facilityWard(f));const before=clockUnits(s);const o=act(s,'postindustrialwage '+f.id+' '+rate);assert.equal(o.status,'posted');assert.equal(clockUnits(s)-before,4);assert(currentIndustrialHiringOffer(s,f));
s.playerId=original;
const target=s.people.filter(p=>!forced({...p,schedule:p.schedule?{...p.schedule}:undefined})&&!isOccupied(p,clockUnits(s))).map(p=>({p,q:localIndustrialOpportunity(s,p)})).find(x=>x.q?.facility===f.id);
assert(target,'No currently willing local actor; do not fabricate');
const a=target.p,at=clockUnits(s),r=actIndustrialApplication(s,a,'lawfulapply '+f.id);assert.equal(r.status,'accepted');assert.equal(clockUnits(s)-at,4);assert.equal(a.industryJob,f.id);assert.equal(a.wardJob,undefined);
console.log(JSON.stringify({stage:'actual acceptance',actor:a.id,priorKnown:target.q,decision:r,offer:f.industrialHiringOffer,terms:f.wageContracts[a.id]}));
assert.equal(contractedWage(f,a.id,s.week+2,6),rate);assert.deepEqual(employmentConflicts(s),[]);assert.equal(census(s).money,money);
for(let i=0;i<3;i++){advanceWorld(s,1);assert.equal(census(s).money,money);console.log(JSON.stringify({stage:'settlement',week:s.week,worker:a.id,job:a.industryJob,oldWard:a.lastWardPay,newPay:a.lastLawfulPay,terms:f.wageContracts[a.id],actualFacilityCash:f.cash}));}
assert.equal(a.lastLawfulPay?.amount,rate);assert.equal(a.lastLawfulPay.facility,f.id);
const d=mkdtempSync(join(tmpdir(),'industrial-wage-'));try{const x=join(d,'s.save');save(s,x);const t=load(x);assert.deepEqual(t,s);advanceWorld(t,1);advanceWorld(s,1);assert.deepEqual(t,s);assert.equal(census(s).money,money);console.log('PASS actual paid wage and exact continuation');}finally{rmSync(d,{recursive:true,force:true});}
