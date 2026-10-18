import { IconClock, IconFlame, IconUsers } from "./Icons";

export function RecipeMeta({
  time_min,
  servings,
  kcal,
  size = "sm",
}: {
  time_min: number | null;
  servings: number;
  kcal: number | null;
  size?: "sm" | "lg";
}) {
  const cls = size === "lg" ? "text-base" : "text-xs";
  const ic = size === "lg" ? 18 : 14;
  return (
    <ul className={`text-muted flex flex-wrap items-center gap-x-4 gap-y-1 font-bold ${cls}`}>
      {time_min !== null && (
        <li className="flex items-center gap-1">
          <IconClock width={ic} height={ic} /> {time_min} min
        </li>
      )}
      <li className="flex items-center gap-1">
        <IconUsers width={ic} height={ic} /> {servings} {servings === 1 ? "porce" : servings < 5 ? "porce" : "porcí"}
      </li>
      {kcal !== null && (
        <li className="flex items-center gap-1" title="Odhad kalorií na porci">
          <IconFlame width={ic} height={ic} /> ~{kcal} kcal/porci
        </li>
      )}
    </ul>
  );
}
