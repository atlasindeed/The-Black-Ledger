import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {settleLocalBusinessInput} from './industry.mjs';import {employmentConflicts} from './employment.mjs';import {save,load} from './save.mjs';import {pay} from './market.mjs';import {compileIndustryCatalog} from './industry-definitions.mjs';
const d=JSON.parse(readFileSync(new URL('./industry-local-coal-example.json',import.meta.url),'utf8'));
function start(){const s=startCampaign(1851,{fullWorld:true,extraIndustries:[d]}),c=s.industry.chains.find(c=>c.id===d.id),f=s.industry.facilities[c.facilities.at(-1)],b=s.firms[10];return{s,c,f,b,money:census(s).money};}
function conservation(s,c,money){const f=c.facilities.map(id=>s.industry.facilities[id]);assert.equal(census(s).money,money);assert.equal(c.opening+c.created,c.converted+f.reduce((n,q)=>n+(q.stock[c.raw]||0),0));assert.equal(c.converted,c.delivered+f.reduce((n,q)=>n+c.goods.reduce((v,g)=>v+(q.stock[g]||0),0),0));assert.deepEqual(employmentConflicts(s),[]);}
test('optional authored named coal works sells actual retained stock to ordinary local railway in the existing paid order; exact replay',()=>{
 const {s,c,f,b,money}=start();assert.deepEqual(s,start().s);assert.equal(money,census(startCampaign(1851,{fullWorld:true})).money);
 assert.equal(c.businessInput.item,'coal');assert.equal(c.localRetail,false);assert.ok(c.facilities.every(id=>s.industry.facilities[id].workers.length>0&&s.industry.facilities[id].workers.every(n=>s.people[n]?.name)));
 const before=c.businessInputFlow?.quantity||0;advanceWorld(s,1);const r=c.businessInputFlow.last;assert.ok(r);assert.equal(r.buyer,b.id);assert.equal(r.supplier,f.id);assert.equal(r.ward,4);assert.ok(r.quantity>0);assert.equal(r.price,6);assert.equal(r.paid,r.quantity*r.price);assert.equal(r.buyerStockAfter-r.buyerStockBefore,r.quantity);assert.equal(r.stockBefore-r.stockAfter,r.quantity);assert.equal(c.businessInputFlow.quantity,before+r.quantity);
 assert.ok(r.buyerPaidLabor>0||r.buyerCasualPaid>0);assert.ok(r.supplierWorkers.every(id=>s.people[id].lastLawfulPay?.amount>0&&s.people[id].lastLawfulPay.week===s.week));assert.equal(b.statement.spent['local business inputs'],r.paid);assert.equal(f.statement.received['local business inputs'],r.paid);assert.ok(s.industry.journal.some(x=>x.kind==='local business input'&&x.buyer===b.id&&x.supplier===f.id&&x.qty===r.quantity&&x.amount===r.paid));conservation(s,c,money);
 const dir=mkdtempSync(join(tmpdir(),'coal-local-'));try{save(s,join(dir,'state'));const t=load(join(dir,'state'));assert.deepEqual(t,s);advanceWorld(s,5);advanceWorld(t,5);assert.deepEqual(t,s);conservation(s,c,money);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('same shared input authority rejects remote, incompatible, unaffordable, unstaffed, empty or premium offers without state changes',()=>{
 const {s,c,f,b,money}=start();
 // Locate an ordinary paid standing workplace rather than fabricate staff.
 for(let i=0;i<20&&!(b.payrollReceipt?.employees.some(x=>x.paid>0&&!x.sick&&x.recordedWorkUnits>0)&&f.stock.coal>0);i++)advanceWorld(s,1);
 assert.ok(b.payrollReceipt?.employees.some(x=>x.paid>0&&!x.sick&&x.recordedWorkUnits>0));assert.ok(f.stock.coal>0);
 for(const variant of [
  t=>{t.firms[b.id].ward='Old Borough';},
  t=>{t.industry.facilities[f.id].weekly=[];},
  t=>{t.industry.facilities[f.id].stock.coal=0;},
  t=>{const x=t.firms[b.id];pay(x,t.town,x.cash,'test operating expense');},
  t=>{t.industry.chains.find(x=>x.id===d.id).businessInput.price=7;},
  t=>{t.firms[b.id].payrollReceipt.employees=[];t.firms[b.id].shiftCost=0;delete t.firms[b.id].ownerInputAttendance;},
  t=>{t.firms[b.id].market='cloth';}
 ]){const t=structuredClone(s);variant(t);const prior=structuredClone(t);assert.equal(settleLocalBusinessInput(t,t.firms[b.id],'coal',1,6),0);assert.deepEqual(t,prior);}
 const stock=f.stock.coal,buyerStock=b.stock.coal||0,buyerCash=b.cash,supplierCash=f.cash;
 assert.equal(settleLocalBusinessInput(s,b,'coal',1,6),1);assert.equal(f.stock.coal,stock-1);assert.equal(b.stock.coal,buyerStock+1);assert.equal(b.cash,buyerCash-6);assert.equal(f.cash,supplierCash+6);conservation(s,c,money);
});
test('generic local input metadata is optional and excludes ordinary-food/illicit misclassification or premium-free output',()=>{
 const invalid=[{...d,localRetail:true},{...d,businessInput:{item:'none',price:6}},{...d,businessInput:{item:'coal',price:0}},{...d,businessInput:{item:'coal',price:6,grant:true}},{...d,goods:['hashish','mine byproduct lots'],main:'hashish',businessInput:{item:'hashish',price:6}}];
 for(const q of invalid)assert.throws(()=>compileIndustryCatalog([q]),/Invalid ordinary local business-input definition/);
 assert.equal(compileIndustryCatalog([]).definitions.some(q=>q.businessInput),false);
});
