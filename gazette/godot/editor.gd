extends Control
const Newsprint=preload("res://newsprint.gd")
const ArchiveBrowser=preload("res://case_browser.gd")
var base="http://127.0.0.1:8766"
var seed_key="default"
var archive:VBoxContainer
var stories:ItemList
var page:Control
var status:Label
var scoreboard:RichTextLabel
var publish:Button
var add:Button
var remove:Button
var requests:HTTPRequest
var issues:Array=[]
var edition:Dictionary={}
var selected:Array=[]
var current:int=-1
var initialized=false
var busy=false
var last_result:Dictionary={}
var completed:Dictionary={}
var run_starts:Array=[]
var run_state:Dictionary={}
var run_button:Button
var run_panel:VBoxContainer
var prior_choice:OptionButton
var current_choice:OptionButton
var correction_choice:OptionButton
var prior_ids:Array=[]
var current_ids:Array=[]
var correction_ids:Array=[]
var run_review:Button
var run_status:Label
var edition_banner:Label
var story_preview:Label
const PROGRESS="user://gazette_progress.cfg"
func _ready():
 var args=OS.get_cmdline_user_args()
 for i in range(args.size()-1):
  if args[i]=="--port":base="http://127.0.0.1:"+str(int(args[i+1]))
  if args[i]=="--seed":seed_key=str(args[i+1])
 var cfg=ConfigFile.new()
 if cfg.load(PROGRESS)==OK:completed=cfg.get_value("issues","completed",{})
 requests=HTTPRequest.new();requests.timeout=8;add_child(requests)
 build()
 reload_issues()
func theme_make()->Theme:
 return preload("res://ledger_theme.gd").build("editorial",17)
func label(t:String,n:int=17,col:Color=Color("#f3e5c8"))->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.add_theme_font_size_override("font_size",n);l.add_theme_color_override("font_color",col);return l
func button(t:String,fn:Callable)->Button:
 var b=Button.new();b.text=t;b.pressed.connect(fn);return b
func build():
 theme=theme_make()
 var bg=ColorRect.new();bg.color=Color("#252b25");bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);add_child(bg)
 var margin=MarginContainer.new();margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);for_side(margin);add_child(margin)
 var col=VBoxContainer.new();col.add_theme_constant_override("separation",10);margin.add_child(col)
 col.add_child(label("BLACKWATER  /  EDITORIAL OFFICE",13,Color("#d9b97a")))
 col.add_child(label("The Gazette",36))
 var split=HSplitContainer.new();split.split_offset=340;split.size_flags_vertical=Control.SIZE_EXPAND_FILL;col.add_child(split)
 var left=VBoxContainer.new();left.custom_minimum_size.x=320;split.add_child(left)
 left.add_child(label("Weekly editions",21,Color("#d9b97a")))
 archive=ArchiveBrowser.new();left.add_child(archive);archive.setup("Search W43 or story count")
 archive.size_flags_vertical=Control.SIZE_FILL;archive.items.custom_minimum_size.y=96;archive.entry_selected.connect(select_issue)
 left.add_child(label("Correspondence tray",21,Color("#d9b97a")))
 stories=ItemList.new();stories.size_flags_vertical=Control.SIZE_EXPAND_FILL;stories.item_selected.connect(select_story);left.add_child(stories)
 story_preview=label("Select a headline to read its full title.",16);story_preview.custom_minimum_size.y=64;left.add_child(story_preview)
 var actions=HBoxContainer.new();left.add_child(actions);add=button("Set on page",add_current);remove=button("Remove",remove_current);actions.add_child(add);actions.add_child(remove)
 run_button=button("Start 3-week editor run",toggle_run);left.add_child(run_button)
 var right=VBoxContainer.new();split.add_child(right)
 edition_banner=label("Choose an archived edition",18,Color("#f5dfa9"));right.add_child(edition_banner)
 page=Newsprint.new();page.size_flags_vertical=Control.SIZE_EXPAND_FILL;right.add_child(page);page.setup()
 run_panel=VBoxContainer.new();right.add_child(run_panel)
 run_status=label("",14,Color("#d9b97a"));run_panel.add_child(run_status)
 var citation=HBoxContainer.new();run_panel.add_child(citation)
 prior_choice=OptionButton.new();prior_choice.size_flags_horizontal=Control.SIZE_EXPAND_FILL;prior_choice.clip_text=true;prior_choice.fit_to_longest_item=false;citation.add_child(prior_choice)
 current_choice=OptionButton.new();current_choice.size_flags_horizontal=Control.SIZE_EXPAND_FILL;current_choice.clip_text=true;current_choice.fit_to_longest_item=false;citation.add_child(current_choice)
 correction_choice=OptionButton.new();correction_choice.clip_text=true;correction_choice.fit_to_longest_item=false;run_panel.add_child(correction_choice);correction_choice.item_selected.connect(func(_i):trim_for_correction())
 run_review=button("Open final 13-week archive review",review_run);run_panel.add_child(run_review)
 run_panel.hide()
 status=label("Opening the city archive…",16,Color("#d9b97a"));col.add_child(status)
 publish=button("PUBLISH THIS EDITION",publish_current);col.add_child(publish)
 var brass=preload("res://ledger_theme.gd");publish.add_theme_stylebox_override("normal",brass.box(Color("#b99a5d"),Color("#f4d8a0"),Vector2(12,8)));publish.add_theme_stylebox_override("hover",brass.box(Color("#e2c68a"),Color("#f4d8a0"),Vector2(12,8)));publish.add_theme_color_override("font_color",Color("#2c241a"));publish.add_theme_color_override("font_hover_color",Color("#2c241a"))
 scoreboard=RichTextLabel.new();scoreboard.custom_minimum_size.y=96;scoreboard.scroll_active=true;col.add_child(scoreboard)
 refresh_controls()
