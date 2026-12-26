extends Node3D
## Original Blackwater adaptation of Courtyard Block world/diorama.gd
## _shape, _flush and set_floor (MIT, Copyright 2026 Christopher Smothers).
## Full license preserved in LICENSE.Courtyard-Block. No donor simulator,
## schedules, prices, models or third-party content enter this component.
## All functions operate only on immutable authored presentation records.
var batches: Dictionary = {}
var floor_nodes: Array[Node3D] = []
var lookup: Dictionary = {}
var records: Dictionary = {}
var meshes: Dictionary = {}
var materials: Dictionary = {}
var selected_floor := -1
var hidden_faces: Array[String] = ["front","right"]
var use_batches := true
var submitted_buffers:Dictionary={}
var site_id := ""

func _init() -> void:
 var cube := BoxMesh.new()
 cube.size=Vector3.ONE
 var cylinder := CylinderMesh.new()
 cylinder.top_radius=0.5
 cylinder.bottom_radius=0.5
 cylinder.height=1.0
 cylinder.radial_segments=8
 var sphere := SphereMesh.new()
 sphere.radius=0.5
 sphere.height=1.0
 sphere.radial_segments=8
 sphere.rings=4
 var prism:=PrismMesh.new()
 prism.size=Vector3.ONE
 prism.left_to_right=.5
 meshes={"box":cube,"cylinder":cylinder,"sphere":sphere,"prism":prism}

func vector(v:Array)->Vector3:
 return Vector3(float(v[0]),float(v[1]),float(v[2]))

func record_transform(row:Dictionary)->Transform3D:
 var e=vector(row.rotation)*PI/180.0
 return Transform3D(Basis.from_euler(e)*Basis.from_scale(vector(row.size)),vector(row.position))

func material(color_value:String)->StandardMaterial3D:
 if not materials.has(color_value):
  var m:=StandardMaterial3D.new()
  m.albedo_color=Color(color_value)
  m.roughness=0.88
  materials[color_value]=m
 return materials[color_value]

func rebuild(data:Dictionary,batched:bool=true)->void:
 for child in get_children():child.free()
 batches.clear()
 floor_nodes.clear()
 lookup.clear()
 submitted_buffers.clear()
 records.clear()
 use_batches=batched
 site_id=str(data.binding.siteId)
 for row in data.parts:
  var id=str(row.id)
  assert(not records.has(id))
  records[id]=row
  var t=record_transform(row)
  var color_value=str(data.palette[row.material])
  if batched:_shape(row,t,color_value)
  else:
   var inst:=MeshInstance3D.new()
   inst.mesh=meshes[row.shape]
   inst.material_override=material(color_value)
   inst.transform=t
   _mark(inst,row)
   lookup[id]={"node":inst,"index":-1}
 if batched:_flush()
 set_floor(selected_floor,hidden_faces)

# Donor-style grouping, extended with stable authored part IDs, site ownership
# metadata, transform rotation and independent occluder faces.
func _shape(row:Dictionary,t:Transform3D,color_value:String)->void:
 var key:="%s/%s/%s/%s/%s"%[site_id,int(row.floor),color_value,str(row.shape),str(row.layer)]
 if not batches.has(key):
  batches[key]={"transforms":[],"ids":[],"color":color_value,"floor":int(row.floor),"shape":str(row.shape),"layer":str(row.layer)}
 batches[key].transforms.append(t)
 batches[key].ids.append(str(row.id))

func _mark(node:Node3D,row:Dictionary)->void:
 node.set_meta("site_id",site_id)
 node.set_meta("floor",int(row.floor))
 node.set_meta("layer",str(row.layer))
 add_child(node)
 floor_nodes.append(node)

func _flush()->void:
 for key in batches:
  var batch:Dictionary=batches[key]
  var instance:=MultiMeshInstance3D.new()
  var multi:=MultiMesh.new()
  multi.transform_format=MultiMesh.TRANSFORM_3D
  multi.mesh=meshes[batch.shape]
  multi.instance_count=batch.transforms.size()
  # The explicit native MultiMesh 3D buffer is the actual submitted data:
  # three basis rows of four floats including origin. Headless RenderingServer
  # is dummy and cannot read it back, so retain a CPU witness for tests.
  var submitted:=PackedFloat32Array()
  submitted.resize(batch.transforms.size()*12)
  for i in batch.transforms.size():
   var t:Transform3D=batch.transforms[i]
   var vals=[t.basis.x.x,t.basis.y.x,t.basis.z.x,t.origin.x,t.basis.x.y,t.basis.y.y,t.basis.z.y,t.origin.y,t.basis.x.z,t.basis.y.z,t.basis.z.z,t.origin.z]
   for j in 12:submitted[i*12+j]=vals[j]
   lookup[batch.ids[i]]={"node":instance,"index":i}
  multi.buffer=submitted
  submitted_buffers[instance]=submitted
  instance.multimesh=multi
  instance.material_override=material(batch.color)
  _mark(instance,batch)
 batches.clear()

# Donor's floor-node visibility concept, adapted so a cutaway keeps the
# opposite walls instead of erasing every wall. No traversal or collision rule
# is affected; camera-side faces are explicit art tags.
func set_floor(level:int,faces:Array[String]=["front","right"])->void:
 selected_floor=level
 hidden_faces=faces.duplicate()
 for node in floor_nodes:
  var floor_value=int(node.get_meta("floor",0))
  var layer=str(node.get_meta("layer","keep"))
  node.visible=level<0 or (floor_value<=level and (floor_value<level or not faces.has(layer)))

func part_transform(id:String)->Transform3D:
 var e:Dictionary=lookup[id]
 if use_batches:
  if DisplayServer.get_name()!="headless":return e.node.multimesh.get_instance_transform(int(e.index))
  var buffer:PackedFloat32Array=submitted_buffers[e.node]
  var i:int=int(e.index)*12
  return Transform3D(Basis(Vector3(buffer[i],buffer[i+4],buffer[i+8]),Vector3(buffer[i+1],buffer[i+5],buffer[i+9]),Vector3(buffer[i+2],buffer[i+6],buffer[i+10])),Vector3(buffer[i+3],buffer[i+7],buffer[i+11]))
 return e.node.transform

func visible_part_ids()->Array[String]:
 var ids:Array[String]=[]
 for id in lookup:
  if lookup[id].node.visible:ids.append(id)
 ids.sort()
 return ids

func part_visible(id:String)->bool:
 return lookup[id].node.visible

func groups()->int:
 return floor_nodes.size()
