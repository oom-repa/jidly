import { porce } from "@/lib/format";
import { MAX_SERVINGS } from "@/lib/servings";

/** Volba porcí minus / plus. Když se liší od receptu, připomene, že postup a náhrady se nepřepočítávají. */
export function ServingsStepper({ value, base, onChange }: { value: number; base: number; onChange: (n: number) => void }) {
  const btn = "btn-secondary h-11 w-11 shrink-0 p-0 text-2xl leading-none";
  return (
    <div className="card" data-testid="servings-stepper">
      <div className="flex items-center justify-between gap-3">
        <span className="font-black">Počet porcí</span>
        <div className="flex items-center gap-3">
          <button type="button" className={btn} aria-label="Méně porcí" disabled={value <= 1} onClick={() => onChange(value - 1)}>
            −
          </button>
          <span className="min-w-8 text-center text-2xl font-black" aria-live="polite" data-testid="servings-value">
            {value}
          </span>
          <button type="button" className={btn} aria-label="Více porcí" disabled={value >= MAX_SERVINGS} onClick={() => onChange(value + 1)}>
            +
          </button>
        </div>
      </div>
      {value !== base && (
        <p className="text-muted mt-2 text-xs">
          Suroviny jsou přepočítané. Množství zmíněná v postupu a v náhradách platí pro {porce(base)}.
        </p>
      )}
    </div>
  );
}
