import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/PageHeader";
import { totalLimit } from "@/lib/ai-limit";
import { currentUser } from "@/lib/auth";
import { isAdmin, loadOverview } from "@/lib/overview";

export const metadata: Metadata = { title: "Přehled testování", robots: { index: false } };

/** Jen pro provozovatele (ADMIN_EMAILS); ostatním se tváří, že neexistuje. */
export default async function OverviewPage() {
  if (!isAdmin(await currentUser())) notFound();
  const { accounts, days, ai } = await loadOverview();
  const count = (test: (a: (typeof accounts)[number]) => boolean) => accounts.filter(test).length;
  const limit = totalLimit();
  return (
    <>
      <PageHeader title="Přehled testování" subtitle="Bez ukázkového účtu a ukázkových dat." />
      <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Účtů" value={accounts.length} />
        <Stat label="Potvrzený e-mail" value={count((a) => a.verified)} />
        <Stat label="Odlehčilo vlastní recept" value={count((a) => a.lightened > 0)} />
        <Stat label="Dovařilo" value={count((a) => a.cooked > 0)} />
      </dl>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <Table title="Registrace po dnech" head={["Den", "Počet"]} rows={days.map((d) => [d.day, d.n])} />
        <Table title={`Volání AI (strop ${limit} denně)`} head={["Den", "Počet"]} rows={ai.map((d) => [d.day, d.n >= limit ? `${d.n} (vyčerpáno)` : d.n])} />
      </div>
      <Table
        title="Účty"
        head={["E-mail", "Od", "Přišel z", "Odlehčení", "Recepty", "Dovařeno", "👍", "👎", "AI"]}
        rows={accounts.map((a) => [
          a.verified ? a.email : `${a.email} (nepotvrzený)`,
          a.registered,
          a.ref ?? "",
          a.lightened,
          a.recipes,
          a.cooked,
          a.thumbs_up,
          a.thumbs_down,
          a.ai_calls,
        ])}
      />
      <p className="text-muted mt-3 text-xs">
        Odlehčení se počítá z historie (nejvýš 30 posledních, smazaná chybí). „Dovařeno“ = kolikrát člověk po vaření odpověděl na „Povedlo se?“.
      </p>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card py-3">
      <dt className="text-muted text-xs font-bold">{label}</dt>
      <dd className="text-3xl font-black">{value}</dd>
    </div>
  );
}

function Table({ title, head, rows }: { title: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <section className="card overflow-x-auto">
      <h2 className="mb-2 text-lg font-black">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-muted text-sm">Zatím nic.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-muted text-left text-xs">
              {head.map((h) => (
                <th key={h} className="py-1 pr-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-line border-t">
                {row.map((cell, j) => (
                  <td key={j} className="py-1 pr-3 whitespace-nowrap">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
