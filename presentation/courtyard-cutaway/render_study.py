"""Blender beauty previews from the exact SAME immutable native geometry.json.
No additional props, actors or invented occupancy. Ground and sign are also in
the native demo. The screenshots are Blender, not claimed as rendered Godot."""
import bpy,json,math
from pathlib import Path
from mathutils import Vector,Matrix
R=Path(__file__).resolve().parent
D=json.loads((R/'geometry.json').read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
mats={}
def linear(x): return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
for p,v in D['palette'].items():
 rgb=tuple(linear(int(v[i:i+2],16)/255) for i in (1,3,5))
 m=bpy.data.materials.new(p);m.diffuse_color=(*rgb,1);m.use_nodes=True;bs=m.node_tree.nodes.get("Principled BSDF");bs.inputs["Base Color"].default_value=(*rgb,1);bs.inputs["Roughness"].default_value=.86;mats[p]=m
# Merge the SAME source primitive vertices per visibility/shape/material
# group (matching native groups) for lightweight Blender beauty render.
from collections import defaultdict
groups=defaultdict(lambda:[[],[]])
C=Matrix(((1,0,0),(0,0,-1),(0,1,0)))
def primitive(shape):
 if shape=='box':
  vs=[Vector((x,y,z)) for z in [-.5,.5] for y in [-.5,.5] for x in [-.5,.5]]
  faces=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
 elif shape=='cylinder':
  vs=[Vector((.5*math.cos(i*2*math.pi/8),y,.5*math.sin(i*2*math.pi/8))) for y in [-.5,.5] for i in range(8)]
  faces=[tuple(range(8)),tuple(reversed(range(8,16)))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
 elif shape=='prism':
  vs=[Vector((x,y,z)) for z in [-.5,.5] for x,y in [(-.5,-.5),(.5,-.5),(0,.5)]]
  faces=[(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)]
 else: raise ValueError(shape)
 return vs,faces
for x in D['parts']:
 group=(x['floor'],x['layer'],x['shape'],x['material'])
 verts,faces=groups[group];v,f=primitive(x['shape']);i=len(verts)
 p=Vector(x['position']);sz=Vector(x['size']);r=x['rotation']
 rot=Matrix.Rotation(math.radians(r[1]),3,'Y')@Matrix.Rotation(math.radians(r[0]),3,'X')@Matrix.Rotation(math.radians(r[2]),3,'Z')
 verts.extend(tuple(C@(p+rot@Vector((q.x*sz.x,q.y*sz.y,q.z*sz.z)))) for q in v)
 faces.extend(tuple(i+j for j in face) for face in f)
parts={}
for group,(verts,faces) in groups.items():
 floor,layer,shape,material=group
 name=f'{floor}:{layer}:{shape}:{material}'
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();me.materials.append(mats[material])
 ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob['layer']=layer;ob['floor_tag']=floor
 parts[group]=ob
print(f'Blender batches {len(parts)} from {len(D["parts"])} authored parts',flush=True)
# Same neutral backdrop and the recorded name instead of invented signage.
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.35));ground=bpy.context.object;ground.scale=(20,24,.18);ground.data.materials.append(mats['ground'])
font=bpy.data.curves.new('Recorded business-name sign','FONT');font.body=D['binding']['name'].upper();font.align_x='CENTER';font.align_y='CENTER';font.size=.245;font.extrude=.001;font.materials.append(mats['paper'])
sign=bpy.data.objects.new('Actual opening business name',font);bpy.context.collection.objects.link(sign);sign.location=(0,-5.825,3.13);sign.rotation_euler=(math.pi/2,0,0)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=5;scene.cycles.use_denoising=False
scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.58,.64,.72,1);bg.inputs[1].default_value=.28
for xyz,energy,diameter,color in [((6,-8,12),1600,7,(1,.78,.54)),((-6,4,8),1050,7,(.70,.83,1)),((0,2,13),700,5,(1,.91,.72))]:
 bpy.ops.object.light_add(type='AREA',location=xyz);o=bpy.context.object;o.rotation_euler=(Vector((0,0,2))-o.location).to_track_quat('-Z','Y').to_euler();o.data.energy=energy;o.data.shape='DISK';o.data.size=diameter;o.data.color=color
scene.render.resolution_x=850;scene.render.resolution_y=600;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
bpy.ops.object.camera_add(location=(13,-15,14));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=15.6;scene.camera=cam
def mode(name,cut=False,reverse=False):
 faces=['rear','left'] if reverse else ['front','right']
 for key,ob in parts.items():
  floor,layer,shape,material=key;visible=not cut or (floor<=0 and layer not in faces);ob.hide_render=not visible;ob.hide_set(not visible)
 sign.hide_render=cut and not reverse;sign.hide_set(sign.hide_render)
 cam.location=(-13,15,14) if reverse else (13,-15,14)
 cam.rotation_euler=(Vector((0,0,2))-cam.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(R/'renders'/name);bpy.ops.render.render(write_still=True)
cam.rotation_euler=(Vector((0,0,2))-cam.location).to_track_quat("-Z","Y").to_euler();bpy.ops.wm.save_as_mainfile(filepath=str(R/"bakery-cutaway.blend"))
mode('full.png')
mode('cutaway.png',True)
mode('opposite-cutaway.png',True,True)
# Save editable Blender scene in cutaway mode using exact data-driven geometry.
# restore editable scene's camera/visibility without a redundant render
for key,ob in parts.items():
 floor,layer,shape,material=key;ob.hide_render=not (floor<=0 and layer not in ['front','right']);ob.hide_set(ob.hide_render)
sign.hide_render=True;sign.hide_set(True);cam.location=(13,-15,14);cam.rotation_euler=(Vector((0,0,2))-cam.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=str(R/'bakery-cutaway.blend'))
