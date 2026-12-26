import type { Metadata, Viewport } from "next";
import { DM_Mono, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://alphasage-app.eastasia.cloudapp.azure.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AlphaSage — Investment Intelligence Platform",
  description:
    "Track Indian (NSE/BSE) and US equities, analyze portfolio risk, follow market news, and explore source-backed research in one clean workspace.",
  openGraph: {
    title: "AlphaSage — Research smarter. Move with clarity.",
    description:
      "Track Indian (NSE/BSE) and US equities, analyze portfolio risk, set price alerts, and explore source-backed research. Try the live demo instantly.",
    url: "/",
    siteName: "AlphaSage",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/og-preview.png",
        width: 1200,
        height: 630,
        alt: "AlphaSage — Investment Intelligence Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AlphaSage — Research smarter. Move with clarity.",
    description:
      "Track Indian (NSE/BSE) and US equities, portfolio risk, curated news & smart alerts in one sleek workspace.",
    images: ["/og-preview.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#04070d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${dmMono.variable}`} data-theme="dark">
      <body>{children}</body>
    </html>
  );
}
