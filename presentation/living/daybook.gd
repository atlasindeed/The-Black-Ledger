extends "res://art/player.gd"

# Use the original player slice on the active life. The standalone checkout
# picker is unnecessary here because the client is inside its trusted repo.
signal order(action: String, target: String)
signal return_to_plate
var banking_amount: SpinBox
var banking_status: Label
var banking_row: HBoxContainer
var possessions_panel: VBoxContainer
var possessions_list: OptionButton
var possession_details: Label
var possession_id: String=""
var gear_shop: OptionButton
var gear_details: Label
var gear_swatch: ColorRect
var outfit_details: Label
var gear_product: String=""
var clinic_panel: VBoxContainer
var clinic_status: Label
var clinic_receipt: Label
var payroll_panel: VBoxContainer
var payroll_text: Label
var outlet_shade:ColorRect
var outlet_sheet:PanelContainer
var outlet_list:OptionButton
var outlet_details:Label
var outlet_notice:Label
var outlet_result:Label
var outlet_id:int=-1
var processor_shade:ColorRect
var processor_sheet:PanelContainer
var processor_list:OptionButton
var processor_quote:Label
var processor_history:Label
var processor_receipt:Label
var processor_id:int=-1
var input_shade:ColorRect
var input_sheet:PanelContainer
var input_buyer:OptionButton
var input_supplier:OptionButton
var input_quantity:SpinBox
var input_details:Label
var input_history:Label
var input_receipt:Label
var input_buyer_id:int=-1
var input_supplier_id:int=-1
var lesson_shade:ColorRect
var lesson_sheet:PanelContainer
var lesson_teacher:Label
var lesson_list:OptionButton
var lesson_details:Label
var lesson_history:Label
var lesson_receipt:Label
var lesson_teacher_id:int=-1
var transit_shade:ColorRect
var transit_sheet:PanelContainer
var transit_current:Label
var transit_pay:Label
var transit_service:Label
var transit_vacancies:OptionButton
var transit_proposals:OptionButton
var transit_rate:SpinBox
var transit_history:Label
var transit_receipt:Label
var transit_vacancy_id:String=""
var transit_proposal_id:String=""
var local_work_shade:ColorRect
var local_work_sheet:PanelContainer
var local_work_current:Label
var local_work_pay:Label
var local_work_notice:Label
var local_work_titles:Label
var local_work_history:Label
var local_work_receipt:Label
var local_work_ward:String=""
var development_note: Label
const DevelopmentContext=preload("res://development_context.gd")
var food_bulletin: Label
var tool_panel:VBoxContainer
var tool_shop:OptionButton
var tool_owned:OptionButton
var tool_details:Label
var monthly_provision: Label
var family_food_row: VBoxContainer
var family_food_contacts: OptionButton
var family_food_receipt: Label
var venue_panel: VBoxContainer
var venue_status: Label
var venue_id:String=""

func _ready():
 super._ready()
 constrain_daybook_columns()
 setup_counter()
 setup_outlets()
 setup_processor_capital()
 setup_transit_employment()
 setup_local_employment()
 setup_business_inputs()
 setup_staffed_education()
 repo.get_parent().hide()
 headline.get_parent().add_child(btn("Return to the scene",return_to_plate.emit))
 var controls=actions["work"].get_parent()
 actions["apply"]=btn("Apply for a regular job",func():order.emit("apply",str(focus_id)))
 actions["market"]=btn("Visit the market",func():order.emit("market",""))
 actions["wait4h"]=btn("Wait four hours",func():order.emit("wait4h",""))
 actions["searchprovision"]=btn("Record local food search",func():order.emit("searchprovision",""))
 for action in ["apply","market","wait4h","searchprovision"]:controls.add_child(actions[action])
 venue_panel=VBoxContainer.new()
 controls.add_child(venue_panel)
 venue_status=label("",15)
 venue_status.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 venue_panel.add_child(venue_status)
 for key_name in ["observe","shift","affiliation","appointment"]:
  var k=key_name
  var action="venue-"+k
  actions[action]=btn({"observe":"Observe public venue","shift":"Work a paid venue shift","affiliation":"Accept earned affiliation","appointment":"Apply for regular appointment"}[k],func():order.emit(action,venue_id))
  venue_panel.add_child(actions[action])
 venue_panel.hide()
 food_bulletin=label("",15)
 notice.get_parent().add_child(food_bulletin)
 food_bulletin.hide()
 development_note=label("",15)
 development_note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 notice.get_parent().add_child(development_note)
 development_note.hide()
 monthly_provision=label("",15)
 monthly_provision.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 monthly_provision.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 subline.get_parent().add_child(monthly_provision)
 subline.get_parent().move_child(monthly_provision,subline.get_index()+1)
 monthly_provision.hide()
 family_food_row=VBoxContainer.new()
 notice.get_parent().add_child(family_food_row)
 family_food_row.hide()
 family_food_contacts=OptionButton.new()
 family_food_contacts.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 family_food_row.add_child(family_food_contacts)
 actions["shareprovision"]=btn("Share one held serving",func():
  if family_food_contacts.selected>=0:order.emit("shareprovision",str(family_food_contacts.get_item_metadata(family_food_contacts.selected))))
 family_food_row.add_child(actions["shareprovision"])
 family_food_receipt=label("",15)
 family_food_row.add_child(family_food_receipt)
 banking_status=label("Savings counter",16)
 notice.get_parent().add_child(banking_status)
 actions["savingsdesk"]=btn("Visit the savings counter",func():order.emit("savingsdesk",""))
 notice.get_parent().add_child(actions["savingsdesk"])
 banking_row=HBoxContainer.new()
 notice.get_parent().add_child(banking_row)
 banking_row.hide()
 banking_amount=SpinBox.new()
 banking_amount.min_value=1
 banking_amount.max_value=6033006
 banking_amount.value=1
 banking_amount.custom_minimum_size.x=85
 banking_row.add_child(banking_amount)
 actions["bankdeposit"]=btn("Deposit",func():order.emit("bankdeposit",str(int(banking_amount.value))))
 actions["bankwithdraw"]=btn("Withdraw",func():order.emit("bankwithdraw",str(int(banking_amount.value))))
 banking_row.add_child(actions["bankdeposit"])
 banking_row.add_child(actions["bankwithdraw"])
 banking_amount.value_changed.connect(func(_value):update_banking())
 actions["medical"]=btn("Medical care",func():clinic_panel.visible=not clinic_panel.visible)
 notice.get_parent().add_child(actions["medical"])
 clinic_panel=VBoxContainer.new()
 notice.get_parent().add_child(clinic_panel)
 clinic_panel.hide()
 clinic_status=label("",16)
 clinic_panel.add_child(clinic_status)
 var clinic_row=HBoxContainer.new()
 clinic_panel.add_child(clinic_row)
 actions["clinicwalk"]=btn("Walk toward clinic",func():order.emit("walk",str(view.get("medical",{}).get("ward",0))))
 actions["clinicwait"]=btn("Wait 15 min",func():order.emit("counterwait",""))
 actions["consultclinic"]=btn("Consult",func():order.emit("consultclinic",""))
 for id in ["clinicwalk","clinicwait","consultclinic"]:clinic_row.add_child(actions[id])
 clinic_receipt=label("",15)
 clinic_panel.add_child(clinic_receipt)
 actions["payroll"]=btn("Accounts & payroll",func():payroll_panel.visible=not payroll_panel.visible)
 notice.get_parent().add_child(actions["payroll"])
 payroll_panel=VBoxContainer.new()
 notice.get_parent().add_child(payroll_panel)
 payroll_panel.hide()
 var payroll_scroll=ScrollContainer.new()
 payroll_scroll.custom_minimum_size.y=155
 payroll_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 payroll_panel.add_child(payroll_scroll)
 payroll_text=label("",15)
 payroll_text.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 payroll_text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 payroll_scroll.add_child(payroll_text)
 actions["possessions"]=btn("Possessions",func():possessions_panel.visible=not possessions_panel.visible)
 notice.get_parent().add_child(actions["possessions"])
 possessions_panel=VBoxContainer.new()
 notice.get_parent().add_child(possessions_panel)
 possessions_panel.hide()
 possessions_list=OptionButton.new()
 possessions_list.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 possessions_panel.add_child(possessions_list)
 possessions_list.item_selected.connect(func(index):possession_id=str(possessions_list.get_item_metadata(index));update_possession_actions())
 possession_details=label("",15)
 possessions_panel.add_child(possession_details)
 var item_controls=HBoxContainer.new()
 possessions_panel.add_child(item_controls)
 for spec in [["equipitem","Equip"],["putawayitem","Take off"],["collectitem","Collect"]]:
  actions[spec[0]]=btn(spec[1],send_possession.bind(spec[0]))
  item_controls.add_child(actions[spec[0]])
 actions["buyshoes"]=btn("Buy shoes · 7d",func():order.emit("buyshoes",""))
 possessions_panel.add_child(actions["buyshoes"])
 gear_shop=OptionButton.new()
 gear_shop.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 possessions_panel.add_child(gear_shop)
 gear_shop.item_selected.connect(func(index):gear_product=str(gear_shop.get_item_metadata(index));update_gear_actions())
 gear_details=label("",15)
 possessions_panel.add_child(gear_details)
 gear_swatch=ColorRect.new()
 gear_swatch.custom_minimum_size.y=8
 gear_swatch.hide()
 possessions_panel.add_child(gear_swatch)
 actions["buygear"]=btn("Buy selected item",func():order.emit("buygear",gear_product))
 possessions_panel.add_child(actions["buygear"])
 tool_panel=VBoxContainer.new()
 possessions_panel.add_child(tool_panel)
 tool_panel.add_child(label("Tools",17))
 tool_shop=OptionButton.new()
 tool_shop.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 tool_panel.add_child(tool_shop)
 tool_shop.item_selected.connect(func(_index):update_tool_actions())
 actions["buytool"]=btn("Buy selected tool",func():
  if tool_shop.selected>=0:order.emit("buytool",str(tool_shop.get_item_metadata(tool_shop.selected))))
 tool_panel.add_child(actions["buytool"])
 tool_owned=OptionButton.new()
 tool_owned.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 tool_panel.add_child(tool_owned)
 tool_owned.item_selected.connect(func(_index):update_tool_actions())
 tool_details=label("",15)
 tool_panel.add_child(tool_details)
 var tool_controls=HBoxContainer.new()
 tool_panel.add_child(tool_controls)
 actions["selecttool"]=btn("Select tool",func():
  if tool_owned.selected>=0:order.emit("selecttool",str(tool_owned.get_item_metadata(tool_owned.selected))))
 actions["cleartool"]=btn("Clear selected tool",func():order.emit("cleartool",""))
 tool_controls.add_child(actions["selecttool"])
 tool_controls.add_child(actions["cleartool"])
 outfit_details=label("",15)
 possessions_panel.add_child(outfit_details)
 redraw()

