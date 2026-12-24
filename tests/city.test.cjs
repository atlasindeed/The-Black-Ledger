const assert=require('node:assert/strict');const {createCity,validateCity}=require('../src/world/city.js');const c=createCity();assert.ok(validateCity(c));assert.deepEqual(c,createCity());assert.equal(c.districts.length,8);assert.equal(c.streets.length,64);assert.equal(c.parcels.length,1152);assert.ok(c.parcels.filter(p=>p.occupied).length>=500);console.log('City geography tests passed');
assert.equal(c.landmarks.length,82);assert.equal(new Set(c.landmarks.map(l=>l.parcelId)).size,82);

for(const type of ['department-store','jail','prison','justice','government','fire','health','school','library','finance','shipping','industry','utility','sanitation','post','communications'])assert.ok(c.landmarks.some(l=>l.type===type),type);
