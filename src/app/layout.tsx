import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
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
      <body
        className={`${geistSans.variable} antialiased bg-background text-foreground`}
        style={{ fontFamily: "var(--font-geist-sans), sans-serif" }}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
