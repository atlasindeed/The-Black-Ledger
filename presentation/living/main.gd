extends Node3D

const Pose = preload("res://art/weighted_pose.gd")
var plates = JSON.parse_string(FileAccess.get_file_as_string("res://plates.json"))
var style = JSON.parse_string(FileAccess.get_file_as_string("res://cast.json"))
var ledger
var relief
var key = "life"
var plate_key = ""
var frame = {}
var stage = Node3D.new()
var camera = Camera3D.new()
var hud = CanvasLayer.new()
var desk = CanvasLayer.new()
var map_layer=CanvasLayer.new()
var city_map=preload("res://city_map.gd").new()
var daybook = preload("res://daybook.gd").new()
var models = {}
var gearVisuals = {}
var library = {}
var selected = -1
var roster_open = false
var shot = "wide"
var proof = false
var feedback = ""
var test_run = false
var supplied_save = ""
var campaign_profile = ""
var campaign_defs = JSON.parse_string(FileAccess.get_file_as_string("res://campaign-profiles.json"))
var campaign_checks = {}
var campaign_dialog: AcceptDialog
var campaign_saved_label: Label
var campaign_path_label: Label
var campaign_open_button: Button
var campaign_file_dialog: FileDialog

func _ready():
 add_child(stage)
 add_child(camera)
 var env = Environment.new()
 env.background_mode = Environment.BG_COLOR
 env.background_color = Color("f4e5c4")
 env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color = Color("d5e0ec")
 env.ambient_light_energy = 0.22
 env.fog_enabled = true
 env.fog_density = 0.010
 env.fog_light_color = Color("f4dfbf")
 camera.environment = env
 var sun = DirectionalLight3D.new()
 add_child(sun)
 sun.rotation_degrees = Vector3(-32,-53,0)
 sun.shadow_enabled = true
 sun.shadow_bias = 0.035
 sun.light_energy = 0.87
 var wash = CanvasLayer.new()
 add_child(wash)
 var paper = ColorRect.new()
 wash.add_child(paper)
 paper.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 paper.mouse_filter = Control.MOUSE_FILTER_IGNORE
 paper.material = ShaderMaterial.new()
 paper.material.shader = preload("res://ink.gdshader")
 hud.layer=3
 add_child(hud)
 desk.layer=4
 add_child(desk)
 var backdrop=ColorRect.new()
 backdrop.color=Color("101e24")
 desk.add_child(backdrop)
 backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 desk.add_child(daybook)
 daybook.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 daybook.order.connect(func(action,target):invoke("day-"+action,target))
 daybook.return_to_plate.connect(desk.hide)
 desk.hide()
 map_layer.layer=5
 add_child(map_layer)
 map_layer.add_child(city_map)
 city_map.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 city_map.walk_requested.connect(func(ward):invoke("day-walk",ward))
 city_map.return_requested.connect(func():map_layer.hide())
 map_layer.hide()
 make_campaign_selector()
 var args=OS.get_cmdline_user_args()
 if args.has("--ledger") or (args.is_empty() and FileAccess.file_exists("res://portable.txt")):
  ledger=preload("res://ledger.gd").new()
  add_child(ledger)
  if not ledger.setup(self,args):return
  if args.has("--check-exteriors"):
   get_tree().quit(0 if ledger.check_exteriors() else 1)
   return
  if args.has("--film"):
   await preload("res://film.gd").new().run(ledger,args)
   return
  if args.has("--relief") or args.has("--plate-study"):
   relief=preload("res://plate_light.gd").new()
   relief.attach(self,sun,paper)
  var ready_frame=invoke("resume")
  if args.has("--plate-study"):
   if not ready_frame:
    get_tree().quit(1)
    return
   await preload("res://plate_study.gd").new().run(self,args)
   return
  if args.has("--session-test") and OS.has_environment("LEDGER_TEST_DIR"):
   await ledger.verify_session(args)
   return
  if args.has("--record") or args.has("--smoke"):await ledger.replay()
  return
 var save_index=args.find("--life-save")
 if save_index>=0 and save_index+1<args.size():
  supplied_save=args[save_index+1]
  if not FileAccess.file_exists(supplied_save):
   feedback="Selected life save does not exist."
   supplied_save=""
   ui()
   return
 test_run=args.has("verify") or args.has("capture")
 proof=args.has("proof")
 for id in plates:
  if args.has(id): key=id
 if proof and key=="life":key="bakery"
 if not supplied_save.is_empty():key="life"
 invoke("proof" if proof else ("new" if test_run and supplied_save.is_empty() else "resume"))
 if test_run:
  if key=="life" and args.has("venue-proof"):await verify_venue_proof()
  elif key=="life" and args.has("campaign-profile"):await verify_campaign_profile()
  elif key=="life" and args.has("medical"):await verify_medical()
  elif key=="life" and args.has("private-counter"):await verify_private_counter()
  elif key=="life" and args.has("local-market"):await verify_local_market()
  elif key=="life" and args.has("wardrobe-purchase"):await verify_wardrobe_purchase(args)
  elif key=="life" and args.has("wardrobe-visual"):await verify_wardrobe_visual(args)
  elif key=="life" and args.has("possessions"):await verify_possessions()
  elif key=="life" and args.has("banking"):await verify_banking()
  elif key=="life" and args.has("development-map"):await verify_development_map(args)
  elif key=="life" and args.has("map"):await verify_map()
  elif key=="life" and args.has("imported"):await verify_imported()
  elif key=="life" and args.has("workplaces"):await verify_workplaces()
  elif key=="life":await verify_life()
  else:await verify(args)

func active_save_path():
 if ledger:return ledger.path
 if key=="life" and not supplied_save.is_empty():return supplied_save
 var variant=""
 if key=="life" and not campaign_profile.is_empty():variant="-"+campaign_profile
 return ProjectSettings.globalize_path("user://"+("test-" if test_run else "")+key+variant+".json")

