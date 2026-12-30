export const QUAD_VERT = `
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.,1.); }`;

const COMMON = `
uniform sampler2D uStrokes, uNoise;
uniform vec3 uSkyTop,uSkyMid,uSkyLow,uCloudLit,uCloudShade,uHills,uSun,uGlint,uDeep,uNear,uInk;
uniform vec2 uSunPos; uniform float uTime,uMist,uDark,uAspect,uCover,uFog,uPhase,uFlash;
vec4 noise(vec2 p){ return texture(uNoise,p); }
// Which stroke covers uv? Returns its id and relief; mid is exactly the same for all its pixels.
vec2 strokeAt(vec2 uv, out vec2 mid){
  vec2 cell = floor(uv*1024.);
  vec4 k = texelFetch(uStrokes, ivec2(cell-1024.*floor(cell/1024.)), 0);
  mid = (cell+k.rg)/1024.;
  return k.ba;
}
`;

/** Sky and distant hills. uv.y 0 at the horizon, 1 at the top of the screen. */
export const SKY_FRAG = COMMON + `
in vec2 vUv; out vec4 o;
uniform float uDrift;
vec3 sky(vec2 p){
  float y = p.y;
  vec3 c = mix(uSkyLow,uSkyMid,smoothstep(0.02,0.42,y));
  c = mix(c,uSkyTop,smoothstep(0.3,1.0,y));
  vec2 d = vec2((p.x-uSunPos.x)*uAspect, p.y-uSunPos.y);
  float glow = exp(-dot(d,d)*7.0);
  c = mix(c,uSun,glow*0.55*(1.-uDark*0.55)*(1.-0.8*uCover)*(0.15+0.85*uPhase));
  // Long flat clouds, thinner as they near the horizon.
  vec2 q = vec2(p.x*uAspect*0.34+uDrift, y*1.15+0.13);
  vec2 e = vec2(uDrift*0.55,uDrift*0.22);       // the finer layer slides past, so shapes slowly change
  float n = noise(q).r*0.6 + noise(q*vec2(2.1,2.7)+0.37+e).g*0.4;
  float cover = smoothstep(0.5-0.3*uCover,0.68-0.2*uCover,n+0.06*sin(y*9.0))*(1.-0.6*uFog);
  float lit = smoothstep(0.42,0.75, noise(q+vec2(0.0,-0.035)).r*0.6+noise(q*vec2(2.1,2.7)+vec2(0.37,0.31)+e).g*0.4 );
  vec3 cloud = mix(uCloudLit,uCloudShade,lit);
  cloud = mix(cloud,uSun,glow*0.5);
  c = mix(c,cloud,cover*0.8*smoothstep(0.03,0.22,y));
  // Lightning, a long way off and inside the cloud. No bolt, no crack.
  if(uFlash>0.001){ vec2 f = vec2((p.x-0.3-0.5*fract(floor(uFlash)*0.37))*uAspect*0.8,p.y-0.3); c += vec3(0.62,0.66,0.6)*fract(uFlash)*exp(-dot(f,f)*6.)*(0.35+0.65*cover); }
  return c;
}
void main(){
  // Two sizes of stroke: broad washes, then smaller touches on top.
  vec2 px = vec2(vUv.x*uAspect,vUv.y);
  // The strokes ride along with the clouds they belong to.
  float ride = uDrift/0.34;
  vec2 o1 = vec2(0.13+ride*0.62,0.13), o2 = vec2(0.6+ride*1.25,0.6);
  vec2 s1 = px*vec2(0.62,0.95)+o1, s2 = px*vec2(1.25,1.9)+o2;
  vec2 ca, cb;
  vec4 a = vec4(0.,0.,strokeAt(s1,ca)), b = vec4(0.,0.,strokeAt(s2,cb));
  ca = (ca-o1)/vec2(0.62,0.95); cb = (cb-o2)/vec2(1.25,1.9);
  vec3 c = sky(vec2(ca.x/uAspect,ca.y)) + (a.b-0.5)*0.035;
  vec3 c2 = sky(vec2(cb.x/uAspect,cb.y)) + (b.b-0.5)*0.05;
  c = mix(c,c2,step(0.42,b.b));
  float relief = mix(a.a,b.a,step(0.42,b.b));
  // The disc keeps its own round shape, with a brushed rim and a veil of cloud.
  vec2 dd = vec2((vUv.x-uSunPos.x)*uAspect, vUv.y-uSunPos.y);
  float rim = length(dd)+(b.a-0.5)*0.006+(a.b-0.5)*0.004;
  float veil = smoothstep(0.52,0.7,noise(vec2(ca.x*0.34+uDrift,ca.y*1.15+0.13)).r);
  float disc = smoothstep(0.066,0.059,rim)*smoothstep(-0.1,0.05,uSunPos.y)*(1.-0.6*veil)*(1.-0.94*smoothstep(0.35,0.75,uCover));
  // Half a moon is lit from the left. No moon is still there, as a place with no stars in it.
  float lit = uPhase>0.98 ? 1. : smoothstep(-0.004,0.004,(0.13*uPhase-0.065)-dd.x*0.96-dd.y*0.28);
  float ring = smoothstep(0.012,0.,abs(rim-0.060))*(1.-uPhase)*0.16;
  c = mix(c,uSkyTop*0.8,disc*(1.-lit)*0.75);
  c = mix(c,uSun*(0.96+0.06*noise(dd*2.3+0.5).g),max(disc*lit,ring*(1.-uCover)));
  c *= 0.965+0.07*relief;
  // Stars: a few small dabs, each breathing in its own time, hidden by cloud.
  if(uDark>0.6){
    vec2 g = px*vec2(9.,11.), id = floor(g);
    vec4 h = noise((id*7.13+3.7)/256.*3.1), h2 = noise((id.yx*5.31+9.2)/256.*2.3);
    vec2 at = id+0.25+0.5*vec2(fract(h.r*17.),fract(h.g*23.));
    float on = step(0.62,fract(h2.b*31.)), size = 0.035+0.05*fract(h2.r*41.);
    float tw = 0.55+0.45*sin(uTime*(0.5+1.3*fract(h2.g*13.))+h.b*40.);
    float star = smoothstep(size,size*0.35,length((g-at)*vec2(1.,0.82)))*on*tw;
    float hid = smoothstep(0.46,0.6,noise(vec2(px.x*0.34+uDrift,vUv.y*1.15+0.13)).r);
    c = mix(c,uSun,star*(1.-hid)*(1.-uCover)*(1.25-0.6*uPhase)*smoothstep(0.6,0.95,uDark)*smoothstep(0.3,0.55,vUv.y)*0.85);
  }
  // Land stays put: its strokes do not ride with the sky.
  strokeAt(px*vec2(0.62,0.95)+0.13,ca); ca = (ca-0.13)/vec2(0.62,0.95);
  vec2 hb = strokeAt(px*vec2(1.25,1.9)+0.6,cb); relief = b.a = hb.y;
  // Two ranks of hills, lost in haze.
  float hx = ca.x*0.55;
  float h1 = 0.10+0.16*noise(vec2(hx*0.5+0.2,0.31)).b, h2 = 0.05+0.13*noise(vec2(hx*0.8+0.7,0.77)).a;
  float e = (b.a-0.5)*0.010;
  float k1 = smoothstep(h1+0.004,h1-0.004,vUv.y+e), k2 = smoothstep(h2+0.004,h2-0.004,vUv.y+e);
  vec3 far = mix(uHills,uSkyLow,0.55), mid = mix(uHills,uSkyLow,0.22);
  c = mix(c,far*(0.96+0.08*relief),k1);
  c = mix(c,mid*(0.95+0.1*relief),k2);
  c = mix(c,uSkyLow,uMist*0.75*smoothstep(0.16,0.0,vUv.y+(noise(vec2(px.x*0.4+uDrift*2.,0.2)).r-0.5)*0.12));
  // Fog takes the far shore first.
  c = mix(c,uSkyLow,uFog*(0.45+0.5*smoothstep(0.7,0.05,vUv.y+(noise(px*vec2(0.3,0.5)+uDrift*3.).r-0.5)*0.5)));
  o = vec4(c,1.);
}`;

