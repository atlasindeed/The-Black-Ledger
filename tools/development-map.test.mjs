import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {counts,hierarchy,layout,renderSvg,renderIndex,validate,states} from './render-development-map.mjs';
const data=JSON.parse(readFileSync(fileURLToPath(new URL('../docs/development-map.json',import.meta.url)),'utf8'));

test('every named acceptance unit contributes once and groups roll up exactly',()=>{
  validate(data,true);
  const tree=hierarchy(data);
  const all=data.groups.flatMap(g=>g.units);
  assert.equal(tree.value,all.length);
  for(const g of tree.children){
    assert.equal(g.value,g.children.length);
    assert.equal(g.children.reduce((sum,u)=>sum+u.value,0),g.value);
  }
  assert.equal(counts(all).total,all.length);
});

test('changing one leaf updates its color, parent count and evidence index without changing hierarchy or area',()=>{
  const original=structuredClone(data), modified=structuredClone(data);
  const group=modified.groups.find(g=>g.units.some(u=>u.status!=='verified'));
  const unit=group.units.find(u=>u.status!=='verified'), previous=structuredClone(group.units);
  unit.status='verified';
  unit.evidence='Illustrative test: the scoped acceptance has now passed.';
  assert.equal(counts(group.units).verified,counts(previous).verified+1);
  assert.equal(counts(group.units).total,counts(previous).total);
  const before=renderSvg(original), after=renderSvg(modified);
  assert.notEqual(before,after);
  assert.ok(after.includes(counts(group.units).verified+' demonstrated · '+(group.units.length-counts(group.units).verified)+' other records'));
  const tile=svg=>svg.split('id="unit-'+unit.id+'"')[1].split('</g>')[0];
  assert.ok(tile(after).includes('fill="'+states.verified.color+'"'));
  assert.ok(!tile(before).includes('fill="'+states.verified.color+'"'));
  assert.ok(renderIndex(modified).includes(unit.evidence));
  const boxes=map=>layout(map,1240,664).descendants().map(n=>[n.x0,n.x1,n.y0,n.y1]);
  assert.deepEqual(boxes(original),boxes(modified));
});

test('adding a scoped unit expands its group, not unlabelled parent filler',()=>{
  const modified=structuredClone(data);
  const last=modified.groups.at(-1);
  last.units.push({...last.units[0],id:'test-new-unit',name:'New fixture',status:'planned'});
  const oldTree=hierarchy(data),newTree=hierarchy(modified);
  assert.equal(newTree.value,oldTree.value+1);
  assert.equal(newTree.children.at(-1).value,oldTree.children.at(-1).value+1);
  assert.equal(newTree.leaves().length,newTree.value);
  const oldArea=oldTree.children.at(-1).value/oldTree.value;
  const newArea=newTree.children.at(-1).value/newTree.value;
  assert.ok(newArea>oldArea);
  assert.ok(renderSvg(modified).includes('id="unit-test-new-unit"'));
});

test('missing evidence, duplicate IDs, unrecognized status and guessed weights are rejected',()=>{
  for(const change of [
    m=>m.groups[0].units[0].evidence='',
    m=>m.groups[0].units[0].source='../not-a-real-report.md',
    m=>m.groups[0].units[0].id=m.groups[0].units[1].id,
    m=>m.groups[0].units[0].status='finished',
    m=>m.groups[0].weight=20
  ]){
    const modified=structuredClone(data);
    change(modified);
    assert.throws(()=>validate(modified,true));
  }
});

test('review-state evidence identifies open PR checkpoints without claiming they are main',()=>{
  if(!data.review){
    assert.ok(!renderSvg(data).includes('REVIEW STACK MAP'));
    assert.ok(!renderIndex(data).includes('Review-stack view, not merged'));
    assert.ok(data.groups.flatMap(g=>g.units).every(u=>u.source.startsWith('../')));
    return;
  }
  const svg=renderSvg(data),index=renderIndex(data);
  assert.ok(svg.includes('REVIEW STACK MAP'));
  assert.ok(svg.includes('not merged.'));
  assert.ok(index.includes('Review-stack view, not merged'));
  for(const n of data.review.checkpoints)assert.ok(index.includes('https://github.com/atlasindeed/VCS/pull/'+n));
  const modified=structuredClone(data);
  modified.groups[0].units[0].source='https://github.com/atlasindeed/VCS/pull/9999999';
  assert.throws(()=>validate(modified,true));
});


test('release gate statuses do not follow evidence tile counts or pretend to be completion percentages',()=>{
  validate(data,true);
  const r=data.readiness; assert.ok(r); assert.ok(r.stage.includes('not release-ready'));
  const svg=renderSvg(data),index=renderIndex(data);
  assert.ok(svg.indexOf('id="gate-')<svg.indexOf('id="unit-'));
  assert.ok(svg.includes('NOT A COMPLETION CHART'));
  assert.ok(index.includes('No completion percentage is inferred'));
  const modified=structuredClone(data);
  for(const u of modified.groups.flatMap(g=>g.units))u.status='verified';
  const allProven=renderSvg(modified);
  const gatePanel=s=>s.slice(s.indexOf('id="gate-'),s.indexOf('IMPLEMENTATION EVIDENCE'));
  assert.equal(gatePanel(svg),gatePanel(allProven));
  assert.ok(allProven.includes(r.gates.filter(g=>g.status==='open').length+' release gates open'));
  modified.readiness.percent=95; assert.throws(()=>validate(modified,true));
});
