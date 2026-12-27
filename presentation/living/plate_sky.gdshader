// Sparse etched banks reflected in the metal. Empty sky gets no engraving.
shader_type sky;
uniform vec3 horizon : source_color;
uniform vec3 zenith : source_color;
uniform vec3 vapour : source_color;
uniform vec3 azimuth;
uniform float low_sun;
uniform float moonlight;
float h(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1099,.1127,.1053));
 p+=dot(p,p.yzx+19.91);
 return fract((p.x+p.y)*p.z);
}
float noise(vec2 uv) {
 vec2 a=floor(uv), b=fract(uv);
 b=b*b*(3.-2.*b);
 return mix(mix(h(a),h(a+vec2(1,0)),b.x),mix(h(a+vec2(0,1)),h(a+1.),b.x),b.y);
}
void sky(){
 vec3 ray=normalize(EYEDIR);
 float alt=ray.y;
 // Directional projection avoids a cut where azimuth wraps around.
 vec2 p=ray.xz*vec2(4.3,5.1)+alt*vec2(11.,47.);
 float w=noise(p*.65);
 float f=.62*noise(p+vec2(2.,w))+.25*noise(p*2.32)+.13*noise(p*4.6);
 float coverage=smoothstep(.001,.024,alt)*(1.-smoothstep(.53,.83,alt));
 float mass=smoothstep(.38,.69,f)*coverage;
 float phase=alt*183.+w*1.8+f*.6;
 float hair=1.-smoothstep(.035,.24,abs(fract(phase)-.5));
 float taper=smoothstep(.04,.31,w)*(1.-smoothstep(.77,.96,w));
 float contour=(1.-smoothstep(.002,.036,abs(f-.465)))*coverage;
 vec3 color=mix(horizon,zenith,smoothstep(-.07,.43,alt));
 float silver=pow(max(0.,dot(ray,azimuth)),9.);
 float gleam=pow(max(0.,dot(ray,azimuth)),38.);
 color += (silver*.69+gleam*.5)*low_sun*vec3(.48,.205,.072);
 color=mix(color,vapour,mass*.58);
 color*=1.-taper*(mass*hair*.255+contour*.25);
 float moon=1.-smoothstep(.040,.042,length(ray-azimuth));
 color+=moonlight*(moon*vec3(.67,.70,.63)+.12*silver)*(.98-.53*mass);
 COLOR=color;
}
