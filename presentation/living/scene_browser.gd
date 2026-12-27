extends RefCounted
# The browser only selects records from the current observer packet. The
# existing street and Daybook orders retain all eligibility and settlement.
var page="Here"
var focus_id=-1
var site=""
var pending=""
var initial_fov=0.
var enabled=false
var controls={}
var motion=true
var slide
var layer
var anim
const GLINT=preload("res://plate_slide.gdshader")
var host
var book

func setup(ledger,game,args):
 host=game
 motion=not args.has("--reduced-motion") and DisplayServer.get_name()!="headless"
 book=ledger
 enabled=args.has("--relief") and not (args.has("--record") or args.has("--smoke") or args.has("--session-test"))

func finish_slide():
 if anim and anim.is_valid():anim.kill()
 if is_instance_valid(slide):
  slide.hide()
  slide.queue_free()
 slide=null

func turn_plate():
 if not enabled or not motion or not host.is_inside_tree():return
 finish_slide()
 if layer==null:
  layer=CanvasLayer.new()
  layer.layer=8
  host.add_child(layer)
 var image=host.get_viewport().get_texture().get_image()
 if not image or image.is_empty():return
 slide=TextureRect.new()
 slide.mouse_filter=Control.MOUSE_FILTER_IGNORE
 slide.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 slide.texture=ImageTexture.create_from_image(image)
 slide.material=ShaderMaterial.new()
 slide.material.shader=GLINT
 layer.add_child(slide)
 slide.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 anim=host.create_tween()
 anim.tween_method(func(t):slide.material.set_shader_parameter("travel",t),0.,1.,.32)
 anim.tween_callback(finish_slide)

func reset():
 pending=""
 initial_fov=0.
 site=""
 page="Here"
 focus_id=-1

func frontage(id):
 site=id
 select("Frontage")

func place_frontage():
 if page!="Frontage":return false
 for record in host.frame.street.venueWork.observed:
  if record.siteId!=site:continue
  book.city(0.)
  var city=host.stage.get_node_or_null("RegisteredCityView")
  if city and city.frame_site(host.camera,site,true):
   book.scene_name=record.name+"   /   "+host.frame.player.location.name
  return true
 return false

func select(which,id=-1):
 var reframe=page in ["Person","Counter","Frontage"] or which in ["Person","Counter","Frontage"]
 finish_slide()
 pending=""
 page=which
 focus_id=int(id)
 if reframe:
  initial_fov=0.
  host.compose()
 else:host.ui()

func counter():
 if page!="Counter":return null
 for row in host.frame.player.local_market.counters:
  if int(row.firm)==focus_id:return row
 return null

func trade(order):
 var id=focus_id
 if host.invoke("day-"+order,str(id)+("" if order=="inspectcounter" else " 1")):
  for row in host.frame.player.local_market.counters:
   if int(row.firm)==id:
    page="Counter"
    focus_id=id
    host.compose()
    break

func actor(row,at,yaw,pose):
 var a=row.duplicate()
 a.anchor=[at.x,-at.z,at.y]
 a.pose=pose
 host.pose_actor(a,{"offset":[0,0,0],"reverseEvery":0})
 host.models[int(a.actorId)].rotation.y=yaw

func place_service():
 var row=counter()
 var r=host.frame.street
 if row==null or not row.has("offer") or not r.market or r.service==null or r.service.firm!=row.firm:return false
 # A close view of the observed exchange, no new map stall or occupancy.
 host.set_dressing(host.plates.market)
 var table=host.mesh("sorting_table",Vector3(0,.065,.3))
 table.set_meta("quoted_firm",focus_id)
 # The bakery GLB has one baked tray of six. Never show it for fewer.
 if row.offer.item=="bread" and row.offer.stock>=6:
  var bakery=host.mesh("bakery-stock-before",Vector3.ZERO)
  for part in bakery.find_children("*","MeshInstance3D",true,false):
   if "bread_slot" in part.name:
    part.reparent(table,false)
    part.scale=Vector3.ONE*.8
    part.position=Vector3(-.424,.86,.12)
    break
  bakery.free()
 actor(r.service.clerk,Vector3(.24,.065,-.46),-.35,"leaning")
 actor(r.cast[0],Vector3(-.35,.065,1.11),2.56,"resting")
 book.look(Vector3(2.72,1.65,2.03),Vector3(.28,1.16,-.02),36)
 book.scene_name="At the counter"
 return true

