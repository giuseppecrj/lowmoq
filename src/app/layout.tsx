import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { BatchRfqBar } from "@/components/BatchRfqBar";
import { ShortlistBar } from "@/components/ShortlistBar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lowmoq.org"),
  title: {
    default: "LOWMOQ — US small-batch hardware manufacturers",
    template: "%s",
  },
  description:
    "Compare US shops and manufacturing networks by process, published minimum order, and lead time. Confirm unpublished minimums with the shop.",
  applicationName: "LOWMOQ",
  alternates: { canonical: "https://lowmoq.org/" },
  openGraph: {
    title: "LOWMOQ — US small-batch hardware manufacturers",
    description: "Compare US shops and manufacturing networks by process, published minimum order, and lead time.",
    url: "https://lowmoq.org/",
    siteName: "LOWMOQ",
    type: "website",
    images: [{ url: "https://lowmoq.org/og.png", width: 1200, height: 630, alt: "LOWMOQ" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "LOWMOQ — US small-batch hardware manufacturers",
    description: "Compare US shops and manufacturing networks by process, published minimum order, and lead time.",
    images: ["https://lowmoq.org/og.png"],
  },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
        <ShortlistBar />
        <BatchRfqBar />
      </body>
    </html>
  );
}
