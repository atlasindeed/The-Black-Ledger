const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const inv=require('../docs/architecture-inventory.json'),src=fs.readFileSync('./tools/render-development-ledger.cjs','utf8');
const block=src.slice(src.indexOf('function renderWorkIndex('),src.indexOf('function deriveRegistry('));
const render=vm.runInNewContext(block+';renderWorkIndex',{fs,path,root:path.resolve(__dirname,'..')});
const leaves=n=>n.children?n.children.flatMap(leaves):[n];
const rows=a=>a.capabilities.flatMap(c=>c.workTree.flatMap(leaves));
test('every domain leaf owns a positive scope and explicit, traceable acceptance contract',()=>{
 const all=rows(inv),ids=new Set(all.map(n=>n.id));assert.equal(ids.size,all.length);
 assert.ok(all.every(n=>n.weight>0&&n.acceptance&&n.weightRationale&&n.sources.length&&n.verification.sourceRevision));
 const report=render(inv);assert.match(report,/Acceptance evidence by domain/);assert.match(report,/Known failed acceptance contracts/);
 assert.ok(all.every(n=>report.includes('**'+n.id+' —')));
});
test('tracker refuses new uncontracted leaf, duplicate ID, impossible verified state and missing source/test',()=>{
 const changes=[
  a=>delete rows(a)[0].acceptance,
  a=>rows(a)[1].id=rows(a)[0].id,
  a=>{const n=rows(a)[0];n.status='verified';n.verification.result='not-run'},
  a=>rows(a)[0].sources=['missing-file.js:nonexistent'],
  a=>rows(a)[0].verification.tests=['missing.test.cjs']
 ];
 for(const change of changes){const a=structuredClone(inv);change(a);assert.throws(()=>render(a));}
});
test('parent verified-scope label includes unknown weight in denominator, not just assessed leaves',()=>{
 const recursive=vm.runInNewContext(src.slice(src.indexOf('function renderRecursiveAudit('),src.indexOf('function renderWorkIndex('))+';renderRecursiveAudit');
 const sample={capabilities:Array.from({length:6},(_,i)=>({id:(i+1)+'-1',name:'Capability '+i,workTree:[{id:(i+1)+'-1.a',name:'Verified leaf',weight:1,status:'verified',evidence:'test pass'},{id:(i+1)+'-1.b',name:'Unknown leaf',weight:3,status:'unassessed',evidence:'pending'}]}))};
 const svg=recursive(sample);assert.match(svg,/Foundation · V 25%/);assert.match(svg,/verified scope weight 25% of full provisional area/);assert.match(svg,/V includes unknown scope in denominator/);
});
