const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const a=require('../src/simulation/simulation.js');
test('both creation modes invoke the intended initializer with the entered profile',()=>{
 const html=fs.readFileSync('src/ui/app.js','utf8');
 const assignment=html.slice(html.indexOf("el('profile').onsubmit"),html.indexOf("el('mapMode').onchange"));
 assert.ok(assignment,'Expected real creation handler');
 const elements={profile:{},characterName:{value:'Boswick'},background:{value:'dockhand'},seededEconomy:{checked:false},fundedEconomy:{checked:false},creation:{close(){}},backgroundInfo:{}};
 const context=vm.createContext({el:id=>elements[id],fresh:a.fresh,freshCampaign:a.freshCampaign,render(){},state:null});
 vm.runInContext(assignment,context);
 elements.profile.onsubmit({preventDefault(){}});
 assert.equal(context.state.people[0].name,'Boswick');
 assert.equal(context.state.cohorts,undefined);
 elements.seededEconomy.checked=true;
 elements.profile.onsubmit({preventDefault(){}});
 assert.equal(context.state.people[0].name,'Boswick');
 assert.equal(context.state.cohorts.length,8);
 assert.equal(context.state.staffing.length,6);
 assert.equal(context.state.transportLinks.length,10);
 elements.fundedEconomy.checked=true;elements.seededEconomy.checked=false;
 elements.profile.onsubmit({preventDefault(){}});
 assert.ok(context.state.householdMarket);assert.ok(context.state.regionalFunding);
});
test('each authored background can initialize a valid seeded economy and restore it',()=>{
 const base=a.total(a.fresh());
 for(const [background,b] of Object.entries(a.backgrounds)){
  const s=a.freshCampaign({name:'Boswick',background});
  assert.equal(s.people[0].name,'Boswick');
  assert.equal(s.people[0].cash,b.cash);
  assert.equal(s.people[0].place,b.place);
  assert.equal(a.total(s),base);
  assert.ok(a.act(s,0,'shelter'));
  const restored=a.migrateSave(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.day,1);
  assert.equal(restored.people[0].name,'Boswick');
  assert.ok(a.validCohorts(restored));
  assert.ok(a.validTransport(restored));
 }
});
