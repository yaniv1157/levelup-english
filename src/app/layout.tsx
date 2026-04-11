import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Header } from "@/components/Header";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { InstallPrompt } from "@/components/InstallPrompt";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | LevelUp",
    default: "LevelUp — Practice English with Real People",
  },
  description:
    "Find language partners at your level, have real conversations, and level up your English. Free video calls, adaptive placement test, and CEFR-leveled content.",
  keywords: [
    "learn English",
    "practice English",
    "language exchange",
    "English conversation",
    "CEFR levels",
    "speaking practice",
    "language partner",
    "free English practice",
    "video call English",
    "placement test",
  ],
  authors: [{ name: "LevelUp" }],
  creator: "LevelUp",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://levelup-english.com"
  ),
  openGraph: {
    title: "LevelUp — Practice English with Real People",
    description:
      "Find language partners at your level and have real conversations. Free video calls, adaptive placement test, and CEFR-leveled content.",
    type: "website",
    siteName: "LevelUp",
    locale: "en_US",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "LevelUp — Practice English with Real People",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LevelUp — Practice English with Real People",
    description:
      "Find language partners at your level and have real conversations.",
    images: ["/og-image.png"],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "LevelUp",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#FF4438",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ServiceWorkerRegistration />
        <Header />
        <main className="flex-1">{children}</main>
        <InstallPrompt />
        <footer
          className="text-center"
          style={{
            backgroundColor: "#F5F6F9",
            padding: "24px",
            fontSize: "14px",
            color: "#515164",
          }}
        >
          &copy; 2026 LevelUp &middot; All rights reserved
        </footer>
      </body>
    </html>
  );
}