func focus_market(cast):
 if page!="Person":return cast
 for a in cast:
  if int(a.actorId)==focus_id:
   book.look(Vector3(.12,1.54,3.75),Vector3(.18,1.31,1.3),32)
   return [cast[0],a]
 return cast

func hit(event):
 if not enabled:return false
 if event is InputEventMouseButton and event.pressed:
  finish_slide()
  if event.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN,MOUSE_BUTTON_RIGHT]:
   if initial_fov==0.:initial_fov=host.camera.fov
   var change=-3. if event.button_index==MOUSE_BUTTON_WHEEL_UP else 3.
   var zoom=clampf(host.camera.fov+change,initial_fov*.57,initial_fov)
   host.camera.fov=initial_fov if event.button_index==MOUSE_BUTTON_RIGHT else zoom
   return true
 if event.is_action_pressed("ui_cancel") and not pending.is_empty():
  review()
  return true
 if event.is_action_pressed("ui_cancel") and page!="Here":
  select("Here")
  return true
 if not pending.is_empty() or not host.frame.get("away",false) or not host.frame.street.market:return false
 if not (event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT):return false
 if page in ["Person","Counter"]:
  select("Here")
  return true
 var camera=host.camera
 var nearest=INF
 var pick=-1
 for p in host.frame.street.people:
  var id=int(p.id)
  if not host.models.has(id):continue
  var center=host.models[id].position+Vector3.UP*.9
  if camera.is_position_behind(center):continue
  var point=camera.unproject_position(center)
  var half=point.distance_to(camera.unproject_position(center+Vector3.UP*.85))
  var delta=event.position-point
  var depth=camera.position.distance_to(center)
  if abs(delta.y)<half and abs(delta.x)<.42*half and depth<nearest:
   nearest=depth
   pick=id
 if pick<0:return false
 select("Person",pick)
 return true

func choice(key,title,handler,list):
 var b=book.button(title,handler,list)
 b.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 b.alignment=HORIZONTAL_ALIGNMENT_LEFT
 controls[key]=b

func rows_for(rows):
 var scroll=ScrollContainer.new()
 scroll.follow_focus=true
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 rows.add_child(scroll)
 var list=VBoxContainer.new()
 list.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 list.add_theme_constant_override("separation",6)
 scroll.add_child(list)
 return list

func identity(person):
 return person.get("name",person.appearance.ageBand.capitalize()+" · "+person.appearance.gender)+"   /   "+person.appearance.dress

func review(order=""):
 # Keep the selected counter or portrait in frame during deliberation.
 pending=order
 host.ui()

func card_choices(list,actions):
 var heading=""
 for card in actions:
  if page=="Counter" and int(card.get("site",-1))!=focus_id:continue
  if page=="Person" and int(card.get("person",-1))!=focus_id:continue
  if heading!=card.title:
   heading=card.title
   book.line(list,heading if page=="Street book" else "At risk of prosecution",16,book.GOLD)
  choice("review-"+card.order,card.label+"    ·    %d min"%card.minutes,review.bind(card.order),list)

func draw_review(rows,actions):
 var list=rows_for(rows)
 for card in actions:
  if card.order!=pending:continue
  book.line(list,card.label,21,book.GOLD)
  book.line(list,card.title,18)
  book.line(list,card.stakes,17)
  book.line(list,"You risk prosecution, fines and lost work.",16)
  choice(card.order,"Attempt "+card.label.to_lower()+"    ·    %d min"%card.minutes,book.submit.bind(card.order),list)
 choice("Cancel","Leave it    ·    No time spent",review.bind(""),rows)

