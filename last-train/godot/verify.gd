extends SceneTree
func _initialize():call_deferred("run")
func check(v:bool,msg:String):
 if not v:push_error(msg);quit(1);return false
 return true
func run():
 var args=OS.get_cmdline_user_args();var path=""
 for i in range(args.size()-1):
  if args[i]=="--proof-file":path=args[i+1]
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 root.size=Vector2i(1280,800)
 var ui=load("res://dispatch.tscn").instantiate();root.add_child(ui)
 for i in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.cases.size()>0,"No authentic dispatch archive"):return
 await ui.select_round(0)
 if not check(str(ui.active.id)==str(f.id),"Wrong actual dispatch case"):return
 if not check(ui.bars.size()==ui.active.people.size(),"Missing actual worker budget bar"):return
 if not check(ui.last_result.is_empty() and ui.audit_button.disabled and not ui.audit_sheet.visible and not ui.active.has("audit") and not ui.active.has("best"),"Benchmark exposed before valid grading"):return
 # Try every ride-eligible person to deliberately overflow actual capacity.
 for p in ui.active.people:
  if p.canRide:
   var id=str(int(p.id));ui.selectors[id].select(2);ui.change(2,id)
 if not check(ui.submit.disabled,"Oversold boarding capacity not rejected"):return
 # A genuine feasible but suboptimal walking-only draft earns the actual
 # recorded comparison, then remains reviewable while a new draft is edited.
 for row in f.baselineRows:
  var id=str(int(row.id));var n={"miss":0,"walk":1,"ride":2}[row.mode]
  ui.selectors[id].select(n);ui.change(n,id)
 if not check(not ui.submit.disabled,"Actual walking-only draft rejected"):return
 await ui.grade()
 if not check(ui.last_result.audit==f.baselineAudit and ui.audit_sheet.visible and not ui.audit_button.disabled and not ui.last_result.optimal,"Actual post-assessment comparison absent"):return
 if not check(ui.audit_worker_bars.size()==ui.active.people.size()*2 and ui.audit_worker_labels.size()==ui.active.people.size()*2,"Actual named comparative budget rows missing"):return
 if not check(ui.audit_seats_submitted.ordinary==int(f.baselineAudit.route.usedBefore) and ui.audit_seats_benchmark.movement==int(f.baselineAudit.benchmark.boardings),"Actual weekly route allocation bars incorrect"):return
 for w in f.baselineAudit.workers:
  var id=str(int(w.id))
  if not check(ui.audit_worker_bars[id+"|submitted"].working==w.submitted.completes and ui.audit_worker_bars[id+"|benchmark"].movement==int(w.benchmark.travelUnits),"Actual comparative shift or travel budget not displayed"):return
  if not w.submitted.completes:
   if not check(ui.audit_worker_labels[id+"|submitted"].text.contains("Missed shift") and ui.audit_worker_labels[id+"|benchmark"].text.contains("shift completed"),"Actual missed-to-completed comparison not displayed"):return
 await process_frame
 await process_frame
 var audit_layout=preload("res://layout_check.gd").violations(ui.audit_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(audit_layout.is_empty(),"Comparative allocation sheet overflow: "+str(audit_layout)):return
 ui.close_audit()
 if not check(not ui.audit_sheet.visible,"Could not return to actual draft"):return
 # Select actual optimum obtained independently from the shared planner.
 for row in f.rows:
  var id=str(int(row.id));var n={"miss":0,"walk":1,"ride":2}[row.mode]
  ui.selectors[id].select(n);ui.change(n,id)
 if not check(not ui.submit.disabled,"Feasible plan blocked"):return
 if not check(ui.last_result.audit==f.baselineAudit,"Editing draft changed last assessed comparison"):return
 await ui.grade()
 if not check(ui.last_result.get("optimal",false),"Actual optimal plan not accepted"):return
 if not check(ui.last_result.audit==f.optimalAudit and ui.audit_sheet.visible,"Reassessed real optimum did not replace prior audit"):return
 if not check(int(ui.last_result.result.worked)==int(f.worked),"Incorrect completed shifts"):return
 if not check(ui.completed.has(ui.key()),"Actual graded plan not saved"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Native layout outside target viewport: "+str(outside)):return
 print("AUDIT PASS: actual named submitted versus benchmark shifts, finite return capacity, comparative time bars, immutable last assessment and real reassessment; no pre-submission benchmark.")
 print("LAYOUT PASS: actual instantiated scene at 1280x800; scroll content excluded.")
 print("PASS: native recorded worker budget bars, real finite seat rejection, actual optimal dispatch score and progress.")
 quit(0)