func invoke(action, target=-1):
 var file=active_save_path()
 var output=[]
 var args=[ProjectSettings.globalize_path("res://bridge.mjs"),key,action,file,str(target)]
 if ledger:args.append(ledger.mode)
 elif key=="life":
  if not supplied_save.is_empty():args.append("existing")
  elif not campaign_profile.is_empty():
   args.append("profile")
   args.append(campaign_profile)
 var rc=OS.execute("node",args,output)
 var result=JSON.parse_string(output[0]) if rc==0 and output.size() else null
 if not result is Dictionary or result.has("error"):
  feedback=result.error if result is Dictionary else "Node 22+ required"
  if desk.visible:
   daybook.feedback.text=feedback
   if daybook.trade_sheet.visible:daybook.trade_receipt.text=feedback
   if daybook.outlet_sheet.visible:daybook.outlet_result.text=feedback
   if daybook.processor_sheet.visible:daybook.processor_receipt.text=feedback
   if daybook.input_sheet.visible:daybook.input_receipt.text=feedback
   if daybook.lesson_sheet.visible:daybook.lesson_receipt.text=feedback
  ui()
  return false
 feedback=result.get("receipt","")
 if key=="life" and not campaign_profile.is_empty() and action=="resume":
  var requested=campaign_profile.split("+")
  if campaign_defs.any(func(spec):return result.get("campaign",{}).get(spec.id,false)!=requested.has(spec.id)):
   feedback="Existing save retained its stored policy settings."
 if ledger:
  if action!="resume" and not frame.is_empty() and not desk.visible and not map_layer.visible:ledger.browser.turn_plate()
  ledger.browser.reset()
 frame=result
 if desk.visible:daybook.show_view(frame.player,feedback)
 if map_layer.visible:city_map.show_packet(frame.cityMap,feedback)
 selected=-1
 roster_open=false
 compose()
 return true

func mesh(asset,at,angle=0.0):
 if not library.has(asset):
  library[asset]=load("res://art/"+asset+".glb")
 var obj=library[asset].instantiate()
 stage.add_child(obj)
 obj.position=at
 obj.rotation.y=angle
 return obj

func point(v):
 return Vector3(v[0],v[1],v[2])

func compose():
 for n in stage.get_children(): n.free()
 models.clear()
 gearVisuals.clear()
 if ledger and frame.get("away",false):
  ledger.place()
  if relief:
   var type="market" if frame.street.market else "street"
   if stage.has_node("RegisteredCityView"):type="city"
   relief.place(type)
  ui()
  return
 if frame.get("away",false):
  ui()
  return
 plate_key=frame.get("plate",key)
 var cfg=plates[plate_key]
 assert(frame.schema=="blackwater.scene-frame.v1" and frame.template==cfg.scope.templateId)
 assert(frame.mode==("developer" if proof else "player"))
 set_dressing(cfg)
 for a in frame.actors:pose_actor(a,cfg)
 if relief:relief.place(plate_key)
 aim()

func set_dressing(cfg):
 for lamp in cfg.lamps:
  var fill=OmniLight3D.new()
  stage.add_child(fill)
  fill.position=point(lamp[0])
  fill.light_energy=lamp[1]
  fill.omni_range=lamp[2]
 if cfg.get("stageGround",false):
  var pavement=MeshInstance3D.new()
  var slab=PlaneMesh.new()
  slab.size=Vector2(20,18)
  pavement.mesh=slab
  var material=StandardMaterial3D.new()
  material.albedo_color=Color("706953")
  material.roughness=1.0
  pavement.material_override=material
  stage.add_child(pavement)
  pavement.position=Vector3(0,-0.012,0)
 for item in cfg.set:
  var part=mesh(item[0],point(item[1]),deg_to_rad(item[2]))
  part.scale=Vector3.ONE*item[3]
  for m in part.find_children("*","MeshInstance3D",true,false):
   if item.size()>4:
    m.visible=item[4] in m.name
   elif cfg.transforms.has(item[0]):
    var adjustment=cfg.transforms[item[0]]
    if "ground" in m.name: m.scale=point(adjustment.ground)
    else: m.position+=point(adjustment.pavilion)
   for word in cfg.hide:
    if word in m.name: m.visible=false
   for word in cfg.get("hideByAsset",{}).get(item[0],[]):
    if word in m.name:m.visible=false
   for prop in cfg.props:
    if prop in m.name: m.visible=frame.get(cfg.props[prop],0)>0

func pose_actor(a,cfg):
  var id=int(a.actorId)
  var pool=style.pool[a.look]
  var asset=style.named.get(str(id),pool[(id*17+int(id/7))%pool.size()])
  var anchor=a.get("artAnchor",a.anchor)
  var pos=Vector3(anchor[0],anchor[2],-anchor[1])+point(cfg.offset)
  var yaw=deg_to_rad(float(style.poses[a.pose][0])*(-1 if pos.x>0 else 1)+(id*37%31-15))
  if cfg.reverseEvery>0 and id%int(cfg.reverseEvery)==2: yaw+=PI*.77
  var body=mesh("actor-"+str(int(asset))+"-weighted",pos,yaw)
  models[id]=body
  gearVisuals[id]=apply_wardrobe(body,a.get("wardrobe",[]))
  var rig=Pose.new()
  var ok=rig.bind(body)
  assert(ok)
  rig.stand()
  var pose=style.poses[a.pose]
  rig.aim_child("lowerarm_r","hand_r",point(pose[1]))
  rig.aim_child("lowerarm_l","hand_l",point(pose[2]))
  rig._rotate_global(rig.skeleton.find_bone("spine_03"),Quaternion(Vector3.RIGHT,deg_to_rad(pose[3])))
  rig._rotate_global(rig.skeleton.find_bone("head"),Quaternion(Vector3.UP,deg_to_rad(id*23%31-15)))
  body.scale=Vector3.ONE*(0.98+float(id*29%8)/100.)

