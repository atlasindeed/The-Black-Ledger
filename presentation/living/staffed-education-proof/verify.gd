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
 ui.show_view(read_json("opening"),"Fresh sixpence")
 if not check(not ui.actions["staffed_education"].visible,"Invented opening teacher or offer"):return
 ui.show_view(read_json("canPost"),"Qualified named teacher")
 ui.actions["staffed_education"].pressed.emit()
 if not check(ui.lesson_sheet.visible and not ui.actions["offerlesson"].disabled and ui.actions["offerlesson"].text.contains("30 min") and ui.actions["staffedstudy"].disabled,"Actual eligible teacher missing"):return
 ui.actions["offerlesson"].pressed.emit()
 if not check(emitted.back()==["offerlesson",str(int(f.school))],"Wrong actual school command"):return
 ui.show_view(read_json("posted"),f.postedReceipt)
 if not check(ui.actions["offerlesson"].disabled and ui.lesson_teacher.text.contains("One offer recorded") and ui.lesson_receipt.text==f.postedReceipt,"Posted actual offer missing or duplicate enabled"):return
 ui.show_view(read_json("available"),"Actual local adult learner")
 if not check(ui.lesson_teacher_id==int(f.teacher) and ui.lesson_details.text.contains(f.teacherName) and ui.lesson_details.text.contains("Union Hall") and not ui.actions["staffedstudy"].disabled and ui.actions["staffedstudy"].text.contains("16d") and ui.actions["staffedstudy"].text.contains("240 min"),"Actual booked lesson options missing"):return
 ui.actions["staffedstudy"].pressed.emit()
 if not check(emitted.back()==["staffedstudy",str(int(f.teacher))],"Wrong actual instructor command"):return
 ui.show_view(read_json("completed"),f.paymentReceipt)
 if not check(ui.actions["staffedstudy"].disabled and ui.lesson_history.text.contains("16d paid") and ui.lesson_history.text.contains("240 min attended") and ui.lesson_receipt.text==f.paymentReceipt,"Actual tuition receipt or repeat guard missing"):return
 await process_frame
 await process_frame
 var overflow=preload("res://layout_check.gd").violations(ui.lesson_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(overflow.is_empty(),"Adult education sheet overflows: "+str(overflow)):return
 ui.show_view(read_json("teacherCompleted"),"Actual teacher after paired work")
 if not check(ui.lesson_history.text.contains(f.pupilName) and ui.lesson_history.text.contains("payroll not yet settled") and ui.lesson_history.text.contains("no second lesson wage"),"Unpaid teaching attendance reported as cash"):return
 ui.show_view(read_json("payroll"),"Actual later payroll")
 if not check(ui.lesson_history.text.contains("16d paid of 16d due") and ui.lesson_history.text.contains("week 9"),"Actual subsequent payroll receipt missing"):return
 ui.show_view(read_json("remote"),"Actual remote learner")
 if not check(not ui.lesson_sheet.visible and not ui.actions["staffed_education"].visible and ui.actions["staffedstudy"].disabled,"Remote teaching offer leaked"):return
 ui.show_view(read_json("outsider"),"Actual unrelated actor")
 if not check(not ui.actions["staffed_education"].visible and ui.lesson_history.text.contains("No personal"),"Unrelated personal receipt leaked"):return
 print("PASS: native 1280x800 Daybook adult education, actual qualified teacher and local paid pupil, posted and booking IDs, paid tuition, actual later ordinary payroll, remote/outsider hidden.")
 quit(0)
