import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Instrument_Sans, Newsreader } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif", display: "swap", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "Student Performance", template: "%s · Student Performance" },
  description: "Turns marks, attendance and topic scores into explained, personalised study plans for students and faculty.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Light by default. Dark only if the visitor picked it with the toggle (saved in localStorage).
const themeScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <Nav />
        <main className="container">{children}</main>
        <footer className="footer">
          <div className="footer-inner">
            <span>B.Sc. (PCM + Computer Science), semester 3 · sample of 50 students</span>
            <span><Link href="/methodology" style={{ color: "inherit" }}>How recommendations are made</Link> · <Link href="/data" style={{ color: "inherit" }}>Data</Link></span>
          </div>
        </footer>
      </body>
    </html>
  );
}
