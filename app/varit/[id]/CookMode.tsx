"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  IconArrowLeft,
  IconArrowRight,
  IconMic,
  IconRepeat,
  IconSpeaker,
  IconTimer,
  IconX,
} from "@/components/Icons";
import { ThumbsRating } from "@/components/Feedback";
import { UsedUpPanel } from "@/components/UsedUpPanel";
import { useLoad } from "@/hooks/useLoad";
import { useSpeechRecognition, useSpeechSynthesis, type VoiceCommand } from "@/hooks/useSpeech";
import { useCountdown } from "@/hooks/useTimer";
import { useWakeLock } from "@/hooks/useWakeLock";
import { askedThisVisit, markAsked } from "@/lib/feedback-client";
import { formatDuration, formatIngredient, humanDuration } from "@/lib/format";
import { scaleIngredients } from "@/lib/servings";
import { ingredientsForStep } from "@/lib/step-ingredients";
import { detectTimerSeconds } from "@/lib/timer-detect";

export function CookMode({ id, servings }: { id: string; servings: number | null }) {
  const router = useRouter();
  const { data: stored, loading } = useLoad((r) => r.getRecipe(id), [id]);
  // Suroviny na počet porcí zvolený v detailu receptu.
  const recipe = useMemo(
    () => stored && servings ? { ...stored, ingredients: scaleIngredients(stored.ingredients, stored.servings, servings) } : stored,
    [stored, servings],
  );
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0); // 0 = přehled ingrediencí, 1..n kroky, n+1 hotovo
  const [showIngredients, setShowIngredients] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [ttsOn, setTtsOn] = useState(true);
  // „Povedlo se?“ po dovaření: nejvýš jednou za návštěvu, jde zavřít.
  const [askCooked, setAskCooked] = useState<boolean | null>(null);

  const steps = useMemo(() => recipe?.steps ?? [], [recipe]);
  const total = steps.length;
  const isOverview = index === 0;
  const isDone = index === total + 1;
  const step = !isOverview && !isDone ? steps[index - 1] : null;
  const stepTimer = step ? (step.timer_seconds ?? detectTimerSeconds(step.text)) : null;
  const stepIngredients = useMemo(
    () => (step && recipe ? ingredientsForStep(step.text, recipe.ingredients) : []),
    [step, recipe],
  );

  const { active: wakeActive, supported: wakeSupported } = useWakeLock(started);
  const tts = useSpeechSynthesis();
  const { timer, start: startTimer, cancel: cancelTimer, addSeconds } = useCountdown(() => {
    if (ttsOn) tts.speak("Časovač doběhl.");
  });

  const textForIndex = useCallback(
    (i: number) => {
      if (!recipe) return "";
      if (i === 0) {
        return `${recipe.title}. Budete potřebovat: ${recipe.ingredients.map(formatIngredient).join(", ")}. Řekněte další.`;
      }
      if (i === total + 1) return "Hotovo. Dobrou chuť!";
      const s = steps[i - 1];
      const t = s.timer_seconds ?? detectTimerSeconds(s.text);
      return `Krok ${i} z ${total}. ${s.text}${t ? " Můžete spustit časovač." : ""}`;
    },
    [recipe, steps, total],
  );

  const speakIndex = useCallback(
    (i: number) => {
      if (!ttsOn) return;
      tts.speak(textForIndex(i));
    },
    [tts, textForIndex, ttsOn],
  );

  const goTo = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(total + 1, i));
      if (clamped === total + 1 && askCooked === null) {
        setAskCooked(!askedThisVisit("cook_done"));
        markAsked("cook_done");
      }
      setIndex(clamped);
      setShowIngredients(false);
      speakIndex(clamped);
    },
    [total, speakIndex, askCooked],
  );

  const indexRef = useRef(index);
  const stepTimerRef = useRef(stepTimer);
  useEffect(() => {
    indexRef.current = index;
    stepTimerRef.current = stepTimer;
  });

  const handleCommand = useCallback(
    (cmd: VoiceCommand) => {
      switch (cmd) {
        case "next":
          goTo(indexRef.current + 1);
          break;
        case "prev":
          goTo(indexRef.current - 1);
          break;
        case "repeat":
          speakIndex(indexRef.current);
          break;
        case "ingredients": {
          setShowIngredients(true);
          const list = recipe
            ? (indexRef.current > 0 && indexRef.current <= total
                ? ingredientsForStep(steps[indexRef.current - 1].text, recipe.ingredients)
                : recipe.ingredients
              ).map(formatIngredient)
            : [];
          if (ttsOn) tts.speak(list.length ? list.join(", ") : "Tento krok nemá žádné konkrétní ingredience.");
          break;
        }
        case "timer":
          if (stepTimerRef.current) {
            startTimer(stepTimerRef.current);
            if (ttsOn) tts.speak(`Časovač ${humanDuration(stepTimerRef.current)} spuštěn.`);
          }
          break;
        case "stop":
          tts.stop();
          router.push(`/kucharka/${id}`);
          break;
      }
    },
    [goTo, speakIndex, recipe, steps, total, tts, ttsOn, startTimer, router, id],
  );

  const rec = useSpeechRecognition({
    enabled: started && voiceOn,
    paused: tts.speaking,
    onCommand: handleCommand,
  });

  // klávesnice jako další fallback
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") goTo(indexRef.current + 1);
      else if (e.key === "ArrowLeft") goTo(indexRef.current - 1);
      else if (e.key === "r") speakIndex(indexRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, goTo, speakIndex]);

  if (loading) {
    return (
      <main className="bg-ink text-bg flex min-h-dvh items-center justify-center">
        <p className="animate-pulse text-2xl">Načítám recept…</p>
      </main>
    );
  }
  if (!recipe) {
    return (
      <main className="bg-ink text-bg flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-3xl font-black">Recept nenalezen</p>
        <Link href="/kucharka" className="btn-primary">
          Do Mých receptů
        </Link>
      </main>
    );
  }

  if (!started) {
    return (
      <main className="bg-ink text-bg flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
        <p className="text-butter text-sm font-extrabold tracking-widest uppercase">Režim vaření</p>
        <h1 className="text-4xl font-black sm:text-5xl">{recipe.title}</h1>
        <p className="text-bg/70 max-w-md text-lg">
          {total} kroků. Appka čte kroky nahlas a poslouchá povely{" "}
          <strong className="text-bg">„další“, „zpět“, „opakuj“, „ingredience“, „časovač“</strong>.
        </p>
        <div className="flex flex-col gap-2 text-sm">
          <label className="flex items-center justify-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-[var(--tomato)]" checked={ttsOn} onChange={(e) => setTtsOn(e.target.checked)} />
            Číst kroky nahlas {!tts.supported && "(nepodporováno)"}
          </label>
          <label className="flex items-center justify-center gap-2">
            <input
              type="checkbox"
              className="h-5 w-5 accent-[var(--tomato)]"
              checked={voiceOn && rec.supported}
              disabled={!rec.supported}
              onChange={(e) => setVoiceOn(e.target.checked)}
            />
            Hlasové ovládání {!rec.supported && "(prohlížeč nepodporuje – použij tlačítka)"}
          </label>
        </div>
        <button
          type="button"
          className="btn-primary px-10 py-5 text-2xl"
          data-testid="start-cooking"
          onClick={() => {
            setStarted(true);
            // první promluva musí být z uživatelské akce (autoplay policy)
            if (ttsOn) tts.speak(textForIndex(0));
          }}
        >
          Začít vařit
        </button>
        <Link href={`/kucharka/${recipe.id}`} className="text-bg/60 underline">
          Zpět na recept
        </Link>
      </main>
    );
  }

  return (
    <main className="bg-ink text-bg flex min-h-dvh flex-col" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      {/* horní lišta */}
      <header className="flex items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          className="text-bg/70 hover:text-bg flex items-center gap-1 rounded-full p-2"
          aria-label="Ukončit vaření"
          onClick={() => {
            tts.stop();
            router.push(`/kucharka/${recipe.id}`);
          }}
        >
          <IconX width={28} height={28} />
        </button>
        <div className="flex-1 text-center">
          <p className="truncate text-sm font-bold opacity-70">{recipe.title}</p>
          <p className="text-butter text-lg font-black" data-testid="step-counter">
            {isOverview ? "Ingredience" : isDone ? "Hotovo" : `Krok ${index} / ${total}`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-pressed={ttsOn}
            aria-label="Čtení nahlas"
            className={`rounded-full p-2 ${ttsOn ? "text-butter" : "text-bg/40"}`}
            onClick={() => {
              if (ttsOn) tts.stop();
              setTtsOn((v) => !v);
            }}
          >
            <IconSpeaker width={26} height={26} />
          </button>
          <button
            type="button"
            aria-pressed={voiceOn}
            aria-label="Hlasové ovládání"
            disabled={!rec.supported}
            className={`rounded-full p-2 ${voiceOn && rec.listening ? "text-tomato listening" : voiceOn ? "text-butter" : "text-bg/40"} disabled:opacity-30`}
            onClick={() => setVoiceOn((v) => !v)}
          >
            <IconMic width={26} height={26} />
          </button>
        </div>
      </header>

      {/* progress */}
      <div className="bg-bg/15 mx-4 h-2 overflow-hidden rounded-full">
        <div
          className="bg-butter h-full rounded-full transition-all"
          style={{ width: `${Math.round((Math.min(index, total) / Math.max(1, total)) * 100)}%` }}
        />
      </div>

      {/* obsah kroku */}
      <section className="flex flex-1 flex-col items-center justify-center px-6 py-6 text-center" aria-live="polite">
        {isOverview && (
          <div className="w-full max-w-2xl">
            <h1 className="mb-6 text-3xl font-black sm:text-4xl">Budeš potřebovat</h1>
            <ul className="grid gap-2 text-left text-2xl font-bold sm:grid-cols-2">
              {recipe.ingredients.map((i, idx) => (
                <li key={idx} className="bg-bg/10 rounded-2xl px-4 py-2">
                  {formatIngredient(i)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {step && (
          <div className="w-full max-w-3xl">
            <p
              className="text-[clamp(2rem,6vw,4rem)] leading-tight font-black text-balance"
              data-testid="step-text"
              key={index}
            >
              {step.text}
            </p>

            {stepTimer && !timer && (
              <button
                type="button"
                className="btn-primary mt-8 px-8 py-5 text-2xl"
                data-testid="start-timer"
                onClick={() => startTimer(stepTimer)}
              >
                <IconTimer width={30} height={30} /> Spustit časovač {humanDuration(stepTimer)}
              </button>
            )}

            {(showIngredients || stepIngredients.length > 0) && (
              <div className="mt-8">
                <p className="text-butter mb-2 text-sm font-extrabold tracking-widest uppercase">Po ruce</p>
                <ul className="flex flex-wrap justify-center gap-2 text-xl font-bold">
                  {(showIngredients && stepIngredients.length === 0 ? recipe.ingredients : stepIngredients).map((i, idx) => (
                    <li key={idx} className="bg-bg/10 rounded-full px-4 py-1.5">
                      {formatIngredient(i)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        {isDone && (
          <div>
            <p className="text-7xl" aria-hidden>
              🍽️
            </p>
            <h1 className="mt-4 text-4xl font-black sm:text-5xl">Dobrou chuť!</h1>
            {askCooked && (
              <div className="bg-bg/10 relative mx-auto mt-6 max-w-md rounded-3xl p-4 pr-10 text-left" data-testid="cook-done-question">
                <button
                  type="button"
                  aria-label="Zavřít otázku"
                  className="text-bg/60 hover:text-bg absolute top-3 right-3"
                  onClick={() => setAskCooked(false)}
                >
                  <IconX width={20} height={20} />
                </button>
                <ThumbsRating topic="cook_done" subject={recipe.title} question="Povedlo se?" dark />
              </div>
            )}
            <UsedUpPanel ingredientNames={recipe.ingredients.map((i) => i.name)} />
            <Link href={`/kucharka/${recipe.id}`} className="btn-primary mt-8 px-8 py-4 text-xl">
              Zpět na recept
            </Link>
          </div>
        )}
      </section>

      {/* časovač */}
      {timer && (
        <div
          className={`mx-4 mb-3 flex items-center justify-between gap-3 rounded-3xl px-5 py-4 ${
            timer.finished ? "bg-tomato animate-pulse" : "bg-bg/10"
          }`}
          role="timer"
          data-testid="timer"
        >
          <div className="flex items-center gap-3">
            <IconTimer width={34} height={34} />
            <span className="text-5xl font-black tabular-nums" data-testid="timer-remaining">
              {timer.finished ? "Hotovo!" : formatDuration(timer.remaining)}
            </span>
          </div>
          <div className="flex gap-2">
            {!timer.finished && (
              <button type="button" className="bg-bg/15 rounded-full px-4 py-2 text-lg font-black" onClick={() => addSeconds(60)}>
                +1 min
              </button>
            )}
            <button type="button" className="bg-bg/15 rounded-full p-3" aria-label="Zrušit časovač" onClick={cancelTimer}>
              <IconX width={24} height={24} />
            </button>
          </div>
        </div>
      )}

      {/* stav hlasu */}
      <div className="flex min-h-6 items-center justify-center px-4 text-xs opacity-70">
        {rec.error ? (
          <span className="text-butter">{rec.error}</span>
        ) : voiceOn && rec.listening ? (
          <span>Poslouchám… {rec.lastHeard && `„${rec.lastHeard}“`}</span>
        ) : tts.speaking ? (
          <span>Čtu…</span>
        ) : wakeSupported && !wakeActive ? (
          <span>Obrazovka může zhasnout (Wake Lock nedostupný).</span>
        ) : null}
      </div>

      {/* velká tlačítka */}
      <nav className="grid grid-cols-[1fr_auto_1fr] gap-3 px-4 pt-2 pb-4" aria-label="Ovládání kroků">
        <button
          type="button"
          className="bg-bg/15 flex min-h-20 items-center justify-center gap-2 rounded-3xl text-2xl font-black disabled:opacity-30"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          data-testid="prev-step"
        >
          <IconArrowLeft width={32} height={32} /> Zpět
        </button>
        <button
          type="button"
          className="bg-bg/15 flex min-h-20 min-w-20 items-center justify-center rounded-3xl disabled:opacity-30"
          onClick={() => speakIndex(index)}
          aria-label="Opakovat"
          disabled={!ttsOn}
        >
          <IconRepeat width={32} height={32} />
        </button>
        <button
          type="button"
          className="bg-tomato shadow-[0_6px_0_0_var(--tomato-dark)] flex min-h-20 items-center justify-center gap-2 rounded-3xl text-2xl font-black text-white disabled:opacity-30"
          onClick={() => goTo(index + 1)}
          disabled={isDone}
          data-testid="next-step"
        >
          Další <IconArrowRight width={32} height={32} />
        </button>
      </nav>
    </main>
  );
}
