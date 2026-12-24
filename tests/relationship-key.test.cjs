const test=require('node:test'),assert=require('node:assert/strict'),{relationship}=require('../src/simulation/simulation.js');
test('numeric relationship lookup preserves old symmetric keys and legacy non-integer fallback',()=>{
 const reference=(s,i,j)=>s.relationships?.[[i,j].sort((a,b)=>a-b).join(':')]??null;
 const entries=[0,-0,1,2,10,99,-9,Number.MAX_SAFE_INTEGER,2.5,'10','02',null,undefined,NaN];
 const s={relationships:{}};
 for(const i of entries)for(const j of entries){
  const key=[i,j].sort((a,b)=>a-b).join(':');s.relationships[key]={key};
 }
 for(const i of entries)for(const j of entries)assert.equal(relationship(s,i,j),reference(s,i,j));
 assert.equal(relationship({},0,1),null);
 assert.equal(relationship({relationships:{}},1,2),null);
});
