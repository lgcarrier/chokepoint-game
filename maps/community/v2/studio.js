// Built-in finishes, generated for the bundled Three.js revision.
// The material table selects complete presets. Only finite numeric values are supplied by a scene.
export const parameterCount=15;
export const finishes=[
  ["MeshStandardMaterial",[0,1,2],[3,4,5],["localIllumination","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[6,1],[7,8,9],["localIllumination"]],
  ["MeshStandardMaterial",[0,1,2],[3,8,5],["localIllumination","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[0,1,2],[3,10,11,5,12],["localIllumination","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[0,1,2],[3,8,11,5,12],["localIllumination","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[6,1],[7,8,11,9,12],["localIllumination"]],
  ["MeshStandardMaterial",[],[],[]],
  ["MeshStandardMaterial",[],[11,12],[]],
  ["MeshBasicMaterial",[],[],[]],
];
export const chunks=[
  [0,0,`varying vec3 vSurfaceWorld;
varying vec4 vRoom;
`],
  [30,30,`vRoom=vec4(position,normal.y);
`],
  [34,34,` vSurfaceWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
`],
  [0,0,`varying vec3 vSurfaceWorld;
      uniform sampler2D uSurfaceField;
      uniform vec3 uDepositTint;
      uniform vec4 uFinish;
    varying vec4 vRoom; uniform sampler2D localIllumination;
`],
  [91,91,`          vec4 field=texture2D(localIllumination,vRoom.xz/@0@+.5);
          float low=1.-smoothstep(-@1@,-@2@,vRoom.y);
          float vertical=1.-abs(vRoom.w);
          float floorY=mix(-@3@,-@4@,low);
          float dz=abs(vRoom.y-floorY);
          float edgeShade=mix(field.r,field.g,low)*max(0.,vRoom.w)*(1.-smoothstep(.015,.23,dz));
          float spill=mix(field.b,field.a,low);
          float shade=1.-smoothstep(.02,.52,dz);
          diffuseColor.rgb*=(1.-.86*edgeShade)*(1.-.37*shade*vertical);
          
            if(vertical>.96 && vRoom.y>=-@5@ && vRoom.y< -@6@){
              diffuseColor.rgb*=vec3(.34,.49,.53);
            }
          vec3 warm=mix(vec3(1.,.73,.45),vec3(1.,.65,.31),low);
          float penumbra=mix(.1,@7@,spill)*mix(.86,@8@,vertical);
          diffuseColor.rgb*=vec3(.82,.88,.94)+warm*spill*.43;
        
`],
  [101,102,`          totalEmissiveRadiance+=diffuseColor.rgb*warm*penumbra*mix(.54,.72,low);
        
	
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
  vec2 slope = detail.rg * @9@ - 1.0;
  vec3 delta = mat3(viewMatrix) * vec3(slope.x, dot(slope,vec2(.63,.81)), slope.y);
  normal = normalize(normal + (delta - normal * dot(delta,normal)) * uFinish.w * exposed);
}
#include <lights_physical_fragment>
`],
  [0,0,`varying vec4 vRoom;
`],
  [0,0,`varying vec4 vRoom; uniform sampler2D localIllumination;
`],
  [91,91,`          vec4 field=texture2D(localIllumination,vRoom.xz/@0@+.5);
          float low=1.-smoothstep(-@1@,-@2@,vRoom.y);
          float vertical=1.-abs(vRoom.w);
          float floorY=mix(-@3@,-@4@,low);
          float dz=abs(vRoom.y-floorY);
          float edgeShade=mix(field.r,field.g,low)*max(0.,vRoom.w)*(1.-smoothstep(.015,.23,dz));
          float spill=mix(field.b,field.a,low);
          float shade=1.-smoothstep(.02,.52,dz);
          diffuseColor.rgb*=(1.-.86*edgeShade)*(1.-.37*shade*vertical);
          
          vec3 warm=mix(vec3(1.,.73,.45),vec3(1.,.65,.31),low);
          float penumbra=mix(.1,@7@,spill)*mix(.86,@8@,vertical);
          diffuseColor.rgb*=vec3(.82,.88,.94)+warm*spill*.43;
        
`],
  [101,101,`          totalEmissiveRadiance+=diffuseColor.rgb*warm*penumbra*mix(.54,.72,low);
        
`],
  [91,91,`          vec4 field=texture2D(localIllumination,vRoom.xz/@0@+.5);
          float low=1.-smoothstep(-@1@,-@2@,vRoom.y);
          float vertical=1.-abs(vRoom.w);
          float floorY=mix(-@3@,-@4@,low);
          float dz=abs(vRoom.y-floorY);
          float edgeShade=mix(field.r,field.g,low)*max(0.,vRoom.w)*(1.-smoothstep(.015,.23,dz));
          float spill=mix(field.b,field.a,low);
          float shade=1.-smoothstep(.02,.52,dz);
          diffuseColor.rgb*=(1.-.86*edgeShade)*(1.-.37*shade*vertical);
          
            if(vertical>.96 && vRoom.z>@10@ && vRoom.x<@11@ && vRoom.y< -@12@){
              diffuseColor.rgb*=vRoom.y< -@13@?vec3(.125,.29,.35):vec3(@14@,.75,.18);
            }
          vec3 warm=mix(vec3(1.,.73,.45),vec3(1.,.65,.31),low);
          float penumbra=mix(.1,@7@,spill)*mix(.86,@8@,vertical);
          diffuseColor.rgb*=vec3(.82,.88,.94)+warm*spill*.43;
        
`],
  [95,96,`	float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texelRoughness;
	metalnessFactor *= texelMetalness.b;
#endif
`],
  [105,106,`	#ifdef USE_AOMAP
	float ambientOcclusion = ( texelRoughness.r - 1.0 ) * aoMapIntensity + 1.0;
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
];
