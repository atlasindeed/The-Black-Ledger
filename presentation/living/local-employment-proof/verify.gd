extends SceneTree
func _initialize():call_deferred("run")
func read_json(tag):return JSON.parse_string(FileAccess.get_file_as_string("res://"+tag+".json"))
func check(ok:bool,message:String):
 if not ok:push_error(message);quit(1)
 return ok
func run():
 root.size=Vector2i(1280,800)
 var ui=load("res://daybook.gd").new()
 root.add_child(ui)
 ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var orders:Array=[]
 ui.order.connect(func(a,t):orders.append([a,t]))
 await process_frame
 var f=read_json("summary")
 ui.show_view(read_json("localIndustry"),"Actual local worker")
 ui.actions["local_employment"].pressed.emit()
 if not check(ui.local_work_sheet.visible and ui.local_work_current.text.contains(f.industry) and not ui.actions["industryresign"].disabled and ui.actions["industryresign"].text.contains("30 min"),"Actual local industrial exit not visible"):return
 ui.actions["industryresign"].pressed.emit()
 if not check(orders.back()==["industryresign",""],"Incorrect actual exit command"):return
 ui.show_view(read_json("remoteIndustry"),"Actual remote worker")
 if not check(ui.actions["industryresign"].disabled,"Remote industrial exit exposed"):return
 ui.show_view(read_json("leftIndustry"),f.leftIndustryReceipt)
 if not check(ui.actions["industryresign"].disabled and ui.local_work_history.text.contains("no current work forfeited") and ui.local_work_receipt.text==f.leftIndustryReceipt,"Actual resignation receipt missing"):return
 ui.show_view(read_json("unpaidIndustry"),"Actual unpaid worker")
 if not check(ui.local_work_pay.text.contains("0d actually paid"),"Recorded zero payroll treated as missing evidence"):return
 ui.show_view(read_json("inactiveOwner"),"Actual inactive registered title")
 if not check(ui.local_work_titles.text.contains(f.closedTitle.name) and ui.local_work_titles.text.contains(f.closedTitle.site) and ui.local_work_titles.text.contains("not operating income"),"Own retained title not distinguished from operating income"):return
 ui.show_view(read_json("outsider"),"Unrelated viewer")
 if not check(not ui.local_work_titles.text.contains(f.closedTitle.name),"Other owner's title leaked"):return
 ui.show_view(read_json("beforeNotice"),"Local job applicant")
 if not check(ui.actions["wardapply"].disabled and not ui.actions["wardjobs"].disabled,"Unacquired vacancy exposed"):return
 ui.actions["wardjobs"].pressed.emit()
 if not check(orders.back()==["wardjobs",""],"Wrong local notice action"):return
 ui.show_view(read_json("observed"),f.observedReceipt)
 if not check(not ui.actions["wardapply"].disabled and ui.local_work_notice.text.contains("6d") and ui.actions["wardapply"].text.contains("60 min"),"Actual observed funded vacancy not visible"):return
 ui.actions["wardapply"].pressed.emit()
 if not check(orders.back()==["wardapply","4"],"Wrong actual ward application"):return
 ui.show_view(read_json("appointed"),f.appointedReceipt)
 if not check(ui.local_work_current.text.contains("6d nominal full week") and ui.actions["wardapply"].disabled and ui.local_work_receipt.text.contains("not a payment"),"Nominal appointment treated as paid wages"):return
 if f.hasShift:
  ui.show_view(read_json("beforeShift"),"Actual eligible shift slot")
  if not check(not ui.actions["wardwork"].disabled,"Actual cooperative attendance action missing"):return
  ui.actions["wardwork"].pressed.emit()
  if not check(orders.back()==["wardwork",""],"Incorrect actual shift command"):return
  ui.show_view(read_json("worked"),f.workedReceipt)
  if not check(ui.local_work_history.text.contains("not a wage receipt") and ui.local_work_receipt.text.contains("Pay not yet settled"),"Attendance reported as payment"):return
 if f.hasWardExit:
  if not check(not ui.actions["wardresign"].disabled,"Actual ward resignation unavailable"):return
  ui.actions["wardresign"].pressed.emit()
  if not check(orders.back()==["wardresign",""],"Wrong actual resignation command"):return
  ui.show_view(read_json("leftWard"),f.leftWardReceipt)
  if not check(ui.local_work_history.text.contains("Cooperative resignation") and ui.local_work_history.text.contains("240 min recorded"),"Ward resignation erased prior attendance"):return
 ui.show_view(read_json("zeroPay"),"Actual earlier zero settlement")
 if not check(ui.local_work_pay.text.contains("0d actually paid"),"Actual cooperative zero pay missing"):return
 ui.show_view(read_json("paid"),"Actual future cooperative settlement")
 if not check(ui.local_work_pay.text.contains("6d actually paid") and ui.local_work_pay.text.contains("Named cooperative receipt"),"Actual later named receipt missing"):return
 await process_frame
 await process_frame
 var overflow=preload("res://layout_check.gd").violations(ui.local_work_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(overflow.is_empty(),"Local work sheet overflows: "+str(overflow)):return
 ui.local_work_sheet.hide();ui.local_work_shade.hide()
 ui.show_view(read_json("actualDividend"),"Actual named dividend")
 if not check(ui.payroll_text.text.contains("Personal dividends") and ui.payroll_text.text.contains("30d actual"),"Prior named dividend cue lost"):return
 ui.show_view(read_json("actualProvision"),"Actual in-kind serving")
 if not check(ui.payroll_text.text.contains("Own provision") and ui.payroll_text.text.contains("eggs") and ui.payroll_text.text.contains("no cash sale"),"Prior physical provision cue lost"):return
 await process_frame
 await process_frame
 var ordinary_overflow=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(ordinary_overflow.is_empty(),"Ordinary Daybook layout overflow: "+str(ordinary_overflow)):return
 print("PASS: actual original-plate native Daybook local employment, observed ward vacancy, nominal appointment, timed work/exit and real pay; own closed retained title, remote/outsider hidden; 1280x800 bounds.")
 quit(0)
