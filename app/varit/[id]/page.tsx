import { parseServings } from "@/lib/servings";
import { CookMode } from "./CookMode";

export const metadata = { title: "Režim vaření" };

export default async function CookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ porce?: string }>;
}) {
  const { id } = await params;
  const servings = parseServings((await searchParams).porce);
  return <CookMode id={id} servings={servings} />;
}