# The original Daybook columns grow with evidence and available controls.
# Preserve the same actor plate and commands, but allow each column to scroll
# instead of pushing the return control beyond the viewport.
func constrain_daybook_columns():
 var left=notice.get_parent()
 var right=actions["work"].get_parent()
 var main=left.get_parent()
 for column in [left,right]:
  var at=column.get_index()
  var scroll=ScrollContainer.new()
  # Make the newly focused action visible in the scrolled Daybook column.
  scroll.follow_focus=true
  scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
  scroll.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
  scroll.size_flags_stretch_ratio=column.size_flags_stretch_ratio
  scroll.custom_minimum_size.x=column.custom_minimum_size.x
  main.add_child(scroll)
  main.move_child(scroll,at)
  column.reparent(scroll,false)
  column.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  column.size_flags_vertical=Control.SIZE_EXPAND_FILL
 image.custom_minimum_size.y=215

func invoke(action:String,target:String):
 order.emit(action,target)

func show_view(packet:Dictionary,message:String):
 view=packet
 feedback.text=message
 if outlet_sheet!=null and outlet_sheet.visible:outlet_result.text=message
 if processor_sheet!=null and processor_sheet.visible:processor_receipt.text=message
 if transit_sheet!=null and transit_sheet.visible:transit_receipt.text=message
 if local_work_sheet!=null and local_work_sheet.visible:local_work_receipt.text=message
 if input_sheet!=null and input_sheet.visible:input_receipt.text=message
 if lesson_sheet!=null and lesson_sheet.visible:lesson_receipt.text=message
 redraw()

# In Godot, a disabled BaseButton may still receive keyboard focus. Keep
# availability and its Tab stop in sync, including updates from selectors.
# These buttons and OptionButtons use the ordinary FOCUS_ALL policy.
func set_action_disabled(control:BaseButton,unavailable:bool):
 control.disabled=unavailable
 control.focus_mode=Control.FOCUS_NONE if unavailable else Control.FOCUS_ALL

func redraw():
 super.redraw()
 # The inherited standalone slice owns the initial action eligibility.
 # Apply the same keyboard policy, without changing its controls or rules.
 for control in actions.values():set_action_disabled(control,control.disabled)
 update_counter()
 if not actions.has("apply"):return
 set_action_disabled(actions["apply"],view.is_empty() or actions["work"].disabled or view.get("ended",false))
 if venue_panel != null:
  var v:Dictionary=view.get("venue_work",{})
  var nearby:Array=v.get("nearby",[])
  var observed:Array=v.get("observed",[])
  venue_panel.visible=not nearby.is_empty()
  if not nearby.is_empty():
   venue_id=str(nearby[0].siteId)
   var o:Dictionary=observed[0] if not observed.is_empty() else {}
   venue_status.text="Public venue · observe its frontage" if o.is_empty() else "%s · %dd earned in recorded shifts"%[str(o.name),int(o.earned.paid)]
   set_action_disabled(actions["venue-observe"],not o.is_empty())
   for vkey in ["shift","affiliation","appointment"]:
    set_action_disabled(actions["venue-"+vkey],o.is_empty() or not o.get("actions",{}).get(vkey,false))

 set_action_disabled(actions["market"],view.is_empty() or view.get("ended",false))
 set_action_disabled(actions["wait4h"],view.is_empty() or view.get("ended",false))

 var food_search:Dictionary=view.get("provision_search",{})
 set_action_disabled(actions["searchprovision"],view.is_empty() or view.get("ended",false) or not food_search.get("available",false))
 actions["searchprovision"].text="Record local food search" if food_search.get("last")==null else "Food search · "+str(food_search.last.status)
 var bulletin=food_search.get("local_bulletin")
 food_bulletin.visible=bulletin!=null
 if bulletin!=null:food_bulletin.text="Local notice · %d funded searches not served here (week %d); not orders."%[int(bulletin.count),int(bulletin.week)]
 update_development_context()
 update_monthly_provision()
 update_family_food()
 update_banking()
 update_medical()
 update_payroll()
 update_outlets()
 update_processor_capital()
 update_transit_employment()
 update_local_employment()
 update_business_inputs()
 update_staffed_education()
 update_possessions()

func update_development_context():
 if development_note==null:return
 var rows=view.get("development",[])
 development_note.visible=not rows.is_empty()
 var text=PackedStringArray()
 for row in rows:text.append(" · ".join(DevelopmentContext.lines(row)))
 development_note.text="\n".join(text)

func update_family_food():
 if family_food_row==null:return
 var family:Dictionary=view.get("family_provisions",{})
 var contacts:Array=family.get("contacts",[])
 family_food_contacts.clear()
 for contact in contacts:
  family_food_contacts.add_item(str(contact.name)+" · "+str(contact.relationship))
  family_food_contacts.set_item_metadata(family_food_contacts.item_count-1,str(int(contact.person)))
 var receipt=family.get("receipt")
 family_food_row.visible=not contacts.is_empty() or receipt!=null
 family_food_contacts.visible=not contacts.is_empty()
 actions["shareprovision"].visible=not contacts.is_empty()
 set_action_disabled(actions["shareprovision"],view.get("ended",false))
 family_food_receipt.visible=receipt!=null
 if receipt!=null:family_food_receipt.text="Shared a serving with "+str(receipt.name)+" · week "+str(receipt.week)

func update_banking():
 if banking_status==null or view.is_empty():return
 var savings:Dictionary=view.get("savings",{})
 var balance=int(savings.get("balance",0))
 var service=bool(savings.get("available",false)) and not view.get("ended",false)
 banking_status.text="Savings: %dd · %s"%[balance,("Counter open: "+str(savings.get("clerk",""))) if service else "Counter currently unavailable"]
 set_action_disabled(actions["savingsdesk"],view.get("ended",false) or int(view["location"]["id"])==0)
 banking_row.visible=service
 set_action_disabled(actions["bankdeposit"],not service or banking_amount.value>int(view["cash"]))
 set_action_disabled(actions["bankwithdraw"],not service or banking_amount.value>balance)


func send_possession(action:String):
 if not possession_id.is_empty():order.emit(action,possession_id)

func update_possessions():
 if possessions_panel==null or view.is_empty():return
 var goods:Array=view.get("possessions",[])
 var capacity:Dictionary=view.get("carrying",{})
 actions["possessions"].text="Possessions (%d) · carried space %d/%d"%[goods.size(),int(capacity.get("used",0)),int(capacity.get("limit",16))]
 possessions_list.clear()
 var picked=-1
 for x in goods:
  var index=possessions_list.item_count
  possessions_list.add_item(str(x.label)+(" · equipped" if x.equipped else " · "+str(x.custody)))
  possessions_list.set_item_metadata(index,x.id)
  if x.id==possession_id:picked=index
 if picked<0 and not goods.is_empty():picked=0
 if picked>=0:
  possessions_list.select(picked)
  possession_id=str(possessions_list.get_item_metadata(picked))
 else:possession_id=""
 var offer:Dictionary=view.get("footwear",{})
 actions["buyshoes"].visible=bool(offer.get("local",false))
 set_action_disabled(actions["buyshoes"],not offer.get("available",false) or view.get("ended",false))
 update_possession_actions()
 update_gear_shop()
 update_tools()

func update_gear_shop():
 var shop:Dictionary=view.get("wardrobe",{})
 var offerings:Array=shop.get("offers",[])
 gear_shop.visible=shop.get("local",false)
 gear_details.visible=gear_shop.visible
 actions["buygear"].visible=gear_shop.visible
 gear_shop.clear()
 var picked=-1
 for x in offerings:
  var n=gear_shop.item_count
  gear_shop.add_item("%s · %dd · %d in stock"%[x.label,x.price,x.stock])
  gear_shop.set_item_metadata(n,x.product)
  if x.product==gear_product:picked=n
 if picked<0 and not offerings.is_empty():picked=0
 if picked>=0:
  gear_shop.select(picked)
  gear_product=str(gear_shop.get_item_metadata(picked))
 else:gear_product=""
 var outfit:Dictionary=view.get("outfit",{})
 var pieces:Array=outfit.get("slots",[])
 outfit_details.text="Outfit: "+(", ".join(pieces.map(func(x):return str(x.label))) if not pieces.is_empty() else "No recorded equipped items")
 if outfit.get("comfort",null)!=null:
  outfit_details.text+=" · comfort %d · formality %d"%[int(outfit.comfort),int(outfit.formality)]
 update_gear_actions()

