import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Punya Yatra · पुण्य यात्रा",
    short_name: "Punya Yatra",
    description:
      "Track India's sacred Hindu pilgrimage circuits, find nearby temples from any location, sync across devices, and earn shareable achievement badges.",
    start_url: "/",
    display: "standalone",
    background_color: "#160508",
    theme_color: "#24090e",
    orientation: "portrait",
    icons: [
      {
        src: "/icon",
        sizes: "64x64",
        type: "image/png",
      },
    ],
  };
}
