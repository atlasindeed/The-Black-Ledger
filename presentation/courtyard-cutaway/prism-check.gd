extends SceneTree
func _initialize():
 var p=PrismMesh.new()
 p.size=Vector3.ONE
 p.left_to_right=.5
 var vertices:PackedVector3Array=p.get_mesh_arrays()[Mesh.ARRAY_VERTEX]
 var ymax=-99.0
 for v in vertices:ymax=maxf(ymax,v.y)
 var top:Array=[]
 for v in vertices:
  if is_equal_approx(v.y,ymax):top.append([v.x,v.y,v.z])
 print("Gable native prism actual mesh AABB ",p.get_aabb()," apex ",top)
 quit(0)
