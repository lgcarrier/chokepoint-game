// Built-in finishes, generated for the bundled Three.js revision.
// The material table selects complete presets. Only finite numeric values are supplied by a scene.
export const parameterCount=57;
export const finishes=[
  ["MeshStandardMaterial",[0,1],[2,3],[]],
  ["MeshStandardMaterial",[4,5,1],[6,3,7],[]],
  ["MeshStandardMaterial",[8,0,9,1],[10,11,12,13],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap"]],
  ["MeshStandardMaterial",[0,1],[11,12],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap"]],
  ["MeshStandardMaterial",[8,4,14,1],[10,15,12,13,16],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap"]],
  ["MeshStandardMaterial",[4,5,1],[15,12,7],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap"]],
  ["MeshStandardMaterial",[17,0,9,18,1],[19,11,12,13,20],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,0,18,1],[22,11,12,20],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[17,4,14,18,1],[19,15,12,13,20,16],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,4,5,18,1],[22,15,12,20,7],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[17,0,9,18,1],[19,11,23,24,20],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,0,18,1],[22,11,23,20],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[17,4,14,18,1],[19,15,23,24,20,16],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,4,5,18,1],[22,15,23,20,7],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,0,18,1],[22,11,25,20],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,4,5,18,1],[22,15,25,20,7],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[0,1],[26,27],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uDustFacadePlaster"]],
  ["MeshStandardMaterial",[21,0,18,1],[22,2,3,20],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,4,5,18,1],[22,6,3,20,7],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[17,0,9,18,1],[19,11,28,29,20],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,0,18,1],[22,11,28,20],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[17,4,14,18,1],[19,15,28,29,20,16],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[21,4,5,18,1],[22,15,28,20,7],["uDustContactField","uDustFieldBounds","uDustFieldHeight","uDustSandMap","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[30,31],[32,33,34,35,36],["uSlWet","uSlWetP","uSlMacro","uSlUv","uSlX"]],
  ["MeshStandardMaterial",[],[],[]],
  ["MeshStandardMaterial",[37,38],[39],["uLeafTime"]],
  ["MeshBasicMaterial",[],[],[]],
  ["MeshStandardMaterial",[40,41],[42,43,44],[]],
];
export const chunks=[
  [6,6,`varying vec3 vDustWorld;
`],
  [38,38,`vDustWorld=(modelMatrix*vec4(transformed,1.0)).xyz;
`],
  [54,54,`        varying vec3 vDustWorld;
        float dustHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+@0@);return fract((p.x+p.y)*p.z);}
        float dustNoise(vec3 p){vec3 q=floor(p),f=fract(p);f=f*f*(@1@-@2@*f);return mix(mix(mix(dustHash(q),dustHash(q+vec3(1,0,0)),f.x),mix(dustHash(q+vec3(0,1,0)),dustHash(q+vec3(1,1,0)),f.x),f.y),mix(mix(dustHash(q+vec3(0,0,1)),dustHash(q+vec3(1,0,1)),f.x),mix(dustHash(q+vec3(0,1,1)),dustHash(q+vec3(1,1,1)),f.x),f.y),f.z);}
      
`],
  [90,90,`        diffuseColor.rgb*=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).r,.64);
        float dustAge=dustNoise(vDustWorld*vec3(.21,.15,.21));
        float dustRun=dustNoise(vDustWorld*vec3(@3@,.12,@3@)+vec3(@4@,@5@,@6@));
        diffuseColor.rgb*=mix(.90,@7@,dustAge);
        diffuseColor.rgb*=1.-smoothstep(.56,.83,dustRun)*smoothstep(.40,.68,dustAge)*.09;
      
`],
  [6,6,`attribute vec3 dustIrradiance;
varying vec3 vDustIrradiance;
varying vec3 vDustWorld;
`],
  [30,30,`vDustIrradiance=dustIrradiance;
`],
  [54,54,`varying vec3 vDustIrradiance;
        varying vec3 vDustWorld;
        float dustHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+@0@);return fract((p.x+p.y)*p.z);}
        float dustNoise(vec3 p){vec3 q=floor(p),f=fract(p);f=f*f*(@1@-@2@*f);return mix(mix(mix(dustHash(q),dustHash(q+vec3(1,0,0)),f.x),mix(dustHash(q+vec3(0,1,0)),dustHash(q+vec3(1,1,0)),f.x),f.y),mix(mix(dustHash(q+vec3(0,0,1)),dustHash(q+vec3(1,0,1)),f.x),mix(dustHash(q+vec3(0,1,1)),dustHash(q+vec3(1,1,1)),f.x),f.y),f.z);}
      
`],
  [105,105,`reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vDustIrradiance+vec3(.075,.081,.093));
`],
  [0,0,`varying vec3 vDustFinishPosition;
`],
  [30,30,`vDustFinishPosition=position;
`],
  [0,1,`
          varying vec3 vDustFinishPosition;
          float dustFinishHash(vec3 p){
            p=fract(p*.1097);
            return fract((p.x+p.z)*p.y+dot(p,p.yzx+@8@));
          }
          float dustFinishNoise(vec3 p){
            vec3 b=floor(p), f=fract(p);f=f*f*(@1@-@2@*f);
            return mix(mix(mix(dustFinishHash(b),dustFinishHash(b+vec3(1,0,0)),f.x),
              mix(dustFinishHash(b+vec3(0,0,1)),dustFinishHash(b+vec3(1,0,1)),f.x),f.z),
              mix(mix(dustFinishHash(b+vec3(0,1,0)),dustFinishHash(b+vec3(1,1,0)),f.x),
              mix(dustFinishHash(b+vec3(0,1,1)),dustFinishHash(b+vec3(1,1,1)),f.x),f.z),f.y);
          }
        #define STANDARD
`],
  [54,54,`          uniform sampler2D uDustContactField,uDustSandMap;
          uniform vec4 uDustFieldBounds;uniform vec2 uDustFieldHeight;
        
        varying vec3 vDustWorld;
        float dustHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+@0@);return fract((p.x+p.y)*p.z);}
        float dustNoise(vec3 p){vec3 q=floor(p),f=fract(p);f=f*f*(@1@-@2@*f);return mix(mix(mix(dustHash(q),dustHash(q+vec3(1,0,0)),f.x),mix(dustHash(q+vec3(0,1,0)),dustHash(q+vec3(1,1,0)),f.x),f.y),mix(mix(dustHash(q+vec3(0,0,1)),dustHash(q+vec3(1,0,1)),f.x),mix(dustHash(q+vec3(0,1,1)),dustHash(q+vec3(1,1,1)),f.x),f.y),f.z);}
      
`],
  [90,90,`        diffuseColor.rgb*=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).r,.64);
        
          vec2 dustFieldUv=(vDustWorld.xz-uDustFieldBounds.xy)/uDustFieldBounds.zw;
          vec4 dustContact=texture2D(uDustContactField,dustFieldUv);
          float dustBase=uDustFieldHeight.x+dustContact.g*uDustFieldHeight.y;
          float dustDistance=dustContact.r*.9;
          float dustEdgeNoise=dustNoise(vDustWorld*vec3(@9@,.7,@9@));
          
          
            float dustFoot=(1.-smoothstep(.12,.46,dustDistance))*(1.-smoothstep(.08,.48+.35*dustEdgeNoise,max(vDustWorld.y-dustBase,0.)))*step(dustBase-.12,vDustWorld.y);
            diffuseColor.rgb*=1.-dustFoot*(.25+.24*dustEdgeNoise);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(@10@,.96,.84),dustFoot*.42);
          
          float dustAge=dustNoise(vDustWorld*vec3(.21,.15,.21));
        
        float dustRun=dustNoise(vDustWorld*vec3(@3@,.12,@3@)+vec3(@4@,@5@,@6@));
        diffuseColor.rgb*=mix(.90,@7@,dustAge);
        diffuseColor.rgb*=1.-smoothstep(.56,.83,dustRun)*smoothstep(.40,.68,dustAge)*.09;
      
`],
  [91,91,`          vec3 dustPatinaP=vDustFinishPosition;
          float crust=dustFinishNoise(dustPatinaP*.62);
          float speckle=dustFinishNoise(dustPatinaP*@11@);
          
          diffuseColor.rgb*=.89+crust*.19+speckle*.055;
          
        
`],
  [30,30,`vDustFinishPosition=position;
vDustIrradiance=dustIrradiance;
`],
  [54,54,`varying vec3 vDustIrradiance;
          uniform sampler2D uDustContactField,uDustSandMap;
          uniform vec4 uDustFieldBounds;uniform vec2 uDustFieldHeight;
        
        varying vec3 vDustWorld;
        float dustHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+@0@);return fract((p.x+p.y)*p.z);}
        float dustNoise(vec3 p){vec3 q=floor(p),f=fract(p);f=f*f*(@1@-@2@*f);return mix(mix(mix(dustHash(q),dustHash(q+vec3(1,0,0)),f.x),mix(dustHash(q+vec3(0,1,0)),dustHash(q+vec3(1,1,0)),f.x),f.y),mix(mix(dustHash(q+vec3(0,0,1)),dustHash(q+vec3(1,0,1)),f.x),mix(dustHash(q+vec3(0,1,1)),dustHash(q+vec3(1,1,1)),f.x),f.y),f.z);}
      
`],
  [105,105,`          vec3 dustBouncePosition=vDustFinishPosition;
          float dustBounce=smoothstep(-@12@,-@13@,dustBouncePosition.z)*
            (1.-smoothstep(-@14@,-@15@,dustBouncePosition.z))*
            (1.-smoothstep(@16@,@17@,dustBouncePosition.y))*
            (1.-smoothstep(@18@,@19@,abs(dustBouncePosition.x)));
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.145,.125,.101)*dustBounce;
        
reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vDustIrradiance+vec3(.075,.081,.093));
`],
  [0,0,`varying vec3 vDustFinishPosition;
varying vec3 vSurfaceWorld;
`],
  [34,34,` vSurfaceWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
`],
  [0,1,`
          varying vec3 vDustFinishPosition;
          float dustFinishHash(vec3 p){
            p=fract(p*.1097);
            return fract((p.x+p.z)*p.y+dot(p,p.yzx+@8@));
          }
          float dustFinishNoise(vec3 p){
            vec3 b=floor(p), f=fract(p);f=f*f*(@1@-@2@*f);
            return mix(mix(mix(dustFinishHash(b),dustFinishHash(b+vec3(1,0,0)),f.x),
              mix(dustFinishHash(b+vec3(0,0,1)),dustFinishHash(b+vec3(1,0,1)),f.x),f.z),
              mix(mix(dustFinishHash(b+vec3(0,1,0)),dustFinishHash(b+vec3(1,1,0)),f.x),
              mix(dustFinishHash(b+vec3(0,1,1)),dustFinishHash(b+vec3(1,1,1)),f.x),f.z),f.y);
          }
        varying vec3 vSurfaceWorld;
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
  float exposed = smoothstep(.08,.30,roughnessFactor);
  diffuseColor.rgb *= mix(vec3(1.0), uDepositTint, (damp - .22) * uFinish.y * exposed);
  roughnessFactor = clamp(roughnessFactor + uFinish.z * exposed * (.22 + chalk - damp), .045, 1.0);
  vec2 slope = detail.rg * @20@ - 1.0;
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
  [90,90,`        diffuseColor.rgb*=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).r,.64);
        
          vec2 dustFieldUv=(vDustWorld.xz-uDustFieldBounds.xy)/uDustFieldBounds.zw;
          vec4 dustContact=texture2D(uDustContactField,dustFieldUv);
          float dustBase=uDustFieldHeight.x+dustContact.g*uDustFieldHeight.y;
          float dustDistance=dustContact.r*.9;
          float dustEdgeNoise=dustNoise(vDustWorld*vec3(@9@,.7,@9@));
          
          
            float dustFoot=(1.-smoothstep(.12,.46,dustDistance))*(1.-smoothstep(.08,.48+.35*dustEdgeNoise,max(vDustWorld.y-dustBase,0.)))*step(dustBase-.12,vDustWorld.y);
            diffuseColor.rgb*=1.-dustFoot*(.25+.24*dustEdgeNoise);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(@10@,.96,.84),dustFoot*.42);
          
          float dustAge=dustNoise(vDustWorld*vec3(.21,.15,.21));
        
        float dustRun=dustNoise(vDustWorld*vec3(@3@,.12,@3@)+vec3(@4@,@5@,@6@));
        diffuseColor.rgb*=mix(.87,@21@,dustAge);
        diffuseColor.rgb*=1.-smoothstep(.56,.83,dustRun)*smoothstep(.40,.68,dustAge)*.16;
      
