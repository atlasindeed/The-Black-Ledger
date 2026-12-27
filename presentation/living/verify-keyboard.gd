extends SceneTree
# Native input through Godot's root viewport; no pressed signal injection.
var daybook
var diagram
var failures:Array[String]=[]
var orders:Array=[]
var returns=0

func _initialize():
 call_deferred("exercise")

func check(ok:bool,message:String):
 if not ok:
  failures.append(message)
  print("FAIL ",message)

func settled():
 for _i in 2:
  await process_frame

func key(code:Key,shift=false):
 for down in [true,false]:
  var e=InputEventKey.new()
  e.keycode=code
  e.physical_keycode=code
  e.shift_pressed=shift
  e.pressed=down
  root.push_input(e,true)
 await settled()

func mouse_click(point:Vector2):
 for down in [true,false]:
  var e=InputEventMouseButton.new()
  e.position=point
  e.global_position=point
  e.button_index=MOUSE_BUTTON_LEFT
  e.pressed=down
  root.push_input(e,true)
 await settled()

func clipped_by_scroll(control:Control)->bool:
 var ancestor=control.get_parent()
 while ancestor!=null:
  if ancestor is ScrollContainer and not ancestor.get_global_rect().intersects(control.get_global_rect()):
   return true
  ancestor=ancestor.get_parent()
 return false

func scan(label:String,reverse=false)->Array:
 var focused=root.gui_get_focus_owner()
 if focused!=null:focused.release_focus()
 var visited:Array=[]
 var disabled:Array[String]=[]
 var clipped:Array[String]=[]
 for _i in 180:
  await key(KEY_TAB,reverse)
  var c=root.gui_get_focus_owner()
  if c==null or visited.has(c):break
  visited.append(c)
  if c is BaseButton and c.disabled:disabled.append(c.text)
  if clipped_by_scroll(c):clipped.append(c.text if c is BaseButton else str(c.name))
 check(not visited.is_empty(),label+": real Tab did not reach any controls")
 check(disabled.is_empty(),label+": disabled controls in Tab traversal: "+str(disabled))
 check(clipped.is_empty(),label+": focused controls clipped by a Daybook scroll column: "+str(clipped))
 print("TAB ",label," · ",visited.size()," distinct controls · disabled: ",disabled," · clipped: ",clipped)
 return visited

func packet(name:String)->Dictionary:
 var dir=OS.get_environment("LEDGER_KEYBOARD_DIR")
 return JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(name+".json")))

func exercise():
 root.size=Vector2i(1280,800)
 daybook=load("res://daybook.gd").new()
 root.add_child(daybook)
 daybook.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 daybook.order.connect(func(action,target):orders.append([action,target]))
 var fresh=packet("fresh")
 var market=packet("market")
 var quote=packet("quote")
 daybook.show_view(fresh.player,fresh.receipt)
 await settled()
 var forward=await scan("fresh daybook")
 var backward=await scan("fresh daybook reverse",true)
 check(daybook.actions["sleep"] in forward and daybook.actions["sleep"] in backward,"enabled sleep must be reachable in both directions")
 for action in ["work","buybread","eat","rentroom","home","apply","searchprovision"]:
  check(daybook.actions[action].disabled,"fresh fixture should disable "+action)
  check(daybook.actions[action] not in forward and daybook.actions[action] not in backward,"disabled "+action+" must be skipped")
 # Use real keyboard activation of the existing modal's visible opener.
 daybook.actions["localmarket"].grab_focus()
 await key(KEY_ENTER)
 check(daybook.trade_sheet.visible,"keyboard Enter opens the existing Local counters panel")
 var empty=await scan("empty counter panel")
 check(daybook.seller_list.disabled and daybook.seller_list not in empty,"empty seller selector must skip focus")
 check(daybook.actions["inspectcounter"].disabled and daybook.actions["inspectcounter"] not in empty,"unavailable inspection must skip focus")
 check(daybook.actions["localbuy"].disabled and daybook.actions["localbuy"] not in empty,"unquoted purchase must skip focus")
 daybook.show_view(market.player,market.receipt)
 await settled()
 var available=await scan("live market counter")
 check(not daybook.seller_list.disabled and daybook.seller_list in available,"seller selector restored when a real counter appears")
 check(not daybook.actions["inspectcounter"].disabled and daybook.actions["inspectcounter"] in available,"inspection restored when real counter appears")
 check(daybook.actions["localbuy"].disabled and daybook.actions["localbuy"] not in available,"unquoted purchase remains disabled")
 daybook.show_view(quote.player,quote.receipt)
 await settled()
 var priced=await scan("inspected live quote")
 check(not daybook.actions["localbuy"].disabled and daybook.actions["localbuy"] in priced,"purchase restored after real quote")
 check(daybook.actions["localsell"].disabled and daybook.actions["localsell"] not in priced,"sale without held inventory remains disabled")
 # Returning to a fresh actual projection invalidates the previously focused buy.
 daybook.actions["localbuy"].grab_focus()
 daybook.show_view(fresh.player,fresh.receipt)
 await settled()
 check(root.gui_get_focus_owner()!=daybook.actions["localbuy"],"invalidated quote loses current keyboard focus")
 var invalidated=await scan("quote invalidated")
 check(daybook.actions["localbuy"].disabled and daybook.actions["localbuy"] not in invalidated,"purchase removed when quote becomes unavailable")
 check(orders.is_empty(),"focus and opening the counter must not emit a world order")
 daybook.hide()
 diagram=load("res://city_map.gd").new()
 root.add_child(diagram)
 diagram.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 diagram.walk_requested.connect(func(ward):orders.append(["walk",ward]))
 diagram.return_requested.connect(func():returns+=1)
 diagram.show_packet(fresh.cityMap,fresh.receipt)
 await settled()
 var initial=await scan("map current ward")
 check(diagram.walk_button.disabled and diagram.walk_button not in initial,"current ward must skip unavailable Walk")
 check(diagram.back_button in initial,"map return stays keyboard accessible")
 var adjacent=int(fresh.cityMap.adjacent[0])
 var w=fresh.cityMap.wards.filter(func(row):return int(row.id)==adjacent)[0]
 await mouse_click(diagram.project(w.center))
 check(diagram.selected_ward==adjacent,"map clicked adjacent ward")
 var selected=await scan("map adjacent ward")
 check(not diagram.walk_button.disabled and diagram.walk_button in selected,"Walk restored for selected adjacent ward")
 diagram.back_button.grab_focus()
 await key(KEY_ENTER)
 check(returns==1,"map Return activated once by keyboard")
 check(orders.is_empty(),"map selection and return must not emit a walk or world order")
 print("KEYBOARD PROOF ", "PASS" if failures.is_empty() else "FAILED", " · ",failures.size()," checks failed")
 quit(0 if failures.is_empty() else 1)