func draw(rows):
 controls.clear()
 var p=host.frame.player
 var r=host.frame.street
 var booking=r.get("booking")
 var busy=booking!=null and booking.occupied
 var journal=r.get("streetBook")
 var actions=journal.actions if journal!=null else []
 if not pending.is_empty():
  draw_review(rows,actions)
  return
 var counters=p.local_market.counters
 var who=page=="Person"
 var service=counter()
 var title=page.to_upper()
 if who:
  for person in r.people:
   if int(person.id)==focus_id:title=identity(person)
 if service!=null:title=service.name
 book.line(rows,title,19,book.GOLD)
 var list=rows_for(rows)
 if not host.feedback.is_empty() and page in ["Here","Counter","Frontage"]:book.line(list,host.feedback,16)
 if page in ["Here","Frontage"]:
  if p.hungry:book.line(list,"Hungry    ·    %d portions on hand"%p.food_portions,16,book.GOLD)
  if booking!=null:
   book.line(list,booking.label,17,book.GOLD)
   choice(booking.line,booking.button,book.submit.bind(booking.line),list)
  elif host.frame.get("ownActivity")!=null:book.line(list,"Now    /    "+str(host.frame.ownActivity).capitalize(),16)
  if journal!=null:
   for notice in journal.limits:book.line(list,notice,16,book.GOLD)
  if counters.size():choice("Counters","Local counters    ·    %d"%counters.size(),select.bind("Counters"),list)
  if r.people.size():choice("People","People here    ·    %d"%r.people.size(),select.bind("People"),list)
  if journal!=null and (actions.size() or journal.records.size() or journal.limits.size()):
   choice("Street book","Street book    ·    "+("Incidents & records" if journal.records.size() else "Local risks"),select.bind("Street book"),list)
  for observed in r.venueWork.observed:
   if page=="Here" and host.frame.get("away",false):
    choice("view-"+observed.siteId,"View "+observed.name+"    ·    Free",frontage.bind(observed.siteId),list)
   book.line(list,observed.name+"   /   %dd earned"%observed.earned.paid,17,book.GOLD)
  for pair in [["Travel","Walk & visit"],["Rest","Food, lodging & rest"],["Time","Wait or follow the clock"]]:
   choice(pair[0],pair[1],select.bind(pair[0]),list)
 elif page=="Street book":
  for notice in journal.limits:book.line(list,notice,16,book.GOLD)
  for entry in journal.records:
   book.line(list,entry.when,16,book.GOLD)
   book.line(list,entry.text,16)
  if actions.size():book.line(list,"Choices that risk prosecution",17,book.GOLD)
  card_choices(list,actions)
 elif page=="Counters":
  for row in counters:
   choice("counter-"+str(int(row.firm)),row.name,select.bind("Counter",row.firm),list)
 elif service!=null:
  if not service.has("offer"):
   choice("inspect","Ask for terms    ·    15 min",trade.bind("inspectcounter"),list)
  else:
   var o=service.offer
   book.line(list,"%s    /    %s"%[o.clerk,o.item.capitalize()],19)
   book.line(list,"%d in stock    ·    %d held by you"%[o.stock,o.owned],16)
   if o.maxBuy>0:choice("buy","Buy one    ·    %dd    /    30 min"%o.ask,trade.bind("localbuy"),list)
   if o.maxSell>0:choice("sell","Sell one    ·    %dd    /    30 min"%o.bid,trade.bind("localsell"),list)
   if not o.maxBuy and not o.maxSell:book.line(list,"No exchange available at these terms.")
 elif page=="People":
  for person in r.people:
   choice("person-"+str(int(person.id)),identity(person),select.bind("Person",person.id),list)
 if busy and page in ["Rest","Time","Travel"]:
  book.line(list,booking.label+". Starting another activity interrupts it.",16,book.GOLD)
  choice(booking.line,booking.button,book.submit.bind(booking.line),list)
 for x in r.options:
  var parts=x.line.split(" ")
  var verb=parts[0]
  if verb=="follow":continue
  var group="Here"
  var label=x.label
  if verb in ["walk","go"]:group="Travel"
  elif verb in ["eat","rentroom","sleep","buybread"]:group="Rest"
  elif verb in ["idle","step"]:group="Time"
  elif verb in ["askduty","meet"]:
   if not who or int(parts[1])!=focus_id:continue
   group="Person"
  elif verb.begins_with("venue-"):
   var kind=verb.trim_prefix("venue-")
   if kind=="observe":label+="    ·    Free"
   for observed in r.venueWork.observed:
    if observed.siteId==parts[1] and observed.minutes.has(kind):label+="    ·    %d min"%observed.minutes[kind]
  if page==group or (page=="Frontage" and verb.begins_with("venue-") and parts[1]==site):choice(x.line,label,book.submit.bind(x.line),list)
 if page in ["Counter","Person"]:card_choices(list,actions)
 if page!="Here":
  var prev="People" if who else ("Counters" if page=="Counter" else "Here")
  choice("Back","‹    "+prev,select.bind(prev),rows)
