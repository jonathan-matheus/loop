/** The Loop mark: two open rings, like the 270° wheel. Drawn in a 24×24 box, stroke only. */
export const LOGO_RINGS = ["M12 3a9 9 0 1 1-9 9", "M12 8.5a3.5 3.5 0 1 1-3.5 3.5"];
export const LOGO_STROKE = 3;

/**
 * The app icon: the red mark on the app's light background. The mark stays inside
 * the central 80% circle, so Android can crop the icon ("maskable") without cutting it.
 */
export function iconSvg(): string {
  const rings = LOGO_RINGS.map((d) => `<path d="${d}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#fefdfc"/><g transform="translate(200 200) scale(13.5) translate(-12 -12)" fill="none" stroke="#cf4332" stroke-width="${LOGO_STROKE}" stroke-linecap="round">${rings}</g></svg>`;
}

export function iconDataUri(): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(iconSvg())}`;
}
