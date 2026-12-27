extends Control
# Diagram coordinates are the authored public geometry already in the save.
# No player marker is fabricated at an individual parcel.
signal walk_requested(ward:String)
signal return_requested
const DevelopmentContext=preload("res://development_context.gd")
var packet={}
var selected_ward=-1
var selected_site=""
var feedback=""
var ward_picker:OptionButton
var walk_button:Button
var back_button:Button
const MAP_BOX=Rect2(26,92,910,650)
const INK=Color("21343b")
const GOLD=Color("c5a877")
const PAPER=Color("e9ddc4")
func _ready():
 mouse_filter=Control.MOUSE_FILTER_STOP
 # A public ward selector uses exactly the same selection as clicking the
 # diagram. Inspection remains free and only adjacent wards can be walked to.
 ward_picker=OptionButton.new()
 ward_picker.position=Vector2(957,623)
 ward_picker.size=Vector2(300,29)
 ward_picker.fit_to_longest_item=false
 ward_picker.allow_reselect=true
 ward_picker.tooltip_text="Inspect a ward; only adjacent wards are walkable."
 ward_picker.item_selected.connect(choose_ward)
 add_child(ward_picker)
 walk_button=Button.new()
 walk_button.position=Vector2(957,656)
 walk_button.size=Vector2(300,39)
 walk_button.pressed.connect(request_walk)
 add_child(walk_button)
 back_button=Button.new()
 back_button.position=Vector2(957,705)
 back_button.size=Vector2(300,40)
 back_button.text="Return to the scene"
 back_button.pressed.connect(return_requested.emit)
 add_child(back_button)
 sync_ward_picker()
func show_packet(p,message):
 packet=p if p is Dictionary else {}
 feedback=message
 if selected_ward<0 and not packet.is_empty():selected_ward=int(packet.ward)
 # Keep a previously selected unregistered parcel attached to its actual
 # registered shell if a recorded completed project has appeared.
 for row in packet.get("plots",[]):
  if row.get("development",{}).get("parcelId","capture-none")==selected_site:selected_site=row.siteId;break
 update_buttons()
 sync_ward_picker()
 queue_redraw()
func project(p):
 var b=packet.bounds
 var sx=MAP_BOX.size.x/(float(b[2])-float(b[0]))
 var sy=MAP_BOX.size.y/(float(b[3])-float(b[1]))
 var scale=minf(sx,sy)
 var map_w=(float(b[2])-float(b[0]))*scale
 var map_h=(float(b[3])-float(b[1]))*scale
 var origin=MAP_BOX.position+(MAP_BOX.size-Vector2(map_w,map_h))*.5
 return origin+Vector2((float(p.x)-float(b[0]))*scale,(float(b[3])-float(p.y))*scale)
func plot_box(p):
 var b=p.bounds
 var tl=project({"x":b.minX,"y":b.maxY})
 var br=project({"x":b.maxX,"y":b.minY})
 return Rect2(tl,br-tl)
func selectable_records():
 return packet.get("plots",[])+packet.get("developmentPlots",[])
func record_key(p):
 return p.get("siteId",p.get("parcelId",""))
func selected_record():
 for p in selectable_records():
  if record_key(p)==selected_site:return p
 return {}
func selected_ward_name():
 for w in packet.get("wards",[]):
  if int(w.id)==selected_ward:return w.name
 return "District"
func can_walk():
 return not packet.is_empty() and packet.adjacent.any(func(w):return int(w)==selected_ward)
func update_buttons():
 if not is_instance_valid(walk_button):return
 walk_button.text="Walk to "+selected_ward_name() if can_walk() else "Choose an adjacent ward"
 walk_button.disabled=not can_walk()
 # A disabled Walk button must not be a keyboard stop.
 walk_button.focus_mode=Control.FOCUS_NONE if walk_button.disabled else Control.FOCUS_ALL
func request_walk():
 if can_walk():walk_requested.emit(str(selected_ward))
