import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Celá appka jen pro přihlášené; veřejný je jen health (přihlašovací stránky a /api/auth jsou veřejné samy).
export default function proxy(request: NextRequest) {
  return auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: ["/api/health"],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};