func for_side(m:MarginContainer):
 for s in ["left","right","top","bottom"]:m.add_theme_constant_override("margin_"+s,18)
func key(w)->String:return seed_key+"|"+str(w)
func page_slots()->int:
 return maxi(0,int(edition.get("slots",0))-(1 if not run_state.is_empty() and correction_choice.selected>0 else 0))
func refresh_controls():
 if is_instance_valid(archive):archive.set_busy(busy or not run_state.is_empty())
 var n=page_slots()
 if is_instance_valid(run_button):
  run_button.disabled=busy or (run_state.is_empty() and not run_starts.has(int(edition.get("week",-1))))
  run_button.text="Exit editor run" if not run_state.is_empty() else "Start 3-week editor run"
  run_review.visible=not run_state.is_empty() and run_state.get("finished",false) and not run_state.get("reviewed",false)
  run_review.disabled=busy
  publish.text="COMMIT W%d EDITION"%int(edition.get("week",0)) if not run_state.is_empty() and not run_state.get("finished",false) else ("EDITOR RUN COMPLETE" if not run_state.is_empty() else "PUBLISH THIS EDITION")
  if run_state.is_empty():edition_banner.text="ARCHIVE EDITION · W%d"%int(edition.week) if not edition.is_empty() else "Choose an archived edition"
  elif run_state.get("finished",false):edition_banner.text="EDITOR RUN COMPLETE · W%d–W%d"%[int(run_state.start),int(run_state.week)]
  else:edition_banner.text="ACTIVE EDITION · W%d   |   STARTED W%d · archive locked"%[int(edition.week),int(run_state.start)]
 publish.disabled=busy or n==0 or selected.size()!=n
 add.disabled=busy or current<0 or selected.size()>=n or (current>=0 and selected.has(edition.stories[current].id))
 remove.disabled=busy or current<0 or not selected.has(edition.stories[current].id)
 if not busy and n>0:status.text="%d of %d front-page slots · order of selection determines lead headline"%[selected.size(),n]
func api(path:String,body=null):
 var method=HTTPClient.METHOD_GET if body==null else HTTPClient.METHOD_POST
 var headers=PackedStringArray([]) if body==null else PackedStringArray(["Content-Type: application/json"])
 var err=requests.request(base+"/api/"+path,headers,method,"" if body==null else JSON.stringify(body))
 if err!=OK:return {"error":"Local archive unavailable."}
 var r=await requests.request_completed
 if r[0]!=HTTPRequest.RESULT_SUCCESS:return {"error":"Local archive unavailable."}
 return JSON.parse_string(r[3].get_string_from_utf8())
func reload_issues():
 busy=true;refresh_controls();var a=await api("issues");busy=false;refresh_controls()
 if not a is Array:status.text="Archive unavailable.";return
 issues=a;var rows:Array=[]
 busy=true;refresh_controls();var starts=await api("run/starts");busy=false
 if starts is Array:
  for w in starts:run_starts.append(int(w))
 refresh_controls()
 for item in issues:rows.append({"id":str(int(item.week)),"label":"W"+str(int(item.week))+" · "+str(int(item.stories))+" public stories","completed":completed.has(key(item.week))})
 archive.set_entries(rows)
 status.text="%d actual crowded editions"%issues.size();initialized=true