`],
  [91,91,`          vec3 dustPatinaP=vDustFinishPosition;
          float crust=dustFinishNoise(dustPatinaP*.62);
          float speckle=dustFinishNoise(dustPatinaP*@11@);
          
          float wash=smoothstep(.28,.78,crust);
          float runoff=smoothstep(.65,.83,dustFinishNoise(dustPatinaP*vec3(@22@,.48,@22@)))*(.30+.7*crust);
          diffuseColor.rgb*=mix(vec3(.86,.81,.72),vec3(@23@,@24@,.98),wash);
          diffuseColor.rgb*=.98+speckle*.06-runoff*.14;
          
        
`],
  [90,90,`        diffuseColor.rgb*=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).r,.64);
        
          vec2 dustFieldUv=(vDustWorld.xz-uDustFieldBounds.xy)/uDustFieldBounds.zw;
          vec4 dustContact=texture2D(uDustContactField,dustFieldUv);
          float dustBase=uDustFieldHeight.x+dustContact.g*uDustFieldHeight.y;
          float dustDistance=dustContact.r*.9;
          float dustEdgeNoise=dustNoise(vDustWorld*vec3(@9@,.7,@9@));
          
            float dustFootY=uDustFieldHeight.x+dustContact.a*uDustFieldHeight.y;
            float occlusion=(1.-smoothstep(.03,.46,dustContact.b))*(1.-smoothstep(.07,.19,abs(vDustWorld.y-dustFootY)));
            diffuseColor.rgb*=1.-occlusion*(.35+.13*dustEdgeNoise);
          
          
          float dustAge=dustNoise(vDustWorld*vec3(.21,.15,.21));
        
        float dustRun=dustNoise(vDustWorld*vec3(@3@,.12,@3@)+vec3(@4@,@5@,@6@));
        diffuseColor.rgb*=mix(.90,@7@,dustAge);
        diffuseColor.rgb*=1.-smoothstep(.56,.83,dustRun)*smoothstep(.40,.68,dustAge)*.09;
      
