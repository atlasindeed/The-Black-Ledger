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
 var fixture=json("fixture")
 ui.show_view(json("available"),"Available")
 ui.actions["possessions"].pressed.emit()
 if not check(ui.tool_panel.visible and ui.tool_shop.item_count>0 and not ui.actions["buytool"].disabled,"Actual local tool not available"):return
 for i in range(ui.tool_shop.item_count):
  if str(ui.tool_shop.get_item_metadata(i))==fixture.offer:
   ui.tool_shop.select(i)
   ui.tool_shop.item_selected.emit(i)
   break
 ui.actions["buytool"].pressed.emit()
 if not check(emitted==[["buytool",fixture.offer]],"Wrong purchase command"):return
 ui.show_view(json("owned"),"Owned")
 if not check(ui.tool_owned.item_count>0 and not ui.actions["selecttool"].disabled,"Purchased tool not selectable"):return
 ui.actions["selecttool"].pressed.emit()
 if not check(emitted[-1]==["selecttool",fixture.item],"Wrong selection command"):return
 ui.show_view(json("selected"),"Selected")
 if not check(ui.actions["selecttool"].disabled and not ui.actions["cleartool"].disabled,"Selection state incorrect"):return
 ui.actions["cleartool"].pressed.emit()
 if not check(emitted[-1]==["cleartool",""],"Wrong clear command"):return
 ui.show_view(json("cleared"),"Cleared")
 if not check(ui.actions["cleartool"].disabled and not ui.actions["selecttool"].disabled,"Clear state incorrect"):return
 ui.show_view(json("no-tools"),"No tool campaign")
 if not check(not ui.tool_panel.visible,"Tool panel leaked into other campaign"):return
 print("PASS: actual Daybook tool quote, purchase, carried tool selection and clear controls")
 quit(0)
