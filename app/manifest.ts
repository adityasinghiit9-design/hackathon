import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MedSafe — Medicine Batch Alert Checker",
    short_name: "MedSafe",
    description:
      "Check medicine packs against a dated alert dataset with deterministic evidence, offline cabinet flags, and zero uploads.",
    start_url: "/check",
    display: "standalone",
    background_color: "#FBF7EC",
    theme_color: "#1F3A1F",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
