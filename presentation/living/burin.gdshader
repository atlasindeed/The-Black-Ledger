// Cut on the surface of the mesh, then let Godot light the altered normal.
// The supply of ink falls away as a stroke narrows below a pixel.
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec3 original : source_color;
uniform bool textured = false;
uniform sampler2D swatch : source_color, filter_linear_mipmap_anisotropic;
uniform int stock = 0;
uniform int finish = 0;
uniform float distance_scale = 1.0;
uniform vec3 key_to_light;
uniform float at_night = 0.0;
varying vec3 world_p;
varying vec3 world_n;
varying vec3 local_p;
varying vec3 local_n;

void vertex() {
 world_p = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz;
 world_n = normalize(MODEL_NORMAL_MATRIX * NORMAL);
 local_p = VERTEX;
 local_n = NORMAL;
}

float seed(vec2 p) {
 vec3 q = fract(p.xyx*vec3(.1031,.11369,.13787));
 q += dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float grain(vec2 p) {
 vec2 k=floor(p), a=fract(p);
 a=a*a*(3.-2.*a);
 return mix(mix(seed(k),seed(k+vec2(1.,0.)),a.x),
            mix(seed(k+vec2(0.,1.)),seed(k+1.),a.x),a.y);
}
// Round-ended cuts. The per-row offsets have no frame or camera input.
float gouge(float x,float y,float width,float fullness) {
 float filter_y=max(fwidth(y),.004);
 float filter_x=max(fwidth(x),.004);
 float row=floor(y);
 float j=seed(vec2(row,4.7));
 float s=x+j;
 float h=seed(vec2(row,floor(s)));
 float end=abs(fract(s)-.5)*2.;
 float taper=1.-smoothstep(.05,1.,end);
 float pressure=mix(taper,1.,fullness)*(.67+.54*h);
 float offset=fract(y)-.5+.24*(j-.5)+.11*(h-.5)*taper;
 float w=width*pressure;
 float a=clamp(filter_y*.56,.007,.32);
 float stroke=1.-smoothstep(w-a,w+a,abs(offset));
 return stroke*smoothstep(.0,.035,w)*(1.-smoothstep(.29,.64,filter_y))*(1.-smoothstep(.15,.52,filter_x));
}
float joinery(vec2 uv,float weight) {
 vec2 a=max(fwidth(uv),vec2(.001));
 float row=floor(uv.y);
 vec2 p=vec2(uv.x+.5*mod(row,2.),uv.y);
 vec2 d=abs(fract(p+.5)-.5);
 vec2 w=vec2(.025,.045)*weight;
 vec2 line=(1.-smoothstep(w-a*.6,w+a*.6,d))*(1.-smoothstep(vec2(.25),vec2(.6),a));
 return max(line.x,line.y);
}
void fragment() {
 vec3 pigment=original;
 if(textured) pigment*=texture(swatch,UV).rgb;
 // The weighted cast uses both painted COLOR_0 and a skin texture. The
 // portraits without a texture have a white base and all colour in the mesh.
 if(stock==9) pigment*=COLOR.rgb;
 vec3 n=normalize(world_n);
 vec3 absn=abs(normalize(local_n));
 vec3 pos=local_p;
 vec2 q = absn.y>.66 ? pos.xz : (absn.x>absn.z ? pos.zy : pos.xy);
 // Scale the coarser plate cuts for the miniature overview, never for zoom.
 q/=distance_scale;
 float diffuse=clamp(dot(n,key_to_light)*.55+.47,.0,1.);
 float value=clamp(dot(pigment,vec3(.29,.60,.11)),.0,1.);
 float dark=clamp(1.02-.57*diffuse-.58*value,.0,1.);
 float streak=grain(q*.68);
 float mottled=grain(q*2.3+vec2(3.8,1.7));
 float drift=streak-.5;
 float erosion=mix(.22,1.,smoothstep(.16,.79,mottled+dark*.28));
 float cuts=0.;
 float incise=.006;
 float bumps=0.;
 float wave=0.;
 float tone=value;
 float physical=.59;
 float rough=.45;
 float patina=.10;
 // Slate, water, textiles, wood and flesh use separate stroke families.
 if(stock==1) { // broad, horizontal water
  q=world_p.xz/distance_scale;
  wave=.065*sin(q.x*1.35+q.y*.54)+.057*sin(q.x*3.21+q.y*.36)+.055*drift;
  float curl=(q.y+wave);
  cuts=gouge(q.x*.46,curl*3.8,.115,.1)*(.54+.38*mottled);
  cuts+=gouge(q.x*.24+.22,curl*1.67,.10,.05)*.4;
  // Flow across the light path, broken up by slower banks of ripples.
  bumps=wave*.34+.025*sin(curl*8.1+drift*3.)+.014*sin(curl*12.3+q.x*.7);
  tone=.22+.36*streak;
  physical=.69;
  rough=.445;
  patina=.38;
 } else if(stock==2) { // paving
  cuts=joinery(q*vec2(1.45,2.85),1.)*erosion*.43;
  cuts+=gouge(q.x*1.45,q.y*5.8+q.x*.16+drift,.064,.0)*.36;
  tone=.51+.17*(value-.4);
  physical=.4;
  rough=.68;
 } else if(stock==3 || stock==5) { // grass and foliage
  float t=stock==5?1.:0.;
  cuts=gouge(q.x*2.7,q.y*5.7+drift*1.7,.11,.15)*erosion;
  cuts+=gouge(q.y*3.2,q.x*6.2+q.y*1.6+mottled,.085,.0)*(.26+t*.55);
  tone=mix(.47,.28,t)+.15*drift;
  patina=.65;
  physical=.22;
  rough=mix(.87,.63,t);
 } else if(stock==4) { // ink, lettering and deep mullions
  tone=.03;
  cuts=.52;
  physical=.13;
 } else if(stock==7) { // slate in courses
  float course=q.y+.035*drift;
  cuts=.63*joinery(vec2(q.x*1.73,course*2.55),1.35);
  cuts+=gouge(q.y*.71,q.x*5.8+q.y*1.65+drift,.045+.105*dark,.7)*.7;
  tone=.28+.20*value;
  patina=.52;
  rough=.54;
 } else if(stock==8) { // wool
  // Cuts run down the drape and open up only where the light falls away,
  // so lit cloth stays quiet instead of reading as ribbed knit.
  float shade=smoothstep(.30,.82,1.-diffuse);
  float fold=pos.x*58.+pos.z*37.+1.7*sin(pos.y*8.5+pos.x*6.)+drift*1.6;
  cuts=gouge(pos.y*6.,fold,.045+.125*shade,.35)*(.07+.82*shade);
  cuts+=gouge(q.x*3.2,pos.y*36.-pos.x*24.+drift*2.,.055,.28)*.38*smoothstep(.74,1.,shade);
  physical=.26;
  incise=.0014;
  patina=.15;
  tone=.05+value*.83;
  rough=.65;
 } else if(stock==9) { // skin, model the shadow side, leave the light clean
  float arc=q.y*105.+q.x*58.+1.1*sin(q.x*19.)+drift*.4;
  cuts=gouge(q.x*9.,arc,.06,.08)*smoothstep(.48,.86,1.-diffuse)*.34;
  physical=.12;
  incise=.00052;
  tone=.31+value*.50;
  rough=.72;
  patina=.0;
 } else if(stock==10) { // wood grain
  vec2 s=vec2(q.y,q.x);
  cuts=gouge(s.x*.81,s.y*11.+drift*2.3+sin(s.x*3.)*.30,.049,.04)*(.14+.34*erosion);
  rough=.56;
  tone=.14+.58*value;
  physical=.37;
 } else if(stock==11) { // glass
  cuts=gouge(q.y*.96,(q.x+q.y*.36)*5.,.055,.45)*.35;
  tone=.125+.16*value;
  physical=.67;
  patina=.61;
  rough=.39;
 } else if(stock==12) { // cast metal
  cuts=gouge(q.x*.87,q.y*9.+drift,.048,.15)*.23;
  physical=.82;
  rough=.35;
  tone=.08+value*.67;
 } else if(stock==13) { // hair
  cuts=gouge(q.y*3.1,q.x*42.+1.9*sin(q.y*25.),.14,.65)*.8;
  tone=.035+value*.60;
  incise=.001;
  physical=.23;
 } else if(stock==14) { // matt crust, shallow knifed curves
  cuts=gouge(q.x*9.,q.y*27.+q.x*8.+sin(q.x*25.)*.52,.085,.14)*.48;
  tone=.38+value*.28+drift*.13;
  incise=.0018;
  physical=.14;
  rough=.82;
 } else if(stock==15) { // cut stone around the actual lot
  cuts=joinery(q*vec2(.85,1.4),.65)*.3*erosion;
  cuts+=gouge(q.x*1.3,q.y*4.6+drift,.095,.08)*.28;
  tone=.48+.09*drift;
  rough=.82;
  physical=.24;
 } else {
  // Staggered masonry courses on a lit facade, upright cuts in shadow.
  float face=q.y+drift*.027;
  if(stock==6) cuts=.46*joinery(vec2(q.x*2.2,face*5.65),1.15)*erosion;
  float field=smoothstep(.29,.91,dark+drift*.55);
  cuts+=gouge(q.y*.59,q.x*4.1+q.y*.34+drift*.52,.046+dark*.121,.39)*field*.68;
  cuts+=gouge(q.x*.71,face*5.45-q.x*.14,.038+.072*dark,.17)*(.08+.49*field)*erosion;
  tone=.22+.71*value;
  physical=.46;
 }
 float rim=1.-clamp(abs(dot(NORMAL,VIEW)),.0,1.);
 float dry=grain(q*vec2(17.,28.))-.5;
 float grain_mask=1.-smoothstep(.17,.7,length(fwidth(q*24.)));
 cuts=clamp(cuts+.20*pow(rim,4.),0.,1.);
 vec3 copper=mix(vec3(.115,.066,.04),vec3(.91,.695,.48),tone);
 vec3 steel=mix(vec3(.10,.113,.124),vec3(.795,.811,.762),tone);
 vec3 print_tone=mix(vec3(.06,.065,.076),vec3(.959,.885,.717),tone);
 vec3 body=mix(mix(copper,print_tone,.36),steel,.16);
 if(finish==1)body=copper;
 if(finish==2)body=steel;
 body=mix(body,steel*vec3(.85,1.01,1.03),patina*(.64+streak*.65));
 body*=1.+drift*.12+(mottled-.5)*.055+dry*grain_mask*.09;
 if(stock==8 || stock==9 || stock==13)body=mix(body,pigment,stock==9?.56:.27);
 vec3 ink=vec3(.032,.035,.042);
 float loaded=clamp(cuts*(finish==0?1.21:.94),0.,.98);
 ALBEDO=mix(body,ink,loaded);
 ROUGHNESS=mix(clamp(rough+(mottled-.5)*.08,.28,.8),.88,loaded);
 METALLIC=mix(physical+(finish==0?0.:.10),.08,loaded);
 SPECULAR=.35;
 // Recessed surface gradient in view space, after the skinning transform.
 float height=distance_scale*(bumps-cuts*incise+dry*grain_mask*incise*.09);
 vec3 dx=dFdx(VERTEX), dy=dFdy(VERTEX);
 vec3 gx=cross(dy,NORMAL), gy=cross(NORMAL,dx);
 float det=dot(dx,gx);
 if(abs(det)>1.e-10) {
  NORMAL=normalize(abs(det)*NORMAL-sign(det)*(dFdx(height)*gx+dFdy(height)*gy));
 }
}
