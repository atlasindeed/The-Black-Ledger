extends RefCounted
## Shared Blackwater control grammar: square serif type, fine ruled brass,
## restrained muted cloth/ink surfaces. No simulated facts live in this theme.
static func box(fill:Color,line:Color,pad:Vector2=Vector2(9,6),width:int=1)->StyleBoxFlat:
 var s=StyleBoxFlat.new();s.bg_color=fill;s.border_color=line;s.set_border_width_all(width)
 s.content_margin_left=pad.x;s.content_margin_right=pad.x;s.content_margin_top=pad.y;s.content_margin_bottom=pad.y
 return s
static func build(profile:String="registry",size:int=17)->Theme:
 var accents={"registry":"#a98e5f","editorial":"#b19763","transport":"#ae976c","statistics":"#c2a071","relief":"#aeb08a","commerce":"#d1aa73","civil":"#a9a2c0"}
 var bases={"registry":"#363b31","editorial":"#393d32","transport":"#363c33","statistics":"#354140","relief":"#3a4637","commerce":"#4a3c30","civil":"#414657"}
 var brass=Color(accents.get(profile,accents.registry));var base=Color(bases.get(profile,bases.registry))
 var t=Theme.new();var f=SystemFont.new();f.font_names=PackedStringArray(["Georgia","Liberation Serif","Times New Roman","Noto Serif"])
 t.default_font=f;t.default_font_size=size
 var parchment=Color("#f4e8cc");var dim=Color("#b8b4a2");var ink=Color("#28271f")
 for typ in ["Label","Button","OptionButton","ItemList","CheckBox","PopupMenu","LineEdit","SpinBox"]:
  t.set_color("font_color",typ,parchment)
  t.set_color("font_hover_color",typ,Color("#fff4da"))
  t.set_color("font_pressed_color",typ,parchment)
  t.set_color("font_disabled_color",typ,dim)
  t.set_color("font_selected_color",typ,Color("#fff3d4"))
  t.set_color("font_focus_color",typ,Color("#fff4dc"))
 t.set_color("default_color","RichTextLabel",parchment)
 for typ in ["Button","OptionButton"]:
  t.set_stylebox("normal",typ,box(base,brass))
  t.set_stylebox("hover",typ,box(base.lightened(.12),brass))
  t.set_stylebox("pressed",typ,box(base.darkened(.16),brass,Vector2(9,6),2))
  t.set_stylebox("disabled",typ,box(base.darkened(.22),brass.darkened(.45)))
  var focus=box(Color(0,0,0,0),Color("#ffe1a0"),Vector2(9,6),2);focus.draw_center=false;t.set_stylebox("focus",typ,focus)
 t.set_stylebox("panel","ItemList",box(base.darkened(.24),brass.darkened(.25),Vector2(8,8)))
 t.set_stylebox("selected","ItemList",box(base.lightened(.15),brass,Vector2(5,4)))
 t.set_stylebox("selected_focus","ItemList",box(base.lightened(.2),brass,Vector2(5,4),2))
 t.set_constant("v_separation","ItemList",6)
 t.set_color("guide_color","ItemList",brass.darkened(.5))
 t.set_stylebox("panel","PopupMenu",box(base,brass,Vector2(8,8)))
 t.set_stylebox("hover","PopupMenu",box(base.lightened(.13),brass,Vector2(4,4)))
 t.set_color("font_accelerator_color","PopupMenu",dim)
 t.set_color("caret_color","LineEdit",brass)
 t.set_stylebox("normal","LineEdit",box(base.darkened(.25),brass))
 t.set_stylebox("read_only","LineEdit",box(base.darkened(.35),brass.darkened(.4)))
 t.set_stylebox("focus","LineEdit",box(base.darkened(.25),Color("#ffe1a0"),Vector2(9,6),2))
 t.set_stylebox("normal","RichTextLabel",box(base.darkened(.15),brass.darkened(.3),Vector2(12,8)))
 for typ in ["HScrollBar","VScrollBar"]:
  t.set_stylebox("scroll",typ,box(base.darkened(.3),base,Vector2(2,2)))
  t.set_stylebox("grabber",typ,box(brass.darkened(.25),brass,Vector2(3,3)))
  t.set_stylebox("grabber_highlight",typ,box(brass,brass.lightened(.1),Vector2(3,3)))
  t.set_stylebox("grabber_pressed",typ,box(brass.darkened(.1),brass,Vector2(3,3)))
 return t