func update_gear_actions():
 var selected:Dictionary={}
 for x in view.get("wardrobe",{}).get("offers",[]):
  if x.product==gear_product:selected=x;break
 gear_details.text="" if selected.is_empty() else "%s · comfort %d · warmth %d · formality %d · %d-week service"%[selected.material,selected.comfort,selected.warmth,selected.formality,selected.serviceWeeks]
 var visual:Dictionary=selected.get("visual",{})
 gear_swatch.visible=gear_shop.visible and visual.has("color")
 if gear_swatch.visible:gear_swatch.color=Color(visual.color)
 set_action_disabled(actions["buygear"],not selected.get("available",false) or view.get("ended",false))

func update_tools():
 if tool_panel==null:return
 var tools:Dictionary=view.get("tools",{})
 tool_panel.visible=not tools.is_empty()
 if tools.is_empty():return
 var offer_id:String="" if tool_shop.selected<0 else str(tool_shop.get_item_metadata(tool_shop.selected))
 var owned_id:String="" if tool_owned.selected<0 else str(tool_owned.get_item_metadata(tool_owned.selected))
 tool_shop.clear()
 tool_owned.clear()
 var offer_index:int=-1
 var owned_index:int=-1
 for x in tools.get("offers",[]):
  var id:String=str(int(x.facility))+" "+str(x.product)
  var n:int=tool_shop.item_count
  tool_shop.add_item("%s · %s · %dd · %d in stock"%[x.label,x.seller,int(x.price),int(x.stock)])
  tool_shop.set_item_metadata(n,id)
  if id==offer_id:offer_index=n
 for x in tools.get("owned",[]):
  var n:int=tool_owned.item_count
  tool_owned.add_item(str(x.label)+(" · selected" if x.selected else "")+(" · replacement due" if x.due else ""))
  tool_owned.set_item_metadata(n,x.id)
  if str(x.id)==owned_id:owned_index=n
 if tool_shop.item_count>0:tool_shop.select(max(0,offer_index))
 if tool_owned.item_count>0:tool_owned.select(max(0,owned_index))
 tool_shop.visible=tool_shop.item_count>0
 actions["buytool"].visible=tool_shop.visible
 tool_owned.visible=tool_owned.item_count>0
 update_tool_actions()

func update_tool_actions():
 if tool_panel==null or not tool_panel.visible:return
 var tools:Dictionary=view.get("tools",{})
 var offer:Dictionary={}
 var owned:Dictionary={}
 if tool_shop.selected>=0:
  var id:String=str(tool_shop.get_item_metadata(tool_shop.selected))
  for x in tools.get("offers",[]):
   if str(int(x.facility))+" "+str(x.product)==id:offer=x;break
 if tool_owned.selected>=0:
  var id:String=str(tool_owned.get_item_metadata(tool_owned.selected))
  for x in tools.get("owned",[]):
   if str(x.id)==id:owned=x;break
 tool_details.text="No carried tools." if owned.is_empty() else "%s · %d recorded use units"%[owned.label,int(owned.conditionUnits)]
 set_action_disabled(actions["buytool"],not offer.get("available",false) or view.get("ended",false))
 set_action_disabled(actions["selecttool"],not owned.get("canSelect",false) or view.get("ended",false))
 set_action_disabled(actions["cleartool"],not tools.get("canClear",false) or view.get("ended",false))

func update_possession_actions():
 var selected:Dictionary={}
 for x in view.get("possessions",[]):
  if x.id==possession_id:selected=x;break
 possession_details.text="No recorded durable possessions." if selected.is_empty() else "%s · %s · %s"%[selected.label,selected.condition,selected.custody]
 if selected.get("conditionPercent",null)!=null:possession_details.text+=" · service %d%%"%int(selected.conditionPercent)
 var fit_value=selected.get("fit",null)
 if fit_value is Dictionary:possession_details.text+=" · "+str(fit_value.get("size",fit_value.get("kind","fit")))
 for spec in [["equipitem","canEquip"],["putawayitem","canPutAway"],["collectitem","canCollect"]]:
  set_action_disabled(actions[spec[0]],not selected.get(spec[1],false) or view.get("ended",false))

# The counter is a view of the current life. The simulator supplies all
# prices, availability, limits and receipts, including after a reload.
var shade:ColorRect
var trade_sheet: PanelContainer
var seller_list: OptionButton
var trade_quantity: SpinBox
var trade_terms: Label
var trade_summary: Label
var trade_receipt: Label
var selected_seller := -1

func setup_counter():
 actions["localmarket"]=btn("Local counters",func():shade.show();trade_sheet.show();update_counter())
 notice.get_parent().add_child(actions["localmarket"])
 shade=ColorRect.new()
 shade.color=Color(0.03,0.06,0.07,0.77)
 add_child(shade)
 shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 shade.hide()
 trade_sheet=PanelContainer.new()
 add_child(trade_sheet)
 trade_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 trade_sheet.offset_left=-360
 trade_sheet.offset_right=360
 trade_sheet.offset_top=-252
 trade_sheet.offset_bottom=252
 var paper:=StyleBoxFlat.new()
 paper.bg_color=Color("#202827")
 paper.border_color=Color("#c1a16a")
 paper.set_border_width_all(2)
 paper.set_content_margin_all(26)
 trade_sheet.add_theme_stylebox_override("panel",paper)
 var sheet:=VBoxContainer.new()
 sheet.add_theme_constant_override("separation",12)
 trade_sheet.add_child(sheet)
 var heading=label("BLACKWATER    /    Local counters",26)
 heading.add_theme_color_override("font_color",Color("#e5c58d"))
 sheet.add_child(heading)
 trade_summary=label("",17)
 sheet.add_child(trade_summary)
 seller_list=OptionButton.new()
 seller_list.fit_to_longest_item=false
 sheet.add_child(seller_list)
 seller_list.item_selected.connect(func(i):selected_seller=seller_list.get_item_id(i);update_counter())
 var visit:=HBoxContainer.new()
 sheet.add_child(visit)
 actions["inspectcounter"]=btn("Inspect offer · 15 min",func():order.emit("inspectcounter",str(selected_seller)))
 actions["counterwait"]=btn("Wait · 15 min",func():order.emit("counterwait",""))
 visit.add_child(actions["inspectcounter"])
 visit.add_child(actions["counterwait"])
 trade_terms=label("",18)
 trade_terms.custom_minimum_size.y=78
 sheet.add_child(trade_terms)
 var line:=HBoxContainer.new()
 sheet.add_child(line)
 trade_quantity=SpinBox.new()
 trade_quantity.min_value=1
 trade_quantity.custom_minimum_size.x=105
 line.add_child(trade_quantity)
 for k in ["localbuy","localsell"]:
  actions[k]=btn(k,submit_trade.bind(k))
  actions[k].size_flags_horizontal=Control.SIZE_EXPAND_FILL
  line.add_child(actions[k])
 trade_quantity.value_changed.connect(func(_n):update_totals())
 trade_receipt=label("",16)
 trade_receipt.size_flags_vertical=Control.SIZE_EXPAND_FILL
 trade_receipt.add_theme_color_override("font_color",Color("#e5c58d"))
 sheet.add_child(trade_receipt)
 sheet.add_child(btn("Back to the daybook",func():trade_sheet.hide();shade.hide()))
 trade_sheet.hide()

func selected_terms()->Dictionary:
 for row in view.local_market.counters:
  if int(row.firm)==selected_seller:return row.get("offer",{})
 return {}

func update_counter():
 if trade_sheet==null or not trade_sheet.visible or not view.has("local_market"):return
 var market:Dictionary=view.local_market
 var items:=PackedStringArray()
 for lot in market.inventory:items.append("%d × %s"%[lot.count,lot.item])
 trade_summary.text="%s  ·  %02d:%02d  ·  %dd cash  ·  Food × %d  ·  Bag %d/%d\n%s"%[view.location.name,view.clock.hour,view.clock.minute,view.cash,view.food_portions,view.carrying.used,view.carrying.limit,", ".join(items) if items.size() else "No loose trade goods"]
 seller_list.clear()
 for row in market.counters:seller_list.add_item(row.name,int(row.firm))
 var i=seller_list.get_item_index(selected_seller) if selected_seller>=0 else -1
 if i<0 and seller_list.item_count>0:i=0
 selected_seller=seller_list.get_item_id(i) if i>=0 else -1
 if i>=0:seller_list.select(i)
 set_action_disabled(seller_list,i<0)
 set_action_disabled(actions["inspectcounter"],i<0)
 var t:=selected_terms()
 trade_terms.text="No known counter is serving here. Visit Market Ward during a shift, or meet a local proprietor." if i<0 else "Ask for the current prices and available quantities."
 if not t.is_empty():
  trade_terms.text="%s  ·  %s  ·  %s\nOffers %d at %dd each   /   Seeks %d at %dd each\nYou hold %d. Each transaction takes 30 minutes."%[t.clerk,t.item,t.law,t.stock,t.ask,t.request,t.bid,t.owned]
 trade_quantity.max_value=max(1,t.get("maxBuy",0),t.get("maxSell",0))
 trade_receipt.text=market.receipt
 if t.is_empty() and market.receipt.is_empty():trade_receipt.text="Only known, staffed premises appear. A visit takes real time."
 if not t.is_empty() and t.law!="licensed":trade_terms.text+="  ·  Court exposure"
 update_totals()

func update_totals():
 var t:=selected_terms()
 var n:=int(trade_quantity.value)
 set_action_disabled(actions["localbuy"],n>t.get("maxBuy",0))
 set_action_disabled(actions["localsell"],n>t.get("maxSell",0))
 actions["localbuy"].text="Buy · %dd"%(n*t.ask) if not t.is_empty() else "Buy"
 actions["localsell"].text="Sell · %dd"%(n*t.bid) if not t.is_empty() else "Sell"

func submit_trade(k:String):
 order.emit(k,"%d %d"%[selected_seller,int(trade_quantity.value)])

