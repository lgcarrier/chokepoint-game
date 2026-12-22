// Built-in finishes, generated for the bundled Three.js revision.
// The material table selects complete presets. Only finite numeric values are supplied by a scene.
export const parameterCount=18;
export const finishes=[
  ["MeshStandardMaterial",[0,1],[2,3,4,5],["strataField"]],
  ["MeshStandardMaterial",[6,0,7,8],[9,2,10,11,12,5],["strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[13,0,1,8],[14,2,15,11,12,5],["strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[13,16,17,8],[14,18,19,20,21,12,5,22],["authoredContactMap","authoredContactBounds","authoredContactHeightOrigin","strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[6,0,7,8],[9,2,23,11,12,5],["strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[13,0,1,8],[14,2,24,11,12,5],["strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[0,1],[2,25,11,5],["strataField"]],
  ["MeshStandardMaterial",[0,1],[2,25,26,5],["strataField"]],
  ["MeshStandardMaterial",[13,16,17,8],[14,18,19,25,27,12,5,22],["authoredContactMap","authoredContactBounds","authoredContactHeightOrigin","strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[13,0,1,8],[14,2,3,4,12,5],["strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[13,16,17,8],[14,18,19,25,21,12,5,22],["authoredContactMap","authoredContactBounds","authoredContactHeightOrigin","strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[0,1],[2,28,4,5],["strataField"]],
  ["MeshStandardMaterial",[6,16,29,8],[9,18,19,30,27,12,5,22],["authoredContactMap","authoredContactBounds","authoredContactHeightOrigin","strataField","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[0,1],[2,31,26,5],["strataField"]],
  ["MeshStandardMaterial",[],[],[]],
  ["MeshStandardMaterial",[32,33],[34,35,36,37,38],["uSlWet","uSlWetP","uSlMacro","uSlUv","uSlX"]],
  ["MeshBasicMaterial",[],[],[]],
  ["SpriteMaterial",[],[],[]],
  ["MeshStandardMaterial",[39,40],[41],["uLeafTime"]],
];
export const chunks=[
  [6,6,`varying vec3 strataPos;
attribute vec3 sandIrradiance;varying vec3 vsandIrradiance;
`],
  [30,30,`strataPos=(modelMatrix*vec4(transformed,1.)).xyz;
vsandIrradiance=sandIrradiance;
`],
  [54,54,`      varying vec3 strataPos;
      uniform sampler2D strataField;
      float strataHash(vec2 p) {
        vec3 a=fract(p.xyx*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z);
      }
      float strataNoise(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(strataHash(i),strataHash(i+vec2(1,0)),u.x),mix(strataHash(i+vec2(0,1)),strataHash(i+1.),u.x),u.y);
      }
varying vec3 vsandIrradiance;
`],
  [91,91,`        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
`],
  [95,95,`        
        
`],
  [105,105,`        vec3 strataPool=strataLight.rgb*1.45;
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-.65*metalnessFactor)*strataPool;
      
reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-metalnessFactor)*vsandIrradiance;
`],
  [0,0,`varying vec3 vCZSurfacePosition;
varying vec3 vSurfaceWorld;
`],
  [30,30,`vCZSurfacePosition=position;
strataPos=(modelMatrix*vec4(transformed,1.)).xyz;
vsandIrradiance=sandIrradiance;
`],
  [34,34,` vSurfaceWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
`],
  [0,1,`varying vec3 vCZSurfacePosition;
varying vec3 vSurfaceWorld;
      uniform sampler2D uSurfaceField;
      uniform vec3 uDepositTint;
      uniform vec4 uFinish;
    #define STANDARD
`],
  [91,91,`vec3 czP=vCZSurfacePosition*0.1700;
float czBroad=sin(czP.x+sin(czP.z*0.71))*sin(czP.y*0.57+czP.z*0.83);
float czDetail=sin(czP.x*2.3+czP.z*1.7)*sin(czP.y*1.9-czP.z*2.1);
diffuseColor.rgb*=1.0+0.0650*(czBroad*.7+czDetail*.3);
        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
        vec2 strataP=strataPos.xz+strataPos.y*vec2(.35,.73);
        float strataBroad=strataNoise(strataP*.32);
        float strataChip=strataNoise(strataP*5.7);
        float strataPatina=strataNoise(strataP*1.32)*.35+strataBroad*.42+strataChip*.23;
        diffuseColor.rgb*=.71+.55*strataPatina;
        
        
        
          float grit=strataNoise(strataPos.xz*43.);
          diffuseColor.rgb*=mix(.71,1.29,grit);
          float sand=smoothstep(.32,.73,strataPatina+.15*strataNoise(strataPos.xz*.11));
          diffuseColor.rgb*=mix(vec3(.73,.68,.6),vec3(1.42,1.21,.96),sand);
        
`],
  [95,95,`        roughnessFactor=clamp(roughnessFactor+.27*(strataPatina-.5),.24,1.);
        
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
  vec2 slope = detail.rg * 2.0 - 1.0;
  vec3 delta = mat3(viewMatrix) * vec3(slope.x, dot(slope,vec2(.63,.81)), slope.y);
  normal = normalize(normal + (delta - normal * dot(delta,normal)) * uFinish.w * exposed);
}
#include <lights_physical_fragment>
`],
  [0,0,`varying vec3 vSurfaceWorld;
`],
  [0,1,`varying vec3 vSurfaceWorld;
      uniform sampler2D uSurfaceField;
      uniform vec3 uDepositTint;
      uniform vec4 uFinish;
    #define STANDARD
`],
  [91,91,`        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
        vec2 strataP=strataPos.xz+strataPos.y*vec2(.35,.73);
        float strataBroad=strataNoise(strataP*.32);
        float strataChip=strataNoise(strataP*5.7);
        float strataPatina=strataNoise(strataP*1.32)*.35+strataBroad*.42+strataChip*.23;
        diffuseColor.rgb*=.71+.55*strataPatina;
        
        
        
          float grit=strataNoise(strataPos.xz*43.);
          diffuseColor.rgb*=mix(.71,1.29,grit);
          float sand=smoothstep(.32,.73,strataPatina+.15*strataNoise(strataPos.xz*.11));
          diffuseColor.rgb*=mix(vec3(.73,.68,.6),vec3(1.42,1.21,.96),sand);
        
`],
  [6,6,`varying vec3 strataPos;
varying vec3 vAuthoredContactPosition;varying float vAuthoredContactUp;
attribute vec3 sandIrradiance;varying vec3 vsandIrradiance;
`],
  [30,30,`strataPos=(modelMatrix*vec4(transformed,1.)).xyz;
vAuthoredContactPosition=(modelMatrix*vec4(transformed,1.)).xyz;vAuthoredContactUp=abs(normalize(mat3(modelMatrix)*normal).y);
vsandIrradiance=sandIrradiance;
`],
  [54,54,`      varying vec3 strataPos;
      uniform sampler2D strataField;
      float strataHash(vec2 p) {
        vec3 a=fract(p.xyx*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z);
      }
      float strataNoise(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(strataHash(i),strataHash(i+vec2(1,0)),u.x),mix(strataHash(i+vec2(0,1)),strataHash(i+1.),u.x),u.y);
      }
uniform sampler2D authoredContactMap;uniform vec4 authoredContactBounds;uniform float authoredContactHeightOrigin;varying vec3 vAuthoredContactPosition;varying float vAuthoredContactUp;
varying vec3 vsandIrradiance;
`],
  [90,90,`    vec2 acUv=(vAuthoredContactPosition.xz-authoredContactBounds.xy)*authoredContactBounds.zw;
    vec4 acSegment=texture2D(authoredContactMap,acUv);float acX=step(0.,acSegment.y);
    float acHeight=abs(acSegment.y)+authoredContactHeightOrigin-1.;
    float acAlong=mix(vAuthoredContactPosition.x,vAuthoredContactPosition.z,acX);
    float acNormal=mix(vAuthoredContactPosition.z,vAuthoredContactPosition.x,acX)-acSegment.x;
    float acDistance=length(vec2(acNormal,max(max(acSegment.z-acAlong,acAlong-acSegment.w),0.)));
    float acAbove=vAuthoredContactPosition.y-acHeight;
    float authoredContact=(1.-smoothstep(.025,.65,acDistance))*step(.5,abs(acSegment.y))*step(-.12,acAbove);
    authoredContact*=mix(1.-smoothstep(.06,.55,acAbove),1.-smoothstep(.035,.16,abs(acAbove)),step(.65,vAuthoredContactUp));
    diffuseColor.rgb*=1.-authoredContact*.12;
  
`],
  [91,91,`        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
        vec2 strataP=strataPos.xz+strataPos.y*vec2(.35,.73);
        float strataBroad=strataNoise(strataP*.32);
        float strataChip=strataNoise(strataP*5.7);
        float strataPatina=strataNoise(strataP*1.32)*.35+strataBroad*.42+strataChip*.23;
        diffuseColor.rgb*=.71+.55*strataPatina;
        
        
          float strataRun=strataNoise(vec2((strataPos.x+strataPos.z)*2.8,strataPos.y*.4));
          float strataStain=smoothstep(.32,.77,strataRun*.55+strataPatina*.45);
          diffuseColor.rgb*=mix(vec3(.84,.79,.71),vec3(1.11,1.10,1.08),strataStain);
        
        
`],
  [95,95,`        roughnessFactor=clamp(roughnessFactor+.27*(strataPatina-.5),.24,1.);
        
roughnessFactor=min(1.,roughnessFactor+authoredContact*.055);
`],
  [106,106,`reflectedLight.indirectDiffuse*=1.-authoredContact*.12;
`],
  [91,91,`vec3 czP=vCZSurfacePosition*0.1700;
float czBroad=sin(czP.x+sin(czP.z*0.71))*sin(czP.y*0.57+czP.z*0.83);
float czDetail=sin(czP.x*2.3+czP.z*1.7)*sin(czP.y*1.9-czP.z*2.1);
diffuseColor.rgb*=1.0+0.0650*(czBroad*.7+czDetail*.3);
        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
        vec2 strataP=strataPos.xz+strataPos.y*vec2(.35,.73);
        float strataBroad=strataNoise(strataP*.32);
        float strataChip=strataNoise(strataP*5.7);
        float strataPatina=strataNoise(strataP*1.32)*.35+strataBroad*.42+strataChip*.23;
        diffuseColor.rgb*=.71+.55*strataPatina;
        
          float bed=strataPos.y+.65*strataNoise(strataPos.xz*.19)+.18*strataPatina;
          float band=strataNoise(vec2((strataPos.x+strataPos.z)*.082,bed*.59));
          float split=strataNoise(vec2((strataPos.x+strataPos.z)*.47,bed*3.2));
          diffuseColor.rgb*=mix(vec3(.70,.61,.52),vec3(1.20,1.22,1.31),smoothstep(.18,.84,band*.76+split*.24));
          diffuseColor.rgb*=1.-.29*(1.-smoothstep(.0,1.8,abs(strataPos.y)))*step(-.2,strataPos.y);
        
        
        
`],
  [91,91,`        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
        vec2 strataP=strataPos.xz+strataPos.y*vec2(.35,.73);
        float strataBroad=strataNoise(strataP*.32);
        float strataChip=strataNoise(strataP*5.7);
        float strataPatina=strataNoise(strataP*1.32)*.35+strataBroad*.42+strataChip*.23;
        diffuseColor.rgb*=.71+.55*strataPatina;
        
          float bed=strataPos.y+.65*strataNoise(strataPos.xz*.19)+.18*strataPatina;
          float band=strataNoise(vec2((strataPos.x+strataPos.z)*.082,bed*.59));
          float split=strataNoise(vec2((strataPos.x+strataPos.z)*.47,bed*3.2));
          diffuseColor.rgb*=mix(vec3(.70,.61,.52),vec3(1.20,1.22,1.31),smoothstep(.18,.84,band*.76+split*.24));
          diffuseColor.rgb*=1.-.29*(1.-smoothstep(.0,1.8,abs(strataPos.y)))*step(-.2,strataPos.y);
        
        
        
`],
  [91,91,`        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
        vec2 strataP=strataPos.xz+strataPos.y*vec2(.35,.73);
        float strataBroad=strataNoise(strataP*.32);
        float strataChip=strataNoise(strataP*5.7);
        float strataPatina=strataNoise(strataP*1.32)*.35+strataBroad*.42+strataChip*.23;
        diffuseColor.rgb*=.71+.55*strataPatina;
        
        
        
`],
  [95,95,`        roughnessFactor=clamp(roughnessFactor+.27*(strataPatina-.5),.24,1.);
        roughnessFactor-=strataGarage*(@12@+@13@*strataBroad);
`],
  [95,95,`        roughnessFactor=clamp(roughnessFactor+.27*(strataPatina-.5),.24,1.);
        roughnessFactor-=strataGarage*(@12@+@13@*strataBroad);
roughnessFactor=min(1.,roughnessFactor+authoredContact*.055);
`],
  [91,91,`        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        if(strataPos.y< -@14@)diffuseColor.rgb=vec3(@15@,@16@,@17@);
        diffuseColor.rgb*=@8@-strataContact;
        
`],
  [30,30,`vCZSurfacePosition=position;
strataPos=(modelMatrix*vec4(transformed,1.)).xyz;
vAuthoredContactPosition=(modelMatrix*vec4(transformed,1.)).xyz;vAuthoredContactUp=abs(normalize(mat3(modelMatrix)*normal).y);
vsandIrradiance=sandIrradiance;
`],
  [91,91,`vec3 czP=vCZSurfacePosition*0.1700;
float czBroad=sin(czP.x+sin(czP.z*0.71))*sin(czP.y*0.57+czP.z*0.83);
float czDetail=sin(czP.x*2.3+czP.z*1.7)*sin(czP.y*1.9-czP.z*2.1);
diffuseColor.rgb*=1.0+0.0650*(czBroad*.7+czDetail*.3);
        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
        vec2 strataP=strataPos.xz+strataPos.y*vec2(.35,.73);
        float strataBroad=strataNoise(strataP*.32);
        float strataChip=strataNoise(strataP*5.7);
        float strataPatina=strataNoise(strataP*1.32)*.35+strataBroad*.42+strataChip*.23;
        diffuseColor.rgb*=.71+.55*strataPatina;
        
        
        
`],
  [91,91,`        vec2 strataUV=(strataPos.xz+vec2(@0@,@1@))/@2@;
        strataUV.y=@3@*(strataUV.y+step(strataPos.y,-@4@));
        vec4 strataLight=texture2D(strataField,strataUV);
        float strataGarage=step(@5@,strataPos.x)*step(@6@,strataPos.z)*step(strataPos.x,@7@);
        float strataContact=strataLight.a*(@8@-smoothstep(@9@,@10@,abs(strataPos.y+@11@)))*strataGarage;
        
          float strataStripe=fract((strataPos.x+strataPos.z)*1.32);
          float strataAA=min(.18,.004+fwidth(strataPos.x+strataPos.z)*.60);
          float strataPaint=1.-smoothstep(.14-strataAA,.14+strataAA,abs(strataStripe-.5));
          diffuseColor.rgb=mix(vec3(.105,.123,.129),vec3(.60,.35,.066),strataPaint)*(.79+.32*strataNoise(strataPos.xz*7.7));
        
        
        diffuseColor.rgb*=@8@-strataContact;
        
        vec2 strataP=strataPos.xz+strataPos.y*vec2(.35,.73);
        float strataBroad=strataNoise(strataP*.32);
        float strataChip=strataNoise(strataP*5.7);
        float strataPatina=strataNoise(strataP*1.32)*.35+strataBroad*.42+strataChip*.23;
        diffuseColor.rgb*=.71+.55*strataPatina;
        
        
        
`],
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
float slH(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float slN3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(slH(i), slH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(slH(i + vec3(0.0, 1.0, 0.0)), slH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(slH(i + vec3(0.0, 0.0, 1.0)), slH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(slH(i + vec3(0.0, 1.0, 1.0)), slH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}

`],
  [89,90,`	
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm); vec3 slW3 = pow(abs(slOn), vec3(6.0)); slTw = slW3 / (slW3.x + slW3.y + slW3.z);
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
    slMac = slN3(slMp); slMac2 = slN3(slMp * 3.7 + 11.3);
    float slM = slMac * 0.65 + slMac2 * 0.35 - 0.5;
    sampledDiffuseColor.rgb *= 1.0 + uSlMacro.x * slM * 2.0;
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
      slStreak = slN3(vec3(slSc * 9.0, vSlPos.y * 0.55, slSc * 0.7 + 3.0)) * slN3(vec3(slSc * 29.0, vSlPos.y * 1.1, 7.0));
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
    float slBf = clamp(1.0 - length(fwidth(vSlPos)) * 120.0, 0.0, 1.0);
    if (uSlWetP.w > 0.0 && slBf > 0.0) {
      float slB = slN3(vSlPos * 170.0) * 0.6 + slN3(vSlPos * 410.0 + 5.0) * 0.4;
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
    diffuseColor.rgb = mix(vec3(slLum), diffuseColor.rgb, 1.0 + 0.25 * slWetK * uSlWetP.x * 2.0);
    diffuseColor.rgb *= 1.0 - uSlWetP.x * slWetK; }
#endif
#ifdef SL_ACUT
  // alpha-tested wire mesh that survives distance: wires stay ~1 px wide through the mips (lowered threshold),
  // then dissolve into a stable ~1/3-coverage dither veil once the diamonds themselves are sub-pixel.
  { vec2 slFw = fwidth(slUv) * 512.0; float slLod = log2(max(max(slFw.x, slFw.y), 1e-4));
    float slThC = 0.5 * exp2(-clamp(slLod - 1.0, 0.0, 4.0));
    float slIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float slTh = mix(slThC, 0.05 + slIgn * 0.80, smoothstep(3.5, 5.5, slLod));
    diffuseColor.a = sampledDiffuseColor.a > slTh ? 1.0 : 0.0;
    // sub-pixel wires: the surviving fragments stand in for a much thinner wire, so dim them (no white sheets in the sun)
    diffuseColor.rgb *= mix(1.0, 0.45, smoothstep(1.5, 4.5, slLod)); }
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
  [0,0,`attribute float leafFlex; attribute vec3 leafBreeze; uniform float uLeafTime;
`],
  [29,30,`	
  #include <begin_vertex>
  vec3 leafRoot = (modelMatrix * instanceMatrix[3]).xyz;
  float phase = dot(leafRoot.xz, vec2(.46,.29));
  float gust = sin(uLeafTime * 1.86 + phase) + .38 * sin(uLeafTime * 3.14 + phase * 2.17 + leafRoot.z);
  transformed += leafBreeze * (leafFlex * gust);

`],
  [102,103,`	
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		// ZERO_LIGHT_GUARD_POINT
		if ( directLight.visible ) {
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		}
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		// ZERO_LIGHT_GUARD_SPOT
		if ( directLight.visible ) {
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		}
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		
    reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * .102
      * pow(max(0.0, dot(-directLight.direction,geometryViewDir)), 3.0)
      * (.32 + .68 * max(0.0, dot(-geometryNormal,directLight.direction)));
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif
`],
];
