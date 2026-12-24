import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "David's winter hunt",
  description: "A five-stop winter office hunt for David.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07101f",
};

const langBoot = `try{var l=localStorage.getItem('hunt-lang');document.documentElement.dataset.lang=l==='hy'?'hy':'en';document.documentElement.lang=l==='hy'?'hy':'en'}catch(e){document.documentElement.dataset.lang='en'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: langBoot }} />
        {children}
      </body>
    </html>
  );
}
