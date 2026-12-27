// Inspect the transparent weapon layer before applying a backdrop or guides.
// Only the outside silhouette matters here. A straight seam inside a weapon
// or the opening of a sight is not evidence of a clipped sprite.
export function findCutEdges(canvas) {
  const {width, height} = canvas;
  if (!width || !height) return [];
  const {data} = canvas.getContext('2d').getImageData(0, 0, width, height);
  const left = new Int32Array(height), right = new Int32Array(height);
  const top = new Int32Array(width).fill(-1), bottom = new Int32Array(width).fill(-1);
  for (let y = 0, i = 3; y < height; y++) {
    let first = -1, last = -1;
    for (let x = 0; x < width; x++, i += 4) {
      if (data[i] < 128) continue;
      if (first === -1) first = x;
      last = x;
      if (top[x] === -1) top[x] = y;
      bottom[x] = y;
    }
    left[y] = first;
    right[y] = last;
  }

  const edges = [];
  const unit = Math.min(width, height);
  const minRun = Math.max(10, Math.round(unit * .06));
  const gutter = Math.max(2, Math.round(unit * .003));
  const depth = Math.max(3, Math.round(unit * .018));

  function scan(contour, vertical, inward) {
    const limit = vertical ? width : height;
    const step = inward * (vertical ? 4 : width * 4);
    for (let start = 0, end; start < contour.length; start = end) {
      const pos = contour[start];
      end = start + 1;
      while (end < contour.length && contour[end] === pos) end++;
      const length = end - start;
      // Sleeves exiting at the viewport border are intentionally cropped.
      if (length < minRun || pos < gutter || pos >= limit - gutter) continue;
      if (pos + inward * depth < 0 || pos + inward * depth >= limit) continue;

      // Require an abrupt alpha step backed by a substantial opaque area.
      // This rejects feathered shadows and narrow sight posts.
      let hard = 0;
      for (let p = start; p < end; p++) {
        const i = 4 * (vertical ? p * width + pos : pos * width + p) + 3;
        if (data[i] - data[i - step] >= 128 && data[i + step * depth] >= 192) hard++;
      }
      if (hard < .75 * length) continue;

      // Rank long, sharp runs that extend to the screen edge first. This
      // score is a review hint, since a straight prop can also qualify.
      const touches = start <= gutter || end >= contour.length - gutter;
      const confidence = .5 * Math.min(1, length / (2 * minRun)) + .35 * hard / length + (touches ? .15 : 0);
      const line = inward > 0 ? pos : pos + 1;
      edges.push(vertical
        ? {x1:line, y1:start, x2:line, y2:end, confidence}
        : {x1:start, y1:line, x2:end, y2:line, confidence});
    }
  }
  scan(left, true, 1);
  scan(right, true, -1);
  scan(top, false, 1);
  scan(bottom, false, -1);
  return edges.sort((a, b) => b.confidence - a.confidence);
}
