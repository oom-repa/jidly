"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AddToShoppingButton } from "@/components/AddToShoppingButton";
import { IconCheck, IconFeather, IconPot } from "@/components/Icons";
import { LightenHistory } from "@/components/LightenHistory";
import { PageHeader } from "@/components/PageHeader";
import { ImpactCard, NutritionTable, SavingsBadge } from "@/components/Savings";
import { ServingsStepper } from "@/components/ServingsStepper";
import { PublicLinkButton } from "@/components/PublicLinkButton";
import { ShareButton } from "@/components/ShareButton";
import { SubstitutionTable } from "@/components/SubstitutionTable";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { formatIngredient, porce, recipeToText } from "@/lib/format";
import type { HistoryInput } from "@/lib/history";
import { resizeImage, type EncodedImage } from "@/lib/image-resize";
import { savingsSummary } from "@/lib/impact";
import { fetchStructured } from "@/lib/llm/client";
import { normalizeLighten } from "@/lib/llm/normalize";
import { LightenResponseSchema, type LightenResponse } from "@/lib/llm/schemas";
import { useRepo } from "@/lib/repo/provider";
import { DEFAULT_SERVINGS, scaleIngredients } from "@/lib/servings";
import { detectTimerSeconds } from "@/lib/timer-detect";

const EXAMPLE = `Smetanové kuřecí penne (4 porce)
500 g kuřecích prsou, 400 g penne, 250 ml 30% smetany ke šlehání, 50 g másla, 100 g parmazánu, 2 stroužky česneku, 200 g žampionů, sůl, pepř.
Těstoviny uvařte. Kuře nakrájejte a osmahněte na másle, přidejte žampiony a česnek, restujte 5 minut. Zalijte smetanou, vařte 10 minut, vmíchejte parmazán a těstoviny.`;

type Mode = HistoryInput["kind"];
const MODES: { id: Mode; label: string; emoji: string }[] = [
  { id: "text", label: "Text", emoji: "📝" },
  { id: "url", label: "Odkaz", emoji: "🔗" },
  { id: "photo", label: "Fotka", emoji: "📷" },
];

