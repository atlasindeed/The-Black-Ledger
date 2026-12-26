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
 var ui=load("res://review.tscn").instantiate();root.add_child(ui)
 for i in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.rounds.size()>0,"No actual relief archive"):return
 if not check(ui.rounds.size()>1 and ui.archive.items.item_count==ui.rounds.size() and not ui.archive.busy,"Actual archive rows not shown/locked"):return
 var selected_index=ui.rounds.size()-1
 var week="W"+str(int(ui.rounds[selected_index].week))
 ui.archive.search.text=week;ui.archive.rebuild()
 var visible_index=-1
 for i in range(ui.archive.items.item_count):
  var source=int(ui.archive.items.get_item_metadata(i))
  if not check(int(ui.rounds[source].week)==int(ui.rounds[selected_index].week),"Week query matched wrong record"):return
  if source==selected_index:visible_index=i
 if not check(visible_index>=0,"Actual filtered record absent"):return
 ui.archive.items.select(visible_index);ui.archive.items.item_selected.emit(visible_index)
 for i in range(300):
  if not ui.busy:break
  await create_timer(.03).timeout
 if not check(str(ui.active.id)==str(ui.rounds[selected_index].id) and ui.last_result.is_empty(),"Filtered row opened incorrect record or revealed outcome"):return
 ui.archive.search.text="";ui.archive.rebuild()
 await ui.select_round(0)
 if not check(ui.active.id==f.id and ui.last_result.is_empty(),"Wrong actual or prematurely revealed round"):return
 for i in range(ui.active.households.size()):
  ui.claim_list.select(i);ui.select_claim(i);ui.award.value=int(ui.active.households[i].max)
 if not check(ui.seal.disabled,"Overspent appropriation not blocked"):return
 for i in range(ui.active.households.size()):
  ui.claim_list.select(i);ui.select_claim(i);ui.award.value=0
 for a in f.allocations:
  for i in range(ui.active.households.size()):
   if int(ui.active.households[i].recipient)==int(a.recipient):
    ui.claim_list.select(i);ui.select_claim(i);ui.award.value=int(a.amount)
 if not check(not ui.seal.disabled,"Actual lawful funded allocation blocked"):return
 var draft=ui.amounts.duplicate(true)
 ui.archive.search.text="nonexistent-archive-token";ui.archive.rebuild()
 if not check(ui.archive.items.item_count==0 and ui.archive.tally.text.contains("Active hidden") and ui.amounts==draft,"Filter lost actual allocation draft"):return
 await ui.select_round(0)
 if not check(ui.amounts==draft,"Reselect reset actual allocation draft"):return
 ui.archive.search.text="";ui.archive.rebuild()
 await ui.submit_review()
 if not check(int(ui.last_result.spent)==int(f.expected.spent) and int(ui.last_result.unused)==int(f.expected.unused),"Actual appropriation incorrect"):return
 if not check(ui.last_result.history==f.expected.history and ui.last_result.grants==f.expected.grants,"Actual future comparison mismatch"):return
 if not check(ui.completed.has(ui.key()),"Review not marked complete"):return
 var cfg=ConfigFile.new()
 if not check(cfg.load(ui.PROGRESS)==OK and cfg.get_value("review","completed",{}).has(ui.key()),"Actual review progress not saved"):return
 ui.archive.filter_choice.select(2);ui.archive.rebuild()
 if not check(ui.archive.items.item_count==1 and ui.archive.items.get_item_text(0).begins_with("✓ ") and ui.archive.tally.text.contains("1 completed"),"Completed marker not immediate"):return
 ui.archive.filter_choice.select(1);ui.archive.rebuild()
 if not check(ui.archive.items.item_count==ui.rounds.size()-1 and ui.archive.tally.text.contains("Active hidden"),"Completed row still in unresolved archive"):return
 ui.archive.filter_choice.select(2);ui.archive.rebuild()
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Native layout outside target viewport: "+str(outside)):return
 ui.queue_free();await process_frame
 var reopened=load("res://review.tscn").instantiate();root.add_child(reopened)
 for i in range(300):
  if reopened.initialized:break
  await create_timer(.03).timeout
 reopened.archive.filter_choice.select(2);reopened.archive.rebuild()
 if not check(reopened.initialized and reopened.archive.items.item_count==1 and reopened.archive.items.get_item_text(0).begins_with("✓ ") and reopened.active.is_empty() and reopened.last_result.is_empty(),"Completion did not restore without fetching sealed outcome"):return
 await reopened.select_round(0)
 if not check(not reopened.admin_start.disabled and reopened.administration.is_empty(),"Continuous administration unavailable on actual archive review"):return
 await reopened.begin_admin()
 var start=reopened.administration.duplicate(true);start.erase("session")
 if not check(start==f.administration.start and reopened.archive.busy and reopened.admin_banner.visible and reopened.last_admin_result.is_empty(),"Actual administration did not begin from sealed source review"):return
 for period in f.administration.periods:
  var old_period=int(reopened.administration.period)
  var current=reopened.administration.review
  if not check(reopened.active==current and reopened.chart.envelope==int(current.budget),"Current real intervention docket or funded envelope not shown"):return
  for a in period.allocations:
   for i in range(reopened.active.households.size()):
    if int(reopened.active.households[i].recipient)==int(a.recipient):
     reopened.claim_list.select(i);reopened.select_claim(i);reopened.award.value=int(a.amount)
  if not check(not reopened.seal.disabled,"Actual funded continuing award blocked"):return
  await process_frame
  await process_frame
  var admin_layout=preload("res://layout_check.gd").violations(reopened,Rect2(Vector2.ZERO,Vector2(1280,800)))
  if not check(admin_layout.is_empty(),"Continuing review layout overflow: "+str(admin_layout)):return
  await reopened.submit_review()
  var actual=reopened.administration.duplicate(true);actual.erase("session")
  if not check(actual==period.expected and reopened.last_admin_result==period.expected.periods.back(),"Actual continuous review outcome or new docket diverged"):return
  if not check(reopened.outcomes.get_parsed_text().contains("REVIEW "+str(old_period)) and reopened.admin_banner.text.contains(str(int(period.expected.treasury))+"d"),"Committed choices/treasury not presented"):return
  if not check(actual.periods.size()==old_period,"Previous decisions lost or duplicate period advanced"):return
 if not check(reopened.administration.finished and reopened.active.is_empty() and reopened.seal.disabled and reopened.administration_progress.has(reopened.seed_key+"|"+str(f.id)) and reopened.outcomes.get_parsed_text().contains("REVIEW 1") and reopened.outcomes.get_parsed_text().contains("REVIEW 3"),"Three genuine reviews not completed or earlier outcomes lost"):return
 var total_budget=0;var total_paid=0
 for p in reopened.administration.periods:total_budget+=int(p.budget);total_paid+=int(p.spent)
 if not check(reopened.dossier.title_label.text.contains("Completed administration") and reopened.claim_summary.text.contains("Administration complete") and reopened.award_summary.text.contains(str(total_paid)+"d") and reopened.chart.final_paid and reopened.chart.envelope==total_budget,"Final actual outcome docket or paid totals absent"):return
 print("COMPLETED DOCKET PASS: actual finalized review summaries and cumulative paid amounts in main dossier.")
 await process_frame
 await process_frame
 var finished_layout=preload("res://layout_check.gd").violations(reopened,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(finished_layout.is_empty(),"Completed administration layout overflow: "+str(finished_layout)):return
 await reopened.exit_admin()
 if not check(reopened.administration.is_empty() and not reopened.archive.busy and reopened.active.id==f.id and reopened.admin_start.text.contains("completed"),"Could not resume one-shot archive after administration"):return
 reopened.queue_free();await process_frame
 reopened=load("res://review.tscn").instantiate();root.add_child(reopened)
 for i in range(300):
  if reopened.initialized:break
  await create_timer(.03).timeout
 if not check(reopened.initialized and reopened.administration_progress.has(reopened.seed_key+"|"+str(f.id)) and reopened.administration.is_empty() and reopened.last_admin_result.is_empty(),"Administration completion did not restore or fetched sealed outcome"):return
 print("ADMINISTRATION PASS: one actual choice state through three funded reviews/six weeks, continuing no-extra-award baseline, real next applicants/envelopes, committed awards and treasury, prior outcomes retained, completion restored and one-shot archive available.")
 print("ARCHIVE PASS: exact week search, filtered source index, preserved draft, immediate completion and independent scene reopening without future disclosure.")
 print("LAYOUT PASS: actual instantiated scene at 1280x800; scroll content excluded.")
 print("PASS: native funded relief, actual dossier, overspend rejection and exact two-week counterfactual.")
 quit(0)
