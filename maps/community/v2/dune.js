// Built-in finishes, generated for the bundled Three.js revision.
// The material table selects complete presets. Only finite numeric values are supplied by a scene.
export const parameterCount=0;
export const finishes=[
  ["MeshStandardMaterial",[0,1],[2,3],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[],[],[]],
  ["MeshStandardMaterial",[0,4,5,1],[2,6,7,3],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[0,4,5,1],[2,6,8,3],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[9,10],[11,12],[]],
  ["MeshStandardMaterial",[4,5],[6,8],[]],
  ["MeshStandardMaterial",[0,4,5,1],[2,6,13,3],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[14,15],[16],["uLeafTime"]],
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
  [6,6,`attribute float wallFloorGap; varying float vWallFloorGap; varying vec3 vWallPosition;
`],
  [30,30,`vWallFloorGap=wallFloorGap; vWallPosition=position;
`],
  [54,54,`    varying float vWallFloorGap; varying vec3 vWallPosition;
    float czPigmentHash(vec2 p){return fract(sin(mod(dot(p,vec2(12.9898,78.233)),3.14159))*43758.5453);}
    float czPigmentNoise(vec2 v){vec2 i=floor(v),s=fract(v);s=s*s*(3.-2.*s);return mix(mix(czPigmentHash(i),czPigmentHash(i+vec2(1.,0.)),s.x),mix(czPigmentHash(i+vec2(0.,1.)),czPigmentHash(i+vec2(1.)),s.x),s.y);}
  
`],
  [90,90,`    vec2 wallUv=vec2(vWallPosition.x+vWallPosition.z*.81,vWallPosition.y);
    float undercoat=czPigmentNoise(wallUv*vec2(.58,.33));
    float streaks=czPigmentNoise(wallUv*vec2(2.8,.22));
    float edge=czPigmentNoise(wallUv*vec2(3.,2.));
    float plasterBase=1.-smoothstep(.07,.47+edge*.36,vWallFloorGap);
    float scuffs=smoothstep(.47,.76,undercoat*.7+edge*.3);
    
    diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.42,.32),plasterBase*(.44+.55*streaks));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.75,.66),scuffs*mix(.5,1.,plasterBase));
    
    
    
  
`],
  [90,90,`    vec2 wallUv=vec2(vWallPosition.x+vWallPosition.z*.81,vWallPosition.y);
    float undercoat=czPigmentNoise(wallUv*vec2(.58,.33));
    float streaks=czPigmentNoise(wallUv*vec2(2.8,.22));
    float edge=czPigmentNoise(wallUv*vec2(3.,2.));
    float plasterBase=1.-smoothstep(.07,.47+edge*.36,vWallFloorGap);
    float scuffs=smoothstep(.47,.76,undercoat*.7+edge*.3);
    
    diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.42,.32),plasterBase*(.44+.55*streaks));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.75,.66),scuffs*mix(.5,1.,plasterBase));
    
    
    // A continuous worn coat over the masonry. The metre UVs are also
    // continuous across split faces. Use mip-filtered grit to break its edge.
    float grit=texture2D(map,vMapUv*4.67).g-.41;
    float wear=.45*undercoat+.25*edge+.15*streaks+.15*czPigmentNoise(wallUv*8.)+grit*.57;
    float exposed=smoothstep(.755,.805,wear+.13*plasterBase);
    vec2 block=vMapUv*vec2(10.,21.);
    block.x+=floor(block.y)*.5;
    vec2 bevel=abs(fract(block+grit*.24)-.5);
    float mortar=smoothstep(.44,.50,max(bevel.x,bevel.y));
    vec3 clay=mix(vec3(.66,.37,.22),vec3(.85,.63,.45),czPigmentHash(floor(block)));
    diffuseColor.rgb*=mix(vec3(1.),mix(clay,vec3(.41,.32,.25),mortar),exposed);
    diffuseColor.rgb*=(1.+grit*.81)*mix(vec3(.78,.68,.59),vec3(1.10,1.10,1.08),.28+.72*streaks);
    
    
  
`],
  [6,6,`varying vec3 vDustWindowPosition;
`],
  [30,30,`vDustWindowPosition=position;
`],
  [54,54,`    varying vec3 vDustWindowPosition;
    float dustWindowHash(vec3 p){
      p=fract(p*.1031);
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
  
`],
  [90,90,`    vec2 chart=fract(vMapUv);
    float inside=smoothstep(.0,.012,min(min(chart.x-.232,.768-chart.x),min(chart.y-.228,.775-chart.y)));
    // World position enters continuously so adjacent split faces agree.
    vec3 pos=vDustWindowPosition*vec3(.22,.14,.22);
    vec3 cell=floor(pos), f=fract(pos); f=f*f*(3.-2.*f);
    float low=mix(mix(dustWindowHash(cell),dustWindowHash(cell+vec3(1.,0.,0.)),f.x),
      mix(dustWindowHash(cell+vec3(0.,0.,1.)),dustWindowHash(cell+vec3(1.,0.,1.)),f.x),f.z);
    float hi=mix(mix(dustWindowHash(cell+vec3(0.,1.,0.)),dustWindowHash(cell+vec3(1.,1.,0.)),f.x),
      mix(dustWindowHash(cell+vec3(0.,1.,1.)),dustWindowHash(cell+vec3(1.,1.,1.)),f.x),f.z);
    float age=mix(low,hi,f.y);
    diffuseColor.rgb*=mix(vec3(.77,.83,.87),vec3(1.14,1.07,.98),age*inside+(1.-inside)*.67);
  
`],
  [90,90,`    vec2 wallUv=vec2(vWallPosition.x+vWallPosition.z*.81,vWallPosition.y);
    float undercoat=czPigmentNoise(wallUv*vec2(.58,.33));
    float streaks=czPigmentNoise(wallUv*vec2(2.8,.22));
    float edge=czPigmentNoise(wallUv*vec2(3.,2.));
    float plasterBase=1.-smoothstep(.07,.47+edge*.36,vWallFloorGap);
    float scuffs=smoothstep(.47,.76,undercoat*.7+edge*.3);
    
    diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.42,.32),plasterBase*(.44+.55*streaks));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.75,.66),scuffs*mix(.5,1.,plasterBase));
    
    
    
    // Continuous world-space beds carry around neighboring faces. Distorted,
    // interrupted contours avoid a brick grid or a repeated painted texture.
    vec2 bed=vec2(vWallPosition.x+vWallPosition.z*.73,vWallPosition.y);
    float warp=czPigmentNoise(bed*vec2(.22,.31))-.5;
    float ridge=sin((bed.y+warp*.46)*4.2+czPigmentNoise(bed*vec2(.61,.18))*1.3);
    float fine=sin((bed.y+warp*.18)*13.1+czPigmentNoise(bed*vec2(.9,.55))*2.1);
    float pockets=czPigmentNoise(bed*vec2(.42,1.2));
    float erosion=smoothstep(.48,.9,ridge*.5+.5)*smoothstep(.30,.72,pockets);
    float fissure=1.-smoothstep(.025,.065,abs(fract(bed.x*.37+warp*.6)-.5));
    fissure*=smoothstep(.50,.76,czPigmentNoise(bed*vec2(.65,1.6)));
    float bands=(ridge*.5+.5)*.18+(fine*.5+.5)*.08;
    diffuseColor.rgb*=vec3(.79,.75,.69)+bands*vec3(.94,.88,.78)+erosion*vec3(.10,.08,.05)-fissure*.18;
    
  
`],
  [0,0,`uniform float uLeafTime;
`],
  [33,34,`	
          #include <project_vertex>
          vec3 leafWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
          float wave = dot(leafWorld.xz,vec2(.46,.29)) + uLeafTime*1.86;
          float sway = .012 * (sin(wave) + .36*sin(wave*1.77 + leafWorld.y*2.4));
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
