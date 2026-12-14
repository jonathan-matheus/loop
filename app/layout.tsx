import type { Metadata, Viewport } from "next";
import { Anton, Fraunces, Geist, Geist_Mono, Permanent_Marker } from "next/font/google";
import TabBar from "@/components/TabBar";
import LegacyData from "@/components/LegacyData";
import ServiceWorker from "@/components/ServiceWorker";
import SyncStatus from "@/components/SyncStatus";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

// Marker handwriting for habit names and the month, like the whiteboard.
const marker = Permanent_Marker({ variable: "--font-marker", weight: "400", subsets: ["latin"] });

// Only for the exported image (templates Vibrante, Editorial, Terminal, Foto): not preloaded,
// the browser fetches them when the canvas asks (document.fonts.load).
const condensed = Anton({ variable: "--font-condensed", weight: "400", subsets: ["latin"], preload: false });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], preload: false });
const serif = Fraunces({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"], preload: false });

export const metadata: Metadata = {
  title: "Loop · Planejamento mensal",
  description: "Roda mensal de hábitos: verde fez, vermelho falhou.",
  appleWebApp: { capable: true, title: "Loop", statusBarStyle: "default" },
  icons: { icon: "/pwa-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#111317" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${marker.variable} ${condensed.variable} ${serif.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <div className="mx-auto w-full max-w-5xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28">
          <LegacyData />
          {children}
        </div>
        <SyncStatus />
        <TabBar />
        <ServiceWorker />
      </body>
    </html>
  );
}
