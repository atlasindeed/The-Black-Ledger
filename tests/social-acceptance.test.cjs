const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
const p='person:player',q='person:citizen-1',r='person:citizen-2',b='enterprise:dock-company';
const unchanged=(s,fn)=>{const old=JSON.stringify(s);assert.equal(fn(),false);assert.equal(JSON.stringify(s),old)};
const local=()=>{const s=a.fresh();s.people[1].place=s.people[0].place;return s};
test('2-1.1.1/2/3: claim provenance, bounds and refresh',()=>{
 const s=local(),base={observer:p,subject:q,topic:'identity',value:'Known',source:q,confidence:60};
 for(const o of [{observer:'person:missing'},{subject:'person:missing'},{source:'person:missing'},{topic:'bogus'},{value:''},{value:'x'.repeat(241)},{confidence:-1},{confidence:101},{confidence:2.5}])unchanged(s,()=>a.recordKnowledge(s,{...base,...o}));
 assert.ok(a.recordKnowledge(s,base));s.day=3;assert.ok(a.recordKnowledge(s,{...base,confidence:95}));assert.equal(s.knowledge.length,1);assert.equal(s.knowledge[0].confidence,95);assert.equal(s.knowledge[0].day,3);const corrupt=structuredClone(s);corrupt.knowledge[0].confidence=101;assert.throws(()=>a.migrateSave(corrupt));
});
test('2-1.1.4 and 2-1.2.1/2/3: private query, disclosure attenuation, direct mutual observation',()=>{
 const s=local(),base={observer:q,subject:r,topic:'affiliation',value:'Test association',source:r,confidence:81};assert.ok(a.recordKnowledge(s,base));
 assert.equal(a.knownClaims(s,p,r).length,0);unchanged(s,()=>a.discloseClaim(s,q,p,r,'affiliation','wrong'));
 assert.ok(a.discloseClaim(s,q,p,r,'affiliation',base.value));assert.equal(a.knownClaims(s,p,r)[0].confidence,60);
 const copy=a.knownClaims(s,p,r);copy[0].confidence=0;assert.equal(a.knownClaims(s,p,r)[0].confidence,60);
 assert.ok(a.socialAct(s,0,1,'talk'));assert.equal(a.knownClaims(s,p,q,'identity')[0].value,s.people[1].name);assert.equal(a.knownClaims(s,q,p,'identity')[0].value,s.people[0].name);
});
test('2-2.2.1/2/4: social eligibility and exact gift/favor/conversation effects',()=>{
 const s=local(),initial=a.total(s);s.people[0].energy=4;unchanged(s,()=>a.socialAct(s,0,1,'talk'));s.people[0].energy=100;
 s.people[1].place=(s.people[0].place+1)%8;unchanged(s,()=>a.socialAct(s,0,1,'talk'));s.people[1].place=s.people[0].place;
 unchanged(s,()=>a.socialAct(s,0,1,'favor'));assert.ok(a.socialAct(s,0,1,'talk'));assert.ok(a.socialAct(s,0,1,'help'));
 const relation=a.relationship(s,0,1);assert.equal(relation.trust,3);assert.equal(relation.respect,1);assert.equal(s.people[0].energy,65);
 const cash=s.people[0].cash,other=s.people[1].cash;assert.ok(a.socialAct(s,0,1,'gift'));assert.equal(s.people[0].cash,cash-6);assert.equal(s.people[1].cash,other+6);
 assert.ok(a.socialAct(s,0,1,'favor'));assert.equal(relation.debts[0],12);assert.equal(relation.obligation,12);assert.equal(s.people[0].cash,cash+6);assert.equal(s.people[1].cash,other-6);unchanged(s,()=>a.socialAct(s,0,1,'favor'));assert.equal(a.total(s),initial);
});
test('2-2.2.3: referral to a valid occupation and introduction to an unknown local contact',()=>{
 const s=local();s.people[1].occupation='work';s.people[2].place=s.people[0].place;
 assert.ok(a.socialAct(s,0,1,'talk'));assert.ok(a.socialAct(s,0,1,'talk'));
 assert.ok(a.socialAct(s,0,1,'referral'));assert.ok(s.people[0].referrals.includes('work'));unchanged(s,()=>a.socialAct(s,0,1,'referral'));
 assert.equal(a.relationship(s,0,2),null);assert.ok(a.socialAct(s,0,1,'introduction'));assert.equal(a.relationship(s,0,2).familiarity,1);
});
test('2-2.3.1/2: six directional axes clamp independently and social trust changes only listener attitude',()=>{
 const s=local(),axes=['trust','respect','fear','affection','loyalty','rivalry'];assert.deepEqual(Object.keys(a.attitude(s,p,q)),axes);
 const delta=Object.fromEntries(axes.map((x,i)=>[x,i%2?100:-100]));assert.ok(a.changeAttitude(s,p,q,delta));assert.ok(a.changeAttitude(s,p,q,delta));assert.deepEqual(a.attitude(s,p,q),delta);
 assert.ok(axes.every(k=>a.attitude(s,q,p)[k]===0));unchanged(s,()=>a.changeAttitude(s,p,q,{bogus:1}));
 assert.ok(a.socialAct(s,0,1,'talk'));assert.equal(a.attitude(s,q,p).trust,1);assert.equal(a.attitude(s,p,q).trust,-100);
});
test('2-3.1.1, 2-3.2.2.1/2/3: classes, audience provenance and bounded standing',()=>{
 const s=local(),cash=s.people[0].cash;for(const k of ['destitute','working','middle','upper','aristocratic']){assert.ok(a.setSocialClass(s,p,k));assert.equal(s.people[0].socialClass,k);assert.equal(s.people[0].cash,cash);}
 unchanged(s,()=>a.setSocialClass(s,p,'bad'));
 const claim={subject:p,audience:b,observer:b,topic:'reputation',value:'A',delta:70};assert.ok(a.recordKnowledge(s,{observer:b,subject:p,topic:'reputation',value:'A',source:q,confidence:49}));
 unchanged(s,()=>a.assessStanding(s,claim));assert.ok(a.recordKnowledge(s,{observer:b,subject:p,topic:'reputation',value:'A',source:q,confidence:50}));
 unchanged(s,()=>a.assessStanding(s,{...claim,observer:q}));assert.ok(a.assessStanding(s,claim));unchanged(s,()=>a.assessStanding(s,claim));
 s.day=1;assert.ok(a.recordKnowledge(s,{observer:b,subject:p,topic:'reputation',value:'B',source:q,confidence:75}));
 assert.ok(a.assessStanding(s,{...claim,value:'B'}));assert.equal(a.audienceStanding(s,p,b),100);assert.equal(a.audienceStanding(s,p,q),0);
 assert.deepEqual(s.standing[0].assessments,[{topic:'reputation',value:'A',day:0},{topic:'reputation',value:'B',day:1}]);
});
test('2-6.1.1.1/2/3: offer validation and deep copied immutable terms',()=>{
 const s=a.fresh(),terms=[{kind:'cash',from:p,to:q,amount:1}],base={id:'a',from:p,to:q,expires:1,terms};
 for(const opts of [{from:q},{to:'person:missing'},{expires:-1},{id:''},{terms:[]},{terms:[{...terms[0],amount:0}]},{terms:[{kind:'title',from:q,to:p,asset:'missing'}]},{terms:[{...terms[0],kind:'bogus'}]}])unchanged(s,()=>a.proposeAgreement(s,{...base,...opts}));
 assert.ok(a.proposeAgreement(s,base));terms[0].amount=500;assert.equal(s.agreements[0].terms[0].amount,1);unchanged(s,()=>a.proposeAgreement(s,base));
});
test('2-6.1.2/3: counteroffer lineage, reject and expire without settlement',()=>{
 const s=a.fresh(),terms=[{kind:'cash',from:p,to:q,amount:1}],base={id:'a',from:p,to:q,expires:1,terms};assert.ok(a.proposeAgreement(s,base));
 unchanged(s,()=>a.proposeAgreement(s,{...base,id:'bad',parent:'a'}));
 assert.ok(a.proposeAgreement(s,{...base,id:'b',from:q,to:p,parent:'a'}));assert.equal(s.agreements[0].status,'countered');assert.equal(s.agreements[1].parent,'a');
 const initial=a.total(s),cash=s.people[0].cash;assert.ok(a.respondAgreement(s,'b',p,false));assert.equal(s.agreements[1].status,'rejected');assert.equal(s.people[0].cash,cash);assert.equal(a.total(s),initial);
 assert.ok(a.proposeAgreement(s,{...base,id:'c'}));s.day=2;a.expireAgreements(s);assert.equal(s.agreements[2].status,'expired');
});
test('2-6.2.1.1/2/3: exact settlement for cash, debt, access, custody and title',()=>{
 const s=a.fresh(),initial=a.total(s),cash=s.people[0].cash;assert.ok(a.registerAsset(s,{id:'stock',kind:'inventory',owner:q}));
 const terms=[{kind:'cash',from:p,to:q,amount:2},{kind:'debt',from:p,to:q,amount:3,dueDay:2},{kind:'access',from:q,to:p,asset:'stock'},{kind:'custody',from:q,to:p,asset:'stock'},{kind:'title',from:q,to:p,asset:'stock'}];
 assert.ok(a.proposeAgreement(s,{id:'deal',from:p,to:q,terms,expires:1}));assert.ok(a.respondAgreement(s,'deal',q,true));
 assert.equal(s.people[0].cash,cash-2);assert.equal(a.financialPosition(s,p).liabilities,3);assert.equal(s.obligations[0].dueDay,2);assert.equal(a.assetById(s,'stock').owner,p);assert.equal(a.assetById(s,'stock').custodian,p);assert.ok(a.assetById(s,'stock').permissions.includes(p));assert.equal(a.total(s),initial);
 assert.deepEqual(a.migrateSave(s).agreements,s.agreements);
});
test('2-2.1.2: repeated acquaintance never duplicates contact count or key',()=>{
 const s=local();for(let i=2;i<s.people.length;i++)s.people[i].place=(s.people[0].place+1)%8;
 assert.ok(a.act(s,0,'social'));assert.equal(a.relationship(s,0,1).familiarity,1);assert.equal(s.people[0].contacts,1);assert.equal(s.people[1].contacts,1);
 assert.ok(a.act(s,0,'social'));assert.equal(a.relationship(s,0,1).familiarity,2);assert.equal(s.people[0].contacts,1);assert.equal(s.people[1].contacts,1);assert.equal(Object.keys(s.relationships).length,1);
});
test('2-3.2.2.3: downward standing also clamps at -100 with dated evidence',()=>{
 const s=local();for(const value of ['A','B']){assert.ok(a.recordKnowledge(s,{observer:b,subject:p,topic:'reputation',value,source:q,confidence:90}));assert.ok(a.assessStanding(s,{subject:p,audience:b,observer:b,topic:'reputation',value,delta:-70}));}
 assert.equal(a.audienceStanding(s,p,b),-100);assert.equal(s.standing[0].assessments.length,2);
});
test('2-4.2.3: adult active routines run, background/archive/underage routines skip',()=>{
 const s=a.fresh();s.people[1].tier='active';s.people[2].tier='background';s.people[3].tier='archive';s.people[4].birthDay=0;
 for(let i=1;i<=4;i++)s.people[i].energy=1;
 assert.ok(a.act(s,0,'shelter'));assert.ok(s.people[1].energy>1);for(let i=2;i<=4;i++)assert.equal(s.people[i].energy,1);
});
test('2-6.1.1.3 and 2-6.3: malformed term bounds and persisted statuses reject',()=>{
 const s=a.fresh(),terms=[{kind:'cash',from:p,to:q,amount:1}],base={id:'a',from:p,to:q,expires:1,terms};
 for(const bad of [{kind:'debt',from:p,to:q,amount:1,dueDay:-1},{kind:'debt',from:p,to:q,amount:1.5,dueDay:1},{kind:'cash',from:p,to:r,amount:1},{kind:'title',from:p,to:q,asset:'missing'}])unchanged(s,()=>a.proposeAgreement(s,{...base,terms:[bad]}));
 assert.ok(a.proposeAgreement(s,base));assert.ok(a.respondAgreement(s,'a',q,false));assert.ok(a.proposeAgreement(s,{...base,id:'b'}));s.day=2;a.expireAgreements(s);
 assert.deepEqual(a.migrateSave(s).agreements,s.agreements);
 const corrupt=structuredClone(s);corrupt.agreements[0].status='invalid';assert.throws(()=>a.migrateSave(corrupt));
 const bad=structuredClone(s);bad.agreements[1].terms[0].amount=-1;assert.throws(()=>a.migrateSave(bad));
});