# Initial real material binding on the licensed ankle-boot mesh already in
# each rig. It changes only this instance, not the cached shared asset.
# Shape and accessory meshes are independent future bindings.
func apply_wardrobe(body:Node3D,wardrobe:Array)->Dictionary:
 var applied:Dictionary={}
 for piece in wardrobe:
  var visual:Dictionary=piece.get("visual",{})
  if visual.get("binding","")!="boot-material":continue
  var count=0
  for node in body.find_children("*","MeshInstance3D",true,false):
   if not "ankle_boot" in str(node.name).to_lower():continue
   for surface in node.mesh.get_surface_count():
    var original=node.get_active_material(surface)
    if original is StandardMaterial3D:
     var mat=original.duplicate() as StandardMaterial3D
     mat.albedo_color=Color(visual.color)
     mat.roughness=float(visual.roughness)
     node.set_surface_override_material(surface,mat)
     count+=1
  if count>0:applied[piece.variant]={"surfaces":count,"color":str(visual.color)}
 return applied

func aim():
 var cfg=plates[plate_key]
 if selected>=0:
  var body=models[selected]
  var target=body.position+Vector3.UP*1.43*body.scale.y
  camera.position=target+body.transform.basis*point(cfg.focus)
  camera.look_at(target)
  camera.fov=36
  for other in models.values():
   other.visible=other==body or camera.to_local(other.position).z < -1.5
 else:
  for other in models.values():other.visible=true
  var v=cfg.cameras[shot]
  camera.position=point(v[0])
  camera.look_at(point(v[1]))
  camera.fov=v[2]
 ui()

func row(y,h):
 var bg=ColorRect.new()
 bg.color=Color("101e24")
 bg.position=Vector2(0,y)
 bg.size=Vector2(1280,h)
 hud.add_child(bg)
 var line=HBoxContainer.new()
 line.position=Vector2(28,y)
 line.size=Vector2(1224,h)
 line.add_theme_constant_override("separation",14)
 hud.add_child(line)
 return line

func label(parent,t,size=16,expand=false):
 var l=Label.new()
 l.text=t
 l.add_theme_font_size_override("font_size",size)
 l.add_theme_color_override("font_color",Color("f3dfbc"))
 if expand:
  l.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  l.clip_text=true
 parent.add_child(l)
 return l

func button(parent,t,callback,active=false):
 var b=Button.new()
 b.text=t
 b.flat=true
 b.add_theme_color_override("font_color",Color("f2ba67" if active else "f5ecda"))
 b.pressed.connect(callback)
 parent.add_child(b)

func open_daybook():
 if proof or frame.is_empty():return
 daybook.focus_id=-1
 daybook.indoors=false
 daybook.show_view(frame.player,feedback)
 desk.show()

func open_city_map():
 if proof or frame.is_empty() or not frame.has("cityMap") or frame.cityMap==null:return
 city_map.show_packet(frame.cityMap,feedback)
 map_layer.show()
 city_map.focus_ward_picker()

# Every checked option uses precisely the engine's existing new-campaign flag.
# One independent file per selection, so returning to a campaign never resets it.
func make_campaign_selector():
 campaign_dialog=AcceptDialog.new()
 campaign_dialog.title="Your life · Campaign"
 campaign_dialog.min_size=Vector2i(650,390)
 campaign_dialog.get_ok_button().text="Close"
 add_child(campaign_dialog)
 var column=VBoxContainer.new()
 column.add_theme_constant_override("separation",12)
 campaign_dialog.add_child(column)
 campaign_saved_label=Label.new()
 campaign_saved_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 column.add_child(campaign_saved_label)
 var help=Label.new()
 help.text="Choose an independent full-world campaign. All optional policies are off by default. Existing files retain their saved policies."
 help.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 column.add_child(help)
 for spec in campaign_defs:
  var entry=CheckBox.new()
  entry.text=spec.label+"  ·  "+spec.flag
  entry.tooltip_text=spec.description
  campaign_checks[spec.id]=entry
  entry.toggled.connect(func(_checked):refresh_campaign_path())
  column.add_child(entry)
  var desc=Label.new()
  desc.text=spec.description
  desc.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  column.add_child(desc)
 campaign_path_label=Label.new()
 campaign_path_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 column.add_child(campaign_path_label)
 campaign_open_button=Button.new()
 campaign_open_button.pressed.connect(open_selected_campaign)
 column.add_child(campaign_open_button)
 var existing=Button.new()
 existing.text="Open existing terminal or living save…"
 existing.pressed.connect(func():campaign_file_dialog.popup_centered_ratio(0.7))
 column.add_child(existing)
 campaign_file_dialog=FileDialog.new()
 campaign_file_dialog.title="Open an existing Blackwater save"
 campaign_file_dialog.access=FileDialog.ACCESS_FILESYSTEM
 campaign_file_dialog.file_mode=FileDialog.FILE_MODE_OPEN_FILE
 campaign_file_dialog.filters=PackedStringArray(["*.json ; Saved campaigns","* ; Other save file"])
 add_child(campaign_file_dialog)
 campaign_file_dialog.file_selected.connect(open_existing_campaign)

func checked_campaign_profile():
 var ids=PackedStringArray()
 for spec in campaign_defs:
  if campaign_checks[spec.id].button_pressed:ids.append(spec.id)
 return "+".join(ids)

func refresh_campaign_path():
 if not is_instance_valid(campaign_path_label):return
 var profile=checked_campaign_profile()
 var variant="" if profile.is_empty() else "-"+profile
 var path="user://"+("test-" if test_run else "")+"life"+variant+".json"
 var exists=FileAccess.file_exists(path)
 campaign_path_label.text=path
 campaign_open_button.text="Resume this campaign" if exists else "Create this campaign"

func open_campaign_selector():
 if proof:return
 var current=[]
 for spec in campaign_defs:
  var enabled=frame.get("campaign",{}).get(spec.id,false)
  campaign_checks[spec.id].set_pressed_no_signal(enabled)
  var details=frame.get("campaignDetails",{}).get(spec.id,[])
  var status="On" if enabled else "Off"
  if not enabled and details.any(func(d):return d.enabled):
   var parts=[]
   for detail in details:parts.append(detail.label+" "+("On" if detail.enabled else "Off"))
   status="Partial ("+", ".join(parts)+")"
  current.append(spec.label+": "+status)
 campaign_saved_label.text="Current save: "+active_save_path().get_file()+"\n"+" / ".join(current) if not frame.is_empty() else "Choose a saved or new life."
 refresh_campaign_path()
 campaign_dialog.popup_centered()

