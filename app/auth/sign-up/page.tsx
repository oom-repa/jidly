import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { isGoogleLogin } from "@/lib/google-login";

export const metadata: Metadata = { title: "Založit účet" };

export default function SignUpPage() {
  return <AuthForm mode="sign-up" google={isGoogleLogin()} />;
}
