shader_type canvas_item;
uniform sampler2D plate : hint_screen_texture, filter_linear, repeat_disable;
float value(vec2 p){return dot(texture(plate,p).rgb,vec3(.26,.62,.12));}
void fragment(){
 vec2 p=SCREEN_UV, t=SCREEN_PIXEL_SIZE;
 float l=value(p);
 float edge=length(vec2(value(p+vec2(t.x,0))-value(p-vec2(t.x,0)),value(p+vec2(0,t.y))-value(p-vec2(0,t.y))));
 vec2 xy=FRAGCOORD.xy;
 float grain=fract(52.982*fract(dot(xy,vec2(.06711,.00584))))-.5;
 float strokes=smoothstep(.39,.49,abs(fract((xy.x+.68*xy.y+2.*l)/4.)-.5));
 float crossline=smoothstep(.38,.49,abs(fract((xy.x-.72*xy.y)/5.)-.5));
 float tone=smoothstep(.045,.88,l);
 tone-=.24*strokes*(1.-smoothstep(.35,.73,l))+.18*crossline*(1.-smoothstep(.12,.39,l));
 tone-=.62*smoothstep(.04,.38,edge);
 tone-=.32*dot(p-.5,p-.5);
 vec3 color=mix(vec3(.046,.073,.09),vec3(.99,.91,.74),clamp(tone,0.,1.));
 COLOR=vec4(color+.042*grain,1.);
}
