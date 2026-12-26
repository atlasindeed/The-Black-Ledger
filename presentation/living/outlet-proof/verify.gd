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
 if not check(ui.outlet_sheet.visible and ui.outlet_details.text.contains("No recorded provision outlet title") and ui.actions["reopenstall"].disabled,"New life has invented outlet title or no portfolio menu"):return
 if not check(ui.outlet_notice.text.contains("No observed notice"),"Unobserved bulletin leaked into a fresh life"):return
 ui.show_view(read_json("beforeNotice"),"Before local observation")
 if not check(not ui.actions["wholesalenotices"].disabled and ui.outlet_notice.text.contains("No observed notice"),"Local notice action missing or unobserved inventory leaked"):return
 ui.actions["wholesalenotices"].pressed.emit()
 if not check(emitted.back()==["wholesalenotices",""],"Wrong ordinary notice action emitted"):return
 ui.show_view(read_json("observedNotice"),"Read public notice")
 if not check(ui.outlet_notice.text.contains("this week's observed notice") and ui.outlet_notice.text.contains("not a reserved order"),"Observed notice/date or caveat not rendered"):return
 ui.show_view(read_json("founded"),"Actual founded title")
 if not check(ui.outlet_list.item_count==1 and int(ui.outlet_list.get_item_metadata(0))==int(f.id) and ui.outlet_details.text.contains("100% held") and ui.outlet_details.text.contains("60d") and ui.actions["reopenstall"].disabled,"Active owned title missing or eligible for invalid reopening"):return
 ui.show_view(read_json("dormant"),"Actual dormant title")
 if not check(ui.outlet_details.text.contains("Dormant since week") and ui.outlet_details.text.contains("5d") and ui.outlet_notice.text.contains("dated memory") and ui.actions["reopenstall"].disabled,"Dormant title/status/cash or stale notice incorrect"):return
 ui.show_view(read_json("outsider"),"Unrelated resident")
 if not check(ui.outlet_list.item_count==0 and ui.outlet_details.text.contains("No recorded provision outlet title") and ui.outlet_notice.text.contains("No observed notice"),"Private title or observation leaked to unrelated resident"):return
 ui.show_view(read_json("remote"),"Actual Market Ward")
 if not check(ui.actions["reopenstall"].disabled and ui.outlet_details.text.contains("Visit your outlet district"),"Remote recapitalization falsely enabled"):return
 ui.show_view(read_json("ready"),"Eligible real recapitalization")
 if not check(not ui.actions["reopenstall"].disabled and ui.actions["reopenstall"].text.contains("55d") and ui.actions["reopenstall"].text.contains("60 min"),"Actual eligible shared quote absent"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui.outlet_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Visible outlet sheet overflow: "+str(outside)):return
 ui.actions["reopenstall"].pressed.emit()
 if not check(emitted.back()==["reopenstall",str(int(f.id))],"Wrong actual facility ID emitted"):return
 ui.show_view(read_json("reopened"),f.receipt)
 if not check(ui.outlet_details.text.contains("Title #%d"%int(f.id)) and ui.outlet_details.text.contains("60d") and ui.outlet_details.text.contains("1 recorded reopenings") and not ui.outlet_details.text.contains("Dormant since week") and ui.actions["reopenstall"].disabled and ui.outlet_result.text==f.receipt,"Actual reopened title/receipt missing or second reopen incorrectly enabled"):return
 await process_frame
 await process_frame
 outside=preload("res://layout_check.gd").violations(ui.outlet_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Reopened outlet sheet overflow: "+str(outside)):return
 print("PASS: actual owned outlet title, dormant status, dated notice/remote denial, private portfolio, shared capital/time quote, ordinary action ID and actual reopened receipt in source Daybook. Modal layout 1280x800; test-only preload textures.")
 quit(0)
