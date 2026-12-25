import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { currentUser } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo-account-public";
import { googleErrorText, isGoogleLogin } from "@/lib/google-login";

export const metadata: Metadata = { title: "Přihlášení" };

/** ?overeno=1 = návrat z potvrzovacího e-mailu, ?heslo=1 = po nastavení nového hesla. */
export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { overeno, heslo, google, error } = await searchParams;
  if (overeno && error) return <AuthForm mode="sign-in" notice="Odkaz už neplatí. Přihlaste se a nechte si poslat nový." noticeIsError />;
  if (overeno) {
    const user = await currentUser();
    if (user && !isDemoEmail(user.email)) redirect("/odlehci");
    return <AuthForm mode="sign-in" notice="E-mail je potvrzený. Teď se přihlaste." />;
  }
  if (google && error) return <AuthForm mode="sign-in" google={isGoogleLogin()} notice={googleErrorText(String(error))} noticeIsError />;
  return <AuthForm mode="sign-in" google={isGoogleLogin()} notice={heslo ? "Nové heslo platí. Přihlaste se s ním." : undefined} />;
}
