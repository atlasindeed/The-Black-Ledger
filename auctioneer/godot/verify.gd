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
 var ui=load("res://auction.tscn").instantiate();root.add_child(ui)
 for i in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.lots.size()>0,"No genuine lots"):return
 if not check(ui.lots.size()>1 and ui.archive.items.item_count==ui.lots.size() and not ui.archive.busy,"Actual archive rows not shown/locked"):return
 var selected_index=ui.lots.size()-1
 var week="W"+str(int(ui.lots[selected_index].week))
 ui.archive.search.text=week;ui.archive.rebuild()
 var visible_index=-1
 for i in range(ui.archive.items.item_count):
  var source=int(ui.archive.items.get_item_metadata(i))
  if not check(int(ui.lots[source].week)==int(ui.lots[selected_index].week),"Week query matched wrong record"):return
  if source==selected_index:visible_index=i
 if not check(visible_index>=0,"Actual filtered record absent"):return
 ui.archive.items.select(visible_index);ui.archive.items.item_selected.emit(visible_index)
 for i in range(300):
  if not ui.busy:break
  await create_timer(.03).timeout
 if not check(str(ui.active.id)==str(ui.lots[selected_index].id) and ui.last_result.is_empty(),"Filtered row opened incorrect record or revealed outcome"):return
 ui.archive.search.text="";ui.archive.rebuild()
 await ui.select_lot(0)
 if not check(ui.active.id==f.id and ui.active.past.size()==4 and ui.chart.samples.size()==4 and ui.last_result.is_empty() and not ui.active.has("future"),"Invalid lot or future leaked"):return
 for i in range(ui.metric.item_count):
  ui.metric.select(i);ui.redraw_chart()
  if not check(ui.chart.samples.size()==4 and ui.chart.reveal==null,"History chart leak"):return
 ui.valuation.value=int(f.bid)+7
 ui.archive.search.text="nonexistent-archive-token";ui.archive.rebuild()
 if not check(ui.archive.items.item_count==0 and ui.archive.tally.text.contains("Active hidden") and int(ui.valuation.value)==int(f.bid)+7,"Filter lost actual appraisal draft"):return
 await ui.select_lot(0)
 if not check(int(ui.valuation.value)==int(f.bid)+7,"Reselect reset actual appraisal draft"):return
 ui.archive.search.text="";ui.archive.rebuild()
 await ui.submit_appraisal()
 if not check(ui.last_result==f.wrong,"Actual nonzero appraisal error incorrectly rejected"):return
 ui.valuation.value=int(f.bid)
 await ui.submit_appraisal()
 if not check(ui.last_result==f.expected,"Actual grade or future return incorrect"):return
 var cfg=ConfigFile.new()
 if not check(cfg.load(ui.PROGRESS)==OK and cfg.get_value("appraisal","completed",{}).has(ui.key()),"Appraisal progress not saved"):return
 ui.archive.filter_choice.select(2);ui.archive.rebuild()
 if not check(ui.archive.items.item_count==1 and ui.archive.items.get_item_text(0).begins_with("✓ ") and ui.archive.tally.text.contains("1 completed"),"Completed marker not immediate"):return
 ui.archive.filter_choice.select(1);ui.archive.rebuild()
 if not check(ui.archive.items.item_count==ui.lots.size()-1 and ui.archive.tally.text.contains("Active hidden"),"Completed row still in unresolved archive"):return
 ui.archive.filter_choice.select(2);ui.archive.rebuild()
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Native layout outside target viewport: "+str(outside)):return
 ui.queue_free();await process_frame
 var reopened=load("res://auction.tscn").instantiate();root.add_child(reopened)
 for i in range(300):
  if reopened.initialized:break
  await create_timer(.03).timeout
 reopened.archive.filter_choice.select(2);reopened.archive.rebuild()
 if not check(reopened.initialized and reopened.archive.items.item_count==1 and reopened.archive.items.get_item_text(0).begins_with("✓ ") and reopened.active.is_empty() and reopened.last_result.is_empty(),"Completion did not restore without fetching sealed outcome"):return
 # Same-date comparative desk; each recorded estimate must be committed.
 reopened.archive.filter_choice.select(0);reopened.archive.rebuild()
 var ix=-1
 for i in range(reopened.lots.size()):
  if int(reopened.lots[i].week)==int(f.week):ix=i;break
 if not check(ix>=0,"No actual comparative date"):return
 await reopened.select_lot(ix)
 if not check(not reopened.compare_button.disabled,"Comparative action unavailable"):return
 await reopened.toggle_comparison()
 if not check(reopened.compare.id==f.comparison and reopened.compare.lots.size()==3 and reopened.seal.disabled and reopened.compare_result.is_empty(),"Comparison missing or future exposed"):return
 for i in range(3):
  reopened.firm_choice.select(i);reopened.select_comparison_firm(i)
  if not check(reopened.active.id==f.estimates[i].id and not reopened.active.has("future") and reopened.chart.samples.size()==4,"Wrong or unsealed concurrent dossier"):return
  reopened.valuation.value=int(f.estimates[i].bid);reopened.record_estimate()
  if not check(reopened.seal.disabled==(i<2),"Incomplete group can be submitted"):return
 reopened.firm_choice.select(0);reopened.select_comparison_firm(0)
 if not check(int(reopened.valuation.value)==int(f.estimates[0].bid),"Changing dossiers lost recorded estimate"):return
 await process_frame;await process_frame
 var compare_outside=preload("res://layout_check.gd").violations(reopened,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(compare_outside.is_empty(),"Comparative desk outside viewport: "+str(compare_outside)):return
 for chart_size in [Vector2(340,260),reopened.chart.size]:
  var labels=reopened.chart.date_labels_for_size(chart_size)
  if not check(labels.size()==2 and Rect2(Vector2.ZERO,chart_size).encloses(labels[0].rect) and Rect2(Vector2.ZERO,chart_size).encloses(labels[1].rect) and not labels[0].rect.intersects(labels[1].rect),"Comparable chart endpoint label overflow"):return
 print("CHART LABEL PASS: actual firm dated endpoints inside minimum and native widths.")
 await reopened.submit_appraisal()
 if not check(reopened.compare_result==f.comparisonExpected and int(reopened.compare_result.correctPairs)==3 and int(reopened.compare_result.meanScore)==100,"Actual simultaneous appraisal incorrect"):return
 var compare_cfg=ConfigFile.new()
 if not check(compare_cfg.load(reopened.PROGRESS)==OK and compare_cfg.get_value("appraisal","completed",{}).has(reopened.seed_key+"|"+str(reopened.compare.id)),"Comparative completion not saved"):return
 await reopened.toggle_comparison()
 if not check(reopened.compare.is_empty() and not reopened.archive.busy and reopened.compare_button.text.contains("✓") and reopened.active.id==reopened.lots[ix].id,"Return to original archive or completion marker failed"):return
 print("COMPARISON PASS: actual same-date firm ledgers, retained separate estimates, strict completeness, sealed returns, rank and error, persisted result.")
 print("ARCHIVE PASS: exact week search, filtered source index, preserved draft, immediate completion and independent scene reopening without future disclosure.")
 print("LAYOUT PASS: actual instantiated scene at 1280x800; scroll content excluded.")
 print("PASS: native actual business appraisal, shared chart, sealed future and exact thirteen-week return.")
 quit(0)
