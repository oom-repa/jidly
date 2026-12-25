import { APP_NAME, DEFAULT_FEEDBACK_REPO } from "./feedback";
import { GITHUB_TIMEOUT_MS } from "./feedback-limit";

/** Založí issue v soukromém repu zpětné vazby; bez tokenu nebo při chybě vrátí null. */
export async function createFeedbackIssue(issue: { title: string; body: string }): Promise<string | null> {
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
      body: JSON.stringify({ ...issue, labels: [APP_NAME] }),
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