/**
 * The lake. vUv.y is 0 at the bottom of the screen and 1 at the horizon.
 * Every stroke asks "what would the water look like at my middle?" and paints
 * itself that one colour, so the surface moves like a painting being repainted.
 */
export const WATER_FRAG = COMMON + `
in vec2 vUv; out vec4 o;
uniform sampler2D uFar;
uniform float uCalm,uFarRatio,uWindow,uChop;
uniform vec4 uRings[8];   // x, s, age, strength
uniform vec4 uShadow;     // x, s, length, darkness
uniform vec2 uShadowDir;
uniform vec4 uLamp;       // rgb, strength
uniform vec4 uBeacon;     // x, s, radius, strength: a light under the water
uniform vec4 uCloud;      // x, s, radius, strength: something stirring the bottom
const float A = 0.17;
float vOf(float s){ return log(1.+s/A)*0.62; }
float sOf(float v){ return A*(exp(v/0.62)-1.); }

// x: screen widths from centre. s: 0 horizon, 1 bottom.
vec3 lake(float x, float s, float id, out float spark){
  float t = uTime;
  float ss = max(s,0.004);
  vec2 w = vec2(x*uAspect/(ss+0.10), 0.42/(ss+0.06));   // rough world position
  float amp = mix(uChop,0.10,uCalm);
  vec4 n1 = noise(w*vec2(0.055,0.10)+vec2(t*0.010,t*0.017));
  vec4 n2 = noise(w*vec2(0.13,0.21)+vec2(-t*0.016,t*0.011)+0.4);
  float wave = (n1.r-0.5)*1.2+(n2.g-0.5)*0.8;
  float slope = ((n1.g-0.5)*1.1+(n2.b-0.5)*0.9)*amp;
  float ring = 0.;
  for(int i=0;i<8;i++){
    vec4 r = uRings[i]; if(r.w<=0.001) continue;
    vec2 d = vec2((x-r.x)*uAspect/(0.45+0.75*r.y), (s-r.y)*2.7/(0.3+r.y));
    float q = length(d), rad = r.z*0.10+0.004, wd = 0.011+r.z*0.012;
    float env = r.w*exp(-r.z*0.9);
    ring += env*(exp(-pow((q-rad)/wd,2.))-0.6*exp(-pow((q-rad*0.62)/wd,2.)));
  }
  slope += ring*0.8;
  // What the surface mirrors.
  float stretch = 1.0+0.25*slope;
  vec2 m = vec2(x+0.5+slope*(0.018+0.09*s), s*uFarRatio*stretch+slope*(0.015+0.16*s));
  m.y = m.y>0.985 ? 1.97-m.y : m.y;
  vec3 refl = texture(uFar,vec2(m.x,clamp(m.y,0.004,0.985))).rgb;
  // What lies under it. Close to the dock you can see in; past the shelf you cannot.
  float shelf = smoothstep(0.26,0.62,s+(n1.b-0.5)*0.12);
  vec3 body = mix(uDeep,uNear,shelf*0.85);
  body *= 0.86+0.28*n1.a;
  float weeds = smoothstep(0.62,0.8,noise(vec2(x*0.9,s*0.6)+0.2).a)*shelf;
  body = mix(body,uDeep*0.75,weeds*0.55);
  if(uShadow.w>0.001){
    vec2 d = vec2((x-uShadow.x)*uAspect,(s-uShadow.y)*1.9);
    d = vec2(dot(d,uShadowDir),dot(d,vec2(-uShadowDir.y,uShadowDir.x)));
    d.y += 0.10*uShadow.z*sin(d.x/uShadow.z*3.0-t*2.2)*smoothstep(-0.2,1.,-d.x/uShadow.z);
    float along = d.x/uShadow.z;
    float girth = uShadow.z*0.21*(1.-0.45*smoothstep(0.1,-1.,along))+0.004;
    float f = smoothstep(1.15,0.55,length(vec2(along,d.y/girth)));
    body = mix(body,uInk*0.55,f*uShadow.w);
    refl = mix(refl,uInk,f*uShadow.w*0.4);
  }
  float fres = mix(0.93,0.46,smoothstep(0.0,0.75,s))-wave*0.16*amp;
  fres = clamp(fres-slope*0.35,0.12,0.97);
  vec3 c = mix(body,refl,fres);
  // Crests catch the sky; troughs go dark.
  float crest = wave*amp+slope*0.35+(id-0.5)*0.34*amp;
  c = mix(c,mix(refl,uGlint,0.45),smoothstep(0.42,0.62,crest)*0.5*(0.35+0.65*s));
  c = mix(c,uDeep*0.7,smoothstep(-0.34,-0.6,crest)*0.45);
  c = mix(c,uGlint,clamp(ring,0.,1.)*0.55); c = mix(c,uDeep*0.6,clamp(-ring,0.,1.)*0.6);
  // The road of light under the sun or moon.
  float road = exp(-pow((x+0.5-uSunPos.x-slope*0.05)/(0.035+0.12*s),2.));
  spark = road*smoothstep(0.30,0.55,crest+id*0.42-0.05)*smoothstep(-0.35,0.05,uSunPos.y)*(1.-0.93*uCover)*uPhase;
  c = mix(c,uSun,spark*(0.85-0.35*s));
  // One lit window, in the water only.
  float wx = exp(-pow((x-uWindow+slope*0.02)/0.006,2.))*smoothstep(0.004,0.02,s)*smoothstep(0.085,0.03,s);
  c = mix(c,vec3(1.,0.80,0.42),wx*uDark*0.75);
  float lamp = exp(-(pow((x+0.29+slope*0.05)/0.15,2.)+pow((s-0.80)/0.24,2.)));
  c += uLamp.rgb*uLamp.a*lamp*(0.16+0.5*smoothstep(0.1,0.5,crest));
  if(uBeacon.w>0.001){
    vec2 d = vec2((x-uBeacon.x+slope*0.03)*uAspect,(s-uBeacon.y)*1.7)/uBeacon.z;
    c += vec3(1.,0.82,0.45)*exp(-dot(d,d))*uBeacon.w*(0.7+0.5*wave);
  }
  if(uCloud.w>0.001){
    vec2 d = vec2((x-uCloud.x)*uAspect,(s-uCloud.y)*1.8)/uCloud.z;
    c = mix(c,mix(uDeep,uNear,0.6)*0.8,exp(-dot(d,d)*1.4)*uCloud.w);
  }
  // Haze where the lake meets the shore.
  c = mix(c,uSkyLow,min(1.,0.10+uMist*0.6)*smoothstep(0.10,0.0,s));
  c = mix(c,uSkyLow,uFog*0.95*smoothstep(0.42,0.02,s+(n1.b-0.5)*0.22));
  c += vec3(0.5,0.54,0.5)*fract(uFlash)*0.3*smoothstep(0.7,0.,s);
  return c;
}
void main(){
  float s = 1.-vUv.y, x = vUv.x-0.5;
  float v = vOf(s), u = x*uAspect/(s+A)*0.62;
  float drift = uTime*0.0035;
  vec2 k1 = vec2(0.42,1.5), k2 = vec2(0.86,3.1);
  vec2 o1 = vec2(drift,0.), o2 = vec2(-drift*1.7+0.31,0.17);
  vec2 ca, cb;
  vec4 a = vec4(0.,0.,strokeAt(vec2(u,v)*k1+o1,ca)), b = vec4(0.,0.,strokeAt(vec2(u,v)*k2+o2,cb));
  ca = (ca-o1)/k1; cb = (cb-o2)/k2;
  float sa = max(0.,sOf(ca.y)), sb = max(0.,sOf(cb.y));
  float top = step(0.38,b.b), glass = uCalm*uCalm*0.96, spark;
  // Only the stroke you can see gets worked out. As the lake goes quiet the
  // strokes melt together, until it is not a painting of water but a mirror.
  vec2 q = top>0.5 ? cb : ca;
  float sq = mix(max(0.,sOf(q.y)),s,glass), xq = mix(q.x*(max(0.,sOf(q.y))+A)/0.62/uAspect,x,glass);
  float relief = mix(a.a,b.a,top);
  vec3 c = lake(xq,sq,mix(mix(a.b,b.b,top),0.5,glass),spark);
  c *= 0.93+0.13*mix(relief,0.55,glass);
  o = vec4(c,1.);
}`;

