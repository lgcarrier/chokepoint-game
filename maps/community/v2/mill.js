// Built-in finishes, generated for the bundled Three.js revision.
// The material table selects complete presets. Only finite numeric values are supplied by a scene.
export const parameterCount=154;
export const finishes=[
  ["MeshStandardMaterial",[0,1],[2,3,4,5,6],["uSlWet","uSlWetP","uSlMacro","uSlUv","uSlX"]],
  ["MeshStandardMaterial",[],[],[]],
  ["MeshStandardMaterial",[7,8],[9,10,11],[]],
  ["MeshStandardMaterial",[7,8],[9,12,11],[]],
  ["MeshStandardMaterial",[13,14],[15,16],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[17,18],[19,20],[]],
  ["MeshStandardMaterial",[21,22],[23,24,25,26,27,28,29],["millLimestoneScale","millLimestoneSheltered"]],
  ["MeshStandardMaterial",[30,31],[32,24,25,27,28,29],["millLimestoneScale","millLimestoneSheltered"]],
  ["MeshStandardMaterial",[7,8],[9,33,11],[]],
  ["MeshStandardMaterial",[34,35],[36,37,38,39],[]],
  ["MeshStandardMaterial",[34,35],[36,40,38,39],[]],
  ["MeshStandardMaterial",[7,8],[9,41,11],[]],
  ["MeshBasicMaterial",[],[],[]],
];
export const chunks=[
  [6,6,`
varying vec3 vSlPos;
#ifdef SL_TRIPLANAR
varying vec3 vSlONrm; varying vec3 vSlAx; varying vec3 vSlAy;
#endif

`],
  [34,34,`
#ifdef SL_TRIPLANAR
  vSlPos = position; vSlONrm = normal;
  vec3 slAx = vec3(1.0, 0.0, 0.0), slAy = vec3(0.0, 1.0, 0.0);
  #ifdef USE_SKINNING
    slAx = (skinMatrix * vec4(slAx, 0.0)).xyz; slAy = (skinMatrix * vec4(slAy, 0.0)).xyz;
  #endif
  #ifdef USE_INSTANCING
    slAx = mat3(instanceMatrix) * slAx; slAy = mat3(instanceMatrix) * slAy;
  #endif
  vSlAx = normalize(mat3(modelViewMatrix) * slAx); vSlAy = normalize(mat3(modelViewMatrix) * slAy);
#else
  vec4 slWP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    slWP = instanceMatrix * slWP;
  #endif
  vSlPos = (modelMatrix * slWP).xyz;
#endif

`],
  [54,54,`
uniform float uSlWet; uniform vec4 uSlWetP; uniform vec4 uSlMacro; uniform vec3 uSlUv; uniform vec2 uSlX;
varying vec3 vSlPos;
#ifdef SL_TRIPLANAR
varying vec3 vSlONrm; varying vec3 vSlAx; varying vec3 vSlAy;
vec3 slTw; vec2 slUx; vec2 slUy; vec2 slUz;
vec4 slTri(sampler2D t){ return texture2D(t, slUx) * slTw.x + texture2D(t, slUy) * slTw.y + texture2D(t, slUz) * slTw.z; }
#endif
vec4 slORM; vec2 slUv; float slWetK = 0.0; float slUp = 0.0; float slMac = 0.5; float slMac2 = 0.5; float slBead = 0.0;
float slH(vec3 p){ p = fract(p * @0@ + vec3(@1@, @2@, @3@)); p *= @4@; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float slN3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (@5@ - @6@ * f);
  return mix(mix(mix(slH(i), slH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(slH(i + vec3(0.0, 1.0, 0.0)), slH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(slH(i + vec3(0.0, 0.0, 1.0)), slH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(slH(i + vec3(0.0, 1.0, 1.0)), slH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}

`],
  [89,90,`	
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm); vec3 slW3 = pow(abs(slOn), vec3(@7@)); slTw = slW3 / (slW3.x + slW3.y + slW3.z);
    vec3 slQ = vSlPos * uSlUv.z; slUx = slQ.zy; slUy = slQ.xz; slUz = slQ.xy; }
  vec4 sampledDiffuseColor = slTri(map);
  slORM = slTri(roughnessMap);
#else
  slUv = vMapUv * uSlUv.xy;
  vec4 sampledDiffuseColor = texture2D(map, slUv);
  slORM = texture2D(roughnessMap, slUv);
#endif
#ifdef SL_FX
  {
    #ifdef FLAT_SHADED
      vec3 slVN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
    #else
      vec3 slVN = normalize(vNormal);
      #ifdef DOUBLE_SIDED
        slVN *= gl_FrontFacing ? 1.0 : -1.0;
      #endif
    #endif
    vec3 slWN = inverseTransformDirection(slVN, viewMatrix);
    vec3 slMp = vSlPos * uSlMacro.z;
    slMac = slN3(slMp); slMac2 = slN3(slMp * @8@ + @9@);
    float slM = slMac * 0.65 + slMac2 * 0.35 - 0.5;
    sampledDiffuseColor.rgb *= @10@ + uSlMacro.x * slM * @6@;
    float slGr = smoothstep(0.5, 0.85, slMac * 0.6 + slMac2 * 0.4 + (1.0 - slORM.r) * 0.3) * uSlMacro.w;
    sampledDiffuseColor.rgb *= 1.0 - slGr * 0.35;
    #if SL_TINT == 1
      sampledDiffuseColor.a *= 1.0 - slGr * 0.2;
    #endif
    // rain wetness: strongest on up-facing faces, streaky on verticals, none underneath
    slUp = smoothstep(0.15, 0.85, slWN.y);
    float slExpo = smoothstep(-0.4, -0.05, slWN.y);
    float slStreak = 0.0;
    #ifndef SL_TRIPLANAR
      float slSc = vSlPos.x + vSlPos.z;
      slStreak = slN3(vec3(slSc * @11@, vSlPos.y * @12@, slSc * @13@ + @5@)) * slN3(vec3(slSc * @14@, vSlPos.y * @15@, @16@));
      slStreak = smoothstep(0.12, 0.42, slStreak) * smoothstep(0.3, 0.7, slN3(vec3(slSc * 1.1, vSlPos.y * 0.25, 1.7)));
    #endif
    float slW = uSlWet * uSlX.x * slExpo;
    slWetK = slW * mix(uSlWetP.z * (0.55 + 0.9 * slStreak), 0.75 + 0.5 * slMac, slUp);
    #ifndef SL_TRIPLANAR
      { float slLow = smoothstep(0.5, 0.0, vSlPos.y) * (1.0 - slUp) * slExpo;        // damp, splashed band where things meet the ground
        slWetK += slW * slLow * 0.6;
        float slLg = 1.0 - slLow * min(uSlMacro.w, 0.5) * 0.45;
        sampledDiffuseColor.rgb *= slLg;
        #if SL_TINT == 1
          sampledDiffuseColor.a *= slLg;
        #endif
      }
    #endif
    slWetK = clamp(slWetK, 0.0, 1.0);
    float slBf = clamp(@10@ - length(fwidth(vSlPos)) * @17@, 0.0, @10@);
    if (uSlWetP.w > 0.0 && slBf > 0.0) {
      float slB = slN3(vSlPos * @18@) * @19@ + slN3(vSlPos * 410.0 + @20@) * @21@;
      slBead = smoothstep(0.6, 0.68, slB) * uSlWetP.w * slW * slBf * (0.4 + 0.6 * slUp + 0.5 * slStreak);
    }
  }
#endif
#if SL_TINT == 1
  diffuseColor.rgb = sampledDiffuseColor.rgb + diffuse * sampledDiffuseColor.a;
#elif SL_TINT == 2
  { float slL = clamp(dot(sampledDiffuseColor.rgb, vec3(0.3333)) / 0.19, 0.55, 1.35);
    diffuseColor.rgb = mix(sampledDiffuseColor.rgb, diffuse * slL, sampledDiffuseColor.a * 0.96); }
#elif SL_TINT == 3
  diffuseColor *= sampledDiffuseColor;
#else
  diffuseColor.rgb *= sampledDiffuseColor.rgb;
#endif
#ifdef SL_FX
  { float slLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb = mix(vec3(slLum), diffuseColor.rgb, @10@ + @22@ * slWetK * uSlWetP.x * @6@);
    diffuseColor.rgb *= 1.0 - uSlWetP.x * slWetK; }
#endif
#ifdef SL_ACUT
  // alpha-tested wire mesh that survives distance: wires stay ~1 px wide through the mips (lowered threshold),
  // then dissolve into a stable ~1/3-coverage dither veil once the diamonds themselves are sub-pixel.
  { vec2 slFw = fwidth(slUv) * 512.0; float slLod = log2(max(max(slFw.x, slFw.y), 1e-4));
    float slThC = @23@ * exp2(-clamp(slLod - @10@, 0.0, @24@));
    float slIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float slTh = mix(slThC, 0.05 + slIgn * 0.80, smoothstep(3.5, 5.5, slLod));
    diffuseColor.a = sampledDiffuseColor.a > slTh ? 1.0 : 0.0;
    // sub-pixel wires: the surviving fragments stand in for a much thinner wire, so dim them (no white sheets in the sun)
    diffuseColor.rgb *= mix(@10@, @25@, smoothstep(@26@, @27@, slLod)); }
#endif

`],
  [94,96,`	
float roughnessFactor = roughness * slORM.g;
#ifdef SL_FX
  roughnessFactor += uSlMacro.y * ((slMac2 - 0.5) * 1.4 + (slMac - 0.5) * 0.8);
  roughnessFactor = mix(roughnessFactor, roughnessFactor * uSlWetP.y, slWetK);
  roughnessFactor = mix(roughnessFactor, 0.05, slBead);
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) && !defined( SL_TRIPLANAR )
  { float slNl = length(texture2D(normalMap, slUv).xyz * 2.0 - 1.0);
    roughnessFactor = sqrt(roughnessFactor * roughnessFactor + clamp(1.0 - slNl, 0.0, 1.0) * 0.6); }
#endif
roughnessFactor = clamp(roughnessFactor, 0.045, 1.0);

	
float metalnessFactor = metalness * slORM.b;

`],
  [97,98,`	
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm);
    vec3 slTx = texture2D(normalMap, slUx).xyz * 2.0 - 1.0, slTy = texture2D(normalMap, slUy).xyz * 2.0 - 1.0, slTz = texture2D(normalMap, slUz).xyz * 2.0 - 1.0;
    slTx.xy *= normalScale; slTy.xy *= normalScale; slTz.xy *= normalScale;
    slTx = vec3(slTx.xy + slOn.zy, abs(slTx.z) * slOn.x); slTy = vec3(slTy.xy + slOn.xz, abs(slTy.z) * slOn.y); slTz = vec3(slTz.xy + slOn.xy, abs(slTz.z) * slOn.z);
    vec3 slNo = normalize(slTx.zyx * slTw.x + slTy.xzy * slTw.y + slTz.xyz * slTw.z);
    vec3 slA = normalize(vSlAx), slB = normalize(vSlAy); vec3 slC = cross(slA, slB);
    normal = normalize(slA * slNo.x + slB * slNo.y + slC * slNo.z);
    #ifdef DOUBLE_SIDED
      normal *= faceDirection;
    #endif
  }
#elif defined( USE_NORMALMAP_TANGENTSPACE )
  { vec3 mapN = texture2D(normalMap, slUv).xyz * 2.0 - 1.0;
    mapN.xy *= normalScale * (1.0 - 0.45 * slWetK * slUp);
    normal = normalize(tbn * mapN); }
#endif

`],
  [105,106,`	#ifdef USE_AOMAP
	float ambientOcclusion = ( slORM.r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif
`],
  [6,6,`varying vec3 cmWorld,cmNormal;

`],
  [30,30,`cmWorld=(modelMatrix*vec4(transformed,1.)).xyz;cmNormal=mat3(modelMatrix)*objectNormal;
`],
  [54,54,`varying vec3 cmWorld,cmNormal;

        float cmBox(vec2 p,vec2 c,vec2 halfSize){return length(max(abs(p-c)-halfSize,0.));}
      
`],
  [90,91,`	
          vec3 spill=vec3(0.);
          {vec3 p=cmWorld;
            if(abs(cmNormal.y)<.12) { 
    float drip=sin(dot(p.xz,abs(cmNormal.zx))*@28@+sin(p.y*@29@));
    diffuseColor.rgb*=.86+.075*drip;
    if(p.y>-@30@ && p.y<-@31@) diffuseColor.rgb*=vec3(@32@,@33@,@34@);
   }
          }
          #include <color_fragment>
`],
  [119,120,`	outgoingLight+=spill*diffuseColor.rgb;
#include <opaque_fragment>
`],
  [90,91,`	
          vec3 spill=vec3(0.);
          {vec3 p=cmWorld;
            if(abs(cmNormal.y)<.12) { 
    float lower=@35@-step(-@36@,p.y);
    float along=dot(p.xz,abs(cmNormal.zx));
    float runoff=sin(along*@37@+@38@*sin(p.y))+sin(along*@39@)+sin(along*@40@);
    diffuseColor.rgb*=.94+.028*runoff+.06*sin(.68*along+.51*p.y);
    float height=p.y+mix(@41@,@42@,lower);
    if(height>0. && height<@43@) {
      float cone=length(vec2(abs(fract((along-@44@)/@45@+@46@)-@46@)*@47@,(height-@48@)*@49@));
      spill+=(1.-smoothstep(.0,1.39,cone))*mix(vec3(.63,.39,.16),vec3(.12,.34,.49),lower);
    }
    float rise=p.y+mix(@41@,@42@,lower);
    if(lower>@46@ && p.y>=-@50@) rise=p.y+@51@;
    if(lower<@46@ && p.x>@52@ && p.z<@53@) rise=p.y+@54@;
    if(rise>=-.001 && rise<1.33) {
      vec3 band=mix(vec3(.29,.41,.47),vec3(.12,.44,.52),lower);
      if(rise>1.17 && rise<1.27) band=mix(vec3(1.52,.65,.1),vec3(.12,1.14,1.38),lower);
      diffuseColor.rgb*=mix(band,vec3(1.),smoothstep(1.29,1.32,rise));
      diffuseColor.rgb*=.59+.41*smoothstep(.0,.54+.07*runoff,rise);
    }
   }
          }
          #include <color_fragment>
`],
  [0,0,`varying vec3 vSurfaceWorld;
`],
  [34,34,` vSurfaceWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
`],
  [0,1,`varying vec3 vSurfaceWorld;
      uniform sampler2D uSurfaceField;
      uniform vec3 uDepositTint;
      uniform vec4 uFinish;
    #define STANDARD
`],
  [101,102,`	
{
  vec2 metres = vSurfaceWorld.xz + vSurfaceWorld.y * vec2(.63,.81);
  vec4 deposit = texture2D(uSurfaceField, metres * .043);
  vec4 detail = texture2D(uSurfaceField, metres * .62 + vec2(.31,.57));
  float chalk = deposit.b - .5 + .32 * (detail.b - .5);
  float damp = smoothstep(.53,.91,deposit.a + (detail.a - .5) * .38);
  diffuseColor.rgb *= 1.0 + uFinish.x * chalk;
  // Centre the tint near the mean covered area to preserve scene exposure.
  float exposed = smoothstep(.08,.30,roughnessFactor);
  diffuseColor.rgb *= mix(vec3(1.0), uDepositTint, (damp - .22) * uFinish.y * exposed);
  roughnessFactor = clamp(roughnessFactor + uFinish.z * exposed * (.22 + chalk - damp), .045, 1.0);
  // Surface gradient of the oblique projection, with its normal component removed.
  vec2 slope = detail.rg * @6@ - @10@;
  vec3 delta = mat3(viewMatrix) * vec3(slope.x, dot(slope,vec2(.63,.81)), slope.y);
  normal = normalize(normal + (delta - normal * dot(delta,normal)) * uFinish.w * exposed);
}
#include <lights_physical_fragment>
`],
  [6,6,`varying vec3 vmillYardGround;
`],
  [30,30,`vmillYardGround=(modelMatrix*vec4(transformed,1.)).xyz;
`],
  [54,54,`        varying vec3 vmillYardGround;
        float millYardHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float millYardNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(millYardHash(i),millYardHash(i+vec2(1.,0.)),f.x),mix(millYardHash(i+vec2(0.,1.)),millYardHash(i+vec2(1.)),f.x),f.y);}
      
`],
  [91,91,`        {float millDust=millYardNoise(vmillYardGround.xz*.12);float millWear=millYardNoise(vmillYardGround.xz*vec2(.19,.43));
        diffuseColor.rgb*=mix(vec3(.88,.91,.90),vec3(1.12,1.10,1.04),millDust)*(.89+.21*millWear);
        vec2 yard=vmillYardGround.xz;
        float grit=millYardNoise(yard*@55@)*@56@+millYardNoise(yard*@28@)*@57@;
        if(yard.x>@58@ && yard.x<@59@ && yard.y>@60@ && yard.y<@61@){
          vec2 lane=abs(yard-vec2(@62@,@63@));
          float stripe=1.-smoothstep(.045,.078,abs(lane.x-1.71));
          float edge=@35@-smoothstep(@64@,@65@,abs(lane.y-@66@));
          float paint=max(stripe,edge*step(lane.x,@67@)*step(@68@,fract(yard.x*@69@)));
          float track=abs(abs(yard.x-@62@+sin(yard.y*@70@)*@71@)-@72@);
          diffuseColor.rgb*=1.-(1.-smoothstep(.1,.24,track))*(.16+.22*grit);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.48,.092),paint*smoothstep(.21,.65,grit));
          vec2 offset=max(abs(yard-vec2(@73@,@74@))-@75@,0.);
          diffuseColor.rgb*=.45+.55*smoothstep(.0,.42,length(offset));
        }
        if(abs(yard.x)>@76@){
          float edge=abs(abs(yard.x-(yard.x<0.?-@77@:@78@))-@79@);
          diffuseColor.rgb*=.84+.28*grit;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.52,.12),(1.-smoothstep(.05,.08,edge))*smoothstep(.2,.7,grit));
        }}
      
`],
  [6,6,`varying vec3 vmillPassWorld; varying vec3 vmillPassNormal;

    varying vec3 vmillLimestonePosition;
    varying vec3 vmillLimestoneNormal;
  
`],
  [30,30,`vmillPassWorld=(modelMatrix*vec4(transformed,1.)).xyz; vmillPassNormal=normalize(mat3(modelMatrix)*objectNormal);
          vmillLimestonePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vmillLimestoneNormal = mat3(modelMatrix) * objectNormal;
`],
  [54,54,`        varying vec3 vmillPassWorld; varying vec3 vmillPassNormal;
        float czmillPassHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float czmillPassNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(@80@-@81@*f);
          return mix(mix(czmillPassHash(i),czmillPassHash(i+vec2(1.,0.)),f.x),
                     mix(czmillPassHash(i+vec2(0.,1.)),czmillPassHash(i+vec2(1.)),f.x),f.y);}
        vec3 czmillPassBump(vec3 p,vec3 n,vec2 dh,float face){
          vec3 dx=dFdx(p),dy=dFdy(p),a=cross(dy,n),b=cross(n,dx);
          float det=dot(dx,a)*face;if(abs(det)<1.e-12)return n;
          return normalize(abs(det)*n-sign(det)*(dh.x*a+dh.y*b));
        }
      
          
    varying vec3 vmillLimestonePosition;
    varying vec3 vmillLimestoneNormal;
  
          uniform float millLimestoneScale;
          uniform float millLimestoneSheltered;

          vec3 limestoneWeights(vec3 n) {
            vec3 weight = pow(abs(normalize(n)), vec3(@82@));
            return weight / max(dot(weight, vec3(1.)), .0001);
          }

          vec4 limestoneSample(sampler2D tex, vec3 position, vec3 weight) {
            // Slow horizontal warp breaks six-metre repetitions without bending
            // the beds enough to interrupt their flow across adjacent faces.
            vec3 p = position * millLimestoneScale;
            p += sin(position.zxy * vec3(@83@,@84@,@85@) + vec3(@86@,@87@,@88@)) * vec3(@89@,@90@,@91@);
            return texture2D(tex, p.zy + vec2(.31,.19)) * weight.x
              + texture2D(tex, p.xz + vec2(.47,.69)) * weight.y
              + texture2D(tex, p.xy + vec2(.73,.19)) * weight.z;
          }
        
`],
  [75,76,`
#ifdef USE_BUMPMAP
uniform sampler2D bumpMap;
uniform float bumpScale;
vec2 dHdxy_fwd() {
  vec2 uvDx=dFdx(vBumpMapUv), uvDy=dFdy(vBumpMapUv);
  float center=bumpScale*texture2D(bumpMap,vBumpMapUv).r;
  return vec2(bumpScale*texture2D(bumpMap,vBumpMapUv+uvDx).r-center,
              bumpScale*texture2D(bumpMap,vBumpMapUv+uvDy).r-center);
}
#endif
vec3 shelteredMetricBumpNormal(vec3 position,vec3 normal,vec2 dh,float faceDirection) {
  vec3 positionDx=dFdx(position), positionDy=dFdy(position);
  vec3 acrossX=cross(positionDy,normal), acrossY=cross(normal,positionDx);
  float determinant=dot(positionDx,acrossX)*faceDirection;
  if(abs(determinant)<1.e-12)return normal;
  vec3 gradient=sign(determinant)*(dh.x*acrossX+dh.y*acrossY);
  return normalize(abs(determinant)*normal-gradient);
}
#ifdef USE_BUMPMAP
vec3 perturbNormalArb(vec3 position,vec3 normal,vec2 dh,float faceDirection) {
  return shelteredMetricBumpNormal(position,normal,dh,faceDirection);
}
#endif

`],
  [89,90,`	
          vec3 limestoneWeight = limestoneWeights(vmillLimestoneNormal);
          vec4 limestoneOrm = limestoneSample(roughnessMap, vmillLimestonePosition, limestoneWeight);
          diffuseColor *= limestoneSample(map, vmillLimestonePosition, limestoneWeight);
          float limestoneWeathering = sin(dot(vmillLimestonePosition, vec3(.16,.19,.12)))
            * sin(dot(vmillLimestonePosition, vec3(-.07,.13,.21)));
          diffuseColor.rgb *= 1. + limestoneWeathering * .16;
        
`],
  [91,91,`float czmillRelief=0.; float czmillRough=0.; {

          // Keep the sheltered triplanar bed and metric normal response; soften
          // large-scale repetition with low-contrast mineral color variation.
          vec2 p=vmillPassWorld.xz*.20+vec2(vmillPassWorld.y*.16);
          float cloud=czmillPassNoise(p);
          vec3 wp=vmillPassWorld;
          float h=wp.y+(wp.x>@92@&&wp.z<@93@?@54@:@41@);
          float fissure=czmillPassNoise(wp.xz*.42+wp.y*.09);
          float layer=wp.y*.89+cloud*.53+fissure*.31;
          float vein=smoothstep(.36,.49,abs(fract(layer)-.5));
          float runoff=czmillPassNoise(wp.xz*1.5+wp.y*.031);
          diffuseColor.rgb*=mix(vec3(.69,.65,.60),vec3(1.05,1.02,.94),cloud);
          diffuseColor.rgb*=1.-vein*(.1+.26*runoff)-.17*fissure;
          if(h>=0.)diffuseColor.rgb*=.54+.46*smoothstep(.0,.95+runoff,h);
        
}
`],
  [94,95,`	
          float roughnessFactor = clamp(limestoneOrm.g + .045 * limestoneWeathering - .07 * millLimestoneSheltered, .60, .97);
        
`],
  [97,98,`	
          vec3 limestonePosition = vmillLimestonePosition;
          float bedHeight = limestoneSample(bumpMap, limestonePosition, limestoneWeight).r;
          vec2 bedGradient = vec2(
            limestoneSample(bumpMap, limestonePosition + dFdx(limestonePosition), limestoneWeight).r - bedHeight,
            limestoneSample(bumpMap, limestonePosition + dFdy(limestonePosition), limestoneWeight).r - bedHeight
          ) * bumpScale;
          normal = shelteredMetricBumpNormal(-vViewPosition, normal, bedGradient, faceDirection);
        
`],
  [105,106,`	
          float ambientOcclusion = mix(1., limestoneOrm.r, aoMapIntensity);
          reflectedLight.indirectDiffuse *= ambientOcclusion;
          #if defined(USE_ENVMAP) && defined(STANDARD)
            float dotNV = saturate(dot(geometryNormal, geometryViewDir));
            reflectedLight.indirectSpecular *= computeSpecularOcclusion(dotNV, ambientOcclusion, material.roughness);
          #endif
        
`],
  [6,6,`
    varying vec3 vmillLimestonePosition;
    varying vec3 vmillLimestoneNormal;
  
`],
  [30,30,`          vmillLimestonePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vmillLimestoneNormal = mat3(modelMatrix) * objectNormal;
`],
  [54,54,`          
    varying vec3 vmillLimestonePosition;
    varying vec3 vmillLimestoneNormal;
  
          uniform float millLimestoneScale;
          uniform float millLimestoneSheltered;

          vec3 limestoneWeights(vec3 n) {
            vec3 weight = pow(abs(normalize(n)), vec3(@82@));
            return weight / max(dot(weight, vec3(1.)), .0001);
          }

          vec4 limestoneSample(sampler2D tex, vec3 position, vec3 weight) {
            // Slow horizontal warp breaks six-metre repetitions without bending
            // the beds enough to interrupt their flow across adjacent faces.
            vec3 p = position * millLimestoneScale;
            p += sin(position.zxy * vec3(@83@,@84@,@85@) + vec3(@86@,@87@,@88@)) * vec3(@89@,@90@,@91@);
            return texture2D(tex, p.zy + vec2(.31,.19)) * weight.x
              + texture2D(tex, p.xz + vec2(.47,.69)) * weight.y
              + texture2D(tex, p.xy + vec2(.73,.19)) * weight.z;
          }
        
`],
  [90,91,`	
          vec3 spill=vec3(0.);
          {vec3 p=cmWorld;
            if(cmNormal.y>.8) { 
    float lower=@35@-step(-@94@,p.y);
    vec2 center=mix(vec2(@95@,@96@),vec2(@97@,@98@),lower);
    vec2 halfSpan=mix(vec2(@99@,@100@),vec2(@101@),lower);
    vec2 delta=abs(p.xz-center)-halfSpan;
    float edgeDistance=max(delta.x,delta.y);
    float grade=abs(p.y-mix(-@41@,-@42@,lower));
    float abrasion=smoothstep(.17,.34,diffuseColor.r)*.76+.23;
    if(grade<.02 && edgeDistance<.08) {
      float rim=1.-smoothstep(.055,.074,abs(edgeDistance));
      float bar=step(@46@,fract((p.x+p.z)*@81@))*step(-@102@,edgeDistance)*step(edgeDistance,-@103@);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.98,.35,.036),vec3(.035,.70,.81),lower),abrasion*max(rim,bar*.84));
    }
    float aisle=min(abs(abs(p.x-@51@)-@104@),abs(abs(p.z-@105@)-@106@));
    if(p.x>@107@ && p.x<@108@ && p.z>@107@ && p.z<@109@ && grade<@110@)
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.73,.48),abrasion*(1.-smoothstep(.03,.05,aisle)));
    float pool=@35@-smoothstep(.0,@82@,length(vec2((p.x-@111@)*@112@,abs(p.z-@105@)-@113@)));
    if(p.z>@114@ && p.z<@115@ && grade<@110@)
      spill+=pool*mix(vec3(.58,.46,.29),vec3(.22,.42,.49),lower);
    // The timber loads are fixed brushwork. Bound their occlusion to the same
    // storey, well away from the ramps, stepped booth and sliding thresholds.
    if(grade<@110@ && p.x>@67@ && p.x<@108@ && p.z>@67@ && p.z<@109@) {
      float contact=@116@;
      if(lower<.5) {
        contact=cmBox(p.xz,vec2(@117@,@118@),vec2(@119@,@120@));
        contact=min(contact,cmBox(p.xz,vec2(@121@,@122@),vec2(@123@)));
        contact=min(contact,cmBox(p.xz,vec2(@124@,@125@),vec2(@123@)));
        contact=min(contact,cmBox(p.xz,vec2(@126@,@127@),vec2(@120@)));
        contact=min(contact,cmBox(p.xz,vec2(@128@,@129@),vec2(@123@)));
        // Diffuse skylight through the four glazed bays and their mullions.
        vec2 pane=vec2(abs(p.x-@130@)-@131@,abs(p.z-@132@)-@113@);
        float skylightMask=@35@-smoothstep(-@133@,@134@,max(abs(pane.x)-@135@,abs(pane.y)-@136@));
        vec2 bars=abs(fract(pane/vec2(1.08,1.15)+vec2(.0,.5))-.5);
        spill+=skylightMask*(.38+.77*smoothstep(.01,.15,min(bars.x,bars.y)))*vec3(1.2,1.11,.84);
      } else {
        contact=cmBox(p.xz,vec2(@128@,@137@),vec2(@75@));
        diffuseColor.rgb*=@35@-@56@*smoothstep(@138@,@139@,abs(p.x-@51@));
      }
      float tire=abs(abs(p.x-@140@-@141@*sin(@142@*p.z))-@143@);
      float tracks=(@35@-smoothstep(@144@,@145@,tire))*(@146@+@147@*sin(p.z*@148@));
      diffuseColor.rgb*=(1.-.19*tracks)*(.38+.38*smoothstep(.0,.25,contact)+.24*smoothstep(.0,.84,contact));
    }
    diffuseColor.rgb*=.84+.13*sin(.9*p.x+.5*sin(p.z))*sin(.63*p.z);
   }
          }
          #include <color_fragment>
`],
  [6,6,`varying vec3 vmillPassWorld; varying vec3 vmillPassNormal;
`],
  [30,30,`vmillPassWorld=(modelMatrix*vec4(transformed,1.)).xyz; vmillPassNormal=normalize(mat3(modelMatrix)*objectNormal);
`],
  [54,54,`        varying vec3 vmillPassWorld; varying vec3 vmillPassNormal;
        float czmillPassHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float czmillPassNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(@80@-@81@*f);
          return mix(mix(czmillPassHash(i),czmillPassHash(i+vec2(1.,0.)),f.x),
                     mix(czmillPassHash(i+vec2(0.,1.)),czmillPassHash(i+vec2(1.)),f.x),f.y);}
        vec3 czmillPassBump(vec3 p,vec3 n,vec2 dh,float face){
          vec3 dx=dFdx(p),dy=dFdy(p),a=cross(dy,n),b=cross(n,dx);
          float det=dot(dx,a)*face;if(abs(det)<1.e-12)return n;
          return normalize(abs(det)*n-sign(det)*(dh.x*a+dh.y*b));
        }
      
`],
  [91,91,`float czmillRelief=0.; float czmillRough=0.; {

          // Gentle outdoor oxidation and vertical wash on the existing sheet,
          // leaving the donor corrugations, panel seams and fasteners intact.
          vec3 n=abs(normalize(vmillPassNormal));
          float along=dot(vmillPassWorld.xz,normalize(n.zx+vec2(.001)));
          vec2 p=vec2(along,vmillPassWorld.y);
          float cloud=czmillPassNoise(p*vec2(.24,.18));
          float drip=smoothstep(.60,.82,czmillPassNoise(p*vec2(1.1,.12))*.65+cloud*.35);
          diffuseColor.rgb*=mix(.94,1.06,cloud)*mix(1.,.90,drip*(1.-n.y)*.52);
          czmillRelief=(cloud-.5)*.001; czmillRough=drip;
        
}
`],
  [95,95,`roughnessFactor=clamp(roughnessFactor+(czmillRough-.5)*.065,.48,1.);
`],
  [98,98,`normal=czmillPassBump(-vViewPosition,normal,vec2(dFdx(czmillRelief),dFdy(czmillRelief)),faceDirection);
`],
  [91,91,`float czmillRelief=0.; float czmillRough=0.; {

          // Broad aggregate, skid-polish and dust are independent of UV seams.
          vec2 p=vmillPassWorld.xz;
          float cloud=czmillPassNoise(p*.19),grit=czmillPassNoise(p*1.8);
          float worn=smoothstep(.49,.78,czmillPassNoise(p*vec2(.28,.75))*.7+grit*.3);
          diffuseColor.rgb*=mix(.92,1.06,cloud)*mix(1.,.91,worn*.48);
          czmillRelief=(grit-.5)*.004; czmillRough=worn;
        
}
`],
  [90,91,`	
          vec3 spill=vec3(0.);
          {vec3 p=cmWorld;
            if(abs(cmNormal.y)<.12) { 
    vec2 q=vec2(p.x,p.y);
    float grille=step(@142@,fract(q.y*@149@)) * step(@90@,fract(q.x*@150@));
    diffuseColor.rgb=mix(vec3(@151@,@152@,@153@),diffuseColor.rgb*@28@,grille);
   }
          }
          #include <color_fragment>
`],
];
