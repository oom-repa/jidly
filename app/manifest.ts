import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nutrimation – odlehčené recepty",
    short_name: "Nutrimation",
    description: "Odlehčí jakýkoliv recept: oblíbená jídla s méně kaloriemi.",
    lang: "cs",
    start_url: "/odlehci",
    display: "standalone",
    background_color: "#f5f8f6",
    theme_color: "#1f7a5a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
