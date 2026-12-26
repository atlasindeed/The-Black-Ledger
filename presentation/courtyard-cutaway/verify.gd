extends SceneTree
const Batch=preload("res://placement_batch.gd")
func _initialize():call_deferred("verify")
func require(ok:bool,msg:String):
 if not ok:
  push_error(msg)
  quit(1)
  return false
 return true
func verify():
 var data:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://geometry.json"))
 var original=JSON.stringify(data)
 var unbatched=Batch.new()
 root.add_child(unbatched)
 var packed=Batch.new()
 root.add_child(packed)
 var start=Time.get_ticks_usec()
 unbatched.rebuild(data,false)
 var direct_time=Time.get_ticks_usec()-start
 start=Time.get_ticks_usec()
 packed.rebuild(data,true)
 var packed_time=Time.get_ticks_usec()-start
 if not require(unbatched.groups()==data.parts.size() and packed.groups()<unbatched.groups()/10,"Expected real MultiMesh node reduction"):return
 var instances=0
 for n in packed.floor_nodes:
  if not require(n is MultiMeshInstance3D and n.multimesh is MultiMesh and n.get_meta("site_id")==data.binding.siteId,"Actual native batch, metadata"):return
  instances+=n.multimesh.instance_count
 if not require(instances==data.parts.size(),"Batch instances lost"):return
 var transform_checks=0
 for row in data.parts:
  var a=unbatched.part_transform(row.id)
  var b=packed.part_transform(row.id)
  if not require(a.is_equal_approx(b),"Transform mismatch "+str(row.id)+" direct "+str(a)+" packed "+str(b)):return
  transform_checks+=1
 var full=packed.visible_part_ids()
 var states=[]
 for faces in [["front","right"],["rear","left"]]:
  var f:Array[String]=[]
  f.assign(faces)
  unbatched.set_floor(0,f)
  packed.set_floor(0,f)
  var visible=packed.visible_part_ids()
  if not require(visible==unbatched.visible_part_ids(),"Cutaway differs from individual geometry"):return
  var expected=0
  for row in data.parts:
   var keep=int(row.floor)<=0 and not faces.has(row.layer)
   if not require(packed.part_visible(row.id)==keep,"Wrong exact visibility "+str(row.id)):return
   if keep:expected+=1
   if row.furniture and not require(keep,"Furniture hidden by wall"):return
  if not require(visible.size()==expected,"Incorrect visible count"):return
  states.append({"faces":faces,"visible":visible.size(),"hidden":full.size()-visible.size()})
 packed.set_floor(-1)
 if not require(packed.visible_part_ids()==full,"Full restoration changed IDs"):return
 if not require(JSON.stringify(data)==original,"Authored data mutated"):return
 # Exercise the user entrypoint and modes, not only detached helper functions.
 var demo=load("res://main.tscn").instantiate()
 root.add_child(demo)
 await process_frame
 if not require(demo.batch.groups()==packed.groups(),"Demo did not use same batch"):return
 demo.cut=true
 demo.reverse_view=true
 demo.update_view()
 if not require(demo.batch.visible_part_ids().size()==int(states[1].visible),"Demo alternate cutaway not identical"):return
 demo.batched=false
 demo.rebuild()
 if not require(demo.batch.groups()==unbatched.groups(),"Real demo toggle did not use individual mesh fallback"):return
 print(JSON.stringify({"site":data.binding.siteId,"artParts":data.parts.size(),"authoredAnchors":data.slots.size(),"groupsIndividual":unbatched.groups(),"groupsMultiMesh":packed.groups(),"instanceCount":instances,"transformChecks":transform_checks,"cutaway":states,"fullRestores":full.size(),"individualBuildMicroseconds":direct_time,"batchedBuildMicroseconds":packed_time,"pure":true,"gpuReadback":DisplayServer.get_name()!="headless","note":"Headless verifies exact CPU buffer actually submitted to native MultiMesh, node/instance counts and visibility. Dummy renderer does not read GPU buffers back; timings are CPU setup only."}))
 quit(0)
