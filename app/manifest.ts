import type { MetadataRoute } from "next";
import { GAME_TITLE } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: GAME_TITLE,
    short_name: GAME_TITLE,
    start_url: "/",
    display: "standalone",
    orientation: "landscape",
    background_color: "#fffbea",
    theme_color: "#3250bb",
    icons: [
      {
        src: "/assets/ui/icon-64.png?v=2",
        sizes: "64x64",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/assets/ui/icon-192.png?v=2",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/assets/ui/icon-512.png?v=2",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
