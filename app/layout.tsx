import type { Metadata } from "next";
import { Familjen_Grotesk, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ThemeProvider } from "@/components/theme-provider";
import ClickSpark from "@/components/click-spark";
import { PersonJsonLd } from "@/components/person-json-ld";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const familjen = Familjen_Grotesk({
  subsets: ["latin"],
  variable: "--font-familjen",
  weight: "variable",
  display: "swap",
});

const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-plex",
  weight: "variable",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: "variable",
  preload: false,
  display: "swap",
});

const siteTitle = "Er. Bikash Basaula | Backend Software Engineer";
const siteDescription =
  "Portfolio of Er. Bikash Basaula - backend engineer building secure, scalable systems with Node.js, TypeScript, PostgreSQL, Redis, AWS, and Stripe.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  authors: [{ name: "Er. Bikash Basaula", url: "https://github.com/beekashn" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Er. Bikash Basaula",
    title: siteTitle,
    description: siteDescription,
    locale: "en_US",
    images: [{ url: "/images/portraits/bikash.png?v=2", width: 822, height: 822, alt: "Bikash Basaula" }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/images/portraits/bikash.png?v=2"],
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
      suppressHydrationWarning
      className={`${familjen.variable} ${plex.variable} ${jetbrains.variable} [&.lenis]:h-auto [&.lenis_body]:h-auto [&.lenis-stopped:not(.lenis-autoToggle)]:overflow-clip [&.lenis_[data-lenis-prevent]]:overscroll-contain [&.lenis-smooth_iframe]:pointer-events-none`}
    >
      <body suppressHydrationWarning>
        <PersonJsonLd />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="beekashn-theme">
          <ClickSpark sparkColor="#e7854e">{children}</ClickSpark>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
