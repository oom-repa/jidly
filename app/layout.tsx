import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { RepoProvider } from "@/lib/repo/provider";
import { AppShell } from "@/components/AppShell";
import { FeedbackButton } from "@/components/Feedback";
import { PwaRegister } from "@/components/PwaRegister";
import { ToastProvider } from "@/components/Toast";
import { currentUser } from "@/lib/auth";
import { ensureDemoData } from "@/lib/demo-data";
import { REF_COOKIE, cleanRef } from "@/lib/feedback";

export const metadata: Metadata = {
  title: { default: "Nutrimation", template: "%s · Nutrimation" },
  description: "Odlehčí jakýkoliv recept: vložte text, odkaz nebo fotku a AI vrátí zdravější verzi oblíbeného jídla s ušetřenými kaloriemi.",
  applicationName: "Nutrimation",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Nutrimation" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#1f7a5a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  // Stránky si data načítají až v prohlížeči, takže ukázková data stačí založit tady.
  if (user) await ensureDemoData(user, cleanRef((await cookies()).get(REF_COOKIE)?.value));
  return (
    <html lang="cs">
      <body>
        <RepoProvider user={user && { id: user.id, email: user.email }}>
          <ToastProvider>
            <AppShell>{children}</AppShell>
            <FeedbackButton />
          </ToastProvider>
        </RepoProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
