extends Node
# Atlas shell controls adapted to Living. The existing bridge owns every order.
const PAPER = Color("#f0e5c9")
const INK = Color("#101e24")
const GOLD = Color("#cfb47e")
const MUTE = Color("#aab8b4")
const GREEN = Color("#446b60")
func make_theme() -> Theme:
 var t = Theme.new()
 t.default_font_size = 17
 t.set_color("font_color","Label",PAPER)
 t.set_color("font_color","Button",PAPER)
 t.set_color("font_pressed_color","Button",INK)
 t.set_color("font_hover_color","Button",Color.WHITE)
 t.set_color("font_disabled_color","Button",Color("#9ca7a1"))
 for state in ["normal","hover","pressed","disabled","focus"]:
  var s = StyleBoxFlat.new()
  s.bg_color = GOLD if state=="pressed" else Color("#233941") if state=="normal" else (Color("#17262a") if state=="disabled" else GREEN)
  s.border_color = GOLD if state!="disabled" else Color("#61716a")
  if state=="focus": s.draw_center=false
  s.set_border_width_all(1)
  s.set_corner_radius_all(3)
  s.content_margin_left=12
  s.content_margin_right=12
  s.content_margin_top=8
  s.content_margin_bottom=8
  t.set_stylebox(state,"Button",s)
 return t

func label(value: String, font_size: int = 17, color: Color = PAPER) -> Label:
 var l = Label.new()
 l.text = value
 l.add_theme_font_size_override("font_size",font_size)
 l.add_theme_color_override("font_color",color)
 l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 l.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 return l

func button(value: String, handler: Callable, container: Container, disabled: bool=false) -> Button:
 var b = Button.new()
 b.text = value
 b.disabled = disabled
 b.custom_minimum_size.y=38
 b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 container.add_child(b)
 b.pressed.connect(handler)
 return b

func box(parent: Node, color: Color, border: Color=Color("#4b6566")) -> PanelContainer:
 var p = PanelContainer.new()
 var s=StyleBoxFlat.new()
 s.bg_color=color
 s.border_color=border
 s.set_border_width_all(1)
 s.set_corner_radius_all(4)
 s.content_margin_left=18
 s.content_margin_right=18
 s.content_margin_top=14
 s.content_margin_bottom=14
 p.add_theme_stylebox_override("panel",s)
 parent.add_child(p)
 return p

func time_phrase(hour: int) -> String:
 if hour<6:return "Late night"
 if hour<12:return "Morning"
 if hour<18:return "Afternoon"
 return "Evening"

var host
var path:String
var mode:String="ledger"
var output=""
var next_button:Button
var filming=false
var frame_no=0
var menu=false
var scene_name=""
var browser=preload("res://scene_browser.gd").new()
var anchor_data=JSON.parse_string(FileAccess.get_file_as_string("res://art/anchors.json"))
var theme=make_theme()

func setup(game,args):
 host=game
 browser.setup(self,host,args)
 filming=args.has("--take")
 mode="ledger-legacy" if args.has("--legacy-itinerary") else "ledger"
 path=ProjectSettings.globalize_path("user://black-ledger-legacy.json" if mode=="ledger-legacy" else "user://black-ledger.json")
 if args.has("--life-save"):
  var i=args.find("--life-save")
  if i+1>=args.size() or not FileAccess.file_exists(args[i+1]):
   push_error("Select an existing life save.")
   get_tree().quit(1)
   return false
  path=args[i+1]
 if args.has("--session-test"):
  var dir=OS.get_environment("LEDGER_TEST_DIR")
  if not dir.is_absolute_path():
   get_tree().quit(1)
   return false
  path=dir+"/black-ledger.json"
 if args.has("--record") or args.has("--smoke"):
  output=args[args.find("--record" if args.has("--record") else "--smoke")+1]
  path=output+"/life.json"
  if FileAccess.file_exists(path) or not output.is_absolute_path():
   push_error("Use a fresh absolute replay directory")
   get_tree().quit(1)
   return false
  DirAccess.make_dir_recursive_absolute(output)
 host.get_window().content_scale_size=Vector2i(1280,720)
 host.desk.scale=Vector2(.9,.9)
 host.map_layer.scale=Vector2(.9,.9)
 host.camera.far=700
 return true

func look(eye,focus,fov):
 host.camera.position=eye
 host.camera.look_at(focus)
 host.camera.fov=fov

