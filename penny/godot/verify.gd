extends SceneTree
func _initialize():call_deferred("run")
func check(v:bool,msg:String):
 if not v:push_error(msg);quit(1);return false
 return true
func select_meta(box:OptionButton,value):
 for i in range(box.item_count):
  if str(box.get_item_metadata(i))==str(value):
   box.select(i);box.item_selected.emit(i);return true
 return false
func run():
 var args=OS.get_cmdline_user_args();var path=""
 for i in range(args.size()-1):
  if args[i]=="--proof-file":path=args[i+1]
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 root.size=Vector2i(1280,800)
 var ui=load("res://penny.tscn").instantiate();root.add_child(ui)
 for i in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.cases.size()>0,"No actual archive"):return
 # Native controls filter only already disclosed record captions. A filtered
 # visible row must resolve its original genuine archive ID, not row zero.
 if not check(ui.cases.size()>1 and ui.case_list.item_count==ui.cases.size(),"Archive fixture has no alternative records"):return
 ui.browser.search.text="no-such-record-verified"
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 if not check(ui.case_list.item_count==0 and ui.browser.tally.text.contains("No matches") and ui.active.is_empty(),"Empty search changed the working case"):return
 ui.browser.search.text=str(ui.browser.entries[1].label)
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 var second=-1
 for index in range(ui.case_list.item_count):
  if int(ui.case_list.get_item_metadata(index))==1:second=index
 if not check(second>=0 and second<ui.case_list.item_count,"Actual alternate file absent from filtered list"):return
 ui.case_list.select(second)
 ui.case_list.item_selected.emit(second)
 for j in range(300):
  if not ui.busy and str(ui.active.get("id",""))==str(ui.cases[1].id):break
  await create_timer(.03).timeout
 if not check(str(ui.active.get("id",""))==str(ui.cases[1].id),"Filtered selection opened the wrong actual record"):return
 ui.browser.search.text="no-such-record-verified"
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 if not check(str(ui.active.get("id",""))==str(ui.cases[1].id) and ui.case_list.item_count==0 and ui.browser.tally.text.contains("Active hidden"),"Filtering closed or replaced the working dossier"):return
 ui.browser.search.text=""
 ui.browser.search.text_changed.emit("")
 if not check(ui.case_list.item_count==ui.cases.size() and ui.case_list.get_selected_items().size()==1 and int(ui.case_list.get_item_metadata(ui.case_list.get_selected_items()[0]))==1,"Clearing search did not restore the working case"):return
 ui.browser.search.text=str(ui.browser.entries[0].label)
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 if not check(ui.case_list.item_count==1 and int(ui.case_list.get_item_metadata(0))==0,"The actual first file should be a single exact caption match"):return
 ui.browser.search.text_submitted.emit(ui.browser.search.text)
 for j in range(300):
  if not ui.busy and str(ui.active.get("id",""))==str(ui.cases[0].id):break
  await create_timer(.03).timeout
 ui.browser.search.text=""
 ui.browser.search.text_changed.emit("")
 if not check(ui.active.id==f.id and ui.active.clues.size()==3 and not ui.active.has("target"),"Actual identity disclosed prematurely"):return
 for i in range(ui.active.candidates.size()):
  if int(ui.active.candidates[i].id)==int(f.wrong):ui.select_candidate(i);ui.pin_current()
 if not check(ui.seal.disabled and ui.pinned_candidate==int(f.wrong),"Incomplete evidence or unusable comparison"):return
 ui.browser.search.text="no-such-record-verified"
 ui.browser.search.text_changed.emit(ui.browser.search.text)
 await process_frame
 await process_frame
 if not check(ui.selected_candidate==int(f.wrong) and ui.pinned_candidate==int(f.wrong),"Filtering discarded actual selected/pinned comparison"):return
 var hidden_layout=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(hidden_layout.is_empty(),"Filtered layout overflow: "+str(hidden_layout)):return
 ui.browser.search.text=""
 ui.browser.search.text_changed.emit("")
 for b in ui.checkboxes.values():b.button_pressed=true
 if not check(not ui.seal.disabled,"Complete candidate selection blocked"):return
 await ui.solve()
 if not check(ui.last_result==f.negative and not ui.progress.has(ui.key()),"Wrong candidate accepted"):return
 for row in f.negative.links:
  if not check(ui.clue_feedback[row.clue].text==("✓ Match" if row.matched else "× Missing"),"Post-answer clue feedback differs from actual grade"):return
 for i in range(ui.active.candidates.size()):
  if int(ui.active.candidates[i].id)==int(f.target):ui.select_candidate(i)
 if not check(ui.selected_candidate!=ui.pinned_candidate and ui.pinned_doc.title_label.text!="No document pinned" and ui.pinned_doc.rows.get_child_count()>0,"Comparison not held"):return
 ui.browser.filter_choice.select(1)
 ui.browser.filter_choice.item_selected.emit(1)
 await ui.solve()
 if not check(ui.case_list.item_count==ui.cases.size()-1 and ui.browser.tally.text.contains("Active hidden"),"Correct deduction was not removed from the active unsolved filter"):return
 if not check(ui.last_result==f.expected,"Correct real evidence rejected"):return
 var cfg=ConfigFile.new()
 if not check(cfg.load(ui.PROGRESS)==OK and cfg.get_value("deductions","completed",{}).has(ui.key()),"Correct identity not saved"):return
 # Completion changes the local working index immediately, including under
 # active filters, and is reconstructed from saved progress on archive reload.
 ui.browser.filter_choice.select(2)
 ui.browser.filter_choice.item_selected.emit(2)
 if not check(ui.case_list.item_count==1 and int(ui.case_list.get_item_metadata(0))==0 and ui.case_list.get_item_text(0).begins_with("✓ "),"Completed filter did not index the actually solved case"):return
 ui.browser.filter_choice.select(1)
 ui.browser.filter_choice.item_selected.emit(1)
 if not check(ui.case_list.item_count==ui.cases.size()-1 and not ui.browser.active_id.is_empty(),"Unsolved filter changed the working record or retained completed case"):return
 ui.browser.filter_choice.select(0)
 ui.browser.filter_choice.item_selected.emit(0)
 if not check(ui.case_list.get_item_text(0).begins_with("✓ ") and ui.case_list.get_selected_items().size()==1,"Completed record did not restore to all files"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Native layout outside target viewport: "+str(outside)):return
 await ui.reload_cases()
 if not check(ui.case_list.get_item_text(0).begins_with("✓ ") and ui.case_list.get_selected_items().size()==1,"Reload lost recorded completion or archive selection"):return
 ui.queue_free()
 await process_frame
 ui=load("res://penny.tscn").instantiate();root.add_child(ui)
 for j in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.case_list.get_item_text(0).begins_with("✓ "),"A fresh scene did not load completed case progress from disk"):return
 var cross=f.cross
 await ui.select_case(1)
 if not check(ui.active.id==cross.id and ui.active.crossExaminationAvailable and not ui.active.has("target") and ui.last_cross_result.is_empty() and ui.cross_button.disabled,"Rigorous identity leaked or opened without selected resident"):return
 for i in range(ui.active.candidates.size()):
  if int(ui.active.candidates[i].id)==int(cross.contradictions[0].candidate):ui.select_candidate(i);ui.pin_current()
 for i in range(ui.active.candidates.size()):
  if int(ui.active.candidates[i].id)==int(cross.target):ui.select_candidate(i)
 if not check(not ui.cross_button.disabled and ui.pinned_candidate!=ui.selected_candidate,"Actual comparative dossier not available for rigorous proof"):return
 ui.cross_button.pressed.emit()
 if not check(ui.cross_sheet.visible and ui.cross_submit.disabled and ui.cross_support.size()==3 and ui.cross_contradictions.size()==cross.contradictions.size(),"Rigorous proof not requiring every record"):return
 for row in cross.contradictions:
  if not check(select_meta(ui.cross_contradictions[str(int(row.candidate))],row.clue),"Actual alternative contradiction missing"):return
 if not check(ui.cross_submit.disabled,"Contradictions without supporting records allowed"):return
 for row in cross.wrongSupport:
  if not check(select_meta(ui.cross_support[str(row.clue)],row.entry),"Actual supporting candidate index entry missing"):return
 if not check(not ui.cross_submit.disabled,"Complete but incorrect proof not submit-ready"):return
 await process_frame
 await process_frame
 var cross_layout=preload("res://layout_check.gd").violations(ui.cross_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(cross_layout.is_empty(),"Documentary proof layout overflow: "+str(cross_layout)):return
 await ui.solve_cross()
 if not check(ui.last_cross_result==cross.negative and not ui.last_cross_result.has("resident") and not ui.last_cross_result.has("support"),"Incorrect documentary proof accepted or partial sealed answer revealed"):return
 for row in cross.support:
  if not check(select_meta(ui.cross_support[str(row.clue)],row.entry),"Actual corroborating entry absent"):return
 if not check(not ui.cross_submit.disabled,"Complete correct proof blocked"):return
 ui.close_cross()
 if not check(not ui.cross_sheet.visible and ui.selected_candidate==int(cross.target) and ui.pinned_candidate!=ui.selected_candidate,"Returning to dossier lost pinned/selected resident"):return
 ui.cross_button.pressed.emit()
 if not check(not ui.cross_submit.disabled,"Returning from dossier discarded actual draft proof"):return
 await ui.solve_cross()
 if not check(ui.last_cross_result==cross.expected and ui.cross_result.text.contains("PROOF ACCEPTED") and ui.cross_progress.has(ui.key()),"Actual strict identity proof rejected or progress absent"):return
 await process_frame
 await process_frame
 cross_layout=preload("res://layout_check.gd").violations(ui.cross_sheet,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(cross_layout.is_empty(),"Accepted documentary proof layout overflow: "+str(cross_layout)):return
 ui.queue_free();await process_frame
 ui=load("res://penny.tscn").instantiate();root.add_child(ui)
 for j in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.cross_progress.has(ui.seed_key+"|"+str(cross.id)) and ui.active.is_empty() and ui.last_cross_result.is_empty(),"Rigorous proof persistence fetched sealed outcome or lost progress"):return
 await ui.select_case(1)
 if not check(ui.cross_button.text.contains("accepted") and not ui.active.has("target") and ui.last_cross_result.is_empty(),"Saved rigorous completion marker not shown safely"):return
 if not check(not ui.open_next_button.disabled,"Next unsolved call to action unavailable"):return
 await ui.open_next_case()
 if not check(ui.current_case_index>=2 and ui.selected_candidate<0 and not ui.active.has("target") and ui.last_result.is_empty(),"Next unsolved failed or identity leaked"):return
 var next_id=ui.active.id
 await ui.reset_case()
 if not check(ui.active.id==next_id and ui.seal.disabled and ui.last_result.is_empty(),"Reset did not clear the current deduction"):return
 print("NAVIGATION PASS: next unsolved, real per-clue match/missing feedback, same-case replay without disclosure.")
 print("CROSS-EXAMINATION PASS: actual distinct supporting entry citations, concrete exclusion for every alternative, incomplete/wrong proof refusal without partial answer, pinned dossier draft retention, exact identity and separate saved completion.")
 print("ARCHIVE PASS: filtered alternate case maps to actual ID; no-match retains working dossier; completion filters and refreshed progress verified.")
 print("LAYOUT PASS: actual instantiated scene at 1280x800; scroll content excluded.")
 print("PASS: native archived biography, pinned candidate comparison, incomplete and wrong claim refusal, exact identity and progress.")
 quit(0)
