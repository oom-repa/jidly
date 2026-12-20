import { CookbookView } from "./CookbookView";

export const metadata = { title: "Moje recepty" };

export default async function CookbookPage({ searchParams }: { searchParams: Promise<{ odlehcene?: string }> }) {
  const { odlehcene } = await searchParams;
  return <CookbookView initialLightened={odlehcene === "1"} />;
}