func select_plot_at(at):
 if packet.is_empty() or not MAP_BOX.has_point(at):return
 for p in selectable_records():
  if plot_box(p).has_point(at):
   selected_site=record_key(p)
   selected_ward=int(p.ward)
   update_buttons()
   sync_ward_picker()
   queue_redraw()
   return
 var closest=INF
 for w in packet.wards:
  var dist=at.distance_to(project(w.center))
  if dist<closest:
   closest=dist
   selected_ward=int(w.id)
 selected_site=""
 update_buttons()
 sync_ward_picker()
 queue_redraw()
func _gui_input(event):
 if event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
  select_plot_at(event.position)
  accept_event()
 if event.is_action_pressed("ui_cancel"):
  return_requested.emit()
  accept_event()
func sync_ward_picker():
 if not is_instance_valid(ward_picker):return
 ward_picker.clear()
 for row in packet.get("wards",[]):
  var id=int(row.id)
  var suffix=" · here" if id==int(packet.ward) else (" · adjacent" if packet.adjacent.any(func(w):return int(w)==id) else " · inspect only")
  ward_picker.add_item(str(row.name)+suffix,id)
 var at=ward_picker.get_item_index(selected_ward)
 ward_picker.select(at)
 ward_picker.disabled=ward_picker.item_count==0
 ward_picker.focus_mode=Control.FOCUS_NONE if ward_picker.disabled else Control.FOCUS_ALL
 map_focus_links()
 # A completed walk makes the selected ward current. Return the keyboard
 # to selection if the previously focused Walk button is now unavailable.
 if walk_button.disabled and not ward_picker.disabled and (walk_button.has_focus() or get_viewport().gui_get_focus_owner()==null):
  ward_picker.grab_focus()
func map_focus_links():
 # Cycle within the map instead of tabbing through actions on the covered scene.
 ward_picker.focus_next=ward_picker.get_path_to(walk_button if can_walk() else back_button)
 ward_picker.focus_previous=ward_picker.get_path_to(back_button)
 walk_button.focus_next=walk_button.get_path_to(back_button)
 walk_button.focus_previous=walk_button.get_path_to(ward_picker)
 back_button.focus_next=back_button.get_path_to(ward_picker)
 back_button.focus_previous=back_button.get_path_to(walk_button if can_walk() else ward_picker)
func focus_ward_picker():
 if is_instance_valid(ward_picker) and not ward_picker.disabled:ward_picker.grab_focus()
func choose_ward(index:int):
 if index<0 or index>=ward_picker.item_count:return
 selected_ward=ward_picker.get_item_id(index)
 selected_site=""
 update_buttons()
 map_focus_links()
 queue_redraw()
func line_text(at,value,color=INK,fontsize=16):
 draw_string(ThemeDB.fallback_font,at,str(value),HORIZONTAL_ALIGNMENT_LEFT,-1,fontsize,color)
