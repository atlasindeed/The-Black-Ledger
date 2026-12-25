const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('src/ui/views.js','utf8');
const source=html.slice(0,html.indexOf('function render()'));assert.ok(source);
const recent=vm.runInNewContext(source+';recentLedgerRows');
const reference=(rows,name,limit=5)=>rows.filter(e=>e.person===name).slice(-limit).reverse();
test('actual UI helper preserves reverse insertion order and exact name matching',()=>{
 assert.match(html,/recentLedgerRows\(state\.ledger,\s*p\.name,\s*5,/);
 const entries=Array.from({length:200},(_,i)=>({person:i%13?'Boswick':'boswick',day:i%7,amount:i}));
 for(const name of ['Boswick','boswick','Nobody'])for(const n of [1,5,100])assert.equal(JSON.stringify(recent(entries,name,n)),JSON.stringify(reference(entries,name,n)));
 assert.equal(JSON.stringify(recent([], 'Boswick')),'[]');
 assert.equal(JSON.stringify(recent(entries,'Boswick',0)),'[]');
});
test('dense recent rows stop scanning immediately; sparse rows still match the legacy view',()=>{
 const rows=Array.from({length:457170},(_,i)=>({person:i%13?'Other':'Boswick',amount:i}));
 let reads=0;
 const observed=new Proxy(rows,{get(target,key){if(/^\d+$/.test(String(key)))reads++;return Reflect.get(target,key)}});
 assert.equal(JSON.stringify(recent(observed,'Boswick')),JSON.stringify(reference(rows,'Boswick')));
 assert.ok(reads<70,reads);
 assert.equal(JSON.stringify(recent(rows,'Missing')),JSON.stringify(reference(rows,'Missing')));
});