func update_medical():
 if clinic_panel==null:return
 var c:Dictionary=view.get("medical",{})
 var exists=bool(c.get("established",false))
 actions["medical"].visible=exists
 if not exists:
  clinic_panel.hide()
  return
 var here=bool(c.get("located",false))
 var care=bool(c.get("needsCare",false))
 var available=bool(c.get("available",false)) and not view.get("ended",false)
 var provider=c.get("provider")
 var location="Old Borough"
 for w in view.get("districts",[]):
  if int(w.id)==int(c.ward):location=str(w.name)
 actions["medical"].text="Medical care" + (" · unwell" if care else "")
 var detail="No current illness needing care."
 if care:
  if not c.get("registered",false):detail="No registered clinic address available."
  elif not here:detail="Travel to "+location+" to check availability."
  elif int(view.get("cash",0))<int(c.fee):detail="You cannot afford the posted fee."
  elif available and provider is Dictionary:detail="Available: "+str(provider.name)
  else:detail="No complete staffed appointment currently available. Wait or return later."
 clinic_status.text="%s · %s · %dd\n%s"%[c.name,location,int(c.fee),detail]
 actions["clinicwalk"].visible=not here and c.get("registered",false)
 set_action_disabled(actions["clinicwalk"],view.get("ended",false))
 actions["clinicwait"].visible=here and care and not available
 set_action_disabled(actions["clinicwait"],view.get("ended",false))
 actions["consultclinic"].text="Consult · %dd"%int(c.fee)
 actions["consultclinic"].visible=here
 set_action_disabled(actions["consultclinic"],not available)
 var r=c.get("lastReceipt")
 clinic_receipt.text="Latest consultation: %s · %dd · Week %d"%[r.providerName,int(r.fee),int(r.week)] if r is Dictionary else "No consultation receipt yet."


func update_payroll():
 if payroll_panel==null or view.is_empty():return
 var records:Array=view.get("payroll",[])
 var facilities:Array=view.get("facility_ledgers",[])
 actions["payroll"].text="Accounts & payroll (%d)"%(records.size()+facilities.size())
 var lines:Array[String]=[]
 var own:Array=view.get("own_wage_evidence",[])
 for w in own:
  lines.append("Personal wages · Week %d · %dd actual"%[int(w.week),int(w.paid)])
  for source in w.sources:
   lines.append("  %s · %dd (%d transfers)"%[str(source.channel),int(source.paid),int(source.transfers)])
 var dividends:Array=view.get("own_dividend_evidence",[])
 for d in dividends:
  lines.append("Personal dividends · Week %d · %dd actual"%[int(d.week),int(d.paid)])
  for source in d.sources:
   lines.append("  %s · %dd (%d transfers)"%[str(source.name),int(source.paid),int(source.transfers)])
 var kin:Dictionary=view.get("own_kin_provision_evidence",{})
 if kin.has("received"):
  var r:Dictionary=kin.received
  lines.append("Family provision received · Week %d · %d %s · in-kind, no cash sale"%[int(r.week),int(r.quantity),str(r.item)])
 if kin.has("given"):
  var r:Dictionary=kin.given
  lines.append("Family provision given · Week %d · %d %s · in-kind, no cash sale"%[int(r.week),int(r.quantity),str(r.item)])
 var retained:Dictionary=view.get("own_provision_evidence",{})
 if not retained.is_empty():lines.append("Own provision · Week %d · %s · %s · no cash sale"%[int(retained.week),str(retained.item),("consumed serving" if retained.purpose=="core" else "collected serving")])
 if lines.size()>0 and records.size()>0:lines.append("")
 for r in records:
  lines.append("%s · Week %d · %s"%[str(r.firmName),int(r.week),str(r.access)])
  if r.access=="business ledger":
   lines.append("Wages %dd · rent %dd"%[int(r.paid),int(r.rent)])
  for x in r.employees:
   lines.append("%s · %dd paid / %dd due · %s"%[str(x.name),int(x.paid),int(x.due),("No calendar record" if x.recordedWorkUnits==null else "%d recorded work units"%int(x.recordedWorkUnits))])
 for f in facilities:
  if lines.size()>0:lines.append("")
  lines.append("%s · %d%% holding · %s"%[str(f.name),int(f.share),str(f.registration)])
  lines.append("Cash %dd · %d/%d appointed workers"%[int(f.cash),int(f.workforce.roster),int(f.workforce.capacity)])
  if f.workforce.paid!=null:lines.append("%d actually paid this week"%int(f.workforce.paid))
  var goods:Array[String]=[]
  for k in f.stock:goods.append("%s: %d"%[str(k),int(f.stock[k])])
  if goods.size()>0:lines.append("Stock · "+" · ".join(goods))
  var st=f.get("statement")
  if st is Dictionary:
   lines.append("Week %d · opening %dd · receipts %dd · expenses %dd · closing %dd"%[int(st.week),int(st.opening),int(st.income),int(st.expense),int(st.closing)])
   if not st.balanced:lines.append("Statement does not reconcile")
   lines.append("Trade %dd · payroll %dd"%[int(f.tradeReceipts),int(f.payroll)])
   for x in st.received:lines.append("  Received · %s · %dd"%[str(x.category),int(x.amount)])
   for x in st.spent:lines.append("  Paid · %s · %dd"%[str(x.category),int(x.amount)])
  else:lines.append("No dated statement")
  if int(f.outstandingFormerWages)>0:lines.append("Former-worker wages owed · %dd"%int(f.outstandingFormerWages))
  for row in [["Paid work",f.lastRecordedPaidWork],["Trade",f.lastRecordedTradeReceipt]]:
   var fact=row[1]
   if fact is Dictionary:lines.append("Last recorded %s · week %d · %dd"%[str(row[0]).to_lower(),int(fact.week),int(fact.amount)])
  var produced=f.get("lastRecordedOutput")
  if produced is Dictionary:lines.append("Last recorded output · week %d · %d %s"%[int(produced.week),int(produced.quantity),str(produced.item)])
 payroll_text.text="\n".join(lines) if lines.size()>0 else "No entitled receipt available."

# Owned provision outlets are actual industry title/ledger records, not
# inferred signs or a synthetic list of available shops. This modal stays
# separate from the public counter interaction.
func setup_outlets():
 actions["outlets"]=btn("Provision outlet portfolio",func():
  outlet_result.text=""
  outlet_shade.show()
  outlet_sheet.show()
  update_outlets())
 notice.get_parent().add_child(actions["outlets"])
 outlet_shade=ColorRect.new()
 outlet_shade.color=Color(0.03,0.06,0.07,0.77)
 add_child(outlet_shade)
 outlet_shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 outlet_shade.hide()
 outlet_sheet=PanelContainer.new()
 add_child(outlet_sheet)
 outlet_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 outlet_sheet.offset_left=-365
 outlet_sheet.offset_right=365
 outlet_sheet.offset_top=-278
 outlet_sheet.offset_bottom=278
 var paper=StyleBoxFlat.new()
 paper.bg_color=Color("#202827")
 paper.border_color=Color("#c1a16a")
 paper.set_border_width_all(2)
 paper.set_content_margin_all(20)
 outlet_sheet.add_theme_stylebox_override("panel",paper)
 var column=VBoxContainer.new()
 column.add_theme_constant_override("separation",7)
 outlet_sheet.add_child(column)
 var heading=label("BLACKWATER    /    Provision outlet portfolio",25)
 heading.add_theme_color_override("font_color",Color("#e5c58d"))
 column.add_child(heading)
 outlet_list=OptionButton.new()
 outlet_list.fit_to_longest_item=false
 column.add_child(outlet_list)
 outlet_list.item_selected.connect(func(i):
  outlet_id=int(outlet_list.get_item_metadata(i))
  update_outlet_details())
 outlet_details=label("",16)
 outlet_details.custom_minimum_size.y=104
 column.add_child(outlet_details)
 actions["reopenstall"]=btn("Recapitalize dormant outlet",func():order.emit("reopenstall",str(outlet_id)))
 column.add_child(actions["reopenstall"])
 actions["fundstall"]=btn("Fund stocked outlet payroll",func():order.emit("fundstall",str(outlet_id)))
 column.add_child(actions["fundstall"])
 column.add_child(HSeparator.new())
 column.add_child(label("Posted wholesale notice · your last observation",18))
 var scroll=ScrollContainer.new()
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 scroll.custom_minimum_size.y=108
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 column.add_child(scroll)
 outlet_notice=label("",15)
 outlet_notice.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 scroll.add_child(outlet_notice)
 actions["wholesalenotices"]=btn("Read Market Ward notice",func():order.emit("wholesalenotices",""))
 column.add_child(actions["wholesalenotices"])
 outlet_result=label("",15)
 outlet_result.add_theme_color_override("font_color",Color("#e5c58d"))
 column.add_child(outlet_result)
 column.add_child(btn("Back to the daybook",func():outlet_sheet.hide();outlet_shade.hide()))
 outlet_sheet.hide()

func update_outlets():
 if outlet_sheet==null or view.is_empty():return
 var data:Dictionary=view.get("own_outlets",{})
 var records:Array=data.get("owned",[])
 actions["outlets"].text="Provision outlets (%d)"%records.size()
 set_action_disabled(actions["outlets"],view.get("ended",false))
 outlet_list.clear()
 var picked=-1
 for x in records:
  var i=outlet_list.item_count
  outlet_list.add_item("%s · %s · %s"%[str(x.name),str(x.wardName),str(x.status)])
  outlet_list.set_item_metadata(i,int(x.id))
  if int(x.id)==outlet_id:picked=i
 if picked<0 and records.size()>0:picked=0
 if picked>=0:
  outlet_list.select(picked)
  outlet_id=int(outlet_list.get_item_metadata(picked))
 else:outlet_id=-1
 set_action_disabled(outlet_list,records.is_empty())
 update_outlet_details()
 var remembered=data.get("notice")
 if remembered is Dictionary:
  var lines:Array[String]=["Published week %d · %s"%[int(remembered.week),("this week's observed notice" if remembered.current else "dated memory; refresh in Market Ward")]]
  for item in remembered.goods:
   lines.append("%s · %s · %d published lots at %dd"%[str(item.name),str(item.item),int(item.quantity),int(item.price)])
  if remembered.goods.is_empty():lines.append("No durable staple lots were published in that observation.")
  lines.append("Availability can change. A notice is not a reserved order.")
  outlet_notice.text="\n".join(lines)
 else:outlet_notice.text="No observed notice. Visit Market Ward and read the public board."
 set_action_disabled(actions["wholesalenotices"],not data.get("canObserve",false) or view.get("ended",false))

