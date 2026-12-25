"""Offline verification render of the exact player-facing Godot packet.
Blender uses corresponding GLBs, authored anchors, cameras and approximate rig poses.
It is not a Godot framebuffer capture; no simulation state is written."""
import bpy, json, math, sys, pathlib
from mathutils import Vector, Quaternion, Matrix
proof_dir=pathlib.Path(__file__).resolve().parent
project=proof_dir.parents[1]
art=project/'art'
cfgs=json.loads((project/'plates.json').read_text())
style=json.loads((project/'cast.json').read_text())
key=sys.argv[sys.argv.index('--')+1]
packet=json.loads((proof_dir/f'{key}.json').read_text())
cfg=cfgs[packet['plate']]
def v(p):return Vector((p[0],-p[2],p[1]))
def scene_reset():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for x in list(bpy.data.meshes):
  if x.users==0:bpy.data.meshes.remove(x)
def import_asset(name,at=(0,0,0),yaw=0,scale=1):
 before=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(art/(name+'.glb')))
 new=list(set(bpy.data.objects)-before)
 parent=bpy.data.objects.new('Placement '+name,None);bpy.context.collection.objects.link(parent)
 for o in new:
  if o.parent not in new:o.parent=parent
 parent.location=v(at);parent.rotation_euler.z=yaw;parent.scale=(scale,)*3
 return parent,new
def rotate_global(arm,bone,delta):
 b=arm.pose.bones.get(bone)
 if not b:return
 loc=b.head.copy();b.matrix=Matrix.Translation(loc) @ delta.to_matrix().to_4x4() @ Matrix.Translation(-loc) @ b.matrix
 bpy.context.view_layer.update()
def aim(arm,bone,child,d):
 b=arm.pose.bones.get(bone);c=arm.pose.bones.get(child)
 if not b or not c:return
 orig=(c.head-b.head).normalized()
 target=v(d)
 if orig.length>0 and target.length>0:rotate_global(arm,bone,orig.rotation_difference(target.normalized()))
def actor(a):
 ident=int(a['actorId']);pool=style['pool'][a['look']]
 asset=style['named'].get(str(ident),pool[(ident*17+ident//7)%len(pool)])
 an=a.get('artAnchor',a['anchor'])
 pos=Vector((an[0],an[2],-an[1]))+Vector(cfg['offset'])
 pose=style['poses'][a['pose']]
 yaw=math.radians(pose[0]*(-1 if pos.x>0 else 1)+(ident*37%31-15))
 if cfg['reverseEvery']>0 and ident%int(cfg['reverseEvery'])==2:yaw+=math.pi*.77
 parent,objects=import_asset('actor-'+str(int(asset))+'-weighted',pos,yaw,.98+(ident*29%8)/100.)
 arm=next((o for o in objects if o.type=='ARMATURE'),None)
 if arm:
  # Same requested directions as the Godot library. Coordinate conversion
  # and imported rig may give a slightly different pose.
  for side,sgn in [('l',1),('r',-1)]:
   aim(arm,'upperarm_'+side,'lowerarm_'+side,(sgn*.11,-1,.04))
   aim(arm,'lowerarm_'+side,'hand_'+side,(sgn*.035,-1,.07))
  aim(arm,'lowerarm_r','hand_r',pose[1]);aim(arm,'lowerarm_l','hand_l',pose[2])
  rotate_global(arm,'spine_03',Quaternion((1,0,0),math.radians(pose[3])))
  rotate_global(arm,'head',Quaternion((0,0,1),math.radians(ident*23%31-15)))
 parent.name='Present actor '+str(ident)
scene_reset()
if cfg.get('stageGround'):
 bpy.ops.mesh.primitive_plane_add(size=2,location=(0,0,-.012));o=bpy.context.object;o.scale=(10,9,1)
 m=bpy.data.materials.new('Paving background');m.diffuse_color=(.16,.14,.11,1);o.data.materials.append(m)
for item in cfg['set']:
 parent,objects=import_asset(item[0],item[1],math.radians(item[2]),item[3])
 for m in objects:
  if m.type!='MESH':continue
  name=m.name
  if len(item)>4 and item[4] not in name:m.hide_render=True
  elif item[0] in cfg.get('transforms',{}):
   adj=cfg['transforms'][item[0]]
   if 'ground' in name:m.scale=(adj['ground'][0],adj['ground'][2],adj['ground'][1])
   else:m.location+=v(adj['pavilion'])
  if any(word in name for word in cfg['hide']+cfg.get('hideByAsset',{}).get(item[0],[])):m.hide_render=True
  for prop,field in cfg['props'].items():
   if prop in name:m.hide_render=not packet.get(field,0)>0
for a in packet['actors']:actor(a)
def camera(spec):
 pos,target,fov=spec
 bpy.ops.object.camera_add(location=v(pos))
 c=bpy.context.object;c.rotation_euler=(v(target)-c.location).to_track_quat('-Z','Y').to_euler();c.data.sensor_fit='VERTICAL';c.data.sensor_height=24;c.data.lens=24/(2*math.tan(math.radians(fov)/2))
 bpy.context.scene.camera=c
camera(cfg['cameras']['wide'])
def light(name,kind,location,energy,color,sz=5,aim_at=None):
 ld=bpy.data.lights.new(name,kind);ld.energy=energy;ld.color=color
 if kind=='AREA':ld.shape='DISK';ld.size=sz
 o=bpy.data.objects.new(name,ld);bpy.context.collection.objects.link(o);o.location=location
 if aim_at is not None:o.rotation_euler=(Vector(aim_at)-o.location).to_track_quat('-Z','Y').to_euler()
 return o
# Soft window light with a pale bounce and deliberately darker edges.
interior=key in ['tavern','warehouse','gaming','bakery']
light('Window key','AREA',(-3,-4,6),480 if interior else 1100,(1,.75,.48),3 if interior else 5,(0,0,1))
light('Sky bounce','AREA',(5,-1,5),75 if interior else 450,(.61,.76,1),5 if interior else 7,(0,0,1))
light('Back rim','AREA',(0,4,5),190 if interior else 450,(1,.70,.39),2 if interior else 3,(0,0,1))
for loc,e,dist in cfg['lamps']:
 p=light('Authored lamp','POINT',v(loc),65*e,(1,.87,.68));p.data.shadow_soft_size=.6
scene=bpy.context.scene
scene.world.color=(.06,.055,.05) if interior else (.18,.16,.13)
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.render.resolution_x=1100;scene.render.resolution_y=700;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
scene.render.filepath=str(proof_dir/f'{key}-blender.png')
bpy.ops.render.render(write_still=True)
print('RENDERED',key,len(packet['actors']))
