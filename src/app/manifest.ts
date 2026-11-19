import type { MetadataRoute } from "next";

/** Makes Mehfil installable ("Add to Home screen") on phones. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mehfil · ek QR, poori mehfil",
    short_name: "Mehfil",
    description: "Photos, chat, schedule and hisaab for shadi, safar, seminar and dawat.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#c8102e",
    orientation: "portrait",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png", purpose: "any" },
    ],
  };
}
