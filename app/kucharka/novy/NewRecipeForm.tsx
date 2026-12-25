"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconArrowLeft } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/Toast";
import { useRepo } from "@/lib/repo/provider";
import { detectTimerSeconds } from "@/lib/timer-detect";
import type { Ingredient } from "@/lib/types";

/** "200 g mouky" → {amount:200, unit:'g', name:'mouky'}; "2 vejce" → {amount:2, unit:null, name:'vejce'}; "sůl" → jen název */
export function parseIngredientLine(line: string): Ingredient | null {
  const t = line.trim().replace(/^[-•*]\s*/, "");
  if (!t) return null;
  const m = t.match(/^(\d+(?:[.,]\d+)?)\s*([a-zA-Zá-žÁ-Ž%.]+)?\s+(.+)$/);
  if (!m) return { name: t, amount: null, unit: null };
  const amount = parseFloat(m[1].replace(",", "."));
  const unitCandidate = m[2] ?? null;
  const KNOWN = ["g", "kg", "ml", "l", "dl", "ks", "lžíce", "lžice", "lžička", "lzicka", "hrst", "špetka", "stroužky", "stroužek", "plátky", "balení", "konzerva", "šálek", "hrnek"];
  if (unitCandidate && KNOWN.includes(unitCandidate.toLowerCase())) {
    return { name: m[3].trim(), amount, unit: unitCandidate };
  }
  return { name: [unitCandidate, m[3]].filter(Boolean).join(" ").trim(), amount, unit: null };
}

export function NewRecipeForm() {
  const router = useRouter();
  const toast = useToast();
  const { repo } = useRepo();
  const [title, setTitle] = useState("");
  const [servings, setServings] = useState(4);
  const [time, setTime] = useState("");
  const [kcal, setKcal] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [steps, setSteps] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await repo.saveRecipe({
        title: title.trim(),
        description: null,
        servings,
        time_min: time ? Number(time) : null,
        kcal_estimate: kcal ? Number(kcal) : null,
        source: "manual",
        lightening: null,
        ingredients: ingredients
          .split("\n")
          .map(parseIngredientLine)
          .filter((i): i is Ingredient => i !== null),
        steps: steps
          .split(/\n+/)
          .map((s) => s.trim().replace(/^\d+[.)]\s*/, ""))
          .filter(Boolean)
          .map((text) => ({ text, timer_seconds: detectTimerSeconds(text) })),
      });
      toast("Recept uložen");
      router.replace(`/kucharka/${saved.id}`);
    } catch {
      toast("Uložení se nepovedlo. Recept je možná moc dlouhý, nebo máte účet plný.", "error");
      setBusy(false);
    }
  }

  return (
    <>
      <Link href="/kucharka" className="btn-ghost btn-sm -ml-3 mb-2">
        <IconArrowLeft width={18} height={18} /> Moje recepty
      </Link>
      <PageHeader title="Nový recept" subtitle="Ručně založený recept do Mých receptů." />
      <form onSubmit={submit} className="card flex flex-col gap-3">
        <label>
          <span className="label">Název</span>
          <input className="input" required maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label>
            <span className="label">Porce</span>
            <input
              className="input"
              type="number"
              min={1}
              max={50}
              value={servings}
              onChange={(e) => setServings(Number(e.target.value) || 1)}
            />
          </label>
          <label>
            <span className="label">Minut</span>
            <input className="input" type="number" min={0} value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <label>
            <span className="label">kcal/porci</span>
            <input className="input" type="number" min={0} value={kcal} onChange={(e) => setKcal(e.target.value)} />
          </label>
        </div>
        <label>
          <span className="label">Ingredience (jedna na řádek, např. „200 g rýže“)</span>
          <textarea
            className="input min-h-32"
            required
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
          />
        </label>
        <label>
          <span className="label">Postup (jeden krok na řádek)</span>
          <textarea className="input min-h-40" required value={steps} onChange={(e) => setSteps(e.target.value)} />
        </label>
        <p className="text-muted text-xs">Kroky s časem („vař 10 minut“) dostanou v režimu vaření časovač automaticky.</p>
        <button className="btn-primary" disabled={busy}>
          {busy ? "Ukládám…" : "Uložit recept"}
        </button>
      </form>
    </>
  );
}
