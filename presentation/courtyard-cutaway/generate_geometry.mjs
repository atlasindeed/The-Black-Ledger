// Export only actual recorded binding and existing authored workshop anchors.
// All boxes below are original illustrative low-detail art, not live inventory.
import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const [checkout,out='geometry.json']=process.argv.slice(2);
const {startCampaign}=await import(pathToFileURL(checkout+'/reboot/campaign-start.mjs'));
const {compileSceneSlots}=await import(pathToFileURL(checkout+'/reboot/scene-presence.mjs'));
const s=startCampaign(1851),stateHash=createHash('sha256').update(JSON.stringify(s)).digest('hex');
const site=s.propertySites.sites.find(x=>x.id==='site:3:01'),plot=s.spatialLayout.plots[site.id]??Object.values(s.spatialLayout.plots).find(x=>x.siteId===site.id);
assert.ok(site.occupant===12&&plot.buildingId===site.buildingId);
const f=s.firms[site.occupant];assert.equal(f.name,'Cobb Bakery');assert.equal(plot.template,'bakery_brick');
const slots=compileSceneSlots('ordinary-workshop').map(x=>({id:x.id,artAnchor:x.anchor,location:[x.anchor[0],x.anchor[2],-x.anchor[1]],radius:x.radius,poses:x.poses,actions:x.actions}));
assert.equal(slots.length,14);
const palette={stone:'#b5aa90',plaster:'#d8cab0',trim:'#6b5943',wood:'#72523b',woodLight:'#9a754e',woodDark:'#4f392c',brick0:'#946153',brick1:'#a4715c',brick2:'#89574b',mortar:'#c4ae94',roof:'#485958',roof2:'#60706b',glass:'#81a2a4',teal:'#45676a',iron:'#423c38',brass:'#b4965b',paper:'#d8c7aa',ground:'#8f8e7a'};
let parts=[];
function piece(id,position,size,material,layer='keep',floor=0,shape='box',rotation=[0,0,0],furniture=false){
 assert.ok(palette[material]&&position.every(Number.isFinite)&&size.every(x=>x>0));
 parts.push({id,position,size,material,layer,floor,shape,rotation,furniture});
}
const add=piece;
add('floor:base',[0,-.12,0],[6.7,.24,11.1],'stone');
for(let z=0;z<36;z++)for(let x=0;x<3;x++){
 const dx=(z%2)*.06;add('floor:plank:'+z+':'+x,[(x-1)*2.13+dx,.035,-5.25+z*.30],[2.07,.07,.285],['wood','woodLight','wood'][((z*7+x*3)%3)]);
}
const walls=[{id:'front',normal:[0,0,1],cx:0,cz:5.47,width:6.6,layer:'front',alongX:true},{id:'rear',normal:[0,0,-1],cx:0,cz:-5.47,width:6.6,layer:'rear',alongX:true},{id:'right',normal:[1,0,0],cx:3.24,cz:0,width:10.8,layer:'right',alongX:false},{id:'left',normal:[-1,0,0],cx:-3.24,cz:0,width:10.8,layer:'left',alongX:false}];
for(const w of walls){
 const size=w.alongX?[w.width,3.55,.22]:[.22,3.55,w.width];
 add('wall:'+w.id,[w.cx,1.82,w.cz],size,'mortar',w.layer);
 add('wall-inner:'+w.id,[w.cx-w.normal[0]*.13,1.82,w.cz-w.normal[2]*.13],w.alongX?[w.width-.18,3.45,.028]:[.028,3.45,w.width-.18],'plaster',w.layer);
 const cols=Math.floor((w.width-.08)/.46);
 for(let row=0;row<18;row++)for(let col=0;col<cols;col++){
  const u=-w.width/2+.255+col*.46+(row%2)*.14;if(u+.22>w.width/2)continue;
  const p=[w.cx+(w.alongX?u:w.normal[0]*.135),.18+row*.19,w.cz+(w.alongX?w.normal[2]*.135:u)];
  const material='brick'+((row*13+col*7+w.id.length)%3);
  add('brick:'+w.id+':'+row+':'+col,p,w.alongX?[.438,.167,.047]:[.047,.167,.438],material,w.layer);
 }
 for(const h of [.12,.84,3.48]){
  const p=[w.cx+w.normal[0]*.15,h,w.cz+w.normal[2]*.15];add('rail:'+w.id+':'+h,p,w.alongX?[w.width+.07,.13,.19]:[.19,.13,w.width+.07],'trim',w.layer);
 }
}
function frontWindow(id,x,z,layer){
 add(id+':glass',[x,2.19,z],[1.1,1.46,.10],'glass',layer);
 for(const dx of [-.58,.58])add(id+':stile:'+dx,[x+dx,2.19,z+.03],[.1,1.62,.14],'teal',layer);
 for(const y of [1.39,2.18,2.99])add(id+':cross:'+y,[x,y,z+.04],[1.25,.10,.17],'stone',layer);
 add(id+':muntin',[x,2.19,z+.09],[.07,1.46,.11],'teal',layer);
}
frontWindow('front:west-window',-2,5.65,'front');frontWindow('front:east-window',2,5.65,'front');
add('front:door',[0,1.15,5.65],[1.22,2.2,.13],'teal','front');for(const dx of [-.66,.66])add('front:door-frame:'+dx,[dx,1.18,5.73],[.11,2.35,.16],'stone','front');
add('front:door-lintel',[0,2.38,5.73],[1.43,.14,.15],'stone','front');
add('front:signboard',[0,3.13,5.74],[3.5,.38,.13],'teal','front');
add('front:steps',[0,.06,5.97],[1.65,.12,.46],'stone','front');
// Exact triangular end walls close the roof without a stepped projection
// through the tiles. Roof occlusion only, no additional occupied floor.
for(const side of [-1,1])add('gable:'+side,[0,4.28,side*5.43],[6.34,1.38,.24],'brick1','roof',1,'prism');
for(const side of [-1,1]){
 const x=side*3.39,layer=side===1?'right':'left';
 for(const z of [-3.35,0,3.35]){
  const id='side-window:'+side+':'+z;
  add(id+':glass',[x,2.17,z],[.07,1.33,.98],'glass',layer);
  for(const dz of [-.53,.53])add(id+':stile:'+dz,[side*3.41,2.17,z+dz],[.10,1.47,.09],'teal',layer);
  for(const y of [1.44,2.17,2.90])add(id+':cross:'+y,[side*3.41,y,z],[.10,.10,1.13],'stone',layer);
  add(id+':muntin',[side*3.44,2.17,z],[.05,1.32,.055],'teal',layer);
 }
}
// Roof boards are thin sloped pieces, occluders only. This is a roof, not
// an engine-declared extra occupied floor.
for(const side of [-1,1]){
 const angle=side===-1?24:-24;
 add('roof:plane:'+side,[side*1.67,4.28,0],[3.75,.14,11.55],'roof','roof',1,'box',[0,0,angle]);
 for(let row=0;row<8;row++)for(let col=0;col<21;col++){
  const x=side*(.18+row*.43),y=5.125-Math.abs(x)*Math.tan(Math.PI*24/180);
  add('roof:tile:'+side+':'+row+':'+col,[x,y,-5.4+col*.54],[.50,.07,.512],(row+col)%5===0?'roof2':'roof','roof',1,'box',[0,0,angle]);
 }
}
add('roof:ridge',[0,5.12,0],[.18,.16,11.65],'roof2','roof',1);
add('chimney',[2.18,4.73,-3.85],[.72,2.35,.69],'brick2','roof',1);
for(const y of [5.78,5.91])add('chimney:cap:'+y,[2.18,y,-3.85],[.85,.12,.83],'stone','roof',1);
// Original furniture silhouettes, placed off reserved scene anchors. No
// inventory, goods quantity, actor or labor role is inferred.
function table(id,x,z,w,d){
 add(id+':top',[x,.91,z],[w,.11,d],'woodLight','keep',0,'box',[0,0,0],true);
 for(const dx of [-w/2+.14,w/2-.14])for(const dz of [-d/2+.13,d/2-.13])
  add(id+':leg:'+dx+':'+dz,[x+dx,.46,z+dz],[.12,.90,.12],'woodDark','keep',0,'box',[0,0,0],true);
 add(id+':brace',[x,.40,z],[w-.21,.10,.08],'woodDark','keep',0,'box',[0,0,0],true);
}
table('furn:front-bench',0,4.09,2.55,.80);
table('furn:right-table',2.32,.65,.95,2.28);
table('furn:right-rear',2.35,-3.30,.92,1.70);
function shelves(id,x,z,w){
 for(const dx of [-w/2+.06,w/2-.06])add(id+':end:'+dx,[x+dx,1.05,z],[.12,2.06,.46],'woodDark','keep',0,'box',[0,0,0],true);
 for(const y of [.28,.87,1.46,2.02])add(id+':shelf:'+y,[x,y,z],[w,.10,.47],'woodLight','keep',0,'box',[0,0,0],true);
 add(id+':back',[x,1.09,z-.23],[w,1.94,.06],'wood','keep',0,'box',[0,0,0],true);
}
shelves('furn:rear-shelf-left',-1.75,-4.93,2.25);shelves('furn:rear-shelf-right',1.05,-4.93,2.55);
for(const [id,x,z] of [['front-east',2.35,3.90],['rear-east',2.35,-4.24]]){
 add('furn:stool:'+id+':seat',[x,.48,z],[.42,.10,.42],'woodLight','keep',0,'cylinder',[0,0,0],true);
 for(const dx of [-.12,.12])for(const dz of [-.12,.12])add('furn:stool:'+id+':leg:'+dx+':'+dz,[x+dx,.25,z+dz],[.075,.43,.075],'woodDark','keep',0,'box',[0,0,0],true);
}
const unique=new Set(parts.map(x=>x.id));assert.equal(unique.size,parts.length);
let tests=0;
for(const p of parts.filter(x=>x.furniture))for(const a of slots){
 // Furniture components are axis aligned (cylinders conservatively AABB);
 // no illustrative actor reservation overlaps a furnishing footprint.
 tests++;const dx=Math.max(0,Math.abs(a.location[0]-p.position[0])-p.size[0]/2),dz=Math.max(0,Math.abs(a.location[2]-p.position[2])-p.size[2]/2);
 assert.ok(Math.hypot(dx,dz)>=a.radius+.035,p.id+' overlaps '+a.id);
}
const materialized={schema:'blackwater.presentation-batch-study.v1',binding:{seed:1851,sourceStateHash:stateHash,siteId:site.id,buildingId:site.buildingId,firmId:f.id,name:f.name,template:plot.template,ward:plot.ward,center:plot.center,bounds:plot.bounds,frontageId:plot.frontageId,siteLevel:site.level,scope:'actual registered opening workplace; room/roof art illustrative only'},slots,palette,parts,placementChecks:tests,note:'No state, ownership, stock, employee, elevation/floor count, physical path or furnishing ownership asserted. Art-only shell/geometry, x/z relative to actual projected parcel center.'};
assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),stateHash,'pure export');
// All geometry fits existing authored parcel, including conservative rotated roof envelopes.
for(const p of parts){
 const t=p.rotation[2]*Math.PI/180,halfX=Math.abs(Math.cos(t))*p.size[0]/2+Math.abs(Math.sin(t))*p.size[1]/2;
 assert.ok(Math.abs(p.position[0])+halfX<=3.5+.001&&Math.abs(p.position[2])+p.size[2]/2<=7+.001,p.id+' outside projected parcel');
}
fs.writeFileSync(out,JSON.stringify(materialized,null,2)+'\n');console.log(JSON.stringify({binding:materialized.binding,parts:parts.length,slots:slots.length,placementChecks:tests}));
