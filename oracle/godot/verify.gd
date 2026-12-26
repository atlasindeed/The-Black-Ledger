extends SceneTree
func _initialize():call_deferred("run")
func check(v:bool,msg:String):
 if not v:push_error(msg);quit(1);return false
 return true
func check_date_bounds(graph,viewport_size:Vector2)->bool:
 var labels=graph.date_labels_for_size(viewport_size)
 for i in range(labels.size()):
  if not Rect2(Vector2.ZERO,viewport_size).encloses(labels[i].rect):return false
  for j in range(i):
   if labels[i].rect.intersects(labels[j].rect):return false
 return labels.size()>=2
func run():
 var args=OS.get_cmdline_user_args();var path=""
 for i in range(args.size()-1):
  if args[i]=="--proof-file":path=args[i+1]
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 root.size=Vector2i(1280,800)
 var ui=load("res://oracle.tscn").instantiate();root.add_child(ui)
 for i in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.rounds.size()>0,"No actual forecast archive"):return
 if not check(not ui.next_round.disabled and ui.active.is_empty(),"First-round call to action missing or future leaked"):return
 await ui.open_next()
 if not check(ui.active.id==f.id and ui.graph.reveal==null and ui.commit.disabled,"Future available before complete commitment"):return
 if not check(int(ui.active.history[-1].week)==int(ui.active.week) and not ui.active.has("future"),"Unrevealed future leaked"):return
 for k in f.answers:
  var n={"rise":1,"fall":2,"same":3}[f.answers[k]]
  ui.selectors[k].select(n);ui.change(n,k)
 if not check(not ui.commit.disabled,"Complete forecast blocked"):return
 await ui.submit_forecast()
 if not check(int(ui.last_result.correct)==int(f.expected.correct) and int(ui.last_result.total)==int(f.expected.total),"Incorrect actual grade"):return
 for row in f.expected.results:
  if not check(ui.outcome_badges[row.key].text.contains(str(row.actual)),"Actual per-row feedback absent"):return
 for i in range(ui.metric.item_count):
  ui.inspect_metric(str(ui.metric.get_item_metadata(i)))
  var k=ui.metric.get_item_metadata(i)
  var actual=f.expected.results.filter(func(x):return x.key==k)[0]
  if not check(int(ui.graph.reveal.week)==int(f.expected.throughWeek) and ui.graph.reveal.value==actual.after,"Incorrect revealed observed point"):return
 var saved=ConfigFile.new()
 if not check(saved.load(ui.PROGRESS)==OK and saved.get_value("forecasts","completed",{}).has(ui.seed_key+"|"+str(f.id)),"Progress not persisted"):return
 await process_frame
 await process_frame
 var outside=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(outside.is_empty(),"Native layout outside target viewport: "+str(outside)):return
 var c=f.conviction
 await ui.select_round(1)
 if not check(ui.active.id==c.id and ui.graph.reveal==null and ui.last_result.is_empty() and not ui.conviction_mode.button_pressed,"New actual conviction round already revealed"):return
 ui.conviction_mode.button_pressed=true
 if not check(ui.conviction_rule.visible and ui.conviction_count.text.contains("12 / 12") and ui.confidence_boxes.size()==6 and ui.commit.disabled,"Optional conviction mode/rubric absent"):return
 for k in c.answers:
  var n={"rise":1,"fall":2,"same":3}[c.answers[k]]
  ui.selectors[k].select(n);ui.change(n,k)
 if not check(not ui.commit.disabled,"Valid balanced conviction blocked"):return
 ui.confidence_boxes[c.wrongKey].value=3
 if not check(ui.commit.disabled and ui.conviction_count.text.contains("13 / 12") and ui.graph.reveal==null,"Invalid evidence budget allowed or revealed future"):return
 ui.confidence_boxes[c.rightKey].value=1
 if not check(not ui.commit.disabled and ui.conviction_count.text.contains("12 / 12"),"Valid conviction budget blocked"):return
 await process_frame
 await process_frame
 var conviction_layout=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(conviction_layout.is_empty(),"Uncommitted conviction layout overflow: "+str(conviction_layout)):return
 if not check(check_date_bounds(ui.graph,Vector2(340,260)) and check_date_bounds(ui.graph,ui.graph.size),"Recorded endpoint label clipping at minimum or actual width"):return
 if not check(preload("res://trend_chart.gd").format_value(12.0)=="12" and preload("res://trend_chart.gd").format_value(12.25)=="12.25","Integer/fraction numeric formatting lost value"):return
 await ui.submit_forecast()
 if not check(ui.last_result==c.expectedHigh and int(ui.last_result.conviction.score)==0 and int(ui.last_result.conviction.penalty)==9 and ui.status.text.contains("Conviction score 0") and ui.result.get_parsed_text().contains("Calibration this round"),"Actual high-confidence error/calibration not graded or shown"):return
 for i in range(ui.metric.item_count):
  ui.metric.select(i);ui.redraw_chart()
  var k=ui.metric.get_item_metadata(i)
  var actual=c.expectedHigh.results.filter(func(x):return x.key==k)[0]
  if not check(ui.graph.reveal.value==actual.after,"Conviction chart did not reveal actual observation"):return
 ui.confidence_boxes[c.wrongKey].value=1
 if not check(ui.commit.disabled,"Under-spent conviction budget allowed"):return
 ui.confidence_boxes[c.rightKey].value=3
 if not check(not ui.commit.disabled,"Valid revised confidence allocation blocked"):return
 await ui.submit_forecast()
 if not check(ui.last_result==c.expectedLow and int(ui.last_result.conviction.score)==10 and int(ui.last_result.conviction.penalty)==1 and ui.status.text.contains("Conviction score 10"),"Actual revised calibration score incorrect"):return
 if not check(ui.conviction_progress.has(ui.seed_key+"|"+str(c.id)) and ui.rounds_list.get_item_text(1).contains("◆"),"Separate conviction progress absent"):return
 await process_frame
 await process_frame
 conviction_layout=preload("res://layout_check.gd").violations(ui,Rect2(Vector2.ZERO,Vector2(1280,800)))
 if not check(conviction_layout.is_empty(),"Graded conviction layout overflow: "+str(conviction_layout)):return
 if not check(check_date_bounds(ui.graph,Vector2(340,260)) and check_date_bounds(ui.graph,ui.graph.size),"Recorded/revealed endpoint labels overlap or clip at minimum or actual width"):return
 print("CHART LABEL PASS: actual dated samples and revealed endpoint measured at 340x260 and native layout; whole/fractional number formatting preserved.")
 ui.queue_free();await process_frame
 ui=load("res://oracle.tscn").instantiate();root.add_child(ui)
 for i in range(300):
  if ui.initialized:break
  await create_timer(.03).timeout
 if not check(ui.initialized and ui.conviction_progress.has(ui.seed_key+"|"+str(c.id)) and ui.rounds_list.get_item_text(1).contains("◆") and ui.active.is_empty() and ui.last_result.is_empty(),"Conviction progress restore fetched hidden outcome"):return
 await ui.open_next()
 if not check(int(ui.current_index)==2 and ui.last_result.is_empty() and ui.graph.reveal==null,"Next unsolved forecast did not skip the completed archives"):return
 var next_id=ui.active.id
 await ui.reset_round()
 if not check(ui.active.id==next_id and ui.answers.is_empty() and ui.commit.disabled and ui.graph.reveal==null,"Reset failed or leaked future"):return
 print("NAVIGATION PASS: first/next unsolved, direct chart selection, actual feedback badges, clean replay with no future.")
 print("CONVICTION PASS: exact complete evidence budget, actual high-confidence wrong penalty, revised conviction grade, sealed future, actual chart/calibration and separate persisted progress.")
 print("LAYOUT PASS: actual instantiated scene at 1280x800; scroll content excluded.")
 print("PASS: native recorded quarterly chart, six sealed forecasts, actual revealed observation and saved progress.")
 quit(0)
