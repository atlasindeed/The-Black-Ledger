import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,census} from './game.mjs';
import {retail,customers,goods,keyOf} from './commerce.mjs';

test('current paid labor opens retail capacity without creating buyers',()=>{
  const s={people:[],firms:[],town:{cash:0},demand:{laudanum:3,liquor:3}};
  for(const market of ['laudanum','bootleg liquor']){
    const b={id:1,market,branch:true,quote:15,lastShift:{wage:12},shiftCost:0};
    assert.equal(retail(s,b,4),0);
    b.shiftCost=12;
    assert.equal(retail(s,b,4),4);
    assert.equal(retail(s,b,0),0);
    assert.equal(customers(s,b,4),0);
    b.shiftCost=0;
    assert.equal(retail(s,b,4),0);
  }
});

test('an unattended paid shift can sell real stock before appointment',t=>{
  // A fixed seed need not generate the same buyer or worker opportunities
  // after an economic change. Seek the same natural witness across bounded
  // fresh campaigns; keep every receipt and stock assertion below.
  let hit=null;
  for(const seed of [1852,1854,1855]){
    const s=startCampaign(seed),initial=census(s).money;
    for(let pass=0;pass<104&&!hit;pass++){
      const before=new Map(s.firms.filter(b=>b.branch&&Object.hasOwn(goods,keyOf(b))).map(b=>[b.id,{stock:b.stock[b.market]||0,crew:s.people.filter(p=>p.job===b.id).map(p=>p.id)}]));
      const index=s.events.length;
      advanceWorld(s,1);
      assert.equal(census(s).money,initial);
      const events=s.events.slice(index).filter(e=>e[0]===s.week);
      for(const b of s.firms){
        const prior=before.get(b.id);if(!prior||prior.stock<=0||prior.crew.length)continue;
        const shifts=events.filter(e=>e[2].kind==='shift'&&e[2].firm===b.id),sales=events.filter(e=>e[2].kind==='retail'&&e[2].firm===b.id);
        if(shifts.length&&sales.length){hit={seed,s,initial,b,prior,shifts,sales,events};break;}
      }
    }
    if(hit)break;
  }
  assert.ok(hit,'a stocked pre-appointment branch independently hired and sold within 104 weeks of a fresh ordinary campaign');
  const {seed,s,initial,b,prior,shifts,sales,events}=hit,opening=prior.stock;
  t.diagnostic('Natural witness seed '+seed+' · week '+s.week+' · firm '+b.id);
  assert.ok(Object.hasOwn(goods,keyOf(b)),'actual representative stock-selling market');assert.ok(b.branch);
  assert.ok(opening>0);
  assert.equal(b.statement.week,s.week);
  assert.ok(b.statement.spent.shift>0);
  assert.equal(b.statement.spent.payroll,undefined);
  const wages=shifts.reduce((n,[,,e])=>n+e.wage,0);
  assert.equal(b.statement.spent.shift,wages);
  assert.equal(b.lastShift.worker,shifts.at(-1)[2].actors[0]);
  assert.equal(b.lastShift.wage,shifts.at(-1)[2].wage);
  assert.equal(b.lastShift.opening-b.lastShift.closing,b.lastShift.wage);
  for(const worker of new Set(shifts.map(e=>e[2].actors[0]))){
    const actual=shifts.filter(e=>e[2].actors[0]===worker).reduce((n,[,,e])=>n+e.wage,0);
    const source=s.people[worker].namedWageEvidence?.find(r=>r.week===s.week)?.sources.find(x=>x.channel==='casual firm'&&x.employer===b.id&&x.category==='shift');
    assert.ok(source,'named worker has real dated cash transfer evidence');
    assert.equal(source.paid,actual);
  }
  assert.equal(b.lastSale.week,s.week);
  assert.ok(b.lastSale.qty>0&&b.lastSale.qty<=opening);
  assert.equal(b.lastSale.price,b.quote);
  assert.ok(b.lastSale.price>0);
  assert.equal(sales.reduce((n,[,,e])=>n+e.qty,0),b.lastSale.qty);
  assert.equal(sales.reduce((n,[,,e])=>n+e.amount,0),b.lastSale.qty*b.lastSale.price);
  assert.equal(b.statement.received.sales,b.lastSale.qty*b.lastSale.price);
  const purchased=(b.statement.spent.goods||0)/goods[keyOf(b)].cost;
  assert.ok(Number.isSafeInteger(purchased)&&purchased>=0);
  assert.equal(events.filter(e=>e[2].kind==='wholesale'&&e[2].firm===b.id&&e[2].item===b.market).reduce((n,[,,e])=>n+e.qty,0),purchased);
  assert.equal(b.stock[b.market],opening+purchased-b.lastSale.qty);
  assert.equal(b.shiftCost,0);
  assert.equal(census(s).money,initial);
});
