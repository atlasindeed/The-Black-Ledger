for (const [key, b] of Object.entries(backgrounds)) {
  const opt = document.createElement('option');
  opt.value = key;
  opt.textContent = b.label;
  el('background').append(opt)
}
function preview() {
  const b = backgrounds[el('background').value];
  el('backgroundInfo').textContent = money(b.cash) + ' · ' + districts[b.place] + ' · ' + Object.entries(b.skills).map(([k, v]) => k + ' ' + v).join(' / ')
}
el('background').onchange = preview;
preview();
el('reset').onclick = () => el('creation').showModal();
el('cancelCreation').onclick = () => el('creation').close();
el('profile').onsubmit = e => {
  e.preventDefault();
  try{
    const profile = { name: el('characterName').value, background: el('background').value };
    state = el('fundedEconomy')?.checked ? freshCampaign(profile,{fundedHouseholds:true}) : el('seededEconomy').checked ? freshCampaign(profile): fresh(profile);
    el('creation').close();
    render();
    if (typeof historySession !== 'undefined') historySession.reset(state)
  }catch (err) {
    el('backgroundInfo').textContent = err.message
  }
};
el('mapMode').onchange = () => renderCity(state.people[0]);
render();
