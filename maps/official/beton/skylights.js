// Pressed, fluted wired glass. The opaque backing represents the light
// well below A. It remains a solid piece of cover in every weather state.
export function roofGlass(T,climate){
  const mat=new T.MeshStandardMaterial({name:'beton-verriere',color:0x357980,
    roughness:.21,metalness:.27,vertexColors:true});
  mat.customProgramCacheKey=()=>'beton-verriere';
  mat.onBeforeCompile=s=>{
    s.uniforms.skyFill={value:climate.daylight*(climate.weather.includes('storm')?.45:1)};
    s.vertexShader='varying vec2 paneUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npaneUV=uv;');
    s.fragmentShader='varying vec2 paneUV;uniform float skyFill;\n'+s.fragmentShader.replace(
      '#include <lights_physical_fragment>',`
      // Frit and perimeter gasket on each individual trapezoid.
      vec2 gap=min(paneUV,1.-paneUV);
      float lightWell=smoothstep(.02,.18,min(gap.x,gap.y));
      float rib=sin(6.2831853*24.*paneUV.x)*(1.-smoothstep(.009,.032,fwidth(paneUV.x)));
      float wire=1.-smoothstep(.02,.07+fwidth(paneUV.y)*7.,abs(fract(paneUV.y*7.)-.5));
      float diffusion=(.37+.63*lightWell)*(1.+.16*rib-.16*wire);
      vec3 V=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      // Angular silhouettes of the stepped terraces, seen through reeds.
      float bay=floor(13.*atan(ray.x,ray.z));
      float sill=.22+.35*fract(bay*.763+.51);
      float sky=smoothstep(sill-.053,sill+.04,ray.y+.026*rib);
      vec3 reflection=mix(vec3(.04,.068,.079),vec3(.47,.72,.86),sky);
      vec3 light=mix(vec3(1.,.59,.26)*.64,vec3(.042,.123,.133),skyFill);
      totalEmissiveRadiance+=light*diffusion+reflection*skyFill*(.24+.48*pow(1.-abs(dot(V,normal)),2.));
      roughnessFactor+=.08*rib;
      #include <lights_physical_fragment>`);
  };
  return mat;
}
