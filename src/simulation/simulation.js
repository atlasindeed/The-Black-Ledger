const districts = ['Old Borough', 'East Docks', 'The Rookery', 'Market Ward', 'Iron Quarter', 'West End', 'Northfields', 'Southbank'];
const backgrounds = {
  "dockhand": {
    "label": "Dockhand",
    "cash": 42,
    "place": 1,
    "skills": { "labor": 3, "literacy": 1, "streetwise": 1, "etiquette": 0, "resolve": 2 }
  },
  "clerk": {
    "label": "Clerk",
    "cash": 60,
    "place": 3,
    "skills": { "labor": 1, "literacy": 3, "streetwise": 0, "etiquette": 2, "resolve": 1 }
  },
  "orphan": {
    "label": "Street orphan",
    "cash": 6,
    "place": 2,
    "skills": { "labor": 1, "literacy": 0, "streetwise": 3, "etiquette": 0, "resolve": 2 }
  },
  "gentleman": {
    "label": "Disgraced gentleman",
    "cash": 96,
    "place": 5,
    "skills": { "labor": 0, "literacy": 3, "streetwise": 0, "etiquette": 3, "resolve": 1 }
  },
  "soldier": {
    "label": "Former soldier",
    "cash": 36,
    "place": 0,
    "skills": { "labor": 2, "literacy": 1, "streetwise": 1, "etiquette": 0, "resolve": 3 }
  }
};
function fresh(profile) {
  const s = {
    version: 1,
    day: 0,
    seed: 1860,
    people: [
      { name: 'You', cash: 42, energy: 100, place: 2, contacts: 0 },
      { name: 'Arthur Bell', cash: 80, energy: 100, place: 1, contacts: 0 },
      { name: 'Edgar Wells', cash: 100, energy: 100, place: 3, contacts: 0 }
    ],
    funds: { employers: 50000, market: 5000, lodging: 0, police: 0 },
    events: [],
    ledger: []
  };
  if (profile) {
    const b = Object.hasOwn(backgrounds, profile.background) ? backgrounds[profile.background]: null;
    if (!b || typeof profile.name !== 'string' || !profile.name.trim() || profile.name.trim().length > 60)throw new Error('Invalid character profile');
    Object.assign(s.people[0], { name: profile.name.trim(), background: profile.background, cash: b.cash, place: b.place, skills: { ...b.skills } });
    s.funds.employers += 42 - b.cash;
  }
  const names = [
    'Martha Pike',
    'Samuel Tubb',
    'Eleanor Shaw',
    'Thomas Reed',
    'Ada Bicknell',
    'Henry Moss',
    'Hester Webb',
    'Joseph Pottle',
    'Alice Ward',
    'George Frost',
    'Agnes Hill',
    'William Cross',
    'Rose Turner',
    'Frederick Lane',
    'Mary Stone',
    'Edward Rudge',
    'Florence Bell',
    'James Price',
    'Louisa Grant',
    'Charles Wood',
    'Beatrice Cole',
    'Alfred King',
    'Nell Carter',
    'Walter Green',
    'Harriet Fox',
    'Robert Crane',
    'Elizabeth West',
    'Frank Mills'
  ];
  for (let i = 0; i < names.length; i++) {
    const place = i % 6;
    const cash = 24 + (i * 17) % 72;
    s.people.push({ name: names[i], cash, energy: 100, place, contacts: 0 });
    s.funds.employers -= cash;
  }
  s.people.forEach((p, i) => {
    p.id = i === 0 ? 'player': 'citizen-' + i;
    p.home = p.place;
    p.personality = ['industrious', 'sociable', 'cautious', 'ambitious'][i % 4];
    p.occupation = ['watch', 'work', 'sweep', 'porter', 'work', 'messenger'][p.place];
  });
  s.relationships = {};
  initializeEnterprises(s);
  return s;
}
const actions = {
  work: { label: 'Work a shift', energy: 40, place: [1, 4], pay: 30 },
  social: { label: 'Visit the public house', energy: 20, cost: 6 },
  errand: { label: 'Illicit errand', energy: 35, pay: 48, place: [2, 3] },
  rest: { label: 'Rent a bed until tomorrow', energy: 0, cost: 12 },
  shelter: { label: 'Sleep rough until tomorrow', energy: 0 }
};
Object.assign(actions, {
  "porter": { "label": "Carry market goods", "energy": 30, "place": [3], "pay": 22 },
  "factory": { "label": "Factory shift", "energy": 50, "place": [4], "pay": 38, "skill": "labor", "min": 2 },
  "clerk": { "label": "Copy commercial records", "energy": 30, "place": [3, 5], "pay": 36, "skill": "literacy", "min": 2 },
  "tutor": { "label": "Private tutoring", "energy": 30, "place": [5], "pay": 44, "skill": "literacy", "min": 3 },
  "watch": { "label": "Night watch", "energy": 45, "place": [0, 4], "pay": 36, "skill": "resolve", "min": 2 },
  "sweep": { "label": "Sweep shopfronts", "energy": 20, "place": [0, 2, 3], "pay": 12 },
  "messenger": { "label": "Deliver correspondence", "energy": 25, "place": [0, 3, 5], "pay": 20 },
  "contraband": { "label": "Contraband contract", "energy": 40, "place": [1], "pay": 65, "skill": "streetwise", "min": 2, "risk": 25 },
  "fence": { "label": "Illicit brokerage", "energy": 30, "place": [2, 3], "pay": 52, "skill": "streetwise", "min": 2, "risk": 20 },
  "gamble": { "label": "Underground gambling", "energy": 25, "place": [2], "pay": 42, "risk": 50 },
  "fraud": { "label": "Dubious commission", "energy": 35, "place": [3, 5], "pay": 70, "skill": "literacy", "min": 3, "risk": 30 },
  "vice": { "label": "Disreputable commission", "energy": 35, "place": [2, 3], "pay": 48, "risk": 25 }
});
actions.errand.risk = 20;
function relationship(s, i, j) {
  const key = Number.isSafeInteger(i) && Number.isSafeInteger(j) ? (i <= j ? i + ':' + j: j + ':' + i): [i, j].sort((a, b) => a - b).join(':');
  return s.relationships?.[key] ?? null
}
function meetLocal(s, i) {
  const p = s.people[i];
  const candidates = s.people.map((n, j) => ({ n, j })).filter(({ n, j }) => j !== i && n.tier !== 'archive' && n.place === p.place).sort((a, b) => (relationship(s, i, a.j)?.familiarity ?? 0) - (relationship(s, i, b.j)?.familiarity ?? 0) || a.j - b.j);
  if (!candidates.length)return;
  const j = candidates[0].j;
  observePerson(s, i, j);
  observePerson(s, j, i);
  const key = [i, j].sort((a, b) => a - b).join(':');
  s.relationships??={};
  const old = s.relationships[key];
  if (!old) {
    s.relationships[key] = { familiarity: 1, trust: 0, respect: 0, obligation: 0, lastDay: s.day };
    p.contacts++;
    s.people[j].contacts++;
  }else{
    old.familiarity = Math.min(100, old.familiarity + 1);
    old.trust = Math.min(100, old.trust + 1);
    old.lastDay = s.day;
  }
  s.events.push({ day: s.day, text: p.name + ' spoke with ' + s.people[j].name + '.' });
}
const socialActions = {
  talk: { label: 'Talk privately', energy: 10 },
  help: { label: 'Offer assistance', energy: 25 },
  gift: { label: 'Give a small gift', energy: 5, cost: 6 },
  referral: { label: 'Request work referral', energy: 10, trust: 2 },
  introduction: { label: 'Request introduction', energy: 10, trust: 2 },
  favor: { label: 'Ask for a small loan', energy: 5, trust: 3 }
};
function socialAvailable(s, i, j, key) {
  if (i === 0 && campaignFinished(s)) return false;
  const p = s.people[i], n = s.people[j], a = Object.hasOwn(socialActions, key) ? socialActions[key]: null, r = relationship(s, i, j);
  return !!p && !!n && p.tier !== 'archive' && n.tier !== 'archive' && i !== j && !!a && p.place === n.place && p.energy >= a.energy && p.cash >= (a.cost || 0) && (!a.trust || (r?.trust ?? 0) >= a.trust) && (key !== 'favor' || (n.cash >= 12 && !(r?.debts?.[i]))) && (key !== 'referral' || (actions[n.occupation]?.pay && !actions[n.occupation].risk && !p.referrals?.includes(n.occupation))) && (key !== 'introduction' || s.people.some((x, k) => k !== i && k !== j && x.tier !== 'archive' && x.place === p.place && !relationship(s, i, k)));
}
function connect(s, i, j) {
  const key = [i, j].sort((a, b) => a - b).join(':');
  s.relationships??={};
  if (!s.relationships[key]) {
    s.relationships[key] = { familiarity: 0, trust: 0, respect: 0, obligation: 0, lastDay: s.day };
    s.people[i].contacts++;
    s.people[j].contacts++;
  }
  return s.relationships[key];
}
function socialAct(s, i, j, key) {
  if (!socialAvailable(s, i, j, key))return false;
  const p = s.people[i], n = s.people[j], a = socialActions[key], r = connect(s, i, j);
  observePerson(s, i, j);
  observePerson(s, j, i);
  p.energy -= a.energy;
  r.familiarity = Math.min(100, r.familiarity + 1);
  r.lastDay = s.day;
  if (key === 'talk' || key === 'help' || key === 'gift')r.trust = Math.min(100, r.trust + (key === 'talk' ? 1: 2));
  if (['talk', 'help', 'gift'].includes(key))changeAttitude(s, 'person:' + n.id, 'person:' + p.id, { trust: key === 'talk' ? 1: 2 });
  if (key === 'help')r.respect = Math.min(100, r.respect + 1);
  if (key === 'gift') {
    p.cash -= 6;
    n.cash += 6;
  }
  if (key === 'favor') {
    n.cash -= 12;
    p.cash += 12;
    r.debts??={};
    r.debts[i] = 12;
    r.obligation = Object.values(r.debts).reduce((a, b) => a + b, 0);
  }
  if (key === 'referral') {
    p.referrals??=[];
    p.referrals.push(n.occupation);
  }
  if (key === 'introduction') {
    const k = s.people.findIndex((x, k) => k !== i && k !== j && x.tier !== 'archive' && x.place === p.place && !relationship(s, i, k));
    connect(s, i, k).familiarity = 1;
  }
  s.events.push({ day: s.day, text: p.name + ': ' + a.label + ' — ' + n.name });
  return true;
}
function repay(s, i, j) {
  if (campaignFinished(s)) return false;
  const p = s.people[i], n = s.people[j], r = relationship(s, i, j), debts = r?.debts, amount = debts?.[i], nat = v => Number.isSafeInteger(v) && v >= 0;
  if (!p || !n || p === n || p.place !== n.place || !nat(p.cash) || !nat(n.cash) || !nat(amount) || amount === 0 || p.cash < amount ||
  !nat(n.cash + amount) || !debts || typeof debts !== 'object' || Array.isArray(debts) || !Object.hasOwn(debts, i) ||
  !nat(r.trust) || r.trust > 100 || !Array.isArray(s.events))return false;
  let remaining = 0;
  for (const [key, value] of Object.entries(debts)) {
    if (!nat(value) || value === 0)return false;
    if (key !== String(i)) {
      remaining += value;
      if (!nat(remaining))return false;
    }
  }
 // Preflight before changing either wallet, debt or event history.
 p.cash -= amount;
  n.cash += amount;
  delete debts[i];
  r.obligation = remaining;
  r.trust = Math.min(100, r.trust + 1);
  s.events.push({ day: s.day, text: p.name + ' repaid ' + n.name + '.' });
  return true;
}
function scheduledNamedDetail(p, day) {
  return isDetailedPerson(p) || (p.tier === "background" && day > 0 && day % 30 === 0);
}
function evaluateEvents(s) {
  s.personalEvents??=[];
  s.eventCooldowns??={};
  const p = s.people[0];
  function emit(type, i, text) {
    const key = type + ':' + i;
    if ((s.eventCooldowns[key] ?? - 1000) + 14 > s.day)return;
    s.eventCooldowns[key] = s.day;
    s.personalEvents.push({ id: 'event-' + s.day + '-' + key, day: s.day, type, person: i, text, status: 'open' });
    s.events.push({ day: s.day, text });
  }
  for (let i = 1; i < s.people.length; i++) {
    const n = s.people[i];
    // Active agents receive daily detail; background notices are monthly, archival records never.
    if (!scheduledNamedDetail(n, s.day)) continue;
    const r = relationship(s, 0, i);
    if (!r)continue;
    if (n.cash < 24 && r.trust >= 2)emit('hardship', i, n.name + ' is struggling to make ends meet.');
    if (n.cash >= 240 && r.trust >= 4)emit('prosperity', i, n.name + ' has accumulated some capital.');
    if (r.debts?.[0] && s.day - r.lastDay >= 7)emit('debt', i, n.name + ' is awaiting repayment.');
    if (r.trust >= 5)emit('confidence', i, n.name + ' considers you a trusted acquaintance.');
  }
  if (p.cash < 12)emit('poverty', 0, 'Your funds are running dangerously low.');
  if (s.funds.employers < 100)emit('employment', 0, 'Employers are struggling to meet wages.');
}
function resolvePersonalEvent(s, id) {
  if (campaignFinished(s)) return false;
  const e = s.personalEvents?.find(e => e.id === id);
  if (!e || e.status !== 'open')return false;
  e.status = 'read';
  return true;
}
function citizenTurn(s, j) {
  const n = s.people[j];
  if (j === 0 || !isDetailedPerson(n) || personAge(s, "person:" + n.id) < 18) return false;
  n.place = n.home ?? n.place;
  const job = n.occupation ?? 'work';
  const poor = n.cash < 24;
  const scores = { industrious: 4, sociable: 1, cautious: 3, ambitious: 2 };
  const candidates = Object.keys(actions).filter(k => actions[k].pay && available(s, j, k) && (!actions[k].risk || n.personality === 'ambitious' && poor));
  candidates.sort((a, b) => utility(b) - utility(a) || a.localeCompare(b));
  function utility(k) {
    const a = actions[k];
    return a.pay * (poor ? 2: 1) * (1 - (a.risk ?? 0) / 100) - a.energy * .3 + (k === job ? 15: 0) - (a.risk ?? 0) * (n.personality === 'cautious' ? 2: 0.5)
  }
  if (candidates.length)act(s, j, candidates[0]);
  const local = s.people.map((p, i) => ({ p, i })).filter(({ p, i }) => i !== j && i !== 0 && isDetailedPerson(p) && p.place === n.place && socialAvailable(s, j, i, 'talk'));
  if (local.length && n.energy >= 10 && (!poor || n.personality === 'sociable')) {
    local.sort((a, b) => (relationship(s, j, b.i)?.trust ?? 0) - (relationship(s, j, a.i)?.trust ?? 0) || a.i - b.i);
    const target = local[(s.day + j) % (n.personality === 'sociable' ? local.length: Math.min(2, local.length))];
    socialAct(s, j, target.i, n.personality === 'industrious' && socialAvailable(s, j, target.i, 'help') ? 'help': 'talk');
  }
  const spending = Math.min(n.cash, poor ? 4: Math.max(4, Math.min(30, Math.floor(n.cash / 8))));
  if (spending)transfer(s, n, 'market', - spending);
  act(s, j, n.cash >= 12 ? 'rest': 'shelter');
}
const { commodityRegistry, commodities, recipes, initializeInventory, produce } = (typeof module !== 'undefined' && module.exports ? require('./commodities.js'): globalThis.BlackLedgerCommodities).createCommodities();
const { tradeCommodity, marketPrice, updatePrices } = (typeof module !== 'undefined' && module.exports ? require('./markets.js'): globalThis.BlackLedgerMarkets).createMarkets({ commodities, recipes, initializeInventory });
const { initializeEnterprises, employerFor, wageAccount, distributeCommerce, operatingCosts, enterpriseResults, assessEnterprises } = (typeof module !== 'undefined' && module.exports ? require('./enterprises.js'): globalThis.BlackLedgerEnterprises).createEnterprises({ initializeInventory, recipes, actions });
const { regionDefinitions, foreignDefinitions, initializeForeign, initializeWorld, regionOfferRows, regionalTradeOffers, worldDay, addWorldCondition, setForeignPolicy, worldNews } = (typeof module !== 'undefined' && module.exports ? require('./regional.js'): globalThis.BlackLedgerRegional).createRegional();
const { planRegionalTrade } = typeof module !== 'undefined' && module.exports
  ? require('./regional-budget-plan.js') : globalThis.BlackLedgerRegionalBudget;
