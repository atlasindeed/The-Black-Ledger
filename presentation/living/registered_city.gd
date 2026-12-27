extends Node3D
class_name RegisteredCity
# Existing Living renderer component. Public registered plot geometry only;
# no household/tenant identity or illustrative housing layer.
const MODEL_PATHS={
 "commercial_corner":"res://art/registered-city-commercial_corner_neutral.glb",
 "warehouse":"res://art/warehouse.glb",
 "commercial_row":"res://art/registered-city-commercial_row.glb",
 "grocery_small":"res://art/registered-city-grocery_small.glb",
 "grocery_large":"res://art/registered-city-grocery_large.glb",
 "bakery_brick":"res://art/registered-city-bakery_brick.glb",
 "municipal_office":"res://art/registered-city-municipal_office.glb",
}
var packet:Dictionary
var rows:Array=[]
var mats:Dictionary={}
var roots:Dictionary={}
func world(p,y:float=0.0)->Vector3:return Vector3(float(p.x),y,-float(p.y))
func material(hex:String)->StandardMaterial3D:
 if mats.has(hex):return mats[hex]
 var m=StandardMaterial3D.new()
 m.albedo_color=Color(hex)
 m.roughness=0.91
 mats[hex]=m
 return m
func block(parent:Node3D,pos:Vector3,size:Vector3,hex:String)->MeshInstance3D:
 var n=MeshInstance3D.new()
 var mesh=BoxMesh.new()
 mesh.size=size
 n.mesh=mesh
 n.material_override=material(hex)
 parent.add_child(n)
 n.position=pos
 return n
func land_surface(points:Array,hex:String,y:float):
 var p=PackedVector2Array()
 for a in points:p.append(Vector2(float(a.x),-float(a.y)))
 var idx=Geometry2D.triangulate_polygon(p)
 if idx.is_empty():return
 var m=ArrayMesh.new()
 var verts=PackedVector3Array()
 for i in idx:verts.append(Vector3(p[i].x,y,p[i].y))
 var arr=[]
 arr.resize(Mesh.ARRAY_MAX)
 arr[Mesh.ARRAY_VERTEX]=verts
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 for i in range(0,verts.size(),3):
  var a=verts[i]
  var b=verts[i+1]
  var c=verts[i+2]
  if (b-a).cross(c-a).y>0:
   st.add_vertex(a);st.add_vertex(c);st.add_vertex(b)
  else:
   st.add_vertex(a);st.add_vertex(b);st.add_vertex(c)
 st.generate_normals()
 m=st.commit()
 var n=MeshInstance3D.new()
 n.mesh=m
 n.material_override=material(hex)
 n.material_override.cull_mode=BaseMaterial3D.CULL_DISABLED
 add_child(n)
func segment(a:Vector3,b:Vector3,w:float,hex:String,y:float):
 var delta=b-a
 if delta.length()<.01:return
 var n=block(self,(a+b)*.5+Vector3(0,y,0),Vector3(w,.08,delta.length()+.08),hex)
 n.rotation.y=atan2(delta.x,delta.z)
func geometry():
 block(self,Vector3(-4,-.30,-26),Vector3(400,.4,310),"627b79")
 var north:Array=[]
 var south:Array=[]
 for b in packet.riverBanks:
  north.append({"x":b[0],"y":b[1]+b[2]})
  south.append({"x":b[0],"y":b[1]-b[2]})
 var bounds=packet.bounds
 for c in packet.coastline:
  if c.y>=8:north.append(c)
 north.append({"x":bounds[0],"y":bounds[3]})
 var reverse_coast=packet.coastline.duplicate()
 reverse_coast.reverse()
 for c in reverse_coast:
  if c.y<=-8:south.append(c)
 south.append({"x":bounds[0],"y":bounds[1]})
 land_surface(north,"a9a18a",-.09)
 land_surface(south,"a9a18a",-.09)
 # Stable roads: exact recorded polylines, deduplicated identical physical segments.
 var seen={}
 for r in packet.roads:
  for i in range(1,r.polyline.size()):
   var a=world(r.polyline[i-1])
   var b=world(r.polyline[i])
   var key=str([a,b]) if str(a)<str(b) else str([b,a])
   if seen.has(key):continue
   seen[key]=true
   var access=r.kind=="frontage-access"
   segment(a,b,1.6 if access else 4.8,"8f8675" if access else "77756d",-.015)
 # Actual built crossing only; reserved spans are not rendered.
 for crossing in packet.crossings:
  var a=world(crossing.span[0])
  var b=world(crossing.span[1])
  segment(a,b,6.0,"665e52",.15)
  var direction=(b-a).normalized()
  var side=Vector3(direction.z,0,-direction.x)
  for sign in [-1,1]:
   segment(a+side*2.75,b+side*2.75,.28,"524b43",.48)