func _draw():
 draw_rect(Rect2(0,0,1280,800),Color("101e24"))
 line_text(Vector2(26,44),"BLACKWATER  /  CITY DIAGRAM",GOLD,31)
 line_text(Vector2(26,74),"Public streets and remembered signs. Authored geography, not travel time.",PAPER,17)
 draw_rect(MAP_BOX,PAPER)
 draw_rect(MAP_BOX,Color("bca884"),false,2)
 if packet.is_empty():return
 # The actual river boundaries and coast are authored geometry.
 var upper=PackedVector2Array()
 var lower=PackedVector2Array()
 for b in packet.riverBanks:
  upper.append(project({"x":b[0],"y":b[1]+b[2]}))
  lower.append(project({"x":b[0],"y":b[1]-b[2]}))
 lower.reverse()
 upper.append_array(lower)
 if upper.size()>=3:draw_colored_polygon(upper,Color("83a3a7"))
 var coast=PackedVector2Array()
 for c in packet.coastline:coast.append(project(c))
 if coast.size()>1:draw_polyline(coast,Color("537e85"),4,true)
 for road in packet.roads:
  var path=PackedVector2Array()
  for p in road.polyline:path.append(project(p))
  if path.size()>1:draw_polyline(path,Color("ad9e84") if road.kind=="frontage-access" else Color("7a715f"),1.5,true)
 for crossing in packet.crossings:
  var points=PackedVector2Array()
  for p in crossing.span:points.append(project(p))
  if points.size()>1:draw_polyline(points,Color("384c55"),5,true)
 for plot in packet.plots:
  var rect=plot_box(plot)
  var active=int(plot.ward)==int(packet.ward)
  var selected=plot.siteId==selected_site
  var color=Color("b6a68a") if not active else Color("b9b593")
  if plot.has("observed"):color=Color("c9a660")
  draw_rect(rect,color)
  draw_rect(rect,Color("783f2d") if selected else Color("776a57"),false,2 if selected else 1)
 # Proposed or funded unregistered works are visibly separate from shells.
 for plot in packet.get("developmentPlots",[]):
  var rect=plot_box(plot)
  var selected=plot.parcelId==selected_site
  var shade=Color("c8af75") if plot.stage=="quoted-empty" else Color("b9825f")
  draw_rect(rect,shade)
  var border=Color("783f2d") if selected else Color("674c37")
  var points=[rect.position,Vector2(rect.end.x,rect.position.y),rect.end,Vector2(rect.position.x,rect.end.y),rect.position]
  for i in range(4):draw_dashed_line(points[i],points[i+1],border,2.0,5.0)
 for w in packet.wards:
  var center=project(w.center)
  var here=int(w.id)==int(packet.ward)
  var chosen=int(w.id)==selected_ward
  draw_circle(center,7 if here else 4,Color("486b58") if here else INK)
  if chosen:draw_arc(center,12,0,TAU,40,Color("a55e36"),2,true)
  line_text(center+Vector2(-40,-20),w.name,INK,15)
  var carts=packet.get("retailMarkers",[]).filter(func(m):return int(m.ward)==int(w.id))
  if not carts.is_empty():
   draw_circle(center+Vector2(17,12),8,Color("934f29"))
   line_text(center+Vector2(13,16),str(carts.size()),PAPER,11)
 draw_rect(Rect2(950,92,312,650),Color("17282e"))
 line_text(Vector2(966,126),"YOUR CURRENT WARD",GOLD,16)
 var location=packet.wards.filter(func(w):return int(w.id)==int(packet.ward))
 line_text(Vector2(966,160),location[0].name if location.size() else "Unknown",PAPER,23)
 line_text(Vector2(966,208),"INSPECTING",GOLD,16)
 line_text(Vector2(966,240),selected_ward_name(),PAPER,22)
 var record=selected_record()
 if not record.is_empty():
  var development=record.get("development",record if record.has("stage") else {})
  if not development.is_empty():
   var context=DevelopmentContext.lines(development)
   for i in range(context.size()):line_text(Vector2(966,272+i*26),context[i],PAPER if i==0 else GOLD,17 if i==0 else 14)
  else:
   var known_sign=record.get("observed",{})
   line_text(Vector2(966,272),known_sign.get("name","Unidentified shell"),PAPER,20)
   line_text(Vector2(966,301),known_sign.get("source","No recorded current sign"),GOLD,14)
 else:line_text(Vector2(966,272),"Select a plot or ward",PAPER,17)
 line_text(Vector2(966,347),"REMEMBERED PUBLIC SIGNS",GOLD,15)
 var y=376
 var nearby_carts=packet.get("retailMarkers",[]).filter(func(m):return int(m.ward)==selected_ward)
 if not nearby_carts.is_empty():
  line_text(Vector2(966,y),"%d working street carts"%nearby_carts.size(),PAPER,16)
  line_text(Vector2(966,y+22),"District traders · no fixed shop",GOLD,13)
  y+=45
 for sign in packet.remembered:
  if int(sign.ward)!=selected_ward:continue
  line_text(Vector2(966,y),sign.name,PAPER,17)
  line_text(Vector2(966,y+22),sign.type+" · last observed",GOLD,14)
  y+=45
  if y>560:break
 if feedback!="":line_text(Vector2(966,614),feedback,PAPER,14)
 line_text(Vector2(26,777),shell_caption(),PAPER,15)
func shell_caption()->String:
 var count=int(packet.get("registeredShellCount",0))
 var separate=packet.get("developmentPlots",[]).size()
 var description="%d registered commercial shells"%count
 if separate>0:description+=" • %d known unregistered plot(s)"%separate
 return description+" • No private tenants, stock, or precise player position inferred."
