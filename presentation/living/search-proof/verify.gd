extends SceneTree
var emitted:Array=[]
func _initialize():call_deferred("run")
func json(path):return JSON.parse_string(FileAccess.get_file_as_string("res://"+path+".json"))
func check(ok:bool,message:String):
 if not ok:
  push_error(message)
  quit(1)
  return false
 return true
func run():
 var ui=load("res://daybook.gd").new()
 root.add_child(ui)
 await process_frame
 ui.order.connect(func(a,b):emitted.append([a,b]))
 ui.show_view(json("available"),"Available")
 if not check(not ui.actions["searchprovision"].disabled,"Local funded search not offered"):return
 ui.actions["searchprovision"].pressed.emit()
 if not check(emitted==[["searchprovision",""]],"Wrong actual order"):return
 ui.show_view(json("recorded"),"Recorded")
 if not check(ui.actions["searchprovision"].disabled and ui.actions["searchprovision"].text.contains("no available local serving"),"Own search receipt missing"):return
 ui.show_view(json("bulletin"),"Notice")
 var f=json("fixture")
 if not check(ui.food_bulletin.visible and ui.food_bulletin.text.contains("%d funded searches"%int(f.count)) and ui.food_bulletin.text.contains("week %d"%int(f.week)),"Local dated bulletin missing"):return
 var elsewhere=json("elsewhere")
 ui.show_view(elsewhere,"Elsewhere")
 if elsewhere.provision_search.local_bulletin==null and not check(not ui.food_bulletin.visible,"Other ward report leaked"):return
 print("PASS: ordinary Daybook funded search, exact command, own receipt, local dated actual public count, not anonymous order or current private cash.")
 quit(0)
