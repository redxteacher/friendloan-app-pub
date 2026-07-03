import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./Providers";
import { Sidebar } from "@/components/Sidebar";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "ระบบเงินกลางแฟลตมหาภพภูมิฯ",
  description: "ระบบจัดการค่าใช้จ่ายและเงินกลางแฟลตมหาภพภูมิฯ",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#fafafa] dark:bg-gray-950 text-gray-900 dark:text-gray-100`}>
        <Providers>
          <div className="min-h-screen">
            <Sidebar />
            <main className="flex-1 lg:ml-64 p-4 lg:p-8">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}