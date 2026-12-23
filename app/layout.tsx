import type { Metadata } from "next";
import { Newsreader, Inter } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/app/components/Sidebar";

// Both fonts are downloaded and self-hosted at build time by next/font.
// No CDN calls at runtime; both are SIL Open Font License.
const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OpenComOS — Personal Company OS",
  description:
    "A left-panel workspace where AI agents run your company: group chat, GitHub operations, business launch plans, and a full audit trail.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${newsreader.variable} ${inter.variable}`}>
      <body className="font-body antialiased">
        <div className="flex h-dvh overflow-hidden">
          <Sidebar />
          <main className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
