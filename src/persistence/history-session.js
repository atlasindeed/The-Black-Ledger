/* Opt-in, non-destructive runtime memory compaction.
   Primary saves/exports always materialize the complete version-1 campaign. */
(function(root) {
  'use strict';
  const archive=typeof module!=='undefined' && module.exports?require('./history-archive.js'):root.BlackLedgerHistoryArchive;
  function createHistorySession({store,keepDays=30}) {
    if(typeof store!=='function'||!Number.isSafeInteger(keepDays)||keepDays<1)throw Error('Invalid history session.');
    let owner=null,segments=[],recent=[],busy=false,epoch=0;
    function reset(nextState){
      // Switching campaigns is allowed; dropping the only archive pointers for
      // the currently compacted state is not.
      if(owner && (!nextState || nextState===owner)) return false;
      owner=null;segments=[];recent=[];epoch++;return true;
    }
    function prefix(rows,cutoff,minTail=0){
      let n=0;while(n<rows.length-minTail&&rows[n].day<cutoff)n++;
      return n;
    }
    async function compact(state) {
      if(busy)throw Error('History compaction already running.');
      if(!state||!Number.isSafeInteger(state.day)||!Array.isArray(state.ledger)||!Array.isArray(state.events))throw Error('Invalid campaign history.');
      const cutoff=Math.max(0,state.day-keepDays+1),ledger=state.ledger,events=state.events,day=state.day;
      const l=prefix(ledger,cutoff),e=prefix(events,cutoff,8);
      if(!l&&!e)return {ledger:0,events:0};
      const initialEpoch=epoch,lLength=ledger.length,eLength=events.length,segment={day,ledger:ledger.slice(0,l),events:events.slice(0,e)};
      const exact=JSON.stringify(segment);
      busy=true;
      try {
        const backend=store(),bundle=await archive.partitionHistory(segment,{keepDays:1});
        const generation=await backend.write(bundle),verified=await backend.read(generation);
        if(!verified||verified.generation!==generation||JSON.stringify(verified.snapshot)!==exact)throw Error('Archive verification failed.');
        if(epoch!==initialEpoch||state.day!==day||state.ledger!==ledger||state.events!==events||ledger.length!==lLength||events.length!==eLength||
           JSON.stringify({day,ledger:ledger.slice(0,l),events:events.slice(0,e)})!==exact)throw Error('Campaign changed during archive verification.');
        if(owner!==state){reset(state);owner=state;}
        const player=state.people?.[0]?.name;
        recent=[...recent,...segment.ledger.filter(row=>row.person===player)].slice(-5);
        segments.push({generation,ledger:l,events:e});
        // Only remove prefixes once their durable generation has read back exactly.
        state.ledger=ledger.slice(l);state.events=events.slice(e);
        return {ledger:l,events:e};
      } finally {busy=false;}
    }
    async function materialize(state) {
      if(busy)throw Error('History compaction already running.');
      if(owner!==state||!segments.length)return state;
      const backend=store(),ledger=[],events=[];
      for(const ref of segments){
        const result=await backend.read(ref.generation),s=result?.snapshot;
        if(result?.generation!==ref.generation||!s||s.ledger?.length!==ref.ledger||s.events?.length!==ref.events)throw Error('Missing archive segment.');
        for(const row of s.ledger)ledger.push(row);
        for(const row of s.events)events.push(row);
      }
      for(const row of state.ledger)ledger.push(row);
      for(const row of state.events)events.push(row);
      return {...state,ledger,events};
    }
    function priorPlayerLedger(state){return owner===state?recent.slice():[];}
    return {compact,materialize,priorPlayerLedger,reset};
  }
  const api={createHistorySession};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.BlackLedgerHistorySession=api;
})(typeof globalThis!=='undefined'?globalThis:this);
