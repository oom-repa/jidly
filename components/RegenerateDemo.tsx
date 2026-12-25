"use client";

import { useState } from "react";
import { useRepo } from "@/lib/repo/provider";

/** Tlačítko „Přegenerovat demo data“ (stránka O testovací verzi, jen pro demo účet). */
export function RegenerateDemoButton() {
  const { repo } = useRepo();
  const [state, setState] = useState<"idle" | "pending" | "done" | "error">("idle");

  async function run() {
    if (!window.confirm("Smazat všechna data demo účtu a nahrát výchozí ukázku znovu?")) return;
    setState("pending");
    try {
      await repo.regenerateDemoData();
      setState("done");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" className="btn-secondary" disabled={state === "pending"} onClick={run} data-testid="regenerate-demo">
        {state === "pending" ? "Přegenerovávám…" : "Přegenerovat demo data"}
      </button>
      {state === "done" && <p className="text-basil text-sm font-bold">Hotovo, demo je ve výchozím stavu.</p>}
      {state === "error" && <p className="text-danger text-sm font-bold">Nepovedlo se, zkuste to prosím znovu.</p>}
    </div>
  );
}
