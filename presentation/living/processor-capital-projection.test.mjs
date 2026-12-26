import test from 'node:test';import assert from 'node:assert/strict';
import {processorCapitalScenario} from './processor-capital-fixture.mjs';
const checkpoint=process.env.PROCESSOR_CAPITAL_CHECKPOINT;
test('actual y60 local owner consent and shareholder contribution/decline share quote, UI, terminal and CLI save', ()=>{
 assert.ok(checkpoint,'Set PROCESSOR_CAPITAL_CHECKPOINT to the actual pinned y60 checkpoint');
 const {fixture}=processorCapitalScenario(checkpoint,{cli:true});
 console.log(JSON.stringify(fixture));
});