func select_issue(i:int):
 if busy or not run_state.is_empty() or i<0 or i>=issues.size():return
 # Re-selecting the working edition is not a new draft.
 if int(edition.get("week",-1))==int(issues[i].week):return
 busy=true;refresh_controls();var v=await api("issue?week="+str(issues[i].week));busy=false;refresh_controls()
 if not v is Dictionary or v.has("error"):status.text="Edition unavailable.";return
 edition=v;archive.set_active(str(int(edition.week)));selected.clear();current=-1;last_result={};stories.clear();scoreboard.clear()
 for x in edition.stories:stories.add_item(str(x.title))
 redraw_page()
func select_story(i:int):
 current=i;update_story_preview();refresh_controls()
func update_story_preview():
 if current<0 or current>=edition.get("stories",[]).size():story_preview.text="Select a headline to read its full title.";return
 var story=edition.stories[current];story_preview.text=str(story.title)+"\n"+str(story.source)
func correction_text(item:Dictionary)->String:
 return "CORRECTION · W"+str(int(item.week))+" — The link between “"+str(item.priorHeadline)+"” and “"+str(item.currentHeadline)+"” was not established by the recorded sources."

func redraw_page():
 # A finished run has no current draft, but has the final issued evidence.
 # Reuse only the server's actual selected articles and recorded citation.
 if not run_state.is_empty() and run_state.get("finished",false):
  var last=run_state.published.back();var printed_correction=""
  if last.correction!=null:
   for earlier in run_state.published:
    if earlier.link!=null and earlier.link.id==last.correction:printed_correction=correction_text(earlier.link);break
  page.compose(int(last.week),last.selected,printed_correction,true)
  story_preview.text="Final issued front page · W%d · archived, not editable"%int(last.week)
  current_ids=[""];current_choice.clear();current_choice.add_item("Final issued page");current_choice.select(0)
  refresh_controls()
  return
 var items:Array=[]
 for id in selected:
  for x in edition.get("stories",[]):
   if x.id==id:items.append(x)
 update_story_preview()
 for i in range(stories.item_count):
  stories.set_item_tooltip(i,str(edition.stories[i].title)+"\n"+str(edition.stories[i].source))
  stories.set_item_text(i,("✓ " if selected.has(edition.stories[i].id) else "")+str(edition.stories[i].title))
 var correction=""
 if not run_state.is_empty() and correction_choice.selected>0:
  for item in run_state.openCorrections:
   if item.id==correction_ids[correction_choice.selected]:correction=correction_text(item)
 page.compose(int(edition.get("week",0)),items,correction)
 if not run_state.is_empty():
  var keep=current_ids[current_choice.selected] if current_choice.selected>=0 and current_choice.selected<current_ids.size() else ""
  current_ids=[""];current_choice.clear();current_choice.add_item("Current printed story")
  for x in items:
   current_ids.append(x.id);current_choice.add_item(str(x.title))
  current_choice.select(maxi(0,current_ids.find(keep)))
 refresh_controls()
func add_current():
 if current<0 or busy or selected.size()>=page_slots():return
 var id=edition.stories[current].id
 if not selected.has(id):selected.append(id)
 redraw_page()
func remove_current():
 if current<0 or busy:return
 selected.erase(edition.stories[current].id);redraw_page()
func publish_current():
 if busy or selected.size()!=page_slots():return
 if not run_state.is_empty():
  await commit_run();return
 busy=true;refresh_controls();var x=await api("publish",{"week":edition.week,"selected":selected});busy=false;refresh_controls()
 if not x is Dictionary or x.has("error"):status.text="Issue could not be published.";return
 last_result=x
 completed[key(edition.week)]=true;var cfg=ConfigFile.new();cfg.set_value("issues","completed",completed);cfg.save(PROGRESS)
 archive.mark_completed(str(int(edition.week)))
 status.text="Published · "+str(x.score)+" / "+str(x.possible)+" editorial score"
 scoreboard.clear()
 scoreboard.add_text("The next 13 weeks: "+str(x.method)+"\n")
 for s in x.stories:scoreboard.add_text(str(s.headline)+" — "+str(s.followups)+" related public developments.\n")
 scoreboard.add_text("Left on the desk:\n")
 for s in x.otherStories:scoreboard.add_text(str(s.headline)+" — "+str(s.followups)+" related developments.\n")

