extends Control
const Chart=preload("res://trend_chart.gd")
var base="http://127.0.0.1:8768"
var seed_key="default"
var rounds:Array=[]
var active:Dictionary={}
var answers:Dictionary={}
var selectors:Dictionary={}
var confidence:Dictionary={}
var confidence_boxes:Dictionary={}
var conviction_mode:CheckButton
var conviction_rule:Label
var conviction_count:Label
var conviction_progress:Dictionary={}
var metric:OptionButton
var graph:Control
var choices_panel:VBoxContainer
var rounds_list:ItemList
var status:Label
var commit:Button
var result:RichTextLabel
var requests:HTTPRequest
var busy=false
var initialized=false
var last_result:Dictionary={}
var progress:Dictionary={}
var next_round:Button
var retry_round:Button
var task_caption:Label
var outcome_badges:Dictionary={}
var chart_caption:Label
var current_index:int=-1
const PROGRESS="user://oracle_progress.cfg"
func _ready():
 var args=OS.get_cmdline_user_args()
 for i in range(args.size()-1):
  if args[i]=="--port":base="http://127.0.0.1:"+str(int(args[i+1]))
  if args[i]=="--seed":seed_key=str(args[i+1])
 var cfg=ConfigFile.new()
 if cfg.load(PROGRESS)==OK:
  progress=cfg.get_value("forecasts","completed",{})
  conviction_progress=cfg.get_value("forecasts","conviction_completed",{})
 requests=HTTPRequest.new();requests.timeout=8;add_child(requests)
 build();reload_rounds()
func label(t:String,n:int=17,col:Color=Color("#f0e2c5"))->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.add_theme_font_size_override("font_size",n);l.add_theme_color_override("font_color",col);return l
func build():
 theme=preload("res://ledger_theme.gd").build("statistics")
 var bg=ColorRect.new();bg.color=Color("#252c2b");bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);add_child(bg)
 var margin=MarginContainer.new();margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 for side in ["left","right","top","bottom"]:margin.add_theme_constant_override("margin_"+side,12 if side in ["top","bottom"] else 18)
 add_child(margin)
 var col=VBoxContainer.new();col.add_theme_constant_override("separation",5);margin.add_child(col)
 col.add_child(label("BLACKWATER  /  STATISTICAL OFFICE",13,Color("#d9b97a")))
 col.add_child(label("The Oracle of Blackwater",34))
 var split=HSplitContainer.new();split.split_offset=220;split.size_flags_vertical=Control.SIZE_EXPAND_FILL;col.add_child(split)
 var side=VBoxContainer.new();side.custom_minimum_size.x=200;split.add_child(side)
 side.add_child(label("01  /  Forecast rounds",20,Color("#d9b97a")))
 side.add_child(label("Choose a quarter. Read its past, then predict the next 13 weeks.",14))
 next_round=Button.new();next_round.text="Open first unsolved";next_round.disabled=true;next_round.pressed.connect(open_next);side.add_child(next_round)
 retry_round=Button.new();retry_round.text="Reset this forecast";retry_round.disabled=true;retry_round.pressed.connect(reset_round);side.add_child(retry_round)
 rounds_list=ItemList.new();rounds_list.size_flags_vertical=Control.SIZE_EXPAND_FILL;rounds_list.item_selected.connect(select_round);side.add_child(rounds_list)
 conviction_mode=CheckButton.new();conviction_mode.text="Conviction mode";conviction_mode.tooltip_text="Optional: allocate 12 evidence points. Correct +p, wrong −p².";conviction_mode.disabled=true;conviction_mode.toggled.connect(func(_v):refresh());side.add_child(conviction_mode)
 conviction_rule=label("",14,Color("#d9b97a"));conviction_rule.hide();side.add_child(conviction_rule)
 conviction_count=label("",15);conviction_count.hide();side.add_child(conviction_count)
 var panel=VBoxContainer.new();split.add_child(panel)
 task_caption=label("02  /  Read the city’s past · open any quarter to begin",19,Color("#d9b97a"));panel.add_child(task_caption)
 metric=OptionButton.new();metric.item_selected.connect(func(_i):redraw_chart());panel.add_child(metric)
 graph=Chart.new();graph.size_flags_vertical=Control.SIZE_EXPAND_FILL;panel.add_child(graph)
 chart_caption=label("Only the dated observations already available to you appear here.",14,Color("#d9b97a"));panel.add_child(chart_caption)
 choices_panel=VBoxContainer.new();choices_panel.add_theme_constant_override("separation",2);panel.add_child(choices_panel)
 commit=Button.new();commit.text="SEAL QUARTERLY FORECAST";commit.disabled=true;commit.pressed.connect(submit_forecast);col.add_child(commit)
 status=label("Opening the statistical archive…",16,Color("#d9b97a"));col.add_child(status)
 result=RichTextLabel.new();result.custom_minimum_size.y=64;col.add_child(result)
