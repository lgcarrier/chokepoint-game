// Built-in finishes, generated for the bundled Three.js revision.
// The material table selects complete presets. Only finite numeric values are supplied by a scene.
export const parameterCount=26;
export const finishes=[
  ["MeshStandardMaterial",[0,1],[2,3,4,5],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[6,7,1],[8,9,3,4,5],["yardMask","uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[],[],[]],
  ["MeshStandardMaterial",[10,7,11],[12,9,3,13,5],["yardMask","uLeafTime"]],
  ["MeshStandardMaterial",[],[3,5],[]],
  ["MeshStandardMaterial",[14,7],[12,9,3,5],["yardMask"]],
  ["MeshBasicMaterial",[],[],[]],
];
export const chunks=[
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
  [95,96,`	float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texelRoughness;
	metalnessFactor *= texelMetalness.b;
#endif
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
  vec2 slope = detail.rg * @0@ - 1.0;
  vec3 delta = mat3(viewMatrix) * vec3(slope.x, dot(slope,vec2(.63,.81)), slope.y);
  normal = normalize(normal + (delta - normal * dot(delta,normal)) * uFinish.w * exposed);
}
#include <lights_physical_fragment>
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
  [0,0,`varying vec3 vSurfaceWorld;
attribute float clearance; varying vec4 vYard; varying vec2 vSlope;
`],
  [30,30,`vYard=vec4(position,clearance);vSlope=vec2(normal.y,abs(normal.y));
`],
  [0,0,`varying vec3 vSurfaceWorld;
      uniform sampler2D uSurfaceField;
      uniform vec3 uDepositTint;
      uniform vec4 uFinish;
    uniform sampler2D yardMask; varying vec4 vYard; varying vec2 vSlope;
`],
  [91,91,`          vec4 spots=texture2D(yardMask,vYard.xz/@1@+.5);
          float low=1.-smoothstep(-@2@,-@3@,vYard.y);
          float floorFace=max(vSlope.x,0.)*(1.-smoothstep(-@4@,-@5@,vYard.y));
          float contact=floorFace*mix(spots.r,spots.g,low);
          float grit=clamp(@6@-diffuseColor.r*.96,.46,1.);
          float apron=(1.-smoothstep(.02,.62*grit,vYard.w))*(1.-vSlope.y);
          float stain=sin(dot(vYard.xyz,vec3(.82,.58,@7@))+sin(vYard.y))*
                      sin(dot(vYard.xyz,vec3(@8@,@9@,.57)));
          diffuseColor.rgb*=(1.+.09*stain)*(1.-.84*contact)*mix(vec3(1.),vec3(.48,.43,.34),apron);
          float upper=step(-@10@,vYard.y)*step(vYard.y,.48);
          float spill=mix(spots.b,spots.a,low)*max(floorFace,upper*max(vSlope.x,0.));
          float hall=step(@11@,vYard.x)*step(vYard.x,@12@)*step(vYard.z,@13@)*step(-@14@,vYard.z);
          float wallLamp=1.-smoothstep(0.,@15@,abs(vYard.y+.56));
          float aisle=step(vYard.x,-@16@)*step(.4,vYard.y)*step(vYard.y,@17@);
          float wallGlow=mix(hall*wallLamp,1.-smoothstep(0.,@18@,abs(vYard.y-@19@)),aisle);
          spill+=spots.b*wallGlow*(1.-vSlope.y);
          diffuseColor.rgb+=spill*vec3(.146,.058,.013);
          diffuseColor.rgb*=vec3(1.)+spill*vec3(@20@,.53,.12);
        
`],
  [0,0,`uniform float uLeafTime;
attribute float clearance; varying vec4 vYard; varying vec2 vSlope;
`],
  [33,34,`	
          #include <project_vertex>
          vec3 leafWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
          float wave = dot(leafWorld.xz,vec2(.46,.29)) + uLeafTime*@21@;
          float sway = .012 * (sin(wave) + .36*sin(wave*@22@ + leafWorld.y*@23@));
          mvPosition.xyz += mat3(viewMatrix)*vec3(.91,0.,.41)*sway;
          gl_Position = projectionMatrix * mvPosition;
        
`],
  [0,0,`uniform sampler2D yardMask; varying vec4 vYard; varying vec2 vSlope;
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
			inSpotLightMap = all( lessThan( abs( spotLightCoord * @24@ - 1. ), vec3( 1.0 ) ) );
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
      * pow(max(0.0, dot(-directLight.direction,geometryViewDir)), @25@)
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
  [0,0,`attribute float clearance; varying vec4 vYard; varying vec2 vSlope;
`],
];
