extends RefCounted
# A still or short camera move. Lighting overrides are kept out of the game.
func run(host,args):
 var index=args.find("--plate-study")
 if index<0 or args.size()<index+4 or not args.has("--life-save"):
  push_error("Use plate-proof.mjs with a disposable save")
  host.get_tree().quit(1)
  return
 var root=args[index+1]
 var target=args[index+2]
 var mode=args[index+3]
 var before=JSON.stringify(host.frame)
 var checksum=FileAccess.get_sha256(host.active_save_path())
 var camera=host.camera
 var caster=[]
 var sites=[]
 host.hud.hide()
 if target!="scene":
  for child in host.stage.get_children():child.free()
  host.models.clear()
  if target=="waterfront":
   host.mesh("staged-town",Vector3.ZERO)
   host.ledger.look(Vector3(24,26,54),Vector3(0,4,-17),38)
   host.relief.place("waterfront")
  else:
   host.ledger.city(.52)
   var city=host.stage.get_node_or_null("RegisteredCityView")
   if city==null or (target!="city" and not city.frame_site(camera,target)):
    push_error("No registered model for this view: "+target)
    host.get_tree().quit(1)
    return
   if mode=="survey":
    # Reuse only the camera coordinates. Every mesh still comes from the
    # frame at the time of the photograph, including the empty ground.
    var spot=JSON.parse_string(args[index+4])
    city.frame_area(camera,city.world(spot.center),deg_to_rad(spot.rotation))
   sites=city.roots.keys()
   host.relief.place("city")
 else:
  caster=host.models.keys()
 if host.relief.theme in ["tavern","gaming","warehouse","market","street"] and host.relief.fixtures.is_empty():
  push_error("The scene lost all of its authored fixtures")
  host.get_tree().quit(1)
  return
 var unit=host.frame.player.clock.unit
 var rows=[]
 var actual=host.relief.lighting.hour
 var sequence=[["recorded",actual,0]]
 if mode=="survey":sequence=[["survey",13.,0]]
 elif mode=="compare":
  sequence.append_array([["overcast",13.,0],["dusk",18.5,0],["night",22.,0],["copper",18.5,1],["steel",18.5,2]])
 elif mode=="motion":
  sequence.clear()
  for i in 9:sequence.append(["motion-%02d"%i,actual,0])
 var origin=camera.transform
 var index_frame=0
 for entry in sequence:
  if mode=="motion":
   camera.transform=origin
   var stride=.076 if target in ["waterfront","city"] else .006
   camera.position+=origin.basis.x*stride*index_frame
  host.relief.relight(entry[1],entry[2])
  var time=Time.get_ticks_msec()
  for i in 3:await host.get_tree().process_frame
  await RenderingServer.frame_post_draw
  var ms=Time.get_ticks_msec()-time
  var image=host.get_viewport().get_texture().get_image()
  var path=entry[0]+".png"
  if image.save_png(root.path_join(path))!=OK or JSON.stringify(host.frame)!=before or checksum!=FileAccess.get_sha256(host.active_save_path()):
   push_error("Capture failed or changed the source record")
   host.get_tree().quit(1)
   return
  rows.append({"image":path,"eye":str(camera.position),"forward":str(-camera.basis.z),"fov":camera.fov,
   "unit":unit,"lighting":host.relief.lighting,"cast":caster,"sites":sites,"three_frames_ms":ms})
  print("PLATE ",path," ",image.get_size()," ",ms," ms ",host.relief.lighting)
  index_frame+=1
 var out=FileAccess.open(root.path_join("shots.json"),FileAccess.WRITE)
 out.store_string(JSON.stringify({"unit":unit,"recorded_hour":actual,
  "renderer":RenderingServer.get_video_adapter_name(),"shots":rows}," "))
 out.close()
 host.get_tree().quit()
