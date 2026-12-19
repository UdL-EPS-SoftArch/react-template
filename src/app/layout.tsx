import type { Metadata } from "next";
import { Unbounded, Manrope } from "next/font/google";
import "./globals.css";
import Navbar from "@/app/components/navbar";
import NightSky from "@/app/components/ui-kit/nightSky";
import {AuthProvider} from "@/app/components/authentication";

const heading = Unbounded({
  variable: "--font-heading",
  subsets: ["latin"],
});

const body = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VibeCheck",
  description: "Discover and join student nights and events.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body suppressHydrationWarning className="antialiased">
         <AuthProvider>
            <NightSky />
            <Navbar />
            {children}
        </AuthProvider>
      </body>
    </html>
  );
}