func open_selected_campaign():
 var prior_profile=campaign_profile
 var prior_path=supplied_save
 var prior_key=key
 campaign_profile=checked_campaign_profile()
 supplied_save=""
 if navigate("life"):campaign_dialog.hide()
 else:
  campaign_profile=prior_profile
  supplied_save=prior_path
  key=prior_key
  campaign_saved_label.text=feedback
  ui()

func open_existing_campaign(path):
 if not FileAccess.file_exists(path):
  feedback="Selected life save does not exist."
  ui()
  return
 var prior_path=supplied_save
 var prior_profile=campaign_profile
 var prior_key=key
 supplied_save=path
 campaign_profile=""
 if navigate("life"):campaign_dialog.hide()
 else:
  supplied_save=prior_path
  campaign_profile=prior_profile
  key=prior_key
  campaign_saved_label.text=feedback
  ui()

func navigate(k):
 key=k
 shot="wide"
 return invoke("proof" if proof else "resume")

func focus_actor(id):
 if not models.has(id) or not frame.actors.any(func(a):return int(a.actorId)==id):return
 roster_open=false
 selected=id
 aim()

func roster_toggle():
 roster_open=not roster_open
 ui()

func roster_panel():
 var box=PanelContainer.new()
 box.position=Vector2(930,84)
 box.size=Vector2(325,600)
 var style_box=StyleBoxFlat.new()
 style_box.bg_color=Color("101e24")
 style_box.border_color=Color("b09058")
 style_box.set_border_width_all(1)
 style_box.content_margin_left=12
 style_box.content_margin_right=12
 style_box.content_margin_top=12
 style_box.content_margin_bottom=12
 box.add_theme_stylebox_override("panel",style_box)
 hud.add_child(box)
 var column=VBoxContainer.new()
 box.add_child(column)
 label(column,"PEOPLE IN VIEW",19)
 var scroll=ScrollContainer.new()
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 column.add_child(scroll)
 var list=VBoxContainer.new()
 list.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 scroll.add_child(list)
 var n=0
 for a in frame.actors:
  n+=1
  button(list,"%02d  %s · %s"%[n,a.label,a.activity.capitalize()],focus_actor.bind(int(a.actorId)))
 button(column,"Close",roster_toggle)

func change(view):
 roster_open=false
 selected=-1
 shot=view
 aim()

func ui():
 for n in hud.get_children():hud.remove_child(n);n.queue_free()
 if ledger:
  ledger.draw_card()
  return
 var top=row(0,64)
 label(top,"T H E   B L A C K   L E D G E R",18)
 label(top,"   /   "+("ART STUDY" if proof else ("YOUR LIFE" if key=="life" else "DEMO LIFE")),14,true)
 if not proof:
  button(top,"Daybook",open_daybook)
  button(top,"City map",open_city_map)
  button(top,"Campaign" if key=="life" else "Your life",open_campaign_selector if key=="life" else navigate.bind("life"),key=="life")
 for id in plates:
  if plates[id].get("demo",true):button(top,plates[id].tab+(" demo" if not proof else ""),navigate.bind(id),key==id)
 if frame.is_empty():
  label(top,feedback)
  return
 var c=frame.clock
 label(top,"     Day %d   ·   %02d:%02d"%[c.day,c.hour,c.minute],17)
 var bottom=row(708,92)
 if frame.get("away",false):
  var activity=frame.get("ownActivity","")
  var state_text="No authored view for this moment. Use Daybook." if key=="life" else "Continue your schedule to return."
  if activity:state_text=activity.capitalize()+" · "+state_text
  label(bottom,(feedback+"  " if feedback else "")+frame.title+"   /   "+state_text,16,true)
 else:
  var info=VBoxContainer.new()
  info.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  info.alignment=BoxContainer.ALIGNMENT_CENTER
  bottom.add_child(info)
  if selected>=0:
   var a=frame.actors.filter(func(x):return int(x.actorId)==selected)[0]
   label(info,a.label+"   /   "+a.activity.capitalize(),22)
   label(info,a.detail if not feedback else feedback,14)
   if a.meet:button(bottom,"Introduce yourself",invoke.bind("meet",selected),true)
   button(bottom,"Return",change.bind(shot))
  else:
   label(info,frame.title+"    ·    "+str(frame.actors.size())+" in view"+("   ·   "+str(frame.omitted)+" off frame" if frame.omitted else ""),22)
   var caption=plates[plate_key].get("caption","Select a figure or architecture   /   Illustrative staging")
   if shot=="building":caption=frame.get("district","")+"   /   "+frame.title+"   ·   "+("Workplace" if frame.has("site") else "Public gathering")
   if frame.has("loaves"):caption="%d bread portions in stock   /   Illustrative display"%frame.loaves
   label(info,feedback if feedback else caption,14)
   for view in ["wide","room","building"]:button(bottom,view.capitalize(),change.bind(view),shot==view)
   if not proof:button(bottom,"People",roster_toggle,roster_open)
   if frame.get("canBuy",false):button(bottom,"Bread · 3d",invoke.bind("bread"))
 if not proof:
  if key=="life":
   button(bottom,"Market",invoke.bind("day-market"))
   button(bottom,"4 hours",invoke.bind("day-wait4h"))
  button(bottom,"15 min  →",invoke.bind("step"),true)
  button(bottom,"Resume",invoke.bind("resume"))
 if roster_open and not frame.get("away",false):roster_panel()

func _unhandled_input(event):
 if map_layer.visible:
  if event.is_action_pressed("ui_cancel"):map_layer.hide()
  return
 if desk.visible:
  if event.is_action_pressed("ui_cancel"):desk.hide()
  return
 if ledger and not frame.is_empty() and ledger.browser.hit(event):return
 if frame.is_empty() or frame.get("away",false):return
 if event.is_action_pressed("ui_cancel"): change(shot)
 if event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
  if selected>=0:change(shot);return
  var nearest=INF
  for id in models:
   var center=models[id].position+Vector3.UP*.86
   if camera.is_position_behind(center):continue
   var screen=camera.unproject_position(center)
   var h=screen.distance_to(camera.unproject_position(center+Vector3.UP*.84))
   var d=event.position-screen
   var dist=camera.position.distance_to(center)
   if abs(d.y)<h and abs(d.x)<h*.42 and dist<nearest:
    nearest=dist
    selected=id
  if selected<0:shot="building"
  aim()

