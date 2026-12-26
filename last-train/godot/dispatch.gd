extends Control
const Bar=preload("res://time_budget_bar.gd")
var base="http://127.0.0.1:8767"
var seed_key="default"
var cases:Array=[]
var active:Dictionary={}
var choices:Dictionary={}
var selectors:Dictionary={}
var bars:Dictionary={}
var rounds:ItemList
var route:Label
var capacity:Label
var draft_seats:Control
var draft_filter:OptionButton
var draft_visible:Label
var draft_rows:Dictionary={}
var draft_notes:Dictionary={}
var audit_filter:OptionButton
var audit_visible:Label
var audit_row_nodes:Dictionary={}
var panel:VBoxContainer
var assessed:Label
var submit:Button
var audit_button:Button
var audit_shade:ColorRect
var audit_sheet:PanelContainer
var audit_title:Label
var audit_summary:Label
var audit_submitted:Label
var audit_benchmark:Label
var audit_seats_submitted:Control
var audit_seats_benchmark:Control
var audit_rows:VBoxContainer
var audit_worker_bars:Dictionary={}
var audit_worker_labels:Dictionary={}
var requests:HTTPRequest
var initialized=false
var busy=false
var last_result:Dictionary={}
var completed:Dictionary={}
const PROGRESS="user://dispatch_progress.cfg"
func _ready():
 var args=OS.get_cmdline_user_args()
 for i in range(args.size()-1):
  if args[i]=="--port":base="http://127.0.0.1:"+str(int(args[i+1]))
  if args[i]=="--seed":seed_key=str(args[i+1])
 var cfg=ConfigFile.new()
 if cfg.load(PROGRESS)==OK:completed=cfg.get_value("rounds","completed",{})
 requests=HTTPRequest.new();requests.timeout=8;add_child(requests)
 build()
 reload_cases()
func label(t:String,n:int=16,col:Color=Color("#f1e8cf"))->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.add_theme_font_size_override("font_size",n);l.add_theme_color_override("font_color",col);return l
func theme_make()->Theme:
 return preload("res://ledger_theme.gd").build("transport",16)
func build():
 theme=theme_make()
 var bg=ColorRect.new();bg.color=Color("#282e28");bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);add_child(bg)
 var margin=MarginContainer.new();margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 for side in ["left","right","top","bottom"]:margin.add_theme_constant_override("margin_"+side,18)
 add_child(margin)
 var col=VBoxContainer.new();col.add_theme_constant_override("separation",10);margin.add_child(col)
 col.add_child(label("BLACKWATER  /  TRANSPORT DISPATCH OFFICE",13,Color("#d9b97a")))
 col.add_child(label("The Last Train",38))
 var split=HSplitContainer.new();split.split_offset=240;split.size_flags_vertical=Control.SIZE_EXPAND_FILL;col.add_child(split)
 var left=VBoxContainer.new();left.custom_minimum_size.x=215;split.add_child(left)
 left.add_child(label("Recorded dispatch days",21,Color("#d9b97a")))
 rounds=ItemList.new();rounds.size_flags_vertical=Control.SIZE_EXPAND_FILL;rounds.item_selected.connect(select_round);left.add_child(rounds)
 left.add_child(label("Each return journey uses two remaining boardings. One ticket pays both directions. This is a static day plan, not live vehicle control.",15))
 var right=VBoxContainer.new();right.add_theme_constant_override("separation",7);split.add_child(right)
 route=label("Choose a real constrained day",23);right.add_child(route)
 capacity=label("",17,Color("#d9b97a"));right.add_child(capacity)
 draft_seats=Bar.new();right.add_child(draft_seats)
 draft_seats.hide()
 var scope=HBoxContainer.new();right.add_child(scope);draft_filter=OptionButton.new();draft_filter.fit_to_longest_item=false;draft_filter.custom_minimum_size.x=265;draft_filter.item_selected.connect(func(_i):filter_draft());scope.add_child(draft_filter)
 draft_visible=label("Select a dispatch day",14,Color("#c7b99a"));draft_visible.size_flags_horizontal=Control.SIZE_EXPAND_FILL;scope.add_child(draft_visible)
 right.add_child(label("Weekly seats above: cream already used · copper draft · dark remaining. Worker bars: ordinary time · journey · unused. Quantities, not clock slots.",13,Color("#c7b99a")))
 right.add_child(HSeparator.new())
 var scroll=ScrollContainer.new();scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL;scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;right.add_child(scroll)
 panel=VBoxContainer.new();panel.size_flags_horizontal=Control.SIZE_EXPAND_FILL;panel.add_theme_constant_override("separation",7);scroll.add_child(panel)
 var commands=HBoxContainer.new();col.add_child(commands)
 submit=Button.new();submit.text="ASSESS DISPATCH";var brass=preload("res://ledger_theme.gd");submit.add_theme_stylebox_override("normal",brass.box(Color("#b99a5d"),Color("#f4d8a0")));submit.add_theme_stylebox_override("hover",brass.box(Color("#e2c68a"),Color("#f4d8a0")));submit.add_theme_color_override("font_color",Color("#2c241a"));submit.add_theme_color_override("font_hover_color",Color("#2c241a"));submit.disabled=true;submit.size_flags_horizontal=Control.SIZE_EXPAND_FILL;submit.pressed.connect(grade);commands.add_child(submit)
 audit_button=Button.new();audit_button.text="Review assessed dispatch";audit_button.disabled=true;audit_button.pressed.connect(show_audit);commands.add_child(audit_button)
 assessed=label("Preparing recorded dispatch windows…",16,Color("#e2c78d"));col.add_child(assessed)
 build_audit()
