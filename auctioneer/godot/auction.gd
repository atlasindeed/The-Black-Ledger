extends Control
const Chart=preload("res://trend_chart.gd")
const ArchiveBrowser=preload("res://case_browser.gd")
var base="http://127.0.0.1:8770"
var seed_key="default"
var lots:Array=[]
var active:Dictionary={}
var last_result:Dictionary={}
var progress:Dictionary={}
var requests:HTTPRequest
var archive:VBoxContainer
var dossier:Control
var chart:Control
var metric:OptionButton
var valuation:SpinBox
var seal:Button
var status:Label
var result:RichTextLabel
var busy=false
var initialized=false
var group_weeks:Dictionary={}
var compare:Dictionary={}
var compare_result:Dictionary={}
var estimates:Dictionary={}
var compare_button:Button
var compare_strip:VBoxContainer
var firm_choice:OptionButton
var comparison_table:GridContainer
var compare_heading:Label
var sealed_table:GridContainer
var sealed_panel:PanelContainer
var record_bid:Button
var single_before:Dictionary={}
var single_bid_before:int=0
var single_result_before:Dictionary={}
var single_text_before:String=""
const PROGRESS="user://auctioneer_progress.cfg"
func _ready():
 var args=OS.get_cmdline_user_args()
 for i in range(args.size()-1):
  if args[i]=="--port":base="http://127.0.0.1:"+str(int(args[i+1]))
  if args[i]=="--seed":seed_key=str(args[i+1])
 var cfg=ConfigFile.new()
 if cfg.load(PROGRESS)==OK:progress=cfg.get_value("appraisal","completed",{})
 requests=HTTPRequest.new();requests.timeout=10;add_child(requests)
 build();reload_lots()
func label(t:String,n:int=17,col:Color=Color("#f0e2c5"))->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.add_theme_font_size_override("font_size",n);l.add_theme_color_override("font_color",col);return l
func build():
 theme=preload("res://ledger_theme.gd").build("commerce")
 var bg=ColorRect.new();bg.color=Color("#3a3029");bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);add_child(bg)
 var margin=MarginContainer.new();margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 for m in ["left","right","top","bottom"]:margin.add_theme_constant_override("margin_"+m,18)
 add_child(margin)
 var col=VBoxContainer.new();col.add_theme_constant_override("separation",10);margin.add_child(col)
 col.add_child(label("BLACKWATER  /  COMMERCIAL APPRAISAL",13,Color("#d9b97a")))
 col.add_child(label("The Auctioneer",38))
 var split=HSplitContainer.new();split.split_offset=240;split.size_flags_vertical=Control.SIZE_EXPAND_FILL;col.add_child(split)
 var left=VBoxContainer.new();left.custom_minimum_size.x=225;split.add_child(left)
 left.add_child(label("Recorded lots",21,Color("#d9b97a")))
 archive=ArchiveBrowser.new();left.add_child(archive);archive.setup("Search firm or W43");archive.entry_selected.connect(select_lot)
 compare_button=Button.new();compare_button.text="Compare firms this week";compare_button.pressed.connect(toggle_comparison);compare_button.disabled=true;left.add_child(compare_button)
 var right=VBoxContainer.new();split.add_child(right)
 compare_strip=VBoxContainer.new();right.add_child(compare_strip)
 compare_heading=label("",15,Color("#e7c795"));compare_strip.add_child(compare_heading)
 comparison_table=GridContainer.new();comparison_table.columns=4;comparison_table.add_theme_constant_override("h_separation",12);comparison_table.add_theme_constant_override("v_separation",2);compare_strip.add_child(comparison_table)
 firm_choice=OptionButton.new();firm_choice.fit_to_longest_item=false;firm_choice.clip_text=true;firm_choice.item_selected.connect(select_comparison_firm);compare_strip.add_child(firm_choice)
 compare_strip.hide()
 var detail=HSplitContainer.new();detail.size_flags_vertical=Control.SIZE_EXPAND_FILL;right.add_child(detail)
 dossier=preload("res://evidence_paper.gd").new();dossier.custom_minimum_size=Vector2(290,215);detail.add_child(dossier);dossier.setup()
 var historical=VBoxContainer.new();detail.add_child(historical)
 metric=OptionButton.new();for_label(metric,"Cash on hand","cash");for_label(metric,"Recorded receipts","receipts");for_label(metric,"Recorded expenses","expenses");for_label(metric,"Owner distributions","distribution")
 metric.item_selected.connect(func(_i):redraw_chart());historical.add_child(metric)
 chart=Chart.new();chart.size_flags_vertical=Control.SIZE_EXPAND_FILL;historical.add_child(chart);chart.custom_minimum_size=Vector2(340,205)
 sealed_panel=PanelContainer.new();sealed_panel.add_theme_stylebox_override("panel",preload("res://ledger_theme.gd").box(Color("#f4e6c7"),Color("#b59965"),Vector2(10,6)));right.add_child(sealed_panel);sealed_panel.hide()
 sealed_table=GridContainer.new();sealed_table.columns=5;sealed_table.add_theme_constant_override("h_separation",8);sealed_panel.add_child(sealed_table)
 var ask=HBoxContainer.new();right.add_child(ask);var bid_label=label("Estimate next thirteen weeks' whole-firm distributions (d):");bid_label.size_flags_horizontal=Control.SIZE_EXPAND_FILL;ask.add_child(bid_label)
 valuation=SpinBox.new();valuation.min_value=0;valuation.max_value=10000000;valuation.step=1;valuation.custom_minimum_size.x=150;ask.add_child(valuation)
 record_bid=Button.new();record_bid.text="Record estimate";record_bid.pressed.connect(record_estimate);ask.add_child(record_bid);record_bid.hide()
 seal=Button.new();seal.text="SEAL APPRAISAL";seal.disabled=true;seal.pressed.connect(submit_appraisal);right.add_child(seal)
 result=RichTextLabel.new();result.custom_minimum_size.y=170;right.add_child(result)
 status=label("Opening the actual firm register…",16,Color("#d9b97a"));col.add_child(status)