func update_outlet_details():
 var selected:Dictionary={}
 for row in view.get("own_outlets",{}).get("owned",[]):
  if int(row.id)==outlet_id:selected=row;break
 var can=selected.get("reopening",{})
 var payroll:Dictionary=selected.get("payrollFunding",{})
 set_action_disabled(actions["fundstall"],selected.is_empty() or not payroll.get("available",false) or view.get("ended",false))
 actions["fundstall"].text="Fund stocked outlet payroll"
 actions["fundstall"].tooltip_text=str(payroll.get("reason",""))
 if payroll.get("available",false):
  actions["fundstall"].text="Fund payroll · %dd · %d min"%[int(payroll.cost),int(payroll.durationUnits)*15]
 set_action_disabled(actions["reopenstall"],selected.is_empty() or not can.get("available",false) or view.get("ended",false))
 if selected.is_empty():
  outlet_details.text="No recorded provision outlet title."
  actions["reopenstall"].text="Recapitalize dormant outlet"
  return
 var lines:Array[String]=["Title #%d · %d%% held · %s · %s"%[int(selected.id),int(selected.share),("proprietor" if selected.proprietor else "shareholder"),str(selected.status)],
  "Working capital %dd · %d stock lots · %d incoming lots · %d workers"%[int(selected.cash),int(selected.stock),int(selected.shipments),int(selected.workers)],
  "Outlet founded week %d · %d recorded reopenings"%[int(selected.titleWeek),int(selected.reopenings)]]
 if selected.dormantSince!=null:lines.append("Dormant since week %d · title retained"%int(selected.dormantSince))
 if selected.reopenedWeek!=null:lines.append("Last reopened week %d"%int(selected.reopenedWeek))
 if selected.status=="dormant":
  lines.append("Eligible to reopen with real capital now." if can.get("available",false) else str(can.get("reason","Not available")))
  actions["reopenstall"].text="Recapitalize · %dd · %d min"%[int(can.cost),int(can.durationUnits)*15]
 else:actions["reopenstall"].text="Recapitalize dormant outlet"
 if selected.status=="idle" and int(selected.stock)>0 and int(payroll.get("cost",0))>0:
  lines.append("Payroll reserve needed · stocked service not guaranteed." if payroll.get("available",false) else str(payroll.get("reason","")))
 outlet_details.text="\n".join(lines)

# The same recorded-title ledger style as provision outlets, but capital
# choices are prepared by the engine and no private market/supplier facts are
# sent to this presentation-only panel.
func setup_processor_capital():
 actions["processor_capital"]=btn("Processor working capital",func():
  processor_receipt.text=""
  processor_shade.show()
  processor_sheet.show()
  update_processor_capital())
 notice.get_parent().add_child(actions["processor_capital"])
 processor_shade=ColorRect.new()
 processor_shade.color=outlet_shade.color
 add_child(processor_shade)
 processor_shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 processor_shade.hide()
 processor_sheet=PanelContainer.new()
 add_child(processor_sheet)
 processor_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 processor_sheet.offset_left=-365
 processor_sheet.offset_right=365
 processor_sheet.offset_top=-255
 processor_sheet.offset_bottom=255
 processor_sheet.add_theme_stylebox_override("panel",outlet_sheet.get_theme_stylebox("panel"))
 var column=VBoxContainer.new()
 column.add_theme_constant_override("separation",8)
 processor_sheet.add_child(column)
 var heading=label("BLACKWATER    /    Processor working capital",25)
 heading.add_theme_color_override("font_color",Color("#e5c58d"))
 column.add_child(heading)
 processor_list=OptionButton.new()
 processor_list.fit_to_longest_item=false
 column.add_child(processor_list)
 processor_list.item_selected.connect(func(i):
  processor_id=int(processor_list.get_item_metadata(i))
  update_processor_quote())
 processor_quote=label("",16)
 processor_quote.custom_minimum_size.y=95
 column.add_child(processor_quote)
 actions["offercapital"]=btn("Authorize voluntary capital offer",func():order.emit("offercapital",str(processor_id)))
 actions["fundwork"]=btn("Contribute working capital",func():order.emit("fundwork",str(processor_id)))
 actions["declinecapital"]=btn("Decline contribution",func():order.emit("declinecapital",str(processor_id)))
 for cmd in ["offercapital","fundwork","declinecapital"]:column.add_child(actions[cmd])
 column.add_child(HSeparator.new())
 column.add_child(label("Your recorded capital decision",18))
 processor_history=label("",16)
 processor_history.custom_minimum_size.y=70
 column.add_child(processor_history)
 processor_receipt=label("",15)
 processor_receipt.add_theme_color_override("font_color",Color("#e5c58d"))
 column.add_child(processor_receipt)
 column.add_child(btn("Back to the daybook",func():processor_sheet.hide();processor_shade.hide()))
 processor_sheet.hide()

func update_processor_capital():
 if processor_sheet==null or view.is_empty():return
 var data:Dictionary=view.get("processor_capital",{})
 var rows:Array=data.get("opportunities",[])
 actions["processor_capital"].text="Processor capital (%d local titles)"%rows.size()
 set_action_disabled(actions["processor_capital"],view.get("ended",false))
 processor_list.clear()
 var picked=-1
 for x in rows:
  var i=processor_list.item_count
  processor_list.add_item("%s · %d%% held"%[str(x.name),int(x.share)])
  processor_list.set_item_metadata(i,int(x.id))
  if int(x.id)==processor_id:picked=i
 if picked<0 and rows.size()>0:picked=0
 if picked>=0:
  processor_list.select(picked)
  processor_id=int(processor_list.get_item_metadata(picked))
 else:processor_id=-1
 set_action_disabled(processor_list,rows.is_empty())
 update_processor_quote()
 var record=data.get("receipt")
 processor_history.text="No recorded contribution or decline."
 if record is Dictionary:
  var lines:Array[String]=["Facility #%d · week %d · %s"%[int(record.facility),int(record.week),str(record.decision)]]
  if record.decision=="declined":lines.append("No payment or title transfer.")
  else:
   lines.append("%dd contributed · processor cash %dd → %dd · personal cash %dd → %dd"%[int(record.capital),int(record.opening),int(record.closing),int(record.personalBefore),int(record.personalAfter)])
   lines.append("Working capital only. Title unchanged; no guaranteed sale.")
  processor_history.text="\n".join(lines)

func update_processor_quote():
 var row:Dictionary={}
 for x in view.get("processor_capital",{}).get("opportunities",[]):
  if int(x.id)==processor_id:row=x;break
 var opts:Dictionary=row.get("actions",{})
 var labels={"offercapital":"Authorize capital offer","fundwork":"Contribute working capital","declinecapital":"Decline contribution"}
 var quote:Dictionary={}
 for cmd in ["offercapital","fundwork","declinecapital"]:
  var q:Dictionary=opts.get(cmd,{})
  set_action_disabled(actions[cmd],q.is_empty() or view.get("ended",false))
  actions[cmd].text=str(labels[cmd])
  if not q.is_empty():
   actions[cmd].text+=" · %d min"%[int(q.durationUnits)*15]
   if cmd!="declinecapital":actions[cmd].text+=" · %dd"%int(q.cost)
   if quote.is_empty():quote=q
 processor_quote.text="No available local titled processor capital decision."
 if row.is_empty():return
 var lines:Array[String]=["%s · %d%% held · %s"%[str(row.name),int(row.share),("controller" if row.controller else "shareholder")],"Processor working cash %dd"%int(row.cash)]
 if not quote.is_empty():
  lines.append("Requested contribution %dd · wage budget %dd · input budget %dd"%[int(quote.cost),int(quote.wages),int(quote.inputs)])
  lines.append("Authorizing or declining spends nothing; contribution retains existing title. Sales are not guaranteed.")
 var consent=row.get("ownConsent")
 if consent is Dictionary:lines.append("Your %dd voluntary consent is recorded for week %d."%[int(consent.cost),int(consent.week)])
 processor_quote.text="\n".join(lines)


