extends SceneTree
func _initialize():
 call_deferred("run")
func check(v:bool,msg:String):
 if not v:
  push_error(msg);quit(1);return false
 return true
func select_value(box:OptionButton,value):
 for i in range(box.item_count):
  if str(box.get_item_metadata(i))==str(value) or box.get_item_text(i)==str(value):
   box.select(i);return true
 return false
func run():
 var args=OS.get_cmdline_user_args()
 var path=""
 for i in range(args.size()-1):
  if args[i]=="--proof-file":path=args[i+1]
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 root.size=Vector2i(1280,800)
 var ui=load("res://desk.tscn").instantiate();root.add_child(ui)
 for i in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.cases.size()>0,"Actual remote archive not loaded"):return
 # Native controls filter only already disclosed record captions. A filtered
 # visible row must resolve its original genuine archive ID, not row zero.
 if not check(ui.cases.size()>1 and ui.archive.item_count==ui.cases.size(),"Archive fixture has no alternative records"):return
 ui.browser.search.text="no-such-record-verified"
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 if not check(ui.archive.item_count==0 and ui.browser.tally.text.contains("No matches") and ui.active.is_empty(),"Empty search changed the working case"):return
 ui.browser.search.text=str(ui.browser.entries[1].label)
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 var second=-1
 for index in range(ui.archive.item_count):
  if int(ui.archive.get_item_metadata(index))==1:second=index
 if not check(second>=0 and second<ui.archive.item_count,"Actual alternate file absent from filtered list"):return
 ui.archive.select(second)
 ui.archive.item_selected.emit(second)
 for j in range(300):
  if not ui.busy and str(ui.active.get("summary",{}).get("id",""))==str(ui.cases[1].id):break
  await create_timer(.03).timeout
 if not check(str(ui.active.get("summary",{}).get("id",""))==str(ui.cases[1].id),"Filtered selection opened the wrong actual record"):return
 ui.browser.search.text="no-such-record-verified"
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 if not check(str(ui.active.get("summary",{}).get("id",""))==str(ui.cases[1].id) and ui.archive.item_count==0 and ui.browser.tally.text.contains("Active hidden"),"Filtering closed or replaced the working dossier"):return
 ui.browser.search.text=""
 ui.browser.search.text_changed.emit("")
 if not check(ui.archive.item_count==ui.cases.size() and ui.archive.get_selected_items().size()==1 and int(ui.archive.get_item_metadata(ui.archive.get_selected_items()[0]))==1,"Clearing search did not restore the working case"):return
 ui.browser.search.text=str(ui.browser.entries[0].label)
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 if not check(ui.archive.item_count==1 and int(ui.archive.get_item_metadata(0))==0,"The actual first file should be a single exact caption match"):return
 ui.browser.search.text_submitted.emit(ui.browser.search.text)
 for j in range(300):
  if not ui.busy and str(ui.active.get("summary",{}).get("id",""))==str(ui.cases[0].id):break
  await create_timer(.03).timeout
 ui.browser.search.text=""
 ui.browser.search.text_changed.emit("")
 if not check(ui.active.summary.id==f.caseId,"Wrong genuine estate opened"):return
 ui.pin_current()
 await ui.open_document("civil")
 if not check(ui.current.id=="civil" and ui.pin_doc.id=="docket","Comparison panel failed"):return
 if not check(ui.pinned_paper.title_label.text.contains("docket"),"Pinned document is not rendered"):return
 ui.browser.search.text="no-such-record-verified"
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 await process_frame
 await process_frame
 if not check(ui.current.id=="civil" and ui.pin_doc.id=="docket","Filtering discarded actual open and pinned evidence"):return
 var hidden_layout=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(hidden_layout.is_empty(),"Filtered layout overflow: "+str(hidden_layout)):return
 ui.browser.search.text=""
 ui.browser.search.text_changed.emit("")
 if not check(select_value(ui.claimant,f.claim.personId),"Claimant not present"):return
 if not check(select_value(ui.rival,f.claim.rivalId),"Rival missing"):return
 if not check(select_value(ui.basis,f.claim.basis),"Rule missing"):return
 if not check(select_value(ui.reason,f.claim.rivalReason),"Reason missing"):return
 ui.cash.value=f.claim.cash
 await ui.submit_finding()
 if not check(not ui.last_verdict.get("accepted",false),"Unopened evidence was accepted"):return
 for id in f.required:
  await ui.open_document(id)
 ui.browser.filter_choice.select(1)
 ui.browser.filter_choice.item_selected.emit(1)
 await ui.submit_finding()
 if not check(ui.archive.item_count==ui.cases.size()-1 and ui.browser.tally.text.contains("Active hidden"),"Accepted case was not removed from the active unsolved filter"):return
 if not check(ui.last_verdict.get("accepted",false),"Actual documented verdict not accepted: "+str(ui.last_verdict)):return
 if not check(ui.status.text.contains("FINDING ACCEPTED"),"Result not rendered"):return
 if not check(ui.settled.has(ui.case_key(ui.active.summary)),"Progress not recorded"):return
 var cfg=ConfigFile.new()
 if not check(cfg.load("user://probate_progress.cfg")==OK,"Completed file not persisted"):return
 # Completion changes the local working index immediately, including under
 # active filters, and is reconstructed from saved progress on archive reload.
 ui.browser.filter_choice.select(2)
 ui.browser.filter_choice.item_selected.emit(2)
 if not check(ui.archive.item_count==1 and int(ui.archive.get_item_metadata(0))==0 and ui.archive.get_item_text(0).begins_with("✓ "),"Completed filter did not index the actually solved case"):return
 ui.browser.filter_choice.select(1)
 ui.browser.filter_choice.item_selected.emit(1)
 if not check(ui.archive.item_count==ui.cases.size()-1 and not ui.browser.active_id.is_empty(),"Unsolved filter changed the working record or retained completed case"):return
 ui.browser.filter_choice.select(0)
 ui.browser.filter_choice.item_selected.emit(0)
 if not check(ui.archive.get_item_text(0).begins_with("✓ ") and ui.archive.get_selected_items().size()==1,"Completed record did not restore to all files"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Native layout outside target viewport: "+str(outside)):return
 await ui.reload_archive()
 if not check(ui.archive.get_item_text(0).begins_with("✓ ") and ui.archive.get_selected_items().size()==1,"Reload lost recorded completion or archive selection"):return
 ui.queue_free()
 await process_frame
 ui=load("res://desk.tscn").instantiate();root.add_child(ui)
 for j in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.archive.get_item_text(0).begins_with("✓ "),"A fresh scene did not load completed case progress from disk"):return
 var full=f.full
 var i=-1
 for j in range(ui.cases.size()):
  if str(ui.cases[j].id)==str(full.unsupported):i=j;break
 if not check(i>=0,"Actual unsupported estate absent"):return
 await ui.select_case(i)
 if not check(not ui.audit_mode.visible and not ui.active.fullAuditAvailable and ui.normal_fields.visible,"Unsupported estate offered invented complete audit"):return
 i=-1
 for j in range(ui.cases.size()):
  if str(ui.cases[j].id)==str(full.id):i=j;break
 if not check(i>=0,"Actual complete audit estate absent"):return
 await ui.select_case(i)
 if not check(ui.audit_mode.visible and ui.active.fullAuditAvailable and ui.last_verdict.is_empty(),"Actual audit not offered or sealed answer leaked"):return
 if not check(select_value(ui.claimant,full.claim.personId) and select_value(ui.basis,full.claim.basis),"Audit claimant/basis absent"):return
 ui.cash.value=int(full.claim.cash)
 ui.audit_mode.button_pressed=true
 if not check(ui.audit_fields.visible and not ui.normal_fields.visible and ui.audit_rival.item_count==full.claim.rivals.size() and ui.submit.disabled,"Full audit not requiring all distinct reasons"):return
 for row in full.claim.rivals:
  if not check(select_value(ui.audit_rival,int(row.personId)),"Actual audit rival missing"):return
  ui.audit_rival.item_selected.emit(ui.audit_rival.selected)
  if not check(select_value(ui.audit_reason,row.reason),"Actual audit reason missing"):return
  ui.audit_reason.item_selected.emit(ui.audit_reason.selected)
  ui.audit_record.pressed.emit()
 if not check(not ui.submit.disabled and ui.audit_choices.size()==full.claim.rivals.size(),"Complete independent choices not recorded"):return
 await ui.submit_finding()
 if not check(not ui.last_verdict.get("accepted",false) and ui.last_verdict.has("missingDocuments") and not ui.last_verdict.has("competingClaims"),"Full audit accepted unopened evidence or leaked outcomes"):return
 for id in full.required.slice(0,full.required.size()-1):await ui.open_document(id)
 await ui.submit_finding()
 if not check(not ui.last_verdict.get("accepted",false) and ui.last_verdict.missingDocuments.size()==1,"Missing individual vital record was accepted"):return
 await ui.open_document(str(full.required.back()))
 var r=full.claim.rivals[0]
 if not check(select_value(ui.audit_rival,int(r.personId)),"Audit rival absent"):return
 ui.audit_rival.item_selected.emit(ui.audit_rival.selected)
 if not check(select_value(ui.audit_reason,"age" if r.reason=="deceased" else "deceased"),"Wrong modelled reason not selectable"):return
 ui.audit_reason.item_selected.emit(ui.audit_reason.selected);ui.audit_record.pressed.emit()
 await ui.submit_finding()
 if not check(not ui.last_verdict.get("accepted",false) and not ui.last_verdict.has("competingClaims") and not ui.last_verdict.has("name"),"Invalid reason accepted or partial sealed answer exposed"):return
 if not check(select_value(ui.audit_rival,int(r.personId)),"Audit rival absent"):return
 ui.audit_rival.item_selected.emit(ui.audit_rival.selected)
 if not check(select_value(ui.audit_reason,r.reason),"Correct reason missing"):return
 ui.audit_reason.item_selected.emit(ui.audit_reason.selected);ui.audit_record.pressed.emit()
 await ui.submit_finding()
 if not check(ui.last_verdict.get("accepted",false) and ui.last_verdict.mode=="full-audit" and ui.last_verdict.competingClaims.size()==full.claim.rivals.size() and ui.last_verdict.cash==full.claim.cash and ui.status.text.contains("FULL AUDIT ACCEPTED"),"Actual full probate audit failed"):return
 if not check(ui.audited.has(ui.case_key(ui.active.summary)),"Full audit progression not saved separately"):return
 if not check(ui.status.text.contains(str(int(ui.last_verdict.cash))+"d transferred") and ui.status.text.contains(str(int(ui.last_verdict.otherClaimants))+" competing claims"),"Whole pennies/counts not formatted correctly"):return
 await process_frame
 await process_frame
 var audit_layout=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(audit_layout.is_empty(),"Full audit layout overflow: "+str(audit_layout)):return
 ui.queue_free();await process_frame
 ui=load("res://desk.tscn").instantiate();root.add_child(ui)
 for j in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.audited.size()==1 and ui.active.is_empty() and ui.last_verdict.is_empty(),"Full audit completion not restored or sealed outcome fetched"):return
 print("AUDIT PASS: all actual competitors, each independent reason, every opened document, unsupported estate normal-only, wrong collective claim refused without partial answer, exact settlement and separate progress.")
 print("ARCHIVE PASS: filtered alternate case maps to actual ID; no-match retains working dossier; completion filters and refreshed progress verified.")
 print("LAYOUT PASS: actual instantiated scene at 1280x800; scroll content excluded.")
 print("PASS: actual Godot archive, opened evidence, pinned comparison, incomplete claim refusal and correct recorded probate settlement.")
 quit(0)