func api(path:String,body=null):
 var method=HTTPClient.METHOD_GET if body==null else HTTPClient.METHOD_POST
 var headers=PackedStringArray([]) if body==null else PackedStringArray(["Content-Type: application/json"])
 if requests.request(base+"/api/"+path,headers,method,"" if body==null else JSON.stringify(body))!=OK:return {"error":"Archive unavailable"}
 var r=await requests.request_completed
 if r[0]!=HTTPRequest.RESULT_SUCCESS:return {"error":"Archive unavailable"}
 return JSON.parse_string(r[3].get_string_from_utf8())
func reload_rounds():
 busy=true;var r=await api("rounds");busy=false
 if not r is Array:status.text="Archive unavailable.";return
 rounds=r;rounds_list.clear()
 for x in rounds:rounds_list.add_item(round_caption(x))
 status.text="%d recorded rounds · Choose an unsolved quarter to begin."%rounds.size();initialized=true;update_navigation()
func select_round(i:int):
 if busy or i<0 or i>=rounds.size():return
 busy=true;var r=await api("round?id="+str(rounds[i].id).uri_encode());busy=false
 if not r is Dictionary or r.has("error"):status.text="Forecast unavailable.";return
 active=r;current_index=i;rounds_list.select(i);answers.clear();selectors.clear();confidence.clear();confidence_boxes.clear();outcome_badges.clear();last_result={};metric.clear();result.clear()
 task_caption.text="02  /  Read W%d → forecast W%d  ·  03  /  Choose rise, fall, or same"%[int(r.week),int(r.throughWeek)]
 result.add_text("Choose each direction; the result remains sealed until all six forecasts are submitted. Select a metric name to inspect its chart.")
 conviction_mode.set_pressed_no_signal(false)
 for c in choices_panel.get_children():choices_panel.remove_child(c);c.queue_free()
 for q in active.questions:
  metric.add_item(str(q.label));metric.set_item_metadata(metric.item_count-1,q.key)
  var row=HBoxContainer.new();choices_panel.add_child(row)
  var inspect=Button.new();inspect.text=str(q.label);inspect.alignment=HORIZONTAL_ALIGNMENT_LEFT;inspect.size_flags_horizontal=Control.SIZE_EXPAND_FILL;inspect.clip_text=true;inspect.tooltip_text="Inspect the actual historical series";inspect.pressed.connect(inspect_metric.bind(str(q.key)));row.add_child(inspect)
  var l=label(Chart.format_value(q.current),15);l.custom_minimum_size.x=88;l.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT;row.add_child(l)
  var b=OptionButton.new();b.custom_minimum_size.x=130;row.add_child(b);b.add_item("Choose…")
  for opt in ["rise","fall","same"]:b.add_item(opt.capitalize());b.set_item_metadata(b.item_count-1,opt)
  selectors[q.key]=b;b.item_selected.connect(change.bind(str(q.key)))
  var cv=SpinBox.new();cv.min_value=int(active.conviction.min);cv.max_value=int(active.conviction.max);cv.step=1
  cv.value=int(active.conviction.budget)/active.questions.size();cv.custom_minimum_size.x=82
  confidence[q.key]=int(cv.value);confidence_boxes[q.key]=cv;row.add_child(cv);cv.hide()
  cv.value_changed.connect(change_confidence.bind(str(q.key)))
  var badge=label("—",14,Color("#b8b4a2"));badge.custom_minimum_size.x=80;badge.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;row.add_child(badge);outcome_badges[q.key]=badge
 metric.select(0);redraw_chart();refresh()
func update_navigation():
 if not is_instance_valid(next_round):return
 next_round.disabled=busy or rounds.is_empty()
 retry_round.disabled=busy or current_index<0
 next_round.text="Open first unsolved" if current_index<0 else "Open next unsolved"
func open_next():
 if busy:return
 for offset in range(1,rounds.size()+1):
  var i=(current_index+offset)%rounds.size()
  if not progress.has(seed_key+"|"+str(rounds[i].id)) or (conviction_mode.button_pressed and not conviction_progress.has(seed_key+"|"+str(rounds[i].id))):
   await select_round(i);return
 status.text="All ordinary forecasts completed. Select an archived quarter to replay."
func reset_round():
 if current_index>=0 and not busy:await select_round(current_index)
func inspect_metric(k:String):
 for i in range(metric.item_count):
  if str(metric.get_item_metadata(i))==k:
   metric.select(i);redraw_chart();return