func key()->String:return seed_key+"|"+str(active.id)
func api(path:String,body=null):
 var method=HTTPClient.METHOD_GET if body==null else HTTPClient.METHOD_POST
 var headers=PackedStringArray([]) if body==null else PackedStringArray(["Content-Type: application/json"])
 if requests.request(base+"/api/"+path,headers,method,"" if body==null else JSON.stringify(body))!=OK:return {"error":"Archive unavailable"}
 var r=await requests.request_completed
 if r[0]!=HTTPRequest.RESULT_SUCCESS:return {"error":"Archive unavailable"}
 return JSON.parse_string(r[3].get_string_from_utf8())
func reload_cases():
 busy=true;var data=await api("rounds");busy=false
 if not data is Array:assessed.text="Archive unavailable.";return
 cases=data;rounds.clear()
 for x in cases:rounds.add_item(("✓ " if completed.has(seed_key+"|"+str(x.id)) else "")+"Day "+str(int(x.day))+" · "+str(int(x.seats))+" boardings")
 assessed.text="%d authentic constrained days"%cases.size();initialized=true
func select_round(i:int):
 if busy or i<0 or i>=cases.size():return
 busy=true;var x=await api("round?id="+str(cases[i].id).uri_encode());busy=false
 if not x is Dictionary or x.has("error"):assessed.text="No dispatch window.";return
 active=x;choices.clear();selectors.clear();bars.clear();draft_rows.clear();draft_notes.clear();last_result={}
 close_audit();audit_button.disabled=true
 for c in panel.get_children():panel.remove_child(c);c.queue_free()
 route.text=str(active.route)+" · Day "+str(int(active.day))+" · W"+str(int(active.week))
 rounds.select(i)
 draft_filter.clear();draft_filter.add_item("All workers");draft_filter.set_item_metadata(0,"all");draft_filter.add_item("Missed shifts in this draft");draft_filter.set_item_metadata(1,"miss")
 var origins:PackedStringArray=[]
 for p in active.people:
  if not origins.has(str(p.origin)):origins.append(str(p.origin))
 origins.sort()
 for origin in origins:draft_filter.add_item("From "+origin);draft_filter.set_item_metadata(draft_filter.item_count-1,"origin:"+origin)
 draft_filter.select(0);draft_seats.show()
 for p in active.people:
  var id=str(int(p.id));choices[id]="walk" if p.canWalk else "miss"
  var row=HBoxContainer.new();row.add_theme_constant_override("separation",10);panel.add_child(row)
  var who=VBoxContainer.new();who.size_flags_horizontal=Control.SIZE_EXPAND_FILL;who.size_flags_stretch_ratio=1.5;row.add_child(who)
  who.add_child(label(str(p.name),18));who.add_child(label("HOME "+str(p.origin)+"  →  WORK "+str(p.work),13,Color("#c5bea8")))
  var trip=VBoxContainer.new();trip.size_flags_horizontal=Control.SIZE_EXPAND_FILL;row.add_child(trip)
  trip.add_child(label("Walk %d min %s · Ride %d min %s"%[int(p.walkUnits)*15,"" if p.canWalk else "(no fit)",int(p.rideUnits)*15,"" if p.canRide else ("(fare)" if not p.get("fareAffordable",true) else "(no fit)")],13))
  var bar=Bar.new();bars[id]=bar;trip.add_child(bar)
  var note=label("",13,Color("#d9b97a"));trip.add_child(note);draft_notes[id]=note
  var choose=OptionButton.new();choose.custom_minimum_size.x=145;row.add_child(choose)
  for m in ["miss","walk","ride"]:choose.add_item({"miss":"Miss work","walk":"Walk","ride":"Ride omnibus"}[m]);choose.set_item_metadata(choose.item_count-1,m)
  choose.set_item_disabled(1,not p.canWalk);choose.set_item_disabled(2,not p.canRide);choose.select(1 if p.canWalk else 0)
  choose.item_selected.connect(change.bind(id));selectors[id]=choose
  var rule=HSeparator.new();panel.add_child(rule);draft_rows[id]=[row,rule]
 assessed.text="Coordinate the recorded workers and then assess.";redraw_budget()
