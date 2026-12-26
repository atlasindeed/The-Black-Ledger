// An authored study binding is NOT a new physical site or a live rendered
// scene. It receives only canonical public venue membership from the actual
// state, and generic art-local anchors from a separately verified asset.
import {createHash} from 'node:crypto';
import {publicVenueFrame,compileSceneTemplate,stageSceneSlots} from './scene-presence.mjs';
const supported=new Set(['leisure','buybread','buyprovision','shop','visit','meet']);
const finite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const sha=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
export function compilePublicVenueStudy(index,anchorManifestBytes){
 if(!index||!sha(index.anchorManifestSha256)||!(typeof anchorManifestBytes==='string'||anchorManifestBytes instanceof Uint8Array)||createHash('sha256').update(anchorManifestBytes).digest('hex')!==index.anchorManifestSha256)throw Error('Authored anchor manifest hash does not match verified asset index');
 const study=JSON.parse(typeof anchorManifestBytes==='string'?anchorManifestBytes:Buffer.from(anchorManifestBytes).toString('utf8'));
 if(!study||!index||study.templateId!==index.templateId||study.venue!==index.venue||typeof study.templateId!=='string'||
    !sha(index.anchorManifestSha256)||!sha(index.geometrySha256)||!Array.isArray(study.groups)||!study.groups.length||
    !Array.isArray(study.accepted)||!Number.isFinite(study.clearance?.radius)||study.clearance.radius<=0||
    !Number.isFinite(study.clearance?.height)||study.clearance.height<=0)throw Error('Choose an authored public venue study and its verified manifest');
 if(study.groups.some(g=>typeof g.id!=='string'||!g.id||!finite(g.origin)||!Array.isArray(g.offsets)||!g.offsets.length||
   g.offsets.some(o=>!Array.isArray(o)||o.length!==2||!o.every(Number.isFinite))||g.radius!==study.clearance.radius||
   !Array.isArray(g.poses)||!g.poses.length||g.poses.some(p=>typeof p!=='string'||!p)||
   !Array.isArray(g.actions)||!g.actions.length||g.actions.some(a=>!supported.has(a))))throw Error('Malformed or unsupported art-local stage group');
 const slots=compileSceneTemplate(study);
 if(slots.length!==index.acceptedAnchors||slots.length!==study.accepted.length||
    new Set(slots.map(x=>x.id)).size!==slots.length||
    slots.some((x,i)=>!finite(study.accepted[i])||x.anchor.some((v,j)=>v!==study.accepted[i][j])))throw Error('Authored slot list differs from accepted clearance anchors');
 for(let i=0;i<slots.length;i++)for(let j=0;j<i;j++){const a=slots[i],b=slots[j];if(Math.hypot(a.anchor[0]-b.anchor[0],a.anchor[1]-b.anchor[1])+1e-9<a.radius+b.radius)throw Error('Authored study has overlapping cleared anchors');}
 return {study,slots};
}
export function stagePublicVenueStudy(s,{mode,venue,ward=null,viewerId=null},index,anchorManifestBytes){
 // The gate rejects nonexistent venue, wrong ward, and a viewer elsewhere.
 // Callers cannot provide actor IDs or global-scene membership.
 const actual=publicVenueFrame(s,{mode,venue,ward,viewerId});
 if(actual.scope.venue!==index?.venue)throw Error('Study does not match the actual public venue');
 const {study,slots}=compilePublicVenueStudy(index,anchorManifestBytes);
 const layout=stageSceneSlots(actual.presence,slots,actual.scope.id+':'+study.templateId,mode==='player'?viewerId:null);
 return {schema:'blackwater.public-venue-study-binding.v1',mode,scope:actual.scope,presence:actual.presence,
  study:{status:'study-binding-only',rendered:false,templateId:study.templateId,venue:study.venue,geometrySha256:index.geometrySha256,anchorManifestSha256:index.anchorManifestSha256,slotCapacity:slots.length,coordinateAuthority:'Blender art-local XYZ (Godot X/Z/-Y); not actual location'},
  layout};
}
