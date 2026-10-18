import { CookMode } from "./CookMode";

export const metadata = { title: "Režim vaření" };

export default async function CookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CookMode id={id} />;
}
