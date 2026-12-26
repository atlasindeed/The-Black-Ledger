extends Control
## Draw actual budget quantities, not invented clock-time reservations.
var total=96
var ordinary=0
var movement=0
var working=false
func _ready():custom_minimum_size=Vector2(180,24)
func set_budget(day_total:int,base:int,travel:int,will_work:bool):
 total=max(1,day_total);ordinary=base;movement=travel;working=will_work;queue_redraw()
func _draw():
 var w=size.x
 draw_rect(Rect2(0,3,w,size.y-6),Color("#343b37"))
 if not working:return
 var a=clampf(float(ordinary)/total,0,1)*w
 var b=clampf(float(movement)/total,0,1)*w
 draw_rect(Rect2(0,3,a,size.y-6),Color("#b3a17a"))
 draw_rect(Rect2(a,3,minf(b,w-a),size.y-6),Color("#a76a45"))
 draw_rect(Rect2(0,3,w,size.y-6),Color("#d1c09a"),false,1)
 for i in range(1,6):draw_line(Vector2(w*i/6,3),Vector2(w*i/6,size.y-3),Color(0.15,0.16,0.13,0.4),1)
