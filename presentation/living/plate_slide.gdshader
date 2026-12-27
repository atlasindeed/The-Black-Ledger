// The last live viewport catches a narrow light as it leaves the next plate.
shader_type canvas_item;
render_mode unshaded;
uniform float travel : hint_range(0.0, 1.0);
void fragment() {
 float lift=smoothstep(0.,.24,travel);
 float slide=smoothstep(.10,1.,travel);
 vec2 p=UV-vec2(.5)+vec2(1.1*slide,.055*lift);
 float angle=lift*.027;
 p=mat2(vec2(cos(angle),sin(angle)),vec2(-sin(angle),cos(angle)))*p;
 p/=1.+.018*lift+.026*lift*p.x;
 p+=vec2(.5);
 vec2 margin=min(p,1.-p);
 float edge=min(margin.x,margin.y);
 float sheen=exp(-pow(abs(p.x+p.y*.19-travel*2.4+.12)*8.,2.));
 vec3 copper=vec3(1.,.78,.49);
 vec3 image=texture(TEXTURE,clamp(p,vec2(0.),vec2(1.))).rgb;
 image+=copper*sheen*.19*lift;
 image=mix(image,copper,lift*.64*(1.-smoothstep(.0008,.003,edge)));
 float mask=smoothstep(-.001,.001,edge);
 float shade=.52*smoothstep(-.045,0.,edge);
 COLOR=vec4(mix(vec3(.028,.017,.012),image,mask),mix(shade,1.,mask));
}
