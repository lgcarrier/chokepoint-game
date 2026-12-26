// Preserve engine-owned scale, texture, weather, motion and volume settings.
// The native dynamic frame budget calls setQuality too. The final pass
// applies FXAA unless SMAA has already resolved the image.
const presets = {
  low:    { foliageDensity:.40, antialias:'fxaa',  shadow:1024, ao:false, bloom:false, planar:0 },
  medium: { foliageDensity:.68, antialias:'smaa',  shadow:2048, ao:true, bloom:true, planar:.25 },
  high:   { foliageDensity:1, antialias:'msaa4', shadow:4096, ao:true, bloom:true }
};

const scenePixels = { low: 1e6, medium: 1.5e6, high: 2.3e6, ultra: 3.7e6 };
export const minDynamicScale = 0.6;

export function renderDimensions(width, height, dpr, quality, scale) {
  const displayPixels = width * dpr * height * dpr;
  const budget = scenePixels[quality.name] ?? scenePixels.high;
  // Apply feedback to the scene actually drawn at full quality. Applying it
  // before the cap can leave every step at the same resolution on a 4K screen.
  const base = Math.min(quality.scale || 1, Math.sqrt(budget / displayPixels));
  const sceneScale = base * scale;

  // The final AA, sharpening and grain pass runs at canvas resolution. Keep
  // native output at full speed, then ease oversized buffers towards 1080p.
  // Neither the CSS viewport nor the native-size HUD follows this adjustment.
  const floor = Math.min(1, Math.sqrt(1920 * 1080 / displayPixels));
  const pressure = (1 - scale) / (1 - minDynamicScale);
  const outputScale = Math.max(sceneScale, 1 - (1 - floor) * pressure);
  return {
    width: Math.max(16, Math.round(width * dpr * sceneScale)),
    height: Math.max(16, Math.round(height * dpr * sceneScale)),
    outputRatio: dpr * outputScale,
  };
}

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
