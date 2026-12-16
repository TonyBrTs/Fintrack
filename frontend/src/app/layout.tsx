import { AppShell } from "@/components/layout/AppShell";
import { ThemeProvider } from "@/components/theme-provider";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { VaultProvider } from "@/contexts/VaultContext";
import { AuthModal } from "@/components/auth/AuthModal";
import { ServiceWorkerRegister } from "@/components/layout/ServiceWorkerRegister";
import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Manrope, Noto_Sans_Mono } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const interCurrency = Inter({
  variable: "--font-currency-sans",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

const notoMonoCurrency = Noto_Sans_Mono({
  variable: "--font-currency-mono",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e8edf5" },
    { media: "(prefers-color-scheme: dark)", color: "#090d16" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "FinTrack - Gestor Financiero",
  description: "Tu gestor inteligente de finanzas personales, gastos, ingresos y metas",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FinTrack",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=4", sizes: "any" },
      { url: "/favicon-32x32.png?v=4", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png?v=4", type: "image/png", sizes: "16x16" },
      { url: "/icon-192.png?v=4", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png?v=4", type: "image/png", sizes: "512x512" },
      { url: "/icon.png?v=4", type: "image/png", sizes: "512x512" },
      { url: "/logo.png?v=4", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png?v=4", sizes: "180x180" },
      { url: "/icon-512.png?v=4", sizes: "512x512" },
      { url: "/icon.png?v=4", sizes: "512x512" },
    ],
    shortcut: ["/favicon.ico?v=4"],
  },
};

import { Toaster } from "@/components/ui/sonner";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${geistMono.variable} ${interCurrency.variable} ${notoMonoCurrency.variable}`}
      suppressHydrationWarning
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-background min-h-screen transition-colors duration-300"
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <SettingsProvider>
              <VaultProvider>
                <AppShell>{children}</AppShell>
                <AuthModal />
                <Toaster position="top-right" richColors />
                <ServiceWorkerRegister />
              </VaultProvider>
            </SettingsProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
