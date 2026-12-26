extends SceneTree
const City=preload("res://registered_city.gd")
func _initialize():
 call_deferred("verify")
func verify():
 var args=OS.get_cmdline_user_args()
 assert(args.size()>0)
 var stage=Node3D.new()
 root.add_child(stage)
 var cam=Camera3D.new()
 stage.add_child(cam)
 for file in args:
  var packet=JSON.parse_string(FileAccess.get_file_as_string(file))
  var city=City.new()
  stage.add_child(city)
  assert(city.build(packet))
  assert(city.rows.size()==packet.plots.size())
  var missing=0
  for row in city.rows:
   if row.status=="bound actual template exterior":
    var p=city.roots[row.siteId]
    assert(p.get_meta("source_site_id")==row.siteId)
    assert(p.position.is_equal_approx(Vector3(row.center.x,0,-row.center.y)))
    assert(absf(angle_difference(p.get_child(1).rotation.y,deg_to_rad(float(row.rotation))))<.0001)
    assert(is_equal_approx(float(row.uniformScale),1))
   else:
    assert(row.status=="registered footprint; exact architecture asset unavailable")
    missing+=1
  assert(missing==15)
  assert(city.roots.size()==packet.plots.size()-15)
  for t in [0.0,.5,1.0]:
   city.pose_camera(cam,t)
   assert(cam.position.is_finite())
  print("REGISTERED CITY PASS ",packet.unit," · ",packet.plots.size()," registered plot records / ",city.roots.size()," exact meshes / ",missing," visual omissions")
  city.free()
 var invalid=City.new()
 stage.add_child(invalid)
 assert(not invalid.build({"schema":"blackwater.city-diagram.v1","plots":[{"siteId":"unverified"}]}))
 quit()