const { configureRegionalFunding, settleRegionalTrade, settleRegionalHouseholdImport, validRegionalFunding, validFundedHistory } = (typeof module !== 'undefined' && module.exports
  ? require('./funded-regional.js') : globalThis.BlackLedgerFundedRegional).createFundedRegionalMarket({planRegionalTrade, regionalTradeOffers, commodities, total});
const {configureHouseholdMarket, householdDemand, settleHouseholdMarket, validHouseholdMarket} = (typeof module !== 'undefined' && module.exports
  ? require('./household-market.js') : globalThis.BlackLedgerHouseholdMarket).createHouseholdMarket({marketPrice,settleRegionalHouseholdImport});
const {clearCommerce,validCommerceClearing} = (typeof module !== 'undefined' && module.exports ? require('./commerce-clearing.js') : globalThis.BlackLedgerCommerceClearing).createCommerceClearing({marketPrice});
function marketDay(s) {
  if (!s.householdMarket) updatePrices(s);
  const regional = worldDay(s);
  if (s.householdMarket) updatePrices(s,{householdDemand:householdDemand(s),regionalSupply:regional.supply});
  const remaining = regional.demand;
  const imports = regional.supply;
  worldNews(s);
  for (let b of s.enterprises) {
    b = s.enterprises.find(e => e.id === b.id);
    initializeInventory(b);
    const recipe = recipes[b.id];
    for (const [key, need] of Object.entries(recipe?.inputs ?? {})) {
      const target = need * 10;
      let missing = Math.max(0, target - (b.inventory[key] ?? 0));
      missing -= procureInputs(s, b.id, key, missing);
      b = s.enterprises.find(e => e.id === b.id);
      if (missing && ['coal', 'iron', 'grain'].includes(key)) {
        const q = Math.min(missing, imports[key] ?? 0, Math.floor(s.funds[b.account] / marketPrice(s, key)));
        if (q && s.regionalFunding) {
          const fill = settleRegionalTrade(s,{direction:'import',business:b.id,key,quantity:q,price:marketPrice(s,key)});
          if (fill) imports[key] -= fill.filled;
        } else if (q) {
          imports[key] -= q;
          const cost = q * marketPrice(s, key);
          s.funds[b.account] -= cost;
          s.externalBalance = (s.externalBalance ?? 0) + cost;
          b.inventory[key] = (b.inventory[key] ?? 0) + q;
          b.purchases = (b.purchases ?? 0) + cost;
          s.externalTrade??=[];
          s.externalTrade.push({ day: s.day, type: 'import', business: b.id, key, quantity: q, cost });
        }
      }
    }
  }
  for (const p of s.people.slice(1)) {
    if (!scheduledNamedDetail(p, s.day)) continue;
    const shop = s.enterprises.find(b => b.id === 'rookery-shops');
    if ((shop.inventory.bread ?? 0) > 0 && p.cash >= marketPrice(s, 'bread')) {
      transfer(s, p, shop.account, - marketPrice(s, 'bread'));
      shop.inventory.bread--;
      shop.sales = (shop.sales ?? 0) + marketPrice(s, 'bread');
      s.householdConsumption = (s.householdConsumption ?? 0) + 1;
    }
  }
  if (s.householdMarket) settleHouseholdMarket(s);
  for (const b of [...s.enterprises].sort((a, b) => ((s.day + a.district) % s.enterprises.length) - ((s.day + b.district) % s.enterprises.length))) {
    for (const key of Object.keys(recipes[b.id]?.outputs ?? {})) {
      if (key === 'bread')continue;
      const q = Math.min(Math.max(0, (b.inventory[key] ?? 0) - (key === 'flour' ? 20: 0)), remaining[key] ?? 0);
      if (q && s.regionalFunding) {
        const fill = settleRegionalTrade(s,{direction:'export',business:b.id,key,quantity:q,price:marketPrice(s,key)});
        if (fill) remaining[key] -= fill.filled;
      } else if (q) {
        const cost = q * marketPrice(s, key);
        remaining[key] -= q;
        s.externalBalance = (s.externalBalance ?? 0) - cost;
        s.funds[b.account] += cost;
        b.inventory[key] -= q;
        b.sales = (b.sales ?? 0) + cost;
        s.externalTrade??=[];
        s.externalTrade.push({ day: s.day, type: key === 'services' ? 'service-sale': 'export', business: b.id, key, quantity: q, cost });
      }
    }
  }
}
function initializeUnderworld(s) {
  if (s.crews)return s.crews;
  s.crews = [];
  for (const [id, name, district] of [['quay', 'Quay Association', 1], ['rookery', 'Rookery Brotherhood', 2], ['market', 'Market Circle', 3]]) {
    const members = s.people.filter((p, i) => i > 0 && (p.home ?? p.place) === district).slice(0, 2).map(p => p.id);
    if (!members.length)continue;
    const account = 'crew:' + id, capital = Math.min(240, s.funds.employers);
    s.funds.employers -= capital;
    s.funds[account] = capital;
    s.crews.push({ id, name, district, members, leader: members[0], account, influence: 10, receipts: 0, expenses: 0, objective: 'income' });
  }
  s.disputes = [];
  return s.crews;
}
function underworldDay(s) {
  const crews = initializeUnderworld(s);
  for (const c of crews) {
    const members = s.people.filter(p => c.members.includes(p.id));
    if (!members.length)continue;
    const cost = Math.min(s.funds[c.account], members.length * 2);
    for (const p of members) {
      const pay = Math.min(2, s.funds[c.account]);
      if (pay)transfer(s, p, c.account, pay);
    }
    c.expenses += cost;
    if (s.day % 7 !== 0)continue;
    const target = s.enterprises.filter(b => b.district === c.district && b.status !== 'suspended' && s.funds[b.account] >= 120).sort((a, b) => s.funds[b.account] - s.funds[a.account])[0];
    if (!target)continue;
    let dispute = s.disputes.find(d => d.crew === c.id && d.enterprise === target.id && d.status === 'open');
    if (!dispute) {
      dispute = { id: 'dispute-' + c.id + '-' + target.id + '-' + s.day, crew: c.id, enterprise: target.id, day: s.day, status: 'open', pressure: 0 };
      s.disputes.push(dispute);
      s.events.push({ day: s.day, text: target.name + ' faces a dispute with ' + c.name + '.' });
    }
    dispute.pressure = Math.min(100, dispute.pressure + 5);
    const payment = Math.min(24, s.funds[target.account]);
    if (dispute.pressure >= 15 && payment) {
      s.funds[target.account] -= payment;
      s.funds[c.account] += payment;
      c.receipts += payment;
      target.expenses = (target.expenses ?? 0) + payment;
      dispute.paid = (dispute.paid ?? 0) + payment;
      s.ledger.push({ day: s.day, person: target.name, account: target.account, amount: - payment }, { day: s.day, person: c.name, account: c.account, amount: payment });
      c.influence = Math.min(100, c.influence + 1);
    }
  }
}
function skillLevel(p, k) {
  return p.skills?.[k] ?? 1
}
function transfer(s, p, account, amount) {
  if (p.cash + amount < 0 || s.funds[account] - amount < 0)return false;
  p.cash += amount;
  s.funds[account] -= amount;
  s.ledger.push({ day: s.day, person: p.name, account, amount });
  return true
}
function available(s, i, key) {
  if (i === 0 && campaignFinished(s)) return false;
  const p = s.people[i], a = Object.hasOwn(actions, key) ? actions[key]: null;
  return !!p && !!a && p.energy >= a.energy && p.cash >= (a.cost || 0) && (!a.place || a.place.includes(p.place)) && (!a.pay || (employerFor(s, p, key)?.status !== 'suspended' && s.funds[wageAccount(s, p, key)] >= a.pay)) && (!a.skill || skillLevel(p, a.skill) >= a.min || !!p.referrals?.includes(key))
}
function act(s, i, key) {
  if (campaignFinished(s) || !available(s, i, key))return false;
  const p = s.people[i], a = actions[key];
  if (a.pay) {
    let pay = a.pay;
    if (a.risk) {
      s.incidents??=[];
      s.incidents.push({ day: s.day, district: p.place, actor: p.id ?? i, action: key });
      s.seed = (Math.imul(s.seed, 1664525) + 1013904223)>>>0;
      if (s.seed % 100 < a.risk) {
        pay = 0;
        s.events.push({ day: s.day, text: p.name + ' lost an illicit opportunity.' })
      }
    }
    transfer(s, p, wageAccount(s, p, key), pay);
    const business = employerFor(s, p, key);
    if (business) {
      business.wages += pay;
      initializeInventory(business);
      if (pay > 0) {
        business.shifts++;
        if (!s.staffing?.some(x => x.enterprise === business.id))produce(business);
      }
    }
  }
  if (key === 'social') {
    transfer(s, p, 'market', - 6);
    meetLocal(s, i)
  }
  if (key === 'rest') {
    transfer(s, p, 'lodging', - 12);
    p.energy = 100
  }else p.energy -= a.energy;
  s.events.push({ day: s.day, text: p.name + ': ' + a.label });
  if (key === 'shelter')p.energy = 65;
  if ((key === 'rest' || key === 'shelter') && i === 0) {
    s.day++;
    for (const account of ['market', 'lodging']) {
      const budget = Math.min(s.funds[account], s.people.length * 30);
      const amount = budget - (s.householdMarket ? clearCommerce(s,account,budget):0);
      s.funds[account] -= amount;
      s.funds.employers += amount;
      if (amount)s.ledger.push({ day: s.day, person: 'City commerce', account, amount: - amount });
    }
    distributeCommerce(s);
    for (let j = 1; j < s.people.length; j++) {
      if (isDetailedPerson(s.people[j]) && personAge(s, 'person:' + s.people[j].id) >= 18)citizenTurn(s, j)
    }
    if (s.day % 30 === 0) {
      settleCohorts(s);
      settleFacilityMaintenance(s);
    }
    produceWorkforce(s);
    marketDay(s);
    operatingCosts(s);
    underworldDay(s);
    assessEnterprises(s);
    assessObligations(s);
    expireAgreements(s);
    advanceProjects(s);
    evaluateEvents(s)
  }
  return true
}
function travel(s, i, d) {
  if (campaignFinished(s)) return false;
  if (!Number.isInteger(d) || d < 0 || d >= districts.length || !s.people[i] || s.people[i].energy < 5)return false;
  if (s.people[i].place === d)return true;
  s.people[i].place = d;
  s.people[i].energy -= 5;
  return true
}
function total(s) {
  return (s.externalBalance ?? 0) + s.people.reduce((a, p) => a + p.cash, 0) + Object.values(s.funds).reduce((a, b) => a + b, 0)
}
const { entityRef, resolveEntity, validIdentities, registerAsset, assetById, grantAssetAccess, revokeAssetAccess, transferCustody, transferTitle, validAssets } = (typeof module !== 'undefined' && module.exports ? require('./entities.js'): globalThis.BlackLedgerEntities);
// Financial claims are separate from cash. Settlement conserves money.
const { wallet, moveMoney, createObligation, issueLoan, settleObligation, assessObligations, financialPosition, validObligations } = (typeof module !== 'undefined' && module.exports ? require('./finance.js'): globalThis.BlackLedgerFinance).createFinance(resolveEntity);
const { recordKnowledge, knownClaims, discloseClaim, observePerson, validKnowledge, attitudeAxes, attitude, changeAttitude, socialClasses, setSocialClass, audienceStanding, assessStanding, validSocialState } = (typeof module !== 'undefined' && module.exports ? require('./social.js'): globalThis.BlackLedgerSocial).createSocial(resolveEntity);
const { validTerms, proposeAgreement, respondAgreement, expireAgreements, validAgreements } = (typeof module !== 'undefined' && module.exports ? require('./agreements.js'): globalThis.BlackLedgerAgreements).createAgreements({ resolveEntity, assetById, moveMoney, createObligation, transferTitle, transferCustody, grantAssetAccess });
const { campaignEnd, campaignFinished, personAge, ancestors, linkParent, marry, descendants, validFamily, isDetailedPerson, activeCast, backgroundCast, addBackgroundPerson, promotePerson, validCast } = (typeof module !== 'undefined' && module.exports ? require('./population.js'): globalThis.BlackLedgerPopulation).createPopulation({ resolveEntity, districts });
// Aggregate labor contracts are independent of named managers and workers.
// Monetary settlement uses existing accounts, not invented household income.
const { configureCohort, aggregateEmployment, setStaffing, produceWorkforce, settleCohorts, cohortMetrics, validCohorts } = (typeof module !== 'undefined' && module.exports ? require('./workforce.js'): globalThis.BlackLedgerWorkforce).createWorkforce({ districts, produce });
// Shared facilities: physical sites and service capacity, independent of staff identities.
const { registerFacility, facilityById, facilityAvailable, useFacility, setFacilityMaintenance, settleFacilityMaintenance, validFacilities, startProject, advanceProjects, validProjects } = (typeof module !== 'undefined' && module.exports ? require('./infrastructure.js'): globalThis.BlackLedgerInfrastructure).createInfrastructure({ assetById, resolveEntity, moveMoney, wallet, commodities });
// Transport links use facility capacity and actual owner receipts.
const { registerTransportLink, transportOptions, purchaseTransport, planTransport, purchaseJourney, deliveredQuote, tradeDelivered, procureInputs, validTransport } = (typeof module !== 'undefined' && module.exports ? require('./transport.js'): globalThis.BlackLedgerTransport).createTransport({
  facilityById,
  campaignFinished,
  districts,
  facilityAvailable,
  useFacility,
  wallet,
  commodities,
  resolveEntity,
  tradeCommodity,
  marketPrice,
  recipes
});
// Explicit campaign initializer; legacy fresh() remains a regression fixture.
function freshCampaign(profile, {fundedHouseholds=false} = {}) {
  const s = fresh(profile);
  const population = [4200, 6800, 9200, 5400, 7600, 3100, 2400, 4600];
  for (let d = 0; d < districts.length; d++) {
    const n = population[d];
    if (!configureCohort(s, { district: d, population: n, labor: Math.floor(n * .45), housing: n + Math.floor(n * .1) }))throw Error('Invalid founding cohort');
  }
  for (const b of s.enterprises) {
    if (!setStaffing(s, { enterprise: b.id, district: b.district, workers: 5, wage: 20 }))throw Error('Invalid founding workforce');
  }
  const owner = 'enterprise:borough-services';
  for (const [from, to] of [[0, 1], [0, 2], [0, 3], [1, 4], [2, 3], [3, 4], [3, 5], [5, 6], [4, 7], [6, 7]]) {
    const id = 'public-road-' + from + '-' + to;
    if (!registerAsset(s, { id, kind: 'property', owner }) || !registerFacility(s, { id, asset: id, kind: 'road', capacity: 10000 }) || !registerTransportLink(s, { id, facility: id, from, to, fee: 0 }))throw Error('Invalid founding road');
  }
  if (fundedHouseholds) {
    // Prototype opening capital: thirty days of base-price offered demand,
    // explicitly included in total money. No ongoing monetary creation.
    const balances=Object.fromEntries(regionalTradeOffers(s).map(o=>[o.region,
      30*Object.entries(o.demand).reduce((n,[key,q])=>n+q*commodities[key],0)]));
    if (!configureRegionalFunding(s,balances) || !configureHouseholdMarket(s)) throw Error('Invalid funded household campaign');
  }
  settleCohorts(s);
  return s;
}
const { enactLaw, commodityLaw, validLaws } = (typeof module !== 'undefined' && module.exports ? require('./law.js'): globalThis.BlackLedgerLaw).createLaw({ commodities });
function migrateSave(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.people))throw Error('Unsupported save');
  const s = JSON.parse(JSON.stringify(raw));
  s.people.forEach((p, i) => {
    if (p && p.id === undefined)p.id = i === 0 ? 'player': 'citizen-' + i;
  });
  if (!validSave(s) || !validIdentities(s) || !validAssets(s) || !validObligations(s) || !validKnowledge(s) || !validSocialState(s) || !validAgreements(s) || !validFamily(s) || !validCast(s) || !validCohorts(s) || !validFacilities(s) || !validProjects(s) || !validTransport(s) || !validLaws(s))throw Error('Invalid save identities or state');
  return s;
}
// Market state is consumed by daily simulation immediately after loading. Reject
// malformed persisted balances, stocks and containers rather than advancing into NaN.
function validMarketSave(s) {
  const nat = n => Number.isSafeInteger(n) && n >= 0, record = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const counts = x => record(x) && Object.values(x).every(nat);
  const optionalCounts = x => x == null || counts(x);
  if (s.externalBalance != null && !Number.isSafeInteger(s.externalBalance))return false;
  if (s.prices != null && (!record(s.prices) || Object.values(s.prices).some(v => !nat(v) || v === 0)))return false;
  if (s.tradeShock != null && !nat(s.tradeShock))return false;
  for (const field of ['commodityTrades', 'externalTrade'])if (s[field] != null && !Array.isArray(s[field]))return false;
  const accounts = new Set(['employers', 'market', 'lodging', 'police']);
  if (s.enterprises === undefined) {
  // Pre-enterprise saves can still initialize their economy on first advance,
  // provided that doing so will not overwrite existing business funds.
  if (Object.keys(s.funds).some(k => k.startsWith('business:')))return false;
  }else{
    if (!Array.isArray(s.enterprises))return false;
    for (const b of s.enterprises) {
      if (!record(b) || typeof b.name !== 'string' || !nat(b.district) || b.district >= districts.length ||
      typeof b.account !== 'string' || !b.account || accounts.has(b.account) || !Object.hasOwn(s.funds, b.account) ||
      !Array.isArray(b.jobs) || b.jobs.some(k => typeof k !== 'string' || !Object.hasOwn(actions, k)) ||
      !nat(b.wages) || !nat(b.revenue) || !['inventory', 'production', 'consumption'].every(k => optionalCounts(b[k])) ||
      !['shifts', 'lastShifts', 'sales', 'purchases', 'expenses', 'unpaidExpenses', 'distressDays'].every(k => b[k] == null || nat(b[k])))return false;
      accounts.add(b.account);
    }
  }
 // These fields may be absent in version-1 saves and are lazily initialized.
 const world = s.world;
  if (world == null)return validFundedHistory(s);
  if (!record(world) || !Array.isArray(world.regions) || !Array.isArray(world.conditions) || !Array.isArray(world.news) ||
  (world.foreign != null && !Array.isArray(world.foreign)))return false;
  const ids = new Set();
  for (const r of [...world.regions, ...(world.foreign ?? [])]) {
    if (!record(r) || typeof r.id !== 'string' || !r.id || ids.has(r.id) || typeof r.name !== 'string' ||
    !counts(r.supply) || !counts(r.demand) ||
    !['relations', 'tariff', 'access'].every(k => r[k] == null || (nat(r[k]) && r[k] <= 100)))return false;
    ids.add(r.id);
  }
  if (world.foreign == null)for (const [id] of foreignDefinitions)ids.add(id);
  return validFundedHistory(s) && world.conditions.every(c => record(c) && ids.has(c.region) && Number.isSafeInteger(c.start) && Number.isSafeInteger(c.end) && c.end > c.start &&
  typeof c.reason === 'string' && ['activity', 'transport'].every(k => c[k] === undefined || (nat(c[k]) && c[k] <= 200)));
}
function validSave(s) {
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  return !!s && s.version === 1 && integer(s.day) && integer(s.seed) && s.seed <= 4294967295 && Array.isArray(s.people) && s.people.length >= 3 && s.people.every(p => p && typeof p.name === 'string' && integer(p.cash) && integer(p.energy) && p.energy <= 100 && integer(p.place) && p.place < districts.length && integer(p.contacts)) && !!s.funds && Object.values(s.funds).every(integer) && ['employers', 'market', 'lodging', 'police'].every(k => integer(s.funds[k])) && Array.isArray(s.events) && s.events.every(e => e && integer(e.day) && typeof e.text === 'string') && Array.isArray(s.ledger) && s.ledger.every(e => e && integer(e.day) && typeof e.person === 'string' && Object.hasOwn(s.funds, e.account) && Number.isSafeInteger(e.amount)) && validMarketSave(s) && validHouseholdMarket(s) && validCommerceClearing(s);
}
if (typeof module !== 'undefined')module.exports = {
  fresh,
  act,
  travel,
  total,
  available,
  actions,
  districts,
  validSave,
  backgrounds,
  relationship,
  socialActions,
  socialAvailable,
  socialAct,
  repay,
  citizenTurn,
  evaluateEvents,
  resolvePersonalEvent,
  initializeEnterprises,
  employerFor,
  commodities,
  commodityRegistry,
  recipes,
  produce,
  tradeCommodity,
  marketDay,
  configureHouseholdMarket,
  householdDemand,
  settleHouseholdMarket,
  validHouseholdMarket,
  clearCommerce,
  validCommerceClearing,
  settleRegionalHouseholdImport,
  marketPrice,
  enterpriseResults,
  initializeWorld,
  worldDay,
  regionalTradeOffers,
  configureRegionalFunding,
  settleRegionalTrade,
  validRegionalFunding,
  addWorldCondition,
  setForeignPolicy,
  initializeUnderworld,
  underworldDay,
  entityRef,
  resolveEntity,
  validIdentities,
  migrateSave,
  registerAsset,
  assetById,
  grantAssetAccess,
  revokeAssetAccess,
  transferCustody,
  transferTitle,
  validAssets,
  moveMoney,
  createObligation,
  issueLoan,
  settleObligation,
  assessObligations,
  financialPosition,
  validObligations,
  recordKnowledge,
  knownClaims,
  discloseClaim,
  observePerson,
  validKnowledge,
  attitude,
  changeAttitude,
  setSocialClass,
  audienceStanding,
  assessStanding,
  validSocialState,
  proposeAgreement,
  respondAgreement,
  expireAgreements,
  validAgreements,
  campaignEnd,
  campaignFinished,
  personAge,
  ancestors,
  linkParent,
  marry,
  descendants,
  validFamily,
  activeCast,
  backgroundCast,
  addBackgroundPerson,
  promotePerson,
  validCast,
  configureCohort,
  aggregateEmployment,
  setStaffing,
  settleCohorts,
  cohortMetrics,
  validCohorts,
  registerFacility,
  facilityById,
  facilityAvailable,
  useFacility,
  validFacilities,
  setFacilityMaintenance,
  settleFacilityMaintenance,
  startProject,
  advanceProjects,
  validProjects,
  registerTransportLink,
  transportOptions,
  purchaseTransport,
  validTransport,
  planTransport,
  purchaseJourney,
  deliveredQuote,
  tradeDelivered,
  procureInputs,
  produceWorkforce,
  freshCampaign,
  enactLaw,
  commodityLaw,
  validLaws
};
