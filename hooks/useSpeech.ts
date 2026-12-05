"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** SpeechSynthesis, cs-CZ. Vrací speak(text, onEnd) a stop(). */
export function useSpeechSynthesis(lang = "cs-CZ") {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [speaking, setSpeaking] = useState(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (!supported) return;
    const pick = () => {
      const voices = window.speechSynthesis.getVoices();
      voiceRef.current =
        voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase())) ??
        null;
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", pick);
  }, [supported, lang]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (!supported) {
        onEnd?.();
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      if (voiceRef.current) u.voice = voiceRef.current;
      u.rate = 0.95;
      u.onstart = () => setSpeaking(true);
      u.onend = () => {
        setSpeaking(false);
        onEnd?.();
      };
      u.onerror = () => {
        setSpeaking(false);
        onEnd?.();
      };
      window.speechSynthesis.speak(u);
    },
    [supported, lang],
  );

  useEffect(() => () => stop(), [stop]);

  return { supported, speaking, speak, stop };
}

export type VoiceCommand = "next" | "prev" | "repeat" | "ingredients" | "timer" | "stop";

const COMMANDS: Array<[VoiceCommand, RegExp]> = [
  ["next", /\b(další|dalsi|dál|dal|pokračuj|pokracuj|next)\b/],
  ["prev", /\b(zpět|zpet|zpátky|zpatky|předchozí|predchozi|back)\b/],
  ["repeat", /\b(opakuj|zopakuj|znovu|ještě jednou|jeste jednou|repeat)\b/],
  ["ingredients", /\b(ingredience|suroviny|co potřebuju|co potrebuju)\b/],
  ["timer", /\b(časovač|casovac|spusť čas|spust cas|minutka|timer)\b/],
  ["stop", /\b(konec|ukončit|ukoncit|skonči|skonci|stop)\b/],
];

export function parseCommand(transcript: string): VoiceCommand | null {
  const t = transcript.toLowerCase().trim();
  for (const [cmd, re] of COMMANDS) if (re.test(t)) return cmd;
  return null;
}

/**
 * SpeechRecognition (cs-CZ), průběžné naslouchání, automatický restart.
 * Během mluvení appky je rozpoznávání pozastavené (aby neslyšela sama sebe).
 */
export function useSpeechRecognition(opts: {
  enabled: boolean;
  paused: boolean;
  onCommand: (cmd: VoiceCommand, transcript: string) => void;
  lang?: string;
}) {
  const { enabled, paused, onCommand, lang = "cs-CZ" } = opts;
  const Ctor = typeof window !== "undefined" ? (window.SpeechRecognition ?? window.webkitSpeechRecognition) : undefined;
  const supported = Boolean(Ctor);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const [listening, setListening] = useState(false);
  const [lastHeard, setLastHeard] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const cbRef = useRef(onCommand);
  const shouldRun = enabled && !paused;
  const shouldRunRef = useRef(shouldRun);
  useEffect(() => {
    cbRef.current = onCommand;
    shouldRunRef.current = shouldRun;
  });

  useEffect(() => {
    if (!Ctor || !shouldRun) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    rec.onstart = () => setListening(true);
    rec.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (!res.isFinal) continue;
        for (let a = 0; a < res.length; a++) {
          const transcript = res[a].transcript;
          const cmd = parseCommand(transcript);
          setLastHeard(transcript.trim());
          if (cmd) {
            cbRef.current(cmd, transcript);
            break;
          }
        }
      }
    };
    rec.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setError("Mikrofon není povolený – použij tlačítka.");
        shouldRunRef.current = false;
      } else if (ev.error !== "no-speech" && ev.error !== "aborted") {
        setError(`Hlas: ${ev.error}`);
      }
    };
    rec.onend = () => {
      setListening(false);
      if (shouldRunRef.current && recRef.current === rec) {
        setTimeout(() => {
          try {
            rec.start();
          } catch {
            // už běží
          }
        }, 250);
      }
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      // ignore
    }
    return () => {
      if (recRef.current === rec) recRef.current = null;
      rec.onend = () => setListening(false);
      rec.abort();
    };
  }, [Ctor, shouldRun, lang]);

  return { supported, listening, lastHeard, error };
}
