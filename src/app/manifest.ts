import type { MetadataRoute } from "next";

// What a phone needs to put the site on its home screen: the name, the colours of the
// bar around it, and the icons (drawn by scripts/build-icons.mjs).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BTCSCAM.COM",
    short_name: "BTCSCAM",
    description: "Community-verified crypto-scam intelligence. Check before you send.",
    start_url: "/",
    display: "standalone",
    background_color: "#131210",
    theme_color: "#131210",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
