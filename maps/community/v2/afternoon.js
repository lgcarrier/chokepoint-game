export const afternoon=`// CHOKEPOINT_SKY — original procedural mineral afternoon
    precision highp float;
    varying vec3 vDir;
    uniform float uTime,uEnv,uFlash;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    float itSkyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float itSkyNoise(vec2 p){
      vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(itSkyHash(a),itSkyHash(a+vec2(1,0)),f.x),mix(itSkyHash(a+vec2(0,1)),itSkyHash(a+vec2(1,1)),f.x),f.y);
    }
    float itSkyCloud(vec2 p){
      return itSkyNoise(p)*.54+itSkyNoise(p*2.03+7.2)*.27+itSkyNoise(p*4.11+19.3)*.13+itSkyNoise(p*8.27+41.7)*.06;
    }
    void main(){
      vec3 d=normalize(vDir),sun=normalize(uSunDir);
      float h=max(d.y,0.),mu=dot(d,sun),s=max(mu,0.);
      float azimuth=dot(normalize(d.xz+vec2(.00001)),normalize(sun.xz));
      float toward=pow(max(azimuth,0.),2.);
      vec3 horizon=mix(uHorAway,uHor,toward);
      // A broad horizon haze falls away to the blue upper atmosphere.
      vec3 radiance=mix(horizon,uZen,pow(smoothstep(0.,.92,h),.40));
      radiance+=uSunCol*(pow(s,10.)*.025+pow(s,85.)*.045+pow(s,850.)*.12);
      // Fixed world-space wisps remain stable during comparison captures.
      // Low-frequency warp avoids a regular cloud/noise grid on the horizon.
      vec2 plane=d.xz/max(.16,d.y)*1.85;
      float warp=itSkyNoise(plane*.38+vec2(8.4,2.1));
      vec2 warped=plane+vec2(warp-.5,(warp-.5)*.38);
      float shape=itSkyCloud(warped);
      float cloud=smoothstep(.57,.77,shape)*smoothstep(.04,.28,h)*.56;
      float body=itSkyNoise(warped*1.2+vec2(-2.7,4.1));
      vec3 cloudRadiance=mix(vec3(.37,.43,.49),vec3(.70,.73,.74),body);
      cloudRadiance+=uSunCol*pow(s,6.)*.10;
      radiance=mix(radiance,cloudRadiance,cloud);
      // Direct sunlight belongs to the directional light. The visible disk
      // is intentionally absent from the captured indirect illumination.
      float disk=smoothstep(.999953,.999972,mu);
      radiance+=uSunCol*disk*64.*(1.-uEnv);
      if(d.y<0.)radiance=mix(horizon,vec3(.18,.19,.15),smoothstep(0.,.6,-d.y));
      gl_FragColor=vec4(max(radiance,vec3(0.)),1.);
    }`;
