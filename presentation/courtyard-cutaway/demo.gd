extends Node3D
const Batch=preload("res://placement_batch.gd")
var data:Dictionary
var batch:Node3D
var sign:Label3D
var camera:Camera3D
var status:Label
var cut:=false
var batched:=true
var reverse_view:=false
func _ready():
 data=JSON.parse_string(FileAccess.get_file_as_string("res://geometry.json"))
 batch=Batch.new()
 add_child(batch)
 var env:=WorldEnvironment.new()
 env.environment=Environment.new()
 env.environment.background_mode=Environment.BG_COLOR
 env.environment.background_color=Color("#b9b19d")
 env.environment.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.environment.ambient_light_color=Color("#e3d9c2")
 env.environment.ambient_light_energy=.8
 add_child(env)
 var light:=DirectionalLight3D.new()
 light.rotation_degrees=Vector3(-52,-28,0)
 light.light_energy=1.4
 light.shadow_enabled=true
 add_child(light)
 var plane:=MeshInstance3D.new()
 plane.mesh=PlaneMesh.new()
 plane.mesh.size=Vector2(20,24)
 plane.position.y=-.26
 var mat:=StandardMaterial3D.new()
 mat.albedo_color=Color("#9b9681")
 plane.material_override=mat
 add_child(plane)
 camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.size=15.5
 add_child(camera)
 camera.current=true
 sign=Label3D.new()
 sign.text=str(data.binding.name).to_upper()
 sign.font_size=80
 sign.pixel_size=.0045
 sign.modulate=Color("#f1e2b5")
 sign.position=Vector3(0,3.13,5.825)
 add_child(sign)
 var canvas:=CanvasLayer.new()
 add_child(canvas)
 status=Label.new()
 status.position=Vector2(24,20)
 status.add_theme_color_override("font_color",Color("#302a22"))
 status.add_theme_font_size_override("font_size",20)
 canvas.add_child(status)
 rebuild()
func rebuild():
 batch.rebuild(data,batched)
 update_view()
func update_view():
 camera.position=Vector3(-13,14,-15) if reverse_view else Vector3(13,14,15)
 camera.look_at(Vector3(0,2,0),Vector3.UP)
 var faces:Array[String]=[]
 faces.assign(["rear","left"] if reverse_view else ["front","right"])
 batch.set_floor(0 if cut else -1,faces)
 sign.visible=not cut or reverse_view
 status.text="BLACKWATER • "+str(data.binding.name)+"  /  "+str(data.binding.siteId)+"\n1 Full   2 Cutaway   R Reverse camera   B Batch toggle\n%s · %d geometry groups · %d visible art parts\nIllustrative low-detail shell and furnishing; no simulation change."%["Batched" if batched else "Individual",batch.groups(),batch.visible_part_ids().size()]
func _unhandled_key_input(event:InputEvent):
 if not event is InputEventKey or not event.pressed or event.echo:return
 if event.keycode==KEY_1:cut=false;update_view()
 elif event.keycode==KEY_2:cut=true;update_view()
 elif event.keycode==KEY_R:reverse_view=not reverse_view;update_view()
 elif event.keycode==KEY_B:batched=not batched;rebuild()
