import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border py-6 text-center text-sm text-muted">
          &copy; {new Date().getFullYear()} LevelUp &middot; All rights reserved
        </footer>
      </body>
    </html>
  );
}
