import test from "node:test";
import assert from "node:assert/strict";
import {start,census} from "./game.mjs";
import {startCampaign} from "./campaign-start.mjs";
import {save,load} from "./save.mjs";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
test("new public campaigns share deterministic startup, financial state and enabled world policy",()=>{
 const baseline=start(),a=startCampaign(),b=startCampaign();
 assert.deepEqual(a,b);
 assert.equal(census(a).money,census(baseline).money);
 assert(a.criminalMarkets&&a.associationWorld.enabled&&a.premiseWorld.enabled&&a.incidentResponsePolicy);
 assert.deepEqual(startCampaign(1851,{fullWorld:false}),baseline);
 const dir=mkdtempSync(join(tmpdir(),"public-start-"));
 try{
  const path=join(dir,"life.json");save(a,path);assert.deepEqual(load(path),a);
  save(baseline,path);assert.deepEqual(load(path),baseline);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
