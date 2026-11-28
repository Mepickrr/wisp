import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const deva = Noto_Sans_Devanagari({ variable: "--font-deva", subsets: ["devanagari"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "Wisp — Learn the Hanuman Chalisa",
  description: "Learn the Hanuman Chalisa one line at a time: listen, understand, recite and remember.",
};
export const viewport: Viewport = { themeColor: "#faf6ee" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${deva.variable} antialiased`}>
        <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 text-sm">
          <Link href="/" className="font-semibold tracking-wide text-terracotta">wisp</Link>
          <nav className="flex gap-4 text-muted">
            <Link href="/learn" className="hover:text-ink">Learn</Link>
            <Link href="/recite" className="hover:text-ink">Recite</Link>
            <Link href="/progress" className="hover:text-ink">Progress</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-3xl px-4 pb-24">{children}</main>
      </body>
    </html>
  );
}
