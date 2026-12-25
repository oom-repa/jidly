import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountView } from "./AccountView";
import { hasPassword } from "@/lib/account";
import { currentUser } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo-account-public";

export const metadata: Metadata = { title: "Účet" };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/sign-in");
  return (
    <AccountView
      email={user.email}
      name={user.name}
      verified={user.emailVerified}
      demo={isDemoEmail(user.email)}
      hasPassword={await hasPassword(user.id)}
    />
  );
}
