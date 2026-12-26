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
 ui.show_view(read_json("remote"),"Actual remote shareholder")
 ui.actions["processor_capital"].pressed.emit()
 if not check(ui.processor_sheet.visible and ui.processor_list.item_count==0 and ui.actions["fundwork"].disabled and ui.actions["offercapital"].disabled,"Remote quote leaked or capital action enabled"):return
 ui.show_view(read_json("outsider"),"Actual unrelated resident")
 if not check(ui.processor_list.item_count==0 and ui.processor_history.text.contains("No recorded") and ui.actions["declinecapital"].disabled,"Unrelated actor saw private capital/receipt"):return
 ui.show_view(read_json("owner"),"Actual local controller")
 if not check(ui.processor_list.item_count>0 and int(ui.processor_list.get_item_metadata(ui.processor_list.selected))==int(f.id) and not ui.actions["offercapital"].disabled and ui.actions["fundwork"].disabled and ui.actions["declinecapital"].disabled,"Actual owner consent eligibility incorrect"):return
 if not check(ui.processor_quote.text.contains("75% held") and ui.processor_quote.text.contains("Processor working cash 2d") and ui.processor_quote.text.contains("108d") and ui.processor_quote.text.contains("wage budget 30d") and ui.processor_quote.text.contains("input budget 80d") and ui.processor_quote.text.contains("not guaranteed"),"Actual owner budget quote or caveat missing"):return
 if not check(ui.actions["offercapital"].text.contains("60 min"),"Actual timed consent duration not shown"):return
 ui.actions["offercapital"].pressed.emit()
 if not check(emitted.back()==["offercapital",str(int(f.id))],"Wrong actual consent/facility emitted"):return
 ui.show_view(read_json("offered"),f.offerReceipt)
 if not check(ui.processor_quote.text.contains("voluntary consent is recorded") and ui.actions["offercapital"].disabled and ui.processor_receipt.text==f.offerReceipt,"Actual recorded consent or repeat guard missing"):return
 ui.show_view(read_json("ready"),"Actual consenting local shareholder")
 if not check(not ui.actions["fundwork"].disabled and not ui.actions["declinecapital"].disabled and ui.actions["offercapital"].disabled and ui.processor_quote.text.contains("25% held") and ui.actions["fundwork"].text.contains("108d") and ui.actions["fundwork"].text.contains("60 min"),"Actual investor opportunity missing"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui.processor_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Visible capital sheet overflow: "+str(outside)):return
 ui.actions["declinecapital"].pressed.emit()
 if not check(emitted.back()==["declinecapital",str(int(f.id))],"Wrong actual decline/facility emitted"):return
 ui.show_view(read_json("declined"),f.declineReceipt)
 if not check(ui.processor_history.text.contains("declined") and ui.processor_history.text.contains("No payment") and ui.processor_receipt.text==f.declineReceipt,"Actual voluntary decline receipt absent"):return
 ui.show_view(read_json("ready"),"Actual alternative contribution branch")
 ui.actions["fundwork"].pressed.emit()
 if not check(emitted.back()==["fundwork",str(int(f.id))],"Wrong actual contribution/facility emitted"):return
 ui.show_view(read_json("funded"),f.fundReceipt)
 if not check(ui.actions["fundwork"].disabled and ui.processor_history.text.contains("108d contributed") and ui.processor_history.text.contains("2d → 110d") and ui.processor_history.text.contains("Title unchanged") and ui.processor_receipt.text==f.fundReceipt,"Actual funded receipt or repeat guard missing"):return
 await process_frame
 await process_frame
 outside=preload("res://layout_check.gd").violations(ui.processor_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Funded capital sheet overflow: "+str(outside)):return
 print("PASS: actual y60 owner and shareholder local quote, private details withheld, voluntary consent/decline/contribution IDs, actual receipt and 1280x800 modal bounds. Test-only preload textures.")
 quit(0)