func capture(tag):
 for i in 3:await get_tree().process_frame
 get_viewport().get_texture().get_image().save_png("/tmp/"+tag+".png")

func verify(args):
 await get_tree().process_frame
 await get_tree().process_frame
 if frame.is_empty() or models.is_empty():get_tree().quit(1);return
 var original=frame.duplicate(true)
 var tag=key+("-proof" if proof else "")
 if args.has("capture"):await capture(tag)
 var target=int(plates[key].subject)
 if proof:
  selected=target
  aim()
 else:
  var click=InputEventMouseButton.new()
  click.button_index=MOUSE_BUTTON_LEFT
  click.pressed=true
  click.position=camera.unproject_position(models[target].position+Vector3.UP*1.32)
  _unhandled_input(click)
  print("Pick ",click.position," = ",selected)
  assert(selected==target)
 if args.has("capture"):await capture(tag+"-focus")
 change("room")
 change("building")
 change("wide")
 if not proof:
  open_daybook()
  assert(daybook.view.clock.unit==original.clock.unit)
  daybook.return_to_plate.emit()
  assert(not desk.visible)
  invoke("resume")
  assert(frame==original)
  if args.has("capture"):await capture(tag+"-resumed")
  invoke("meet" if key=="market" else "bread",target)
  assert(frame.get("away",false) and not feedback.is_empty())
  print(feedback)
  var after=frame.clock.unit
  invoke("step")
  assert(frame.clock.unit==after+1 and not models.is_empty())
  if key=="market":
   assert(frame.actors.any(func(a):return a.actorId==target and a.label!="A stranger" and not a.meet))
 print("PASS ",tag," ",original.actors.size())
 get_tree().quit()

# A single real save: begin with sixpence, reach bakery and then market.
# Uses the exact same bridge and public controls as the player.
func verify_life():
 await get_tree().process_frame
 assert(frame.player.cash==6 and frame.away and key=="life")
 invoke("day-walk","3")
 invoke("day-work","12")
 invoke("day-work","12")
 invoke("day-apply","12")
 invoke("day-rentroom")
 invoke("day-sleep")
 for i in 3:invoke("day-wait4h")
 invoke("step")
 assert(plate_key=="bakery" and frame.actors.size()==2)
 if OS.get_cmdline_user_args().has("capture"):await capture("connected-life-bakery")
 var before=frame.clock.unit
 var cash=frame.player.cash
 invoke("bread")
 assert(frame.player.cash==cash-3 and frame.clock.unit==before+2)
 invoke("day-eat")
 # Advance through real time, not through a second scenario/save.
 for i in 40:
  if frame.clock.day>=7:break
  if frame.clock.hour>=20 or frame.clock.hour<5:invoke("day-sleep")
  else:invoke("day-wait4h")
 assert(frame.clock.day==7)
 invoke("day-wait4h")
 invoke("day-market")
 for i in 12:
  invoke("step")
  if not frame.get("away",false) and plate_key=="market" and frame.actors.size()>=40:break
 assert(plate_key=="market" and frame.actors.size()==40 and not frame.get("away",false))
 assert(frame.player.cash==cash-3 and frame.player.home.kind=="rented")
 if OS.get_cmdline_user_args().has("capture"):await capture("connected-life-market")
 var saved=frame.duplicate(true)
 invoke("resume")
 assert(frame==saved)
 var eligible=frame.actors.filter(func(a):return a.meet and int(a.actorId)==int(plates.market.subject))
 assert(eligible.size()==1)
 var target=int(eligible[0].actorId)
 var click=InputEventMouseButton.new()
 click.button_index=MOUSE_BUTTON_LEFT
 click.pressed=true
 click.position=camera.unproject_position(models[target].position+Vector3.UP*1.32)
 _unhandled_input(click)
 # A person can be partly occluded at a different clock time. The people
 # panel selects an exact present actor without faking physical visibility.
 if selected!=target:
  change("wide")
  roster_toggle()
  assert(roster_open and frame==saved)
  focus_actor(target)
 assert(selected==target and frame.clock.unit==saved.clock.unit)
 if OS.get_cmdline_user_args().has("capture"):await capture("connected-life-market-person")
 invoke("meet",target)
 assert(not feedback.is_empty() and frame.away)
 invoke("step")
 assert(frame.actors.any(func(a):return a.actorId==target and a.label!="A stranger"))
 print("PASS single life ",frame.clock.day,":",frame.clock.hour,":",frame.clock.minute," market ",frame.actors.size()," cash ",frame.player.cash," ",feedback)
 get_tree().quit()


func verify_workplaces():
 await get_tree().process_frame
 for spec in [["railway",4,10,"site:4:01"],["mill",6,11,"site:6:00"]]:
  invoke("new")
  assert(frame.player.cash==6 and frame.away)
  for dst in range(3,int(spec[1])+1):invoke("day-walk",str(dst))
  invoke("day-work",str(spec[2]))
  invoke("day-work",str(spec[2]))
  invoke("day-apply",str(spec[2]))
  invoke("day-rentroom")
  invoke("day-sleep")
  for i in 3:invoke("day-wait4h")
  invoke("step")
  assert(plate_key==spec[0] and frame.site==spec[3] and frame.actors.size()==2)
  assert(models.size()==2)
  if OS.get_cmdline_user_args().has("capture"):await capture("connected-"+spec[0])
  var packet=frame.duplicate(true)
  change("building")
  roster_toggle()
  focus_actor(int(plates[plate_key].subject))
  assert(selected==int(plates[plate_key].subject))
  assert(frame==packet)
  change("wide")
  invoke("resume")
  assert(frame==packet)
  print("PASS actual workplace ",spec[0]," ",frame.site," cast ",frame.actors.size()," day ",frame.clock.day)
 get_tree().quit()


