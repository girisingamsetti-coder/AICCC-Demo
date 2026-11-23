import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "APCRDA - AICCC | E&S Forms Project Tracker",
  description:
    "Andhra Pradesh Capital Region Development Authority - AICCC Dashboard for E&S Forms Daily & Cumulative Level-Wise Project Tracking.",
  keywords: [
    "APCRDA",
    "AICCC",
    "Amaravati",
    "E&S Forms",
    "Project Tracker",
    "Dashboard",
  ],
  authors: [{ name: "APCRDA" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Load Playfair Display via link tag (avoids Turbopack next/font issue) */}
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500;1,600;1,700&display=swap"
          rel="stylesheet"
        />
        <style>{`:root { --font-playfair: 'Playfair Display', Georgia, serif; }`}</style>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
        style={{ fontFamily: "var(--font-geist-sans), var(--font-geist-mono), 'Playfair Display', Georgia, serif" }}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
