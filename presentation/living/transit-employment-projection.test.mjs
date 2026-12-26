import test from 'node:test';import assert from 'node:assert/strict';import {transitEmploymentScenario} from './transit-employment-fixture.mjs';
test('actual y60 route employment, local notices, wage decisions and exact terminal/bridge saves',()=>{
 const checkpoint=process.env.TRANSIT_EMPLOYMENT_CHECKPOINT;assert.ok(checkpoint,'Set TRANSIT_EMPLOYMENT_CHECKPOINT to actual pinned y60 save');
 const {fixture}=transitEmploymentScenario(checkpoint,{cli:true});console.log(JSON.stringify(fixture));
});
