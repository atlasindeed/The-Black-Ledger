extends Control
var base="http://127.0.0.1:8771"
var seed_key="default"
var cases:Array=[]
var active:Dictionary={}
var progress:Dictionary={}
var cross_progress:Dictionary={}
var last_cross_result:Dictionary={}
var last_result:Dictionary={}
var checkboxes:Dictionary={}
var selected_candidate=-1
var pinned_candidate=-1
var browser:Control
var case_list:ItemList
var candidate_list:ItemList
var fragments:VBoxContainer
var selected_doc:Control
var pinned_doc:Control
var pin:Button
var seal:Button
var cross_button:Button
var cross_shade:ColorRect
var cross_sheet:PanelContainer
var cross_title:Label
var cross_count:Label
var cross_rows:VBoxContainer
var cross_result:Label
var cross_submit:Button
var cross_support:Dictionary={}
var cross_contradictions:Dictionary={}
var cross_candidate:int=-1
var status:Label
var result:Label
var requests:HTTPRequest
var busy=false
var initialized=false
var open_next_button:Button
var retry_button:Button
var case_caption:Label
var clue_feedback:Dictionary={}
var cross_hint:Label
var current_case_index=-1

const PROGRESS="user://penny_progress.cfg"
func _ready():
 var args=OS.get_cmdline_user_args()
 for i in range(args.size()-1):
  if args[i]=="--port":base="http://127.0.0.1:"+str(int(args[i+1]))
  if args[i]=="--seed":seed_key=str(args[i+1])
 var cfg=ConfigFile.new()
 if cfg.load(PROGRESS)==OK:
  progress=cfg.get_value("deductions","completed",{})
  cross_progress=cfg.get_value("deductions","cross_completed",{})
 requests=HTTPRequest.new();requests.timeout=10;add_child(requests)
 build();reload_cases()
func label(t:String,n:int=17,col:Color=Color("#f0e2c5"))->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.add_theme_font_size_override("font_size",n);l.add_theme_color_override("font_color",col);return l
func build():
 theme=preload("res://ledger_theme.gd").build("civil")
 var bg=ColorRect.new();bg.color=Color("#303544");bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);add_child(bg)
 var margin=MarginContainer.new();margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 for m in ["left","right","top","bottom"]:margin.add_theme_constant_override("margin_"+m,18)
 add_child(margin)
 var col=VBoxContainer.new();col.add_theme_constant_override("separation",7);margin.add_child(col)
 col.add_child(label("BLACKWATER  /  CIVIL RECORDS",13,Color("#d9b97a")))
 col.add_child(label("A Penny for Your Thoughts",34))
 var split=HSplitContainer.new();split.split_offset=240;split.size_flags_vertical=Control.SIZE_EXPAND_FILL;col.add_child(split)
 var left=VBoxContainer.new();left.custom_minimum_size.x=225;split.add_child(left)
 left.add_child(label("01  /  Unidentified biographies",19,Color("#d9b97a")))
 open_next_button=Button.new();open_next_button.text="Open first unsolved";open_next_button.disabled=true;open_next_button.pressed.connect(open_next_case);left.add_child(open_next_button)
 retry_button=Button.new();retry_button.text="Reset this case";retry_button.disabled=true;retry_button.pressed.connect(reset_case);left.add_child(retry_button)
 browser=preload("res://case_browser.gd").new();left.add_child(browser);browser.setup("Case number or week");case_list=browser.items;browser.entry_selected.connect(select_case)
 left.add_child(label("03  /  Resident index",19,Color("#d9b97a")));candidate_list=ItemList.new();candidate_list.size_flags_vertical=Control.SIZE_EXPAND_FILL;candidate_list.item_selected.connect(select_candidate);left.add_child(candidate_list)
 var right=VBoxContainer.new();split.add_child(right)
 case_caption=label("02  /  Open a case to read its three anonymous fragments",19,Color("#d9b97a"));right.add_child(case_caption)
 right.add_child(label("Match the date AND activity domain in a resident’s dossier; mark only after you have checked.",14));fragments=VBoxContainer.new();right.add_child(fragments)
 var compare=HSplitContainer.new();compare.size_flags_vertical=Control.SIZE_EXPAND_FILL;right.add_child(compare)
 var current=VBoxContainer.new();compare.add_child(current)
 current.add_child(label("04  /  Selected resident",20,Color("#d9b97a")));selected_doc=preload("res://evidence_paper.gd").new();selected_doc.custom_minimum_size=Vector2(275,240);selected_doc.size_flags_vertical=Control.SIZE_EXPAND_FILL;current.add_child(selected_doc);selected_doc.setup()
 var other=VBoxContainer.new();compare.add_child(other)
 other.add_child(label("Pinned comparison",20,Color("#d9b97a")));pinned_doc=preload("res://evidence_paper.gd").new();pinned_doc.custom_minimum_size=Vector2(275,240);pinned_doc.size_flags_vertical=Control.SIZE_EXPAND_FILL;other.add_child(pinned_doc);pinned_doc.setup()
 pin=Button.new();pin.text="Pin current dossier for comparison";pin.tooltip_text="Keep this resident’s evidence visible while inspecting another.";pin.disabled=true;pin.pressed.connect(pin_current);right.add_child(pin)
 var commands=HBoxContainer.new();col.add_child(commands)
 seal=Button.new();seal.text="SUBMIT IDENTITY AND CORROBORATION";seal.disabled=true;seal.size_flags_horizontal=Control.SIZE_EXPAND_FILL;seal.pressed.connect(solve);commands.add_child(seal)
 cross_button=Button.new();cross_button.text="Cross-examination · advanced";cross_button.tooltip_text="Cite three actual index entries; exclude every alternative.";cross_button.disabled=true;cross_button.pressed.connect(open_cross);commands.add_child(cross_button)
 status=label("Opening the archived civil index…",16,Color("#d9b97a"));col.add_child(status)
 result=label("",17);col.add_child(result)
 build_cross()
