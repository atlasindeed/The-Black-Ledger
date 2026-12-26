extends Control
const Paper=preload("res://evidence_paper.gd")
var base="http://127.0.0.1:8765"
var seed_key="default"
var settled:Dictionary={}
var audited:Dictionary={}
const PROGRESS="user://probate_progress.cfg"
var browser:Control
var archive:ItemList
var documents:ItemList
var doc_filter:OptionButton
var doc_progress:Label
var next_document:Button
var current_paper:Control
var pinned_paper:Control
var status:Label
var subject:Label
var policy:RichTextLabel
var claimant:OptionButton
var rival:OptionButton
var basis:OptionButton
var reason:OptionButton
var cash:SpinBox
var submit:Button
var audit_mode:CheckButton
var audit_count:Label
var normal_fields:HBoxContainer
var audit_fields:HBoxContainer
var audit_rival:OptionButton
var audit_reason:OptionButton
var audit_record:Button
var audit_choices:Dictionary={}
var audit_claimant:int=-1
var pin:Button
var unpin:Button
var active:Dictionary={}
var opened:Dictionary={}
var current:Dictionary={}
var pin_doc:Dictionary={}
var cases:Array=[]
var busy=false
var initialized=false
var last_verdict:Dictionary={}
var requests:HTTPRequest
const BASES=["legal child","adopted child","current spouse","legal sibling","biological child, not legal child","former spouse","other relation"]
const REASONS=[["deceased","Deceased at opening"],["departed","Outside Blackwater"],["excluded","Applicable exclusion"],["unrelated","No eligible relationship"],["adult","Detailed rule prefers an adult"],["priority","Lower class in order"],["age","Younger in same class"],["registry","Later registry number"]]
func _ready():
 var args=OS.get_cmdline_user_args()
 for i in range(args.size()-1):
  if args[i]=="--port":base="http://127.0.0.1:"+str(int(args[i+1]))
  if args[i]=="--seed":seed_key=str(args[i+1])
 var progress=ConfigFile.new()
 if progress.load(PROGRESS)==OK:
  settled=progress.get_value("archive","settled",{})
  audited=progress.get_value("archive","audited",{})
 requests=HTTPRequest.new();add_child(requests)
 requests.timeout=8
 build()
 reload_archive()
func theme_make()->Theme:
 return preload("res://ledger_theme.gd").build("registry",17)
func text(t:String,size:int=17,col:Color=Color("#f2e6ca"))->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.add_theme_font_size_override("font_size",size);l.add_theme_color_override("font_color",col);return l
func button(t:String,action:Callable)->Button:
 var b=Button.new();b.text=t;b.pressed.connect(action);return b
func field(box:Node,t:String,control:Control):
 var c=VBoxContainer.new();c.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 c.add_child(text(t,13,Color("#d2b67e")));c.add_child(control);box.add_child(c)
