extends SceneTree
# A real viewport exercise against a disposable ordinary campaign.
var host
var browse
var root_dir
func _initialize():
 call_deferred("exercise")

func settled():
 for i in 2:await process_frame

func click(key):
 await settled()
 assert(browse.controls.has(key),str([key,browse.controls.keys()]))
 var button=browse.controls[key]
 var list=button.get_parent().get_parent()
 if list is ScrollContainer:
  list.ensure_control_visible(button)
  await process_frame
 if browse.motion and key in ["go market","sleep 8h","inspect","buy","sell"]:
  # Paint the outgoing plate before sampling it for the transition.
  browse.finish_slide()
  RenderingServer.force_draw(false)
 var point=button.get_global_rect().get_center()
 assert(root.get_visible_rect().has_point(point))
 press(point,MOUSE_BUTTON_LEFT)
 print("CLICK ",key," ",host.frame.player.clock.unit," ",host.frame.player.cash)

func press(point,index):
 for down in [true,false]:
  var event=InputEventMouseButton.new()
  event.position=point
  event.global_position=point
  event.button_index=index
  event.pressed=down
  root.push_input(event,true)

func capture(label):
 await settled()
 if DisplayServer.get_name()!="headless":
  RenderingServer.force_draw(false)
  RenderingServer.force_draw(false)
  var img=root.get_texture().get_image()
  assert(img.save_png(root_dir.path_join(label+".png"))==OK)
 assert(DirAccess.copy_absolute(host.active_save_path(),root_dir.path_join(label+".json"))==OK)

func exercise():
 var args=OS.get_cmdline_user_args()
 assert(args.has("--life-save") and args.has("--relief"))
 root_dir=OS.get_environment("LEDGER_TEST_DIR")
 assert(root_dir.is_absolute_path() and args[args.find("--life-save")+1]==root_dir.path_join("life.json"))
 # Skip unused intermediate repaints on software GL. Input still goes
 # through the root viewport. Captures draw the actual active 3D scene.
 RenderingServer.render_loop_enabled=false
 host=load("res://main.tscn").instantiate()
 root.add_child(host)
 browse=host.ledger.browser
 await settled()
 if args.has("--check-route"):
  await check_route()
  return
 if args.has("--opening"):
  await opening()
  return
 if args.has("--continue"):
  assert(host.frame.player.clock.unit==39)
  await click("Counters")
  await click("counter-12")
  await click("sell")
  await capture("resale")
  assert(host.frame.player.clock.unit==41)
  quit()
  return
 assert(host.frame.player.cash==6 and host.frame.player.clock.unit==0)
 await click("Travel")
 await click("go market")
 await click("Rest")
 await click("sleep 8h")
 await capture("square")
 var saved=FileAccess.get_sha256(host.active_save_path())
 await click("Counters")
 await click("counter-12")
 assert(FileAccess.get_sha256(host.active_save_path())==saved)
 await click("inspect")
 if browse.motion:
  assert(is_instance_valid(browse.slide))
  browse.anim.pause()
  browse.anim.custom_step(.15)
  await capture("turn")
  browse.finish_slide()
 assert(host.frame.player.clock.unit==37 and host.models.has(13))
 await capture("terms")
 saved=FileAccess.get_sha256(host.active_save_path())
 await click("Back")
 await click("Back")
 await settled()
 var visitor=host.models[21].position+Vector3.UP*.92
 press(host.camera.unproject_position(visitor),MOUSE_BUTTON_LEFT)
 assert(browse.page=="Person" and browse.focus_id==21)
 await click("Back")
 await click("Back")
 await click("People")
 await click("person-37")
 assert(host.models.has(37))
 await capture("portrait")
 await click("Back")
 await click("Back")
 await click("Counters")
 await click("counter-12")
 assert(FileAccess.get_sha256(host.active_save_path())==saved)
 await click("buy")
 await capture("purchase")
 assert(host.frame.player.cash==3 and host.frame.player.clock.unit==39)
 quit()


func opening():
 # Exercise the same public actions through the context groups, without
 # consulting the guide, modifying the actor or issuing a terminal command.
 var route=["walk 1","venue-observe site:1:00","venue-shift site:1:00",
  "venue-observe site:1:00","venue-shift site:1:00","venue-observe site:1:00",
  "venue-affiliation site:1:00","venue-observe site:1:00","venue-appointment site:1:00",
  "rentroom","sleep 8h","idle 4h","idle 4h","idle 4h"]
 for i in 12:route.append("step")
 route.append_array(["walk 2","walk 3","buybread","walk 2","walk 1","eat","sleep 8h"])
 for i in range(route.size()+1):
  var unit=int(host.frame.player.clock.unit)
  var name="%02d-%03d"%[i,unit]
  if unit in [0,20,153,174,216]:
   browse.finish_slide()
   await capture(name)
  else:assert(DirAccess.copy_absolute(host.active_save_path(),root_dir.path_join(name+".json"))==OK)
  if i==route.size():break
  if i==4:
   var prior=FileAccess.get_sha256(host.active_save_path())
   await click("view-site:1:00")
   assert(host.stage.has_node("RegisteredCityView") and host.ledger.scene_name.begins_with("Night Jar"))
   var framing=host.camera.fov
   press(Vector2(390,340),MOUSE_BUTTON_WHEEL_UP)
   assert(host.camera.fov<framing)
   press(Vector2(390,340),MOUSE_BUTTON_RIGHT)
   assert(host.camera.fov==framing)
   await capture("frontage")
   await click("Back")
   assert(prior==FileAccess.get_sha256(host.active_save_path()))
  var cmd=route[i]
  var verb=cmd.split(" ")[0]
  if verb=="walk":await click("Travel")
  if verb in ["rentroom","sleep","buybread","eat"]:await click("Rest")
  if verb in ["step","idle"]:await click("Time")
  await click(cmd)
 assert(host.frame.player.clock.unit==216 and host.frame.player.cash==20)
 quit()

func check_route():
 var route=JSON.parse_string(FileAccess.get_file_as_string(root_dir.path_join("route.json")))
 var path=host.active_save_path()
 var before=FileAccess.get_sha256(path)
 if before!=route.original:
  push_error("Reopening changed the saved world")
  quit(1)
  return
 var count=0
 for row in route.rows:
  for i in row.clicks.size():
   var key=row.clicks[i]
   if not browse.controls.has(key):
    push_error(str(["Missing contextual control",key,browse.controls.keys(),host.frame.player.clock.unit]))
    quit(1)
    return
   if i==row.clicks.size()-1 and not row.before.is_empty() and DisplayServer.get_name()!="headless":
    await capture(row.before)
   await click(key)
   if i+1<row.clicks.size() and FileAccess.get_sha256(path)!=before:
    push_error("Free inspection changed the save")
    quit(1)
    return
  before=FileAccess.get_sha256(path)
  if before!=row.hash or row.unit!=host.frame.player.clock.unit or row.cash!=host.frame.player.cash:
   push_error(str(["State mismatch",count,row.clicks,row.unit,host.frame.player.clock.unit,row.cash,host.frame.player.cash,host.feedback,before,row.hash]))
   quit(1)
   return
  if not row.receipt.is_empty() and row.receipt not in host.feedback:
   push_error(str(["Receipt missing",row.receipt,host.feedback]))
   quit(1)
   return
  if not row.capture.is_empty() and DisplayServer.get_name()!="headless":
   await capture(row.capture)
  count+=1
 print("ROUTE PASS ",count," states")
 quit()
