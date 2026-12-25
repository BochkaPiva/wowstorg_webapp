import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./projects/[id]/estimate-editor.css";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import "./playroom.css";
import "./control.css";
import "./festive.css";
import "./dino.css";
import { Providers } from "@/app/providers";

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f8f6fc",
};

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: "ВАУСТОРГ", statusBarStyle: "default" },
  title: "ВАУСТОРГ - рабочее пространство",
  description: "Управление реквизитом, заявками и приёмкой",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon-16.png?v=dino" sizes="16x16" type="image/png" />
        <link rel="icon" href="/favicon-32.png?v=dino" sizes="32x32" type="image/png" />
        <link rel="icon" href="/playroom/icon-192.png?v=dino" sizes="192x192" type="image/png" />
        <link rel="icon" href="/playroom/icon-512.png?v=dino" sizes="512x512" type="image/png" />
        <link rel="apple-touch-icon" href="/playroom/icon-180.png?v=dino" sizes="180x180" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
