import { RecipeDetail } from "./RecipeDetail";

export const metadata = { title: "Recept" };

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RecipeDetail id={id} />;
}
