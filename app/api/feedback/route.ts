import { cookies } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo-account";
import {
  APP_NAME,
  DEFAULT_FEEDBACK_REPO,
  FeedbackInputSchema,
  REF_COOKIE,
  cleanRef,
  issueBody,
  issueTitle,
  type FeedbackRecord,
} from "@/lib/feedback";
import { feedback, pantryItems } from "@/lib/schema";
import { GITHUB_TIMEOUT_MS, takeFeedbackSlot } from "@/lib/feedback-limit";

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

  const issueUrl = await createIssue(record);
  if (issueUrl) await db().update(feedback).set({ githubIssueUrl: issueUrl }).where(eq(feedback.id, saved.id));

  return Response.json({ ok: true });
}

async function createIssue(record: FeedbackRecord): Promise<string | null> {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || DEFAULT_FEEDBACK_REPO;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": APP_NAME,
      },
      body: JSON.stringify({ title: issueTitle(record), body: issueBody(record), labels: [APP_NAME] }),
    });
    if (!res.ok) {
      console.error("Zpětná vazba: issue se nepodařilo založit", res.status, await res.text());
      return null;
    }
    return ((await res.json()) as { html_url?: string }).html_url ?? null;
  } catch (error) {
    console.error("Zpětná vazba: GitHub nedostupný", error);
    return null;
  }
}
