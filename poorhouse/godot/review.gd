extends Control
const BudgetBar=preload("res://appropriation_bar.gd")
const ArchiveBrowser=preload("res://case_browser.gd")
var base="http://127.0.0.1:8769"
var seed_key="default"
var rounds:Array=[]
var active:Dictionary={}
var selections:Dictionary={}
var amounts:Dictionary={}
var archive:VBoxContainer
var claim_list:ItemList
var dossier:Control
var award:SpinBox
var status:Label
var seal:Button
var chart:Control
var outcomes:RichTextLabel
var requests:HTTPRequest
var initialized=false
var busy=false
var selecting=false
var last_result:Dictionary={}
var completed:Dictionary={}
var administration:Dictionary={}
var administration_progress:Dictionary={}
var last_admin_result:Dictionary={}
var admin_start:Button
var admin_exit:Button
var admin_banner:Label
var claim_summary:Label
var award_summary:Label
const PROGRESS="user://poorhouse_progress.cfg"
func _ready():
 var args=OS.get_cmdline_user_args()
 for i in range(args.size()-1):
  if args[i]=="--port":base="http://127.0.0.1:"+str(int(args[i+1]))
  if args[i]=="--seed":seed_key=str(args[i+1])
 var cfg=ConfigFile.new()
 if cfg.load(PROGRESS)==OK:
  completed=cfg.get_value("review","completed",{})
  administration_progress=cfg.get_value("review","administrations",{})
 requests=HTTPRequest.new();requests.timeout=15;add_child(requests)
 build();reload_rounds()
func label(t:String,n:int=17,col:Color=Color("#f0e2c5"))->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.add_theme_font_size_override("font_size",n);l.add_theme_color_override("font_color",col);return l
func build():
 theme=preload("res://ledger_theme.gd").build("relief")
 var bg=ColorRect.new();bg.color=Color("#30392f");bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);add_child(bg)
 var margin=MarginContainer.new();margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 for side in ["left","right","top","bottom"]:margin.add_theme_constant_override("margin_"+side,18)
 add_child(margin)
 var root=VBoxContainer.new();root.add_theme_constant_override("separation",10);margin.add_child(root)
 root.add_child(label("BLACKWATER  /  BOARD OF RELIEF",13,Color("#d9b97a")))
 root.add_child(label("The Poorhouse",38))
 chart=BudgetBar.new();root.add_child(chart)
 admin_banner=label("",14,Color("#d9b97a"));admin_banner.hide();root.add_child(admin_banner)
 var split=HSplitContainer.new();split.split_offset=228;split.size_flags_vertical=Control.SIZE_EXPAND_FILL;root.add_child(split)
 var left=VBoxContainer.new();left.custom_minimum_size.x=220;split.add_child(left)
 left.add_child(label("Review week",20,Color("#d9b97a")))
 archive=ArchiveBrowser.new();left.add_child(archive);archive.setup("Search W43 or budget")
 archive.size_flags_vertical=Control.SIZE_FILL;archive.items.custom_minimum_size.y=84;archive.entry_selected.connect(select_round)
 left.add_child(label("Applications",20,Color("#d9b97a")));claim_list=ItemList.new();claim_list.size_flags_vertical=Control.SIZE_EXPAND_FILL;claim_list.item_selected.connect(select_claim);left.add_child(claim_list)
 var right=VBoxContainer.new();split.add_child(right)
 right.add_child(label("Application dossier",22,Color("#d9b97a")))
 var brief=PanelContainer.new();brief.add_theme_stylebox_override("panel",preload("res://ledger_theme.gd").box(Color("#f4e6c7"),Color("#b59965"),Vector2(12,8)));right.add_child(brief)
 var brief_col=VBoxContainer.new();brief.add_child(brief_col)
 claim_summary=label("Select an application",17,Color("#292218"));brief_col.add_child(claim_summary)
 award_summary=label("",15,Color("#7a3936"));brief_col.add_child(award_summary)
 dossier=preload("res://evidence_paper.gd").new();dossier.custom_minimum_size.y=200;dossier.size_flags_vertical=Control.SIZE_EXPAND_FILL;right.add_child(dossier);dossier.setup()
 var row=HBoxContainer.new();right.add_child(row);var award_label=label("Award in whole pennies:");award_label.autowrap_mode=TextServer.AUTOWRAP_OFF;award_label.size_flags_horizontal=Control.SIZE_EXPAND_FILL;row.add_child(award_label)
 award=SpinBox.new();award.min_value=0;award.step=1;award.max_value=0;award.value_changed.connect(change);row.add_child(award);award.editable=false
 right.add_child(label("Two-week counterfactual",22,Color("#d9b97a")))
 outcomes=RichTextLabel.new();outcomes.custom_minimum_size.y=132;outcomes.size_flags_vertical=Control.SIZE_FILL;right.add_child(outcomes)
 var commands=HBoxContainer.new();root.add_child(commands)
 seal=Button.new();seal.text="AUTHORIZE SELECTED AWARDS";seal.disabled=true;seal.size_flags_horizontal=Control.SIZE_EXPAND_FILL;seal.pressed.connect(submit_review);commands.add_child(seal)
 admin_start=Button.new();admin_start.text="Begin 3-review administration";admin_start.disabled=true;admin_start.pressed.connect(begin_admin);commands.add_child(admin_start)
 admin_exit=Button.new();admin_exit.text="Return to one-shot archive";admin_exit.hide();admin_exit.pressed.connect(exit_admin);commands.add_child(admin_exit)
 status=label("Opening the actual relief docket…",16,Color("#d9b97a"));root.add_child(status)
