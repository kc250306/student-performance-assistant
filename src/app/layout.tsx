import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Performance Assistant",
  description: "AI-enabled learning assistant that turns marks, attendance and topic scores into explained, personalised recommendations.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <div className="nav-inner">
            <Link href="/" className="brand"><span className="brand-dot">SP</span>Student Performance Assistant</Link>
            <Link href="/students" className="link">Students</Link>
            <Link href="/faculty" className="link">Faculty dashboard</Link>
            <Link href="/data" className="link">Data</Link>
            <Link href="/methodology" className="link">Methodology</Link>
          </div>
        </nav>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
