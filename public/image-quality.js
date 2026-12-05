// Technical checks on a small sample. These do not measure anyone's appearance.
export function assessImageQuality({ width, height, pixels }) {
  let visible = 0;
  let dark = 0;
  let bright = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    visible++;
    const luminance = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
    if (luminance < 40) dark++;
    if (luminance > 242) bright++;
  }
  const resolution = Math.min(width, height) >= 480 ? 'adequate' : 'low';
  let lighting = 'balanced';
  if (!visible) lighting = 'unknown';
  else if (dark / visible >= 0.75) lighting = 'dark';
  else if (bright / visible >= 0.9) lighting = 'bright';
  return { width, height, resolution, lighting };
}
