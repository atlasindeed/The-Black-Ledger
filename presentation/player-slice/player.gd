extends Control
var campaign := ""
var view: Dictionary = {}
var focus_id := -1
var indoors := false
var repo: LineEdit
var trust: CheckBox
var node_path: LineEdit
var resume: LineEdit
var headline: Label
var subline: Label
var notice: Label
var site_label: Label
var ward_box: VBoxContainer
var sign_box: VBoxContainer
var image: TextureRect
var actions: Dictionary = {}
var feedback: Label
var available_images := {
 "street":preload("res://plates/street_corner.jpg"),
 "market":preload("res://plates/water_street.jpg"),
 "map":preload("res://plates/overview.jpg"),
 "room":preload("res://plates/room.svg")
}
func label(t: String, size: int=18) -> Label:
 var l:=Label.new()
 l.text=t
 l.add_theme_font_size_override("font_size",size)
 l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 return l
func btn(t:String,f:Callable)->Button:
 var b:=Button.new()
 b.text=t
 b.pressed.connect(f)
 b.custom_minimum_size.y=32
 return b
func _ready()->void:
 var margin:=MarginContainer.new()
 margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 for k in ["margin_left","margin_right","margin_top","margin_bottom"]: margin.add_theme_constant_override(k,18)
 add_child(margin)
 var column:=VBoxContainer.new()
 column.add_theme_constant_override("separation",10)
 margin.add_child(column)
 var title:=label("THE BLACK LEDGER   /   One day in Blackwater",30)
 title.add_theme_color_override("font_color",Color("#e5c58d"))
 column.add_child(title)
 var setup:=HBoxContainer.new()
 column.add_child(setup)
 repo=LineEdit.new();repo.placeholder_text="Trusted VCS checkout folder";repo.size_flags_horizontal=Control.SIZE_EXPAND_FILL;setup.add_child(repo)
 node_path=LineEdit.new();node_path.text="node";node_path.placeholder_text="Path to Node 22+";node_path.custom_minimum_size.x=110;setup.add_child(node_path)
 trust=CheckBox.new();trust.text="Trust local code";setup.add_child(trust)
 setup.add_child(btn("New life",invoke.bind("new","")))
 resume=LineEdit.new();resume.placeholder_text="Existing player campaign ID";resume.custom_minimum_size.x=245;setup.add_child(resume)
 setup.add_child(btn("Resume",resume_campaign))
 headline=label("Choose your trusted local game checkout, then start a new life.",24);column.add_child(headline)
 subline=label("Only your state, public frontage and remembered signs appear here.",16);column.add_child(subline)
 var main:=HBoxContainer.new();main.size_flags_vertical=Control.SIZE_EXPAND_FILL;main.add_theme_constant_override("separation",16);column.add_child(main)
 var left:=VBoxContainer.new();left.size_flags_horizontal=Control.SIZE_EXPAND_FILL;left.size_flags_stretch_ratio=2.7;main.add_child(left)
 image=TextureRect.new();image.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;image.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED;image.size_flags_vertical=Control.SIZE_EXPAND_FILL;image.texture=available_images["map"];left.add_child(image)
 notice=label("Illustrative artwork · not an exact city survey or population view.",15);left.add_child(notice)
 var right:=VBoxContainer.new();right.size_flags_horizontal=Control.SIZE_EXPAND_FILL;right.size_flags_stretch_ratio=1.0;right.custom_minimum_size.x=300;main.add_child(right)
 right.add_child(label("Public streets",22))
 ward_box=VBoxContainer.new();right.add_child(ward_box)
 right.add_child(label("Signs you've seen",22))
 sign_box=VBoxContainer.new();right.add_child(sign_box)
 site_label=label("",16);right.add_child(site_label)
 for spec in [["work","Ask for a shift"],["buybread","Buy bread · 3d"],["eat","Eat one portion"],["rentroom","Rent a room · 8d"],["sleep","Sleep eight hours"],["home","View home / street"],["refresh","Refresh save"]]:
  var b:=btn(spec[1],special.bind(spec[0]))
  actions[spec[0]]=b;right.add_child(b)
 feedback=label("",17);column.add_child(feedback)
 redraw()
