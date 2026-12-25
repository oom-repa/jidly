"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { ResendVerification } from "@/components/ResendVerification";
import { useToast } from "@/components/Toast";
import { FormError, PasswordField } from "@/components/auth-ui";
import { authClient } from "@/lib/auth-client";
import { authErrorText } from "@/lib/auth-errors";
import { useRepo } from "@/lib/repo/provider";

export function AccountView({ email, name, verified, demo }: { email: string; name: string; verified: boolean; demo: boolean }) {
  const { signOut } = useRepo();
  return (
    <>
      <PageHeader title="Účet" subtitle={demo ? "Sdílený ukázkový účet" : name} />
      <div className="flex flex-col gap-4">
        <section className="card flex flex-col gap-3">
          <p>
            <span className="label">E-mail</span>
            <b className="break-all">{email}</b>
          </p>
          {!verified && (
            <>
              <p className="bg-butter-soft rounded-2xl p-3 text-sm">
                E-mail ještě není potvrzený. Bez potvrzení nejde odlehčovat recepty ani navrhovat jídla.
              </p>
              <ResendVerification email={email} />
            </>
          )}
          <button type="button" className="btn-secondary" onClick={signOut} data-testid="sign-out">
            Odhlásit se
          </button>
        </section>
        {demo ? (
          <section className="card flex flex-col gap-3">
            <p className="text-sm">Tenhle účet používají všichni. Heslo změnit ani účet smazat nejde.</p>
            <Link href="/auth/sign-up" className="btn-primary">
              Založit vlastní účet
            </Link>
          </section>
        ) : (
          <>
            <ChangePassword />
            <DeleteData />
            <DeleteAccount />
          </>
        )}
        <Link href="/udaje" className="text-muted text-center text-sm underline">
          Zpracování údajů
        </Link>
      </div>
    </>
  );
}

function ChangePassword() {
  const toast = useToast();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.changePassword({
        currentPassword: String(form.get("current")),
        newPassword: String(form.get("new")),
        revokeOtherSessions: true,
      });
      if (error) throw error;
      element.reset();
      toast("Heslo je změněné, ostatní zařízení jsme odhlásili");
    } catch (e) {
      setError(authErrorText(e));
    }
    setPending(false);
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-3">
      <h2 className="text-lg font-black">Změna hesla</h2>
      <PasswordField name="current" label="Současné heslo" />
      <PasswordField name="new" label="Nové heslo (aspoň 8 znaků)" isNew />
      <FormError>{error}</FormError>
      <button className="btn-secondary" disabled={pending}>
        {pending ? "Ukládám…" : "Změnit heslo"}
      </button>
    </form>
  );
}

function DeleteData() {
  const { repo } = useRepo();
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function run() {
    if (!confirm("Smazat všechny recepty, historii, spíž i nákup? Nejde to vrátit.")) return;
    setPending(true);
    try {
      await repo.deleteMyData();
      toast("Data jsou smazaná");
    } catch {
      toast("Smazání se nepovedlo", "error");
    }
    setPending(false);
  }

  return (
    <section className="card flex flex-col gap-3">
      <h2 className="text-lg font-black">Začít znovu</h2>
      <p className="text-muted text-sm">Smaže recepty, historii odlehčení, spíž a nákupní seznam. Účet zůstane.</p>
      <button type="button" className="btn-secondary" disabled={pending} onClick={run} data-testid="delete-data">
        {pending ? "Mažu…" : "Smazat moje data"}
      </button>
    </section>
  );
}

function DeleteAccount() {
  const { repo } = useRepo();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    if (!confirm("Opravdu smazat účet i všechna data? Nejde to vrátit.")) return;
    setPending(true);
    setError("");
    try {
      const refused = await repo.deleteMyAccount(password);
      if (refused) {
        setError(refused);
        setPending(false);
        return;
      }
      await authClient.signOut().catch(() => undefined); // účet už neexistuje, jde jen o cookies
      window.location.replace("/");
    } catch {
      setError("Smazání se nepovedlo, zkuste to prosím znovu.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="card border-danger/40 flex flex-col gap-3" data-testid="delete-account">
      <h2 className="text-lg font-black">Smazat účet</h2>
      <p className="text-muted text-sm">
        Smaže účet i všechna data. Text zpětné vazby, kterou jste poslali, zůstane bez vašeho jména a e-mailu.
      </p>
      <PasswordField name="password" label="Heslo pro potvrzení" />
      <FormError>{error}</FormError>
      <button className="btn-secondary text-danger" disabled={pending}>
        {pending ? "Mažu…" : "Smazat účet"}
      </button>
    </form>
  );
}
