import test from 'node:test';import assert from 'node:assert/strict';
import {sustainedHouseholdDistress as distress} from './civic.mjs';
test('two of three recorded quarter observations support review even after a modest dip',()=>{
 assert.equal(distress(.189,[{hungerRate:.21},{hungerRate:.22}]),true);
 assert.equal(distress(.22,[{hungerRate:.189},{hungerRate:.21}]),true);
});
test('a lone spike, missing observations or incomplete history do not trigger broad review',()=>{
 assert.equal(distress(.22,[{hungerRate:.10},{hungerRate:.19}]),false);
 assert.equal(distress(.22,[{hungerRate:.30}]),false);
 assert.equal(distress(.22,[{}, {hungerRate:.30}]),false);
});