export const BLIT_FRAG = `
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uDim; uniform vec3 uDimCol; uniform vec4 uView; uniform vec2 uSpan;
void main(){
  vec2 p = (vUv-0.5-uView.xy)/uView.z+0.5;
  vec2 q = vec2(p.x,(p.y-uSpan.x)/(uSpan.y-uSpan.x));
  if(q.y<0.||q.y>1.) discard;
  vec3 c = texture(uTex,vec2(clamp(p.x,0.001,0.999),q.y)).rgb;
  o = vec4(mix(c,uDimCol,uDim),1.);
}`;

/** Painted sprites on a bendable grid. */
export const SPRITE_VERT = `
in vec2 aPos; out vec2 vUv; out vec2 vScreen;
uniform vec4 uRect;      // centre x,y and size w,h in pixels
uniform vec2 uRes; uniform float uRot,uSwim,uSwimAmp,uSway,uFlip; uniform vec4 uView; uniform float uPar; uniform vec2 uPivot;
void main(){
  vec2 q = aPos*0.5;           // -0.5..0.5, y down
  vUv = vec2(uFlip>0.5 ? 0.5-q.x : q.x+0.5, q.y+0.5);
  float u = q.x+0.5;
  vec2 p = q*uRect.zw;
  p.y += sin(u*5.2-uSwim)*uSwimAmp*uRect.z*(0.12+u*u);
  float up = 0.5-q.y;
  p.x += uSway*uRect.w*up*up;
  p -= uPivot;
  p = vec2(p.x*cos(uRot)-p.y*sin(uRot), p.x*sin(uRot)+p.y*cos(uRot))+uPivot;
  p += uRect.xy;
  vec2 c = uRes*0.5;
  p = (p-c)*mix(1.,uView.z,uPar)+c+vec2(uView.x,-uView.y)*uRes*uPar;
  vScreen = p;
  gl_Position = vec4(p/uRes*2.-1.,0.,1.); gl_Position.y *= -1.;
}`;
export const SPRITE_FRAG = `
in vec2 vUv; in vec2 vScreen; out vec4 o;
uniform sampler2D uTex, uStrokes;
uniform vec3 uTint,uLampCol,uInkCol,uLow,uHigh; uniform vec4 uLampPos; // x,y,radius,strength
uniform float uAlpha,uMode,uPaint,uGlow,uPaintDir,uFogBase,uMut; uniform vec2 uStrokeScale;
void main(){
  vec2 uv = vUv;
  if(uMut>3.5&&uMut<4.5) uv.x = 0.02+0.98*min(uv.x,1.-uv.x)*0.98;   // two-headed: it only ever got as far as the middle
  vec4 t = texture(uTex,uv);
  if(t.a<0.004) discard;
  vec3 c = t.rgb/max(t.a,0.001);
  float lift = 0.;
  if(uMut>0.5){
    float v = dot(c,vec3(0.3,0.59,0.11)), warm = smoothstep(0.12,0.4,c.r-c.b)*smoothstep(0.2,0.5,c.r);
    if(uMut<1.5) c = mix(vec3(0.62,0.55,0.55),vec3(1.0,0.97,0.93),smoothstep(0.02,0.62,v))+vec3(0.05,-0.05,-0.03)*warm;
    else if(uMut<2.5) c = mix(mix(vec3(0.24,0.12,0.03),vec3(0.86,0.58,0.16),smoothstep(0.04,0.45,v)),vec3(1.,0.93,0.6),smoothstep(0.42,0.85,v));
    else if(uMut<3.5){ c = mix(vec3(0.02,0.13,0.15),vec3(0.62,1.,0.8),smoothstep(0.08,0.75,v)); lift = 0.85; }
    else if(uMut>4.5){
      vec4 k = texture(uStrokes,uv*uStrokeScale*2.3), k2 = texture(uStrokes,uv*uStrokeScale*0.9+0.3);
      c = mix(c*vec3(0.62,0.66,0.6),vec3(0.36,0.42,0.3),0.4);
      c = mix(c,vec3(0.78,0.78,0.66),step(0.8,k.b)*0.5); c = mix(c,vec3(0.25,0.36,0.22),step(0.72,k2.b)*0.55);
    }
  }
  if(uMode>0.5){            // value study: map dark-to-light onto the hour's colours
    float v = c.r;
    c = mix(uLow,uHigh,smoothstep(0.05,0.75,v));
    c = mix(c,uLampCol,uFogBase*smoothstep(0.35,1.0,vUv.y));
  } else {
    float d = length(vScreen-uLampPos.xy)/uLampPos.z;
    vec3 lit = uTint + uLampCol*uLampPos.w*exp(-d*d);
    c = mix(c*lit,c,max(uGlow,lift));
    if(uPaint<1.){          // silhouette first, then colour arrives a stroke at a time
      vec4 k = texture(uStrokes,vUv*uStrokeScale);
      float cx = vUv.x+k.r/1024./uStrokeScale.x;
      float order = mix(cx,1.-cx,uPaintDir)*0.62+k.b*0.38;
      float on = smoothstep(0.,0.05,uPaint*1.06-order);
      vec3 sil = uInkCol*(0.9+0.2*k.a);
      c = mix(sil,c,on);
    }
  }
  o = vec4(c*t.a,t.a)*uAlpha;
}`;

/** Lines, rod, spray, glows. */
export const BATCH_VERT = `
in vec2 aPos; in vec2 aUv; in vec4 aCol; out vec2 vUv; out vec4 vCol; uniform vec2 uRes; uniform vec4 uView; uniform float uPar;
void main(){ vUv=aUv; vCol=aCol; vec2 c=uRes*0.5; vec2 p=(aPos-c)*mix(1.,uView.z,uPar)+c+vec2(uView.x,-uView.y)*uRes*uPar; gl_Position=vec4(p/uRes*2.-1.,0.,1.); gl_Position.y*=-1.; }`;
export const BATCH_FRAG = `
in vec2 vUv; in vec4 vCol; out vec4 o; uniform sampler2D uTex;
void main(){
  float a;
  if(vUv.x<-1.5){ float d=length(vUv-vec2(-3.,0.)); a = exp(-d*d*4.)*(1.-smoothstep(0.8,1.,d)); }   // soft glow
  else if(vUv.x<0.){ a = smoothstep(0.,0.35,1.-abs(vUv.y)); }                                        // line, feathered edge
  else a = texture(uTex,vUv).a;
  o = vec4(vCol.rgb,1.)*vCol.a*a;
}`;
