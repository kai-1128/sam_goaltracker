import type { Metadata, Viewport } from "next";
import { Shell } from "@/components/shell";
import { fontVariables } from "./fonts";
import { startupImages } from "./startup-images";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "sam's goal tracker", template: "%s · sam's goal tracker" },
  description: "a little corner of the internet",
  applicationName: "sam's goal tracker",
  appleWebApp: { capable: true, title: "sam's", statusBarStyle: "black-translucent", startupImage: startupImages },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#090909",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
