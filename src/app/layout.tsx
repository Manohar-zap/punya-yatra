import type { Metadata, Viewport } from "next";
import {
  Yatra_One,
  Tiro_Devanagari_Sanskrit,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Providers } from "@/components/Providers";
import "./globals.css";

const yatraOne = Yatra_One({
  weight: "400",
  subsets: ["latin", "devanagari"],
  variable: "--font-yatra-one",
  display: "swap",
});

const tiroSanskrit = Tiro_Devanagari_Sanskrit({
  weight: ["400"],
  subsets: ["latin", "devanagari"],
  variable: "--font-tiro-sanskrit",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://punya-yatra-alpha.vercel.app"),
  title: "Punya Yatra · पुण्य यात्रा — Sacred Pilgrimage Tracker",
  description:
    "Track 44 sacred pilgrimage circuits (12 Jyotirlingas, Shakti Peethas, Char Dham, Sapta Puri, Pancha Sarovar & more), plan multi-circuit yatras, discover nearby shrines, and earn shareable badges.",
  keywords: [
    "Hindu pilgrimage tracker",
    "12 Jyotirlingas",
    "Shakti Peethas",
    "Char Dham",
    "Sapta Puri",
    "Pancha Sarovar",
    "Punya Yatra",
    "Bharat temples",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "Punya Yatra",
    title: "Punya Yatra · पुण्य यात्रा — Sacred Pilgrimage Tracker",
    description:
      "Choose your sacred path (Shiva, Vishnu, Brahma & more), track 44 pilgrimage circuits across Bharat & beyond, plan multi-stop yatras, and earn shareable badges.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Punya Yatra · पुण्य यात्रा",
    description:
      "Track 44 sacred pilgrimage circuits, plan multi-circuit yatras, and unlock shareable achievement seals.",
  },
};

export const viewport: Viewport = {
  themeColor: "#24090e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${yatraOne.variable} ${tiroSanskrit.variable} ${plusJakarta.variable}`}
    >
      <body className="antialiased selection:bg-[#FF9933]/30 selection:text-[#FDF4DF]">
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