func build():
 theme=theme_make()
 var bg=ColorRect.new();bg.color=Color("#252a23");bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);add_child(bg)
 var container=MarginContainer.new();container.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 for side in ["left","right","top","bottom"]:container.add_theme_constant_override("margin_"+side,18)
 add_child(container)
 var column=VBoxContainer.new();column.add_theme_constant_override("separation",10);container.add_child(column)
 var mast=HBoxContainer.new();column.add_child(mast)
 var block=VBoxContainer.new();block.size_flags_horizontal=Control.SIZE_EXPAND_FILL;mast.add_child(block)
 block.add_child(text("BLACKWATER  /  PROBATE REGISTRY",13,Color("#d9b97a")))
 block.add_child(text("The Missing Heir",38))
 var stamp=text("PRIVATE EXAMINER\nVOL. I",16,Color("#d9b97a"));stamp.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT;stamp.autowrap_mode=TextServer.AUTOWRAP_OFF;stamp.custom_minimum_size.x=165;mast.add_child(stamp)
 column.add_child(HSeparator.new())
 var row=HSplitContainer.new();row.size_flags_vertical=Control.SIZE_EXPAND_FILL;row.split_offset=260;column.add_child(row)
 var sidebar=VBoxContainer.new();sidebar.custom_minimum_size.x=245;row.add_child(sidebar)
 sidebar.add_child(text("Archive",21,Color("#d9b97a")))
 browser=preload("res://case_browser.gd").new();sidebar.add_child(browser);browser.setup("Name, week or complexity");archive=browser.items;browser.entry_selected.connect(select_case)
 sidebar.add_child(button("Refresh recorded estates",reload_archive))
 sidebar.add_child(text("File drawer",21,Color("#d9b97a")))
 doc_filter=OptionButton.new();doc_filter.fit_to_longest_item=false;doc_filter.clip_text=true;doc_filter.item_selected.connect(func(_i):refresh_document_list());sidebar.add_child(doc_filter)
 doc_progress=text("No estate open",13,Color("#d2b67e"));sidebar.add_child(doc_progress)
 documents=ItemList.new();documents.size_flags_vertical=Control.SIZE_EXPAND_FILL;documents.item_selected.connect(select_document);sidebar.add_child(documents)
 next_document=button("Inspect next unread record",inspect_next);sidebar.add_child(next_document)
 var work=VBoxContainer.new();work.add_theme_constant_override("separation",8);row.add_child(work)
 subject=text("Choose a recorded estate",23);work.add_child(subject)
 var pages=HSplitContainer.new();pages.size_flags_vertical=Control.SIZE_EXPAND_FILL;work.add_child(pages)
 current_paper=Paper.new();current_paper.size_flags_horizontal=Control.SIZE_EXPAND_FILL;pages.add_child(current_paper);current_paper.setup()
 pinned_paper=Paper.new();pinned_paper.size_flags_horizontal=Control.SIZE_EXPAND_FILL;pages.add_child(pinned_paper);pinned_paper.setup();pinned_paper.show_document({});pinned_paper.hide()
 var pinrow=HBoxContainer.new();work.add_child(pinrow)
 pin=button("Pin open document for comparison",pin_current);pinrow.add_child(pin)
 unpin=button("Clear pin",clear_pin);pinrow.add_child(unpin)
 policy=RichTextLabel.new();policy.custom_minimum_size.y=68;policy.fit_content=false;policy.scroll_active=true;work.add_child(policy)
 var fill=VBoxContainer.new();column.add_child(fill)
 var finding=HBoxContainer.new();fill.add_child(finding)
 var filing_title=text("FILE YOUR FINDING",15,Color("#d9b97a"));filing_title.autowrap_mode=TextServer.AUTOWRAP_OFF;finding.add_child(filing_title)
 audit_mode=CheckButton.new();audit_mode.text="Full probate audit";audit_mode.hide();audit_mode.toggled.connect(func(_v):refresh_audit());finding.add_child(audit_mode)
 audit_count=text("",13,Color("#d2b67e"));audit_count.autowrap_mode=TextServer.AUTOWRAP_OFF;audit_count.hide();finding.add_child(audit_count)
 var f1=HBoxContainer.new();fill.add_child(f1);claimant=OptionButton.new();basis=OptionButton.new();cash=SpinBox.new();cash.min_value=0;cash.max_value=100000000;cash.step=1
 for x in BASES:basis.add_item(x)
 field(f1,"Rightful claimant",claimant);field(f1,"Legal basis",basis);field(f1,"Cash transferred (pence)",cash)
 claimant.item_selected.connect(func(_i):refresh_audit())
 var f2=HBoxContainer.new();fill.add_child(f2);rival=OptionButton.new();reason=OptionButton.new()
 for x in REASONS:reason.add_item(x[1]);reason.set_item_metadata(reason.item_count-1,x[0])
 normal_fields=HBoxContainer.new();normal_fields.size_flags_horizontal=Control.SIZE_EXPAND_FILL;f2.add_child(normal_fields)
 field(normal_fields,"Competing claimant",rival);field(normal_fields,"Why claim fails",reason)
 audit_fields=HBoxContainer.new();audit_fields.size_flags_horizontal=Control.SIZE_EXPAND_FILL;f2.add_child(audit_fields);audit_fields.hide()
 audit_rival=OptionButton.new();audit_rival.fit_to_longest_item=false;audit_rival.custom_minimum_size.x=150
 audit_reason=OptionButton.new();audit_reason.fit_to_longest_item=false;audit_reason.custom_minimum_size.x=150
 audit_reason.add_item("Choose recorded reason");audit_reason.set_item_metadata(0,"")
 for x in REASONS:audit_reason.add_item(x[1]);audit_reason.set_item_metadata(audit_reason.item_count-1,x[0])
 audit_rival.item_selected.connect(func(_i):show_audit_reason())
 audit_reason.item_selected.connect(func(_i):refresh_audit_controls())
 field(audit_fields,"Every competing claimant",audit_rival);field(audit_fields,"Why this claim fails",audit_reason)
 audit_record=button("Record reason",record_audit_reason);audit_fields.add_child(audit_record)
 submit=button("FILE UNDER SEAL",submit_finding);f2.add_child(submit)
 var brass=preload("res://ledger_theme.gd");submit.add_theme_stylebox_override("normal",brass.box(Color("#b99a5d"),Color("#f4d8a0")));submit.add_theme_stylebox_override("hover",brass.box(Color("#e2c68a"),Color("#f4d8a0")));submit.add_theme_color_override("font_color",Color("#2c241a"));submit.add_theme_color_override("font_hover_color",Color("#2c241a"))
 status=text("Opening recorded estates…",16,Color("#e0bc83"));column.add_child(status)
 toggle(false)
