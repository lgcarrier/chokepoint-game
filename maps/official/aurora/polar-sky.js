import { Mn, Ng, Ug, en, skySource } from '../../../engine/world.js';
import { basiliqueConfigure } from '../../shared/basilique-environment.js';

// Match time stays fixed, while curtains, clouds and weather keep moving.
// Evaluate this same sky in the environment probe and the regular camera.
export function configure() {
  const climate = basiliqueConfigure({
    authoredHour:0, snowfall:true, seasons:['coastal-rain','heat-wave'],
    layer:id=>({'tropical-storm':'rainstorm','tropical-rainstorm':'rainstorm',summer:'heat-wave'})[id] ?? id,
    sun(key,sky,layer) {
      const heat = layer==='heat-wave';
      key.dir.set(-.35,.68,.64).normalize();
      key.color.setHex(heat ? 0xffdf9c : 0xfff2db);
      key.intensity = heat ? 4.75 : 3.69;
      sky.zenith.setHex(heat ? 0x78a9d0 : 0x508bd6);
      sky.horizon.setHex(heat ? 0xffddb0 : 0xe1f2ff);
      sky.horizonAway.setHex(heat ? 0xffdda9 : 0xacc9de);
      sky.fog.setHex(heat ? 0xe7c098 : 0xabccde);
    },
  });
  if (climate.weather==='coastal-wind') climate.weather='clear';
  const {body,hour,weather}=climate;
  const moon=body==='moon', storm=weather==='rainstorm'||weather==='snowstorm';
  const marine=weather==='coastal-rain',heat=weather==='heat-wave';
  if (hour===null) Mn.dir.set(-.35,.68,.64).normalize();
  else {
    // Low polar meridian for explicit hours, preserving the shared bearings.
    Mn.dir.y*=.50;
    Mn.dir.normalize();
  }
  if (moon) {
    Mn.color.setHex(heat ? 0xcabed8 : 0x88ceb8);
    Mn.intensity=storm?.27:marine?.38:.66;
    en.zenith.setHex(0x08122b);
    en.horizon.setHex(0x2b5163);
    en.horizonAway.setHex(0x1e3e58);
    en.fog.setHex(0x18283b);
    if (storm||marine) {
      en.zenith.setHex(0x22314a);
      en.horizon.setHex(0x526580);
      en.horizonAway.setHex(0x394d64);
      en.fog.setHex(0x354962);
    } else if (heat) {
      en.horizon.setHex(0xbc7961);
      en.horizonAway.setHex(0x714957);
      en.fog.setHex(0x734759);
    }
  } else if (marine) {
    Mn.intensity*=.63;
    en.zenith.lerp(en.fog,.28);
    en.horizon.lerp(en.fog,.5);
  }
  const strength=moon&&!storm ? (marine?.27:heat?.56:1) : 0;
  climate.aurora=strength;
  const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  skySource.fragment=`// CHOKEPOINT_SKY — Aurora
    precision highp float;
    varying vec3 vDir;
    uniform float uEnv,uTime,uBasiliqueSheet;
    ${Ug}
    ${Ng}
    // Parallel rays converge toward the magnetic pole. Each band folds at
    // its own spatial frequency and drifts more slowly than the low clouds.
    vec3 curtain(vec3 d,float base,float seed,float t) {
      vec2 bearing=normalize(d.xz+vec2(.07,-.17)*d.y+.0001);
      vec2 at=bearing*vec2(3.1,3.4)+seed;
      float bend=n2(at+vec2(t*.033,.9));
      float drape=n2(at*2.23+.84*bend+vec2(0.,t*.041));
      // The near fold doubles back on itself around the low emerald hem.
      // The high, fainter sheet stays blue with a diffuse violet corona.
      float pleat=sin(8.2*at.x+4.38*at.y+7.1*drape+t*.29);
      float edge=base+.31*(bend-.5)+.14*(drape-.5)+.021*sin(6.*at.y+6.*bend+t*.15)+.012*pleat;
      float above=d.y-edge;
      vec2 ray=bearing*vec2(134.,153.)+drape*4.+pleat*.62+vec2(-t*.44,t*.07);
      float filaments=.7*n2(ray)+.3*n2(ray*2.13);
      float column=n2(at*3.7+vec2(filaments*.4,t*.08));
      float energy=.04+.96*smoothstep(.13,.77,.44*column+.56*drape);
      float depth=.061+.14*column+.054*filaments;
      float ribbon=smoothstep(-.025,.017,above)*exp(-max(0.,above)/depth*1.67);
      float echo=above+.026+.064*pleat+.025*column;
      float hem=exp(-abs(above-.01)*51.)+.59*exp(-abs(echo)*74.);
      float veil=exp(-abs(above)*8.);
      float fringe=smoothstep(.044,.273,above+.04*(1.-column));
      vec3 color=mix(vec3(.075,.89,.34),vec3(.034,.61,.56),smoothstep(.36,.87,bend));
      color=mix(color,vec3(.19,.39,.9),smoothstep(.38,.47,base));
      color=mix(color,vec3(.67,.16,1.),fringe);
      return color*energy*(ribbon*(.27+1.18*filaments*filaments)+.24*hem+.18*veil);
    }
    float stars(vec3 d) {
      vec2 p=d.xz*174./(1.+d.y);
      vec3 cell=texture2D(tNoise,(floor(p)+.5)/256.).rgb;
      float r=length(fract(p)-(.24+.52*cell.xy));
      float width=max(.026,fwidth(p.x)+fwidth(p.y));
      float glow=exp(-r*r*48.)*.1;
      return smoothstep(.948,1.,cell.z)*(glow+1.-smoothstep(.022,.044+width*.39,r))*
        min(1.,.234/width);
    }
    void main(){
      vec3 d=normalize(vDir);
      float h=max(0.,d.y),alignment=max(0.,dot(d,uSunDir));
      vec3 horizon=mix(uHorAway,uHor,pow(skyToSun(d),2.7));
      vec3 sky=mix(horizon,uZen,pow(smoothstep(-.02,.90,h),.52));
      float t=${calm?'0.':'uTime'};
      ${strength>0?`
      if(d.y>.018) {
        vec3 aurora=.98*curtain(d,.313,5.73,t)+.38*curtain(d,.477,19.82,t);
        sky+=${strength.toFixed(3)}*smoothstep(.018,.19,h)*(aurora*(1.-smoothstep(.8,.99,h))
              +stars(d)*vec3(.92,.94,1.2)*(1.-uEnv));
      }`:''}
      vec2 drift=t*vec2(-.004,.0018)*${storm?'2.6':marine?'1.56':'1.'};
      vec2 p=2.2*d.xz/(.26+h)+vec2(9.6,13.1)+drift;
      float cloud=fbm3(p);
      float scud=fbm3(p*vec2(1.8,4.5)+drift+cloud*.79);
      float depth=.72*cloud+.28*scud;
      float veil=smoothstep(${storm?'.19,.54':marine?'.32,.62':moon?'.59,.79':'.52,.71'},depth)
                 *smoothstep(-.035,.18,d.y);
      float rim=clamp(.49+4.1*(cloud-n2(p+.16*uSunDir.xz)),0.,1.);
      vec3 vapor=mix(uZen*.57+horizon*.22,horizon*${storm?'.92':'1.27'},rim);
      sky=mix(sky,vapor,veil*${storm?'.99':moon?'.42':'.83'});
      float sheet=pow(max(0.,dot(d,normalize(vec3(.68,.42,-.59)))),3.);
      sky+=vec3(.48,.65,.88)*uBasiliqueSheet*veil*sheet;
      float disk=smoothstep(.99982,.99989,alignment);
      sky+=uSunCol*(1.-veil*.97)*(.054*pow(alignment,36.)+.13*pow(alignment,460.)
            +disk*(1.-uEnv)*${moon?'2.15':'8.'});
      sky=mix(sky,uHorAway*.65,smoothstep(.01,.55,-d.y));
      gl_FragColor=vec4(mix(sky,min(sky,vec3(4.)),uEnv),1.);
    }`;
  window.CZAuroraClimate=climate;
}
