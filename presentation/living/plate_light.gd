extends RefCounted
# Shared across the observer's street, articulated rooms and registered overview.
# Slot colours come from imported materials, never from a firm's private state.
const CUTS=preload("res://burin.gdshader")
const RIM=preload("res://plate_edge.gdshader")
const SKY=preload("res://plate_sky.gdshader")
var defs=JSON.parse_string(FileAccess.get_file_as_string("res://plate_materials.json"))
var kinds={}
var bindings={}
var dressing=preload("res://plate_dressing.gd").new()
var fixtures=[]
var backdrop=ShaderMaterial.new()
var contour=ShaderMaterial.new()
var host
var key
var edge
var theme=""
var is_room=false
var broad=false
var count=0
var lighting={}
var sky_fill:DirectionalLight3D

func attach(game,sun,paper):
 host=game
 host.get_viewport().msaa_3d=Viewport.MSAA_2X
 key=sun
 # A broad return from the open sky keeps shaded elevations legible.
 sky_fill=DirectionalLight3D.new()
 sky_fill.light_specular=0.
 sky_fill.rotation_degrees=Vector3(-24,-20,0)
 host.add_child(sky_fill)
 paper.visible=false
 backdrop.shader=SKY
 var sky=Sky.new()
 sky.sky_material=backdrop
 sky.radiance_size=Sky.RADIANCE_SIZE_128
 var env=host.camera.environment
 env.sky=sky
 env.background_mode=Environment.BG_SKY
 env.reflected_light_source=Environment.REFLECTION_SOURCE_SKY
 env.fog_sky_affect=.09
 env.ambient_light_sky_contribution=.18
 env.fog_light_energy=.86
 key.shadow_enabled=true
 key.shadow_normal_bias=.8
 key.shadow_blur=1.25
 key.directional_shadow_blend_splits=true
 contour.shader=RIM
 contour.render_priority=40
 edge=MeshInstance3D.new()
 edge.mesh=QuadMesh.new()
 edge.mesh.size=Vector2(2,2)
 edge.extra_cull_margin=10000
 edge.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 edge.material_override=contour
 host.camera.add_child(edge)
 for i in defs.stocks.size():
  for tag in defs.stocks[i][1]:kinds[tag]=i

func stock(tag:String):
 if "skin" in tag:return 9
 if "hair" in tag or "beard" in tag or "bob" in tag:return 13
 if "iris" in tag or "pupil" in tag:return 4 if not "white" in tag else 9
 if " | " in tag or "wool" in tag or "linen" in tag or "lining" in tag:return 8
 if tag=="green" and theme=="waterfront":return 5
 return kinds.get(tag,0)

func engrave(src,override_tag=""):
 var base=src.albedo_color if src is StandardMaterial3D else Color("a6947d")
 var tex=src.albedo_texture if src is StandardMaterial3D else null
 var tag=str(src.resource_name).to_lower().get_slice(".",0) if src!=null else ""
 if tag.is_empty():tag=defs.tints.get(base.to_html(false),"")
 if override_tag!="":tag=override_tag
 var id=tag+":"+base.to_html()+":"+(str(tex.get_instance_id()) if tex else "")
 if bindings.has(id):return bindings[id]
 var material
 if tag=="smoke":
  # The waterfront model includes authored plumes at its stacks.
  material=StandardMaterial3D.new()
  material.albedo_color=Color(.24,.225,.22,.39)
  material.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
  material.roughness=1.
  material.render_priority=41
 else:
  material=ShaderMaterial.new()
  material.shader=CUTS
  material.set_shader_parameter("stock",stock(tag))
  material.set_shader_parameter("original",Vector3(base.r,base.g,base.b))
  material.set_shader_parameter("distance_scale",2.4 if broad else 1.)
  if tex:
   material.set_shader_parameter("swatch",tex)
   material.set_shader_parameter("textured",true)
 bindings[id]=material
 return material