func api(path:String,body=null):
 var m=HTTPClient.METHOD_GET if body==null else HTTPClient.METHOD_POST
 var h=PackedStringArray([]) if body==null else PackedStringArray(["Content-Type: application/json"])
 if requests.request(base+"/api/"+path,h,m,"" if body==null else JSON.stringify(body))!=OK:return {"error":"Index unavailable"}
 var r=await requests.request_completed
 if r[0]!=HTTPRequest.RESULT_SUCCESS:return {"error":"Index unavailable"}
 return JSON.parse_string(r[3].get_string_from_utf8())
func key()->String:return seed_key+"|"+str(active.get("id",""))
func reload_cases():
 busy=true;browser.set_busy(true);var r=await api("cases");busy=false;browser.set_busy(false)
 if not r is Array:status.text="Index unavailable";return
 cases=r
 var rows:Array=[]
 for i in range(cases.size()):rows.append({"id":str(cases[i].id),"label":"Case "+str(i+1)+" · W"+str(int(cases[i].week)),"completed":progress.has(seed_key+"|"+str(cases[i].id))})
 browser.set_entries(rows)
 status.text="%d genuine biographies · Open an unsolved file to begin."%cases.size();initialized=true;update_navigation()
func select_case(i:int):
 if busy or i<0 or i>=cases.size():return
 busy=true;browser.set_busy(true);var r=await api("case?id="+str(cases[i].id).uri_encode());busy=false;browser.set_busy(false)
 if not r is Dictionary or r.has("error"):status.text="Case unavailable";browser.restore_selection();return
 active=r;current_case_index=i;case_caption.text="02  /  Case %d · Week %d · three anonymous fragments"%[i+1,int(r.week)];clue_feedback.clear();cross_candidate=-1;last_cross_result={};close_cross();browser.set_active(str(active.id));selected_candidate=-1;pinned_candidate=-1;last_result={};checkboxes.clear();selected_doc.show_document({});pinned_doc.show_document({});candidate_list.clear();result.text=""
 for child in fragments.get_children():fragments.remove_child(child);child.queue_free()
 for c in active.clues:
  var row=HBoxContainer.new();fragments.add_child(row)
  var check=CheckBox.new();check.size_flags_horizontal=Control.SIZE_EXPAND_FILL;check.clip_text=true;check.text="W"+str(int(c.week))+" · "+str(c.domain)+" · "+str(c.title)+(" · "+str(int(c.amount))+"d" if c.amount!=null else "");check.tooltip_text=check.text;check.toggled.connect(func(_b):refresh());row.add_child(check);checkboxes[str(c.id)]=check
  var flag=label("Unreviewed",14,Color("#b8b4a2"));flag.custom_minimum_size.x=93;row.add_child(flag);clue_feedback[str(c.id)]=flag
 for candidate in active.candidates:candidate_list.add_item(str(candidate.document.title))
 cross_button.text="Cross-examination · accepted" if cross_progress.has(key()) else "Cross-examination · advanced"
 refresh()
