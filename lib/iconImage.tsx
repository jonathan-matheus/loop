import { ImageResponse } from "next/og";
import { iconDataUri } from "./iconSvg";

/** PNG of the app icon at a given size (used by icon, apple-icon and the PWA icons). */
export function iconImage(size: number) {
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={iconDataUri()} width={size} height={size} alt="" />
    ),
    { width: size, height: size },
  );
}
