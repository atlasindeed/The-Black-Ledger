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
 ui.show_view(read_json("remoteWorker"),"Actual remote appointment")
 ui.actions["transit_employment"].pressed.emit()
 if not check(ui.transit_sheet.visible and ui.transit_current.text.contains("2d for a full work week") and ui.actions["transitwagerequest"].disabled and ui.transit_proposals.disabled and ui.transit_pay.text.contains("2d"),"Remote worker missing own entitled record or exposed remote action"):return
 ui.show_view(read_json("localWorker"),"Actual local worker")
 if not check(not ui.actions["transitwagerequest"].disabled and ui.actions["transitwagerequest"].text.contains("60 min") and ui.transit_rate.editable and ui.transit_service.text.contains("journeys"),"Actual local wage proposal/capacity unavailable"):return
 ui.transit_rate.value=6
 ui.actions["transitwagerequest"].pressed.emit()
 if not check(emitted.back()==["transitwagerequest","6"],"Wrong proposed weekly rate"):return
 ui.show_view(read_json("requested"),f.receipts.requested)
 if not check(ui.transit_current.text.contains("6d wage proposal") and ui.transit_current.text.contains("requested") and ui.actions["transitwagerequest"].disabled and ui.transit_receipt.text==f.receipts.requested,"Actual own proposal or no-repeat guard missing"):return
 ui.show_view(read_json("ownerUnobserved"),"Controller has not read the notice")
 if not check(ui.transit_proposals.disabled and ui.actions["transitwageapprove"].disabled and ui.actions["transitwagerefuse"].disabled and not ui.actions["transitwages"].disabled,"Unobserved owner proposal leaked"):return
 ui.actions["transitwages"].pressed.emit()
 if not check(emitted.back()==["transitwages",""],"Wrong notice action"):return
 ui.show_view(read_json("outsider"),"Unrelated route employee")
 if not check(ui.transit_proposals.disabled and ui.actions["transitwageapprove"].disabled,"Unrelated worker saw private proposal"):return
 ui.show_view(read_json("ownerReady"),f.receipts.ownerObserved)
 if not check(not ui.transit_proposals.disabled and str(ui.transit_proposals.get_item_metadata(ui.transit_proposals.selected))=="0 826" and not ui.actions["transitwageapprove"].disabled and not ui.actions["transitwagerefuse"].disabled,"Actual acquired owner proposal unavailable"):return
 ui.actions["transitwagerefuse"].pressed.emit()
 if not check(emitted.back()==["transitwagerefuse","0 826"],"Wrong refusal route/worker"):return
 ui.show_view(read_json("refused"),f.receipts.refused)
 if not check(ui.transit_history.text.contains("refused") and ui.actions["transitwageapprove"].disabled and ui.transit_receipt.text==f.receipts.refused,"Actual refusal missing or repeat action shown"):return
 ui.show_view(read_json("ownerReady"),"Alternative approval branch")
 ui.actions["transitwageapprove"].pressed.emit()
 if not check(emitted.back()==["transitwageapprove","0 826"],"Wrong approval route/worker"):return
 ui.show_view(read_json("approved"),f.receipts.approved)
 if not check(ui.transit_history.text.contains("approved") and ui.transit_history.text.contains("effective paid week") and ui.transit_receipt.text==f.receipts.approved,"Actual approval/effective terms receipt missing"):return
 ui.show_view(read_json("workerAgreed"),"Actual agreement not yet paid")
 if not check(ui.transit_current.text.contains("2d for a full work week") and ui.transit_current.text.contains("Agreed 6d/week") and ui.transit_current.text.contains("approved"),"Worker received fictitious immediate pay or lost agreement"):return
 ui.show_view(read_json("workerPaid"),"Actual later settlement")
 if not check(ui.transit_current.text.contains("6d for a full work week") and ui.transit_pay.text.contains("6d"),"Real later wage receipt absent"):return
 ui.show_view(read_json("exitBefore"),"Actual employee")
 ui.actions["transitresign"].pressed.emit()
 if not check(emitted.back()==["transitresign",""],"Wrong resignation command"):return
 ui.show_view(read_json("resignation"),f.receipts.resignation)
 if not check(ui.transit_current.text=="No current omnibus appointment." and ui.transit_history.text.contains("Resignation") and ui.actions["transitresign"].disabled,"Actual receipt/appointment removal absent"):return
 ui.show_view(read_json("applicantBefore"),"No acquired vacancy")
 if not check(ui.transit_vacancies.disabled and ui.actions["transitapply"].disabled and not ui.actions["transitjobs"].disabled,"Unknown job vacancy leaked"):return
 ui.actions["transitjobs"].pressed.emit()
 if not check(emitted.back()==["transitjobs",""],"Wrong vacancy notice action"):return
 ui.show_view(read_json("vacancyReady"),f.receipts.vacancy)
 if not check(not ui.transit_vacancies.disabled and str(ui.transit_vacancies.get_item_metadata(ui.transit_vacancies.selected))=="0" and not ui.actions["transitapply"].disabled,"Actual observed vacancy missing"):return
 ui.actions["transitapply"].pressed.emit()
 if not check(emitted.back()==["transitapply","0"],"Wrong applied route"):return
 ui.show_view(read_json("applied"),f.receipts.applied)
 if not check(ui.transit_current.text.contains("2d for a full work week") and ui.transit_history.text.contains("Appointment accepted") and ui.actions["transitapply"].disabled,"Actual new appointment, receipt or repeat guard absent"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui.transit_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Visible employment sheet overflow: "+str(outside)):return
 ui.show_view(read_json("retireBefore"),"Actual elderly employee")
 ui.actions["transitretire"].pressed.emit()
 if not check(emitted.back()==["transitretire",""],"Wrong retirement command"):return
 ui.show_view(read_json("retirement"),f.receipts.retirement)
 if not check(ui.transit_history.text.contains("Retirement") and ui.actions["transitretire"].disabled and ui.transit_receipt.text==f.receipts.retirement,"Actual retirement receipt absent"):return
 await process_frame
 await process_frame
 outside=preload("res://layout_check.gd").violations(ui.transit_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Retirement sheet overflow: "+str(outside)):return
 print("PASS: actual y60 shared transport appointment, acquired local vacancy, proposal, independent owner consent/refusal and later paid terms, unchanged private visibility, actual action IDs and 1280x800 modal bounds. Test-only preload textures.")
 quit(0)
