import test from 'node:test';import assert from 'node:assert/strict';
import {stockFixture} from './outlet-payroll-fixture.mjs';
import {outletPayrollInvestmentReview,outletPayrollQuote} from './industry.mjs';
import {census} from './game.mjs';import {pay} from './market.mjs';
import {disposition} from './disposition.mjs';

test('stock-backed payroll appraisal uses real earlier sales and paid dispatch evidence, not a greed threshold or an unfunded promise', {timeout:180000},()=>{
 const {s,p,f,run,money}=stockFixture();
 run('fundstall '+f.id);run('next');
 assert.ok(f.outlet.sold>0&&f.outlet.lastWork.wage>0,'real paid trade before the subsequent controlled expense');
 for(let i=0;i<6&&!f.outlet.inTransit.length;i++)run('next');
 assert.ok(f.outlet.inTransit.length,'another real funded wholesale delivery');
 if(f.cash>5)pay(f,s.town,f.cash-5,'controlled second operating expense');
 run('next');
 while(p.locationWard!==f.ward)run('walk '+f.ward);
 for(let i=0;i<6&&p.cash<14;i++)run('work 10');
 run('sleep 8h');while(p.locationWard!==f.ward)run('walk '+f.ward);
 assert.equal(f.cash,5);assert.ok(Object.values(f.stock).some(n=>n>0));assert.ok(outletPayrollQuote(s,p,f).eligible,JSON.stringify({quote:outletPayrollQuote(s,p,f),week:s.week,owner:p.cash,location:p.locationWard,stock:f.stock,sick:p.sick,closed:f.closed}));
 assert.equal(outletPayrollInvestmentReview(s,p,f),null);
 s.ordinaryOutletPortfolioReview=true;assert.equal(outletPayrollInvestmentReview(s,p,f),null);s.ordinaryOutletPayrollReview=true;
 // Controlled preference boundary: this sole owner is not especially greedy,
 // but a small stock-backed reserve can fit their own actual cash.
 const d=disposition(p);p.traits={...d.traits,greed:.1,pride:.5};p.tastes={...d.tastes,savings:.1};p.virtue=null;
 const before=structuredClone(s),review=outletPayrollInvestmentReview(s,p,f);
 assert.deepEqual(s,before);assert.ok(review?.invest,JSON.stringify(review));assert.equal(review.offer.capital,1);assert.ok(review.projectedSurplus>0);
 const compare=fn=>{const copy=structuredClone(s),owner=copy.people[p.id],outlet=copy.industry.facilities[f.id];fn(copy,owner,outlet);return outletPayrollInvestmentReview(copy,owner,outlet);};
 assert.equal(compare((q,o,x)=>x.outlet.sold=0),null);
 assert.equal(compare((q,o,x)=>x.outlet.lastWork.week=q.week-7),null);
 assert.equal(compare((q,o,x)=>q.wards[x.ward].production.last.week=q.week-3),null);
 assert.equal(compare((q,o,x)=>q.wards[x.ward].production.last.regionalNamed=2)?.invest,false);
 assert.equal(compare((q,o,x)=>{o.cash=1})?.invest,false);
 assert.equal(census(s).money,money);
});
