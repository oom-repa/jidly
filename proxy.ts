import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Celá appka jen pro přihlášené; veřejné jsou jen úvodní stránka (přesně „/“), O testovací verzi, Zpracování údajů, health, zpětná vazba (i od nepřihlášených) a webhook Neon Auth, ověřený podpisem (přihlašovací stránky a /api/auth jsou veřejné samy).
export default function proxy(request: NextRequest) {
  return auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: ["/", "/o-demu", "/udaje", "/api/health", "/api/neon-auth-webhook", "/api/feedback"],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};