# Ordinary employment uses the already shared daybook modal; these controls
# only submit existing engine commands from acquired local notices.
func setup_transit_employment():
 actions["transit_employment"]=btn("Omnibus work appointments",func():
  transit_receipt.text=""
  transit_shade.show()
  transit_sheet.show()
  update_transit_employment())
 notice.get_parent().add_child(actions["transit_employment"])
 transit_shade=ColorRect.new()
 transit_shade.color=outlet_shade.color
 add_child(transit_shade)
 transit_shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 transit_shade.hide()
 transit_sheet=PanelContainer.new()
 add_child(transit_sheet)
 transit_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 transit_sheet.offset_left=-405
 transit_sheet.offset_right=405
 transit_sheet.offset_top=-325
 transit_sheet.offset_bottom=325
 transit_sheet.add_theme_stylebox_override("panel",outlet_sheet.get_theme_stylebox("panel"))
 var column=VBoxContainer.new()
 column.add_theme_constant_override("separation",6)
 transit_sheet.add_child(column)
 var title=label("BLACKWATER    /    Omnibus work appointments",25)
 title.add_theme_color_override("font_color",Color("#e5c58d"))
 column.add_child(title)
 transit_current=label("",16)
 column.add_child(transit_current)
 transit_pay=label("",14)
 column.add_child(transit_pay)
 var departure=HBoxContainer.new()
 column.add_child(departure)
 actions["transitresign"]=btn("Resign",func():order.emit("transitresign",""))
 actions["transitretire"]=btn("Retire",func():order.emit("transitretire",""))
 for cmd in ["transitresign","transitretire"]:departure.add_child(actions[cmd])
 transit_rate=SpinBox.new()
 transit_rate.min_value=1
 transit_rate.max_value=1000000
 transit_rate.value=1
 transit_rate.custom_minimum_size.x=92
 departure.add_child(transit_rate)
 actions["transitwagerequest"]=btn("Propose weekly wage",func():order.emit("transitwagerequest",str(int(transit_rate.value))))
 departure.add_child(actions["transitwagerequest"])
 column.add_child(HSeparator.new())
 transit_service=label("",14)
 column.add_child(transit_service)
 var vacancy_row=HBoxContainer.new()
 column.add_child(vacancy_row)
 actions["transitjobs"]=btn("Read job notices",func():order.emit("transitjobs",""))
 vacancy_row.add_child(actions["transitjobs"])
 transit_vacancies=OptionButton.new()
 transit_vacancies.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 transit_vacancies.fit_to_longest_item=false
 vacancy_row.add_child(transit_vacancies)
 transit_vacancies.item_selected.connect(func(i):
  transit_vacancy_id=str(transit_vacancies.get_item_metadata(i))
  update_transit_buttons())
 actions["transitapply"]=btn("Apply",func():order.emit("transitapply",transit_vacancy_id))
 vacancy_row.add_child(actions["transitapply"])
 var proposal_row=HBoxContainer.new()
 column.add_child(proposal_row)
 actions["transitwages"]=btn("Read wage notices",func():order.emit("transitwages",""))
 proposal_row.add_child(actions["transitwages"])
 transit_proposals=OptionButton.new()
 transit_proposals.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 transit_proposals.fit_to_longest_item=false
 proposal_row.add_child(transit_proposals)
 transit_proposals.item_selected.connect(func(i):
  transit_proposal_id=str(transit_proposals.get_item_metadata(i))
  update_transit_buttons())
 actions["transitwageapprove"]=btn("Approve",func():order.emit("transitwageapprove",transit_proposal_id))
 actions["transitwagerefuse"]=btn("Refuse",func():order.emit("transitwagerefuse",transit_proposal_id))
 proposal_row.add_child(actions["transitwageapprove"])
 proposal_row.add_child(actions["transitwagerefuse"])
 column.add_child(label("Notices must be observed at an actual route stop. A proposal or decision is not a payment.",14))
 column.add_child(HSeparator.new())
 column.add_child(label("Your recorded employment decisions",18))
 transit_history=label("",15)
 column.add_child(transit_history)
 transit_receipt=label("",15)
 transit_receipt.add_theme_color_override("font_color",Color("#e5c58d"))
 column.add_child(transit_receipt)
 column.add_child(btn("Back to the daybook",func():transit_sheet.hide();transit_shade.hide()))
 transit_sheet.hide()

func transit_button(cmd:String,caption:String,quote:Dictionary):
 actions[cmd].text=caption
 set_action_disabled(actions[cmd],quote.is_empty() or view.get("ended",false))
 if not quote.is_empty():actions[cmd].text+=" · %d min"%[int(quote.durationUnits)*15]

func update_transit_buttons():
 var data:Dictionary=view.get("transit_employment",{})
 var quotes:Dictionary=data.get("actions",{})
 transit_button("transitjobs","Read job notices",quotes.get("transitjobs",{}))
 transit_button("transitwages","Read wage notices",quotes.get("transitwages",{}))
 transit_button("transitresign","Resign",quotes.get("transitresign",{}))
 transit_button("transitretire","Retire",quotes.get("transitretire",{}))
 transit_button("transitwagerequest","Propose weekly wage",quotes.get("transitwagerequest",{}))
 var vacancy:Dictionary={}
 for x in data.get("vacancies",[]):
  if str(int(x.route))==transit_vacancy_id and x.action is Dictionary:vacancy=x.action;break
 transit_button("transitapply","Apply",vacancy)
 var proposal:Dictionary={}
 for x in data.get("proposals",[]):
  if "%d %d"%[int(x.route),int(x.worker)]==transit_proposal_id:proposal=x.actions;break
 transit_button("transitwageapprove","Approve",proposal.get("transitwageapprove",{}))
 transit_button("transitwagerefuse","Refuse",proposal.get("transitwagerefuse",{}))

func update_transit_employment():
 if transit_sheet==null or view.is_empty():return
 var data:Dictionary=view.get("transit_employment",{})
 var quotes:Dictionary=data.get("actions",{})
 var appointment=data.get("appointment")
 set_action_disabled(actions["transit_employment"],view.get("ended",false))
 actions["transit_employment"].text="Omnibus work · current appointment" if appointment is Dictionary else "Omnibus work appointments"
 transit_current.text="No current omnibus appointment."
 if appointment is Dictionary:
  var lines:Array[String]=["%s · %dd for a full work week"%[str(appointment.name),int(appointment.rate)]]
  if appointment.contract is Dictionary:
   lines.append("Agreed %dd/week · effective paid week %d"%[int(appointment.contract.rate),int(appointment.contract.effectiveSettlementWeek)])
  if appointment.ownProposal is Dictionary:
   lines.append("Your %dd wage proposal · %s · week %d"%[int(appointment.ownProposal.rate),str(appointment.ownProposal.status),int(appointment.ownProposal.week)])
  transit_current.text="\n".join(lines)
 var request:Dictionary=quotes.get("transitwagerequest",{})
 transit_rate.editable=not request.is_empty()
 if not request.is_empty():
  transit_rate.min_value=int(request.suggestedRate)
  if transit_rate.value<int(request.suggestedRate):transit_rate.value=int(request.suggestedRate)
 var paid:Array[String]=[]
 for w in data.get("wages",[]):paid.append("week %d: %dd"%[int(w.week),int(w.paid)])
 transit_pay.text="Your actual omnibus wages: "+(" · ".join(paid) if not paid.is_empty() else "no recorded receipt")
 var service=data.get("service")
 var capacity:Array[String]=[]
 if service is Dictionary:
  for route in service.get("routes",[]):
   capacity.append("%s %d/%d journeys (%s)"%[str(route.name),int(route.used),int(route.capacity),str(route.serviceStatus)])
 transit_service.text="Current local service: "+(" · ".join(capacity) if not capacity.is_empty() else "no local route observed")
 transit_vacancies.clear()
 var vi=-1
 for x in data.get("vacancies",[]):
  var id=str(int(x.route))
  transit_vacancies.add_item("%s · %dd/week · observed %d"%[str(x.name),int(x.rate),int(x.week)])
  var i=transit_vacancies.item_count-1
  transit_vacancies.set_item_metadata(i,id)
  if id==transit_vacancy_id:vi=i
 if transit_vacancies.item_count==0:
  transit_vacancies.add_item("No current acquired vacancy")
  set_action_disabled(transit_vacancies,true)
  transit_vacancy_id=""
 else:
  set_action_disabled(transit_vacancies,false)
  transit_vacancies.select(maxi(vi,0))
  transit_vacancy_id=str(transit_vacancies.get_item_metadata(transit_vacancies.selected))
 transit_proposals.clear()
 var qi=-1
 for x in data.get("proposals",[]):
  var id="%d %d"%[int(x.route),int(x.worker)]
  transit_proposals.add_item("%s · worker #%d · %dd/week"%[str(x.name),int(x.worker),int(x.rate)])
  var i=transit_proposals.item_count-1
  transit_proposals.set_item_metadata(i,id)
  if id==transit_proposal_id:qi=i
 if transit_proposals.item_count==0:
  transit_proposals.add_item("No current acquired owner proposal")
  set_action_disabled(transit_proposals,true)
  transit_proposal_id=""
 else:
  set_action_disabled(transit_proposals,false)
  transit_proposals.select(maxi(qi,0))
  transit_proposal_id=str(transit_proposals.get_item_metadata(transit_proposals.selected))
 var history:Array[String]=[]
 var app=data.get("application")
 if app is Dictionary:history.append("Appointment accepted · route #%d · %dd/week · week %d"%[int(app.route),int(app.rate),int(app.week)])
 var exit=data.get("exit")
 if exit is Dictionary:history.append("%s · route #%d · earned wages due %dd · week %d"%[str(exit.kind).capitalize(),int(exit.route),int(exit.earnedWages),int(exit.week)])
 var receipt=data.get("receipt")
 if receipt is Dictionary and receipt.status!="observed":
  var line="Wage proposal "+str(receipt.status)+" · "+str(int(receipt.get("rate",0)))+"d/week"
  if receipt.get("terms") is Dictionary:line+=" · effective paid week "+str(int(receipt.terms.effectiveSettlementWeek))
  history.append(line)
 transit_history.text="\n".join(history) if not history.is_empty() else "No recorded appointment or wage decision."
 update_transit_buttons()