func for_label(b:OptionButton,t:String,k:String):
 b.add_item(t);b.set_item_metadata(b.item_count-1,k)
func api(path:String,body=null):
 var m=HTTPClient.METHOD_GET if body==null else HTTPClient.METHOD_POST
 var h=PackedStringArray([]) if body==null else PackedStringArray(["Content-Type: application/json"])
 if requests.request(base+"/api/"+path,h,m,"" if body==null else JSON.stringify(body))!=OK:return {"error":"Register unavailable"}
 var r=await requests.request_completed
 if r[0]!=HTTPRequest.RESULT_SUCCESS:return {"error":"Register unavailable"}
 return JSON.parse_string(r[3].get_string_from_utf8())
func key()->String:return seed_key+"|"+str(active.get("id",""))
func reload_lots():
 busy=true;archive.set_busy(true);var r=await api("lots");busy=false;archive.set_busy(false)
 if not r is Array:status.text="Register unavailable.";return
 lots=r;var rows:Array=[]
 busy=true;archive.set_busy(true);var groups=await api("comparisons");busy=false;archive.set_busy(false)
 if groups is Array:
  for g in groups:group_weeks[int(g.week)]=g.id
 for x in lots:rows.append({"id":str(x.id),"label":str(x.name)+" · W"+str(int(x.week)),"completed":progress.has(seed_key+"|"+str(x.id))})
 archive.set_entries(rows)
 status.text="%d authentic appraisal lots"%lots.size();initialized=true
func sum_map(d:Dictionary)->int:
 var n=0
 for v in d.values():n+=int(v)
 return n
func select_lot(i:int):
 if busy or not compare.is_empty() or i<0 or i>=lots.size():return
 if str(active.get("id",""))==str(lots[i].id):return
 busy=true;archive.set_busy(true);seal.disabled=true;var r=await api("lot?id="+str(lots[i].id).uri_encode());busy=false;archive.set_busy(false)
 if not r is Dictionary or r.has("error"):status.text="Lot unavailable.";seal.disabled=active.is_empty();return
 active=r;archive.set_active(str(active.id));last_result={};valuation.value=0;result.clear()
 display_dossier(r)
 compare_button.disabled=not group_weeks.has(int(r.week))
 update_comparison_button()
 status.text="Actual record through week "+str(int(r.week));seal.disabled=false
