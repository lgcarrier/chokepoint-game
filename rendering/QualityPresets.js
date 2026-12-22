// Preserve engine-owned scale, texture, weather, motion and volume settings.
// The native dynamic frame budget calls setQuality too. The final pass
// applies FXAA unless SMAA has already resolved the image.
const presets = {
  low:    { foliageDensity:.40, antialias:'fxaa',  shadow:1024, ao:false, bloom:false, planar:0 },
  medium: { foliageDensity:.68, antialias:'smaa',  shadow:2048, ao:true, bloom:true, planar:.25 },
  high:   { foliageDensity:1, antialias:'msaa4', shadow:4096, ao:true, bloom:true }
};

export function makeQuality(options, profile) {
  return source => {
    const preset = presets[source.name];
    if (!preset) return source;
    const q = {...source, ...preset};
    if (['smaa','msaa2','msaa4','fxaa'].includes(options.aa)) q.antialias = options.aa;
    if (options.shadowSize === '2048' || options.shadowSize === '4096') {
      q.shadow = Number(options.shadowSize);
    }
    if (profile === 'terminal' && q.name === 'high') q.planar = .30;
    q.msaa = q.antialias === 'msaa4' ? 4 : q.antialias === 'msaa2' ? 2 : 0;
    return q;
  };
}
