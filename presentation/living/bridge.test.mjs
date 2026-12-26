import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { load, save } from "../../reboot/save.mjs";
import { act, census } from "../../reboot/game.mjs";
import { sceneFrame } from "../../reboot/scene-presence.mjs";
import { opening, view, validate, step, dayOrder } from "./bridge.mjs";

test("Cobb owner, stock, closure and vacancy follow registered occupancy", () => {
  const s = opening("bakery", true),
    b = s.firms[12],
    f = view(s, "bakery", true);
  assert.equal(f.site, "site:3:01");
  assert.equal(f.building, "building:3:01");
  assert.deepEqual(
    f.actors.map((a) => a.actorId),
    [b.owner],
  );
  assert.equal(f.loaves, b.loaves);
  b.closed = 1;
  assert.equal(view(s, "bakery", true).actors.length, 0);
  b.closed = 0;
  s.propertySites.sites.find((x) => x.id === f.site).occupant = null;
  assert.equal(view(s, "bakery", true).actors.length, 0);
});
test("Sunday art study contains exactly the real paused cast and rejects corrupted staging", () => {
  const s = opening("market", true),
    f = view(s, "market", true);
  const raw = sceneFrame(s, { ward: 3, venue: "market", mode: "developer" });
  assert.equal(raw.presence.people.length, 39);
  assert.deepEqual(
    f.actors.map((x) => x.actorId),
    raw.presence.people.map((x) => x.actorId),
  );
  const bad = structuredClone(raw);
  bad.layout.posed[1].actorId = bad.layout.posed[0].actorId;
  assert.throws(() => validate(bad));
  raw.layout.posed[0].anchor[0] += 1;
  assert.throws(() => validate(raw));
});
for (const key of ["bakery", "market"])
  test(
    key + " paused player view survives disk, inspection, departure and return",
    (t) => {
      const dir = mkdtempSync(tmpdir() + "/plates-");
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      const s = opening(key),
        before = structuredClone(s),
        f = view(s, key);
      assert.deepEqual(s, before);
      assert.equal(f.mode, "player");
      assert.equal(f.omitted, 0);
      assert(
        !/untrackedInWard|trust|loaves|purpose|health|traits/.test(
          JSON.stringify(f),
        ),
      );
      save(s, dir + "/s");
      const r = load(dir + "/s");
      assert.deepEqual(view(r, key), f);
      if (key === "market") {
        assert.equal(f.actors.length, 40);
        const q = f.actors.find((a) => a.meet);
        assert.equal(q.label, "A stranger");
        assert(!JSON.stringify(f).includes(r.people[q.actorId].name));
        act(r, "meet " + q.actorId);
        assert(view(r, key).away);
        step(r);
        const after = view(r, key).actors.find((a) => a.actorId === q.actorId);
        assert.equal(after.label, r.people[q.actorId].name);
        assert(!after.meet);
      } else {
        assert(f.canBuy);
        const cash = r.people[0].cash,
          loaves = r.firms[12].loaves;
        act(r, "buybread 1");
        assert.equal(r.people[0].cash, cash - 3);
        assert.equal(r.firms[12].loaves, loaves - 1);
        assert(view(r, key).away);
        step(r);
        assert(!view(r, key).away);
        act(r, "idle 10h");
        assert(view(r, key).away);
      }
    },
  );

test("daybook rechecks acquired signs and uses ordinary personal inventory", async () => {
  const { dayOrder } = await import("./bridge.mjs");
  const s = opening("bakery"),
    p = s.people[s.playerId];
  const snapshot = structuredClone(s);
  assert.throws(() => dayOrder(s, "work", "0"));
  assert.deepEqual(s, snapshot);
  const count = p.foodStock || 0;
  dayOrder(s, "buybread");
  assert.equal(p.foodStock, count + 1);
  dayOrder(s, "eat");
  assert.equal(p.foodStock, count);
});

test("single life starts with sixpence, selects only current reservation, and carries work, food and introductions across both plates", (t) => {
  const dir = mkdtempSync(tmpdir() + "/living-life-");
  t.after(() => rmSync(dir, {recursive:true,force:true}));
  let s=opening("life"), p=s.people[s.playerId];
  const money=census(s).money;
  const d=(action,arg="")=>dayOrder(s,action,arg);
  const before=structuredClone(s);
  assert.equal(p.cash,6);
  assert.equal(view(s,"life").plate,null);
  assert.deepEqual(s,before);
  d("walk","3");
  d("work","12");d("work","12");d("apply","12");
  d("rentroom");d("sleep");
  for(let i=0;i<3;i++)d("wait4h");
  step(s);
  let f=view(s,"life");
  assert.equal(f.plate,"bakery");
  assert.equal(f.site,"site:3:01");
  assert.equal(f.actors.length,2);
  let cash=p.cash;
  assert(f.canBuy);
  act(s,"buybread 1");
  assert.equal(p.cash,cash-3);
  assert.equal(p.foodStock,1);
  assert.equal(view(s,"life").plate,null);
  d("eat");
  assert.equal(p.foodStock,0);
  assert.equal(p.residence.kind,"rented");
  save(s,dir+"/one-life");
  const saved=structuredClone(s);s=load(dir+"/one-life");p=s.people[s.playerId];
  assert.deepEqual(s,saved);
  for(let i=0;i<40&&s.clock.units<6*96;i++){
    const hour=Math.floor((s.clock.units%96)/4);
    d(hour>=20||hour<5?"sleep":"wait4h");
  }
  d("wait4h");d("market");
  for(let i=0;i<12;i++){
    step(s);f=view(s,"life");
    if(f.plate==="market"&&f.actors.length===40)break;
  }
  assert.equal(f.plate,"market");assert.equal(f.actors.length,40);
  assert.equal(p.cash,cash-3);assert.equal(p.residence.kind,"rented");
  const stranger=f.actors.find(a=>a.actorId===4&&a.meet);
  assert(stranger);assert.equal(stranger.label,"A stranger");
  assert(!JSON.stringify(f).includes(s.people[4].name));
  const frozen=structuredClone(s);assert.deepEqual(view(s,"life"),f);assert.deepEqual(s,frozen);
  act(s,"meet 4");assert.equal(view(s,"life").plate,null);step(s);
  assert.equal(view(s,"life").actors.find(a=>a.actorId===4).label,s.people[4].name);
  save(s,dir+"/one-life");const r=load(dir+"/one-life");assert.deepEqual(view(r,"life"),view(s,"life"));
  assert.equal(census(r).money,money);
});