/** `recipeId` = uložený recept z kuchařky, kterým se předvyplní text. */
export function LightenView({ recipeId }: { recipeId?: string }) {
  const toast = useToast();
  const router = useRouter();
  const { repo } = useRepo();
  const { data: recipes, reload: reloadRecipes } = useLoad((r) => r.listRecipes(), []);
  const { data: history, reload: reloadHistory } = useLoad((r) => r.listLightenHistory(), []);
  /** Záznam historie k zobrazenému výsledku (promise: zápis může ještě běžet). */
  const historyId = useRef<Promise<string | null>>(Promise.resolve(null));
  const resultRef = useRef<HTMLElement>(null);
  const [opened, setOpened] = useState(0);
  const [mode, setMode] = useState<Mode>("text");
  const { data: stored } = useLoad((r) => (recipeId ? r.getRecipe(recipeId) : Promise.resolve(null)), [recipeId ?? ""]);
  const [typed, setText] = useState<string | null>(null);
  const text = typed ?? (stored ? recipeToText(stored) : "");
  const [url, setUrl] = useState("");
  const [image, setImage] = useState<EncodedImage | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LightenResponse | null>(null);
  const [input, setInput] = useState<HistoryInput | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [servings, setServings] = useState(DEFAULT_SERVINGS);
  const originalIngredients = result ? scaleIngredients(result.original.ingredients, result.servings, servings) : [];
  const lightenedIngredients = result ? scaleIngredients(result.lightened.ingredients, result.servings, servings) : [];

  const summary = savingsSummary(recipes ?? []);

  // Výsledek otevřený z historie je nad seznamem, posuneme na něj.
  useEffect(() => {
    if (opened) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [opened]);

  async function openHistory(id: string) {
    try {
      const entry = await repo.getLightenHistory(id);
      if (!entry) {
        toast("Záznam už v historii není", "error");
        void reloadHistory();
        return;
      }
      historyId.current = Promise.resolve(entry.id);
      setError(null);
      setResult(entry.result);
      setInput(entry.input);
      setServings(entry.servings);
      setSavedId(entry.recipe_id);
      setOpened((n) => n + 1);
    } catch {
      toast("Záznam se nepodařilo otevřít", "error");
    }
  }

  async function removeHistory(id: string) {
    if (!confirm("Smazat z historie?")) return;
    try {
      await repo.removeLightenHistory(id);
    } catch {
      toast("Smazání se nepovedlo", "error");
    }
    void reloadHistory();
  }

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      setImage(await resizeImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fotku se nepodařilo načíst.");
    }
  }

  async function lighten() {
    setBusy(true);
    setError(null);
    setResult(null);
    setSavedId(null);
    setProgress(0);
    const body =
      mode === "text"
        ? { recipe_text: text }
        : mode === "url"
          ? { url: url.trim() }
          : { image: image && { media_type: image.media_type, data: image.data } };
    try {
      const raw = await fetchStructured("/api/llm/lighten", body, LightenResponseSchema, setProgress);
      if (!raw.is_recipe || raw.lightened.ingredients.length === 0)
        throw new Error("V tomhle jsme žádný recept nenašli. Zkuste jiný odkaz, ostřejší fotku, nebo napište název jídla či celý recept.");
      const lightened = normalizeLighten(raw);
      setResult(lightened);
      // Recept z kuchařky si nechá svůj počet porcí, jinak začínáme na 4.
      const startServings = mode === "text" && stored && typed === null ? stored.servings : DEFAULT_SERVINGS;
      setServings(startServings);
      const source: HistoryInput = {
        kind: mode,
        original: mode === "text" ? text : mode === "url" ? `Recept z odkazu: ${url.trim()}` : "Recept z fotky",
        url: mode === "url" ? url.trim() : null,
      };
      setInput(source);
      historyId.current = repo.addLightenHistory({ input: source, result: lightened, servings: startServings }).catch((e) => {
        console.error("Odlehčení se nepodařilo zapsat do historie", e); // výsledek je vidět i bez ní
        return null;
      });
      void historyId.current.then(() => reloadHistory());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odlehčení selhalo.");
    } finally {
      setBusy(false);
    }
  }

  async function save(): Promise<string | null> {
    if (!result || !input) return null;
    if (savedId) return savedId;
    const saved = await repo.saveRecipe({
      title: `${result.title} (odlehčený)`,
      description: `Odlehčená verze, ušetří ~${result.total_kcal_saved_per_serving} kcal na porci.`,
      servings,
      time_min: result.time_min,
      kcal_estimate: result.lightened.kcal_per_serving,
      source: "lightened",
      lightening: {
        original_text: input.original,
        original_kcal_per_serving: result.original.kcal_per_serving,
        original_ingredients: originalIngredients,
        substitutions: result.substitutions,
        total_kcal_saved_per_serving: result.total_kcal_saved_per_serving,
        original_nutrition: result.original.nutrition,
        lightened_nutrition: result.lightened.nutrition,
        input_kind: input.kind,
        source_url: input.url,
        original_estimated: result.original_estimated,
        base_servings: result.servings,
      },
      ingredients: lightenedIngredients,
      steps: result.lightened.steps.map((s) => ({
        text: s.text,
        timer_seconds: s.timer_seconds ?? detectTimerSeconds(s.text),
      })),
    }).catch(() => null);
    if (!saved) {
      toast("Uložení se nepovedlo. Recept je možná moc dlouhý, nebo máte účet plný.", "error");
      return null;
    }
    setSavedId(saved.id);
    void reloadRecipes();
    void historyId.current
      .then((id) => (id ? repo.linkLightenHistory(id, saved.id) : undefined))
      .then(() => reloadHistory())
      .catch((e) => console.error("Uložení se nepodařilo poznamenat do historie", e));
    toast("Uloženo do Mých receptů");
    return saved.id;
  }

  const ready =
    mode === "text" ? text.trim().length >= 3 : mode === "url" ? /^https?:\/\/\S+\.\S+/.test(url.trim()) : image !== null;

  return (
    <>
      <PageHeader title="Odlehčit recept" subtitle="Oblíbené jídlo zůstane, kalorie půjdou dolů. Stačí název jídla, nebo vložte recept, odkaz či fotku." />

      {summary.count > 0 && (
        <Link href="/kucharka?odlehcene=1" className="card mb-4 flex items-center gap-3" data-testid="savings-summary">
          <span className="text-3xl" aria-hidden>
            🏅
          </span>
          <span className="text-sm">
            Odlehčili jste už <b>{summary.count}</b> {summary.count === 1 ? "recept" : summary.count < 5 ? "recepty" : "receptů"},
            v průměru <b className="text-basil">−{summary.avgSaved} kcal</b> na porci.
          </span>
        </Link>
      )}

      <section className="card mb-4 flex flex-col gap-3">
        <div role="tablist" aria-label="Jak vložit recept" className="bg-surface-2 grid grid-cols-3 gap-1 rounded-full p-1">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-full py-2 text-sm font-extrabold transition ${
                mode === m.id ? "bg-surface text-tomato shadow" : "text-muted"
              }`}
              data-testid={`mode-${m.id}`}
            >
              <span aria-hidden>{m.emoji}</span> {m.label}
            </button>
          ))}
        </div>

        {mode === "text" && (
          <label>
            <span className="label">Název jídla nebo celý recept</span>
            <textarea
              className="input min-h-44 resize-y"
              placeholder="Třeba „svíčková“ nebo „guláš“. Nebo vložte svůj recept: suroviny s množstvím a postup."
              value={text}
              onChange={(e) => setText(e.target.value)}
              data-testid="recipe-text"
            />
          </label>
        )}
        {mode === "url" && (
          <label>
            <span className="label">Odkaz na recept</span>
            <input
              type="url"
              inputMode="url"
              className="input"
              placeholder="https://www.recepty.cz/…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              data-testid="recipe-url"
            />
            <span className="text-muted mt-1 block text-xs">Funguje s běžnými receptovými weby i blogy.</span>
          </label>
        )}
        {mode === "photo" && (
          <div className="flex flex-col gap-2">
            <span className="label">Fotka receptu</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickPhoto(e.target.files?.[0])}
              data-testid="recipe-photo"
            />
            {image ? (
              <button type="button" onClick={() => fileRef.current?.click()} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- náhled z prohlížeče (data URL) */}
                <img src={image.preview} alt="Vybraná fotka receptu" className="border-line max-h-64 w-full rounded-2xl border object-contain" />
                <span className="text-muted mt-1 block text-xs underline">Vybrat jinou fotku</span>
              </button>
            ) : (
              <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
                📷 Vyfotit nebo vybrat fotku
              </button>
            )}
            <span className="text-muted text-xs">Stránka z kuchařky, kartička od babičky nebo screenshot z webu.</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary flex-1"
            disabled={busy || !ready}
            onClick={lighten}
            data-testid="lighten-button"
          >
            <IconFeather /> {busy ? (progress ? "Odlehčuji…" : mode === "url" ? "Načítám stránku…" : "Analyzuji recept…") : "Odlehčit"}
          </button>
          {mode === "text" && (
            <button type="button" className="btn-ghost btn-sm" onClick={() => setText(EXAMPLE)}>
              Vložit ukázku
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="bg-danger-soft text-danger mb-4 rounded-2xl p-4 text-sm font-semibold" role="alert">
          {error}
        </div>
      )}
      {busy && (
        <div className="card flex h-48 flex-col items-center justify-center gap-2" aria-busy>
          <span className="animate-spin text-4xl" aria-hidden>
            🥗
          </span>
          <p className="text-muted text-sm font-bold">
            {progress ? "Hledám lehčí suroviny a počítám kalorie…" : "Čtu recept…"}
          </p>
        </div>
      )}

      {result && (
        <section ref={resultRef} className="animate-pop flex scroll-mt-4 flex-col gap-4" aria-label="Výsledek" data-testid="lighten-result">
          <h2 className="h1 text-center">{result.title}</h2>
          <SavingsBadge
            original={result.original.kcal_per_serving}
            lightened={result.lightened.kcal_per_serving}
            saved={result.total_kcal_saved_per_serving}
            servings={servings}
          />
          {/* Po uložení má recept pevný počet porcí, další změna by se do něj nepropsala → uloží se jako nový. */}
          <ServingsStepper
            value={servings}
            base={result.servings}
            onChange={(n) => {
              setServings(n);
              setSavedId(null);
            }}
          />

          <div className="flex flex-wrap gap-2">
            {savedId ? (
              <Link href={`/kucharka/${savedId}`} className="btn-secondary flex-1">
                <IconCheck width={18} height={18} /> V Mých receptech
              </Link>
            ) : (
              <button type="button" className="btn-primary flex-1" onClick={save} data-testid="save-lightened">
                Uložit recept
              </button>
            )}
            <AddToShoppingButton ingredients={lightenedIngredients} servings={servings} label="Nákupní seznam" className="btn-secondary flex-1" />
            <ShareButton
              className="btn-secondary flex-1"
              recipe={{
                title: result.title,
                servings,
                ingredients: lightenedIngredients,
                steps: result.lightened.steps,
                time_min: result.time_min,
                kcal: result.lightened.kcal_per_serving,
                savings: { original_kcal: result.original.kcal_per_serving, saved_kcal: result.total_kcal_saved_per_serving },
                base_servings: result.servings,
              }}
            />
            <PublicLinkButton className="btn-ghost btn-sm w-full" />
          </div>

          <div className="card overflow-x-auto">
            <h2 className="mb-2 text-lg font-black">Co jsme vyměnili</h2>
            <SubstitutionTable rows={result.substitutions} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card">
              <h2 className="label">Původní</h2>
              <p className="mb-2 font-black" data-testid="original-title">
                {result.original_title}
              </p>
              {result.original_estimated && (
                <p className="bg-surface-2 text-muted mb-2 rounded-xl px-3 py-2 text-xs font-bold" data-testid="original-estimated">
                  Odhad běžné receptury, ne váš recept.
                </p>
              )}
              <ul className="flex flex-col gap-1 text-sm">
                {originalIngredients.map((i, idx) => (
                  <li key={idx}>{formatIngredient(i)}</li>
                ))}
              </ul>
              <p className="text-muted mt-3 text-sm font-bold">~{result.original.kcal_per_serving} kcal/porci</p>
            </div>
            <div className="card border-basil/40">
              <h2 className="label text-basil">Odlehčená ({porce(servings)})</h2>
              <p className="mb-2 font-black">{result.title}</p>
              <ul className="flex flex-col gap-1 text-sm">
                {lightenedIngredients.map((i, idx) => (
                  <li key={idx}>{formatIngredient(i)}</li>
                ))}
              </ul>
              <p className="text-basil mt-3 text-sm font-bold">~{result.lightened.kcal_per_serving} kcal/porci</p>
            </div>
          </div>

          <div className="card">
            <h2 className="mb-1 text-lg font-black">Nutriční hodnoty</h2>
            <NutritionTable original={result.original.nutrition} lightened={result.lightened.nutrition} />
          </div>

          <ImpactCard savedPerServing={result.total_kcal_saved_per_serving} />

          <div className="card">
            <h2 className="mb-2 text-lg font-black">Postup odlehčené verze</h2>
            <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
              {result.lightened.steps.map((s, idx) => (
                <li key={idx}>{s.text}</li>
              ))}
            </ol>
            <button
              type="button"
              className="btn-ghost btn-sm mt-3 -ml-3"
              onClick={async () => {
                const id = await save();
                if (id) router.push(`/varit/${id}`);
              }}
            >
              <IconPot width={18} height={18} /> Vařit krok po kroku nahlas
            </button>
          </div>
          <p className="text-muted text-center text-xs">Kalorie a živiny jsou odhady AI, ne přesná nutriční data.</p>
        </section>
      )}

      <LightenHistory items={history ?? []} disabled={busy} onOpen={openHistory} onRemove={removeHistory} />
    </>
  );
}
