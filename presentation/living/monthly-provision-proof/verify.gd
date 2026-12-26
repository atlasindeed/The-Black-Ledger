extends SceneTree
func _initialize():call_deferred("run")
func read_json(tag):return JSON.parse_string(FileAccess.get_file_as_string("res://"+tag+".json"))
func check(ok:bool,message:String):
 if not ok:
  push_error(message)
  quit(1)
 return ok
func run():
 root.size=Vector2i(1280,800)
 var ui=load("res://daybook.gd").new()
 root.add_child(ui)
 ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var orders:Array=[]
 ui.order.connect(func(a,t):orders.append([a,t]))
 await process_frame
 ui.show_view(read_json("opening"),"Actual opening")
 if not check(not ui.monthly_provision.visible,"Unrecorded need invented"):return
 ui.show_view(read_json("due"),"Actual personal due")
 if not check(ui.monthly_provision.visible and ui.monthly_provision.text.contains("due week 4 day 1 00:00") and ui.monthly_provision.text.contains("deadline week 4 day 2 00:00") and ui.monthly_provision.text.contains("Pending") and ui.monthly_provision.text.contains("No automatic purchase") and not ui.view.hungry,"Actual due and pending distinction missing"):return
 await process_frame
 await process_frame
 var r=ui.monthly_provision.get_global_rect()
 if not check(Rect2(Vector2.ZERO,Vector2(1280,800)).encloses(r),"Actual due cue outside window: "+str(r)):return
 ui.show_view(read_json("stillPending"),"Actual near deadline")
 if not check(ui.monthly_provision.text.contains("Pending") and not ui.view.hungry,"Pending falsely called hunger"):return
 ui.show_view(read_json("missed"),"Actual no purchase")
 if not check(ui.monthly_provision.text.contains("Missed week 4 day 2 00:00") and ui.view.hungry and int(ui.view.cash)==6,"Missed deadline or no-debit evidence absent"):return
 ui.show_view(read_json("bought"),"Actual timed local purchase")
 if not check(ui.monthly_provision.text.contains("Pending") and int(ui.view.food_portions)==1 and not ui.actions["eat"].disabled,"Purchase incorrectly marked consumed"):return
 ui.actions["eat"].pressed.emit()
 if not check(orders.back()[0]=="eat","Existing shared eat command not emitted"):return
 ui.show_view(read_json("fulfilled"),"Actual timed eating")
 if not check(ui.monthly_provision.text.contains("Fulfilled: held serving consumed week 4 day 1 08:00") and int(ui.view.food_portions)==0 and not ui.view.hungry,"Actual consumption receipt missing"):return
 await process_frame
 await process_frame
 if not check(Rect2(Vector2.ZERO,Vector2(1280,800)).encloses(ui.monthly_provision.get_global_rect()),"Fulfillment cue outside window"):return
 ui.show_view(read_json("other"),"Different actual actor")
 if not check(ui.monthly_provision.text.contains("Pending") and not ui.monthly_provision.text.contains("08:00"),"Other actor received player's consumption receipt"):return
 print("PASS: native 1280x800 actor-only due, pending non-hunger, documented missed deadline, existing held meal action and exact fulfilled receipt; no automatic debit.")
 quit(0)