func place(which:String):
 bindings.clear()
 fixtures.clear()
 theme=which
 broad=theme in ["waterfront","city"]
 is_room=theme in defs.rooms
 count=0
 dressing.assemble(host.stage,theme,defs)
 var globes={}
 for lamp in host.stage.find_children("*","OmniLight3D",true,false):
  # Replace the old unmotivated white fills. Keep previous art intact.
  lamp.visible=false
 for mesh in host.stage.find_children("*","MeshInstance3D",true,false):
  if not mesh.mesh or not mesh.is_visible_in_tree():continue
  if mesh.get_meta("light_glass",false):continue
  var raw=mesh.material_override
  for i in mesh.mesh.get_surface_count():
   var src=raw if raw!=null else mesh.get_active_material(i)
   if src is ShaderMaterial:continue
   var parent_tag=str(mesh.name).trim_suffix("_baked")
   if parent_tag in defs.fixtures and src is StandardMaterial3D:
    mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    if src.resource_name.begins_with("cream"):
     var glass=src.duplicate()
     glass.emission_enabled=true
     glass.emission=Color("ffd195")
     globes[parent_tag]=glass
     mesh.set_surface_override_material(i,glass)
     continue
   mesh.set_surface_override_material(i,engrave(src,mesh.get_meta("plate_stock","")))
  mesh.material_override=null
  count+=1
 var radius=defs.gas.get(theme,defs.gas.interior)[0]
 for node in host.stage.find_children("*","Node3D",true,false):
  var marker=str(node.name).to_lower().replace(".","_")
  if marker in defs.fixtures and node.is_visible_in_tree():
   var xyz=defs.fixtures[marker]
   lamp_at(node.global_position+Vector3(xyz[0],xyz[1],xyz[2]),radius,globes.get(marker))
  elif node.has_meta("gas_globe"):
   lamp_at(node.global_position,radius,node.get_meta("gas_globe"))
 if is_room and fixtures.is_empty():
  # No inferred business activity. Use a soft key outside the existing window.
  for window in host.stage.find_children("*window*","Node3D",true,false):
   if not "baked" in window.name:
    lamp_at(window.global_position+Vector3(0,1.5,.3),4.2)
    break
 key.directional_shadow_max_distance=156 if broad else 34
 contour.set_shader_parameter("strength",.79 if broad else .42)
 var clock=host.frame.player.clock
 relight(float(clock.hour)+float(clock.minute)/60.,0)

func lamp_at(at:Vector3,radius:float,glass=null):
 var light=OmniLight3D.new()
 host.stage.add_child(light)
 light.position=at
 light.omni_range=radius
 light.omni_attenuation=1.03
 light.light_color=Color("ffbf79")
 light.light_size=.16
 light.shadow_enabled=fixtures.size()<3
 light.shadow_normal_bias=.35
 light.shadow_bias=.055
 fixtures.append([light,glass])

func relight(hour:float,finish:int):
 var env=host.camera.environment
 var day=smoothstep(5.,8.,hour)*(1.-smoothstep(16.,19.75,hour))
 var night=1.-smoothstep(4.5,6.5,hour)+smoothstep(18.1,20.8,hour)
 var colors=defs.tones
 var tones=[]
 for i in 5:
  tones.append(Color(colors.dusk[i]).lerp(Color(colors.day[i]),day).lerp(Color(colors.night[i]),night))
 var raking=maxf(0.,1.-day-night)
 var sun_pitch=lerpf(12.,43.,day)+night*10.
 key.rotation_degrees=Vector3(-sun_pitch,lerpf(-145.,-48.,day) if hour>12 else lerpf(-35.,-48.,day),0)
 sky_fill.light_color=Color("ffebdc").lerp(Color("a6b3d5"),night)
 sky_fill.light_energy=(1.04*raking+.2*night)*(.19 if is_room else 1.)
 key.light_color=tones[3].lerp(Color("ffc07e"),raking*.6)
 key.light_energy=(.65+.02*day-.32*night)*(.10 if is_room else 1.)
 var source=key.global_transform.basis.z.normalized()
 backdrop.set_shader_parameter("horizon",tones[0])
 backdrop.set_shader_parameter("zenith",tones[1])
 backdrop.set_shader_parameter("vapour",tones[2])
 backdrop.set_shader_parameter("azimuth",source)
 backdrop.set_shader_parameter("low_sun",raking)
 backdrop.set_shader_parameter("moonlight",night)
 env.ambient_light_color=tones[4]
 env.ambient_light_energy=(.47+.17*day-.24*night)*(.84 if is_room else 1.)
 env.fog_density=.0056 if theme=="waterfront" else .0042 if broad else (.004 if is_room else .009)
 env.fog_light_color=tones[0]
 for pair in fixtures:
  var lamp=pair[0]
  var burn=1.-day*.74 if is_room else 1.-day
  lamp.light_energy=burn*defs.gas.get(theme,defs.gas.interior)[1]
  lamp.visible=burn>.01
  if pair[1]!=null:pair[1].emission_energy_multiplier=burn*.83
 for mat in bindings.values():
  if mat is ShaderMaterial:
   mat.set_shader_parameter("key_to_light",source)
   mat.set_shader_parameter("at_night",night)
   mat.set_shader_parameter("finish",finish)
 lighting={"hour":hour,"finish":finish,"fixture_count":fixtures.size(),
  "key_energy":key.light_energy,"source":str(source),"fill":sky_fill.light_energy,
  "lamps":fixtures.map(func(pair):return [str(pair[0].position),pair[0].omni_range,pair[0].light_energy]),"ambient":env.ambient_light_energy,
  "fog":env.fog_density,"material_count":bindings.size(),"mesh_count":count}
