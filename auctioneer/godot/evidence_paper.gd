extends PanelContainer
## Reusable document renderer. Only supplied, opened evidence rows are displayed.
var title_label: Label
var source_label: Label
var rows: VBoxContainer
var signature: Label
func setup():
 var box=StyleBoxFlat.new()
 box.bg_color=Color("#f4e6c7")
 box.border_color=Color("#b59965")
 box.set_border_width_all(1)
 box.content_margin_left=18;box.content_margin_right=18
 box.content_margin_top=16;box.content_margin_bottom=16
 add_theme_stylebox_override("panel",box)
 var column=VBoxContainer.new()
 column.add_theme_constant_override("separation",10)
 add_child(column)
 signature=label("BLACKWATER RECORDS OFFICE",12,Color("#7a3936"))
 column.add_child(signature)
 title_label=label("No document opened",24,Color("#292218"))
 column.add_child(title_label)
 source_label=label("",13,Color("#75624c"))
 column.add_child(source_label)
 column.add_child(HSeparator.new())
 var scroll=ScrollContainer.new()
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 column.add_child(scroll)
 rows=VBoxContainer.new()
 rows.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 rows.add_theme_constant_override("separation",12)
 scroll.add_child(rows)
func label(t:String,n:int,col:Color)->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 l.add_theme_font_size_override("font_size",n);l.add_theme_color_override("font_color",col)
 return l
static func recorded_value(value)->String:
 if value is float and is_finite(value) and value==floor(value):return str(int(value))
 return str(value)
func show_document(doc:Dictionary):
 for c in rows.get_children():rows.remove_child(c);c.queue_free()
 if doc.is_empty():
  title_label.text="No document pinned";source_label.text="Open a file to compare it here.";return
 title_label.text=str(doc.get("title","Document"))
 source_label.text=str(doc.get("source",""))+" · Week "+recorded_value(doc.get("asOf",{}).get("week",""))
 for pair in doc.get("rows",[]):
  var row=VBoxContainer.new()
  row.add_child(label(str(pair[0]).to_upper(),12,Color("#7a3936")))
  row.add_child(label(recorded_value(pair[1]),17,Color("#292218")))
  rows.add_child(row)
  rows.add_child(HSeparator.new())
