const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
const commodities=require('../src/simulation/commodities.js').createCommodities(),market=require('../src/simulation/markets.js').createMarkets(commodities);
const enterprise=require('../src/simulation/enterprises.js').createEnterprises({...commodities,actions:a.actions});
const unchanged=(s,fn)=>{const old=JSON.stringify(s);assert.equal(fn(),false);assert.equal(JSON.stringify(s),old)};
const make=()=>{const s=a.fresh(),seller=s.enterprises.find(x=>x.id==='market-traders'),buyer=s.enterprises.find(x=>x.id==='rookery-shops');seller.inventory.flour=10;return {s,seller,buyer}};
test('3-1.1.1.1/2/3: trade validates parties, commodity, quantities, prices and destination capacity',()=>{
 for(const [key,q,p] of [['unknown',1,1],['flour',0,1],['flour',1.5,1],['flour',1,0],['flour',1,1.5],['flour',11,1]]){const x=make();unchanged(x.s,()=>a.tradeCommodity(x.s,x.seller,x.buyer,key,q,p))}
 const x=make();unchanged(x.s,()=>a.tradeCommodity(x.s,x.seller,x.seller,'flour',1,1));x.buyer.inventory.flour=200;unchanged(x.s,()=>a.tradeCommodity(x.s,x.seller,x.buyer,'flour',1,1));
});
test('3-1.1.2.1/2: successful trade conserves stock and cash and journals exactly once',()=>{
 const {s,seller,buyer}=make(),money=a.total(s),totalStock=seller.inventory.flour+buyer.inventory.flour,oldSeller=s.funds[seller.account],oldBuyer=s.funds[buyer.account];
 assert.ok(a.tradeCommodity(s,seller,buyer,'flour',2,4));assert.equal(seller.inventory.flour+buyer.inventory.flour,totalStock);
 assert.equal(s.funds[seller.account],oldSeller+8);assert.equal(s.funds[buyer.account],oldBuyer-8);assert.equal(a.total(s),money);
 assert.equal(seller.sales,8);assert.equal(buyer.purchases,8);assert.deepEqual(s.commodityTrades,[{day:0,seller:seller.id,buyer:buyer.id,key:'flour',quantity:2,price:4}]);
});
test('3-1.2.1/2/3: supply and demand influence bounded gradual prices, absent market price falls back to base',()=>{
 const s=a.fresh(),mill=s.enterprises.find(x=>x.id==='market-traders'),shop=s.enterprises.find(x=>x.id==='rookery-shops'),key='flour',base=a.commodities[key];
 assert.equal(market.marketPrice(s,key),base); mill.inventory.flour=0;shop.inventory.flour=0;
 market.updatePrices(s);assert.equal(s.prices[key],base+1);
 for(let i=0;i<20;i++)market.updatePrices(s);assert.ok(s.prices[key]<=base*3);
 mill.inventory.flour=200;const prev=s.prices[key];market.updatePrices(s);assert.equal(s.prices[key],prev-1);
 for(let i=0;i<20;i++)market.updatePrices(s);assert.ok(s.prices[key]>=Math.ceil(base*.8));
});
test('3-3.1.1/2/3: energy/cash/location, employer and skill or referral gates',()=>{
 const s=a.fresh({name:'Boswick',background:'clerk'}),p=s.people[0],employer=a.employerFor(s,p,'clerk');
 assert.ok(a.available(s,0,'clerk'));p.energy=0;assert.equal(a.available(s,0,'clerk'),false);p.energy=100;
 const old=p.place;p.place=0;assert.equal(a.available(s,0,'clerk'),false);p.place=old;
 const cash=p.cash;p.cash=0;assert.equal(a.available(s,0,'rest'),false);p.cash=cash;
 const funds=s.funds[employer.account];s.funds[employer.account]=0;assert.equal(a.available(s,0,'clerk'),false);s.funds[employer.account]=funds;
 employer.status='suspended';assert.equal(a.available(s,0,'clerk'),false);employer.status='trading';
 p.skills.literacy=0;assert.equal(a.available(s,0,'clerk'),false);p.referrals=['clerk'];assert.ok(a.available(s,0,'clerk'));
});
test('3-3.2.2 and 3-4.2/3: wages debit matching employer and update production, not fallback',()=>{
 const s=a.fresh({name:'Boswick',background:'dockhand'}),p=s.people[0],b=enterprise.employerFor(s,p,'work'),initial=a.total(s);
 assert.equal(b.id,'dock-company');assert.equal(enterprise.wageAccount(s,p,'work'),b.account);assert.equal(enterprise.wageAccount(s,p,'unmatched'),'employers');
 const cash=p.cash,available=s.funds[b.account],stock=b.inventory.freight??0;
 assert.ok(a.act(s,0,'work'));assert.equal(p.cash,cash+a.actions.work.pay);assert.equal(s.funds[b.account],available-a.actions.work.pay);assert.equal(b.wages,a.actions.work.pay);assert.equal(b.inventory.freight,stock+12);assert.equal(a.total(s),initial);
});
test('3-3.3.1/2: travel rejects invalid destinations and low energy, charges exactly once for actual movement',()=>{
 const s=a.fresh(),p=s.people[0],place=p.place;for(const d of [-1,8,1.5])unchanged(s,()=>a.travel(s,0,d));unchanged(s,()=>a.travel(s,99,place));
 p.energy=4;unchanged(s,()=>a.travel(s,0,(place+1)%8));p.energy=20;assert.ok(a.travel(s,0,(place+1)%8));assert.equal(p.energy,15);assert.ok(a.travel(s,0,p.place));assert.equal(p.energy,15);
});
test('3-4.1/4/5: funded employer initialization, expenses and deterministic distress transitions',()=>{
 const s=a.fresh(),total=a.total(s);assert.equal(s.enterprises.length,6);assert.equal(new Set(s.enterprises.map(b=>b.account)).size,6);assert.ok(s.enterprises.every(b=>s.funds[b.account]===4000));
 const b=s.enterprises[0];b.shifts=3;const marketBefore=s.funds.market,prior=s.funds[b.account];const paid=s.enterprises.reduce((n,x)=>n+6+(x.shifts??0),0);
 enterprise.operatingCosts(s);assert.equal(b.expenses,9);assert.equal(s.funds[b.account],prior-9);assert.equal(s.funds.market,marketBefore+paid);assert.equal(a.total(s),total);
 s.funds.market+=s.funds[b.account]-2;s.funds[b.account]=2;enterprise.operatingCosts(s);assert.equal(b.unpaidExpenses,4);
 for(let i=1;i<=14;i++){enterprise.assessEnterprises(s);assert.equal(b.status,i>=14?'suspended':i>=3?'distressed':'trading')}
 s.funds[b.account]=4000;enterprise.assessEnterprises(s);assert.equal(b.status,'trading');assert.equal(b.distressDays,0);
});
test('3-7.1.1/2/3 and 3-7.2.1: catalog integrity, immutable records and initialized inventory',()=>{
 assert.equal(a.commodityRegistry.length,198);assert.equal(new Set(a.commodityRegistry.map(c=>c.id)).size,198);assert.ok(Object.isFrozen(a.commodityRegistry));
 for(const c of a.commodityRegistry){assert.ok(Object.isFrozen(c));assert.ok(c.sector&&c.market);assert.ok(Number.isSafeInteger(c.basePrice)&&c.basePrice>0);assert.equal(a.commodities[c.id],c.basePrice)}
 const b={};commodities.initializeInventory(b);assert.deepEqual(b,{inventory:{},production:{},consumption:{},shifts:0});b.inventory.grain=3;commodities.initializeInventory(b);assert.equal(b.inventory.grain,3);
});
test('3-8.1.1/2/3/4: cohort and staffing validate bounds and preserve accounts',()=>{
 const s=a.fresh(),base={district:1,population:100,labor:50,housing:90},staff={enterprise:'dock-company',district:1,workers:10,wage:2};
 for(const opts of [{district:8},{population:-1},{labor:101},{housing:0.5}])unchanged(s,()=>a.configureCohort(s,{...base,...opts}));
 assert.ok(a.configureCohort(s,base));assert.equal(s.funds['households:1'],0);assert.ok(a.setStaffing(s,staff));
 for(const opts of [{district:0},{enterprise:'missing'},{workers:51},{wage:0},{wage:1.5},{workers:1,wage:Number.MAX_SAFE_INTEGER+1}])unchanged(s,()=>a.setStaffing(s,{...staff,...opts}));
 unchanged(s,()=>a.configureCohort(s,{...base,labor:9}));assert.equal(a.cohortMetrics(s,1).employed,10);
});
test('3-11.1.1.1/2: detached regional plan rejects invalid request, unbalanced offers and unsafe receipts',()=>{
 const {planRegionalTrade:plan}=require('../src/simulation/regional-budget-plan.js'),offers=[{region:'r',supply:{grain:2},demand:{grain:3}}],balances={r:6},base={direction:'export',key:'grain',quantity:2,price:2};
 for(const bad of [{direction:'bad'},{key:''},{quantity:0},{quantity:1.5},{price:0},{price:1.25},{quantity:Number.MAX_SAFE_INTEGER,price:2}])assert.equal(plan(offers,balances,{...base,...bad}),null);
 assert.equal(plan([{...offers[0],supply:{grain:-1}}],balances,base),null);assert.equal(plan([{...offers[0],demand:{grain:1.5}}],balances,base),null);assert.equal(plan(offers,{r:6,x:1},base),null);
 assert.equal(plan(offers,balances,base).filled,2);assert.deepEqual(offers,[{region:'r',supply:{grain:2},demand:{grain:3}}]);assert.deepEqual(balances,{r:6});
});
test('3-8.2.3 and 3-9.1: six existing recipes and one exact shift per paid batch',()=>{
 const s=a.fresh(),b=a.resolveEntity(s,'enterprise:dock-company');
 assert.equal(Object.keys(a.recipes).length,6);assert.deepEqual(Object.keys(a.recipes).sort(),s.enterprises.map(e=>e.id).sort());
 assert.ok(a.configureCohort(s,{district:1,population:10,labor:5,housing:10}));assert.ok(a.setStaffing(s,{enterprise:b.id,district:1,workers:2,wage:1}));a.settleCohorts(s);s.day=1;
 const prior=b.shifts;assert.equal(a.produceWorkforce(s),2);assert.equal(b.shifts,prior+2);assert.equal(a.produceWorkforce(s),0);assert.equal(b.shifts,prior+2);
});
test('3-13.2: deferred wage as well as invoice, rent and loan are valid claims',()=>{
 const s=a.fresh(),p='person:player',q='person:citizen-1';
 for(const kind of ['invoice','rent','wages'])assert.ok(a.createObligation(s,{id:kind,debtor:p,creditor:q,amount:2,dueDay:1,kind}));
 assert.ok(a.issueLoan(s,{id:'loan',debtor:p,creditor:q,amount:2,dueDay:1}));assert.equal(a.financialPosition(s,p).liabilities,8);
 assert.ok(a.settleObligation(s,'wages',1));assert.equal(s.obligations.find(o=>o.id==='wages').outstanding,1);
});
