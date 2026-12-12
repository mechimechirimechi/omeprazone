import type { Metadata, Viewport } from "next";
import { Pixelify_Sans, Silkscreen } from "next/font/google";
import { GAME_TITLE } from "@/lib/config";
import "./globals.css";

// Font teks isi/HUD: Pixelify Sans (OFL) — satu berkas variabel, subset latin, dipreload.
const pixelifySans = Pixelify_Sans({
  subsets: ["latin"],
  variable: "--font-pixel-ui",
  display: "swap",
  preload: true,
});

// Font judul pendek saja: Silkscreen (OFL) — tidak dipreload.
const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-pixel-judul",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: GAME_TITLE,
  icons: {
    icon: [
      { url: "/favicon.ico?v=2", sizes: "64x64", type: "image/x-icon" },
      { url: "/assets/ui/icon-64.png?v=2", sizes: "64x64", type: "image/png" },
      { url: "/assets/ui/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/assets/ui/icon-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: "/assets/ui/icon-192.png?v=2",
  },
  appleWebApp: {
    capable: true,
    title: GAME_TITLE,
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#3250bb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${pixelifySans.variable} ${silkscreen.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
