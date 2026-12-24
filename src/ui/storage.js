const saves = BlackLedgerSaves.createSaveStore({
  indexedDB: () => window.indexedDB,
  legacyStorage: () => window.localStorage,
  primaryCodec: BlackLedgerBackups.createPrimaryCodec()
});
const historySession = BlackLedgerHistorySession.createHistorySession({
  store: () => BlackLedgerHistoryArchiveStore.createHistoryArchiveStore({
    indexedDB: window.indexedDB, databaseName: 'vcs-history-archive-session'
  })
});
let storageBusy = false;
async function withStorage(work) {
  if (storageBusy)return;
  storageBusy = true;
  const panel = document.querySelector('main');
  panel.inert = true;
  panel.setAttribute('aria-busy', 'true');
  try{
    await work();
  }finally{
    panel.inert = false;
    panel.removeAttribute('aria-busy');
    storageBusy = false;
  }
}
function replaceCampaign(json) {
  const next = migrateSave(JSON.parse(json)), previous = state;
  state = next;
  try{
    render();
  }catch (err) {
    state = previous;
    render();
    throw err;
  }
  historySession.reset(state);
}
el('save').onclick = () => withStorage(async() => {
  el('notice').textContent = 'Saving campaign…';
  try{
    const source = await saves.write(JSON.stringify(await historySession.materialize(state)));
    el('notice').textContent = source === 'indexeddb' ? 'Campaign saved.': 'Campaign saved (limited browser storage).';
  }catch (err) {
    el('notice').textContent = BlackLedgerSaves.saveErrorMessage(err);
  }
});
el('load').onclick = () => withStorage(async() => {
  el('notice').textContent = 'Loading campaign…';
  let record;
  try{
    record = await saves.read();
  }catch {
    el('notice').textContent = 'Campaign storage is unavailable. No campaign was changed.';
    return;
  }
  if (!record) {
    el('notice').textContent = 'No saved campaign found.';
    return;
  }
  try{
    replaceCampaign(record.json);
    el('notice').textContent = 'Campaign loaded.';
  }catch {
    el('notice').textContent = 'Saved campaign is incompatible or damaged. No campaign was changed.';
  }
});
el('exportSave').onclick = () => withStorage(async() => {
  el('notice').textContent = 'Preparing backup…';
  try{
    const result = await BlackLedgerBackups.encode(JSON.stringify(await historySession.materialize(state)));
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'black-ledger-day-' + state.day + result.extension;
    document.body.append(link);
    link.click();
    link.remove();
  // Give the browser time to initiate its download before revoking the object URL.
  setTimeout(() => URL.revokeObjectURL(url), 30000);
    el('notice').textContent = 'Backup download requested. Stored campaign unchanged.';
  }catch {
    el('notice').textContent = 'Could not export campaign. Stored campaign unchanged.';
  }
});
// Per-campaign attempt cadence. Retry a failed archive only at the next
// interval (or by an explicit manual request); never block advancement forever.
const historyAttempts = new WeakMap();
async function compactSessionHistory({automatic=false} = {}) {
  if (storageBusy) return;
  const campaign = state;
  if (automatic && (!el('autoCompactHistory').checked ||
      campaign.day < 60 || campaign.day < (historyAttempts.get(campaign) ?? 30) + 30)) return;
  historyAttempts.set(campaign, campaign.day);
  return withStorage(async () => {
    el('notice').textContent = 'Archiving older session history…';
    try {
      const result = await historySession.compact(campaign);
      el('notice').textContent = result.ledger || result.events
        ? 'Archived ' + (result.ledger + result.events) + ' older history rows. Your complete campaign is available for save/export.'
        : 'No older history to compact.';
    } catch {
      el('notice').textContent = 'Could not compact session history. Existing records were not removed.';
    }
  });
}
el('compactHistory').onclick = () => compactSessionHistory();
el('autoCompactHistory').onchange = () => compactSessionHistory({automatic:true});
el('importSave').onclick = () => el('backupFile').click();
el('backupFile').onchange = () => {
  const file = el('backupFile').files?.[0];
  el('backupFile').value = '';
  if (!file || !window.confirm('Replace the current session with this backup? Your stored save will not change until you save again.'))return;
  return withStorage(async() => {
    el('notice').textContent = 'Reading backup…';
    try{
      replaceCampaign(await BlackLedgerBackups.decode(file));
      el('notice').textContent = 'Backup loaded. Save campaign to keep this session in browser storage.';
    }catch {
      el('notice').textContent = 'Backup cannot be loaded (damaged, incompatible, or too large). No campaign was changed.';
    }
  });
};