`],
  [54,54,`uniform sampler2D uDustFacadePlaster;
          uniform sampler2D uDustContactField,uDustSandMap;
          uniform vec4 uDustFieldBounds;uniform vec2 uDustFieldHeight;
        
        varying vec3 vDustWorld;
        float dustHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+@0@);return fract((p.x+p.y)*p.z);}
        float dustNoise(vec3 p){vec3 q=floor(p),f=fract(p);f=f*f*(@1@-@2@*f);return mix(mix(mix(dustHash(q),dustHash(q+vec3(1,0,0)),f.x),mix(dustHash(q+vec3(0,1,0)),dustHash(q+vec3(1,1,0)),f.x),f.y),mix(mix(dustHash(q+vec3(0,0,1)),dustHash(q+vec3(1,0,1)),f.x),mix(dustHash(q+vec3(0,1,1)),dustHash(q+vec3(1,1,1)),f.x),f.y),f.z);}
      
`],
  [90,90,`          float dustFacadeMask=texture2D(roughnessMap,vRoughnessMapUv).a;
          diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uDustFacadePlaster,vMapUv*vec2(@25@,@26@)).rgb,dustFacadeMask);
        
        diffuseColor.rgb*=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).r,.64);
        
          vec2 dustFieldUv=(vDustWorld.xz-uDustFieldBounds.xy)/uDustFieldBounds.zw;
          vec4 dustContact=texture2D(uDustContactField,dustFieldUv);
          float dustBase=uDustFieldHeight.x+dustContact.g*uDustFieldHeight.y;
          float dustDistance=dustContact.r*.9;
          float dustEdgeNoise=dustNoise(vDustWorld*vec3(@9@,.7,@9@));
          
          
            float dustFoot=(1.-smoothstep(.12,.46,dustDistance))*(1.-smoothstep(.08,.48+.35*dustEdgeNoise,max(vDustWorld.y-dustBase,0.)))*step(dustBase-.12,vDustWorld.y);
            diffuseColor.rgb*=1.-dustFoot*(.25+.24*dustEdgeNoise);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(@10@,.96,.84),dustFoot*.42);
          
          float dustAge=dustNoise(vDustWorld*vec3(.21,.15,.21));
        
        float dustRun=dustNoise(vDustWorld*vec3(@3@,.12,@3@)+vec3(@4@,@5@,@6@));
        diffuseColor.rgb*=mix(.90,@7@,dustAge);
        diffuseColor.rgb*=1.-smoothstep(.56,.83,dustRun)*smoothstep(.40,.68,dustAge)*.09;
      
