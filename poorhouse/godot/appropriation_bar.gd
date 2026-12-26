extends Control
## Reusable actual appropriation bar. Each segment is a user-entered allocation
## against an explicitly provided funded envelope; no grant is made here.
var envelope=0
var amounts:Array=[]
var final_paid=false
func _ready():custom_minimum_size=Vector2(180,42);resized.connect(queue_redraw)
func set_budget(total:int,parts:Array,completed:bool=false):
 envelope=total;amounts=parts.duplicate();final_paid=completed;queue_redraw()
func _draw():
 var font=ThemeDB.fallback_font
 draw_rect(Rect2(Vector2.ZERO,size),Color("#322c25"))
 if envelope<=0:return
 var x=0.0;var total=0
 var palette=[Color("#b99563"),Color("#7f9d8b"),Color("#b8705c"),Color("#9a91b4")]
 for i in range(amounts.size()):
  var n=int(amounts[i]);total+=n;var w=float(n)/envelope*size.x
  if w>0 and x<size.x:draw_rect(Rect2(x,0,minf(w,size.x-x),size.y),palette[i%palette.size()])
  x+=w
 if total>envelope:draw_rect(Rect2(Vector2.ZERO,size),Color("#a33d3a"),false,3)
 draw_rect(Rect2(4,4,258,34),Color("#322c25"))
 draw_string(font,Vector2(12,26),"%d / %dd %s"%[total,envelope,"paid" if final_paid else "appropriated"],HORIZONTAL_ALIGNMENT_LEFT,-1,18,Color("#fff4da"))