func change(i:int,id:String):
 choices[id]=str(selectors[id].get_item_metadata(i));redraw_budget()
func redraw_budget():
 if active.is_empty():return
 var used=0;var shifts=0;var fares=0
 for p in active.people:
  var id=str(int(p.id));var m=choices[id]
  if m=="ride":used+=2;fares+=int(active.fare)
  if m!="miss":shifts+=1
  bars[id].set_budget(int(active.dayUnits),int(active.ordinaryUnits),int(p.rideUnits) if m=="ride" else int(p.walkUnits) if m=="walk" else 0,m!="miss")
  var minutes=(int(active.dayUnits)-int(active.ordinaryUnits)-(int(p.rideUnits) if m=="ride" else int(p.walkUnits)))*15
  draft_notes[id].text="No shift assigned" if m=="miss" else ("%d min free · %dd · %d boardings"%[minutes,int(active.fare) if m=="ride" else 0,2 if m=="ride" else 0])
  draft_notes[id].add_theme_color_override("font_color",Color("#dbad8c") if m=="miss" else Color("#d9b97a"))
 var remaining=int(active.seats)-used
 capacity.text="%d weekly boardings · %d used before · %d drafted · %d left (%d round trips) | %d/%d shifts · %dd fares"%[int(active.totalWeeklyBoardings),int(active.alreadyUsed),used,remaining,maxi(0,remaining/2),shifts,active.people.size(),fares]
 draft_seats.set_budget(int(active.totalWeeklyBoardings),int(active.alreadyUsed),used,true)
 capacity.add_theme_color_override("font_color",Color("#dbad8c") if remaining<0 else Color("#d9b97a"))
 submit.disabled=busy or used>int(active.seats)
 if used>int(active.seats):assessed.text="This plan exceeds remaining boardings. Reassign a journey."
 elif not busy:assessed.text="Draft feasible · assess to reveal comparison." if last_result.is_empty() else "Draft feasible · last assessed dispatch remains available."
 filter_draft()

func filter_draft():
 if active.is_empty() or draft_filter.selected<0:return
 var mode=str(draft_filter.get_item_metadata(draft_filter.selected));var shown=0
 for p in active.people:
  var id=str(int(p.id));var show=mode=="all" or (mode=="miss" and choices[id]=="miss") or mode=="origin:"+str(p.origin)
  for node in draft_rows[id]:node.visible=show
  if show:shown+=1
 draft_visible.text="%d / %d workers shown · all assignments retained"%[shown,active.people.size()]