func verify_campaign_profile():
 await get_tree().process_frame
 var all_enabled={}
 var all_disabled={}
 for spec in campaign_defs:
  all_enabled[spec.id]=true
  all_disabled[spec.id]=false
 if not supplied_save.is_empty():
  var imported=frame.duplicate(true)
  assert(frame.campaign.values().any(func(v):return v) and frame.clock.unit>0)
  open_campaign_selector()
  for spec in campaign_defs:assert(campaign_checks[spec.id].button_pressed==frame.campaign[spec.id])
  campaign_dialog.hide()
  invoke("resume")
  assert(frame==imported)
  print("PASS native --life-save actual profile · unit ",frame.clock.unit," · ",frame.campaign," · unchanged")
  get_tree().quit()
  return
 assert(frame.player.cash==6 and frame.campaign==all_disabled)
 var unit=frame.clock.unit
 var combos=[[],["physical-provisions"],["voluntary-work"],["physical-provisions","voluntary-work"],["teacher-development"],["proprietor-choice"],all_enabled.keys()]
 for combo in combos:
  var campaign=hud.find_children("*","Button",true,false).filter(func(b):return b.text=="Campaign")[0]
  campaign.pressed.emit()
  assert(campaign_dialog.visible)
  var expected={}
  for spec in campaign_defs:
   campaign_checks[spec.id].button_pressed=combo.has(spec.id)
   expected[spec.id]=combo.has(spec.id)
  campaign_open_button.pressed.emit()
  assert(not campaign_dialog.visible and frame.clock.unit==unit)
  assert(frame.campaign==expected)
  var packet=frame.duplicate(true)
  invoke("resume")
  assert(frame==packet)
  print("PASS native selector ",frame.campaign," · ",active_save_path().get_file()," · save and reload unchanged")
 var args=OS.get_cmdline_user_args()
 var fixture_index=args.find("--campaign-fixture")
 assert(fixture_index>=0 and fixture_index+1<args.size())
 var fixture=args[fixture_index+1]
 open_campaign_selector()
 campaign_file_dialog.file_selected.emit(fixture)
 assert(not campaign_dialog.visible and supplied_save==fixture and frame.campaign==all_enabled)
 var imported=frame.duplicate(true)
 assert(frame.clock.unit>unit)
 invoke("resume")
 assert(frame==imported)
 print("PASS native existing terminal save · unit ",frame.clock.unit," · same selected path")
 get_tree().quit()

func verify_imported():
 await get_tree().process_frame
 assert(not frame.get("away",false) and plates[plate_key].binding.get("ownWork",false) and frame.actors.size()>=1)
 if OS.get_cmdline_user_args().has("capture"):await capture("connected-"+plate_key)
 var packet=frame.duplicate(true)
 var target=int(frame.actors[0].actorId)
 roster_toggle()
 focus_actor(target)
 assert(selected==target and frame==packet)
 change("wide")
 invoke("resume")
 assert(frame==packet and not supplied_save.is_empty())
 print("PASS imported actual workplace ",plate_key," ",frame.title," ",frame.site," cast ",frame.actors.size())
 get_tree().quit()

func verify_development_map(args:PackedStringArray):
 await get_tree().process_frame
 assert(not supplied_save.is_empty())
 var ix=args.find("--development-stage")
 assert(ix>=0 and ix+1<args.size())
 var stage=args[ix+1]
 var expected_count=65 if stage=="own-recorded-completion" else 64
 assert(frame.cityMap.registeredShellCount==expected_count and frame.player.development.size()==1)
 var d=frame.player.development[0]
 assert(d.stage==stage)
 var frozen=frame.duplicate(true)
 open_city_map()
 assert(map_layer.visible and city_map.shell_caption().begins_with(str(expected_count)+" registered"))
 var selectable=city_map.selectable_records()
 if d.registered:
  assert(d.siteId=="site:4:development-01" and not frame.cityMap.has("developmentPlots"))
 else:
  assert(frame.cityMap.developmentPlots.size()==1 and not d.has("siteId"))
 city_map.select_plot_at(city_map.project(d.center))
 var selected=city_map.selected_record()
 assert(city_map.record_key(selected)==(d.siteId if d.registered else d.parcelId))
 assert(selected.get("development",selected).stage==stage)
 assert(frame==frozen)
 map_layer.hide()
 open_daybook()
 assert(desk.visible and daybook.development_note.visible)
 assert(daybook.development_note.text.contains("not a shell") if not d.registered else daybook.development_note.text.contains("Recorded completed shell"))
 assert(frame==frozen)
 desk.hide()
 invoke("resume")
 assert(frame==frozen)
 print("PASS imported actual development map · ",stage," · ",expected_count," registered physical shells · local/own record · no time advanced")
 get_tree().quit()

func verify_map():
 await get_tree().process_frame
 assert(frame.player.cash==6 and frame.cityMap.registeredShellCount==64)
 open_city_map()
 assert(map_layer.visible)
 var unit=frame.clock.unit
 var p=frame.cityMap.plots.filter(func(x):return x.siteId=="site:3:01")[0]
 city_map.select_plot_at(city_map.project(p.center))
 assert(city_map.selected_site=="site:3:01" and frame.clock.unit==unit)
 assert(not city_map.selected_record().has("observed"))
 assert(city_map.can_walk())
 city_map.request_walk()
 assert(frame.player.location.id==3 and frame.clock.unit==unit+4)
 var observed=frame.cityMap.plots.filter(func(x):return x.siteId=="site:3:01")[0]
 assert(observed.observed.name=="Cobb Bakery")
 city_map.select_plot_at(city_map.project(observed.center))
 assert(city_map.selected_record().observed.name=="Cobb Bakery")
 var frozen=frame.duplicate(true)
 map_layer.hide()
 open_city_map()
 assert(frame==frozen)
 print("PASS city map: 64 shells, knowledge gated, one genuine hour walk")
 get_tree().quit()

