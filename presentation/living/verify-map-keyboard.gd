extends SceneTree
var host
var diagram
var picker:OptionButton
var failures:Array[String]=[]
func _initialize():
 call_deferred("exercise")
func check(ok:bool,message:String):
 if not ok:
  failures.append(message)
  print("FAIL ",message)
func settled():
 for _i in 2:await process_frame
func key(code:Key,viewport:Viewport,shift=false):
 for down in [true,false]:
  var event=InputEventKey.new()
  event.keycode=code
  event.physical_keycode=code
  event.shift_pressed=shift
  event.pressed=down
  viewport.push_input(event,true)
 await settled()
func choose(id:int):
 var wanted=picker.get_item_index(id)
 check(wanted>=0,"actual ward exists in selector")
 check(root.gui_get_focus_owner()==picker,"selector is the focused control")
 await key(KEY_ENTER,root)
 var popup=picker.get_popup()
 check(popup.visible,"Enter opens the real ward menu")
 if not popup.visible:return
 # Navigate genuine menu input, not programmatic select or item_selected.
 for _i in picker.item_count+1:
  if popup.get_focused_item()==wanted:break
  await key(KEY_DOWN,root)
 check(popup.get_focused_item()==wanted,"keyboard reaches recorded ward "+str(id))
 await key(KEY_ENTER,root)
 check(not popup.visible and diagram.selected_ward==id,"Enter selects recorded ward "+str(id))
 await settled()
func click(point:Vector2):
 for down in [true,false]:
  var e=InputEventMouseButton.new()
  e.position=point
  e.global_position=point
  e.button_index=MOUSE_BUTTON_LEFT
  e.pressed=down
  root.push_input(e,true)
 await settled()
func exercise():
 RenderingServer.render_loop_enabled=false
 host=load("res://main.tscn").instantiate()
 root.add_child(host)
 await settled()
 check(host.frame.player.clock.unit==0,"fresh ordinary opening")
 var file=host.active_save_path()
 var before=FileAccess.get_sha256(file)
 host.open_city_map()
 await settled()
 diagram=host.city_map
 if not diagram.get("ward_picker") is OptionButton:
  print("FAIL native map has no ward selector")
  quit(1)
  return
 picker=diagram.ward_picker
 var p=host.frame.cityMap
 var here=int(p.ward)
 var adjacent=int(p.adjacent[0])
 var distant=-1
 for w in p.wards:
  if int(w.id)!=here and not p.adjacent.any(func(k):return int(k)==int(w.id)):
   distant=int(w.id)
   break
 check(picker.item_count==p.wards.size(),"selector contains exactly the public recorded wards")
 check(picker.get_selected_id()==here and root.gui_get_focus_owner()==picker,"opening map focuses current ward selection")
 check(picker.get_global_rect().end.y<diagram.walk_button.get_global_rect().position.y,"selector fits above Walk")
 await key(KEY_TAB,root)
 check(root.gui_get_focus_owner()==diagram.back_button,"Tab skips unavailable Walk and covered scene")
 await key(KEY_TAB,root,true)
 check(root.gui_get_focus_owner()==picker,"Shift-Tab returns to picker")
 await choose(distant)
 check(diagram.walk_button.disabled and not diagram.can_walk(),"remote ward can be inspected but not walked to directly")
 check(FileAccess.get_sha256(file)==before,"remote inspection is free")
 await choose(adjacent)
 check(not diagram.walk_button.disabled and diagram.can_walk(),"adjacent ward enables original Walk")
 # A map pointer inspection remains authoritative, including plot identity.
 var site={}
 for row in p.plots:
  if int(row.ward)==adjacent:
   site=row
   break
 check(not site.is_empty(),"fixture supplies an actual adjacent plot")
 if not site.is_empty():
  await click(diagram.get_global_transform_with_canvas()*diagram.project(site.center))
  check(diagram.selected_site==site.siteId and picker.get_selected_id()==adjacent,"pointer plot selection stays synchronized")
 # User can return to district selection even after selecting a plot.
 picker.grab_focus()
 await choose(adjacent)
 check(diagram.selected_site=="","keyboard same-ward selection returns to district")
 check(FileAccess.get_sha256(file)==before,"selection and pointer inspection did not change save")
 await key(KEY_TAB,root)
 check(root.gui_get_focus_owner()==diagram.walk_button,"Tab goes to now eligible Walk")
 await key(KEY_TAB,root,true)
 check(root.gui_get_focus_owner()==picker,"Shift-Tab returns from eligible Walk")
 await key(KEY_TAB,root)
 await key(KEY_ENTER,root)
 check(host.frame.player.clock.unit==4 and int(host.frame.player.location.id)==adjacent,"one actual hour of travel from keyboard Walk")
 check(picker.get_selected_id()==adjacent and diagram.walk_button.disabled,"new current ward updates picker and disables Walk")
 check(root.gui_get_focus_owner()==picker,"completed keyboard Walk returns focus to ward picker")
 var after=FileAccess.get_sha256(file)
 await key(KEY_TAB,root)
 check(root.gui_get_focus_owner()==diagram.back_button,"next Tab reaches Return after arrival")
 await key(KEY_ENTER,root)
 check(not host.map_layer.visible,"keyboard Return closes real map")
 check(FileAccess.get_sha256(file)==after,"return leaves traveled save unchanged")
 print("WALKED WARD ",adjacent)
 print("MAP KEYBOARD PROOF ", "PASS" if failures.is_empty() else "FAILED", " · ",failures.size()," checks failed")
 quit(0 if failures.is_empty() else 1)
