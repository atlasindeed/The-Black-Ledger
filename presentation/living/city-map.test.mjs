import test from "node:test";
import assert from "node:assert/strict";
import {start,act} from "../../reboot/game.mjs";
import {cityMapProjection} from "./city-map.mjs";
import {opening,view,step} from "./bridge.mjs";
test("public map projects exact registered geometry without revealing hidden current tenants",()=>{
 const s=start(),copy=structuredClone(s),m=cityMapProjection(s);
 assert.equal(m.schema,"blackwater.city-diagram.v1");
 assert.equal(m.plots.length,64);assert.equal(m.wards.length,8);assert.equal(m.ward,2);
 assert.deepEqual(m.adjacent,[1,3]);
 assert.equal(m.crossings.length,1);assert.equal(m.crossings[0].kind,"crown");
 for(const p of m.plots){assert.deepEqual(p.bounds,s.spatialLayout.plots[p.siteId].bounds);assert(!Object.hasOwn(p,"occupant"));assert(!p.observed)}
 assert(!JSON.stringify(m).includes("Night Jar"));assert.deepEqual(s,copy);
});
test("fresh acquired public sign binds actual site; stale memory remains ward-level without revealing changed tenant",()=>{
 const s=start();act(s,"walk 3");let m=cityMapProjection(s);
 assert.equal(m.ward,3);assert.equal(m.plots.find(p=>p.siteId==="site:3:01").observed.name,"Cobb Bakery");
 step(s);m=cityMapProjection(s);assert.equal(m.plots.filter(p=>p.observed).length,0);assert(m.remembered.some(x=>x.name==="Cobb Bakery"));
 const site=s.propertySites.sites.find(p=>p.id==="site:3:01");site.occupant=null;
 const other=s.propertySites.sites.find(p=>p.ward===site.ward&&p.occupant==null&&p.id!==site.id);other.occupant=12;
 m=cityMapProjection(s);assert.equal(m.plots.filter(p=>p.observed).length,0);assert(m.remembered.some(x=>x.name==="Cobb Bakery"));
});
test("personally present workplace can be identified without exposing other firms",()=>{
 const s=opening("bakery"),f=view(s,"life"),copy=structuredClone(s),m=cityMapProjection(s,f);
 assert.equal(m.plots.find(p=>p.siteId===f.site).observed.source,"present at workplace");
 assert.deepEqual(s,copy);assert(!JSON.stringify(m).includes("Night Jar"));
});

test("a fabricated scene label cannot change public map knowledge",()=>{
 const s=start(),m=cityMapProjection(s,{schema:"blackwater.scene-frame.v1",mode:"player",site:"site:1:00",clock:{unit:0},actors:[{actorId:0}],title:"secret"});
 assert(!JSON.stringify(m).includes("secret"));assert(m.plots.every(p=>!p.observed));
});
