"use client";

import { useToast } from "@/components/Toast";

/** Atrapa: veřejná stránka receptu zatím není, dodělá se před ostrým provozem. */
export function PublicLinkButton({ className }: { className?: string }) {
  const toast = useToast();
  return (
    <button type="button" className={className} onClick={() => toast("Veřejný odkaz připravujeme, zatím použijte Sdílet.")} data-testid="public-link">
      🔗 Veřejný odkaz (brzy)
    </button>
  );
}
