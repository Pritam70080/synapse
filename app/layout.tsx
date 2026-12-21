import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Provider } from "@/components/providers/provider";
import { Toaster } from "@/components/ui/sonner"

const interHeading = Inter({subsets:['latin'],variable:'--font-heading'});

const outfit = Outfit({subsets:['latin'],variable:'--font-sans'});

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
    default: "Synapse",
    template: "%s | Synapse",
  },
  description:
    "Chat with free AI models, upload PDFs, and get grounded answers with page citations using Synapse.",
  applicationName: "Synapse",
  authors: [{ name: "Pritam" }],
  creator: "Pritam",
  publisher: "Synapse",
  keywords: [
    "AI chat",
    "RAG",
    "PDF chat",
    "OpenRouter",
    "pgvector",
    "multi-model AI",
  ],
  category: "technology",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://synapse-ten-weld.vercel.app",
  ),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "Synapse",
    title: "Synapse - Grounded Multi-Model AI Chat",
    description:
      "Chat with free AI models and grounded PDF knowledge, with source and page citations.",
    images: [
      {
        url: "/opengraph-image.webp",
        width: 1920,
        height: 1080,
        alt: "Synapse AI chat workspace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Synapse - Grounded Multi-Model AI Chat",
    description:
      "Chat with free AI models and grounded PDF knowledge, with source and page citations.",
    images: ["/opengraph-image.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", outfit.variable, interHeading.variable)}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <Provider>
          {children}
          <Toaster 
          position="top-right"
          />
        </Provider>
      </body>
    </html>
  );
}
