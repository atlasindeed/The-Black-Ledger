const $=id=>document.getElementById(id);
const make=(tag,str,cls)=>{const el=document.createElement(tag);if(str!=null)el.textContent=str;if(cls)el.className=cls;return el;};
const money=n=>Number(n).toLocaleString('en-GB')+'d';
let active=null,opened=new Set(),allCases=[];
let solved=new Set(),storageKey=null;
const request=async(path,body)=>{const r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const d=await r.json();if(!r.ok)throw Error(d.error||'The clerk is unavailable.');return d;};
function message(t){$('verdict').textContent=t;$('verdict').className='';}
function showArchive(list){$('case-list').replaceChildren();
 const filter=$('filter').value;$('completed').textContent=allCases.filter(e=>solved.has(e.id+'|'+e.name)).length+' / '+allCases.length+' files settled';
 list=[...list];if(filter==='notable')list=list.filter(e=>e.notable).sort((a,b)=>b.amount-a.amount||b.assetInterests-a.assetInterests);if(filter==='complex')list.sort((a,b)=>b.complexityScore-a.complexityScore);if(filter==='open')list=list.filter(e=>!solved.has(e.id+'|'+e.name));
 for(const e of list){const b=make('button',null,'card');b.append(make('span','WEEK '+e.week+' / '+e.complexity.toUpperCase()),make('strong',e.name),make('small',e.candidates+' claimants · '+money(e.amount)+' cash'+(e.assetInterests?' · '+e.assetInterests+' firm interests':'')+(solved.has(e.id+'|'+e.name)?' · ✓ Settled':'')));b.onclick=()=>flow.load(()=>begin(e.id)).catch(e=>{$('case-list').prepend(make('p',e.message));});$('case-list').append(b);}
 if(!list.length)$('case-list').append(make('p','No recorded estates match this collection. Choose another collection, or generate a different seed or longer recorded period.'));
}
async function begin(id){
 const d=await request('begin',{caseId:id});active=d;opened=new Set();$('archive').hidden=true;$('desk').hidden=false;
 $('case-code').textContent=d.summary.id.toUpperCase().replaceAll(':',' / ');$('subject').textContent=d.summary.name;$('case-detail').textContent='Week '+d.summary.week+' · '+d.summary.candidates+' potential claimants · '+d.summary.complexity+' file';$('policy').textContent=d.policy;$('rulebook').open=false;
 $('documents').replaceChildren();$('claimant').replaceChildren(make('option','Choose from the file'));$('claimant').firstChild.value='';$('rival').replaceChildren(make('option','Choose a competing claimant'));$('rival').firstChild.value='';$('rivalReason').selectedIndex=0;$('basis').selectedIndex=0;$('cash').value='';message('');
 for(const c of d.candidates){const o=make('option',c.name);o.value=c.id;$('claimant').append(o);const r=make('option',c.name);r.value=c.id;$('rival').append(r);}
 for(const doc of d.documents){const b=make('button',doc.title,'file');b.dataset.id=doc.id;b.onclick=()=>flow.run(()=>readDoc(doc.id)).catch(e=>message(e.message));$('documents').append(b);}
 $('progress').textContent='0 / '+d.documents.length;
 await readDoc('docket');window.scrollTo({top:0,behavior:'instant'});
}
async function readDoc(id){
 const d=await request('document',{session:active.session,documentId:id});opened.add(id);$('progress').textContent=opened.size+' / '+active.documents.length;
 for(const b of $('documents').children){b.classList.toggle('opened',opened.has(b.dataset.id));b.classList.toggle('selected',b.dataset.id===id);}
 const dl=make('dl');for(const [k,v] of d.rows)dl.append(make('dt',k),make('dd',v));
 $('paper').replaceChildren(make('div','BLACKWATER RECORDS OFFICE · '+d.id.toUpperCase(),'paper-mark'),make('h2',d.title),make('p',d.source,'source'),dl);
}
const flow=createSliceFlow({caseKey:()=>active?.summary.id,wasRevealed:()=>!!active&&solved.has(active.summary.id+"|"+active.summary.name),submit:'#claim button',fields:'#claim select,#claim input',canSubmit:()=>!!active&&$('claim').checkValidity()&&$('claimant').value!==$('rival').value,replay:()=>begin(active.summary.id),readyText:()=>$('claimant').value!==''&&$('claimant').value===$('rival').value?'Choose a different competing claimant.':'Complete the claim from the opened records.',commitText:'The clerk is checking the settlement…'});flow.refresh();$('claim').addEventListener('input',()=>flow.refresh());$('claim').addEventListener('change',()=>flow.refresh());
$('back').onclick=()=>{flow.reset();$('archive').hidden=false;$('desk').hidden=true;active=null;showArchive(allCases);window.scrollTo({top:0,behavior:'instant'});};
$('claim').onsubmit=ev=>{ev.preventDefault();flow.commit(async()=>{const v=await request('claim',{session:active.session,claim:{personId:Number($('claimant').value),basis:$('basis').value,cash:Number($('cash').value),rivalId:Number($('rival').value),rivalReason:$('rivalReason').value}});if(!v.accepted){message(v.reason);return v;}
 solved.add(active.summary.id+'|'+active.summary.name);try{if(storageKey)localStorage.setItem(storageKey,JSON.stringify([...solved]));}catch{}
 $('verdict').className='accepted';$('verdict').replaceChildren(make('h3','Finding accepted · Probate entered'),make('p',v.name+' is the recorded '+v.basis+'. The clerk confirms '+money(v.cash)+' transferred'+(v.debt==null?'.':'; '+money(v.debt)+' recorded debt inherited separately.')),make('p',v.competingClaimant+': '+v.competingReason+'.'),make('p',v.otherClaimants+' competing claimant records; '+v.filesOpened+' of '+v.totalFiles+' documents inspected.'));return v;
},v=>v.accepted).catch(e=>message(e.message));};
$('filter').onchange=()=>showArchive(allCases);
fetch('/api/cases').then(async response=>{if(!response.ok)throw Error('Estate register unavailable');const key=response.headers.get('X-Blackwater-Archive');storageKey=key?'heir-settled-v2:'+key:null;try{if(storageKey)solved=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]'));}catch{}allCases=await response.json();showArchive(allCases);}).catch(e=>{$('case-list').textContent=e.message});
