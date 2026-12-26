extends RefCounted
# Read-only documentary camera in the Living viewport. Separate unattended run.
var l
var host
var out:String
var series
var sample=false

func note(parent,value,size,color):
 var item=l.line(parent,value,size,color)
 item.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 return item

func title(last):
 var rows=l.panel(186,253 if last else 417,908,182)
 note(rows,"B L A C K W A T E R     /     1 8 5 1",19,l.GOLD)
 var logo=note(rows,"THE BLACK LEDGER",62,l.PAPER)
 var serif=SystemFont.new()
 serif.font_names=PackedStringArray(["Liberation Serif","Georgia","serif"])
 serif.font_weight=700
 logo.add_theme_font_override("font",serif)
 note(rows,"P L A Y A B L E     P R O T O T Y P E" if last else "A Victorian crime RPG",20,l.GOLD)

func clear_ui():
 for n in host.hud.get_children():n.free()

func snap(clip,i):
 await RenderingServer.frame_post_draw
 var image=host.get_viewport().get_texture().get_image()
 assert(image.get_size()==Vector2i(1280,720))
 var err=image.save_jpg(out+"/%s-%04d.jpg"%[clip,i],.978)
 if err!=OK:
  push_error("Cannot write frame")
  host.get_tree().quit(1)

func run(ledger,args):
 l=ledger
 host=l.host
 var pos=args.find("--film")
 out=args[pos+1]
 sample=args.has("--sample")
 DirAccess.make_dir_recursive_absolute(out)
 series=JSON.parse_string(FileAccess.get_file_as_string(args[pos+2]))
 assert(series.size()==17 and series.back().elapsed==208)
 for child in host.get_children():
  if child is DirectionalLight3D:child.shadow_enabled=false
 for clip in args.slice(pos+3):
  if clip not in ["opening","city","end"]:continue
  clear_ui()
  for child in host.stage.get_children():child.free()
  l.city(0)
  if clip=="end":title(true)
  for warm in 3:await RenderingServer.frame_post_draw
  var frames={"opening":210,"city":510,"end":120}[clip]
  for i in range(0,frames,30 if sample else 1):
   var t=float(i)/(frames-1)
   if clip=="opening":
    l.city(t)
    if i==30:title(false)
   elif clip=="end":l.look(Vector3(17+t*4,8+t*4,36+t*3),Vector3(-9,7,-6),39)
   else:document(i/30,t)
   await snap(clip,i)
   if i%30==0:print(clip," ",i)
 host.get_tree().quit()

func document(index,t):
 var row=series[index]
 var corner=index<4
 var warehouse=index>=7 and index<13
 var id="site:0:00" if corner else ("site:4:04" if warehouse else "")
 var lot=row.plots.filter(func(x):return x.id==id).front() if id else null
 if lot:
  var record=l.anchor_data.filter(func(x):return x.id==lot.template)[0]
  var anchor=host.point(record.anchors.entrance)
  l.look(Vector3(-6+6*t,2.3+3*t,18.6 if warehouse else 15.7),Vector3(2,2.54,anchor.z),37)
  if host.stage.get_meta("lot","")!=id or host.stage.get_meta("occupied",false)!=lot.open:
   for child in host.stage.get_children():child.free()
   host.stage.set_meta("lot",id)
   host.stage.set_meta("occupied",lot.open)
   var building=host.mesh(record.id,Vector3.ZERO)
   building.set_meta("site",id)
   if corner:l.fascia(building,host.point(record.anchors.fascia)+Vector3(0,0,.05),5.4,lot.firm if lot.open else "")
   var ground=MeshInstance3D.new()
   ground.mesh=PlaneMesh.new()
   ground.mesh.size=Vector2(80,80)
   host.stage.add_child(ground)
   var mat=StandardMaterial3D.new()
   mat.albedo_color=Color("807561")
   ground.material_override=mat
 else:
  if host.stage.get_meta("lot","")!="":
   for child in host.stage.get_children():child.free()
   host.stage.set_meta("lot","")
   l.city(t)
  l.look(Vector3(45-81*t,50+t*22,78),Vector3(0,4,-23),39)
 if host.hud.get_meta("quarter",-1)==index:return
 host.hud.set_meta("quarter",index)
 clear_ui()
 var heading=l.panel(26,26,558,108)
 l.line(heading,"BLACKWATER   /   UNATTENDED SIMULATION",16,l.GOLD)
 l.line(heading,"Week %d     ·     %d residents"%[row.elapsed,row.population],25)
 var card=l.panel(866,26,388,440)
 l.line(card,"REGISTERED BUSINESS SITES",17,l.GOLD)
 l.line(card,"%d active tenants   /   %d sites"%[row.occupied,row.plots.size()],20)
 var plan=Control.new()
 plan.custom_minimum_size=Vector2(340,262)
 card.add_child(plan)
 for plot in row.plots:
  var pin=ColorRect.new()
  pin.position=Vector2(164+plot.center.x*1.06,94+plot.center.y*1.04)
  pin.size=Vector2(7,7)
  pin.color=Color("ffca65") if plot.open else Color("466268")
  if plot.id==id:
   pin.size=Vector2(10,10)
   pin.position-=Vector2(1,1)
   pin.color=Color("ffca65" if plot.open else "eae2ce")
  plan.add_child(pin)
 l.line(card,"Gold marks operating tenants.",16,l.MUTE)
 var caption=l.panel(26,556,1228,138)
 var heading_text="The city runs on its own"
 var body="Each quarter, the map follows the same %d sites as firms open and close."%row.plots.size()
 if lot:
  var ward="Old Borough" if corner else "Iron Quarter"
  heading_text=ward+"   /   "+("Corner shop" if corner else "Warehouse")
  body=("Occupied   ·   "+lot.firm+"   /   "+lot.purpose) if lot.open else "Vacant   /   No operating tenant at this address."
 elif index>=13:
  heading_text="Four years in Blackwater"
  body="People come and go. The city, its residents and outside accounts still hold %d pennies."%row.money
 l.line(caption,heading_text,29,l.GOLD)
 l.line(caption,body,21)