func write_doc(doc:Control,c:Dictionary):
 var evidence=c.document.duplicate(true)
 for x in c.entries:evidence.rows.append(["Independent index","W"+str(int(x.week))+" · "+str(x.domain)])
 doc.show_document(evidence)
func update_navigation():
 open_next_button.disabled=busy or cases.is_empty()
 retry_button.disabled=busy or current_case_index<0
 open_next_button.text="Open first unsolved" if current_case_index<0 else "Open next unsolved"
func open_next_case():
 if busy:return
 for offset in range(1,cases.size()+1):
  var i=(current_case_index+offset)%cases.size()
  if not progress.has(seed_key+"|"+str(cases[i].id)):
   browser.search.text="";browser.filter_choice.select(0);browser.rebuild();await select_case(i);return
 status.text="All ordinary biographies solved. Select an archived case to replay."
func reset_case():
 if current_case_index>=0 and not busy:await select_case(current_case_index)
func select_candidate(i:int):
 if i<0 or i>=active.candidates.size():return
 var c=active.candidates[i];selected_candidate=int(c.id);candidate_list.select(i);write_doc(selected_doc,c)
 result.text=""
 for flag in clue_feedback.values():flag.text="Unreviewed";flag.add_theme_color_override("font_color",Color("#b8b4a2"))
 refresh()
func pin_current():
 if selected_candidate<0:return
 for c in active.candidates:
  if int(c.id)==selected_candidate:pinned_candidate=selected_candidate;write_doc(pinned_doc,c);return
func refresh():
 update_navigation()
 var n=0
 for check in checkboxes.values():
  if check.button_pressed:n+=1
 pin.disabled=selected_candidate<0
 cross_button.disabled=busy or selected_candidate<0 or not active.get("crossExaminationAvailable",false)
 seal.disabled=busy or selected_candidate<0 or n!=checkboxes.size() or n!=3
 if not active.is_empty() and not busy:
  status.text="%d / 3 marked · %s"%[n,"Select a resident to compare records." if selected_candidate<0 else "Mark each corroborated date/domain, then submit."]
  for key_id in clue_feedback:
   if clue_feedback[key_id].text in ["Unreviewed","Marked"]:clue_feedback[key_id].text="Marked" if checkboxes[key_id].button_pressed else "Unreviewed"
func solve():
 if busy or seal.disabled:return
 var marks:Array=[]
 for k in checkboxes:
  if checkboxes[k].button_pressed:marks.append(k)
 busy=true;browser.set_busy(true);refresh();var r=await api("solve",{"id":active.id,"candidate":selected_candidate,"evidence":marks});busy=false;browser.set_busy(false);refresh()
 if not r is Dictionary or r.has("error"):result.text="Answer incomplete or invalid.";return
 last_result=r;var n=0
 for x in r.links:
  if x.matched:n+=1
  var flag:Label=clue_feedback[x.clue];flag.text="✓ Match" if x.matched else "× Missing";flag.add_theme_color_override("font_color",Color("#b8d9a6") if x.matched else Color("#e8a69c"))
 result.text=str(r.explanation)+" · "+str(n)+"/3 records match."
 if r.correct:
  result.text="Correct: "+str(r.resident)+" · "+result.text
  progress[key()]=true;browser.mark_completed(str(active.id));var cfg=ConfigFile.new();cfg.set_value("deductions","completed",progress);cfg.set_value("deductions","cross_completed",cross_progress);cfg.save(PROGRESS)

