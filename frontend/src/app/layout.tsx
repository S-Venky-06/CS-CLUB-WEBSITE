import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { AuthProvider } from "@/components/providers/AuthProvider";
import PressLight from "@/components/site/PressLight";
import "./globals.css";

// One file each, covering every weight. They load after the styles, so on a slow connection the text appears sooner.
const inter = Inter({ variable: "--font-body", subsets: ["latin"], display: "swap", preload: false });
const spaceGrotesk = Space_Grotesk({ variable: "--font-title", subsets: ["latin"], display: "swap", preload: false });

const description =
  "The student cybersecurity club at Geethanjali College of Engineering and Technology. Workshops, capture-the-flag contests and Cyber Congress.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://cs-club-website-ochre.vercel.app"),
  title: { default: "Cybersecurity Club of GCET", template: "%s | Cybersecurity Club of GCET" },
  description,
  keywords: ["Cybersecurity Club", "GCET", "Geethanjali College", "ethical hacking", "CTF", "Cyber Congress"],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Cybersecurity Club of GCET",
    images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "Cybersecurity Club of GCET" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0A0710",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-paper focus:px-4 focus:py-2 focus:font-semibold focus:text-ink"
        >
          Skip to main content
        </a>
        <AuthProvider>{children}</AuthProvider>
        <PressLight />
      </body>
    </html>
  );
}
