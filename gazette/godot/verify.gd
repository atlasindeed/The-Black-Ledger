extends SceneTree
func _initialize():call_deferred("run")
func check(value:bool,msg:String):
 if not value:push_error(msg);quit(1);return false
 return true
func run():
 var args=OS.get_cmdline_user_args()
 var path=""
 for i in range(args.size()-1):
  if args[i]=="--proof-file":path=args[i+1]
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 root.size=Vector2i(1280,800)
 var ui=load("res://editor.tscn").instantiate();root.add_child(ui)
 for i in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.issues.size()>0,"Actual archive unavailable"):return
 # Exact W-number search must map a visible row to its stable actual source.
 ui.archive.search.text="W"+str(int(f.alternateWeek));ui.archive.rebuild()
 if not check(ui.archive.items.item_count==1,"Exact week search did not uniquely resolve actual alternate edition"):return
 ui.archive.search.text_submitted.emit(ui.archive.search.text)
 for i in range(300):
  if int(ui.edition.get("week",-1))==int(f.alternateWeek) and not ui.busy:break
  await create_timer(.03).timeout
 if not check(int(ui.edition.get("week",-1))==int(f.alternateWeek),"Filtered row mapped to wrong actual week"):return
 ui.archive.search.text="W"+str(int(f.week));ui.archive.rebuild()
 ui.archive.search.text_submitted.emit(ui.archive.search.text)
 for i in range(300):
  if int(ui.edition.get("week",-1))==int(f.week) and not ui.busy:break
  await create_timer(.03).timeout
 if not check(int(ui.edition.week)==int(f.week),"Wrong actual edition"):return
 if not check(ui.publish.disabled and ui.page.story_count==0,"Empty issue publishable"):return
 if not check(not ui.edition.has("otherStories"),"Future records exposed before publishing"):return
 for i in range(int(ui.edition.slots)):
  ui.select_story(i);ui.add_current()
 if not check(ui.page.story_count==int(ui.edition.slots) and not ui.publish.disabled,"Actual headlines not set"):return
 if not check(ui.page.lead.text==str(ui.edition.stories[0].title),"Wrong lead headline"):return
 var draft=ui.selected.duplicate()
 ui.archive.search.text="nonexistentrecord";ui.archive.rebuild()
 if not check(ui.archive.items.item_count==0 and ui.archive.tally.text.contains("Active hidden") and ui.selected==draft and ui.page.story_count==draft.size(),"Filtering destroyed or changed draft"):return
 await process_frame
 var outside_hidden=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside_hidden.is_empty(),"Hidden archive state outside target viewport: "+str(outside_hidden)):return
 ui.archive.search.text="W"+str(int(f.week));ui.archive.filter_choice.select(1);ui.archive.rebuild()
 if not check(ui.archive.items.item_count==1 and ui.archive.items.get_selected_items().size()==1,"Unsolved archive selection not restored"):return
 ui.archive.search.text_submitted.emit(ui.archive.search.text)
 if not check(not ui.busy and ui.selected==draft,"Re-selecting working week erased the draft"):return
 ui.select_story(int(ui.edition.slots));ui.add_current()
 if not check(ui.selected.size()==int(ui.edition.slots),"Exceeded actual page capacity"):return
 await ui.publish_current()
 if not check(int(ui.last_result.score)==int(f.score) and int(ui.last_result.possible)==int(f.possible),"Recorded editorial score not accepted"):return
 if not check(ui.completed.has(ui.key(ui.edition.week)),"Publication progress missing"):return
 if not check(ui.archive.items.item_count==0 and ui.archive.tally.text.contains("Active hidden") and ui.selected==draft,"Completed issue did not leave Unsolved or draft changed"):return
 ui.archive.filter_choice.select(2);ui.archive.rebuild()
 if not check(ui.archive.items.item_count==1 and ui.archive.items.get_item_text(0).begins_with("✓ ") and ui.archive.items.get_selected_items().size()==1,"Completed exact week not restored as active"):return
 var cfg=ConfigFile.new()
 if not check(cfg.load("user://gazette_progress.cfg")==OK,"Publication progress not persisted"):return
 if not check(ui.scoreboard.get_parsed_text().contains("The next 13 weeks"),"Retrospective result not visible"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Native layout outside target viewport: "+str(outside)):return
 # New actual client reloads completion marker from config without fetching sealed outcome.
 ui.queue_free()
 await process_frame
 var restored=load("res://editor.tscn").instantiate();root.add_child(restored)
 for i in range(300):
  if restored.initialized:break
  await create_timer(.03).timeout
 restored.archive.search.text="W"+str(int(f.week));restored.archive.filter_choice.select(2);restored.archive.rebuild()
 if not check(restored.initialized and restored.archive.items.item_count==1 and restored.archive.items.get_item_text(0).begins_with("✓ ") and restored.last_result.is_empty(),"Persisted completion or secrecy lost on fresh scene"):return
 # Start a separate serial editorial run using the actual recorded archive.
 restored.archive.filter_choice.select(0);restored.archive.search.text="W"+str(int(f.runStart));restored.archive.rebuild();restored.archive.search.text_submitted.emit(restored.archive.search.text)
 for i in range(300):
  if int(restored.edition.get("week",-1))==int(f.runStart) and not restored.busy:break
  await create_timer(.03).timeout
 if not check(not restored.run_button.disabled,"Actual run unavailable"):return
 await restored.toggle_run()
 if not check(restored.run_state.published.is_empty() and int(restored.run_state.throughWeek)==int(f.runStart),"Future leaked at start"):return
 for i in range(restored.edition.stories.size()):
  if restored.edition.stories[i].id==f.prior:restored.select_story(i);restored.add_current();break
 for i in range(restored.edition.stories.size()):
  if restored.selected.size()>=restored.page_slots():break
  restored.select_story(i);restored.add_current()
 await restored.publish_current()
 if not check(int(restored.run_state.week)==int(f.runStart)+1 and restored.run_state.published.size()==1,"First edition did not carry forward"):return
 for i in range(restored.edition.stories.size()):
  if restored.edition.stories[i].id==f.bad:restored.select_story(i);restored.add_current();break
 for i in range(restored.edition.stories.size()):
  if restored.selected.size()>=restored.page_slots():break
  restored.select_story(i);restored.add_current()
 restored.prior_choice.select(restored.prior_ids.find(f.prior));restored.current_choice.select(restored.current_ids.find(f.bad))
 await restored.publish_current()
 if not check(restored.run_state.openCorrections.size()==1 and int(restored.run_state.week)==int(f.runStart)+2,"Actual incorrect citation not carried forward"):return
 restored.correction_choice.select(1);restored.trim_for_correction()
 if not check(restored.page_slots()==int(restored.edition.slots)-1 and restored.page.correction_note.visible,"Correction doesn't consume a visible slot"):return
 for i in range(restored.page_slots()):
  restored.select_story(i);restored.add_current()
 await process_frame
 var serial_outside=preload("res://layout_check.gd").violations(restored,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(serial_outside.is_empty(),"Serial desk layout outside viewport: "+str(serial_outside)):return
 await restored.publish_current()
 if not check(restored.run_state.finished and not restored.run_state.reviewed and int(restored.run_state.totals.corrections)==1 and not restored.run_review.disabled,"Third edition or correction was not committed"):return
 var issued=restored.run_state.published.back()
 if not check(restored.page.folio.text.contains("WEEK "+str(int(issued.week))) and restored.page.folio.text.contains("ISSUED FRONT PAGE") and restored.page.story_count==issued.selected.size() and restored.page.lead.text==issued.selected[0].title and restored.page.correction_note.visible and restored.page.correction_note.text.contains(str(restored.run_state.published[1].link.priorHeadline)),"Final issued archived paper not retained"):return
 var issued_text=restored.page.correction_note.text
 await restored.review_run()
 if not check(restored.run_state.reviewed and int(restored.run_state.throughWeek)==int(f.runStart)+15 and restored.completed.has(restored.seed_key+"|run|"+str(int(f.runStart))),"Final hindsight or saved completion missing"):return
 if not check(restored.page.folio.text.contains("WEEK "+str(int(issued.week))) and restored.page.lead.text==issued.selected[0].title and restored.page.story_count==issued.selected.size() and restored.page.correction_note.text==issued_text and restored.publish.disabled,"Final hindsight blanked or changed issued paper"):return
 print("ISSUED PAGE PASS: actual final record, original selected stories/correction retained before and after review; no active draft.")
 await restored.toggle_run()
 if not check(restored.run_state.is_empty(),"Return to one-week archive failed"):return
 print("SERIAL PASS: actual consecutive editions, verified citation failure, real correction slot, retained publication history, delayed 13-week hindsight and persisted completion.")
 print("ARCHIVE PASS: exact public W-number search, actual alternate ID, hidden draft retained, immediate completed filter and fresh-scene persistence.")
 print("LAYOUT PASS: actual instantiated scene at 1280x800; scroll content excluded.")
 print("PASS: actual Godot newspaper layout, limited page slots, sealed future, real editorial scoring and saved progression.")
 quit(0)
