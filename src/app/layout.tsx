import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Student Performance Assistant",
  description: "Turns marks, attendance and topic scores into explained, personalised recommendations.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Light by default. Dark only if the visitor picked it with the toggle (saved in localStorage).
const themeScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <Nav />
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