test("workplace art follows actual current occupied site and does not mislabel a converted tenant", () => {
 const s=opening("bakery"), p=s.people[s.playerId];
 const before=structuredClone(s);
 assert.equal(view(s,"life").site,"site:3:01");
 assert.deepEqual(s,before);
 // Registry-only fixture: renderer must use the occupied site's ID rather
 // than the original reference plate. This doesn't claim a built relocation.
 const original=s.propertySites.sites.find(t=>t.id==="site:3:01");
 const vacancy=s.propertySites.sites.find(t=>t.ward===original.ward && t.occupant==null);
 assert(vacancy);original.occupant=null;vacancy.occupant=12;
 assert.equal(view(s,"life").site,vacancy.id);
 s.firms[12].market="cloth";
 assert.equal(view(s,"life").plate,null);
 s.firms[12].market="bread";s.firms[12].closed=1;
 assert.equal(view(s,"life").plate,null);
});

for(const [id,house,key,site] of [[0,1,"tavern","site:1:00"],[2,2,"warehouse","site:1:01"],[3,1,"gaming","site:5:00"]]){
 test("actual existing "+key+" employment is visible only to its own working actor", () => {
  const s=opening("life"),p=s.people[s.playerId];
  assert.equal(view(s,"life").plate,null);
  for(const cmd of ["work "+id,"work "+id,"join "+house,"apply "+id,"rentroom","sleep 8h","idle 12h"])act(s,cmd);
  step(s);
  const f=view(s,"life");
  assert.equal(f.plate,key);assert.equal(f.site,site);assert.equal(f.title,s.firms[id].name);
  assert.equal(p.job,id);assert(f.actors.some(a=>a.actorId===p.id));
  assert(f.actors.every(a=>a.activity==="work"&&a.artAnchor?.length===3));
  assert(!/loaves|privateStock|profit|traits|health|trust/.test(JSON.stringify(f)));
  const prior=structuredClone(s);assert.deepEqual(view(s,"life"),f);assert.deepEqual(s,prior);
  // An unrelated actor with no actual workplace knowledge cannot open this view.
  p.job=null;assert.equal(view(s,"life").plate,null);
 });
}

test("fresh Your life uses the exact shared full-world campaign startup",async()=>{
 const {startCampaign}=await import("../../reboot/campaign-start.mjs");
 const fresh=opening("life");
 assert.deepEqual(fresh,startCampaign());
 assert(fresh.criminalMarkets&&fresh.associationWorld.enabled&&fresh.premiseWorld.enabled&&fresh.incidentResponsePolicy);
});

test("only a current inspected counter can stage the serving actor and goods", async () => {
  const {startPrototype}=await import("../../reboot/prototype-profile.mjs");
  const {street}=await import("./ledger.mjs");
  const {calendar}=await import("../../reboot/clock.mjs");
  const {projectPlayer}=await import("../player-slice/player_projection.mjs");
  const s=startPrototype(1851);
  const snapshot=()=>street(s,projectPlayer(s,calendar));
  const money=census(s).money;
  act(s,"go market");
  act(s,"sleep 8h");
  const baseline=structuredClone(s);
  const square=snapshot();
  assert.deepEqual(s,baseline);
  assert.equal(square.service,null);
  assert.deepEqual(square.cast.slice(1).map(a=>a.actorId),square.people.map(a=>a.id));
  assert(square.market);
  assert.equal(square.people.length,0);
  assert.throws(()=>dayOrder(s,"localbuy","12 1"));
  assert.deepEqual(s,baseline);
  dayOrder(s,"inspectcounter","12");
  const quote=snapshot();
  assert.equal(quote.people.length,5);
  assert.deepEqual(quote.cast.slice(1).map(a=>a.actorId),quote.people.map(a=>a.id));
  assert.equal(quote.service.clerk.actorId,13);
  assert.equal(quote.service.firm,12);
  assert(!quote.cast.some(a=>a.actorId===13));
  assert.deepEqual(Object.keys(quote.service.clerk).sort(),["actorId","look","wardrobe"]);
  assert.equal(s.clock.units,37);
  const actual=structuredClone(s);
  dayOrder(s,"localbuy","12 1");
  act(actual,"localbuy 12 1");
  assert.deepEqual(s,actual);
  assert.equal(s.people[s.playerId].cash,3);
  assert.equal(s.firms[12].loaves,15);
  assert.equal(census(s).money,money);
  act(s,"idle 4h");
  assert.equal(snapshot().service,null);
});
