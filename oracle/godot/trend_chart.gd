extends Control
## Reusable single-series dated measurement chart. The calling evidence
## projection controls which observations are available. No interpolation
## into unknown future data.
var samples:Array=[]
var key_name=""
var metric_name=""
var reveal:Variant=null
func _ready():custom_minimum_size=Vector2(340,260);resized.connect(queue_redraw)
func set_series(history:Array,key:String,title:String,actual:Variant=null):
 samples=history.duplicate(true);key_name=key;metric_name=title;reveal=actual;queue_redraw()
static func format_value(value)->String:
 if value is float and is_finite(value) and value==floor(value):return str(int(value))
 return str(value)

# Measured text rectangles are shared by drawing and proof checks.
# A revealed point can sit close to the last recorded point on small charts;
# stagger only the overlapping label, retain both actual dates.
func date_labels_for_size(chart_size:Vector2)->Array:
 if samples.is_empty():return []
 var font=ThemeDB.fallback_font
 var left=90.0;var right=chart_size.x-20.0;var bottom=chart_size.y-45.0
 var n=maxi(2,samples.size()+(1 if reveal is Dictionary else 0))
 var anchors:Array=[{"week":samples[0].week,"x":left,"reveal":false}]
 if samples.size()>1:anchors.append({"week":samples[-1].week,"x":left+float(samples.size()-1)/(n-1)*(right-left),"reveal":false})
 if reveal is Dictionary:anchors.append({"week":reveal.week,"x":right,"reveal":true})
 var labels:Array=[]
 for a in anchors:
  var text="W"+format_value(a.week)
  var h=font.get_height(12);var w=font.get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x
  var x=clampf(a.x-w/2.0,4.0,maxf(4.0,chart_size.x-w-4.0))
  var baseline=bottom+22
  var rect=Rect2(x,baseline-font.get_ascent(12),w,h)
  if labels.any(func(l):return l.rect.grow(2).intersects(rect)):
   baseline+=h+2
   rect=Rect2(x,baseline-font.get_ascent(12),w,h)
  labels.append({"text":text,"baseline":Vector2(x,baseline),"rect":rect,"reveal":a.reveal})
 return labels
func _draw():
 var font=ThemeDB.fallback_font
 draw_rect(Rect2(Vector2.ZERO,size),Color("#f4ead3"))
 if samples.is_empty():draw_string(font,Vector2(20,35),"Choose a recorded measurement",HORIZONTAL_ALIGNMENT_LEFT,-1,18,Color("#382d25"));return
 var left=90.0;var top=52.0;var right=size.x-20.0;var bottom=size.y-45.0
 if right<=left or bottom<=top:return
 var values:Array=[]
 for s in samples:values.append(float(s[key_name]))
 if reveal is Dictionary:values.append(float(reveal.value))
 var lo:float=values.min();var hi:float=values.max()
 if is_equal_approx(lo,hi):lo-=1;hi+=1
 var spread=hi-lo
 draw_string(font,Vector2(20,25),metric_name,HORIZONTAL_ALIGNMENT_LEFT,-1,18,Color("#382d25"))
 for i in range(5):
  var frac=float(i)/4.0;var y=bottom-frac*(bottom-top)
  draw_line(Vector2(left,y),Vector2(right,y),Color("#cdc0a5"),1)
  draw_string(font,Vector2(6,y+4),format_value(snappedf(lo+spread*frac,0.01)),HORIZONTAL_ALIGNMENT_LEFT,-1,12,Color("#695c49"))
 var p=PackedVector2Array()
 var n=maxi(2,values.size())
 for i in range(samples.size()):
  p.append(Vector2(left+float(i)/(n-1)*(right-left),bottom-(values[i]-lo)/spread*(bottom-top)))
 if p.size()>1:draw_polyline(p,Color("#4c6956"),3,true)
 for i in range(p.size()):
  draw_circle(p[i],4,Color("#4c6956"))

 if reveal is Dictionary:
  var point=Vector2(right,bottom-(float(reveal.value)-lo)/spread*(bottom-top))
  draw_dashed_line(p[p.size()-1],point,Color("#984c3b"),2,7,true)
  draw_circle(point,5,Color("#984c3b"))
 for entry in date_labels_for_size(size):
  draw_string(font,entry.baseline,entry.text,HORIZONTAL_ALIGNMENT_LEFT,-1,12,Color("#984c3b") if entry.reveal else Color("#695c49"))
