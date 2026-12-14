import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "ВАУСТОРГ — рабочее пространство", short_name: "ВАУСТОРГ",
    lang: "ru", start_url: "/", scope: "/", display: "standalone",
    background_color: "#f8f6fc", theme_color: "#f8f6fc",
    icons: [
      { src: "/playroom/icon-192.png?v=dino", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/playroom/icon-512.png?v=dino", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/playroom/icon-512.png?v=dino", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{name:"Каталог", url:"/catalog"}, {name:"Корзина", url:"/cart"}],
  };
}
