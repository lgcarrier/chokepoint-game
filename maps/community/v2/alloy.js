// Built-in finishes, generated for the bundled Three.js revision.
// The material table selects complete presets. Only finite numeric values are supplied by a scene.
export const parameterCount=159;
export const finishes=[
  ["MeshStandardMaterial",[0,1],[2,3,4,5,6],["uSlWet","uSlWetP","uSlMacro","uSlUv","uSlX"]],
  ["MeshStandardMaterial",[],[],[]],
  ["MeshStandardMaterial",[7,8],[9,10,11],["uPanelGlow"]],
  ["MeshBasicMaterial",[],[],[]],
  ["MeshStandardMaterial",[12,13],[14,15,16,17],["alloyFracture"]],
  ["MeshStandardMaterial",[12,13],[14,15,18,17],["alloyFracture"]],
  ["MeshStandardMaterial",[19,20],[21,22,23,24],[]],
  ["MeshStandardMaterial",[25,26],[27,28],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[25,19,20,26],[27,21,29,23,28,24],["uSurfaceField","uDepositTint","uFinish"]],
  ["MeshStandardMaterial",[19,20],[21,30,23,24],[]],
  ["MeshStandardMaterial",[25,19,20,26],[27,21,22,23,28,24],["uSurfaceField","uDepositTint","uFinish"]],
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
  [6,6,`        attribute float surfaceContact;
        varying vec4 vService;
`],
  [30,30,`        vService=vec4(position,surfaceContact);
`],
  [54,54,`        uniform sampler2D uPanelGlow;
        varying vec4 vService;
        float stripe(float d,float halfWidth){
          float aa=clamp(fwidth(d),.002,.10);
          return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(d));
        }
        vec3 serviceLight(vec3 p){
          vec2 uv=clamp(((p.xz+vec2(@0@,@1@))*@2@+@3@)/vec2(@4@,@5@),@6@,@7@);
          float layer=clamp(p.y+@8@,@9@,@10@);
          uv.y=(uv.y+floor(layer))/16.;
          return mix(texture2D(uPanelGlow,uv).rgb,texture2D(uPanelGlow,uv+vec2(0.,.0625)).rgb,fract(layer));
        }
`],
  [91,91,`        vec3 cc=vService.xyz;
        vec3 lamp=serviceLight(cc);
        bool lab=cc.z>-@11@ && cc.z<@12@ && cc.x>@13@ && cc.x<@14@;
        bool hall=cc.z>@15@ && cc.x>@16@ && cc.x<@17@ && cc.y< -@18@;
        bool dock=cc.z< -@12@ && cc.x>@19@;
        vec3 accent=(lab||dock)?vec3(1.,.336,.025):vec3(.017,.36,.42);
        vec3 oil=texture2D(map,cc.xz*@20@+vec2(cc.y*@21@,@22@)).rgb;
        float grain=dot(oil,vec3(.34));
        float paint=clamp(.66+grain*1.5,.62,1.);
        float foot=vService.w;
        if(foot<2.){
          float enamel=(1.-smoothstep(.87,.89,foot))*.69+stripe(foot-1.03,.047)*.83;
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(accent*1.55+.06),enamel*paint);
          diffuseColor.rgb*=mix(.29,1.,smoothstep(.0,.46+grain*.23,foot));
        }
        #ifdef PAINTED_FLOOR
          float line=0.;
          if(lab&&cc.y< -@23@){
            vec2 edge=abs(cc.xz-vec2(@24@,@25@))-vec2(@26@,@27@);
            line=stripe(max(edge.x,edge.y),.057);
          }else if(hall && cc.y< -@28@){
            vec2 edge=abs(cc.xz-vec2(@29@,@30@))-vec2(@31@,@32@);
            line=stripe(max(edge.x,edge.y),.065);
            line=max(line,stripe(cc.z-@33@,@34@));
          }else if(dock&&cc.y< -@35@){
            line=stripe(abs(cc.z+@36@)-@37@,@38@);
            float lane=abs(cc.z+@36@);
            float trace=stripe(lane-1.01,.17);
            diffuseColor.rgb*=@39@-trace*(@40@+@41@*sin(cc.z*@42@))*(@39@-grain);
          }else if(cc.x<@43@ && cc.x> -@44@ && cc.z<@9@ && cc.z> -@11@ && cc.y< -@45@){
            line=stripe(abs(cc.z+@46@)-@47@,@48@);
            if(cc.z> -@49@)line*=@39@-smoothstep(@50@,@51@,cc.x)+smoothstep(@52@,@53@,cc.x);
          }else if(abs(cc.y+@54@)<@55@ && cc.x>@9@ && cc.x<@56@ && cc.z< -@57@ && cc.z> -@58@){
            // Soft contact on the forklift service shelf, rotated with its chassis.
            vec2 fork=mat2(@59@,@60@,-@60@,@59@)*(cc.xz-vec2(@61@,-@62@));
            vec2 chassis=abs(fork+vec2(.52,0.))-vec2(1.09,.471);
            vec2 crate=abs(cc.xz-vec2(@63@,-@64@))-vec2(@65@);
            float contact=min(max(chassis.x,chassis.y),max(crate.x,crate.y));
            diffuseColor.rgb*=.40+.60*smoothstep(-.16,.34,contact);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,accent*vec3(1.3,1.1,.9),line*paint*.87);
        #endif
        diffuseColor.rgb*=vec3(1.16,1.,.91)*(.91+grain*.34);
        
`],
  [105,105,`          reflectedLight.indirectDiffuse*=vec3(.87,.78,.72);
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*lamp*1.85;
        
`],
  [0,0,`varying vec3 valloyRock;
varying vec3 valloyRockNormal;
`],
  [30,30,`valloyRock = position;
valloyRockNormal = normal;
`],
  [0,1,`
        varying vec3 valloyRock;
        varying vec3 valloyRockNormal;
        uniform sampler2D alloyFracture;

        float rockHash(vec2 p) {
          vec3 q = fract(p.xyx * vec3(.1031, .11369, .13787));
          q += dot(q, q.yzx + 19.19);
          return fract((q.x + q.y) * q.z);
        }

        float rockNoise(vec2 p) {
          vec2 cell = floor(p), f = fract(p);
          f *= f * (3. - 2. * f);
          return mix(
            mix(rockHash(cell), rockHash(cell + vec2(1., 0.)), f.x),
            mix(rockHash(cell + vec2(0., 1.)), rockHash(cell + vec2(1.)), f.x), f.y
          );
        }

        float rockBlocks(vec2 p) {
          vec2 cell = floor(p), f = fract(p);
          float a = rockHash(cell), d = rockHash(cell + vec2(1.));
          vec2 corner = f.x > f.y ? vec2(1., 0.) : vec2(0., 1.);
          return mix(a, d, min(f.x, f.y))
            + abs(f.x - f.y) * (rockHash(cell + corner) - a);
        }

        vec3 rockUVWeights(vec3 n) {
          vec3 w = abs(normalize(n));
          w *= w;
          w *= w;
          return w / (w.x + w.y + w.z);
        }

        float rockVolume(vec3 p, vec3 weights) {
          return dot(weights, vec3(rockBlocks(p.zy), rockBlocks(p.xz + 19.), rockBlocks(p.xy + 37.)));
        }

        vec3 rockPerturb(vec3 viewPoint, vec3 base, float height, float front) {
          vec3 sx = dFdx(viewPoint), sy = dFdy(viewPoint);
          vec3 rx = cross(sy, base), ry = cross(base, sx);
          float determinant = dot(sx, rx) * front;
          vec3 gradient = sign(determinant) * (dFdx(height) * rx + dFdy(height) * ry);
          return normalize(max(abs(determinant), 1e-8) * base - gradient * .62);
        }
      #define STANDARD
`],
  [90,91,`	
        #include <color_fragment>
        vec3 stone = valloyRock;
        vec3 weights = rockUVWeights(valloyRockNormal);
        float footprint = max(length(dFdx(stone)), length(dFdy(stone)));
        float coarse = rockVolume(stone * .36, weights);
        float chip = rockVolume(stone * 2.31 + coarse, weights);
        // Tilt the bedding through the volume while the fine fracture pattern
        // keeps the same world scale on the gallery ceiling, returns and rock wall.
        float beds = dot(stone, vec3(.21, .93, -.37)) + 1.32 * coarse + .28 * chip;
        float row = floor(beds + .5), distanceToBed = abs(beds - row);
        float pinch = rockNoise(stone.xz * .64 + row);
        float antialias = clamp(fwidth(beds), .018, .28);
        float bandWidth = mix(.07, .23, rockHash(vec2(row, 71.)));
        float seam = (1. - smoothstep(.014, bandWidth + antialias, distanceToBed))
          * smoothstep(.54, .84, pinch) * (1. - smoothstep(.14, .34, footprint));
        float vein = (1. - smoothstep(.035, .19 + antialias, abs(fract(beds + .24) - .5)))
          * smoothstep(.63, .90, chip) * (1. - smoothstep(.15, .38, footprint));
        float mineral = .70 * coarse + .30 * chip;
        vec3 samplePoint = stone * .228;
        vec2 warp = .019 * vec2(chip, coarse);
        vec3 fracture =
          weights.x * texture2D(alloyFracture, vec2(samplePoint.z, samplePoint.y - @66@ * samplePoint.z) + warp).rgb +
          weights.y * texture2D(alloyFracture, vec2(samplePoint.x, samplePoint.z - @67@ * samplePoint.x) + warp + @67@).rgb +
          weights.z * texture2D(alloyFracture, vec2(samplePoint.x, samplePoint.y + @68@ * samplePoint.x) + warp + @69@).rgb;
        vec3 slate = mix(vec3(.071, .085, .102), vec3(.31, .291, .255), mineral);
        vec3 quartz = mix(vec3(.32, .36, .39), vec3(.57, .54, .46), coarse);
        slate = mix(slate, quartz, .26 * vein);
        slate *= (.56 + 1.12 * fracture.r) * (1. - seam * .18);
        float oxidation = smoothstep(.55, .88, coarse) * smoothstep(.43, .76, chip);
        slate = mix(slate, vec3(.33, .227, .157), oxidation * .54);
        // Fine frost catches high ridges. The sheltered gallery stays bare.
        float frost = smoothstep(5., 11., stone.y + 2.5 * coarse) * smoothstep(.50, .74, mineral);
        diffuseColor.rgb *= mix(slate, vec3(.50, .55, .59), frost * .52);
        float bedHeight = .065 * coarse + .026 * chip
          + .019 * vein - .014 * seam + .086 * fracture.g;
      
`],
  [94,95,`	
        
        {
          vec3 p=valloyRock;
          float across=p.z+p.x*.23;
          float layer=p.y+.38*p.z-.14*p.x+1.9*rockNoise(vec2(across*.19,p.y*.17));
          float basin=rockNoise(vec2(across*.16,layer*.23));
          float fines=rockNoise(vec2(across*.44+19.,layer*.62));
          float iron=smoothstep(.41,.69,basin*.78+fines*.22);
          float shales=smoothstep(.39,.71,rockNoise(vec2(across*.21-7.,layer*.41)))*(1.-iron);
          float quartz=smoothstep(.66,.85,fines)*smoothstep(.25,.71,basin);
          vec3 stoneTone=diffuseColor.rgb;
          stoneTone*=mix(vec3(1.,1.,1.),vec3(.79,.89,.97),shales*.57);
          stoneTone*=mix(vec3(1.),vec3(1.37,1.14,.88),iron*.66);
          stoneTone=mix(stoneTone,vec3(.35,.33,.29),quartz*.35);
          float direction=rockNoise(vec2(across*1.14,p.y*.10));
          float runoff=smoothstep(.60,.84,direction)*smoothstep(.33,.67,basin);
          diffuseColor.rgb=stoneTone*(1.-.12*runoff);
        }
        #include <roughnessmap_fragment>
      
        roughnessFactor = clamp(.82 + .12 * chip + .09 * seam - .24 * vein + .07 * fracture.b, .58, .99);
      
`],
  [97,98,`	
        #include <normal_fragment_maps>
        normal = rockPerturb(-vViewPosition, normal, bedHeight, gl_FrontFacing ? 1. : -1.);
      
`],
  [94,95,`	
        #include <roughnessmap_fragment>
        roughnessFactor = clamp(.82 + .12 * chip + .09 * seam - .24 * vein + .07 * fracture.b, .58, .99);
      
`],
  [6,6,`varying vec3 valloyFinish;
`],
  [30,30,`valloyFinish=(modelMatrix*vec4(transformed,@39@)).xyz;
`],
  [54,54,`          varying vec3 valloyFinish;
          float alloyPore(vec2 p){
            p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+31.77);
            return fract(p.x*p.y*16.21);
          }
          float alloyStain(vec2 p){
            vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
            return mix(mix(alloyPore(i),alloyPore(i+vec2(@39@,@9@)),f.x),
                       mix(alloyPore(i+vec2(@9@,@39@)),alloyPore(i+vec2(@39@)),f.x),f.y);
          }
        
`],
  [91,91,`          vec3 alloyP=valloyFinish;
          float alloyOxide=alloyStain(vec2((alloyP.x+alloyP.z*@70@)*@71@,alloyP.y*@72@));
          
          float worn=alloyStain(alloyP.xz*@73@);
          float concrete=dot(diffuseColor.rgb,vec3(.26,.63,.11));
          float inService=smoothstep(@74@,@75@,alloyP.x)*(@39@-smoothstep(@76@,@77@,alloyP.x));
          diffuseColor.rgb=mix(diffuseColor.rgb,concrete*vec3(1.18,1.08,.88),inService*.52);
          diffuseColor.rgb*=mix(vec3(.77,.80,.84),vec3(1.27,1.21,1.13),worn);
          
        
`],
  [95,95,`          roughnessFactor*=@78@+@79@*alloyOxide;
`],
  [105,105,`          if(alloyP.x>-@2@&&alloyP.x<@80@&&alloyP.y<-@81@&&alloyP.y>-@82@){
            vec3 alloyFill=vec3(@9@);
            
              vec3 alloyDelta0=alloyP-vec3(@83@,-@84@,-@85@);
              float alloyPool0=(@39@-smoothstep(@86@,@87@,length(alloyDelta0.xz*vec2(@88@,@89@)))) * (@39@-smoothstep(@90@,@91@,alloyDelta0.y)) * smoothstep(-@92@,-@93@,alloyDelta0.y);
              alloyFill+=vec3(@39@,@94@,@95@)*alloyPool0*alloyPool0*@96@*
                (@39@-smoothstep(-@97@,@98@,alloyP.z)) * smoothstep(-@99@,-@100@,alloyP.z) * (@39@-smoothstep(@43@,@74@,alloyP.x));
            
              vec3 alloyDelta1=alloyP-vec3(@101@,-@84@,-@85@);
              float alloyPool1=(@39@-smoothstep(@86@,@87@,length(alloyDelta1.xz*vec2(@88@,@89@)))) * (@39@-smoothstep(@90@,@91@,alloyDelta1.y)) * smoothstep(-@92@,-@93@,alloyDelta1.y);
              alloyFill+=vec3(@39@,@94@,@95@)*alloyPool1*alloyPool1*@102@*
                (@39@-smoothstep(-@97@,@98@,alloyP.z)) * smoothstep(-@99@,-@100@,alloyP.z) * (@39@-smoothstep(@43@,@74@,alloyP.x));
            
              vec3 alloyDelta2=alloyP-vec3(@103@,-@84@,-@85@);
              float alloyPool2=(@39@-smoothstep(@86@,@87@,length(alloyDelta2.xz*vec2(@88@,@89@)))) * (@39@-smoothstep(@90@,@91@,alloyDelta2.y)) * smoothstep(-@92@,-@93@,alloyDelta2.y);
              alloyFill+=vec3(@39@,@94@,@95@)*alloyPool2*alloyPool2*@104@*
                (@39@-smoothstep(-@97@,@98@,alloyP.z)) * smoothstep(-@99@,-@100@,alloyP.z) * (@39@-smoothstep(@43@,@74@,alloyP.x));
            
              vec3 alloyDelta3=alloyP-vec3(@105@,-@106@,@107@);
              float alloyPool3=max(@9@,@39@-dot(alloyDelta3,alloyDelta3)*@108@) * (@39@-smoothstep(@109@,@110@,alloyDelta3.y));
              alloyFill+=vec3(@39@,@94@,@95@)*alloyPool3*alloyPool3*@111@*
                smoothstep(@74@,@0@,alloyP.x);
            
              vec3 alloyDelta4=alloyP-vec3(@112@,-@113@,@114@);
              float alloyPool4=max(@9@,@39@-dot(alloyDelta4,alloyDelta4)*@115@) * (@39@-smoothstep(@109@,@110@,alloyDelta4.y));
              alloyFill+=vec3(@116@,@117@,@39@)*alloyPool4*alloyPool4*@111@*
                smoothstep(@74@,@0@,alloyP.x);
            
              vec3 alloyDelta5=alloyP-vec3(@118@,-@119@,@120@);
              float alloyPool5=max(@9@,@39@-dot(alloyDelta5,alloyDelta5)*@121@) * (@39@-smoothstep(@109@,@110@,alloyDelta5.y));
              alloyFill+=vec3(@39@,@94@,@95@)*alloyPool5*alloyPool5*@111@*
                smoothstep(@74@,@0@,alloyP.x);
            
              vec3 alloyDelta6=alloyP-vec3(@122@,-@123@,@124@);
              float alloyPool6=max(@9@,@39@-dot(alloyDelta6,alloyDelta6)*@125@) * (@39@-smoothstep(@109@,@110@,alloyDelta6.y));
              alloyFill+=vec3(@116@,@117@,@39@)*alloyPool6*alloyPool6*@111@*
                smoothstep(@74@,@0@,alloyP.x);
            
              vec3 alloyDelta7=alloyP-vec3(@126@,-@127@,@128@);
              float alloyPool7=max(@9@,@39@-dot(alloyDelta7,alloyDelta7)*@108@) * (@39@-smoothstep(@109@,@110@,alloyDelta7.y));
              alloyFill+=vec3(@116@,@117@,@39@)*alloyPool7*alloyPool7*@111@*
                smoothstep(@74@,@0@,alloyP.x);
            
              vec3 alloyDelta8=alloyP-vec3(@129@,-@127@,@128@);
              float alloyPool8=max(@9@,@39@-dot(alloyDelta8,alloyDelta8)*@130@) * (@39@-smoothstep(@109@,@110@,alloyDelta8.y));
              alloyFill+=vec3(@116@,@117@,@39@)*alloyPool8*alloyPool8*@111@*
                smoothstep(@74@,@0@,alloyP.x);
            
              vec3 alloyDelta9=alloyP-vec3(@131@,-@113@,@114@);
              float alloyPool9=max(@9@,@39@-dot(alloyDelta9,alloyDelta9)*@132@) * (@39@-smoothstep(@109@,@110@,alloyDelta9.y));
              alloyFill+=vec3(@39@,@94@,@95@)*alloyPool9*alloyPool9*@111@*
                smoothstep(@74@,@0@,alloyP.x);
            
              vec3 alloyDelta10=alloyP-vec3(@133@,-@134@,-@135@);
              float alloyPool10=max(@9@,@39@-dot(alloyDelta10,alloyDelta10)*@136@) * (@39@-smoothstep(@109@,@110@,alloyDelta10.y));
              alloyFill+=vec3(@39@,@94@,@95@)*alloyPool10*alloyPool10*@111@*
                smoothstep(@74@,@0@,alloyP.x);
            
            float entryHall=smoothstep(-@2@,-@44@,alloyP.x)*(@39@-smoothstep(@43@,@74@,alloyP.x))*
              smoothstep(-@137@,-@100@,alloyP.z)*(@39@-smoothstep(-@97@,@98@,alloyP.z))*
              smoothstep(-@51@,-@138@,alloyP.y)*(@39@-smoothstep(-@139@,-@140@,alloyP.y));
            // Screen the sheltered ceiling/side recesses, but ease the effect
            // off at the end door and preserve the separate practical pools.
            float ceilingShade=smoothstep(-@141@,-@142@,alloyP.y);
            float sideShade=max(@39@-smoothstep(-@100@,-@143@,alloyP.z),smoothstep(-@144@,@145@,alloyP.z));
            float doorwayEase=@39@-@146@*smoothstep(@147@,@148@,alloyP.x);
            float shelter=entryHall*doorwayEase*max(ceilingShade*.38,sideShade*.27);
            reflectedLight.directDiffuse*=1.-shelter;
            reflectedLight.indirectDiffuse*=1.-entryHall*.24-shelter;
            reflectedLight.indirectDiffuse+=diffuseColor.rgb*(@39@-@149@*metalnessFactor)*alloyFill;
          }
        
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
  vec2 slope = detail.rg * 2.0 - 1.0;
  vec3 delta = mat3(viewMatrix) * vec3(slope.x, dot(slope,vec2(.63,.81)), slope.y);
  normal = normalize(normal + (delta - normal * dot(delta,normal)) * uFinish.w * exposed);
}
#include <lights_physical_fragment>
`],
  [91,91,`          vec3 alloyP=valloyFinish;
          float alloyOxide=alloyStain(vec2((alloyP.x+alloyP.z*@70@)*@71@,alloyP.y*@72@));
          
          float streak=smoothstep(@150@,@78@,alloyStain(vec2((alloyP.x+alloyP.z*@70@)*@151@,alloyP.y*@152@)));
          float inService=smoothstep(@74@,@75@,alloyP.x)*(@39@-smoothstep(@76@,@77@,alloyP.x));
          float concrete=dot(diffuseColor.rgb,vec3(.26,.63,.11));
          diffuseColor.rgb=mix(diffuseColor.rgb,concrete*vec3(1.14,1.10,.95),inService*.48);
          diffuseColor.rgb*=mix(vec3(@153@,@154@,@78@),vec3(@155@,@156@,@157@),alloyOxide)*(@39@-streak*@79@);
          
        
`],
  [91,91,`          vec3 alloyP=valloyFinish;
          float alloyOxide=alloyStain(vec2((alloyP.x+alloyP.z*@70@)*@71@,alloyP.y*@72@));
          
          float oxide=smoothstep(@158@,@88@,alloyOxide);
          diffuseColor.rgb*=mix(vec3(1.11,1.09,1.10),vec3(1.06,.80,.61),oxide);
          
        
`],
];
