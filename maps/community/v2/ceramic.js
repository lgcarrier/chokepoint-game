// Built-in finishes, generated for the bundled Three.js revision.
// The material table selects complete presets. Only finite numeric values are supplied by a scene.
export const parameterCount=17;
export const finishes=[
  ["MeshStandardMaterial",[0,1,2,3],[4,5,6,7],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[0,3],[4,7],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[],[],[]],
  ["MeshStandardMaterial",[0,1,2,3],[4,5,8,7],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[9,10],[11],["uLeafTime"]],
  ["MeshBasicMaterial",[],[],[]],
];
export const chunks=[
  [0,0,`varying vec3 vSurfaceWorld;
`],
  [6,6,`attribute float wallFloorGap; varying float vWallFloorGap; varying vec3 vWallPosition;
`],
  [30,30,`vWallFloorGap=wallFloorGap; vWallPosition=position;
`],
  [34,34,` vSurfaceWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
`],
  [0,1,`varying vec3 vSurfaceWorld;
      uniform sampler2D uSurfaceField;
      uniform vec3 uDepositTint;
      uniform vec4 uFinish;
    #define STANDARD
`],
  [54,54,`    varying float vWallFloorGap; varying vec3 vWallPosition;
    float czPigmentHash(vec2 p){return fract(sin(mod(dot(p,vec2(@0@,@1@)),@2@))*43758.5453);}
    float czPigmentNoise(vec2 v){vec2 i=floor(v),s=fract(v);s=s*s*(@3@-@4@*s);return mix(mix(czPigmentHash(i),czPigmentHash(i+vec2(1.,0.)),s.x),mix(czPigmentHash(i+vec2(0.,1.)),czPigmentHash(i+vec2(1.)),s.x),s.y);}
  
`],
  [90,90,`    vec2 wallUv=vec2(vWallPosition.x+vWallPosition.z*.81,vWallPosition.y);
    float undercoat=czPigmentNoise(wallUv*vec2(.58,.33));
    float streaks=czPigmentNoise(wallUv*vec2(@5@,.22));
    float edge=czPigmentNoise(wallUv*vec2(@3@,@4@));
    float plasterBase=1.-smoothstep(.07,.47+edge*.36,vWallFloorGap);
    float scuffs=smoothstep(.47,.76,undercoat*.7+edge*.3);
    
    diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.42,.32),plasterBase*(.44+.55*streaks));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.75,.66),scuffs*mix(.5,1.,plasterBase));
    
    
    float grit=texture2D(map,vMapUv*@6@).g-.41;
    float wear=.45*undercoat+.25*edge+.15*streaks+.15*czPigmentNoise(wallUv*@7@)+grit*.57;
    float exposed=smoothstep(.755,.805,wear+.13*plasterBase);
    vec2 block=vMapUv*vec2(@8@,@9@);
    block.x+=floor(block.y)*.5;
    vec2 bevel=abs(fract(block+grit*.24)-.5);
    float mortar=smoothstep(.44,.50,max(bevel.x,bevel.y));
    vec3 clay=mix(vec3(.66,.37,.22),vec3(.85,.63,.45),czPigmentHash(floor(block)));
    diffuseColor.rgb*=mix(vec3(1.),mix(clay,vec3(.41,.32,.25),mortar),exposed);
    diffuseColor.rgb*=(1.+grit*.81)*mix(vec3(.78,.68,.59),vec3(@10@,@10@,@11@),.28+.72*streaks);
    
    
  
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
  vec2 slope = detail.rg * @12@ - 1.0;
  vec3 delta = mat3(viewMatrix) * vec3(slope.x, dot(slope,vec2(.63,.81)), slope.y);
  normal = normalize(normal + (delta - normal * dot(delta,normal)) * uFinish.w * exposed);
}
#include <lights_physical_fragment>
`],
  [90,90,`    vec2 wallUv=vec2(vWallPosition.x+vWallPosition.z*.81,vWallPosition.y);
    float undercoat=czPigmentNoise(wallUv*vec2(.58,.33));
    float streaks=czPigmentNoise(wallUv*vec2(@5@,.22));
    float edge=czPigmentNoise(wallUv*vec2(@3@,@4@));
    float plasterBase=1.-smoothstep(.07,.47+edge*.36,vWallFloorGap);
    float scuffs=smoothstep(.47,.76,undercoat*.7+edge*.3);
    
    diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.42,.32),plasterBase*(.44+.55*streaks));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.75,.66),scuffs*mix(.5,1.,plasterBase));
    
    
    
  
`],
  [0,0,`uniform float uLeafTime;
`],
  [33,34,`	
          #include <project_vertex>
          vec3 leafWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
          float wave = dot(leafWorld.xz,vec2(.46,.29)) + uLeafTime*@13@;
          float sway = .012 * (sin(wave) + .36*sin(wave*@14@ + leafWorld.y*@15@));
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
			inSpotLightMap = all( lessThan( abs( spotLightCoord * @4@ - 1. ), vec3( 1.0 ) ) );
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
      * pow(max(0.0, dot(-directLight.direction,geometryViewDir)), @16@)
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
