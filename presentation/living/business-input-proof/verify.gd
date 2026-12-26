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
 var emitted:Array=[]
 ui.order.connect(func(a,t):emitted.append([a,t]))
 await process_frame
 var f=read_json("summary")
 ui.show_view(read_json("before"),"Actual local owner")
 ui.actions["business_inputs"].pressed.emit()
 if not check(ui.input_sheet.visible and ui.input_buyer_id==int(f.buyer) and not ui.actions["inspectbusinessinput"].disabled and ui.actions["buybusinessinput"].disabled,"Unobserved offer enabled"):return
 if not check(ui.actions["inspectbusinessinput"].text.contains("30 min"),"Inspection duration missing"):return
 ui.actions["inspectbusinessinput"].pressed.emit()
 if not check(emitted.back()==["inspectbusinessinput",str(int(f.buyer))],"Wrong actual inspection command"):return
 ui.show_view(read_json("observed"),f.inspection)
 if not check(ui.input_supplier_id==int(f.supplier) and ui.input_details.text.contains("20 coal at 6d") and not ui.actions["buybusinessinput"].disabled and ui.actions["buybusinessinput"].text.contains("6d") and ui.actions["buybusinessinput"].text.contains("60 min"),"Actual acquired offer missing"):return
 var details=ui.input_details.text
 ui.show_view(read_json("changed"),"Counter changed privately")
 if not check(ui.input_details.text==details,"Hidden changed stock leaked"):return
 ui.input_quantity.value=2
 if not check(ui.actions["buybusinessinput"].text.contains("12d"),"Quantity cost does not update"):return
 ui.input_quantity.value=1
 ui.actions["buybusinessinput"].pressed.emit()
 if not check(emitted.back()==["buybusinessinput","%d %d 1"%[int(f.buyer),int(f.supplier)]],"Wrong actual purchase command"):return
 ui.show_view(read_json("purchased"),f.purchase)
 if not check(ui.input_history.text.contains("1 coal") and ui.input_history.text.contains("6d from workplace funds") and ui.input_receipt.text==f.purchase and ui.input_details.text.contains("19 coal"),"Actual paid receipt not visible"):return
 await process_frame
 await process_frame
 var overflow=preload("res://layout_check.gd").violations(ui.input_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(overflow.is_empty(),"Local input sheet overflows: "+str(overflow)):return
 ui.show_view(read_json("remote"),"Actual owner away from workplace")
 if not check(ui.input_buyer.item_count==0 and ui.input_supplier.item_count==0 and ui.actions["inspectbusinessinput"].disabled and ui.actions["buybusinessinput"].disabled,"Remote quote leaked or action enabled"):return
 ui.show_view(read_json("other"),"Actual unrelated actor")
 if not check(ui.input_buyer.item_count==0 and ui.input_history.text.contains("No personal") and ui.actions["buybusinessinput"].disabled,"Outsider receipt or action leaked"):return
 print("PASS: 1280x800 native Godot Daybook, real local offer, actual workplace payment, shared command IDs, hidden stock retained, denied outsiders and remote controls.")
 quit(0)
