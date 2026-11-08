import { iconImage } from "@/lib/iconImage";

// Rendered once at build time into /pwa-180.png (static export).
export const dynamic = "force-static";

export function GET() {
  return iconImage(180);
}