func verify_banking():
 await get_tree().process_frame
 assert(frame.player.cash==6 and frame.player.savings.balance==0)
 invoke("day-sleep")
 open_daybook()
 daybook.actions["savingsdesk"].pressed.emit()
 assert(frame.clock.unit==40 and frame.player.savings.available and frame.player.cash==6)
 daybook.banking_amount.value=3
 assert(not daybook.actions["bankdeposit"].disabled)
 daybook.actions["bankdeposit"].pressed.emit()
 assert(frame.clock.unit==44 and frame.player.cash==3 and frame.player.savings.balance==3)
 daybook.banking_amount.value=2
 assert(not daybook.actions["bankwithdraw"].disabled)
 daybook.actions["bankwithdraw"].pressed.emit()
 assert(frame.clock.unit==48 and frame.player.cash==5 and frame.player.savings.balance==1)
 var saved=frame.duplicate(true)
 saved.erase("receipt")
 invoke("resume")
 var resumed=frame.duplicate(true)
 resumed.erase("receipt")
 assert(resumed==saved)
 print("PASS actual banking controls: deposited 3d, withdrew 2d, saved 1d, cash 5d, exact reload")
 get_tree().quit()


func verify_possessions():
 await get_tree().process_frame
 assert(frame.player.possessions.is_empty() and frame.player.footwear.available)
 var cash=frame.player.cash
 var unit=frame.clock.unit
 open_daybook()
 daybook.actions["possessions"].pressed.emit()
 assert(daybook.possessions_panel.visible and not daybook.actions["buyshoes"].disabled)
 daybook.actions["buyshoes"].pressed.emit()
 assert(frame.player.cash==cash-7 and frame.clock.unit==unit+2)
 assert(frame.player.possessions.size()==1 and frame.player.possessions[0].equipped)
 var item=frame.player.possessions[0].id
 assert(not daybook.actions["putawayitem"].disabled)
 daybook.actions["putawayitem"].pressed.emit()
 assert(frame.clock.unit==unit+3 and frame.player.possessions[0].id==item and not frame.player.possessions[0].equipped)
 daybook.actions["equipitem"].pressed.emit()
 assert(frame.clock.unit==unit+4 and frame.player.possessions[0].id==item and frame.player.possessions[0].equipped)
 var saved=frame.duplicate(true)
 saved.erase("receipt")
 invoke("resume")
 var resumed=frame.duplicate(true)
 resumed.erase("receipt")
 assert(resumed==saved)
 print("PASS actual ownership controls: bought real footwear, removed and equipped same ID, exact reload ",item)
 get_tree().quit()


func verify_wardrobe_purchase(args:Array):
 await get_tree().process_frame
 var product=str(args[args.find("--product")+1])
 var selected:Dictionary={}
 for x in frame.player.wardrobe.offers:
  if x.product==product:selected=x;break
 assert(not selected.is_empty() and selected.available and selected.stock>0)
 var cash=frame.player.cash
 var unit=frame.clock.unit
 var count=frame.player.possessions.size()
 open_daybook()
 daybook.actions["possessions"].pressed.emit()
 var index=-1
 for i in daybook.gear_shop.item_count:
  if daybook.gear_shop.get_item_metadata(i)==product:index=i;break
 assert(index>=0)
 daybook.gear_shop.select(index)
 daybook.gear_shop.item_selected.emit(index)
 assert(not daybook.actions["buygear"].disabled)
 daybook.actions["buygear"].pressed.emit()
 assert(frame.player.cash==cash-selected.price and frame.clock.unit==unit+2)
 assert(frame.player.possessions.size()==count+1)
 var owned:Dictionary=frame.player.possessions.back()
 assert(owned.kind==product and owned.equipped and owned.variant==selected.variant)
 var saved=frame.duplicate(true)
 saved.erase("receipt")
 invoke("resume")
 var resumed=frame.duplicate(true)
 resumed.erase("receipt")
 assert(resumed==saved)
 print("PASS actual wardrobe purchase ",product," ",owned.id," cash ",frame.player.cash," exact resume")
 get_tree().quit()

func assert_boot_material(player_id:int,variant:String):
 assert(not frame.get("away",false) and models.has(player_id))
 assert(gearVisuals.get(player_id,{}).has(variant))
 var applied:Dictionary=gearVisuals[player_id][variant]
 assert(int(applied.surfaces)>0)
 var confirmed=0
 for node in models[player_id].find_children("*","MeshInstance3D",true,false):
  if not "ankle_boot" in str(node.name).to_lower():continue
  for surface in node.mesh.get_surface_count():
   var mat=node.get_surface_override_material(surface)
   if mat is StandardMaterial3D and mat.albedo_color.is_equal_approx(Color(applied.color)):
    assert(mat!=node.mesh.surface_get_material(surface))
    confirmed+=1
 assert(confirmed==int(applied.surfaces))
 print("PASS actual equipped boot mesh material ",variant," actor ",player_id," surfaces ",applied.surfaces," color ",applied.color)

func verify_wardrobe_visual(args:Array):
 await get_tree().process_frame
 var variant=str(args[args.find("--variant")+1])
 var player_id=int(args[args.find("--actor")+1])
 assert_boot_material(player_id,variant)
 if args.has("--swap"):
  var target={}
  for x in frame.player.possessions:
   if x.variant=="stout-work-boots":target=x;break
  assert(not target.is_empty() and not target.equipped)
  open_daybook()
  daybook.actions["possessions"].pressed.emit()
  var picked=-1
  for i in daybook.possessions_list.item_count:
   if daybook.possessions_list.get_item_metadata(i)==target.id:picked=i;break
  assert(picked>=0)
  daybook.possessions_list.select(picked)
  daybook.possessions_list.item_selected.emit(picked)
  assert(not daybook.actions["equipitem"].disabled)
  var unit=frame.clock.unit
  daybook.actions["equipitem"].pressed.emit()
  assert(frame.clock.unit==unit+1)
  assert(frame.player.possessions.any(func(x):return x.id==target.id and x.equipped))
  assert(frame.player.possessions.any(func(x):return x.variant=="polished-dress-boots" and not x.equipped))
  daybook.return_to_plate.emit()
  for i in 12:
   if not frame.get("away",false) and models.has(player_id):break
   invoke("step")
  assert_boot_material(player_id,"stout-work-boots")
 get_tree().quit()

