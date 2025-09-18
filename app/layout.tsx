import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "AlMusaaId.AI - AI Email Assistant | Save 1 Hour Every Day",
  description: "AI-powered email assistant that automatically categorizes emails, drafts responses in your tone, and manages meeting follow-ups. Start your free trial today.",
  keywords: "email assistant, AI email, Gmail integration, email automation, productivity tool, AlMusaaId",
  openGraph: {
    title: "AlMusaaId.AI - AI Email Assistant",
    description: "Save 1 hour every day with AI-powered email management",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
