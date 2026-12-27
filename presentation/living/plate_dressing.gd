extends RefCounted
# Local illustrations only. No post, lamp, or ceiling adds a city asset or actor.
# All coordinates are relative to the plate, in the same units as the imported room.
func solid(parent,label,mesh,at,mat):
 var item=MeshInstance3D.new()
 item.name=label
 item.mesh=mesh
 item.position=at
 item.material_override=mat
 parent.add_child(item)
 return item

func surface(label,color):
 var material=StandardMaterial3D.new()
 material.resource_name=label
 material.albedo_color=Color(color)
 return material

func panel(parent,label,at,size,mat):
 var box=BoxMesh.new()
 box.size=size
 return solid(parent,label,box,at,mat)

func lathe(parent,at,y,r0,r1,h,mat,sides=12):
 var part=CylinderMesh.new()
 part.radial_segments=sides
 part.rings=1
 part.bottom_radius=r0
 part.top_radius=r1
 part.height=h
 return solid(parent,"Turning",part,at+Vector3.UP*y,mat)

func lantern(stage,position):
 var post=Node3D.new()
 post.name="GasLamp"
 stage.add_child(post)
 post.position=position
 var iron=surface("iron","323c3e")
 var rim=surface("brass","b2975a")
 var glass=surface("lamp_glass","d6b076")
 glass.emission_enabled=true
 glass.emission=Color("ffd293")
 glass.emission_energy_multiplier=0.
 var zero=Vector3.ZERO
 for profile in [[.08,.153,.144,.16],[.20,.135,.108,.09],[.47,.098,.071,.48],[.73,.096,.081,.08],
   [1.51,.056,.033,1.5],[2.27,.09,.09,.05],[2.36,.05,.17,.13]]:
  lathe(post,zero,profile[0],profile[1],profile[2],profile[3],iron)
 lathe(post,zero,.78,.074,.07,.036,rim)
 lathe(post,zero,2.43,.187,.187,.04,rim,6)
 var globe=lathe(post,zero,2.65,.137,.202,.40,glass,6)
 globe.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 globe.set_meta("gas_globe",glass)
 globe.set_meta("light_glass",true)
 for i in 6:
  var az=TAU*i/6.
  var rib=lathe(post,Vector3(sin(az)*.17,0,cos(az)*.17),2.65,.012,.013,.41,iron,6)
  rib.rotation=Vector3(.16,az,0)
 lathe(post,zero,2.87,.252,.252,.055,iron,6)
 lathe(post,zero,2.956,.255,.065,.125,iron,6)
 lathe(post,zero,3.047,.064,.064,.064,rim,8)
 lathe(post,zero,3.13,.046,.003,.116,iron,8)
 for part in post.get_children():
  if part.position.y>2.35:part.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func ceiling(stage):
 for shell in stage.find_children("*shell*baked*","MeshInstance3D",true,false):
  var b=shell.global_transform*shell.get_aabb()
  if b.size.y<2.:continue
  # Finish the exposed cutaway overhead, including the camera side of the room.
  var z=b.get_center().z+1.2
  var x=b.get_center().x
  var y=b.end.y-.055
  var wood=surface("darkwood","574330")
  panel(stage,"Ceiling",Vector3(x,y,z),Vector3(b.size.x,.08,b.size.z+2.5),surface("plaster","b9a784"))
  for i in range(1,5):
   panel(stage,"Joist",Vector3(x,y-.1,b.position.z+i*b.size.z/4.),Vector3(b.size.x-.08,.16,.16),wood)
  return

func assemble(stage,which,catalog):
 var lights=catalog.lanterns.get(which,[])
 for p in lights:lantern(stage,Vector3(p[0],p[1],p[2]))
 if which in catalog.rooms:ceiling(stage)
