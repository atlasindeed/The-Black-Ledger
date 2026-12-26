// Compare a fresh ledger-proof run with the physical Godot button run.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {census} from '../../reboot/game.mjs';
const [reference,capture,years]=process.argv.slice(2);
const read=file=>readFileSync(file,'utf8');
const trace=JSON.parse(read(reference+'/trace.json'));
const clicks=read(capture+'/buttons.jsonl').trim().split('\n').map(x=>JSON.parse(x));
assert.equal(clicks.length,trace.length+1);
for(const [index,x] of trace.entries()){
 const click=clicks[index],next=clicks[index+1];
 assert.equal(click.unit,x.unit);
 assert.equal(click.order.line,x.line);
 assert.equal(next.cash,x.cash);
 assert.equal(next.receipt,x.receipt);
 const file=read(capture+'/'+String(x.unit).padStart(3,'0')+'.json');
 assert.ok(file===read(reference+'/'+x.unit+'.json'),'save mismatch at '+x.unit);
 assert.equal(census(JSON.parse(file)).money,6033006);
}
assert.ok(read(reference+'/life.json')===read(capture+'/life.json'));
const at=n=>JSON.parse(read(capture+'/'+n+'.json'));
const shift=at(436).people[0].dutyRecords[0];
assert.equal(shift.employerOpening-shift.employerClosing,shift.workerNet);
assert.equal(shift.workerNet,12);
assert.equal(shift.consequence.heatChange,2);
assert.equal(at(442).firms[12].cash-at(440).firms[12].cash,3);
assert.equal(at(442).people[0].foodStock,1);
assert.equal(at(444).people[0].foodStock,0);
const snapshots=JSON.parse(read(years+'/years.json'));
assert.equal(snapshots.length,17);
for(const [i,row] of snapshots.entries()){
 assert.equal(row.elapsed,i*13);
 assert.equal(row.money,6033006);
 assert.equal(row.occupied,row.plots.filter(x=>x.open).length);
 if(i%4===0){
  const state=JSON.parse(read(years+'/year-'+i/4+'.json'));
  assert.equal(row.population,census(state).population);
  for(const plot of row.plots){
   const site=state.propertySites.sites.find(x=>x.id===plot.id);
   assert.equal(site.occupant,plot.occupant);
   assert.equal(state.firms[site.occupant]?.market??null,plot.purpose);
  }
 }
}
console.log('PASS all 25 orders, intermediate saves, end save, paid wage, heat, food, 17 samples and 5 annual registers');
