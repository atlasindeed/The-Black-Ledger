function recentLedgerRows(ledger, name, limit = 5, prior = []) {
  const rows = [];
  for (let i = ledger.length - 1; i >= 0 && rows.length < limit; i--) {
    if (ledger[i].person === name)rows.push(ledger[i]);
  }
  for (let i = prior.length - 1; i >= 0 && rows.length < limit; i--) {
    if (prior[i].person === name) rows.push(prior[i]);
  }
  return rows;
}
function render() {
  // Viewing a finished campaign must not write new address assignments.
  if (!campaignFinished(state)) BlackwaterCity.assignAddresses(city, state);
  const p = state.people[0];
  el('stats').textContent = (campaignFinished(state) ? 'Campaign ended · Day ' + state.day : 'Day ' + (state.day + 1)) + '  |  ' + money(p.cash) + '  |  Energy ' + p.energy + '%  |  Acquaintances ' + p.contacts;
  el('location').textContent = p.name + ' · ' + districts[p.place];
  renderCity(p);
  el('actions').replaceChildren();
  for (const [key, a] of Object.entries(actions)) {
    const b = document.createElement('button');
    b.textContent = a.label + ' · ' + (a.pay ? '+' + money(a.pay): a.cost ? '-' + money(a.cost): '') + ' · ' + a.energy + ' energy' + (a.skill ? ' · ' + a.skill + ' ' + a.min: '') + (a.risk ? ' · ' + a.risk + '% failure risk': '');
    b.disabled = !available(state, 0, key);
    b.onclick = () => {
      if (typeof storageBusy !== 'undefined' && storageBusy) return;
      const before = state.day;
      act(state, 0, key);
      render();
      if (state.day > before && typeof compactSessionHistory !== 'undefined')
        return compactSessionHistory({automatic:true});
    };
    el('actions').append(b)
  }
  el('journal').textContent = state.events.slice( - 8).reverse().map(e => 'Day ' + (e.day + 1) + ': ' + e.text).join('\n');
  el('journal').style.whiteSpace = 'pre-line';
  el('people').textContent = state.people.map((n, i) => ({ n, i })).filter(({ n, i }) => i !== 0 && (n.place === p.place || relationship(state, 0, i))).map(({ n, i }) => n.name + ' · ' + districts[n.place] + (relationship(state, 0, i) ? ' · Familiarity ' + relationship(state, 0, i).familiarity + ' · Trust ' + relationship(state, 0, i).trust: ' · Stranger')).join('\n');
  el('people').style.whiteSpace = 'pre-line';
  renderSocial();
  renderEvents();
  renderEnterprises();
  renderHouseholdEconomy(p);
  el('accounts').textContent = recentLedgerRows(state.ledger, p.name, 5, typeof historySession === 'undefined' ? [] : historySession.priorPlayerLedger(state)).map(e => (e.amount >= 0 ? '+': '−') + money(Math.abs(e.amount)) + ' · ' + e.account).join('\n');
  el('accounts').style.whiteSpace = 'pre-line'
}
function renderHouseholdEconomy(p) {
  const panel=el('householdEconomy');
  if (!panel) return;
  if (!state.householdMarket) { panel.textContent=''; return; }
  const row=state.householdMarket.districts.find(r=>r.district===p.place);
  const regional='Regional funds: '+money(state.externalBalance);
  panel.textContent='District household market (experimental) · '+regional+
    (row?' · Month ending day '+state.householdMarket.lastDay+' · '+money(row.spent)+' spent · '+
      Object.entries(row.goods).map(([key,g])=>key+': '+g.purchased+' purchased, '+g.unmet+' unmet').join(' · '):
      ' · First purchase cycle at day 30.');
}
function renderEnterprises() {
  const panel = el('enterprises');
  panel.replaceChildren();
  for (const b of (state.enterprises ?? []).filter(b => b.district === state.people[0].place)) {
    const p = document.createElement('p');
    p.textContent = b.name + ' · ' + money(state.funds[b.account]) + ' reserves · ' + money(b.wages) + ' wages paid';
    panel.append(p)
  }
  if (!panel.children.length)panel.textContent = 'No registered enterprise.';
}
function renderEvents() {
  const panel = el('personalEvents');
  panel.replaceChildren();
  const events = (state.personalEvents ?? []).filter(e => e.status === 'open');
  if (!events.length) {
    panel.textContent = 'No outstanding notices.';
    return;
  }
  for (const e of events.slice( - 10).reverse()) {
    const b = document.createElement('button');
    b.textContent = 'Day ' + (e.day + 1) + ' · ' + e.text + ' — Acknowledge';
    b.disabled = campaignFinished(state);
    b.onclick = () => {
      resolvePersonalEvent(state, e.id);
      render()
    };
    panel.append(b)
  }
}
function renderSocial() {
  const panel = el('socialPanel');
  panel.replaceChildren();
  const p = state.people[0];
  state.people.forEach((n, i) => {
    if (!i || n.tier === 'archive' || n.place !== p.place)return;
    const group = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = n.name;
    group.append(title);
    for (const [key, a] of Object.entries(socialActions)) {
      const b = document.createElement('button');
      b.textContent = a.label + ' · ' + a.energy + ' energy' + (a.cost ? ' · ' + money(a.cost): '') + (a.trust ? ' · Trust ' + a.trust: '');
      b.disabled = !socialAvailable(state, 0, i, key);
      b.onclick = () => {
        socialAct(state, 0, i, key);
        render()
      };
      group.append(b)
    }
    if (relationship(state, 0, i)?.debts?.[0]) {
      const b = document.createElement('button');
      b.textContent = 'Repay loan';
      b.disabled = campaignFinished(state);
      b.onclick = () => {
        repay(state, 0, i);
        render()
      };
      group.append(b)
    }
    panel.append(group)
  })
}