func change(i:int,k:String):
 if i<=0:answers.erase(k)
 else:answers[k]=selectors[k].get_item_metadata(i)
 refresh()
func round_caption(x:Dictionary)->String:
 var key=seed_key+"|"+str(x.id)
 return ("✓ " if progress.has(key) else "")+("◆ " if conviction_progress.has(key) else "")+"Week "+str(int(x.week))+" → "+str(int(x.throughWeek))

func change_confidence(value:float,k:String):
 confidence[k]=int(value);refresh()

func refresh():
 update_navigation()
 var conviction=conviction_mode.button_pressed and not active.is_empty()
 var used=0
 for value in confidence.values():used+=int(value)
 conviction_mode.disabled=busy or active.is_empty() or not last_result.is_empty()
 conviction_rule.visible=conviction
 conviction_count.visible=conviction
 for box in confidence_boxes.values():
  box.visible=conviction;box.editable=not busy
 if conviction:
  conviction_rule.text=str(active.conviction.description)
  conviction_count.text="%d / %d evidence points committed"%[used,int(active.conviction.budget)]
  conviction_count.add_theme_color_override("font_color",Color("#d9b97a") if used==int(active.conviction.budget) else Color("#f2ad8e"))
 commit.disabled=busy or active.is_empty() or answers.size()!=active.questions.size() or (conviction and used!=int(active.conviction.budget))
 commit.text="SEAL CONVICTION FORECAST" if conviction else "SEAL QUARTERLY FORECAST"
 if not active.is_empty() and not busy:
  status.text="%d / %d forecasts selected"%[answers.size(),active.questions.size()]
  if conviction:status.text+=" · "+str(used)+" / "+str(int(active.conviction.budget))+" evidence points"

func redraw_chart():
 if active.is_empty() or metric.selected<0:return
 var k=str(metric.get_item_metadata(metric.selected));var revealed:Variant=null
 if not last_result.is_empty():
  for x in last_result.results:
   if x.key==k:revealed={"week":last_result.throughWeek,"value":x.after}
 graph.set_series(active.history,k,metric.get_item_text(metric.selected),revealed)
 chart_caption.text="Recorded W%d–W%d · current %s · W%d still sealed"%[int(active.history[0].week),int(active.week),Chart.format_value(active.history[-1][k]),int(active.throughWeek)] if revealed==null else "Recorded W%d–W%d · observed W%d = %s (dashed link)"%[int(active.history[0].week),int(active.week),int(revealed.week),Chart.format_value(revealed.value)]
func submit_forecast():
 if busy or commit.disabled:return
 var conviction=conviction_mode.button_pressed
 var body={"id":active.id,"answers":answers}
 if conviction:body["confidence"]=confidence
 busy=true;refresh();var x=await api("conviction" if conviction else "forecast",body);busy=false;refresh()
 if not x is Dictionary or x.has("error"):status.text="Forecast rejected.";return
 last_result=x;redraw_chart();refresh();progress[seed_key+"|"+str(active.id)]=true
 if conviction:conviction_progress[seed_key+"|"+str(active.id)]=true
 var cfg=ConfigFile.new();cfg.set_value("forecasts","completed",progress);cfg.set_value("forecasts","conviction_completed",conviction_progress);cfg.save(PROGRESS)
 for i in range(rounds.size()):
  if str(rounds[i].id)==str(active.id):rounds_list.set_item_text(i,round_caption(rounds[i]));break
 status.text="%d / %d correct · actual week %d"%[int(x.correct),int(x.total),int(x.throughWeek)]
 result.clear()
 if conviction:
  var v:Dictionary=x.conviction
  status.text+=" · Conviction score %d / %d maximum"%[int(v.score),int(v.maximum)]
  result.add_text("%d correct evidence points · %d incorrect points · %d penalty · score %d\n"%[int(v.correctPoints),int(v.wrongPoints),int(v.penalty),int(v.score)])
  var levels:Array[String]=[]
  for level in v.levels:levels.append("%d-point forecasts: %d/%d correct"%[int(level.points),int(level.correct),int(level.count)])
  result.add_text("Calibration this round · "+" · ".join(levels)+"\n")
 for r in x.results:
  var badge:Label=outcome_badges[r.key];badge.text="✓ "+str(r.actual) if r.correct else "× "+str(r.actual);badge.add_theme_color_override("font_color",Color("#b8d9a6") if r.correct else Color("#e8a69c"))
  result.add_text(str(r.label)+": "+Chart.format_value(r.before)+" → "+Chart.format_value(r.after)+" · your "+str(r.forecast)+" / actual "+str(r.actual)+(" · %d points, %+d score"%[int(r.points),int(r.convictionScore)] if conviction else "")+"\n")
