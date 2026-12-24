"use client";

import { IconShare } from "@/components/Icons";
import { useToast } from "@/components/Toast";
import { shareText, type ShareableRecipe } from "@/lib/share";

/** Mobil: systémová nabídka sdílení (WhatsApp…). Desktop nebo prohlížeč bez ní: text do schránky. */
export function ShareButton({ recipe, className }: { recipe: ShareableRecipe; className?: string }) {
  const toast = useToast();

  async function share() {
    const text = shareText(recipe);
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        // Bez `title`: některé appky by ho přidaly k textu podruhé.
        await navigator.share({ text });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // uživatel nabídku zavřel
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast("Recept je zkopírovaný, můžete ho vložit do zprávy.");
    } catch {
      toast("Sdílení se nepovedlo", "error");
    }
  }

  return (
    <button type="button" className={className} onClick={share} data-testid="share-recipe">
      <IconShare width={18} height={18} /> Sdílet
    </button>
  );
}
