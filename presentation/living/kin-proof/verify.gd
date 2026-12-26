extends SceneTree
var emitted: Array = []
func _initialize():
 call_deferred("run")
func read_json(path):
 return JSON.parse_string(FileAccess.get_file_as_string("res://"+path+".json"))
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
 var f=read_json("fixture")
 ui.order.connect(func(action,target):emitted.append([action,target]))
 ui.show_view(read_json("remote"),"Remote")
 if not check(not ui.family_food_row.visible,"Remote family target leaked"):return
 ui.show_view(read_json("present"),"Present")
 if not check(ui.family_food_row.visible and ui.family_food_contacts.item_count>0,"No visible actual contact"):return
 var index=-1
 for i in ui.family_food_contacts.item_count:
  if str(ui.family_food_contacts.get_item_metadata(i))==str(int(f.id)):index=i
 if not check(index>=0,"Named target unavailable"):return
 ui.family_food_contacts.select(index)
 ui.actions["shareprovision"].pressed.emit()
 if not check(emitted.size()==1 and emitted[0]==["shareprovision",str(int(f.id))],"Wrong actual actor or command"):return
 ui.show_view(read_json("completed"),"Completed")
 if not check(ui.family_food_receipt.text.contains(f.name) and not ui.actions["shareprovision"].visible,"No actual completed receipt"):return
 ui.show_view(read_json("outsider"),"Outsider")
 if not check(not ui.family_food_row.visible,"Other person's family receipt leaked"):return
 print("PASS: actual existing Daybook, remote denial, named contact selection, real paid-stock sharing receipt and unrelated viewer privacy.")
 quit(0)