func grade():
 if busy or submit.disabled:return
 busy=true;redraw_budget();var r=await api("grade",{"id":active.id,"choices":choices});busy=false;redraw_budget()
 if not r is Dictionary or r.has("error"):assessed.text=str(r.get("error","Assessment failed"));return
 last_result=r
 completed[key()]=true;var cfg=ConfigFile.new();cfg.set_value("rounds","completed",completed);cfg.save(PROGRESS)
 assessed.text=("%s · Your plan: %d shifts, %d minutes, %dd. Best feasible: %d shifts, %d minutes, %dd."%["Optimal" if r.optimal else "Assessed",int(r.result.worked),int(r.result.travelMinutes),int(r.result.fares),int(r.best.worked),int(r.best.travelMinutes),int(r.best.fares)])
 audit_button.disabled=not r.has("audit")
 show_audit()


# Post-assessment static allocation comparison. Both route bars and worker
# budget bars reuse the same quantity renderer; no clock departure is shown.
func build_audit():
 audit_shade=ColorRect.new();audit_shade.color=Color(0.03,0.06,0.05,0.82);add_child(audit_shade)
 audit_shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);audit_shade.hide()
 audit_sheet=PanelContainer.new();add_child(audit_sheet);audit_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 audit_sheet.offset_left=-572;audit_sheet.offset_right=572;audit_sheet.offset_top=-332;audit_sheet.offset_bottom=332
 var paper=StyleBoxFlat.new();paper.bg_color=Color("#29352d");paper.border_color=Color("#c5a66d");paper.set_border_width_all(2);paper.set_content_margin_all(18);audit_sheet.add_theme_stylebox_override("panel",paper)
 var col=VBoxContainer.new();col.add_theme_constant_override("separation",8);audit_sheet.add_child(col)
 audit_title=label("Assessed dispatch · comparative record",25,Color("#e2c78d"));col.add_child(audit_title)
 audit_summary=label("",16);col.add_child(audit_summary)
 col.add_child(label("Weekly boardings · cream already used · copper new allocation · dark remainder",13,Color("#c5bea8")))
 var pair=HBoxContainer.new();col.add_child(pair)
 var a=VBoxContainer.new();a.size_flags_horizontal=Control.SIZE_EXPAND_FILL;pair.add_child(a)
 audit_submitted=label("",15);a.add_child(audit_submitted);audit_seats_submitted=Bar.new();a.add_child(audit_seats_submitted)
 var b=VBoxContainer.new();b.size_flags_horizontal=Control.SIZE_EXPAND_FILL;pair.add_child(b)
 audit_benchmark=label("",15);b.add_child(audit_benchmark);audit_seats_benchmark=Bar.new();b.add_child(audit_seats_benchmark)
 var filter_row=HBoxContainer.new();col.add_child(filter_row)
 audit_filter=OptionButton.new();audit_filter.custom_minimum_size.x=245;filter_row.add_child(audit_filter)
 for opt in ["All recorded workers","Missed in last assessed plan","Changed assignments"] :audit_filter.add_item(opt)
 audit_filter.item_selected.connect(func(_i):filter_audit())
 audit_visible=label("",13,Color("#c5bea8"));audit_visible.autowrap_mode=TextServer.AUTOWRAP_OFF;audit_visible.size_flags_horizontal=Control.SIZE_EXPAND_FILL;filter_row.add_child(audit_visible)
 col.add_child(label("Journeys are actual daily quantities, not departure/arrival clock slots.",13,Color("#c5bea8")))
 var scroll=ScrollContainer.new();scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL;col.add_child(scroll)
 audit_rows=VBoxContainer.new();audit_rows.size_flags_horizontal=Control.SIZE_EXPAND_FILL;audit_rows.add_theme_constant_override("separation",8);scroll.add_child(audit_rows)
 var close=Button.new();close.text="Back to dispatch · revise the draft or assess again";close.pressed.connect(close_audit);col.add_child(close)
 audit_sheet.hide()

func close_audit():
 if is_instance_valid(audit_sheet):audit_sheet.hide();audit_shade.hide()

func audit_plan_summary(title:String,p:Dictionary)->String:
 return "%s · %d shifts · %d missed · %d min · %dd fares\n%d new boardings · %d remain · %d spare return trips · %d unpaired"%[title,int(p.worked),int(p.missed),int(p.travelMinutes),int(p.fares),int(p.boardings),int(p.remaining),int(p.spareReturnTrips),int(p.unpairedBoardings)]

