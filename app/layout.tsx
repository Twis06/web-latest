import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import "./globals.css";
import { profile } from "@/content/cv";

const mona = Mona_Sans({ subsets: ["latin"], variable: "--font-mona", display: "swap" });

export const metadata: Metadata = {
  title: profile.name,
  description:
    "CV of Peiyang (Ben) Li: robotics, reinforcement learning and embedded systems at Northwestern University.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9e9e7" },
    { media: "(prefers-color-scheme: dark)", color: "#161615" },
  ],
};

// Runs before paint so the stored or system theme never flashes. Same key as the photography site.
const themeScript = `try{var t=localStorage.getItem("portfolio-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={mona.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <noscript>
          {/* Without scripts every project is laid out and the machines, as stills, link to them. */}
          <style>{".project{display:grid!important;margin-bottom:64px}.panels{margin-top:40px}.stage__ctl{display:none}"}</style>
        </noscript>
      </head>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
