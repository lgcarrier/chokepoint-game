import { finishes } from './kit.js';

/* Pure-code procedural PBR/diffuse texture generator.
 * All CanvasTextures are baked once at boot so installMatchRoundShadows
 * treats every brush as an immutable static caster. */
function createIndustrialKit(THREE, seed, sourceOnly, prefix) {
  function prng(s) {
    let n = s >>> 0;
    return () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }

  function makeTexture(size, drawFn, { tileMeters = 2, crisp = false } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, size, prng(seed++));

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    if (crisp) {
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
    }
    tex.userData.tileMeters = tileMeters;
    tex.needsUpdate = true;
    return tex;
  }

  function addGrain(ctx, size, rnd, amount = 14) {
    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = (rnd() - 0.5) * amount * 2;
      d[i] = Math.max(0, Math.min(255, d[i] + g));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + g));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + g));
    }
    ctx.putImageData(img, 0, 0);
  }

  const textures = {
    // Clean, light-toned concrete for crisp character silhouettes
    concreteWall: makeTexture(256, (ctx, s, rnd) => {
      ctx.fillStyle = '#9aa09c';
      ctx.fillRect(0, 0, s, s);
      // Subtle poured-formwork panels
      ctx.strokeStyle = 'rgba(40,44,42,0.28)';
      ctx.lineWidth = 2;
      for (let y = 0; y < s; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(30,34,32,0.25)';
      for (let y = 32; y < s; y += 64) {
        for (let x = 32; x < s; x += 64) {
          ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      // The archive tiles a floor-level dirt gradient across the full wall
      // height. Preserve the draft pixels in source mode; the candidate uses
      // the original poured formwork and tie holes without repeated bands.
      if (sourceOnly) {
        const grad = ctx.createLinearGradient(0, s * 0.72, 0, s);
        grad.addColorStop(0, 'rgba(30,30,28,0)');
        grad.addColorStop(1, 'rgba(30,30,28,0.22)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, s * 0.72, s, s * 0.28);
      }
      addGrain(ctx, s, rnd, 12);
    }, { tileMeters: 2.5 }),

    // Concrete floor slabs
    concreteFloor: makeTexture(256, (ctx, s, rnd) => {
      ctx.fillStyle = '#6f7370';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(25,27,26,0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
      ctx.beginPath();
      ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
      ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
      ctx.stroke();
      addGrain(ctx, s, rnd, 16);
    }, { tileMeters: 3.0 }),

    // Warm industrial brick (distinct visual landmark for Press Hall / A lane)
    industrialBrick: makeTexture(256, (ctx, s, rnd) => {
      ctx.fillStyle = '#6d6962'; // mortar
      ctx.fillRect(0, 0, s, s);
      const rows = 8, cols = 4, bh = s / rows, bw = s / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (bw / 2);
        for (let c = -1; c <= cols; c++) {
          const shade = 128 + Math.floor((rnd() - 0.5) * 28);
          ctx.fillStyle = `rgb(${shade + 22}, ${shade - 18}, ${shade - 32})`;
          ctx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
        }
      }
      addGrain(ctx, s, rnd, 10);
    }, { tileMeters: 2.0 }),

    // Corrugated sheet steel with horizontal seams and rivets
    sheetMetal: makeTexture(256, (ctx, s, rnd) => {
      for (let x = 0; x < s; x += 16) {
        const g = ctx.createLinearGradient(x, 0, x + 16, 0);
        g.addColorStop(0.0, '#4d5b66');
        g.addColorStop(0.45, '#7c8f9e');
        g.addColorStop(0.85, '#3b4750');
        g.addColorStop(1.0, '#4d5b66');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 16, s);
      }
      // Horizontal seam + rivets
      ctx.fillStyle = 'rgba(20,25,30,0.45)';
      ctx.fillRect(0, s / 2 - 2, s, 4);
      ctx.fillStyle = '#a8b8c4';
      for (let x = 8; x < s; x += 32) {
        ctx.fillRect(x - 1, s / 2 - 8, 3, 3);
        ctx.fillRect(x - 1, s / 2 + 5, 3, 3);
      }
      addGrain(ctx, s, rnd, 9);
    }, { tileMeters: 2.0 }),

    // Crosshatched industrial mid grating
    metalGrate: makeTexture(256, (ctx, s, rnd) => {
      ctx.fillStyle = '#25292c';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#687178';
      ctx.lineWidth = 4;
      for (let i = 0; i <= s; i += 16) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(s, i); ctx.stroke();
      }
      ctx.strokeStyle = '#8b969e';
      ctx.lineWidth = 1;
      for (let i = 0; i <= s; i += 16) {
        ctx.beginPath(); ctx.moveTo(i - 1, 0); ctx.lineTo(i - 1, s); ctx.stroke();
      }
      addGrain(ctx, s, rnd, 8);
    }, { tileMeters: 1.5, crisp: true }),

    // Iconic Chokepoint olive-drab / steel cover crate (1.8m)
    steelCrate: makeTexture(256, (ctx, s, rnd) => {
      ctx.fillStyle = '#5c6652';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#394032';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, s - 14, s - 14);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(18, 18); ctx.lineTo(s - 18, s - 18);
      ctx.moveTo(s - 18, 18); ctx.lineTo(18, s - 18);
      ctx.stroke();
      ctx.strokeStyle = '#758268';
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, s - 40, s - 40);
      addGrain(ctx, s, rnd, 12);
    }, { tileMeters: 1.8 }),

    // Yellow/black hazard trim for Bombsite markers & stairs
    hazardFloor: makeTexture(256, (ctx, s, rnd) => {
      ctx.fillStyle = '#686b68';
      ctx.fillRect(0, 0, s, s);
      ctx.save();
      ctx.fillStyle = '#c89b28';
      ctx.fillRect(0, 0, s, 28);
      ctx.fillStyle = '#242424';
      for (let x = -s; x < s * 2; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x + 16, 0);
        ctx.lineTo(x, 28); ctx.lineTo(x - 16, 28);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      addGrain(ctx, s, rnd, 12);
    }, { tileMeters: 2.0 }),

    // Dark ceiling / catwalk trim steel
    darkSteel: makeTexture(256, (ctx, s, rnd) => {
      ctx.fillStyle = '#3c4146';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#262a2e';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      addGrain(ctx, s, rnd, 10);
    }, { tileMeters: 2.0 }),
  };

  const kit = {};
  function material(key, roughness, metalness = 0.1) {
    const mat = new THREE.MeshStandardMaterial({ map: textures[key], roughness, metalness });
    mat.name = prefix + '-' + key;
    mat.userData.tileMeters = textures[key].userData.tileMeters;
    mat.userData.cpFinish = finishes[key];
    kit[key] = mat;
  }
  material('concreteWall', .90);
  material('concreteFloor', .92);
  material('industrialBrick', .92);
  material('sheetMetal', .55, .45);
  material('metalGrate', .50, .60);
  material('steelCrate', .72, .25);
  material('hazardFloor', .85);
  material('darkSteel', .60, .40);
  return kit;
}

export { createIndustrialKit };
