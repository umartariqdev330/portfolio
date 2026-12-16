import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { FloatingChatLauncher } from "@/components/chat/chat-launcher";
import { CommandPalette } from "@/components/command/command-palette";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { JsonLd } from "@/components/json-ld";
import { Providers } from "@/components/providers";
import { themeScript } from "@/lib/theme";
import { personal } from "@/data/personal";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/Geist-Variable.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  preload: false,
});

const title = `${personal.name} | ${personal.role}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: `%s | ${personal.name}` },
  description: personal.seoDescription,
  applicationName: personal.name,
  authors: [{ name: personal.name, url: siteUrl }],
  creator: personal.name,
  keywords: [
    "AI Engineer",
    "AI Product Engineer",
    "AI Researcher",
    "Full Stack Developer",
    "Generative AI",
    "Agentic AI",
    "RAG",
    "LLM",
    "NLP",
    "AI Automation",
    "Machine Learning",
    "AI Agents",
    "Multi-Agent Systems",
    "Deep Learning",
    personal.name,
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: personal.name,
    title,
    description: personal.seoDescription,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title, description: personal.seoDescription },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f4f5f7",
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Light by default. suppressHydrationWarning: themeScript may switch data-theme before React hydrates.
    <html
      lang="en"
      data-scroll-behavior="smooth"
      data-theme="light"
      data-theme-pref="light"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body id="top" className="min-h-dvh overflow-x-clip">
        <a
          href="#main"
          className="sr-only z-[60] rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <Providers>
          <Navbar />
          <main id="main">{children}</main>
          <Footer />
          {/* The assistant only appears once a Gemini key is configured. */}
          {process.env.GEMINI_API_KEY && <FloatingChatLauncher />}
          <CommandPalette chatEnabled={Boolean(process.env.GEMINI_API_KEY)} />
        </Providers>
        <JsonLd />
        {process.env.VERCEL === "1" && <Analytics />}
      </body>
    </html>
  );
}
