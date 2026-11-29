import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Douze", template: "%s · Douze" },
  description: "Douze jeux coopératifs de raisonnement, à jouer en ligne chacun sur son écran.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="antialiased">{children}</body>
    </html>
  );
}
