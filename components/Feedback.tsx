"use client";

import { useEffect, useRef, useState } from "react";
import { IconMic, IconX } from "./Icons";
import { useToast } from "./Toast";
import { KIND_LABELS, REASON_LABELS, type FeedbackInput } from "@/lib/feedback";
import { installErrorCapture, rememberRef, sendFeedback } from "@/lib/feedback-client";

type PanelKind = Exclude<FeedbackInput["kind"], "rating">;
const AUTHOR_KEY = "nutrimation:feedback-author";

/** Tlačítko „Zpětná vazba“ na každé stránce (i pro nepřihlášené) a panel s formulářem. */
export function FeedbackButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    installErrorCapture();
    rememberRef();
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="feedback-button"
        className="bg-ink/85 text-bg hover:bg-ink fixed top-1/2 right-0 z-40 origin-bottom-right -translate-y-1/2 -rotate-90 rounded-t-xl px-3 py-1.5 text-xs font-extrabold shadow-lg"
      >
        Zpětná vazba
      </button>
      {open && <FeedbackPanel onClose={() => setOpen(false)} />}
    </>
  );
}

function FeedbackPanel({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [kind, setKind] = useState<PanelKind>("bug");
  const [message, setMessage] = useState("");
  const [author, setAuthor] = useState(() => {
    try {
      return localStorage.getItem(AUTHOR_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dictation = useDictation((text) => setMessage((m) => (m ? `${m.trimEnd()} ${text}` : text)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await sendFeedback({ kind, message, author: author || null });
      try {
        localStorage.setItem(AUTHOR_KEY, author);
      } catch {
        // nevadí
      }
      toast("Díky, zpětná vazba odešla");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Odeslání se nepovedlo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-ink/40 fixed inset-0 z-50 flex items-end justify-center sm:items-center" onClick={onClose}>
      <form
        role="dialog"
        aria-label="Zpětná vazba"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="bg-surface text-ink animate-pop flex w-full max-w-md flex-col gap-3 rounded-t-3xl p-5 shadow-xl sm:rounded-3xl"
        style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">Zpětná vazba</h2>
          <button type="button" aria-label="Zavřít" className="text-muted rounded-full p-1" onClick={onClose}>
            <IconX />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Typ">
          {(["bug", "idea", "impression"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={`rounded-full border-2 px-3 py-2 text-sm font-bold ${
                kind === k ? "border-tomato bg-tomato/10 text-tomato-dark" : "border-line"
              }`}
            >
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>

        <div className="relative">
          <textarea
            className="input min-h-32 pr-12"
            placeholder={
              kind === "bug" ? "Co nefunguje? Co jste dělali?" : kind === "idea" ? "Co vám chybí?" : "Jak na vás appka působí?"
            }
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            data-testid="feedback-message"
            autoFocus
          />
          {dictation.supported && (
            <button
              type="button"
              aria-label={dictation.listening ? "Zastavit diktování" : "Diktovat"}
              aria-pressed={dictation.listening}
              onClick={dictation.toggle}
              className={`absolute right-2 bottom-3 rounded-full p-2 ${dictation.listening ? "bg-tomato listening text-white" : "text-muted hover:text-ink"}`}
            >
              <IconMic width={22} height={22} />
            </button>
          )}
        </div>

        <label>
          <span className="label">Kdo jste (nepovinné)</span>
          <input
            className="input"
            placeholder="Jméno nebo e-mail pro potvrzení"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            maxLength={120}
          />
        </label>

        {error && (
          <p className="text-danger text-sm font-semibold" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={busy || !message.trim()} data-testid="feedback-submit">
          {busy ? "Odesílám…" : "Odeslat"}
        </button>
        <p className="text-muted text-center text-xs">
          Přiložíme adresu stránky, verzi appky, účet, prohlížeč a poslední chybu. Obsah spíže ani recepty ne.
        </p>
      </form>
    </div>
  );
}

/** Jednorázové diktování (cs-CZ) do textového pole. */
function useDictation(onText: (text: string) => void) {
  // Panel se vykresluje jen v prohlížeči (po kliknutí), window je k dispozici.
  const supported = typeof window !== "undefined" && Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const cbRef = useRef(onText);
  useEffect(() => {
    cbRef.current = onText;
  });
  useEffect(() => () => recRef.current?.abort(), []);

  function toggle() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "cs-CZ";
    rec.continuous = true;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) cbRef.current(ev.results[i][0].transcript.trim());
      }
    };
    recRef.current = rec;
    rec.start();
  }

  return { supported, listening, toggle };
}

type Reason = keyof typeof REASON_LABELS;

/**
 * Palec nahoru / dolů s nepovinnou větou; u palce dolů volitelně důvod.
 * Použití: hodnocení navrženého receptu a „Povedlo se?“ po dovaření.
 */
export function ThumbsRating({
  topic,
  subject,
  question,
  reasons = false,
  dark = false,
  onDone,
}: {
  topic: "recipe_suggestion" | "cook_done";
  subject: string;
  question: string;
  reasons?: boolean;
  dark?: boolean;
  onDone?: () => void;
}) {
  const toast = useToast();
  const [rating, setRating] = useState<1 | -1 | null>(null);
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(r: 1 | -1, why: Reason | null, message: string) {
    setBusy(true);
    try {
      await sendFeedback({ kind: "rating", topic, subject, rating: r, reason: why, message: message || null });
      setSent(true);
      toast("Díky za hodnocení");
      onDone?.();
    } catch {
      toast("Hodnocení se nepodařilo odeslat", "error");
    } finally {
      setBusy(false);
    }
  }

  const muted = dark ? "text-bg/70" : "text-muted";
  const pill = (active: boolean) =>
    `rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
      active ? "border-tomato bg-tomato/10 text-tomato" : dark ? "border-bg/20" : "border-line"
    }`;

  if (sent) {
    return (
      <p className={`text-sm font-bold ${muted}`} data-testid={`rating-sent-${topic}`}>
        {rating === 1 ? "👍" : "👎"} Díky za hodnocení
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2" data-testid={`rating-${topic}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-sm font-bold ${muted}`}>{question}</span>
        <button type="button" aria-label="Palec nahoru" aria-pressed={rating === 1} className={pill(rating === 1)} onClick={() => setRating(1)}>
          👍
        </button>
        <button type="button" aria-label="Palec dolů" aria-pressed={rating === -1} className={pill(rating === -1)} onClick={() => setRating(-1)}>
          👎
        </button>
      </div>
      {rating !== null && (
        <div className="flex flex-col gap-2">
          {rating === -1 && reasons && (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Důvod">
              {(Object.keys(REASON_LABELS) as Reason[]).map((r) => (
                <button key={r} type="button" role="radio" aria-checked={reason === r} className={pill(reason === r)} onClick={() => setReason(r)}>
                  {REASON_LABELS[r]}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input
              className={`input py-2 text-sm ${dark ? "bg-bg/10 text-bg border-bg/20" : ""}`}
              placeholder="Chcete něco dodat? (nepovinné)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
            />
            <button type="button" className="btn-primary btn-sm shrink-0" disabled={busy} onClick={() => send(rating, reason, note)}>
              Odeslat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
