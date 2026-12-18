import { Anton, Karla, Caveat, Space_Mono } from "next/font/google";
import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

// Fuentes de la identidad mural (demo 43 — ver MURAL_DESIGN_PLAN.md)
const karla = Karla({
  subsets: ["latin"],
  variable: "--font-karla",
});

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-anton",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
});

export const metadata: Metadata = {
  // Base para URLs absolutas de OG (metadataBase). En producción apunta a la
  // URL del tailnet; en dev, al build local.
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001",
  ),
  title: {
    default: "Beardtisan Coffee Roasters — Café de especialidad tostado bajo pedido",
    template: "%s — Beardtisan",
  },
  description:
    "Beardtisan, tostadores de café de especialidad: orígenes colombianos con trazabilidad, procesos y notas de cata. Compra directo a finca.",
  openGraph: {
    siteName: "Beardtisan",
    locale: "es_CO",
    type: "website",
  },
  twitter: { card: "summary" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${karla.variable} ${anton.variable} ${caveat.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}