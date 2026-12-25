"use client";

import { useState } from "react";
import { IconCart } from "@/components/Icons";
import { useToast } from "@/components/Toast";
import { porce } from "@/lib/format";
import { useRepo } from "@/lib/repo/provider";
import type { Ingredient } from "@/lib/types";

/** Suroviny receptu do nákupu. Množství se v seznamu sčítají, proto po přidání nejde omylem kliknout znovu. */
export function AddToShoppingButton({
  ingredients,
  servings,
  label,
  className,
}: {
  ingredients: Ingredient[];
  servings: number;
  label: string;
  className: string;
}) {
  const toast = useToast();
  const { repo } = useRepo();
  const [busy, setBusy] = useState(false);
  const [addedFor, setAddedFor] = useState<number | null>(null);

  return (
    <button
      type="button"
      className={className}
      disabled={busy || addedFor === servings}
      data-testid="add-to-shopping"
      onClick={async () => {
        setBusy(true);
        try {
          await repo.addShoppingItems(ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })));
          setAddedFor(servings);
          toast(`Suroviny jsou v nákupním seznamu (${porce(servings)})`);
        } catch {
          toast("Přidání do nákupu se nepovedlo", "error");
        } finally {
          setBusy(false);
        }
      }}
    >
      <IconCart width={18} height={18} />{" "}
      {addedFor === null ? label : addedFor === servings ? "V nákupním seznamu" : `Přičíst (${porce(servings)})`}
    </button>
  );
}