func api(path:String,body=null):
 var method=HTTPClient.METHOD_GET if body==null else HTTPClient.METHOD_POST
 var headers=PackedStringArray([]) if body==null else PackedStringArray(["Content-Type: application/json"])
 if requests.request(base+"/api/"+path,headers,method,"" if body==null else JSON.stringify(body))!=OK:return {"error":"Docket unavailable"}
 var reply=await requests.request_completed
 if reply[0]!=HTTPRequest.RESULT_SUCCESS:return {"error":"Docket unavailable"}
 return JSON.parse_string(reply[3].get_string_from_utf8())
func key()->String:return seed_key+"|"+str(active.get("id",""))
func reload_rounds():
 busy=true;archive.set_busy(true);var r=await api("rounds");busy=false;archive.set_busy(false)
 if not r is Array:status.text="Docket unavailable.";return
 rounds=r;var rows:Array=[]
 for x in rounds:rows.append({"id":str(x.id),"label":"W"+str(int(x.week))+" · "+str(int(x.budget))+"d","completed":completed.has(seed_key+"|"+str(x.id))})
 archive.set_entries(rows)
 status.text="%d recorded reviews"%rounds.size();initialized=true
func select_round(i:int):
 if busy or not administration.is_empty() or i<0 or i>=rounds.size():return
 if str(active.get("id",""))==str(rounds[i].id):return
 busy=true;archive.set_busy(true);refresh();var r=await api("round?id="+str(rounds[i].id).uri_encode());busy=false;archive.set_busy(false);refresh()
 if not r is Dictionary or r.has("error"):status.text="Review unavailable.";return
 archive.set_active(str(r.id));show_review(r,true)
 admin_start.text="Administration completed · replay" if administration_progress.has(seed_key+"|"+str(r.id)) else "Begin 3-review administration"

func show_review(r:Dictionary,clear_results:bool):
 active=r;amounts.clear();selections.clear();claim_list.clear();dossier.show_document({});award.editable=false
 selecting=true;award.max_value=0;award.value=0;selecting=false
 if clear_results:outcomes.clear();last_result={}
 for h in active.get("households",[]):
  var id=str(int(h.recipient));amounts[id]=0;selections[id]=h;claim_list.add_item(str(h.document.title).replace("Relief application · ","")+" · 0d")
 if not active.get("households",[]).is_empty():claim_list.select(0);select_claim(0)
 refresh()
func selected_id()->String:
 var items=claim_list.get_selected_items()
 return str(int(active.households[items[0]].recipient)) if items.size()>0 and not active.is_empty() else ""
func select_claim(i:int):
 if i<0 or active.is_empty() or i>=active.households.size():return
 var h=active.households[i];var id=str(int(h.recipient));selecting=true
 dossier.show_document(h.document)
 var evidence={};for row in h.document.rows:evidence[str(row[0])]=str(int(row[1])) if str(row[0]) in ["Available cash (d)","Documented missed provisions"] and (row[1] is float or row[1] is int) else str(row[1])
 claim_summary.text="%s · %s | Cash %sd · missed provisions %s | Eligible maximum %dd"%[evidence.get("Resident","Recorded applicant"),evidence.get("Ward","Ward unknown"),evidence.get("Available cash (d)","—"),evidence.get("Documented missed provisions","—"),int(h.max)]
 award_summary.text="PROPOSED AWARD · %dd"%int(amounts[id])
 award.max_value=int(h.max);award.value=int(amounts[id]);award.editable=true;selecting=false