# Ordinary procurement shares the existing Daybook action/bridge.
func setup_business_inputs():
 actions["business_inputs"]=btn("Local business supplies",func():
  input_receipt.text=""
  input_shade.show()
  input_sheet.show()
  update_business_inputs())
 notice.get_parent().add_child(actions["business_inputs"])
 actions["business_inputs"].hide()
 input_shade=ColorRect.new()
 input_shade.color=outlet_shade.color
 add_child(input_shade)
 input_shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 input_shade.hide()
 input_sheet=PanelContainer.new()
 add_child(input_sheet)
 input_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 input_sheet.offset_left=-370
 input_sheet.offset_right=370
 input_sheet.offset_top=-270
 input_sheet.offset_bottom=270
 input_sheet.add_theme_stylebox_override("panel",outlet_sheet.get_theme_stylebox("panel"))
 var col=VBoxContainer.new()
 col.add_theme_constant_override("separation",8)
 input_sheet.add_child(col)
 var heading=label("BLACKWATER    /    Local business supply counter",24)
 heading.add_theme_color_override("font_color",Color("#e5c58d"))
 col.add_child(heading)
 col.add_child(label("Your local workplace",16))
 input_buyer=OptionButton.new()
 input_buyer.fit_to_longest_item=false
 col.add_child(input_buyer)
 input_buyer.item_selected.connect(func(i):
  input_buyer_id=int(input_buyer.get_item_metadata(i))
  input_supplier_id=-1
  update_input_offer())
 actions["inspectbusinessinput"]=btn("Inspect local counter · 30 min",func():order.emit("inspectbusinessinput",str(input_buyer_id)))
 col.add_child(actions["inspectbusinessinput"])
 col.add_child(label("Your acquired offers (not a live stock report)",16))
 input_supplier=OptionButton.new()
 input_supplier.fit_to_longest_item=false
 col.add_child(input_supplier)
 input_supplier.item_selected.connect(func(i):
  input_supplier_id=int(input_supplier.get_item_metadata(i))
  update_input_quantity())
 input_details=label("",16)
 input_details.custom_minimum_size.y=60
 col.add_child(input_details)
 var row=HBoxContainer.new()
 col.add_child(row)
 input_quantity=SpinBox.new()
 input_quantity.min_value=1
 input_quantity.max_value=1
 input_quantity.value=1
 input_quantity.custom_minimum_size.x=100
 row.add_child(input_quantity)
 input_quantity.value_changed.connect(func(_v):update_input_button())
 actions["buybusinessinput"]=btn("Purchase · 60 min",func():
  order.emit("buybusinessinput","%d %d %d"%[input_buyer_id,input_supplier_id,int(input_quantity.value)]))
 row.add_child(actions["buybusinessinput"])
 col.add_child(HSeparator.new())
 input_history=label("",16)
 input_history.custom_minimum_size.y=42
 col.add_child(input_history)
 input_receipt=label("",15)
 input_receipt.add_theme_color_override("font_color",Color("#e5c58d"))
 col.add_child(input_receipt)
 col.add_child(btn("Back to the daybook",func():input_shade.hide();input_sheet.hide()))
 input_sheet.hide()

func input_row()->Dictionary:
 for r in view.get("business_inputs",{}).get("rows",[]):
  if int(r.buyer)==input_buyer_id:return r
 return {}

func input_offer()->Dictionary:
 var known=input_row().get("observed")
 if known is Dictionary:
  for o in known.get("offers",[]):
   if int(o.supplier)==input_supplier_id:return o
 return {}

func update_business_inputs():
 if input_sheet==null:return
 var data:Dictionary=view.get("business_inputs",{})
 var rows:Array=data.get("rows",[])
 actions["business_inputs"].visible=not data.is_empty()
 actions["business_inputs"].text="Local business supplies (%d workplaces)"%rows.size()
 set_action_disabled(actions["business_inputs"],view.get("ended",false))
 if data.is_empty():
  input_shade.hide()
  input_sheet.hide()
 input_buyer.clear()
 var picked=-1
 for r in rows:
  var i=input_buyer.item_count
  input_buyer.add_item(str(r.name))
  input_buyer.set_item_metadata(i,int(r.buyer))
  if int(r.buyer)==input_buyer_id:picked=i
 if picked<0 and rows.size()>0:picked=0
 input_buyer_id=-1
 if picked>=0:
  input_buyer.select(picked)
  input_buyer_id=int(input_buyer.get_item_metadata(picked))
 set_action_disabled(input_buyer,rows.is_empty())
 var r=data.get("receipt")
 input_history.text="No personal purchase receipt recorded."
 if r is Dictionary:
  input_history.text="Your paid receipt · week %d · %d %s · %dd from workplace funds · %d min"%[int(r.week),int(r.quantity),str(r.item),int(r.paid),int(r.units)*15]
 update_input_offer()

func update_input_offer():
 var r=input_row()
 set_action_disabled(actions["inspectbusinessinput"],r.is_empty() or not r.get("canInspect",false) or view.get("ended",false))
 input_supplier.clear()
 var known=r.get("observed")
 var picked=-1
 if known is Dictionary:
  for o in known.get("offers",[]):
   var i=input_supplier.item_count
   input_supplier.add_item("%s · %s"%[str(o.name),str(o.item)])
   input_supplier.set_item_metadata(i,int(o.supplier))
   if int(o.supplier)==input_supplier_id:picked=i
 if picked<0 and input_supplier.item_count>0:picked=0
 input_supplier_id=-1
 if picked>=0:
  input_supplier.select(picked)
  input_supplier_id=int(input_supplier.get_item_metadata(picked))
 set_action_disabled(input_supplier,input_supplier.item_count==0)
 update_input_quantity()

func update_input_quantity():
 var o=input_offer()
 var known=input_row().get("observed")
 input_details.text="No current local offer acquired. Inspect before purchasing."
 if known is Dictionary:
  input_details.text="Counter observed in week %d; no available offer recorded."%int(known.week)
  if not o.is_empty():
   input_details.text="Week %d · acquired %d %s at %dd each · attempt up to %d.\nStock may change; actual payment requires an available counter."%[int(known.week),int(o.quantity),str(o.item),int(o.price),int(o.maxAttempt)]
 input_quantity.max_value=maxi(1,int(o.get("maxAttempt",0)))
 input_quantity.editable=int(o.get("maxAttempt",0))>0
 update_input_button()

func update_input_button():
 var o=input_offer()
 set_action_disabled(actions["buybusinessinput"],int(o.get("maxAttempt",0))<int(input_quantity.value) or view.get("ended",false))
 actions["buybusinessinput"].text="Purchase · %dd · 60 min"%[int(o.get("price",0))*int(input_quantity.value)]

# Optional staffed adult general education. Existing school system remains.
func setup_staffed_education():
 actions["staffed_education"]=btn("Local adult education",func():
  lesson_receipt.text=""
  lesson_shade.show()
  lesson_sheet.show()
  update_staffed_education())
 notice.get_parent().add_child(actions["staffed_education"])
 actions["staffed_education"].hide()
 lesson_shade=ColorRect.new()
 lesson_shade.color=outlet_shade.color
 add_child(lesson_shade)
 lesson_shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 lesson_shade.hide()
 lesson_sheet=PanelContainer.new()
 add_child(lesson_sheet)
 lesson_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 lesson_sheet.offset_left=-370
 lesson_sheet.offset_right=370
 lesson_sheet.offset_top=-270
 lesson_sheet.offset_bottom=270
 lesson_sheet.add_theme_stylebox_override("panel",outlet_sheet.get_theme_stylebox("panel"))
 var col=VBoxContainer.new()
 col.add_theme_constant_override("separation",8)
 lesson_sheet.add_child(col)
 var title=label("BLACKWATER    /    Adult general education",25)
 title.add_theme_color_override("font_color",Color("#e5c58d"))
 col.add_child(title)
 lesson_teacher=label("",16)
 lesson_teacher.custom_minimum_size.y=52
 col.add_child(lesson_teacher)
 actions["offerlesson"]=btn("Post one lesson",func():
  var teacher=view.get("staffed_education",{}).get("teacher")
  if teacher is Dictionary:order.emit("offerlesson",str(int(teacher.firm))))
 col.add_child(actions["offerlesson"])
 col.add_child(HSeparator.new())
 col.add_child(label("Current local teacher offers",18))
 lesson_list=OptionButton.new()
 lesson_list.fit_to_longest_item=false
 col.add_child(lesson_list)
 lesson_list.item_selected.connect(func(i):
  lesson_teacher_id=int(lesson_list.get_item_metadata(i))
  update_lesson_choice())
 lesson_details=label("",16)
 lesson_details.custom_minimum_size.y=52
 col.add_child(lesson_details)
 actions["staffedstudy"]=btn("Book and attend lesson",func():order.emit("staffedstudy",str(lesson_teacher_id)))
 col.add_child(actions["staffedstudy"])
 col.add_child(HSeparator.new())
 lesson_history=label("",16)
 lesson_history.custom_minimum_size.y=66
 col.add_child(lesson_history)
 lesson_receipt=label("",15)
 lesson_receipt.add_theme_color_override("font_color",Color("#e5c58d"))
 col.add_child(lesson_receipt)
 col.add_child(btn("Back to the daybook",func():lesson_shade.hide();lesson_sheet.hide()))
 lesson_sheet.hide()

