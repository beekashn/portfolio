import type { Metadata } from "next";
import { DM_Mono, Lora, Syne, Great_Vibes } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { PersonJsonLd } from "@/components/person-json-ld";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  weight: ["400", "500", "600", "700", "800"],
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  variable: "--font-dm-mono",
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  variable: "--font-signature",
  weight: ["400"],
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
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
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
      className={`h-full antialiased ${syne.variable} ${dmMono.variable} ${lora.variable} ${greatVibes.variable}`}
    >
      <body suppressHydrationWarning className="min-h-full bg-background font-sans text-foreground transition-colors duration-300">
        <PersonJsonLd />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="beekashn-theme">
          {children}
        </ThemeProvider>
        <noscript>
          <style>{`[data-reveal],[data-hero="fade"],[data-project-module]{visibility:visible!important}`}</style>
        </noscript>
      </body>
    </html>
  );
}
