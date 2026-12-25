extends Node3D

const Pose = preload("res://art/weighted_pose.gd")
var plates = JSON.parse_string(FileAccess.get_file_as_string("res://plates.json"))
var style = JSON.parse_string(FileAccess.get_file_as_string("res://cast.json"))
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
var library = {}
var selected = -1
var roster_open = false
var shot = "wide"
var proof = false
var feedback = ""
var test_run = false
var supplied_save = ""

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
 var args=OS.get_cmdline_user_args()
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
  if key=="life" and args.has("map"):await verify_map()
  elif key=="life" and args.has("imported"):await verify_imported()
  elif key=="life" and args.has("workplaces"):await verify_workplaces()
  elif key=="life":await verify_life()
  else:await verify(args)

func invoke(action, target=-1):
 var file=supplied_save if key=="life" and not supplied_save.is_empty() else ProjectSettings.globalize_path("user://"+("test-" if test_run else "")+key+".json")
 var output=[]
 var args=[ProjectSettings.globalize_path("res://bridge.mjs"),key,action,file,str(target)]
 if key=="life" and not supplied_save.is_empty():args.append("existing")
 var rc=OS.execute("node",args,output)
 var result=JSON.parse_string(output[0]) if rc==0 and output.size() else null
 if not result is Dictionary or result.has("error"):
  feedback=result.error if result is Dictionary else "Node 22+ required"
  if desk.visible: daybook.feedback.text=feedback
  ui()
  return
 feedback=result.get("receipt","")
 frame=result
 if desk.visible:daybook.show_view(frame.player,feedback)
 if map_layer.visible:city_map.show_packet(frame.cityMap,feedback)
 selected=-1
 roster_open=false
 compose()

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
 if frame.get("away",false):
  ui()
  return
 plate_key=frame.get("plate",key)
 var cfg=plates[plate_key]
 assert(frame.schema=="blackwater.scene-frame.v1" and frame.template==cfg.scope.templateId)
 assert(frame.mode==("developer" if proof else "player"))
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
 for a in frame.actors:
  var id=int(a.actorId)
  var pool=style.pool[a.look]
  var asset=style.named.get(str(id),pool[(id*17+int(id/7))%pool.size()])
  var anchor=a.get("artAnchor",a.anchor)
  var pos=Vector3(anchor[0],anchor[2],-anchor[1])+point(cfg.offset)
  var yaw=deg_to_rad(float(style.poses[a.pose][0])*(-1 if pos.x>0 else 1)+(id*37%31-15))
  if cfg.reverseEvery>0 and id%int(cfg.reverseEvery)==2: yaw+=PI*.77
  var body=mesh("actor-"+str(int(asset))+"-weighted",pos,yaw)
  models[id]=body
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
 aim()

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

func navigate(k):
 key=k
 shot="wide"
 invoke("proof" if proof else "resume")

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
 var top=row(0,64)
 label(top,"T H E   B L A C K   L E D G E R",18)
 label(top,"   /   "+("ART STUDY" if proof else ("YOUR LIFE" if key=="life" else "DEMO LIFE")),14,true)
 if not proof:
  button(top,"Daybook",open_daybook)
  button(top,"City map",open_city_map)
  button(top,"Your life",navigate.bind("life"),key=="life")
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

func verify_map():
 await get_tree().process_frame
 assert(frame.player.cash==6 and frame.cityMap.plots.size()==64)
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
