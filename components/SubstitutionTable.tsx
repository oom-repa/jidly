import type { Substitution } from "@/lib/types";

export function SubstitutionTable({ rows }: { rows: Substitution[] }) {
  if (rows.length === 0) return <p className="text-muted text-sm">Žádné náhrady – recept je už lehký.</p>;
  return (
    <table className="w-full min-w-[32rem] border-collapse text-sm" data-testid="substitution-table">
      <thead>
        <tr className="text-muted border-line border-b text-left text-xs tracking-wide uppercase">
          <th className="py-2 pr-3">Původně</th>
          <th className="py-2 pr-3">Náhrada</th>
          <th className="py-2 pr-3 text-right whitespace-nowrap">Ušetří / porci</th>
          <th className="py-2">Chuť a konzistence</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s, i) => (
          <tr key={i} className="border-line border-b align-top last:border-0">
            <td className="py-2 pr-3 font-bold">{s.original}</td>
            <td className="text-basil py-2 pr-3 font-bold">{s.replacement}</td>
            <td className="py-2 pr-3 text-right font-black whitespace-nowrap">−{s.kcal_saved_per_serving} kcal</td>
            <td className="text-muted py-2">{s.note}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
