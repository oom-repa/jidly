/**
 * Detekce doby v textu kroku ("peč 20 minut", "vař 1,5 hodiny", "nech 30 s odpočinout").
 * Použije se, když LLM nevyplní timer_seconds nebo u ručně založených receptů.
 */
export function detectTimerSeconds(text: string): number | null {
  const t = text.toLowerCase().replace(",", ".");
  const re = /(\d+(?:\.\d+)?)\s*(?:[-–až]+\s*(\d+(?:\.\d+)?)\s*)?(hodin\w*|hod\.?|h\b|minut\w*|min\.?|m\b|sekund\w*|sek\.?|s\b|vteřin\w*)/g;
  let best: number | null = null;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t)) !== null) {
    const a = parseFloat(m[1]);
    const b = m[2] ? parseFloat(m[2]) : a;
    const value = Math.max(a, b);
    const unit = m[3];
    let sec: number;
    if (/^h/.test(unit)) sec = value * 3600;
    else if (/^m/.test(unit)) sec = value * 60;
    else sec = value;
    sec = Math.round(sec);
    if (sec >= 10 && (best === null || sec > best)) best = sec;
  }
  return best;
}