`],
  [90,90,`        diffuseColor.rgb*=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).r,.64);
        
          vec2 dustFieldUv=(vDustWorld.xz-uDustFieldBounds.xy)/uDustFieldBounds.zw;
          vec4 dustContact=texture2D(uDustContactField,dustFieldUv);
          float dustBase=uDustFieldHeight.x+dustContact.g*uDustFieldHeight.y;
          float dustDistance=dustContact.r*.9;
          float dustEdgeNoise=dustNoise(vDustWorld*vec3(@9@,.7,@9@));
          
            float dustFootY=uDustFieldHeight.x+dustContact.a*uDustFieldHeight.y;
            float occlusion=(1.-smoothstep(.03,.46,dustContact.b))*(1.-smoothstep(.07,.19,abs(vDustWorld.y-dustFootY)));
            diffuseColor.rgb*=1.-occlusion*(.35+.13*dustEdgeNoise);
          
          
            float dustApron=(1.-smoothstep(.025,.31+.32*dustEdgeNoise+.19*dustNoise(vDustWorld*@27@),dustDistance))*(1.-smoothstep(.14,.32,abs(vDustWorld.y-dustBase)));
            diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uDustSandMap,vDustWorld.xz/@28@).rgb,dustApron*.94);
          
          float dustAge=dustNoise(vDustWorld*vec3(.21,.15,.21));
        
        float dustRun=dustNoise(vDustWorld*vec3(@3@,.12,@3@)+vec3(@4@,@5@,@6@));
        diffuseColor.rgb*=mix(.90,@7@,dustAge);
        diffuseColor.rgb*=1.-smoothstep(.56,.83,dustRun)*smoothstep(.40,.68,dustAge)*.09;
      