func toggle_run():
 if busy:return
 if not run_state.is_empty():
  run_state={};run_panel.hide();edition={};selected.clear();current=-1;stories.clear();scoreboard.clear();page.compose(0,[]);archive.set_active("");refresh_controls();status.text="Choose an archived edition.";return
 busy=true;refresh_controls();var x=await api("run/start",{"week":edition.week});busy=false
 if not x is Dictionary or x.has("error"):status.text="Cannot start editor run.";refresh_controls();return
 show_run(x)
func trim_for_correction():
 while selected.size()>page_slots():selected.pop_back()
 redraw_page()
func show_run(x:Dictionary):
 run_state=x;run_panel.show();edition={} if x.finished else x.current;selected.clear();current=-1;stories.clear();scoreboard.clear()
 prior_ids=[""];prior_choice.clear();prior_choice.add_item("Optional prior citation")
 correction_ids=[""];correction_choice.clear();correction_choice.add_item("No correction / full story space")
 for p in x.published:
  for item in p.selected:
   prior_ids.append(item.id);prior_choice.add_item("W"+str(int(p.week))+" · "+str(item.title))
  scoreboard.add_text("W%d · %d/%d significance through W%d"%[int(p.week),int(p.result.score),int(p.result.possible),int(p.result.throughWeek)])
  if p.link!=null:scoreboard.add_text(" · citation "+("verified" if p.link.accurate else "incorrect"))
  if p.correction!=null:scoreboard.add_text(" · correction printed")
  scoreboard.add_text("\n")
  for entry in p.followups:
   if entry.records.is_empty():continue
   for article in p.selected:
    if article.id==entry.id:scoreboard.add_text("  "+str(article.title)+"\n");break
   for record in entry.records:scoreboard.add_text("    W"+str(int(record.week))+" · "+str(record.title)+"\n")
 for item in x.openCorrections:
  correction_ids.append(item.id);correction_choice.add_item("Correct W"+str(int(item.week))+" citation (1 slot)")
 prior_choice.select(0);correction_choice.select(0)
 for item in edition.get("stories",[]):stories.add_item(str(item.title))
 prior_choice.disabled=x.finished or prior_ids.size()==1
 current_choice.disabled=x.finished or prior_ids.size()==1
 correction_choice.disabled=x.finished or correction_ids.size()==1
 var steps:PackedStringArray=[]
 for i in range(3):steps.append("W%d %s"%[int(x.start)+i,"PRINTED" if i<int(x.totals.publications) else ("ACTIVE" if i==int(x.totals.publications) else "pending")])
 run_status.text="  /  ".join(steps)+"    ·    %d citations verified · %d corrected · %d outstanding"%[int(x.totals.accurateLinks),int(x.totals.corrections),int(x.totals.unresolved)]
 scoreboard.add_text("Current archive cutoff W%d · significance %d/%d\n"%[int(x.throughWeek),int(x.totals.score),int(x.totals.possible)])
 scoreboard.add_text("Citation claims a shared recorded person or firm. Corrections take one page slot.")
 redraw_page()
 if x.finished:
  status.text="Archive review complete." if x.reviewed else "All editions printed. Open final hindsight review."
func commit_run():
 var link=null
 if prior_choice.selected>0 or current_choice.selected>0:
  if prior_choice.selected<=0 or current_choice.selected<=0:status.text="Choose both citation stories or neither.";return
  link={"prior":prior_ids[prior_choice.selected],"current":current_ids[current_choice.selected]}
 var correction=null if correction_choice.selected<=0 else correction_ids[correction_choice.selected]
 busy=true;refresh_controls()
 var x=await api("run/publish",{"id":run_state.id,"week":edition.week,"selected":selected,"link":link,"correction":correction})
 busy=false
 if not x is Dictionary or x.has("error"):refresh_controls();status.text="Edition was not committed.";return
 show_run(x)
func review_run():
 if busy or run_state.is_empty():return
 busy=true;refresh_controls();var x=await api("run/review",{"id":run_state.id});busy=false
 if not x is Dictionary or x.has("error"):refresh_controls();return
 show_run(x)
 completed[seed_key+"|run|"+str(int(x.start))]=true
 var cfg=ConfigFile.new();cfg.set_value("issues","completed",completed);cfg.save(PROGRESS)