func place():
 var f=host.frame
 var r=f.street
 var p=f.player
 var base=Vector3.ZERO
 var slots=[Vector3.ZERO]
 var cfg={"reverseEvery":0,"offset":[0,0,0]}
 var night=p.clock.hour<6 or p.clock.hour>=18
 host.camera.environment.ambient_light_energy=.26 if night else .44
 host.camera.environment.fog_density=.014
 host.camera.environment.fog_light_color=Color("c0a68a" if night else "f4dfbf")
 scene_name="Street view"
 var cast=r.cast
 if browser.enabled and (browser.place_frontage() or browser.place_service()):return
 if r.market:
  scene_name="Market square"
  host.set_dressing(host.plates.market)
  slots=[Vector3(-1.42,.065,1.8),Vector3(-.24,.065,1.36),Vector3(.95,.065,-.4),Vector3(-2.3,.065,-1.2),Vector3(2.2,.065,.55)]
  look(Vector3(.6,1.56,5.9),Vector3(0,1.15,1.26),36)
  if browser.enabled:cast=browser.focus_market(cast)
 elif r.venue!=null:
  scene_name=r.venue.name+"   /   Shift just ended"
  var shop=host.mesh("narrow-shop",base)
  shop.set_meta("site",r.venue.id)
  fascia(shop,Vector3(0,2.74,2.09),3.9,r.venue.name)
  slots=[Vector3(-1.35,.025,3.3)]
  look(Vector3(-4,1.78,8),Vector3(.5,1.52,2.5),37)
 elif r.get("bakery")=="Cobb Bakery":
  scene_name=r.bakery
  host.mesh("facade-existing",base)
  slots=[Vector3(-1.8,.03,2.8)]
  look(Vector3(-4.7,2.1,8.7),Vector3(.35,1.55,1.3),36)
 elif r.local.size():
  scene_name=p.location.name+"   /   Terraces"
  var entry=anchor_data.filter(func(a):return a.id=="terrace_mid")[0]
  var ground=MeshInstance3D.new()
  ground.mesh=PlaneMesh.new()
  ground.mesh.size=Vector2(36,36)
  host.stage.add_child(ground)
  var mat=StandardMaterial3D.new()
  mat.albedo_color=Color("887963")
  ground.material_override=mat
  for i in r.local.size():
   var home=host.mesh(entry.id,Vector3((i-1)*4.5,0,0))
   home.set_meta("building",r.local[i])
  slots=[host.point(entry.anchors.threshold)+Vector3(0,0,.83)]
  look(Vector3(-4.7,1.52,9.4),Vector3(.5,1.44,4.67),34)
 else:
  scene_name="Blackwater   /   City view"
  city(0)
  return
 for i in mini(slots.size(),cast.size()):
  var pos=slots[i]
  var actor=cast[i].duplicate()
  actor.anchor=[pos.x,-pos.z,pos.y]
  actor.pose="turned" if i==1 else "standing"
  host.pose_actor(actor,cfg)
  host.models[int(actor.actorId)].rotation.y=(1.17 if r.market else .34) if i==0 else (-.28 if browser.page=="Person" else -.65)

func fascia(shop,pos,width,text):
 # The imported study merges decorative lettering with the masonry.
 var board=MeshInstance3D.new()
 board.mesh=BoxMesh.new()
 board.mesh.size=Vector3(width,.405,.03)
 var mat=StandardMaterial3D.new()
 mat.albedo_color=INK
 board.material_override=mat
 shop.add_child(board)
 board.position=pos
 if not text.is_empty():
  var sign=Label3D.new()
  sign.text=text.to_upper()
  sign.font_size=80
  sign.pixel_size=minf(.0039,width/(54*text.length()))
  sign.modulate=PAPER
  board.add_child(sign)
  sign.position.z=.024

func city(t):
 var public_map=host.frame.get("cityMap",{})
 if not public_map.is_empty():
  var bound=host.stage.get_node_or_null("RegisteredCityView")
  if bound==null:
   bound=preload("res://registered_city.gd").new()
   bound.name="RegisteredCityView"
   host.stage.add_child(bound)
   if not bound.build(public_map):
    bound.free()
    scene_name="City artwork unavailable · use City map"
    return
  scene_name="Registered city exterior · %d of %d art models"%[bound.roots.size(),bound.rows.size()]
  host.camera.environment.fog_density=.003
  host.camera.environment.ambient_light_energy=.65
  bound.pose_camera(host.camera,t)
  return
 # Legacy illustrative documentary plate only; no observer packet available.
 if host.stage.get_child_count()==0:host.mesh("staged-town",Vector3.ZERO)
 host.camera.environment.fog_density=.003
 host.camera.environment.ambient_light_energy=.65
 look(Vector3(67-49*t,53-26*t,83-32*t),Vector3(0,4,-17),35)

func panel(x,y,w,h):
 var card=box(host.hud,Color("10232af8"),Color("917655"))
 card.theme=theme
 card.position=Vector2(x,y)
 card.size=Vector2(w,h)
 var rows=VBoxContainer.new()
 rows.add_theme_constant_override("separation",9)
 card.add_child(rows)
 return rows

