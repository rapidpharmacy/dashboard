import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Rapid Relief Pharmacy — Inventory & Management Dashboard",
  description: "Pharmacy Inventory System built with Next.js, MongoDB Atlas, and Vercel (PKR).",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased bg-[#F6F8FA] text-slate-900`}>
        {children}
      </body>
    </html>
  );
}
