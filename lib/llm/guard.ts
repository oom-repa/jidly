import { AiLimitError, reserveAiCall } from "@/lib/ai-limit";
import type { AppUser } from "@/lib/account";
import { currentUser } from "@/lib/auth";

export const UNVERIFIED_MESSAGE = "Nejdřív prosím potvrďte svůj e-mail. Odkaz pošleme znovu v menu Další → Účet.";

/** AI jen pro přihlášené s potvrzeným e-mailem; vrací uživatele, nebo odpověď s chybou. */
export async function requireAiUser(): Promise<AppUser | Response> {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Nepřihlášený uživatel" }, { status: 401 });
  if (!user.emailVerified) return Response.json({ error: UNVERIFIED_MESSAGE }, { status: 403 });
  return user;
}

/** Započte volání do denních stropů; vrací odpověď s chybou, nebo null. */
export async function takeAiCall(userId: string): Promise<Response | null> {
  try {
    await reserveAiCall(userId);
    return null;
  } catch (error) {
    if (error instanceof AiLimitError) return Response.json({ error: error.message }, { status: 429 });
    throw error;
  }
}