func toggle(v:bool):
 busy=v;browser.set_busy(v)
 documents.mouse_filter=Control.MOUSE_FILTER_IGNORE if v else Control.MOUSE_FILTER_STOP
 submit.disabled=v or active.is_empty()
 pin.disabled=v or current.is_empty()
 unpin.disabled=v or pin_doc.is_empty()
 doc_filter.disabled=v or active.is_empty()
 next_document.disabled=v or active.is_empty() or opened.size()>=active.get("documents",[]).size()
 refresh_audit_controls()
func api(path:String,body=null):
 var method=HTTPClient.METHOD_GET if body==null else HTTPClient.METHOD_POST
 var headers=PackedStringArray([]) if body==null else PackedStringArray(["Content-Type: application/json"])
 var err=requests.request(base+"/api/"+path,headers,method,"" if body==null else JSON.stringify(body))
 if err!=OK:return {"error":"Local archive unavailable."}
 var result=await requests.request_completed
 if result[0]!=HTTPRequest.RESULT_SUCCESS:return {"error":"Local archive unavailable."}
 var data=JSON.parse_string(result[3].get_string_from_utf8())
 if result[1]>=400:return data if data is Dictionary else {"error":"Archive request failed."}
 return data
func reload_archive():
 if busy:return
 toggle(true);var result=await api("cases");toggle(false)
 if not result is Array:status.text=str(result.get("error","Archive unavailable"));return
 cases=result
 var rows:Array=[]
 for x in cases:rows.append({"id":str(x.id),"label":str(x.name)+" · W"+str(int(x.week))+" · "+str(x.complexity),"completed":settled.has(case_key(x))})
 browser.set_entries(rows)
 status.text="%d actual estate files"%cases.size();initialized=true
func case_key(summary:Dictionary)->String:
 return seed_key+"|"+str(summary.id)+"|"+str(summary.name)
func persist_settlement(full:bool=false):
 settled[case_key(active.summary)]=true
 if full:audited[case_key(active.summary)]=true
 var config=ConfigFile.new()
 config.set_value("archive","settled",settled)
 config.set_value("archive","audited",audited)
 config.save(PROGRESS)
 browser.mark_completed(str(active.summary.id))
func select_case(i:int):
 if busy or i<0 or i>=cases.size():return
 toggle(true);var result=await api("begin",{"caseId":cases[i].id})
 if not result is Dictionary or result.has("error"):
  status.text=str(result.get("error","Could not open estate"));browser.restore_selection();toggle(false);return
 active=result;last_verdict={};audit_mode.set_pressed_no_signal(false);audit_choices.clear();audit_claimant=-1;browser.set_active(str(active.summary.id));opened.clear();current={};pin_doc={};pinned_paper.show_document({});pinned_paper.hide();documents.clear()
 subject.text=str(active.summary.name)+"  ·  W"+str(int(active.summary.week))+" · "+str(active.summary.complexity)+" · "+str(int(active.summary.candidates))+" claimants"
 policy.text=str(active.policy)
 claimant.clear();rival.clear();cash.value=0
 for c in active.candidates:
  claimant.add_item(str(c.name));claimant.set_item_metadata(claimant.item_count-1,c.id)
  rival.add_item(str(c.name));rival.set_item_metadata(rival.item_count-1,c.id)
 doc_filter.clear();doc_filter.add_item("All records");doc_filter.set_item_metadata(0,"all");doc_filter.add_item("Estate papers");doc_filter.set_item_metadata(1,"estate")
 for c in active.candidates:
  doc_filter.add_item(str(c.name));doc_filter.set_item_metadata(doc_filter.item_count-1,str(int(c.id)))
 doc_filter.select(0);refresh_document_list()
 status.text="Consult the independent records before filing."
 refresh_audit()
 toggle(false)
 await open_document("docket")
