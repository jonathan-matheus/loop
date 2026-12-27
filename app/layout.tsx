import type { Metadata, Viewport } from "next";
import { Anton, Fraunces, Geist, Geist_Mono, Inter, Permanent_Marker } from "next/font/google";
import AppFrame from "@/components/AppFrame";
import TabBar from "@/components/TabBar";
import LegacyData from "@/components/LegacyData";
import ServiceWorker from "@/components/ServiceWorker";
import SyncStatus from "@/components/SyncStatus";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

// Only for the exported image (lib/exportImage.ts): not preloaded, the browser
// fetches them when the canvas asks (document.fonts.load).
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], preload: false });
const marker = Permanent_Marker({ variable: "--font-marker", weight: "400", subsets: ["latin"], preload: false });
const condensed = Anton({ variable: "--font-condensed", weight: "400", subsets: ["latin"], preload: false });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], preload: false });
const serif = Fraunces({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"], preload: false });

export const metadata: Metadata = {
  title: "Loop · Planejamento mensal",
  description: "Roda mensal de hábitos: verde fez, vermelho falhou.",
  appleWebApp: { capable: true, title: "Loop", statusBarStyle: "default" },
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/pwa-192.png", sizes: "192x192", type: "image/png" }], apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fefdfc" },
    { media: "(prefers-color-scheme: dark)", color: "#1e1d1c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${geistSans.variable} ${marker.variable} ${condensed.variable} ${serif.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AppFrame>
          <LegacyData />
          {children}
        </AppFrame>
        <SyncStatus />
        <TabBar />
        <ServiceWorker />
      </body>
    </html>
  );
}
