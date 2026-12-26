import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {developmentArtFrame} from '../reboot/development-art-frame.mjs';
const path=resolve(process.argv[2]),m=JSON.parse(readFileSync(path)),base=dirname(path);
const hash=b=>createHash('sha256').update(b).digest('hex'),rawFile=(file,sha)=>{const b=readFileSync(resolve(base,file));assert.equal(hash(b),sha);return JSON.parse(b)};
const catalog=rawFile(m.catalog.file,m.catalog.sha256);
const states=m.observations.map(x=>rawFile(x.file,x.sha256));
const [before,active,done]=states;
const p=s=>s.developmentParcels.parcels[0],c=s=>s.industry.facilities[p(s).grant.contract].construction,f=s=>s.industry.facilities[p(s).grant.contract],site=s=>s.propertySites.sites.find(q=>q.id===p(s).siteId);
const expected=['approved-empty','funded-works-active','completed-commercial-row'];
for(let i=0;i<states.length;i++){
 const s=states[i],sha=hash(JSON.stringify(s));const q=developmentArtFrame(s,m.parcelId,catalog);
 assert.equal(q.status,'bound');assert.equal(q.stage,expected[i]);assert.deepEqual(q,developmentArtFrame(s,m.parcelId,catalog));assert.equal(hash(JSON.stringify(s)),sha);
 console.log('actual '+q.stage+' W'+q.week+' deterministic immutable input');
}
const a=developmentArtFrame(active,m.parcelId,catalog),d=developmentArtFrame(done,m.parcelId,catalog);
assert.equal(a.registeredShell,null);assert.equal(a.registeredShellCount,64);assert.equal(a.contract.rightPaid,40);
assert.equal(a.contract.materialsPaid,80);assert.equal(a.contract.escrowFunded,80);assert.equal(a.contract.wagesPaid,20);assert.equal(a.contract.workerDaysPaid,10);assert.equal(a.contract.escrowRemaining,60);
assert.equal(d.registeredShell.occupiedFirmId,null);assert.equal(d.registeredShellCount,65);assert.equal(d.contract.wagesPaid,80);assert.equal(d.contract.workerDaysPaid,40);assert.equal(d.contract.escrowRemaining,0);
assert.deepEqual(a.placement,d.placement);assert.deepEqual(developmentArtFrame(before,m.parcelId,catalog).placement,d.placement);
const cases=[
 [before,'no approved registry',s=>delete s.developmentParcels],
 [before,'unauthorized parcel owner',s=>p(s).owner='private stranger'],
 [before,'unapproved geometry overlap',s=>p(s).bounds.maxY=-35],
 [before,'duplicate parcel',s=>s.developmentParcels.parcels.push(structuredClone(p(s)))],
 [before,'corrupt existing registered shell',s=>s.propertySites.sites.push(structuredClone(site(done)))],
 [active,'missing grant',s=>delete p(s).grant],
 [active,'invalid exclusive acquisition price',s=>p(s).grant.price++],
 [active,'missing commission evidence',s=>s.events=s.events.filter(e=>e[2]?.contract!==p(s).grant.contract||e[2]?.kind!=='project')],
 [active,'wrong project contract',s=>p(s).project.contract++],
 [active,'wrong paid materials',s=>c(s).materialsPaid++],
 [active,'wrong paid escrow',s=>c(s).escrow--],
 [active,'incorrect account cash',s=>f(s).cash++],
 [active,'incorrect worker days',s=>c(s).workerDays++],
 [active,'incorrect worker wage row',s=>c(s).payments[0].wage++],
 [active,'duplicate paid worker row',s=>c(s).payments.push(structuredClone(c(s).payments[0]))],
 [active,'cancelled construction',s=>c(s).cancelled=s.week],
 [active,'premature shell creation',s=>s.propertySites.sites.push(structuredClone(site(done)))],
 [active,'false completed stage',s=>p(s).status='completed'],
 [done,'missing actual completed site',s=>s.propertySites.sites=s.propertySites.sites.filter(q=>q.id!==p(s).siteId)],
 [done,'missing registered plot',s=>delete s.spatialLayout.plots[p(s).siteId]],
 [done,'wrong registered plot template',s=>s.spatialLayout.plots[p(s).siteId].template='warehouse'],
 [done,'wrong registered building ID',s=>site(s).buildingId='unverified-model'],
 [done,'missing completed frontage edge',s=>delete s.spatialLayout.edges[[p(s).frontageId,p(s).streetNodeId].sort().join('|')]],
 [done,'missing completed shell transition',s=>site(s).transitions=[]],
 [done,'missing completion event',s=>s.events=s.events.filter(e=>e[2]?.contract!==p(s).grant.contract||e[2]?.kind!=='construction')],
 [done,'completion not fully paid',s=>c(s).paid--],
 [done,'later shell model unsupported',s=>site(s).level=2]
];
for(const [state,label,mutate] of cases){
 const s=structuredClone(state);mutate(s);const before=hash(JSON.stringify(s)),q=developmentArtFrame(s,m.parcelId,catalog);
 assert.equal(q.status,'unbound',label);assert.equal(Object.hasOwn(q,'asset'),false,label);assert.equal(Object.hasOwn(q,'placement'),false,label);assert.equal(hash(JSON.stringify(s)),before,label);
 console.log('refused '+label+' ('+q.reason+')');
}
const wrong=structuredClone(catalog);wrong.candidateEnvelopeWidthDepth=[6.6,14];
assert.equal(developmentArtFrame(done,m.parcelId,wrong).status,'unbound');
const noStage=structuredClone(catalog);noStage.selection=[];
assert.equal(developmentArtFrame(done,m.parcelId,noStage).status,'unbound');
assert.equal(developmentArtFrame(done,'not-approved',catalog).status,'unbound');
console.log('PASS '+(cases.length+3)+' controlled negative evidence cases, 3 exact immutable positive states');