func select_document(i:int):
 if busy or i<0 or i>=documents.item_count:return
 await open_document(str(documents.get_item_metadata(i)))
func open_document(id:String):
 if busy or active.is_empty():return
 toggle(true);var result=await api("document",{"session":active.session,"documentId":id})
 if result is Dictionary and not result.has("error"):
  current=result;opened[id]=result;render_document(current_paper,result,"OPEN RECORD");refresh_document_list()
  status.text="%d / %d documents inspected"%[opened.size(),active.documents.size()]
 else:status.text=str(result.get("error","Could not open document"))
 toggle(false)
func pin_current():
 if current.is_empty():return
 pin_doc=current.duplicate(true);pinned_paper.show();render_document(pinned_paper,pin_doc,"PINNED REFERENCE");toggle(false)
func clear_pin():
 pin_doc={};pinned_paper.show_document({});pinned_paper.hide();toggle(false)
# The drawer indexes disclosed document titles/IDs only; opening an actual
# record remains the server-validated evidence action.
func refresh_document_list():
 documents.clear()
 if active.is_empty():doc_progress.text="No estate open";return
 var filter=str(doc_filter.get_item_metadata(doc_filter.selected)) if doc_filter.selected>=0 else "all"
 for d in active.documents:
  var id=str(d.id)
  if filter=="estate" and ":" in id:continue
  if filter!="all" and filter!="estate" and not id.ends_with(":"+filter):continue
  var title=str(d.title)
  if filter!="all" and filter!="estate":title=title.get_slice(" — ",1)
  documents.add_item(("✓ " if opened.has(id) else "○ ")+title)
  var i=documents.item_count-1;documents.set_item_metadata(i,id);documents.set_item_tooltip(i,str(d.title)+"\n"+str(d.source))
  if str(current.get("id",""))==id:documents.select(i)
 doc_progress.text="%d / %d inspected · %d shown"%[opened.size(),active.documents.size(),documents.item_count]
func inspect_next():
 if busy or active.is_empty():return
 for d in active.documents:
  if not opened.has(str(d.id)):
   doc_filter.select(0);await open_document(str(d.id));return
func render_document(paper:Control,doc:Dictionary,caption:String):
 paper.show_document(doc);paper.signature.text=caption+"  /  BLACKWATER RECORDS"
 paper.source_label.text=str(doc.get("source",""))+" · W"+str(int(doc.get("asOf",{}).get("week",0)))
 # Reflow the existing paper's opened evidence rows into compact columns.
 # This changes layout/format only; values and evidence access are unchanged.
 paper.rows.add_theme_constant_override("separation",4)
 for old in paper.rows.get_children():
  if not old is VBoxContainer:continue
  var i=old.get_index();var parts=old.get_children()
  if parts.size()!=2:continue
  var compact=HBoxContainer.new();compact.add_theme_constant_override("separation",10)
  for part in parts:old.remove_child(part);compact.add_child(part)
  parts[0].custom_minimum_size.x=130
  parts[1].size_flags_horizontal=Control.SIZE_EXPAND_FILL
  for source in doc.get("rows",[]):
   if str(source[0]).to_upper()==parts[0].text and source[1] is float and is_equal_approx(source[1],float(int(source[1]))):parts[1].text=str(int(source[1]));break
  paper.rows.remove_child(old);old.queue_free();paper.rows.add_child(compact);paper.rows.move_child(compact,i)