func update_staffed_education():
 if lesson_sheet==null:return
 var data:Dictionary=view.get("staffed_education",{})
 actions["staffed_education"].visible=not data.is_empty()
 set_action_disabled(actions["staffed_education"],view.get("ended",false))
 if data.is_empty():
  lesson_sheet.hide()
  lesson_shade.hide()
 var t=data.get("teacher")
 set_action_disabled(actions["offerlesson"],true)
 actions["offerlesson"].text="Post one lesson"
 lesson_teacher.text="No available qualified local teaching appointment."
 if t is Dictionary:
  lesson_teacher.text="%s · your teaching appointment. Posting does not enroll or charge a pupil."%str(t.school)
  if t.get("posted") is Dictionary:lesson_teacher.text+="\nOne offer recorded for week %d."%int(t.posted.week)
  actions["offerlesson"].text="Post one lesson · %d min"%[int(t.units)*15]
  set_action_disabled(actions["offerlesson"],not t.canPost or view.get("ended",false))
 lesson_list.clear()
 var picked=-1
 for o in data.get("offers",[]):
  var i=lesson_list.item_count
  lesson_list.add_item("%s · %s"%[str(o.instructor),str(o.school)])
  lesson_list.set_item_metadata(i,int(o.teacher))
  if int(o.teacher)==lesson_teacher_id:picked=i
 if picked<0 and lesson_list.item_count>0:picked=0
 lesson_teacher_id=-1
 if picked>=0:
  lesson_list.select(picked)
  lesson_teacher_id=int(lesson_list.get_item_metadata(picked))
 set_action_disabled(lesson_list,lesson_list.item_count==0)
 lesson_history.text="No personal staffed lesson receipt."
 var own=data.get("ownReceipt")
 var taught=data.get("teacherReceipt")
 var lines:Array[String]=[]
 if own is Dictionary:
  lines.append("Your education: %s · %s · week %d · %dd paid · %d min attended"%[str(own.school),str(own.instructor),int(own.week),int(own.tuition),int(own.workUnits)*15])
 if taught is Dictionary:
  lines.append("Your teaching: %s · %s · week %d · %d min worked"%[str(taught.school),str(taught.pupil),int(taught.week),int(taught.workUnits)*15])
  if taught.get("payroll") is Dictionary:lines.append("Ordinary payroll week %d: %dd paid of %dd due."%[int(taught.payroll.week),int(taught.payroll.paid),int(taught.payroll.due)])
  else:lines.append("Ordinary payroll not yet settled; no second lesson wage.")
 if lines.size()>0:lesson_history.text="\n".join(lines)
 update_lesson_choice()

func update_lesson_choice():
 var o:Dictionary={}
 for offered in view.get("staffed_education",{}).get("offers",[]):
  if int(offered.teacher)==lesson_teacher_id:o=offered;break
 lesson_details.text="No current local staffed offer. This is an optional adult service."
 set_action_disabled(actions["staffedstudy"],true)
 actions["staffedstudy"].text="Book and attend lesson"
 if o.is_empty():return
 lesson_details.text="%s offers a general education lesson at %s. Both adults must attend."%[str(o.instructor),str(o.school)]
 actions["staffedstudy"].text="Book and attend · %dd · %d min"%[int(o.fee),int(o.units)*15]
 set_action_disabled(actions["staffedstudy"],not o.canBook or view.get("ended",false))

# Personal due/fulfilled/missed cue, not an automatic purchase. Ordinary
# existing local buy, travel and eat controls remain the only actions.
func monthly_time(t:Dictionary)->String:
 return "week %d day %d %02d:%02d"%[int(t.week),int(t.weekday),int(t.hour),int(t.minute)]

func update_monthly_provision():
 if monthly_provision==null:return
 var r:Dictionary=view.get("monthly_provision",{})
 monthly_provision.visible=not r.is_empty()
 if r.is_empty():
  monthly_provision.text=""
  return
 monthly_provision.text="Your provision · due %s · deadline %s\n"%[monthly_time(r.due),monthly_time(r.deadline)]
 if r.status=="pending":
  monthly_provision.text+="Pending: acquire and eat a held serving. No automatic purchase."
 elif r.status=="missed":
  monthly_provision.text+="Missed %s. Eat actual food to recover."%monthly_time(r.missed)
 elif r.status=="fulfilled":
  monthly_provision.text+="Fulfilled: held serving consumed %s"%monthly_time(r.fulfilled)
  if r.has("missed"):monthly_provision.text+=" (after missed deadline)"
  monthly_provision.text+="."

# Own appointments and actual records only; never expose another worker
# or infer wage payments from title ownership.
func setup_local_employment():
 actions["local_employment"]=btn("Local work & registered titles",func():
  local_work_receipt.text=""
  local_work_shade.show()
  local_work_sheet.show()
  update_local_employment())
 set_action_disabled(actions["local_employment"],true)
 notice.get_parent().add_child(actions["local_employment"])
 local_work_shade=ColorRect.new()
 local_work_shade.color=outlet_shade.color
 add_child(local_work_shade)
 local_work_shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 local_work_shade.hide()
 local_work_sheet=PanelContainer.new()
 add_child(local_work_sheet)
 local_work_sheet.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 local_work_sheet.offset_left=-405
 local_work_sheet.offset_right=405
 local_work_sheet.offset_top=-320
 local_work_sheet.offset_bottom=320
 local_work_sheet.add_theme_stylebox_override("panel",outlet_sheet.get_theme_stylebox("panel"))
 var col=VBoxContainer.new()
 local_work_sheet.add_child(col)
 col.add_theme_constant_override("separation",8)
 var title=label("BLACKWATER    /    Local work & titles",25)
 title.add_theme_color_override("font_color",Color("#e5c58d"))
 col.add_child(title)
 var scroll=ScrollContainer.new()
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 col.add_child(scroll)
 var details=VBoxContainer.new()
 details.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 details.add_theme_constant_override("separation",8)
 scroll.add_child(details)
 local_work_current=label("",16)
 details.add_child(local_work_current)
 local_work_pay=label("",14)
 details.add_child(local_work_pay)
 var departure=HBoxContainer.new()
 details.add_child(departure)
 actions["industryresign"]=btn("End industrial appointment",func():order.emit("industryresign",""))
 departure.add_child(actions["industryresign"])
 actions["wardresign"]=btn("End cooperative appointment",func():order.emit("wardresign",""))
 departure.add_child(actions["wardresign"])
 actions["wardwork"]=btn("Attend cooperative shift",func():order.emit("wardwork",""))
 departure.add_child(actions["wardwork"])
 details.add_child(HSeparator.new())
 local_work_notice=label("",15)
 details.add_child(local_work_notice)
 var notice_row=HBoxContainer.new()
 details.add_child(notice_row)
 actions["wardjobs"]=btn("Read local cooperative notice",func():order.emit("wardjobs",""))
 notice_row.add_child(actions["wardjobs"])
 actions["wardapply"]=btn("Apply locally",func():order.emit("wardapply",local_work_ward))
 notice_row.add_child(actions["wardapply"])
 details.add_child(HSeparator.new())
 local_work_titles=label("",15)
 details.add_child(local_work_titles)
 local_work_history=label("",14)
 details.add_child(local_work_history)
 local_work_receipt=label("",15)
 local_work_receipt.add_theme_color_override("font_color",Color("#e5c58d"))
 col.add_child(local_work_receipt)
 col.add_child(btn("Back to the daybook",func():local_work_sheet.hide();local_work_shade.hide()))
 local_work_sheet.hide()

func update_local_employment():
 if local_work_sheet==null or view.is_empty():return
 var data:Dictionary=view.get("local_employment",{})
 set_action_disabled(actions["local_employment"],view.get("ended",false))
 var lines:Array[String]=[]
 for j in data.get("current",[]):
  var term="%s · %s"%[str(j.role),str(j.employer)]
  if j.get("nominalFullWeek")!=null:term+=" · %dd nominal full week (not a receipt)"%int(j.nominalFullWeek)
  lines.append(term)
 local_work_current.text="Your current appointment: "+("\n".join(lines) if not lines.is_empty() else "None recorded.")
 var paid:Array[String]=[]
 for r in data.get("pay",[]):
  paid.append("%s settlement W%d: %dd actually paid%s"%[str(r.kind).capitalize(),int(r.week),int(r.amount),(" · %d min attendance"%[int(r.units)*15]) if r.get("units")!=null else ""])
 for r in data.get("actualWages",[]):
  paid.append("Named %s receipt W%d: %dd"%[str(r.channel),int(r.week),int(r.paid)])
 local_work_pay.text="Actual wage evidence: "+("\n".join(paid) if not paid.is_empty() else "No recorded receipt; missing evidence is not a recorded zero.")
 var quotes:Dictionary=data.get("actions",{})
 transit_button("industryresign","End industrial appointment",quotes.get("industryresign",{}))
 transit_button("wardresign","End cooperative appointment",quotes.get("wardresign",{}))
 transit_button("wardwork","Attend cooperative shift",quotes.get("wardwork",{}))
 set_action_disabled(actions["wardjobs"],not data.get("canObserve",false) or view.get("ended",false))
 var acquired=data.get("acquired")
 local_work_ward=""
 local_work_notice.text="No currently acquired local cooperative notice."
 var application_quote:Dictionary={}
 if acquired is Dictionary:
  local_work_notice.text="Acquired W%d · %s · %dd per full attendance week"%[int(acquired.week),str(acquired.name),int(acquired.rate)]
  local_work_ward=str(int(acquired.ward))
  if acquired.action is Dictionary:application_quote=acquired.action
 transit_button("wardapply","Apply locally",application_quote)
 var titles:Array[String]=[]
 for title in data.get("retainedTitles",[]):
  titles.append("%s · %s · %s · closed retained title (not operating income)"%[str(title.name),str(title.ward),str(title.site)])
 local_work_titles.text="Own inactive registered premises: "+("\n".join(titles) if not titles.is_empty() else "None recorded.")
 var history:Array[String]=[]
 var exit=data.get("exit")
 if exit is Dictionary:history.append("Industrial appointment ended W%d · no current work forfeited"%int(exit.week))
 var app=data.get("application")
 if app is Dictionary:history.append("Cooperative appointment accepted W%d · ward #%d"%[int(app.week),int(app.ward)])
 var attendance=data.get("attendance")
 if attendance is Dictionary:history.append("Cooperative attendance W%d · %d min recorded; not a wage receipt"%[int(attendance.week),int(attendance.units)*15])
 var resignation=data.get("resignation")
 if resignation is Dictionary:history.append("Cooperative resignation W%d · ward #%d"%[int(resignation.week),int(resignation.ward)])
 local_work_history.text="\n".join(history) if not history.is_empty() else "No personal local appointment decision recorded."