func display_dossier(r:Dictionary):
 var doc=r.document.duplicate(true)
 for p in r.staff:doc.rows.append(["Named employee",str(p.name)+" · "+str(p.role)])
 dossier.show_document(doc)
 metric.select(0);redraw_chart()
func redraw_chart():
 if active.is_empty() or metric.selected<0:return
 var history:Array=[]
 for p in active.past:
  history.append({"week":p.week,"cash":p.cash,"receipts":sum_map(p.received),"expenses":sum_map(p.spent),"distribution":int(p.spent.get("dividend",0))})
 chart.set_series(history,str(metric.get_item_metadata(metric.selected)),metric.get_item_text(metric.selected))
func submit_appraisal():
 if busy or seal.disabled:return
 if not compare.is_empty():
  await submit_comparison();return
 busy=true;archive.set_busy(true);seal.disabled=true;var r=await api("appraise",{"id":active.id,"bid":int(valuation.value)});busy=false;archive.set_busy(false);seal.disabled=false
 if not r is Dictionary or not r.has("score"):status.text="Appraisal rejected.";return
 last_result=r;result.clear();result.add_text("Estimate: %dd   Actual: %dd   Score: %d/100\n"%[int(r.bid),int(r.realized),int(r.score)])
 result.add_text("%d closed weeks · actual future distributions\n"%int(r.closedWeeks))
 for x in r.future:result.add_text("W%d · %dd%s   "%[int(x.week),int(x.distribution)," (closed)" if not x.open else ""])
 progress[key()]=true;var cfg=ConfigFile.new();cfg.set_value("appraisal","completed",progress);cfg.save(PROGRESS)
 archive.mark_completed(str(active.id))
 status.text="Actual thirteen-week return revealed. This is not a property-sale price."

func update_comparison_button():
 compare_button.text="Compare firms this week"
 if not active.is_empty() and group_weeks.has(int(active.week)) and progress.has(seed_key+"|"+str(group_weeks[int(active.week)])):compare_button.text+=" ✓"
func toggle_comparison():
 if busy:return
 if not compare.is_empty():
  compare={};compare_result={};estimates.clear();compare_strip.hide();sealed_panel.hide();record_bid.hide();valuation.editable=true;archive.set_busy(false);active=single_before;last_result=single_result_before;valuation.value=single_bid_before;result.custom_minimum_size.y=170;result.clear();result.add_text(single_text_before);seal.text="SEAL APPRAISAL";seal.disabled=active.is_empty();archive.set_active(str(active.get("id","")));display_dossier(active);update_comparison_button();compare_button.disabled=not group_weeks.has(int(active.week));status.text="Returned to original appraisal.";return
 if active.is_empty() or not group_weeks.has(int(active.week)):return
 busy=true;archive.set_busy(true);compare_button.disabled=true;seal.disabled=true
 var x=await api("comparison?id="+str(group_weeks[int(active.week)]).uri_encode())
 busy=false;compare_button.disabled=false
 if not x is Dictionary or x.has("error"):archive.set_busy(false);seal.disabled=false;status.text="Comparison unavailable.";return
 single_before=active;single_bid_before=int(valuation.value);single_result_before=last_result;single_text_before=result.get_parsed_text()
 compare=x;compare_result={};last_result={};estimates.clear();result.clear();result.custom_minimum_size.y=48;compare_strip.show();record_bid.show();compare_button.text="Exit comparative desk";seal.text="SEAL ALL THREE ESTIMATES"
 firm_choice.clear()
 for lot in compare.lots:firm_choice.add_item(str(lot.name))
 firm_choice.select(0);select_comparison_firm(0)
func select_comparison_firm(i:int):
 if busy or compare.is_empty() or i<0 or i>=compare.lots.size():return
 active=compare.lots[i];display_dossier(active);valuation.value=int(estimates.get(str(active.id),0));refresh_comparison()