func verify_local_market():
 await get_tree().process_frame
 open_daybook()
 assert(frame.player.cash==6)
 daybook.actions["market"].pressed.emit()
 daybook.actions["sleep"].pressed.emit()
 daybook.actions["localmarket"].pressed.emit()
 await get_tree().process_frame
 assert(daybook.trade_sheet.visible and daybook.selected_seller==12)
 assert(daybook.actions["localbuy"].disabled)
 daybook.actions["inspectcounter"].pressed.emit()
 assert(frame.clock.unit==37 and daybook.selected_terms().ask==3)
 daybook.trade_quantity.value=2
 assert(not daybook.actions["localbuy"].disabled)
 daybook.actions["localbuy"].pressed.emit()
 assert(frame.player.cash==0 and frame.player.food_portions==2)
 assert(daybook.actions["localbuy"].disabled)
 daybook.trade_quantity.value=1
 assert(not daybook.actions["localsell"].disabled)
 daybook.actions["localsell"].pressed.emit()
 assert(frame.clock.unit==41 and frame.player.cash==2 and frame.player.food_portions==1)
 var saved=frame.player.duplicate(true)
 invoke("resume")
 assert(saved==frame.player and "Cobb Bakery" in daybook.trade_receipt.text)
 if OS.get_cmdline_user_args().has("capture"):await capture("market-receipt")
 print("PASS actual local counter · ",daybook.trade_receipt.text," · exact reload")
 get_tree().quit()

func verify_private_counter():
 await get_tree().process_frame
 open_daybook()
 daybook.actions["localmarket"].pressed.emit()
 assert(daybook.selected_seller==1 and daybook.selected_terms().is_empty())
 daybook.actions["inspectcounter"].pressed.emit()
 var t=daybook.selected_terms()
 assert(t.item=="opium" and t.law!="licensed")
 var opening=frame.player.cash
 assert(not daybook.actions["localbuy"].disabled)
 daybook.actions["localbuy"].pressed.emit()
 assert(frame.player.cash==opening-t.ask and daybook.selected_terms().owned==1)
 assert(frame.player.carrying.used==1 and not daybook.actions["localsell"].disabled)
 if OS.get_cmdline_user_args().has("capture"):await capture("market-trade")
 daybook.actions["localsell"].pressed.emit()
 assert(frame.player.cash==opening-t.ask+t.bid and frame.player.carrying.used==0)
 var saved=frame.player.duplicate(true)
 invoke("resume")
 assert(saved==frame.player)
 print("PASS actual private counter · ",daybook.trade_receipt.text," · exact reload")
 get_tree().quit()

# Use a fresh ordinary save prepared by medical-replay.mjs --prepare.
# The actual button shares the same production bridge as other daybook orders.
func verify_medical():
 await get_tree().process_frame
 open_daybook()
 assert(frame.player.medical.available)
 daybook.actions["medical"].pressed.emit()
 assert(daybook.clinic_panel.visible and not daybook.actions["consultclinic"].disabled)
 var cash=int(frame.player.cash)
 var now=int(frame.player.clock.unit)
 daybook.actions["consultclinic"].pressed.emit()
 assert(int(frame.player.cash)==cash-4 and int(frame.player.clock.unit)==now+4)
 assert(daybook.actions["consultclinic"].disabled and daybook.clinic_receipt.text.contains("Forest Todd"))
 var saved=JSON.stringify(frame.player)
 invoke("resume")
 assert(saved==JSON.stringify(frame.player))
 if OS.get_cmdline_user_args().has("capture"):await capture("medical-receipt")
 print("PASS actual daybook medical service · ",daybook.clinic_receipt.text," · exact reload")
 get_tree().quit()


func verify_venue_proof():
 await get_tree().process_frame
 if int(frame.player.clock.unit)==0:
  open_city_map()
  city_map.selected_ward=1
  assert(city_map.can_walk())
  city_map.request_walk()
  map_layer.hide()
 open_daybook()
 assert(desk.visible and daybook.venue_panel.visible)
 assert(frame.player.cash==6 and frame.player.clock.unit==4)
 for action in ["shift","shift","affiliation","appointment"]:
  assert(not daybook.actions["venue-observe"].disabled)
  daybook.actions["venue-observe"].pressed.emit()
  assert(not daybook.actions["venue-"+action].disabled)
  daybook.actions["venue-"+action].pressed.emit()
  print("NATIVE_VENUE ",action," cash=",frame.player.cash," unit=",frame.player.clock.unit)
 assert(frame.player.cash==31 and frame.player.clock.unit==68)
 daybook.actions["rentroom"].pressed.emit()
 assert(frame.player.cash==23 and frame.player.home.kind=="rented")
 daybook.actions["sleep"].pressed.emit()
 assert(frame.player.clock.unit==104)
 for i in range(3): daybook.actions["wait4h"].pressed.emit()
 assert(frame.player.clock.unit==152)
 daybook.return_to_plate.emit()
 invoke("step")
 assert(frame.player.clock.unit==153)
 print("NATIVE_VENUE staffed scene unit ",frame.player.clock.unit," plate=",frame.get("plate","")," actors=",frame.get("actors",[]).size())
 for i in range(11): invoke("step")
 assert(frame.player.clock.unit==164)
 for ward in [2,3]:
  open_city_map()
  city_map.selected_ward=ward
  assert(city_map.can_walk())
  city_map.request_walk()
  map_layer.hide()
 open_daybook()
 assert(not daybook.actions["buybread"].disabled)
 daybook.actions["buybread"].pressed.emit()
 assert(frame.player.cash==20 and frame.player.food_portions==1 and frame.player.clock.unit==174)
 daybook.return_to_plate.emit()
 for ward in [2,1]:
  open_city_map()
  city_map.selected_ward=ward
  assert(city_map.can_walk())
  city_map.request_walk()
  map_layer.hide()
 open_daybook()
 daybook.actions["eat"].pressed.emit()
 daybook.actions["sleep"].pressed.emit()
 assert(frame.player.cash==20 and frame.player.food_portions==0 and frame.player.clock.unit==216)
 print("NATIVE_FULL_LIFE_PASS actual native UI venue, map, room, food and home; final cash=",frame.player.cash," unit=",frame.player.clock.unit)
 get_tree().quit()
