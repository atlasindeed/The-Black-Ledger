extends SceneTree
func _initialize():call_deferred("run")
func read_json(path):return JSON.parse_string(FileAccess.get_file_as_string("res://"+path+".json"))
func check(ok:bool,message:String):
 if not ok:
  push_error(message)
  quit(1)
  return false
 return true
func run():
 root.size=Vector2i(1280,800)
 var ui=load("res://daybook.gd").new()
 root.add_child(ui)
 ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var emitted:Array=[]
 ui.order.connect(func(action,target):emitted.append([action,target]))
 await process_frame
 var f=read_json("fixture")
 ui.show_view(read_json("fresh"),"Fresh")
 ui.actions["outlets"].pressed.emit()
 if not check(ui.outlet_sheet.visible and ui.outlet_details.text.contains("No recorded provision outlet title") and ui.actions["fundstall"].disabled,"New life has invented outlet or funding action"):return
 ui.show_view(read_json("remote"),"Actual remote district")
 if not check(ui.actions["fundstall"].disabled and ui.outlet_details.text.contains("Visit your outlet district"),"Remote funding falsely enabled or shared reason absent"):return
 ui.show_view(read_json("outsider"),"Unrelated resident")
 if not check(ui.outlet_list.item_count==0 and ui.outlet_details.text.contains("No recorded provision outlet title") and ui.actions["fundstall"].disabled,"Private title or funding leaked"):return
 ui.show_view(read_json("resting"),"Rest required")
 if not check(ui.actions["fundstall"].disabled and ui.outlet_details.text.contains("available owner"),"Occupied/resting action falsely available"):return
 ui.show_view(read_json("ready"),"Actual funded owner quote")
 if not check(not ui.actions["fundstall"].disabled and ui.actions["reopenstall"].disabled and ui.actions["fundstall"].text.contains("%dd"%int(f.capital)) and ui.actions["fundstall"].text.contains("60 min") and ui.outlet_details.text.contains("not guaranteed"),"Shared payroll quote or caveat missing"):return
 if not check(ui.outlet_details.text.contains("%d stock lots"%int(f.stock)) and ui.outlet_details.text.contains("100% held"),"Actual stock/title not presented"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui.outlet_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Visible outlet sheet overflow: "+str(outside)):return
 ui.actions["fundstall"].pressed.emit()
 if not check(emitted.back()==["fundstall",str(int(f.id))],"Wrong actual action/facility ID emitted"):return
 ui.show_view(read_json("funded"),f.receipt)
 if not check(ui.actions["fundstall"].disabled and ui.outlet_result.text==f.receipt and ui.outlet_details.text.contains("Working capital 6d") and ui.outlet_details.text.contains("%d stock lots"%int(f.stock)),"Actual retained stock, capital/receipt or repeat guard missing"):return
 await process_frame
 await process_frame
 outside=preload("res://layout_check.gd").violations(ui.outlet_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Funded outlet sheet overflow: "+str(outside)):return
 ui.show_view(read_json("operating"),"Actual later wages and paid sales")
 if not check(ui.outlet_details.text.contains("staffed") and ui.actions["fundstall"].disabled,"Operating outlet not displayed correctly"):return
 print("PASS: actual stocked local owner quote, remote/rest denial, privacy, 60-min command, stock and title retained, actual later operating outlet. Modal layout 1280x800; test-only preload textures.")
 quit(0)