func refresh_audit():
 var available=active.get("fullAuditAvailable",false)
 audit_mode.visible=available
 audit_mode.text="Full audit · previously accepted" if available and audited.has(case_key(active.summary)) else "Full probate audit"
 var enabled=available and audit_mode.button_pressed
 normal_fields.visible=not enabled
 audit_fields.visible=enabled
 audit_count.visible=enabled
 if not enabled:
  refresh_audit_controls()
  return
 var owner=int(claimant.get_item_metadata(claimant.selected)) if claimant.selected>=0 else -1
 if owner!=audit_claimant:
  audit_claimant=owner
  audit_choices.clear()
 rebuild_audit_rivals()
 refresh_audit_controls()

func audit_reason_name(code:String)->String:
 for x in REASONS:
  if x[0]==code:return x[1]
 return "Pending"

func rebuild_audit_rivals():
 var chosen=int(audit_rival.get_item_metadata(audit_rival.selected)) if audit_rival.selected>=0 else -1
 audit_rival.clear()
 var found=-1
 for c in active.get("candidates",[]):
  var id=int(c.id)
  if id==audit_claimant:continue
  audit_rival.add_item(str(c.name)+" · "+audit_reason_name(str(audit_choices.get(id,""))))
  var i=audit_rival.item_count-1
  audit_rival.set_item_metadata(i,id)
  if id==chosen:found=i
 if audit_rival.item_count>0:audit_rival.select(found if found>=0 else 0)
 show_audit_reason()

func show_audit_reason():
 audit_reason.select(0)
 if audit_rival.selected>=0:
  var id=int(audit_rival.get_item_metadata(audit_rival.selected))
  for i in range(audit_reason.item_count):
   if str(audit_reason.get_item_metadata(i))==str(audit_choices.get(id,"")):audit_reason.select(i);break
 refresh_audit_controls()

func refresh_audit_controls():
 if not is_instance_valid(audit_mode):return
 var enabled=audit_mode.visible and audit_mode.button_pressed
 audit_mode.disabled=busy
 audit_rival.disabled=busy or audit_rival.item_count==0
 audit_reason.disabled=busy or audit_rival.item_count==0
 audit_record.disabled=busy or audit_rival.item_count==0 or audit_reason.selected<=0
 audit_count.text="%d / %d competing reasons recorded"%[audit_choices.size(),audit_rival.item_count]
 if enabled:submit.disabled=busy or active.is_empty() or audit_choices.size()!=audit_rival.item_count or audit_rival.item_count==0
 else:submit.disabled=busy or active.is_empty()
 submit.text="FILE FULL AUDIT" if enabled else "FILE UNDER SEAL"

func record_audit_reason():
 if busy or audit_record.disabled:return
 var id=int(audit_rival.get_item_metadata(audit_rival.selected))
 audit_choices[id]=str(audit_reason.get_item_metadata(audit_reason.selected))
 rebuild_audit_rivals()
 refresh_audit_controls()

func submit_finding():
 if busy or active.is_empty() or claimant.selected<0:return
 var full=audit_mode.visible and audit_mode.button_pressed
 if full and (submit.disabled or int(claimant.get_item_metadata(claimant.selected))!=audit_claimant):return
 if not full and rival.selected<0:return
 var claim={"personId":int(claimant.get_item_metadata(claimant.selected)),"basis":basis.get_item_text(basis.selected),"cash":int(cash.value)}
 if full:
  var rivals:Array=[]
  for id in audit_choices:rivals.append({"personId":id,"reason":audit_choices[id]})
  claim["rivals"]=rivals
 else:
  claim["rivalId"]=int(rival.get_item_metadata(rival.selected));claim["rivalReason"]=reason.get_item_metadata(reason.selected)
 toggle(true);var v=await api("audit" if full else "claim",{"session":active.session,"claim":claim});toggle(false)
 if not v is Dictionary:status.text="No ruling received.";return
 last_verdict=v
 if v.get("accepted",false):
  persist_settlement(full)
  if full:
   status.text="FULL AUDIT ACCEPTED · "+str(v.name)+" · "+str(int(v.cash))+"d transferred. "+str(int(v.otherClaimants))+" competing claims resolved."
   audit_mode.text="Full audit · previously accepted"
  else:status.text="FINDING ACCEPTED · "+str(v.name)+" · "+str(int(v.cash))+"d transferred. "+str(v.competingClaimant)+": "+str(v.competingReason)
 else:status.text=str(v.get("reason",v.get("error","Ruling declined.")))
