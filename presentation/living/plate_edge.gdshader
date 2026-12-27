// A narrow ridge at depth discontinuities. No colour threshold, no screen hatching.
shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, fog_disabled;
uniform sampler2D page: hint_screen_texture, filter_nearest, repeat_disable;
uniform sampler2D depth_map: hint_depth_texture, filter_nearest, repeat_disable;
uniform float strength=.74;
void vertex(){POSITION=vec4(VERTEX.xy,1.,1.);}
float eye_depth(vec2 uv,mat4 inv){
 float z=textureLod(depth_map,uv,0.).r;
 #if CURRENT_RENDERER == RENDERER_COMPATIBILITY
  z=z*2.-1.;
 #endif
 return 1./max(.0001,z*inv[2][3]+inv[3][3]);
}
void fragment(){
 vec2 uv=SCREEN_UV, step_uv=1./VIEWPORT_SIZE;
 vec3 c=textureLod(page,uv,0.).rgb;
 float d=eye_depth(uv,INV_PROJECTION_MATRIX);
 float left=eye_depth(uv-vec2(step_uv.x,0.),INV_PROJECTION_MATRIX);
 float right=eye_depth(uv+vec2(step_uv.x,0.),INV_PROJECTION_MATRIX);
 float top=eye_depth(uv-vec2(0.,step_uv.y),INV_PROJECTION_MATRIX);
 float bottom=eye_depth(uv+vec2(0.,step_uv.y),INV_PROJECTION_MATRIX);
 // Difference of opposing gradients rejects flat receding planes.
 float jump=max(abs((left-d)+(right-d)),abs((top-d)+(bottom-d)));
 float crease=smoothstep(.0011,.010,jump/d);
 float outside=step(d,min(min(left,right),min(top,bottom))+.0001*d);
 float loaded=crease*mix(.64,1.,outside);
 float burnish=smoothstep(.001,.028,(min(right,d*2.)-left+bottom-top)/d);
 float haze=smoothstep(64.,205.,d);
 float occluder=min(min(left,right),min(top,bottom));
 float sky=step(450.,occluder);
 float k=clamp(loaded*strength*(1.-.66*haze)*(1.-sky),0.,.95);
 vec3 ink=vec3(.041,.039,.043);
 vec3 edge=mix(ink,vec3(.80,.67,.52),.13*burnish);
 ALBEDO=mix(c,edge,k);
}
