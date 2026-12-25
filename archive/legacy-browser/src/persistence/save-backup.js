/* Portable saves: version-1 campaign JSON, optionally wrapped in lossless gzip. */
(function(root) {
  'use strict';
  const DEFAULT_LIMIT = 256 * 1024 * 1024;
  async function encode(json, { CompressionStream = root.CompressionStream, maxBytes = DEFAULT_LIMIT } = {}) {
    if (typeof json !== 'string')throw new TypeError('Snapshot must be JSON text.');
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 1)throw new TypeError('Invalid backup limit.');
    const plain = new Blob([json], { type: 'application/json' });
    if (plain.size > maxBytes)throw new Error('Backup exceeds supported uncompressed size.');
    if (typeof CompressionStream !== 'function')return { blob: plain, extension: '.json' };
    try{
      const stream = plain.stream().pipeThrough(new CompressionStream('gzip'));
      const blob = await new Response(stream, { headers: { 'Content-Type': 'application/gzip' } }).blob();
      if (blob.size > maxBytes)return { blob: plain, extension: '.json' };
      return { blob, extension: '.json.gz' };
    }catch {
      return { blob: plain, extension: '.json' };
    }
  }
  async function readText(stream, limit) {
    const reader = stream.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    const parts = [];
    try{
      for (; ; ) {
        const { value, done } = await reader.read();
        if (done)break;
        size += value.byteLength;
        if (size > limit) {
          await reader.cancel();
          throw new Error('Backup exceeds supported uncompressed size.');
        }
        parts.push(decoder.decode(value, { stream: true }));
      }
      parts.push(decoder.decode());
      return parts.join('');
    }finally{
      reader.releaseLock();
    }
  }
  async function decode(blob, { DecompressionStream = root.DecompressionStream, maxBytes = DEFAULT_LIMIT } = {}) {
    if (!blob || !Number.isSafeInteger(maxBytes) || maxBytes < 1)throw new TypeError('Invalid backup input.');
 // Reject oversized input before decoding; also limit decompressed stream size.
 if (blob.size > maxBytes)throw new Error('Backup exceeds supported size.');
    const header = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
    let stream = blob.stream();
    if (header[0] === 0x1f && header[1] === 0x8b) {
      if (typeof DecompressionStream !== 'function')throw new Error('This browser cannot decompress gzip backups.');
      stream = stream.pipeThrough(new DecompressionStream('gzip'));
    }
    return readText(stream, maxBytes);
  }
// Primary storage uses the same proven codec, but never depends on compression.
// Only write a tagged gzip record if this environment can also read it and it saves space.
function createPrimaryCodec({ CompressionStream = root.CompressionStream, DecompressionStream = root.DecompressionStream } = {}) {
    if (typeof CompressionStream !== 'function' || typeof DecompressionStream !== 'function')return null;
    return {
      async pack(json) {
        try{
          const result = await encode(json, { CompressionStream });
          if (result.extension === '.json.gz' && result.blob.size < json.length)
          return { format: 'vcs-json-gzip/1', blob: result.blob };
        }catch {/* Oversized, unsupported or failed compression: persist the original string. */}
        return json;
      },
      async unpack(record) {
        const header = new Uint8Array(await record.blob.slice(0, 2).arrayBuffer());
        if (header[0] !== 0x1f || header[1] !== 0x8b)throw new Error('Invalid gzip primary record.');
        return decode(record.blob, { DecompressionStream });
      }
    };
  }
  const api = { encode, decode, createPrimaryCodec };
  if (typeof module !== 'undefined' && module.exports)module.exports = api;
  else root.BlackLedgerBackups = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