func change(v:float):
 if selecting:return
 var id=selected_id()
 if id.is_empty():return
 amounts[id]=int(v);award_summary.text="PROPOSED AWARD · %dd"%int(v);var i=claim_list.get_selected_items()[0]
 claim_list.set_item_text(i,str(selections[id].document.title).replace("Relief application · ","")+" · "+str(int(v))+"d");refresh()
func refresh():
 var total=0
 for x in amounts.values():total+=int(x)
 var budget=int(active.get("budget",0));chart.set_budget(budget,amounts.values())
 var running=not administration.is_empty()
 archive.set_busy(busy or running)
 seal.disabled=busy or active.is_empty() or total>budget
 admin_start.disabled=busy or active.is_empty() or running
 admin_exit.visible=running;admin_exit.disabled=busy
 admin_banner.visible=running
 if active.is_empty():claim_summary.text="No current application";award_summary.text=""
 if running:
  var stage="Complete" if administration.finished else "Review %d / %d"%[int(administration.period),int(administration.totalPeriods)]
  var steps:PackedStringArray=[]
  for i in range(int(administration.totalPeriods)):
   steps.append("R%d %s"%[i+1,"FILED" if i<administration.periods.size() else ("ACTIVE" if i+1==int(administration.period) and not administration.finished else "pending")])
  admin_banner.text="  /  ".join(steps)+"    |    %s · W%d · Treasury %dd · envelope %dd · paid %dd"%[stage,int(administration.week),int(administration.treasury),int(administration.envelope),int(administration.cumulativeSpent)]
  seal.text="AUTHORIZE AND ADVANCE TWO WEEKS"
 else:seal.text="AUTHORIZE SELECTED AWARDS"
 if not active.is_empty() and not busy:status.text="%d earmarked · %d unallocated"%[total,budget-total]
func state_text(p)->String:
 if p==null:return "Not paired · not in original city"
 return "Died" if p.dead else ("Departed" if p.departed else (("Hungry" if p.hungry else "Not recorded hungry")+" · "+str(int(p.cash))+"d"))
func submit_review():
 if busy or seal.disabled:return
 var allocations:Array=[]
 for k in amounts:
  if amounts[k]>0:allocations.append({"recipient":int(k),"amount":int(amounts[k])})
 if not administration.is_empty():
  await submit_admin(allocations);return
 busy=true;archive.set_busy(true);refresh();var r=await api("allocate",{"id":active.id,"allocations":allocations});busy=false;archive.set_busy(false);refresh()
 if not r is Dictionary or r.has("error"):status.text="Review rejected.";return
 last_result=r;outcomes.clear();outcomes.add_text("%dd paid · %dd remained in the treasury\n"%[int(r.spent),int(r.unused)])
 for h in r.history:
  outcomes.add_text("\nWEEK "+str(int(h.week))+" · without → with\n")
  for i in range(h.with.size()):
   var p=h.with[i];var q=h.without[i];outcomes.add_text(str(p.name)+": "+state_text(q)+" → "+state_text(p)+"\n")
 completed[key()]=true;var cfg=ConfigFile.new();cfg.set_value("review","completed",completed);cfg.set_value("review","administrations",administration_progress);cfg.save(PROGRESS)
 archive.mark_completed(str(active.id))
 status.text="Review completed against two actual future histories."

# A continuous committee session over the actual server-side state, rather
# than switching to independent archived review snapshots.
func begin_admin():
 if admin_start.disabled:return
 busy=true;refresh();var r=await api("administration/start",{"id":active.id});busy=false
 if not r is Dictionary or r.has("error"):refresh();status.text="Administration unavailable.";return
 administration=r;last_admin_result={};last_result={};outcomes.clear()
 show_review(r.review,false)
 render_administration()

func submit_admin(allocations:Array):
 busy=true;refresh()
 var r=await api("administration/advance",{"session":administration.session,"period":int(administration.period),"allocations":allocations})
 busy=false
 if not r is Dictionary or r.has("error"):refresh();status.text="Administration review rejected.";return
 administration=r;last_admin_result=r.periods.back()
 if r.finished:
  show_review({},false)
  administration_progress[seed_key+"|"+str(r.origin)]=true
  var cfg=ConfigFile.new();cfg.set_value("review","completed",completed);cfg.set_value("review","administrations",administration_progress);cfg.save(PROGRESS)
  status.text="Three actual reviews complete; six weeks continued."
 else:show_review(r.review,false)
 render_administration()

