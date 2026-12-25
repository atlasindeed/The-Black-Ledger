const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createHistorySession}=require('../src/persistence/history-session.js');
const archive=require('../src/persistence/history-archive.js');
function loadUI(){
 const html=fs.readFileSync('index.html','utf8'),make=()=>({
  children:[],style:{},value:'',append(...xs){this.children.push(...xs)},replaceChildren(){this.children=[]},
  querySelectorAll(){return []},insertAdjacentHTML(_where,markup){this.innerHTML+=markup},
  showModal(){},close(){},setAttribute(){},removeAttribute(){}
 });
 const els=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],make()]));
 els.mapMode.value='land';els.background.value='dockhand';els.characterName.value='Boswick';
 const panel=make(),records=new Map();let attempts=0,fail=false;
 const session=createHistorySession({store:()=>({
  async write(bundle){attempts++;if(fail)throw Error('quota');records.set(String(attempts),structuredClone(bundle));return String(attempts)},
  async read(id){return {generation:id,snapshot:await archive.restoreHistory(records.get(id))}}
 })});
 const context=vm.createContext({document:{getElementById:id=>els[id],createElement:make,querySelector:()=>panel},window:{},console,session});
 for(const [,src] of html.matchAll(/<script src="([^"]+)"/g)){
   if(src.includes('/storage.js'))vm.runInContext('BlackLedgerHistorySession.createHistorySession=()=>session',context);
   vm.runInContext(fs.readFileSync(src,'utf8'),context,{filename:src});
 }
 const state=()=>vm.runInContext('state',context),step=()=>els.actions.children.find(b=>b.textContent.startsWith('Sleep rough')).onclick();
 return {els,panel,step,state,session,records,attempts:()=>attempts,fail:()=>{fail=true},recover:()=>{fail=false}};
}
test('real action handler opts into a 30-day compaction interval; disabled by default, one attempt per interval',async()=>{
 const ui=loadUI();
 for(let i=0;i<60;i++)await ui.step();
 assert.equal(ui.attempts(),0);
 const before=JSON.stringify(ui.state());
 ui.els.autoCompactHistory.checked=true;
 await ui.els.autoCompactHistory.onchange();
 assert.equal(ui.attempts(),1);
 assert.equal(JSON.stringify(await ui.session.materialize(ui.state())),before);
 for(let i=0;i<29;i++)await ui.step();
 assert.equal(ui.attempts(),1);
 await ui.step();assert.equal(ui.attempts(),2);
 ui.els.autoCompactHistory.checked=false;
 for(let i=0;i<31;i++)await ui.step();
 assert.equal(ui.attempts(),2);assert.equal(ui.panel.inert,false);
});
test('failed scheduled compaction preserves live history, re-enables UI, waits until next interval, then recovers',async()=>{
 const ui=loadUI();ui.els.autoCompactHistory.checked=true;ui.fail();
 for(let i=0;i<60;i++)await ui.step();
 assert.equal(ui.attempts(),1);assert.match(ui.els.notice.textContent,/not removed/);
 assert.ok(ui.state().ledger.length>0);assert.equal(ui.panel.inert,false);
 for(let i=0;i<29;i++)await ui.step();
 assert.equal(ui.attempts(),1);
 ui.recover();await ui.step();assert.equal(ui.attempts(),2);
 assert.match(ui.els.notice.textContent,/Archived/);assert.equal(ui.panel.inert,false);
 assert.ok((await ui.session.materialize(ui.state())).ledger.length>ui.state().ledger.length);
});
