import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jídly – kuchařka naruby",
    short_name: "Jídly",
    description: "Recepty ze surovin doma, odlehčení receptu a hands-free vaření.",
    lang: "cs",
    start_url: "/",
    display: "standalone",
    background_color: "#fff8ef",
    theme_color: "#e4572e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
