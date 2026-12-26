extends VBoxContainer
## A presentation-only archive. Callers supply already disclosed summaries,
## stable record IDs, and locally persisted completion flags. Filtering never
## fetches a case or makes any new simulated knowledge available.
signal entry_selected(source_index:int)
var search:LineEdit
var filter_choice:OptionButton
var items:ItemList
var tally:Label
var entries:Array=[]
var active_id=""
var busy=false

func setup(hint:String="Search case or week"):
 search=LineEdit.new()
 search.placeholder_text=hint
 search.clear_button_enabled=true
 search.text_changed.connect(func(_q):rebuild())
 search.text_submitted.connect(_open_single_match)
 add_child(search)
 filter_choice=OptionButton.new()
 for caption in ["All files","Unsolved","Completed"]:filter_choice.add_item(caption)
 filter_choice.item_selected.connect(func(_i):rebuild())
 add_child(filter_choice)
 tally=Label.new()
 tally.add_theme_font_size_override("font_size",13)
 tally.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 add_child(tally)
 items=ItemList.new()
 items.size_flags_vertical=Control.SIZE_EXPAND_FILL
 items.custom_minimum_size.y=72
 items.item_selected.connect(_select_visible)
 add_child(items)
 size_flags_vertical=Control.SIZE_EXPAND_FILL
 rebuild()

func set_entries(rows:Array):
 entries=rows.duplicate(true)
 if not active_id.is_empty():
  var found=false
  for row in entries:
   if str(row.id)==active_id:found=true;break
  if not found:active_id=""
 rebuild()

func set_active(id:String):
 active_id=id
 restore_selection()
 update_tally()

func mark_completed(id:String):
 for row in entries:
  if str(row.id)==id:row.completed=true;break
 rebuild()

func set_busy(value:bool):
 busy=value
 search.editable=not value
 filter_choice.disabled=value
 items.mouse_filter=Control.MOUSE_FILTER_IGNORE if value else Control.MOUSE_FILTER_STOP
 items.focus_mode=Control.FOCUS_NONE if value else Control.FOCUS_ALL
 if not value:restore_selection()

func matches(row:Dictionary)->bool:
 var complete=bool(row.completed)
 if filter_choice.selected==1 and complete:return false
 if filter_choice.selected==2 and not complete:return false
 var query=search.text.strip_edges().to_lower()
 if query.is_empty():return true
 var visible_text=str(row.label).to_lower()
 # Each whitespace-delimited token must occur in the visible public caption.
 # This permits "W53 smith" without consulting sealed evidence.
 var words=visible_text.split(" ",false)
 for token in query.split(" ",false):
  # Record and week numbers are exact, not ambiguous prefixes: case 1
  # does not match case 10, and W5 does not match W53.
  if token.is_valid_int() or (token.begins_with("w") and token.substr(1).is_valid_int()):
   if not words.has(token):return false
  elif not visible_text.contains(token):return false
 return true

func rebuild():
 if not is_instance_valid(items):return
 items.clear()
 for i in range(entries.size()):
  var row:Dictionary=entries[i]
  if not matches(row):continue
  var caption=("✓ " if row.completed else "")+str(row.label)
  items.add_item(caption)
  items.set_item_metadata(items.item_count-1,i)
  items.set_item_tooltip(items.item_count-1,caption)
 restore_selection()
 update_tally()

func update_tally():
 var completed=0
 for row in entries:
  if row.completed:completed+=1
 tally.text="%d / %d files · %d completed"%[items.item_count,entries.size(),completed]
 if items.item_count==0:tally.text += " · No matches"
 if not active_id.is_empty() and items.get_selected_items().is_empty():tally.text += " · Active hidden"
 # The working dossier is not closed or changed by filtering.

func restore_selection():
 items.deselect_all()
 if active_id.is_empty():return
 for i in range(items.item_count):
  var source=int(items.get_item_metadata(i))
  if source>=0 and source<entries.size() and str(entries[source].id)==active_id:
   items.select(i)
   return

func _open_single_match(_query:String):
 if busy or items.item_count!=1:return
 items.select(0)
 _select_visible(0)

func _select_visible(i:int):
 if busy or i<0 or i>=items.item_count:return
 var source=int(items.get_item_metadata(i))
 if source<0 or source>=entries.size():return
 entry_selected.emit(source)