func resume_campaign()->void:
 campaign=resume.text.strip_edges()
 invoke("refresh","")
func special(action:String)->void:
 if action=="home":
  indoors=not indoors;redraw();return
 invoke(action,str(focus_id) if action=="work" else "")
func clear(box:VBoxContainer)->void:
 for n in box.get_children():
  box.remove_child(n);n.queue_free()
func select_site(id:int)->void:
 focus_id=id;indoors=false;redraw()
func invoke(action:String,target:String)->void:
 if not trust.button_pressed or repo.text.strip_edges().is_empty():
  feedback.text="Choose and trust your own local checkout first.";return
 var args:=PackedStringArray([ProjectSettings.globalize_path("res://player_bridge.mjs"),"--trusted-checkout",repo.text,action])
 if action!="new": args.append(campaign)
 if not target.is_empty():args.append(target)
 var output:Array=[]
 var code:=OS.execute(node_path.text,args,output,false)
 if output.is_empty():
  feedback.text="Node didn't return a result. Check the executable path.";return
 var result=JSON.parse_string(str(output[0]))
 if not result is Dictionary or result.get("schema","")!="blackwater.player-result.v1":
  feedback.text="Invalid local bridge response.";return
 feedback.text=result.get("message","")
 if not result.has("view"):return
 campaign=result["campaign"];resume.text=campaign;view=result["view"]
 if action=="walk" or action=="new":focus_id=-1;indoors=false
 if action=="rentroom" and view["home"]["kind"]=="rented":indoors=true
 redraw()
func redraw()->void:
 clear(ward_box);clear(sign_box)
 for a in actions:actions[a].disabled=view.is_empty()
 if view.is_empty():return
 var p:Dictionary=view["person"];var t:Dictionary=view["clock"];var loc:Dictionary=view["location"];var home:Dictionary=view["home"]
 headline.text="%s · %d years   |   %s   |   %dd"%( [p["name"],p["age"],loc["name"],view["cash"]] )
 subline.text="Week %d · Day %d · %02d:%02d     |     Bread: %d     |     Home: %s (%s)"%[t["week"],t["day"],t["hour"],t["minute"],view["food_portions"],home["name"],home["kind"]]
 var here:=int(loc["id"])
 for w in view["districts"]:
  var id:=int(w["id"])
  if id==(here+1)%8 or id==(here+7)%8:
   ward_box.add_child(btn("Walk to "+w["name"]+" · 1h",invoke.bind("walk",str(id))))
 var selected:Dictionary={}
 var bakery_near=false
 for s in view["signs"]:
  if s["nearby"] and s["open"] and s["type"]=="bakery":bakery_near=true
  var b:=btn(s["name"]+(" · nearby" if s["nearby"] else " · remembered"),select_site.bind(int(s["id"])))
  sign_box.add_child(b)
  if int(s["id"])==focus_id:selected=s
 site_label.text="Select a sign to focus the view. No time passes." if selected.is_empty() else "%s · %s · %s; observed day %d"%( [selected["name"],selected["type"],"open" if selected["open"] else "closed",int(selected["seen_unit"])/96+1] )
 actions["work"].disabled=selected.is_empty() or not selected.get("nearby",false) or not selected.get("open",false)
 actions["buybread"].disabled=not bakery_near or int(view["cash"])<3
 actions["eat"].disabled=int(view["food_portions"])<1
 actions["rentroom"].disabled=home["kind"]=="rented" or int(view["cash"])<8
 actions["home"].disabled=here!=int(home["id"]) or home["kind"]!="rented"
 if outdoors_possible() and indoors:
  image.texture=available_images["room"];notice.text="Your rented room · illustrative furnishing, not recorded belongings."
 elif not selected.is_empty() and selected["nearby"] and selected["type"]=="bakery":
  image.texture=available_images["market"];notice.text=selected["name"]+" · observed sign; illustrative frontage."
 else:
  image.texture=available_images["street"];notice.text=loc["name"]+" · illustrative Victorian street; exact parcel geometry not modeled."
func outdoors_possible()->bool:
 return not view.is_empty() and view["home"]["kind"]=="rented" and view["home"]["id"]==view["location"]["id"]