# Optional proof ledger. Controls cite actual public independent index entries
# and missing clue dates/domains; no candidate identity or match is hinted.
func build_cross():
 cross_shade=ColorRect.new();cross_shade.color=Color(0.03,0.04,0.06,0.82);add_child(cross_shade)
 cross_shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);cross_shade.hide()
 cross_sheet=PanelContainer.new();add_child(cross_sheet);cross_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 cross_sheet.offset_left=-550;cross_sheet.offset_right=550;cross_sheet.offset_top=-330;cross_sheet.offset_bottom=330
 var paper=StyleBoxFlat.new();paper.bg_color=Color("#303544");paper.border_color=Color("#c5a66d");paper.set_border_width_all(2);paper.set_content_margin_all(18);cross_sheet.add_theme_stylebox_override("panel",paper)
 var col=VBoxContainer.new();col.add_theme_constant_override("separation",8);cross_sheet.add_child(col)
 cross_title=label("Cross-examination · documentary proof",25,Color("#d9b97a"));col.add_child(cross_title)
 col.add_child(label("Step 1: cite a different dated entry for each fragment. Step 2: identify one absent date/domain for every alternative. Submit only when the complete proof has been assembled.",15))
 cross_hint=label("This is a stricter documentary test, not a new identity or a guess at personality.",14,Color("#c5bea8"));col.add_child(cross_hint)
 cross_count=label("",15,Color("#d9b97a"));col.add_child(cross_count)
 var scroll=ScrollContainer.new();scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL;col.add_child(scroll)
 cross_rows=VBoxContainer.new();cross_rows.size_flags_horizontal=Control.SIZE_EXPAND_FILL;cross_rows.add_theme_constant_override("separation",10);scroll.add_child(cross_rows)
 cross_submit=Button.new();cross_submit.text="FILE COMPLETE DOCUMENTARY PROOF";cross_submit.disabled=true;cross_submit.pressed.connect(solve_cross);col.add_child(cross_submit)
 cross_result=label("",16,Color("#e2c78d"));col.add_child(cross_result)
 var close=Button.new();close.text="Return to dossier comparison";close.pressed.connect(close_cross);col.add_child(close)
 cross_sheet.hide()

func close_cross():
 if is_instance_valid(cross_sheet):cross_sheet.hide();cross_shade.hide()

func clue_text(c:Dictionary)->String:
 return "W%d · %s · %s"%[int(c.week),str(c.domain),str(c.title)]

func entry_text(e:Dictionary)->String:
 return "W%d · %s"%[int(e.week),str(e.domain)]

