import { cookies } from "next/headers";
import { after } from "next/server";
import { eq, sql } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo-account";
import {
  FeedbackInputSchema,
  REF_COOKIE,
  cleanRef,
  issueBody,
  issueTitle,
  type FeedbackRecord,
} from "@/lib/feedback";
import { sendEmail } from "@/lib/email";
import { CONFIRM_DAILY_LIMIT, SUPPORT_FROM, confirmationMail, emailIn, issueNumber } from "@/lib/feedback-confirm";
import { createFeedbackIssue } from "@/lib/feedback-issue";
import { feedback, pantryItems } from "@/lib/schema";
import { takeFeedbackSlot } from "@/lib/feedback-limit";

/**
 * Zpětná vazba (i od nepřihlášených): uloží se do tabulky `feedback` a založí se issue
 * v soukromém repu FEEDBACK_GITHUB_REPO. Token FEEDBACK_GITHUB_TOKEN zůstává jen na serveru;
 * bez něj se zpětná vazba jen uloží do databáze.
 */
export async function POST(request: Request) {
  const parsed = FeedbackInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: "Neplatná data" }, { status: 400 });
  const input = parsed.data;
  if (input.kind !== "rating" && !input.message) {
    return Response.json({ ok: false, error: "Napište prosím pár slov." }, { status: 400 });
  }

  const user = await currentUser().catch(() => null);
  const limited = await takeFeedbackSlot(db(), request.headers, user?.id);
  if (limited) return Response.json({ ok: false, error: limited }, { status: 429 });
  const ref = cleanRef((await cookies()).get(REF_COOKIE)?.value);
  let pantryCount: number | null = null;
  if (user) {
    const [row] = await db()
      .select({ n: sql<number>`count(*)::int` })
      .from(pantryItems)
      .where(eq(pantryItems.userId, user.id));
    pantryCount = row?.n ?? 0;
  }

  const record: FeedbackRecord = {
    ...input,
    ref,
    user_email: user?.email ?? null,
    role: user ? (isDemoEmail(user.email) ? "demo účet" : "uživatel") : null,
    app_version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? process.env.APP_VERSION ?? "dev",
    pantry_count: pantryCount,
  };

  const [saved] = await db()
    .insert(feedback)
    .values({
      kind: record.kind,
      topic: record.topic ?? null,
      subject: record.subject ?? null,
      rating: record.rating ?? null,
      reason: record.reason ?? null,
      message: record.message ?? null,
      author: record.author ?? null,
      ref,
      userId: user?.id ?? null,
      userEmail: record.user_email,
      pageUrl: record.page_url ?? null,
      appVersion: record.app_version,
      userAgent: record.user_agent ?? null,
      viewport: record.viewport ?? null,
      lastError: record.last_error ?? null,
      pantryCount,
    })
    .returning({ id: feedback.id });

  const issueUrl = await createFeedbackIssue({ title: issueTitle(record), body: issueBody(record) });
  if (issueUrl) await db().update(feedback).set({ githubIssueUrl: issueUrl }).where(eq(feedback.id, saved.id));

  const to = emailIn(input.author);
  const number = issueNumber(issueUrl);
  if (to && number) after(() => confirm(to, number));

  return Response.json({ ok: true });
}

/** Potvrzení na e-mail, který člověk sám napsal do „Kdo jste“. Chyba hlášení neshodí, jen se zapíše do logu. */
async function confirm(to: string, number: number) {
  try {
    const [row] = await db()
      .select({ n: sql<number>`count(*)::int` })
      .from(feedback)
      .where(sql`position(${to} in lower(${feedback.author})) > 0 AND ${feedback.createdAt} > now() - interval '1 day'`);
    if ((row?.n ?? 0) > CONFIRM_DAILY_LIMIT) return;
    await sendEmail(to, confirmationMail(number), SUPPORT_FROM);
  } catch (error) {
    console.error("Zpětná vazba: potvrzení se nepodařilo odeslat", error);
  }
}
