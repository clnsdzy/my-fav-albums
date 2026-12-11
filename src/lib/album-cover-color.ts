export function getAlbumCoverHue(image: HTMLImageElement): number | undefined {
  const size = 36;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return;

  let pixels: Uint8ClampedArray;
  try {
    context.drawImage(image, 0, 0, size, size);
    pixels = context.getImageData(0, 0, size, size).data;
  } catch {
    return;
  }

  const bandSize = 10;
  const bands = new Float64Array(360 / bandSize);
  let colorfulPixels = 0;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    if (pixels[offset + 3] < 128) continue;
    const red = pixels[offset];
    const green = pixels[offset + 1];
    const blue = pixels[offset + 2];
    const maximum = Math.max(red, green, blue);
    const chroma = maximum - Math.min(red, green, blue);
    if (maximum < 45 || chroma < 20) continue;

    const sector = maximum === red ? (green - blue) / chroma
      : maximum === green ? 2 + (blue - red) / chroma
      : 4 + (red - green) / chroma;
    const hue = (sector * 60 + 360) % 360;
    bands[Math.round(hue / bandSize) % bands.length] += Math.sqrt(chroma / 255);
    colorfulPixels++;
  }

  if (colorfulPixels < size * size * 0.04) return;

  // Include adjacent hues so similar shades contribute to the same accent.
  let bestBand = 0;
  let bestScore = 0;
  for (let index = 0; index < bands.length; index++) {
    const previous = bands[(index + bands.length - 1) % bands.length];
    const next = bands[(index + 1) % bands.length];
    const score = bands[index] + 0.55 * (previous + next);
    if (score <= bestScore) continue;
    bestBand = index;
    bestScore = score;
  }
  return bestBand * bandSize;
}
