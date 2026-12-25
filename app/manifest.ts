import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ROSITO-IA",
    short_name: "ROSITO-IA",
    description: "El centro de control del hogar.",
    id: "/hoy",
    start_url: "/hoy",
    scope: "/",
    display: "standalone",
    orientation: "any",
    lang: "es-CO",
    background_color: "#F4F6FB",
    theme_color: "#1D4ED8",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