`],
  [91,91,`          vec3 dustPatinaP=vDustFinishPosition;
          float crust=dustFinishNoise(dustPatinaP*.62);
          float speckle=dustFinishNoise(dustPatinaP*@11@);
          
          float scuff=smoothstep(.50,.80,dustFinishNoise(dustPatinaP*vec3(.45,.55,.69)));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(@29@,@30@,.97),scuff*.56);
          diffuseColor.rgb*=.96+speckle*.08;
          
        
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
float slH(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= @31@; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float slN3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (@32@ - @20@ * f);
  return mix(mix(mix(slH(i), slH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(slH(i + vec3(0.0, 1.0, 0.0)), slH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(slH(i + vec3(0.0, 0.0, 1.0)), slH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(slH(i + vec3(0.0, 1.0, 1.0)), slH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}

`],
  [89,90,`	
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm); vec3 slW3 = pow(abs(slOn), vec3(@33@)); slTw = slW3 / (slW3.x + slW3.y + slW3.z);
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
    slMac = slN3(slMp); slMac2 = slN3(slMp * @34@ + @35@);
    float slM = slMac * 0.65 + slMac2 * 0.35 - 0.5;
    sampledDiffuseColor.rgb *= 1.0 + uSlMacro.x * slM * @20@;
    float slGr = smoothstep(0.5, 0.85, slMac * 0.6 + slMac2 * 0.4 + (1.0 - slORM.r) * 0.3) * uSlMacro.w;
    sampledDiffuseColor.rgb *= 1.0 - slGr * 0.35;
    #if SL_TINT == 1
      sampledDiffuseColor.a *= 1.0 - slGr * 0.2;
    #endif
    slUp = smoothstep(0.15, 0.85, slWN.y);
    float slExpo = smoothstep(-0.4, -0.05, slWN.y);
    float slStreak = 0.0;
    #ifndef SL_TRIPLANAR
      float slSc = vSlPos.x + vSlPos.z;
      slStreak = slN3(vec3(slSc * @36@, vSlPos.y * 0.55, slSc * 0.7 + @32@)) * slN3(vec3(slSc * @37@, vSlPos.y * @38@, @39@));
      slStreak = smoothstep(0.12, 0.42, slStreak) * smoothstep(0.3, 0.7, slN3(vec3(slSc * @38@, vSlPos.y * 0.25, @3@)));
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
    float slBf = clamp(1.0 - length(fwidth(vSlPos)) * @40@, 0.0, 1.0);
    if (uSlWetP.w > 0.0 && slBf > 0.0) {
      float slB = slN3(vSlPos * @41@) * 0.6 + slN3(vSlPos * @42@ + @17@) * 0.4;
      slBead = smoothstep(0.6, 0.68, slB) * uSlWetP.w * slW * slBf * (0.4 + 0.6 * slUp + 0.5 * slStreak);
    }
  }
#endif
#if SL_TINT == 1
  diffuseColor.rgb = sampledDiffuseColor.rgb + diffuse * sampledDiffuseColor.a;
#elif SL_TINT == 2
  { float slL = clamp(dot(sampledDiffuseColor.rgb, vec3(0.3333)) / 0.19, 0.55, @43@);
    diffuseColor.rgb = mix(sampledDiffuseColor.rgb, diffuse * slL, sampledDiffuseColor.a * 0.96); }
#elif SL_TINT == 3
  diffuseColor *= sampledDiffuseColor;
#else
  diffuseColor.rgb *= sampledDiffuseColor.rgb;
#endif
#ifdef SL_FX
  { float slLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb = mix(vec3(slLum), diffuseColor.rgb, 1.0 + 0.25 * slWetK * uSlWetP.x * @20@);
    diffuseColor.rgb *= 1.0 - uSlWetP.x * slWetK; }
#endif
#ifdef SL_ACUT
  { vec2 slFw = fwidth(slUv) * @44@; float slLod = log2(max(max(slFw.x, slFw.y), 1e-4));
    float slThC = 0.5 * exp2(-clamp(slLod - 1.0, 0.0, @45@));
    float slIgn = fract(@46@ * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float slTh = mix(slThC, 0.05 + slIgn * 0.80, smoothstep(@47@, @48@, slLod));
    diffuseColor.a = sampledDiffuseColor.a > slTh ? 1.0 : 0.0;
    diffuseColor.rgb *= mix(1.0, 0.45, smoothstep(@49@, @50@, slLod)); }
#endif

`],
  [94,96,`	
float roughnessFactor = roughness * slORM.g;
#ifdef SL_FX
  roughnessFactor += uSlMacro.y * ((slMac2 - 0.5) * @51@ + (slMac - 0.5) * 0.8);
  roughnessFactor = mix(roughnessFactor, roughnessFactor * uSlWetP.y, slWetK);
  roughnessFactor = mix(roughnessFactor, 0.05, slBead);
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) && !defined( SL_TRIPLANAR )
  { float slNl = length(texture2D(normalMap, slUv).xyz * @20@ - 1.0);
    roughnessFactor = sqrt(roughnessFactor * roughnessFactor + clamp(1.0 - slNl, 0.0, 1.0) * 0.6); }
#endif
roughnessFactor = clamp(roughnessFactor, 0.045, 1.0);

	
float metalnessFactor = metalness * slORM.b;

`],
  [97,98,`	
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm);
    vec3 slTx = texture2D(normalMap, slUx).xyz * @20@ - 1.0, slTy = texture2D(normalMap, slUy).xyz * @20@ - 1.0, slTz = texture2D(normalMap, slUz).xyz * @20@ - 1.0;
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
  { vec3 mapN = texture2D(normalMap, slUv).xyz * @20@ - 1.0;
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
  [0,0,`uniform float uLeafTime;
`],
  [33,34,`	
          #include <project_vertex>
          vec3 leafWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
          float wave = dot(leafWorld.xz,vec2(.46,.29)) + uLeafTime*@52@;
          float sway = .012 * (sin(wave) + .36*sin(wave*@53@ + leafWorld.y*@54@));
          mvPosition.xyz += mat3(viewMatrix)*vec3(.91,0.,.41)*sway;
          gl_Position = projectionMatrix * mvPosition;
        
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
			inSpotLightMap = all( lessThan( abs( spotLightCoord * @2@ - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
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
      * pow(max(0.0, dot(-directLight.direction,geometryViewDir)), @32@)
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
  [6,6,`varying vec3 vDustRidgeWorld;
`],
  [38,38,`vDustRidgeWorld=(modelMatrix*vec4(transformed,1.0)).xyz;
`],
  [54,54,`      varying vec3 vDustRidgeWorld;
      float drHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+@0@);return fract((p.x+p.y)*p.z);}
      float drNoise(vec3 p){vec3 q=floor(p),f=fract(p);f=f*f*(@32@-@20@*f);return mix(mix(mix(drHash(q),drHash(q+vec3(1,0,0)),f.x),mix(drHash(q+vec3(0,1,0)),drHash(q+vec3(1,1,0)),f.x),f.y),mix(mix(drHash(q+vec3(0,0,1)),drHash(q+vec3(1,0,1)),f.x),mix(drHash(q+vec3(0,1,1)),drHash(q+vec3(1,1,1)),f.x),f.y),f.z);}
    
`],
  [90,90,`      float ridgeSediment=sin(vDustRidgeWorld.y*@55@+drNoise(vDustRidgeWorld*.075)*@5@);
      float ridgeRock=drNoise(vDustRidgeWorld*vec3(.37,.13,.37));
      float ridgeFissure=smoothstep(.53,.72,drNoise(vDustRidgeWorld*vec3(.45,.055,.45)))*.16;
      diffuseColor.rgb*=mix(.87,@56@,ridgeRock)*(1.0-ridgeFissure)*(1.0-.035*ridgeSediment);
    
`],
  [98,98,`      float ridgeBump=.055*drNoise(vDustRidgeWorld*.8)+.025*ridgeSediment;
      vec3 ridgeDx=dFdx(-vViewPosition),ridgeDy=dFdy(-vViewPosition);
      vec3 ridgeR1=cross(ridgeDy,normal),ridgeR2=cross(normal,ridgeDx);
      float ridgeDet=dot(ridgeDx,ridgeR1);
      normal=normalize(abs(ridgeDet)*normal-sign(ridgeDet)*(dFdx(ridgeBump)*ridgeR1+dFdy(ridgeBump)*ridgeR2));
    
`],
];