func render_completed_administration():
 # In the finished state there is no applicant; use the released actual
 # three-period records to show a completed docket rather than an empty paper.
 if not administration.finished or administration.periods.is_empty():return
 var period_budget=0;var paid:Array=[];var rows:Array=[]
 for p in administration.periods:
  period_budget+=int(p.budget);paid.append(int(p.spent))
 var recent=administration.periods.back();var final=recent.history.back()
 var baseline_hungry=0;var committee_hungry=0
 for p in final.without:
  if p!=null and p.hungry:baseline_hungry+=1
 for p in final.with:
  if p!=null and p.hungry:committee_hungry+=1
 claim_summary.text="Administration complete · %d reviews filed · W%d"%[administration.periods.size(),int(administration.week)]
 award_summary.text="ACTUAL AWARDS PAID · %dd"%int(administration.cumulativeSpent)
 chart.set_budget(period_budget,paid,true)
 rows.append(["Recorded hunger at W%d"%int(final.week),"Baseline %d · committee %d"%[baseline_hungry,committee_hungry]])
 rows.append(["End treasury","Baseline %dd · committee %dd"%[int(recent.baselineTreasuryAfterPeriod),int(recent.treasuryAfterPeriod)]])
 for p in administration.periods:
  rows.append(["Review %d · W%d–W%d"%[int(p.period),int(p.week),int(p.throughWeek)],"%dd paid / %dd available · %dd unused"%[int(p.spent),int(p.budget),int(p.unused)]])
 dossier.show_document({"title":"Completed administration · actual outcomes","source":"Committee record","asOf":{"week":administration.week},"rows":rows})

func render_administration():
 outcomes.clear()
 render_completed_administration()
 if not administration.periods.is_empty():
  var recent=administration.periods.back();var final=recent.history.back();var baseline_hungry=0;var committee_hungry=0
  for p in final.without:
   if p!=null and p.hungry:baseline_hungry+=1
  for p in final.with:
   if p!=null and p.hungry:committee_hungry+=1
  outcomes.add_text("LATEST FILE · W%d | recorded hunger: baseline %d · committee %d | end treasury: baseline %dd · committee %dd\n"%[int(final.week),baseline_hungry,committee_hungry,int(recent.baselineTreasuryAfterPeriod),int(recent.treasuryAfterPeriod)])
 outcomes.add_text("Comparison: "+str(administration.comparison)+"\n")
 for p in administration.periods:
  outcomes.add_text("\nREVIEW %d · W%d–W%d · %dd paid / %dd available · %dd unused\n"%[int(p.period),int(p.week),int(p.throughWeek),int(p.spent),int(p.budget),int(p.unused)])
  outcomes.add_text("Treasury: before %dd | after award %dd | end %dd | baseline end %dd\n"%[int(p.treasuryBefore),int(p.treasuryAfterAward),int(p.treasuryAfterPeriod),int(p.baselineTreasuryAfterPeriod)])
  for request in p.requested:outcomes.add_text("Requested resident #"+str(int(request.recipient))+" · "+str(int(request.amount))+"d\n")
  if p.grants.is_empty():outcomes.add_text("No additional grant paid.\n")
  for grant in p.grants:outcomes.add_text(str(grant.name)+" · "+str(int(grant.amount))+"d actual grant\n")
  for h in p.history:
   var baseline_hungry=0;var committee_hungry=0
   for person in h.without:
    if person!=null and person.hungry:baseline_hungry+=1
   for person in h.with:
    if person!=null and person.hungry:committee_hungry+=1
   outcomes.add_text("W%d · recorded hunger: baseline %d | committee %d\n"%[int(h.week),baseline_hungry,committee_hungry])
   for i in range(h.with.size()):
    var person=h.with[i];var comparison=h.without[i]
    outcomes.add_text(str(person.name)+": "+state_text(comparison)+" → "+state_text(person)+"\n")

func exit_admin():
 if busy or administration.is_empty():return
 var origin=str(administration.origin)
 administration={};last_admin_result={};show_review({},true)
 for i in range(rounds.size()):
  if str(rounds[i].id)==origin:await select_round(i);break