func open_cross():
 if cross_button.disabled:return
 if cross_candidate!=selected_candidate:
  cross_candidate=selected_candidate;last_cross_result={};cross_result.text="";cross_support.clear();cross_contradictions.clear()
  for child in cross_rows.get_children():cross_rows.remove_child(child);child.queue_free()
  var chosen:Dictionary={}
  for c in active.candidates:
   if int(c.id)==cross_candidate:chosen=c;break
  if chosen.is_empty():return
  cross_title.text="Cross-examination · "+str(chosen.document.title)
  cross_rows.add_child(label("01  /  Corroborate the proposed resident",20,Color("#d9b97a")))
  for c in active.clues:
   var row=HBoxContainer.new();row.add_theme_constant_override("separation",12);cross_rows.add_child(row)
   var fragment=label(clue_text(c),16);fragment.size_flags_horizontal=Control.SIZE_EXPAND_FILL;row.add_child(fragment)
   var box=OptionButton.new();box.custom_minimum_size.x=300;box.fit_to_longest_item=false;row.add_child(box);box.add_item("Choose matching index entry…")
   for e in chosen.entries:box.add_item(entry_text(e));box.set_item_metadata(box.item_count-1,str(e.ref))
   cross_support[str(c.id)]=box
   box.item_selected.connect(func(_i):refresh_cross())
  cross_rows.add_child(HSeparator.new())
  cross_rows.add_child(label("02  /  Exclude every alternative",20,Color("#d9b97a")))
  for c in active.candidates:
   if int(c.id)==cross_candidate:continue
   var row=HBoxContainer.new();row.add_theme_constant_override("separation",12);cross_rows.add_child(row)
   var detail=VBoxContainer.new();detail.size_flags_horizontal=Control.SIZE_EXPAND_FILL;row.add_child(detail)
   detail.add_child(label(str(c.document.title),18))
   var entries:Array[String]=[]
   for e in c.entries:entries.append(entry_text(e))
   detail.add_child(label("Actual index: "+" · ".join(entries),14,Color("#c5bea8")))
   var b=OptionButton.new();b.custom_minimum_size.x=300;b.fit_to_longest_item=false;row.add_child(b);b.add_item("Choose missing fragment…")
   for fragment in active.clues:b.add_item(clue_text(fragment));b.set_item_metadata(b.item_count-1,str(fragment.id))
   cross_contradictions[str(int(c.id))]=b
   b.item_selected.connect(func(_i):refresh_cross())
 refresh_cross()
 cross_shade.show();cross_sheet.show()

func refresh_cross():
 var count=0
 var absent=0
 var refs:Array=[]
 for b in cross_support.values():
  b.disabled=busy
  if b.selected>0:
   count+=1
   var ref=str(b.get_item_metadata(b.selected))
   if not refs.has(ref):refs.append(ref)
 for b in cross_contradictions.values():
  b.disabled=busy
  if b.selected>0:absent+=1
 cross_count.text="%d / %d distinct supporting entries · %d / %d alternative contradictions"%[refs.size(),cross_support.size(),absent,cross_contradictions.size()]
 cross_submit.disabled=busy or selected_candidate!=cross_candidate or cross_support.size()!=3 or refs.size()!=3 or count!=3 or absent!=cross_contradictions.size() or cross_contradictions.size()<2

func solve_cross():
 if cross_submit.disabled:return
 var support:Array=[]
 var contradictions:Array=[]
 for clue in cross_support:
  var b:OptionButton=cross_support[clue]
  support.append({"clue":clue,"entry":str(b.get_item_metadata(b.selected))})
 for id in cross_contradictions:
  var b:OptionButton=cross_contradictions[id]
  contradictions.append({"candidate":int(id),"clue":str(b.get_item_metadata(b.selected))})
 busy=true;browser.set_busy(true);refresh();refresh_cross()
 var r=await api("cross-examine",{"id":active.id,"candidate":cross_candidate,"support":support,"contradictions":contradictions})
 busy=false;browser.set_busy(false);refresh();refresh_cross()
 if not r is Dictionary or r.has("error"):cross_result.text="Proof incomplete or invalid.";return
 last_cross_result=r
 cross_result.text="PROOF NOT ESTABLISHED · "+str(r.explanation)+" Review both steps; no partial answer is released."
 if r.correct:
  cross_result.text="PROOF ACCEPTED · "+str(r.resident)+" · "+str(r.support.size())+" supporting records, "+str(r.contradictions.size())+" alternatives excluded."
  cross_progress[key()]=true;progress[key()]=true;browser.mark_completed(str(active.id))
  var cfg=ConfigFile.new();cfg.set_value("deductions","completed",progress);cfg.set_value("deductions","cross_completed",cross_progress);cfg.save(PROGRESS)
  cross_button.text="Cross-examination · accepted"
