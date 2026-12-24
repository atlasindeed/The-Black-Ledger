/* Prototype lossless history archive. Never truncates or mutates a source campaign.
   The hot snapshot is NOT a drop-in simulation save; restore before loading. */
(function(root) {
  'use strict';
  const FORMAT = 'vcs-history-archive/1', HOT_FORMAT = 'vcs-history-hot/1', FIELDS = ['ledger', 'events'];
  const nat = n => Number.isSafeInteger(n) && n >= 0;
  async function digest(value) {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    const hash = await root.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('');
  }
  function validRows(rows) {
    return Array.isArray(rows) && rows.every(row => row && typeof row === 'object' && !Array.isArray(row) && nat(row.day));
  }
  function own(o, k) {
    return Object.hasOwn(o, k)
  }
  async function partitionHistory(snapshot, { keepDays = 30, chunkRows = 10000 } = {}) {
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) || !nat(snapshot.day) ||
    !Number.isSafeInteger(keepDays) || keepDays < 1 || !Number.isSafeInteger(chunkRows) || chunkRows < 1 || chunkRows > 100000)
    throw Error('Invalid archive parameters.');
    const cutoff = Math.max(0, snapshot.day - keepDays + 1), hotState = { ...snapshot }, fields = {}, chunks = {};
    const snapshotSHA256 = await digest(snapshot);
    for (const key of FIELDS) {
      if (!own(snapshot, key))continue;
      const rows = snapshot[key];
      if (!validRows(rows))throw Error('Invalid history: ' + key);
  // Only archive the contiguous prefix. If legacy data is out of order,
  // preserve its original order and keep later old rows in the hot suffix.
  let count = 0;
      while (count < rows.length && rows[count].day < cutoff)count++;
      hotState[key] = rows.slice(count);
      const blocks = [];
      for (let start = 0; start < count; start += chunkRows) {
        const data = rows.slice(start, Math.min(start + chunkRows, count));
        blocks.push({ start, count: data.length, sha256: await digest(data), rows: data });
      }
      chunks[key] = blocks;
      fields[key] = { archived: count, hot: rows.length - count, total: rows.length, blocks: blocks.length };
    }
    const hot = { format: HOT_FORMAT, state: hotState };
    const manifest = { format: FORMAT, day: snapshot.day, cutoff, fields, snapshotSHA256, hotSHA256: await digest(hot) };
    return { hot, manifest, chunks };
  }
  async function restoreHistory({ hot, manifest, chunks } = {}) {
    if (!hot || hot.format !== HOT_FORMAT || !hot.state || !manifest || !chunks || manifest.format !== FORMAT || manifest.day !== hot.state.day ||
    !manifest.fields || typeof manifest.fields !== 'object' || Array.isArray(manifest.fields) ||
    !nat(manifest.day) || !nat(manifest.cutoff) || manifest.cutoff > manifest.day ||
    Object.keys(manifest.fields).some(k => !FIELDS.includes(k)) ||
    Object.keys(chunks).some(k => !own(manifest.fields, k)))throw Error('Invalid or unsupported history manifest.');
    if (await digest(hot) !== manifest.hotSHA256)throw Error('Hot snapshot integrity mismatch.');
    const restored = { ...hot.state };
    for (const key of FIELDS) {
      if (!own(manifest.fields, key)) {
        if (own(hot.state, key))throw Error('Missing history manifest: ' + key);
        continue;
      }
      const f = manifest.fields[key], blocks = chunks[key], tail = hot.state[key];
      if (!f || ![f.archived, f.hot, f.total, f.blocks].every(nat) || f.total !== f.archived + f.hot ||
      !validRows(tail) || tail.length !== f.hot || !Array.isArray(blocks) || blocks.length !== f.blocks)
      throw Error('History manifest counts mismatch: ' + key);
      const rows = [];
      let next = 0;
      for (const block of blocks) {
        if (!block || block.start !== next || !nat(block.count) || block.count === 0 || !validRows(block.rows) ||
        block.rows.length !== block.count || block.rows.some(row => row.day >= manifest.cutoff) ||
        await digest(block.rows) !== block.sha256)throw Error('Invalid or damaged history chunk: ' + key);
        for (const row of block.rows)rows.push(row);
        next += block.count;
      }
      if (next !== f.archived)throw Error('Missing history records: ' + key);
      for (const row of tail)rows.push(row);
      if (rows.length !== f.total)throw Error('Restored history count mismatch: ' + key);
      restored[key] = rows;
    }
    if (await digest(restored) !== manifest.snapshotSHA256)throw Error('Full snapshot integrity mismatch.');
    return restored;
  }
  const api = { partitionHistory, restoreHistory };
  if (typeof module !== 'undefined' && module.exports)module.exports = api;
  else root.BlackLedgerHistoryArchive = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