func line(rows,value,pt=17,color=PAPER):
 var l=label(value,pt,color)
 rows.add_child(l)
 return l

func toggle():
 menu=!menu
 host.ui()

func submit(order):
 menu=false
 host.invoke("street",order)

func draw_card():
 if host.frame.is_empty():
  line(panel(50,50,640,100),host.feedback)
  return
 var p=host.frame.player
 var r=host.frame.street
 var c=p.clock
 var bar=panel(0,0,1280,70)
 var nav=HBoxContainer.new()
 nav.add_theme_constant_override("separation",14)
 bar.add_child(nav)
 var brand=line(nav,"T H E   B L A C K   L E D G E R",18,GOLD)
 brand.custom_minimum_size.x=305
 var date=line(nav,"Day %d    /    %02d:%02d    ·    %s"%[c.day,c.hour,c.minute,time_phrase(c.hour)],18)
 date.custom_minimum_size.x=300
 for pair in [["Daybook",host.open_daybook],["City map",host.open_city_map],["Save & exit",get_tree().quit]]:
  button(pair[0],pair[1],nav)
 var rows=panel(866,94,390,600)
 line(rows,p.location.name.to_upper(),16,GOLD)
 line(rows,"%s    /    %dd"%[p.person.name,p.cash],28)
 line(rows,"Age %d    ·    %d portions    ·    %d belongings"%[p.person.age,p.food_portions,p.possessions.size()],16,MUTE)
 line(rows,"Home    /    "+p.home.name+" · "+p.home.kind,16)
 line(rows,"Unified prototype" if r.profile=="unified" else "Legacy campaign · original stored policies",14,MUTE)
 rows.add_child(HSeparator.new())
 if browser.enabled:
  browser.draw(rows)
 elif menu:
  var scroll=ScrollContainer.new()
  scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
  rows.add_child(scroll)
  var list=VBoxContainer.new()
  list.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  scroll.add_child(list)
  for x in r.options:button(x.label,submit.bind(x.line),list)
 else:
  if r.profile=="unified" and not r.venueWork.observed.is_empty():
   var observed=r.venueWork.observed[0]
   line(rows,observed.name.to_upper(),15,GOLD)
   line(rows,"%dd earned in recorded venue shifts"%int(observed.earned.paid),18)
  elif r.duties.size():
   var d=r.duties.back()
   line(rows,d.label.to_upper(),15,GOLD)
   line(rows,d.employerName+"   /   "+d.status,20)
   if d.has("firmName"):
    line(rows,d.firmName+" · "+p.districts[int(d.ward)].name)
    if d.status=="completed":
     line(rows,"%dd paid   ·   Heat %+d"%[d.wage,d.get("consequence",{}).get("heatChange",0)],20,GOLD)
     if d.has("incident"):line(rows,d.incident.kind.capitalize()+" · "+d.incident.status,16)
    elif d.status=="offered":line(rows,"%dd offered   ·   %d hours left"%[d.quotedWage,(d.expiresUnit-c.unit)/4])
  elif r.people.size():
   line(rows,"HERE NOW    /    %d"%r.people.size(),15,GOLD)
   for i in mini(3,r.people.size()):
    var x=r.people[i]
    line(rows,str(i+1)+"   "+x.get("name",x.appearance.ageBand.capitalize()+" · "+x.appearance.gender)+"   /   "+x.appearance.dress,16)
  else:
   line(rows,"YOUR DAY",15,GOLD)
   line(rows,"Visit public frontages and find work." if r.profile=="unified" and p.home.kind=="street" else "A bed costs money. Ask someone you meet about work at a reception desk." if p.home.kind=="street" else "Your room is in "+p.home.name+".",19)
  var spacer=Control.new()
  spacer.size_flags_vertical=Control.SIZE_EXPAND_FILL
  rows.add_child(spacer)
  if not host.feedback.is_empty():line(rows,host.feedback,17,GOLD)
  if r.suggestion!=null:
   line(rows,"SUGGESTED ACTION",14,MUTE)
   next_button=button(r.suggestion.label,submit.bind(r.suggestion.line),rows)
   next_button.custom_minimum_size.y=52
   next_button.add_theme_stylebox_override("normal",theme.get_stylebox("hover","Button"))
  else:next_button=null
 if not browser.enabled:button("Back" if menu else "All actions",toggle,rows)
 var caption=panel(24,642,510,61)
 line(caption,scene_name if host.frame.get("away",false) else host.frame.title,22)

func pointer(pressed):
 var event=InputEventMouseButton.new()
 event.position=next_button.get_global_rect().get_center()
 event.global_position=event.position
 event.button_index=MOUSE_BUTTON_LEFT
 event.pressed=pressed
 get_viewport().push_input(event,true)