func record_estimate():
 if busy or compare.is_empty() or not compare_result.is_empty():return
 estimates[str(active.id)]=int(valuation.value);refresh_comparison()
func refresh_comparison():
 clear_grid(comparison_table);compare_heading.text="COMPARATIVE REGISTER · W%d · same four recorded weeks · whole-firm pence"%int(compare.week)
 for field in ["Firm","Cash / receipts","Expenses / distributions","Staff / repairs / rent","Your estimate"]:
  grid_cell(comparison_table,field,Color("#d9b97a"))
  for f in compare.comparison:
   var v=""
   match field:
    "Firm":v=str(f.name)
    "Cash / receipts":v="%dd / %dd"%[int(f.cash),int(f.receipts)]
    "Expenses / distributions":v="%dd / %dd"%[int(f.expenses),int(f.distributions)]
    "Staff / repairs / rent":v="%d / %dd / %dd"%[int(f.staff),int(f.repairDebt),int(f.rent)]
    "Your estimate":v=str(estimates[f.id])+"d" if estimates.has(f.id) else "Not recorded"
   grid_cell(comparison_table,v,Color("#f0e2c5"))
 seal.disabled=busy or estimates.size()!=compare.lots.size() or not compare_result.is_empty()
 record_bid.disabled=busy or not compare_result.is_empty()
 valuation.editable=compare_result.is_empty()
 status.text="%d/%d estimates recorded · ordering derived from your estimates, equal amounts are ties."%[estimates.size(),compare.lots.size()]
func clear_grid(grid:GridContainer):
 for child in grid.get_children():grid.remove_child(child);child.queue_free()
func grid_cell(grid:GridContainer,value:String,color:Color):
 var cell=label(value,15,color);cell.size_flags_horizontal=Control.SIZE_EXPAND_FILL;grid.add_child(cell)
func submit_comparison():
 if busy or estimates.size()!=compare.lots.size():return
 var entries:Array=[]
 for lot in compare.lots:entries.append({"id":lot.id,"bid":estimates[lot.id]})
 busy=true;seal.disabled=true;compare_button.disabled=true;record_bid.disabled=true
 var x=await api("compare",{"id":compare.id,"estimates":entries})
 busy=false;compare_button.disabled=false
 if not x is Dictionary or x.has("error"):refresh_comparison();status.text="Comparative appraisal rejected.";return
 compare_result=x;sealed_panel.show();clear_grid(sealed_table)
 for heading in ["SEALED RETURN","Estimate","Actual","Error","Closed weeks"]:grid_cell(sealed_table,heading,Color("#7a3936"))
 for grade in x.grades:
  for value in [str(grade.name),str(int(grade.bid))+"d",str(int(grade.realized))+"d",str(absi(int(grade.realized)-int(grade.bid)))+"d",str(int(grade.closedWeeks))]:grid_cell(sealed_table,value,Color("#292218"))
 result.clear();result.add_text("Ordering: %d/%d pairs correct · mean estimate score %d/100 · total absolute error %dd\n"%[int(x.correctPairs),int(x.totalPairs),int(x.meanScore),int(x.totalAbsoluteError)])
 for g in x.grades:
  result.add_text("%s: estimate %dd · actual %dd · %d closed weeks\n"%[str(g.name),int(g.bid),int(g.realized),int(g.closedWeeks)])
  for w in g.future:result.add_text("W%d: %dd%s  "%[int(w.week),int(w.distribution)," (closed)" if not w.open else ""])
  result.add_text("\n")
 for p in x.pairs:
  result.add_text("%s / %s: %s\n"%[str(p.firstName),str(p.secondName),"correct ordering" if p.correct else "incorrect ordering"])
 progress[seed_key+"|"+str(compare.id)]=true
 var cfg=ConfigFile.new();cfg.set_value("appraisal","completed",progress);cfg.save(PROGRESS)
 refresh_comparison();status.text="All three actual thirteen-week distributions revealed; no purchase price or wager."