func audit_journey(row:HBoxContainer,title:String,journey:Dictionary,day:Dictionary,worker_id:String,key:String):
 var col=VBoxContainer.new();col.size_flags_horizontal=Control.SIZE_EXPAND_FILL;col.custom_minimum_size.x=200;row.add_child(col)
 var mode={"walk":"Walk · shift completed","ride":"Ride · shift completed","miss":"Missed shift"}.get(str(journey.mode),"Unknown")
 var caption=label(title+" · "+str(mode),16,Color("#e2c78d") if journey.completes else Color("#dbad8c"));col.add_child(caption)
 var detail=label("%d min travel · %dd fare · %d boardings"%[int(journey.travelMinutes),int(journey.paid),int(journey.boardings)],13);col.add_child(detail)
 var bar=Bar.new();col.add_child(bar);bar.set_budget(int(day.dayUnits),int(day.ordinaryUnits),int(journey.travelUnits),journey.completes)
 var note=label("%d min remaining after ordinary commitments and travel"%int(journey.remainingMinutes) if journey.completes else str(journey.constraint),13,Color("#c5bea8"));col.add_child(note)
 audit_worker_bars[worker_id+"|"+key]=bar
 audit_worker_labels[worker_id+"|"+key]=caption

func show_audit():
 if not last_result.has("audit"):return
 var a:Dictionary=last_result.audit
 var d:Dictionary=a.route
 audit_title.text="Assessed dispatch · "+str(d.name)+" · Day "+str(int(d.day))
 audit_summary.text="%d weekly boardings · %d already used · %d available (%d complete return trips) · %dd return fare. Benchmark: %+d shifts, %+d travel min, %+dd fares; %d assignments differ."%[int(d.capacity),int(d.usedBefore),int(d.available),int(d.maxReturnTrips),int(d.fare),int(a.comparison.additionalShifts),int(a.comparison.travelMinutesDelta),int(a.comparison.faresDelta),int(a.comparison.differentAssignments)]
 audit_submitted.text=audit_plan_summary("Last assessed plan",a.submitted)
 audit_benchmark.text=audit_plan_summary("One best feasible plan",a.benchmark)
 audit_seats_submitted.set_budget(int(d.capacity),int(d.usedBefore),int(a.submitted.boardings),true)
 audit_seats_benchmark.set_budget(int(d.capacity),int(d.usedBefore),int(a.benchmark.boardings),true)
 audit_worker_bars.clear();audit_worker_labels.clear();audit_row_nodes.clear();audit_filter.select(0)
 for node in audit_rows.get_children():audit_rows.remove_child(node);node.queue_free()
 for w in a.workers:
  var row=HBoxContainer.new();row.add_theme_constant_override("separation",16);audit_rows.add_child(row)
  var who=VBoxContainer.new();who.custom_minimum_size.x=255;who.size_flags_horizontal=Control.SIZE_EXPAND_FILL;row.add_child(who)
  who.add_child(label(str(w.name),18));who.add_child(label(str(w.origin)+" → "+str(w.work),13,Color("#c5bea8")))
  var c:Dictionary=w.constraints
  var walking="fits" if c.walkFits else "exceeds day"
  var riding="fits" if c.rideTimeFits else "exceeds day"
  var fare="affordable" if c.fareAffordable==true else "not affordable" if c.fareAffordable==false else "not recorded"
  who.add_child(label("Walk %d min · %s\nRide %d min · %s · fare %s"%[int(c.walkMinutes),walking,int(c.rideMinutes),riding,fare],13))
  var id=str(int(w.id))
  audit_journey(row,"Your plan",w.submitted,d,id,"submitted")
  audit_journey(row,"Benchmark",w.benchmark,d,id,"benchmark")
  var rule=HSeparator.new();audit_rows.add_child(rule);audit_row_nodes[id]=[row,rule]
 filter_audit();audit_shade.show();audit_sheet.show()

func filter_audit():
 if not last_result.has("audit"):return
 var shown=0
 for w in last_result.audit.workers:
  var id=str(int(w.id));var show=audit_filter.selected==0 or (audit_filter.selected==1 and not w.submitted.completes) or (audit_filter.selected==2 and w.submitted.mode!=w.benchmark.mode)
  for node in audit_row_nodes[id]:node.visible=show
  if show:shown+=1
 audit_visible.text="%d / %d observed workers shown"%[shown,last_result.audit.workers.size()]
