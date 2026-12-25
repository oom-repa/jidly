import { authEmail } from "@/lib/auth-emails";
import { signupCapReached } from "@/lib/auth-limit";
import { db } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo-account";
import { sendEmail } from "@/lib/email";
import { verifyWebhook, type NeonAuthWebhookEvent } from "@/lib/neon-auth-webhook";
import { SIGNUP_CLOSED_MESSAGE, isSignupClosed } from "@/lib/signup";
import { sendOnce } from "@/lib/webhook-once";

// Blokující webhook Neon Auth. user.before_create = nouzová brzda a denní strop registrací (Neon Auth má
// veřejnou adresu, kontrolu v app/api/auth jde obejít). send.magic_link = české e-maily k účtu.
export async function POST(request: Request) {
  const rawBody = await request.text();
  let event: NeonAuthWebhookEvent;
  try {
    event = await verifyWebhook(rawBody, request.headers);
  } catch (error) {
    console.error("neon-auth-webhook:", error);
    return Response.json({ error: "Neplatný podpis" }, { status: 401 });
  }
  const email = String(event.user?.email ?? "");

  if (event.event_type === "send.magic_link") {
    if (isDemoEmail(email)) return Response.json({}); // ukázkový účet nemá schránku
    const mail = authEmail(String(event.event_data?.link_type ?? ""), String(event.event_data?.link_url ?? ""));
    if (!mail || !email) return Response.json({ error: "Neznámý typ odkazu" }, { status: 400 });
    try {
      await sendOnce(db(), event.event_id, () => sendEmail(email, mail));
      return Response.json({});
    } catch (error) {
      console.error("neon-auth-webhook: e-mail se neodeslal", error);
      return Response.json({ error: "E-mail se neodeslal" }, { status: 502 });
    }
  }

  if (event.event_type !== "user.before_create") return Response.json({});

  // Ukázkový účet zakládá jen scripts/demo-account.mjs při nasazení.
  if (isDemoEmail(email)) {
    return Response.json({ allowed: false, error_message: "S ukázkovým účtem to nejde", error_code: "DEMO_ACCOUNT" });
  }
  if (isSignupClosed() || (await signupCapReached(db()))) {
    return Response.json({ allowed: false, error_message: SIGNUP_CLOSED_MESSAGE, error_code: "SIGNUP_CLOSED" });
  }
  return Response.json({ allowed: true });
}
