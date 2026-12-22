import { LightenView } from "./LightenView";

export const metadata = { title: "Odlehčit recept" };

export default async function LightenPage({ searchParams }: { searchParams: Promise<{ recept?: string }> }) {
  const { recept } = await searchParams;
  return <LightenView key={recept ?? ""} recipeId={recept} />;
}
