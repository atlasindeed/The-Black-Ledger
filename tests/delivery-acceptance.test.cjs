const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),sim=require('../src/simulation/simulation.js'),backup=require('../src/persistence/save-backup.js');
const storage=fs.readFileSync('src/ui/storage.js','utf8');
const block=storage.slice(storage.indexOf('let storageBusy'));
function fixture(){
 const attrs=new Map(),panel={inert:false,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
 const elements={save:{},load:{},exportSave:{},importSave:{},compactHistory:{},autoCompactHistory:{checked:false},backupFile:{files:[],value:'',click(){}},notice:{}};
 let record=null,writes=0,reads=0,download=null,urlBlob=null,confirm=true,throwRender=false;
 const link={click(){download=this.download},remove(){}};
 const context=vm.createContext({el:id=>elements[id],document:{querySelector:()=>panel,createElement:()=>link,body:{append(){}}},window:{confirm:()=>confirm},historySession:{materialize:async s=>s,reset(){},compact:async()=>({ledger:0,events:0})},state:sim.fresh(),migrateSave:sim.migrateSave,render(){if(throwRender){throwRender=false;throw Error('test render')}},saves:{async write(json){record={json,source:'indexeddb'};writes++;return 'indexeddb'},async read(){reads++;return record}},BlackLedgerSaves:{saveErrorMessage:e=>e.message},BlackLedgerBackups:backup,URL:{createObjectURL(blob){urlBlob=blob;return 'blob:test'},revokeObjectURL(){}},setTimeout:()=>{}});
 vm.runInContext(block,context);
 return {context,elements,panel,attrs,record:()=>record,writes:()=>writes,reads:()=>reads,setRecord:v=>record=v,failRender:()=>throwRender=true,setConfirm:v=>confirm=v,download:()=>download,blob:()=>urlBlob};
}
test('6-1.1: real storage lock refuses concurrent work and clears busy state even on failure',async()=>{
 const f=fixture();let release;const wait=new Promise(r=>release=r);let used=0;
 const first=f.context.withStorage(async()=>{used++;await wait});assert.equal(f.panel.inert,true);assert.equal(f.attrs.get('aria-busy'),'true');
 await f.context.withStorage(async()=>{used++});assert.equal(used,1);release();await first;assert.equal(f.panel.inert,false);assert.equal(f.attrs.has('aria-busy'),false);
 await assert.rejects(f.context.withStorage(async()=>{throw Error('test')}));assert.equal(f.panel.inert,false);assert.equal(f.attrs.has('aria-busy'),false);
});
test('6-1.2/3: real handler save/load roundtrip and rollback when invalid or render throws',async()=>{
 const f=fixture();sim.act(f.context.state,0,'shelter');const expected=JSON.stringify(f.context.state);
 await f.elements.save.onclick();assert.equal(f.writes(),1);assert.equal(f.record().json,expected);assert.match(f.elements.notice.textContent,/saved/);
 sim.act(f.context.state,0,'shelter');await f.elements.load.onclick();assert.equal(JSON.stringify(f.context.state),expected);assert.equal(f.reads(),1);
 const old=f.context.state;f.setRecord({json:'not JSON'});await f.elements.load.onclick();assert.equal(f.context.state,old);assert.match(f.elements.notice.textContent,/damaged/);
 f.setRecord({json:expected});f.failRender();await f.elements.load.onclick();assert.equal(f.context.state,old);assert.match(f.elements.notice.textContent,/damaged/);
});
test('6-1.4: real handler backup export/import consent and no stored-slot change',async()=>{
 const f=fixture();await f.elements.save.onclick();sim.act(f.context.state,0,'shelter');const saved=f.record().json,advanced=JSON.stringify(f.context.state);
 await f.elements.exportSave.onclick();assert.match(f.download(),/black-ledger-day-1\.json(?:\.gz)?/);assert.equal(await backup.decode(f.blob()),advanced);assert.equal(f.record().json,saved);
 f.elements.backupFile.files=[new Blob([saved])];f.setConfirm(false);await f.elements.backupFile.onchange();assert.equal(JSON.stringify(f.context.state),advanced);
 f.setConfirm(true);await f.elements.backupFile.onchange();assert.equal(JSON.stringify(f.context.state),saved);assert.equal(f.writes(),1);assert.equal(f.record().json,saved);
 const old=f.context.state;f.elements.backupFile.files=[new Blob(['bad'])];await f.elements.backupFile.onchange();assert.equal(f.context.state,old);assert.match(f.elements.notice.textContent,/cannot be loaded/);
});
test('6-7.1.1.1/2.1/2.2/2.4/2.1/2.2: backup input guards, gzip/plain and compression capability',async()=>{
 await assert.rejects(backup.encode(null),/JSON text/);await assert.rejects(backup.encode('{}',{maxBytes:0}),/limit/);
 await assert.rejects(backup.decode(null),/input/);await assert.rejects(backup.decode(new Blob(['abc']),{maxBytes:2}),/size/);
 await assert.rejects(backup.decode(new Blob([Uint8Array.of(0xff)])));const plain=await backup.decode(new Blob(['{}']));assert.equal(plain,'{}');
 assert.equal(backup.createPrimaryCodec({CompressionStream:null}),null);
 const codec=backup.createPrimaryCodec();assert.ok(codec);assert.equal(await codec.pack('{}'),'{}');
 await assert.rejects(codec.unpack({blob:new Blob(['not gzip'])}),/Invalid gzip/);
});
test('6-3.1/2/3, 6-2.4: actual CI definition discovers every current regression and checks generated outputs',()=>{
 const workflow=fs.readFileSync('.github/workflows/ci.yml','utf8');
 assert.match(workflow,/ubuntu-latest/);assert.match(workflow,/node-version: '22'/);assert.match(workflow,/on: \[push, pull_request\]/);
 assert.match(workflow,/npm test/);const pkg=require('../package.json');assert.equal(pkg.scripts.test,'node --test && node tools/render-development-ledger.cjs --check');
 const tests=fs.readdirSync('tests').filter(x=>x.endsWith('.test.cjs'));for(const f of ['foundation-acceptance.test.cjs','social-acceptance.test.cjs','market-acceptance.test.cjs','institutions-acceptance.test.cjs','world-acceptance.test.cjs','save-store.test.cjs','history-archive-store.test.cjs','delivery-acceptance.test.cjs'])assert.ok(tests.includes(f),f);
});
function mapFixture(){
 const city=require('../src/world/city.js').createCity(),s=sim.fresh(),d={dataset:{id:'1'}},q={dataset:{parcel:city.parcels[1].id}};
 const map={innerHTML:'',insertAdjacentHTML(_where,markup){this.innerHTML+=markup},querySelectorAll(selector){return selector==='.district'?[d]:selector==='.parcel'?[q]:[]}};
 const elements={map,mapMode:{value:'population'},mapLegend:{},propertyInfo:{}};
 const context=vm.createContext({el:id=>elements[id],state:s,city,BlackwaterCity:require('../src/world/city.js'),money:n=>String(n),travel:sim.travel,render(){}});
 vm.runInContext(fs.readFileSync('src/ui/map.js','utf8'),context);
 context.renderCity(s.people[0]);return {context,elements,s,d,q,city};
}
test('6-5.1/2/3: actual map renderer shows district metrics, parcel data and click/key travel handlers',()=>{
 const f=mapFixture();assert.match(f.elements.map.innerHTML,/East Docks/);assert.match(f.elements.mapLegend.textContent,/resident count/);
 let stopped=false;f.q.onclick({stopPropagation(){stopped=true}});assert.ok(stopped);assert.match(f.elements.propertyInfo.textContent,/Occupied/);
 const before=f.s.people[0].energy;f.d.onkeydown({key:'Enter',preventDefault(){}});assert.equal(f.s.people[0].place,1);assert.equal(f.s.people[0].energy,before-5);
 f.d.dataset.id='2';f.d.onclick({target:{dataset:{}}});assert.equal(f.s.people[0].place,2);
});
function panel(){return {children:[],style:{},append(x){this.children.push(x)},replaceChildren(){this.children=[]}}}
test('6-5.4/5/6/7/8 and 6-10.3: actual UI functions bind actions, social/event controls, enterprise and journal views',()=>{
 const s=sim.fresh();s.people[1].place=s.people[0].place;s.people[0].cash=1;sim.evaluateEvents(s);
 const ids=['stats','location','actions','journal','people','socialPanel','personalEvents','enterprises','accounts'];
 const elements=Object.fromEntries(ids.map(id=>[id,panel()]));
 const context=vm.createContext({...sim,state:s,city:require('../src/world/city.js').createCity(),BlackwaterCity:require('../src/world/city.js'),el:id=>elements[id],document:{createElement:()=>panel()},money:n=>String(n),renderCity(){}});
 vm.runInContext(fs.readFileSync('src/ui/views.js','utf8'),context);
 context.render();assert.match(elements.stats.textContent,/Day 1/);assert.ok(elements.enterprises.children.length>0);
 const notice=elements.personalEvents.children[0];assert.ok(notice);notice.onclick();assert.equal(s.personalEvents[0].status,'read');
 const contact=elements.socialPanel.children[0];const talk=contact.children.find(x=>x.textContent?.startsWith('Talk privately'));assert.ok(talk);talk.onclick();assert.ok(sim.relationship(s,0,1));assert.match(elements.journal.textContent,/Talk privately/);
 const shelter=elements.actions.children.find(x=>x.textContent?.startsWith(sim.actions.shelter.label));assert.ok(shelter);shelter.onclick();assert.equal(s.day,1);
});
test('6-4.1/2, 6-8.1: static browser entrypoints and all relative scripts exist locally',()=>{
 for(const f of ['index.html','tools/browser-save-smoke.html','tools/browser-archive-smoke.html']){
  const text=fs.readFileSync(f,'utf8');for(const [,src] of text.matchAll(/<script src="([^"]+)"/g)){const file=require('node:path').resolve(require('node:path').dirname(f),src);assert.ok(fs.existsSync(file),f+' '+src);new vm.Script(fs.readFileSync(file,'utf8'));}
  for(const [,script] of text.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script);
 }
});

test('terminal map input and rendered player controls preserve final state', () => {
  const f=mapFixture();f.s.campaignEndDay=1;f.s.day=1;
  const before=JSON.stringify(f.s);
  f.d.onclick({target:{dataset:{}}});
  f.d.onkeydown({key:'Enter',preventDefault(){}});
  assert.equal(JSON.stringify(f.s),before);
  const ids=['stats','location','actions','journal','people','socialPanel','personalEvents','enterprises','accounts'];
  const elements=Object.fromEntries(ids.map(id=>[id,panel()]));
  f.s.people[1].place=f.s.people[0].place;
  f.s.relationships['0:1']={trust:5,debts:{0:12},lastDay:0};
  f.s.personalEvents=[{id:'notice',day:1,text:'Notice',status:'open'}];
  const terminal=JSON.stringify(f.s);
  const context=vm.createContext({...sim,state:f.s,city:f.city,BlackwaterCity:require('../src/world/city.js'),el:id=>elements[id],document:{createElement:()=>panel()},money:n=>String(n),renderCity(){}});
  vm.runInContext(fs.readFileSync('src/ui/views.js','utf8'),context);
  context.render();
  assert.match(elements.stats.textContent,/Campaign ended/);
  assert.ok(elements.actions.children.every(b=>b.disabled));
  assert.ok(elements.personalEvents.children.every(b=>b.disabled));
  for(const b of elements.socialPanel.children.flatMap(g=>g.children).filter(b=>b.onclick))assert.ok(b.disabled);
  for(const b of [...elements.actions.children,...elements.personalEvents.children])b.onclick();
  assert.equal(JSON.stringify(f.s),terminal);
});

test('6-5.9: occupancy map colors match occupied and unoccupied parcels, and land use retains its coloring',()=>{
  const f=mapFixture(),map=f.elements.map;
  const occupied=f.city.parcels.find(q=>q.occupied),vacant=f.city.parcels.find(q=>!q.occupied);
  assert.ok(occupied&&vacant);
  const polygons=()=>Object.fromEntries([...map.innerHTML.matchAll(/<polygon class="parcel" data-parcel="([^"]+)"[^>]* fill="([^"]+)" opacity="([^"]+)"/g)].map(m=>[m[1],{fill:m[2],opacity:m[3]}]));
  f.elements.mapMode.value='occupancy';f.context.renderCity(f.s.people[0]);
  assert.match(f.elements.mapLegend.textContent,/Green: occupied · Ochre: unoccupied/);
  const occupancy=polygons();
  for(const q of f.city.parcels)assert.deepEqual(occupancy[q.id],{fill:q.occupied?'#536d53':'#c6a16b',opacity:'1'});
  f.elements.mapMode.value='land';f.context.renderCity(f.s.people[0]);
  const colors={residential:'#887f6a',industrial:'#79594d',warehouse:'#827d6d',retail:'#a18a5b',commercial:'#9c8b66',garden:'#82936e',agricultural:'#a2a77b',vacant:'#c9c2a7'};
  const land=polygons();for(const q of f.city.parcels)assert.deepEqual(land[q.id],{fill:q.landmarkId?'#854b39':colors[q.landUse]||'#726a58',opacity:q.occupied?'1':'0.45'});
  f.elements.mapMode.value='population';f.context.renderCity(f.s.people[0]);
  const metric=polygons();assert.ok(Object.values(metric).every(v=>v.fill==='#716b5a'));
  f.q.onclick({stopPropagation(){}});assert.match(f.elements.propertyInfo.textContent,/Occupied|Unoccupied/);
});

test('actual compact, save, export and load UI handlers retain complete history and refuse damaged segments',async()=>{
 const {createHistorySession}=require('../src/persistence/history-session.js');
 const archive=require('../src/persistence/history-archive.js'),records=new Map();
 let id=0,broken=false;
 const store={async write(b){records.set(String(++id),structuredClone(b));return String(id)},
   async read(generation){if(broken)throw Error('Missing segment');return {generation,snapshot:await archive.restoreHistory(records.get(generation))}}};
 const f=fixture();f.context.historySession=createHistorySession({store:()=>store,keepDays:2});
 for(let i=0;i<8;i++)sim.act(f.context.state,0,'shelter');
 const exact=JSON.stringify(f.context.state);
 await f.elements.compactHistory.onclick();assert.match(f.elements.notice.textContent,/Archived/);
 assert.ok(f.context.state.ledger.length<JSON.parse(exact).ledger.length);
 await f.elements.save.onclick();assert.equal(f.record().json,exact);
 await f.elements.exportSave.onclick();assert.equal(await backup.decode(f.blob()),exact);
 broken=true;const writes=f.writes();await f.elements.save.onclick();assert.equal(f.writes(),writes);
 await f.elements.load.onclick();assert.equal(JSON.stringify(f.context.state),exact);
 await f.elements.save.onclick();assert.equal(f.writes(),writes+1);
});