func take(count):
 var camera=host.camera
 var start=camera.position
 for i in count:
  camera.position=start-camera.transform.basis.z*(.0024*i)
  if i==count-9 and next_button:pointer(true)
  await RenderingServer.frame_post_draw
  var img=get_viewport().get_texture().get_image()
  var err=img.save_jpg(output+"/play-%04d.jpg"%frame_no,.978)
  assert(err==OK)
  frame_no+=1

func replay():
 var holds={0:49,32:48,76:42,80:77,84:58,364:46,368:83,372:81,420:63,436:105,440:62,442:57,444:56,448:52,452:67,508:58}
 var trace=FileAccess.open(output+"/buttons.jsonl",FileAccess.WRITE)

 var legacy=host.frame.street.profile=="legacy"
 for i in (26 if legacy else 40):
  for j in 2:await get_tree().process_frame
  var c=host.frame.player.clock
  var order=host.frame.street.suggestion
  var unit=int(c.unit)
  trace.store_line(JSON.stringify({"unit":unit,"order":order,"receipt":host.feedback,"frame":frame_no,"cash":host.frame.player.cash}))
  trace.flush()
  var stem="%03d"%unit if legacy else "%02d-%03d"%[i,unit]
  DirAccess.copy_absolute(path,output+"/"+stem+".json")
  if filming and holds.has(unit):
   await take(holds[unit])
  elif OS.get_cmdline_user_args().has("--record"):
   await RenderingServer.frame_post_draw
   get_viewport().get_texture().get_image().save_png(output+"/"+stem+".png")
  print("PLAY ",c.unit," ",host.frame.player.cash," ",host.feedback)
  if (legacy and i==25) or (not legacy and unit==216):break
  assert(is_instance_valid(next_button))
  if not filming or not holds.has(unit):pointer(true)
  pointer(false)
  if order.line.begins_with("venue-observe "):assert(host.frame.player.clock.unit==unit and not host.frame.street.venueWork.observed.is_empty())
  else:assert(host.frame.player.clock.unit>unit)
 if legacy:assert(host.frame.player.cash==7 and host.frame.player.home.kind=="rented" and host.frame.player.clock.unit==508)
 else:assert(host.frame.player.cash==20 and host.frame.player.home.kind=="rented" and host.frame.player.clock.unit==216 and host.frame.player.food_portions==0)
 var reloaded=host.invoke("resume")
 assert(reloaded)
 if legacy:assert(host.frame.street.duties[0].wage==12)
 print("PASS ledger")
 get_tree().quit()

# Audits the exact models imported by this project, including any unplaced preset.
func check_exteriors():
 var stats=JSON.parse_string(FileAccess.get_file_as_string("res://art/metrics.json"))
 var total=0
 for idx in anchor_data.size():
  var record=anchor_data[idx]
  var model=host.mesh(record.id,Vector3.ZERO)
  var body=model.find_children("*","MeshInstance3D",true,false)[0]
  var info=stats[idx]
  var bounds=body.global_transform*body.get_aabb()
  var triangles=0
  var materials=[]
  for surface in body.mesh.get_surface_count():
   materials.append(body.mesh.surface_get_material(surface).resource_name)
   triangles+=body.mesh.surface_get_arrays(surface)[Mesh.ARRAY_INDEX].size()/3
  materials.sort()
  var expected=record.materials.duplicate()
  expected.sort()
  if info.id!=record.id or triangles!=info.triangles or expected!=materials or bounds.position.y<-.001 or not bounds.position.is_equal_approx(host.point(info.bounds[0])) or not bounds.end.is_equal_approx(host.point(info.bounds[1])):
   push_error("Exterior mismatched "+record.id)
   return false
  for id in record.anchors:
   var node=model.find_child(id,true,false)
   if not node or not node.global_position.is_equal_approx(host.point(record.anchors[id])):
    push_error("Shifted marker "+record.id+" "+id)
    return false
   total+=1
  print(record.id," triangles ",triangles," entrance ",record.anchors.entrance)
  model.free()
 print("PASS ",total," anchors")
 return true

func verify_session(args):
 var unit=int(host.frame.player.clock.unit)
 var step=int(args[args.find("--session-test")+1])
 assert(unit==step)
 host.open_city_map()
 assert(host.map_layer.visible)
 host.map_layer.hide()
 host.open_daybook()
 assert(host.desk.visible)
 host.desk.hide()
 toggle()
 assert(menu)
 toggle()
 for i in 2:await get_tree().process_frame
 pointer(true)
 pointer(false)
 print("REOPEN ",unit," -> ",host.frame.player.clock.unit)
 assert(host.frame.player.clock.unit>unit)
 get_tree().quit()
