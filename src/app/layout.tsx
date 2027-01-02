import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const interSans = Inter({
  variable: "--font-inter-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Amaravati Integrated Command & Control Centre",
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
      <body
        className={`${interSans.variable} antialiased bg-background text-foreground`}
        style={{ fontFamily: "var(--font-inter-sans), sans-serif" }}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
