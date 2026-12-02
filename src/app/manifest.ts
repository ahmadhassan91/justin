import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mortgage POS Demo",
    short_name: "Mortgage POS",
    description: "Mortgage referral, borrower intake, and sample pre-approval demo.",
    start_url: "/pos",
    scope: "/pos",
    display: "standalone",
    background_color: "#f5f6f0",
    theme_color: "#123d35",
    icons: [
      { src: "/pos-icons/pos-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pos-icons/pos-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
