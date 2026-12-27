/** Linear sRGB before transfer, clipping or rounding, for gamut checks. */
export function oklchToLinearRgb(l: number, c: number, h: number) {
  const radians = h * Math.PI / 180, a = c * Math.cos(radians), b = c * Math.sin(radians);
  const ll = l + 0.3963377774 * a + 0.2158037573 * b;
  const mm = l - 0.1055613458 * a - 0.0638541728 * b;
  const ss = l - 0.0894841775 * a - 1.291485548 * b;
  return {
    r: 4.0767416621 * ll ** 3 - 3.3077115913 * mm ** 3 + 0.2309699292 * ss ** 3,
    g: -1.2684380046 * ll ** 3 + 2.6097574011 * mm ** 3 - 0.3413193965 * ss ** 3,
    b: -0.0041960863 * ll ** 3 - 0.7034186147 * mm ** 3 + 1.707614701 * ss ** 3,
  };
}
