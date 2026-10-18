import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RepoProvider } from "@/lib/repo/provider";
import { AppShell } from "@/components/AppShell";
import { PwaRegister } from "@/components/PwaRegister";
import { ToastProvider } from "@/components/Toast";

export const metadata: Metadata = {
  title: { default: "Jídly", template: "%s · Jídly" },
  description: "Kuchařka naruby: recepty ze surovin doma, odlehčení receptu a hands-free vaření.",
  applicationName: "Jídly",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Jídly" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#e4572e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs">
      <body>
        <RepoProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </RepoProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
