import { provisionBakery } from "../../reboot/provisions.mjs";
// Local source client. All time, reservations and transactions belong to reboot.
import { start, act } from "../../reboot/game.mjs";
import {startCampaign} from "../../reboot/campaign-start.mjs";
import {
  advanceUnits,
  calendar,
  clockUnits,
  UNITS_PER_WEEK,
} from "../../reboot/clock.mjs";
import { sceneFrame, compileSceneSlots } from "../../reboot/scene-presence.mjs";
import { profileProjection, known, venueFor, gender } from "../../reboot/social.mjs";
import { load, save } from "../../reboot/save.mjs";
import { projectPlayer } from "../player-slice/player_projection.mjs";
import { cityMapProjection } from "./city-map.mjs";
import { pathToFileURL } from "node:url";
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const scenes = JSON.parse(
  readFileSync(new URL("plates.json", import.meta.url)),
);
export function step(s) {
  // Let the ordinary scheduler choose for everyone, including the protagonist.
  // Only game.act owns weekly settlement.
  if ((clockUnits(s) + 1) % UNITS_PER_WEEK === 0) act(s, "next");
  else
    advanceUnits(
      s,
      () => {
        throw Error("Unexpected settlement");
      },
      1,
    );
}
export function opening(key, proof = false) {
  if (key === "life") { assert(!proof); return startCampaign(); }
  const s = start();
  assert(scenes[key]?.demo !== false, "Choose Your life to arrive at a workplace");
  for (const command of scenes[key][proof ? "proof" : "route"]) act(s, command);
  if (!proof) step(s);
  return s;
}
export function validate(f) {
  const { presence: p, layout: l } = f;
  assert.equal(f.schema, "blackwater.scene-frame.v1");
  assert(["player", "developer"].includes(f.mode));
  assert.equal(l.unit, p.unit);
  assert.equal(l.venue, p.venue);
  const slots = compileSceneSlots(f.templateId),
    used = [],
    ids = new Set(p.people.map((x) => x.actorId));
  assert.equal(ids.size, p.people.length);
  if (f.mode === "player") assert(ids.has(p.viewerId));
  for (const a of p.people)
    assert(
      a.artAnchorOnly &&
        a.from <= p.unit &&
        a.until > p.unit &&
        a.ward === p.ward &&
        a.venue === p.venue &&
        (a.identityKnown || a.name === null),
    );
  for (const x of l.posed) {
    const slot = slots.find((t) => t.id === x.slotId);
    assert(
      ids.delete(x.actorId) && x.illustrative && slot?.poses.includes(x.pose),
    );
    assert.deepEqual(x.anchor, slot.anchor);
    assert.equal(x.layer, slot.layer);
    const person = p.people.find((a) => a.actorId === x.actorId);
    assert(!slot.actions || slot.actions.includes(person.action));
    for (const t of used)
      assert(
        Math.hypot(
          t.anchor[0] - slot.anchor[0],
          t.anchor[1] - slot.anchor[1],
        ) >=
          t.radius + slot.radius,
      );
    used.push(slot);
  }
  assert.deepEqual([...ids].sort(), [...l.omitted].sort());
}
// A life is one actual save. Art plates are selected from compatible live
// reservations, never from a button that moves the player or creates a crowd.
export function currentPlate(s) {
  const p = s.people[s.playerId], hud = projectPlayer(s, calendar);
  const current = p.schedule?.current;
  // This is a real occupied site, not the fixed reference plate's site.
  // Scene lookup is by the current reservation and compatible artwork; the
  // authored model must not describe a different tenant after a conversion.
  if (current && current.start <= clockUnits(s) && current.until > clockUnits(s)) {
    for (const [key,cfg] of Object.entries(scenes)) {
      const binding=cfg.binding;
      if (!binding) continue;
      let scope=null;
      if (binding.venue==="workplace" && current.action==="work") {
        const firm=s.firms[current.firm];
        const site=s.propertySites.sites.find(t=>t.occupant===firm?.id);
        const sign=hud.signs.find(t=>t.id===firm?.id && t.nearby && t.type===binding.signType);
        const personallyKnown=binding.ownWork && firm && (p.job===firm.id || firm.owner===p.id);
        if (firm && !firm.closed && site && (sign || personallyKnown) && firm.market===binding.market && (!binding.authoredSign || sign?.name===binding.authoredSign) && site.ward===s.wards[p.locationWard].name)
          scope={ward:p.locationWard,venue:"workplace",siteId:site.id,templateId:cfg.scope.templateId};
      } else if (binding.venue===current.venue && binding.ward===p.locationWard)
        scope={...cfg.scope,ward:p.locationWard};
      if (!scope) continue;
      const candidate=view(s,key,false,scope);
      if (!candidate.away) return {...candidate,plate:key};
    }
  }
  const action = current && current.start <= clockUnits(s) && current.until > clockUnits(s) ? current.action : null;
  return {clock:hud.clock,title:hud.location.name,away:true,plate:null,ownActivity:action};
}
export function view(s, key, proof = false, scopeOverride = null) {
  if (key === "life") { assert(!proof); return currentPlate(s); }
  const cfg = scenes[key];
  assert(cfg && (proof || cfg.demo !== false || scopeOverride), "Choose Your life to arrive at a workplace");
  const me = s.people[s.playerId],
    hud = projectPlayer(s, calendar);
  const scope = scopeOverride ?? cfg.scope;
  let f;
  try {
    f = sceneFrame(s, {
      ...scope,
      mode: proof ? "developer" : "player",
      viewerId: proof ? null : me.id,
      ...(scopeOverride ? {focusActorId:me.id} : {}),
    });
  } catch (e) {
    if (!proof && e.message.includes("no current reservation"))
      return { clock: hud.clock, title: hud.location.name, away: true };
    throw e;
  }
  validate(f);
  const site = s.propertySites.sites.find((t) => t.id === f.presence.siteId);
  const firm = s.firms[site?.occupant];
  const sign = hud.signs.find((t) => t.id === firm?.id && t.nearby);
  const personallyKnown = !!(scopeOverride && cfg.binding?.ownWork && firm && (me.job===firm.id || firm.owner===me.id));
  if(scopeOverride && cfg.binding?.venue==="workplace") {
    assert(firm?.market===cfg.binding.market && !firm.closed);
    assert(personallyKnown || (sign?.type===cfg.binding.signType && (!cfg.binding.authoredSign || sign.name===cfg.binding.authoredSign)));
  }
  const title = site
    ? ((proof || personallyKnown ? firm?.name : sign?.name) ?? "Workshop")
    : cfg.title;
  // Scene-frame remains canonical. A smaller, authored room has a fixed
  // number of checked art-only placements; never stack bodies in furniture.
  const artSlots=cfg.artSlots;
  if (artSlots) {
    assert(artSlots.every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)));
    for(let i=0;i<artSlots.length;i++)for(let j=0;j<i;j++)
      assert(Math.hypot(artSlots[i][0]-artSlots[j][0],artSlots[i][1]-artSlots[j][1])>=.86);
  }
  const visible = artSlots ? f.layout.posed.slice(0,artSlots.length) : f.layout.posed;
  const actors = visible.map((x,i) => {
    const a = f.presence.people.find((t) => t.actorId === x.actorId),
      q = s.people[x.actorId];
    const meet =
      !proof &&
      q !== me &&
      q.age >= 18 &&
      !!q.rep &&
      !known(me, q) &&
      venueFor(s, q) === s.social.location &&
      s.social.location === scope.venue;
    const appearance = profileProjection(s, me, q)?.appearance;
    const observed = appearance
      ? [appearance.ageBand, appearance.gender, "·", appearance.dress].join(" ")
      : a.identityKnown
        ? "Known by name"
        : "No introduction yet";
    return {
      ...x,
      ...(artSlots ? {artAnchor:artSlots[i]} : {}),
      look: appearance?.gender ?? gender(q),
      label: a.name ?? "A stranger",
      activity: a.action,
      detail: proof
        ? firm?.owner === q.id
          ? "Proprietor"
          : "Recorded reservation"
        : q === me
          ? "You"
          : observed,
      meet,
    };
  });
  // Send only the camera packet, never a save or private reservation fields.
  return {
    schema: f.schema,
    mode: f.mode,
    template: f.templateId,
    clock: hud.clock,
    title,
    actors,
    site: site?.id,
    building: site?.buildingId,
    district: s.wards[scope.ward].name,
    omitted: f.layout.omitted.length+f.layout.posed.length-visible.length,
    ...(proof && firm?.market === "bread" && !firm.closed
      ? { loaves: firm.loaves ?? 0 }
      : {}),
    canBuy:
      !proof &&
      sign?.type === "bakery" &&
      sign.open &&
      provisionBakery(s, me) === firm,
  };
}
// The existing player-slice controls issue these same local orders.
export function dayOrder(s, action, arg) {
  if(action==="refresh")return "Current life refreshed.";
  const before = projectPlayer(s, calendar);
  const commands = { eat: "eat", sleep: "sleep 8h", rentroom: "rentroom", market: "go market", wait4h: "idle 4h" };
  let line;
  if (Object.hasOwn(commands, action)) line = commands[action];
  else if (
    action === "walk" &&
    before.districts.some((w) => String(w.id) === arg)
  )
    line = "walk " + arg;
  else if (
    ["work", "apply"].includes(action) &&
    before.signs.some((b) => String(b.id) === arg && b.open && b.nearby) &&
    s.firms[arg]?.illicit === false
  )
    line = action + " " + arg;
  else if (
    action === "buybread" &&
    before.signs.some((b) => b.type === "bakery" && b.open && b.nearby)
  )
    line = "buybread 1";
  else throw Error("Select a nearby observed sign or a valid destination.");
  const result = act(s, line);
  return result?.forcedRest ? "You needed rest." : "Action resolved.";
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [key, cmd, file, arg, saveMode] = process.argv.slice(2);
  try {
    assert(key === "life" || (Object.hasOwn(scenes, key) && scenes[key].demo !== false));
    if(saveMode==="existing")assert(existsSync(file)&&cmd!=="new"&&cmd!=="proof","Selected life save is missing");
    assert(key !== "life" || cmd !== "proof");
    const proof = cmd === "proof";
    const s =
      proof || cmd === "new" || !existsSync(file)
        ? opening(key, proof)
        : load(file);
    let receipt = "";
    const me = s.people[s.playerId],
      before = me.cash;
    if (cmd.startsWith("day-") && !proof)
      receipt = dayOrder(s, cmd.slice(4), arg);
    else if (cmd === "step") step(s);
    else if (cmd === "meet") {
      assert(
        view(s, key).actors?.some((x) => x.actorId === Number(arg) && x.meet),
      );
      act(s, "meet " + Number(arg));
      if (known(me, s.people[arg]))
        receipt = "Introduced to " + s.people[arg].name + ".";
    } else if (cmd === "bread") {
      assert(view(s, key).canBuy);
      act(s, "buybread 1");
      if (before > me.cash)
        receipt =
          "Bought bread for " +
          (before - me.cash) +
          "d. You have " +
          me.cash +
          "d left.";
    } else assert(["new", "proof", "resume"].includes(cmd));
    const packet = view(s, key, proof);
    if (!proof) {
      packet.player = projectPlayer(s, calendar);
      packet.cityMap = cityMapProjection(s, packet);
      save(s, file);
    }
    console.log(JSON.stringify({ ...packet, receipt }));
  } catch (e) {
    console.log(
      JSON.stringify({
        error:
          e.code === "ERR_ASSERTION"
            ? "Scene unavailable. Reload the current life."
            : e.message,
      }),
    );
  }
}