func local_bounds(node:Node3D,tx:Transform3D=Transform3D.IDENTITY)->AABB:
 var accum=AABB()
 var first=true
 var here=tx*node.transform
 if node is MeshInstance3D:
  accum=here*node.get_aabb()
  first=false
 for child in node.get_children():
  if not child is Node3D:continue
  var b=local_bounds(child,here)
  if b.size.length()<.00001:continue
  if first:
   accum=b
   first=false
  else:accum=accum.merge(b)
 return accum
func place(row:Dictionary,parent:Node3D):
 var id=str(row.siteId)
 var template=str(row.template)
 var ext=row.bounds
 var center=world(row.center)
 var w=float(ext.maxX)-float(ext.minX)
 var d=float(ext.maxY)-float(ext.minY)
 var parcel=Node3D.new()
 parcel.name=id.replace(":","_")
 parcel.set_meta("source_site_id",id)
 parcel.set_meta("template",template)
 parent.add_child(parcel)
 parcel.position=center
 block(parcel,Vector3(0,-.015,0),Vector3(w,.035,d),"b0a38b")
 var report={"siteId":id,"template":template,"center":row.center,"bounds":row.bounds,"rotation":row.rotation}
 if not MODEL_PATHS.has(template):
  # Known footprint, missing an exact supported architectural model. No substitute
  # falsely presented as a real building. The bare art footprint is NOT evidence
  # of vacancy, demolition, a proposed plot or lack of physical structure.
  report["status"]="registered footprint; exact architecture asset unavailable"
  rows.append(report);return
 var path=MODEL_PATHS[template]
 if not ResourceLoader.exists(path):
  report["status"]="registered footprint; required exact asset absent"
  rows.append(report);return
 var obj=load(path).instantiate() as Node3D
 var box=local_bounds(obj)
 var scale_fit=minf(1.0,minf(w/maxf(absf(box.position.x),absf(box.end.x))/2.0,d/maxf(absf(box.position.z),absf(box.end.z))/2.0))
 # Uniform reductions only if exact measured mesh protrudes outside its recorded envelope.
 # Definition space remains origin-at-grade; no shift to force a doorway onto a road.
 obj.scale*=scale_fit
 obj.rotation.y=deg_to_rad(float(row.rotation))
 parcel.add_child(obj)
 report["status"]="bound actual template exterior"
 report["model"]=path
 report["uniformScale"]=scale_fit
 report["measuredLocalBounds"]=[list_vec(box.position),list_vec(box.end)]
 rows.append(report)
 roots[id]=parcel
func list_vec(v:Vector3):return [v.x,v.y,v.z]
func build(public_map:Dictionary)->bool:
 if not rows.is_empty():return false
 if public_map.get("schema")!="blackwater.city-diagram.v1":return false
 # Reject geometry without actual orientation instead of guessing frontage.
 for row in public_map.get("plots",[]):
  if not row.has("rotation") or not row.has("siteId"):return false
 for path in MODEL_PATHS.values():
  if not ResourceLoader.exists(path):
   push_warning("Registered-city exact model unavailable: "+path)
   return false
 packet=public_map
 geometry()
 for row in packet.plots:place(row,self)
 return true
func pose_camera(camera:Camera3D,t:float):
 # Actual map coordinates, cinematic tracking rather than character motion.
 var a=Vector3(124,89,13)
 var b=Vector3(120,27,-2)
 var focus_a=Vector3(76,0,-38)
 var focus_b=Vector3(91,3,-46)
 camera.fov=44
 camera.position=a.lerp(b,t)
 camera.look_at(focus_a.lerp(focus_b,t),Vector3.UP)


# Frame exactly the already bound property using its stored rotation. The
# observer view reserves the right side of the screen for the action card.
func frame_site(camera:Camera3D,id:String,card=false)->bool:
 if not roots.has(id):return false
 var center=roots[id].position
 var orientation=roots[id].get_child(1).rotation.y
 frame_area(camera,center,orientation,card)
 return true

func frame_area(camera:Camera3D,center:Vector3,orientation:float,card=false):
 camera.position=center+Vector3(-7,5.8,16).rotated(Vector3.UP,orientation)
 var target=center+Vector3(0,3.5,0)
 camera.look_at(target,Vector3.UP)
 camera.fov=44. if card else 37.
 if card:camera.look_at(target+camera.basis.x*4.15+Vector3.UP*.95,Vector3.UP)
