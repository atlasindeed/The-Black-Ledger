extends PanelContainer
## Actual opened public headlines, not generated or padded news. Reusable
## broadsheet typography for other registry and publication games.
var page:VBoxContainer
var columns:HBoxContainer
var lead:Label
var lead_source:Label
var folio:Label
var story_count=0
var correction_note:Label
func label(t:String,n:int,col:Color=Color("#2c241a"))->Label:
 var l=Label.new();l.text=t;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.add_theme_font_size_override("font_size",n);l.add_theme_color_override("font_color",col);return l
func setup():
 var box=StyleBoxFlat.new();box.bg_color=Color("#f7eed7");box.border_color=Color("#ab956e");box.set_border_width_all(1)
 box.content_margin_left=24;box.content_margin_right=24;box.content_margin_top=20;box.content_margin_bottom=20
 add_theme_stylebox_override("panel",box)
 var scroll=ScrollContainer.new();scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;add_child(scroll)
 page=VBoxContainer.new();page.size_flags_horizontal=Control.SIZE_EXPAND_FILL;page.add_theme_constant_override("separation",12);scroll.add_child(page)
 var mast=label("THE BLACKWATER GAZETTE",12,Color("#7f4136"));mast.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;page.add_child(mast)
 var title=label("The Gazette",42);title.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;page.add_child(title)
 folio=label("WEEK —  ·  FRONT PAGE  ·  BLACKWATER",13);folio.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;page.add_child(folio)
 page.add_child(HSeparator.new())
 lead=label("Compose the front page",31);page.add_child(lead)
 lead_source=label("Choose recorded correspondence from the tray.",14,Color("#76664f"));page.add_child(lead_source)
 page.add_child(HSeparator.new())
 correction_note=label("",15,Color("#7f4136"));page.add_child(correction_note);correction_note.hide()
 columns=HBoxContainer.new();columns.add_theme_constant_override("separation",18);page.add_child(columns)
func compose(week:int,items:Array,correction:String="",issued:bool=false):
 correction_note.text=correction;correction_note.visible=not correction.is_empty()
 folio.text="WEEK "+(str(week) if week>0 else "—")+"  ·  "+("ISSUED FRONT PAGE" if issued else "FRONT PAGE")+"  ·  BLACKWATER"
 story_count=items.size()
 for c in columns.get_children():columns.remove_child(c);c.queue_free()
 if items.is_empty():
  lead.text="Compose the front page";lead_source.text="Choose recorded correspondence from the tray.";return
 lead.text=str(items[0].title);lead_source.text=str(items[0].source)
 for i in range(1,items.size()):
  var x=items[i];var col=VBoxContainer.new();col.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  if i>1:columns.add_child(VSeparator.new())
  columns.add_child(col)
  var section=""
  for r in x.rows:
   if r[0]=="Section":section=str(r[1])
  col.add_child(label(section.to_upper(),12,Color("#7f4136")))
  col.add_child(label(str(x.title),22))
  col.add_child(label(str(x.source),13,Color("#76664f")))
