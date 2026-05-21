import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/styles/fonts.css";
import "@/styles/globals.css";
import { ParticleFieldProvider } from "@/components/ParticleField/context";
import { RemainingProvider } from "@/lib/useRemaining";
import DepletionBar from "@/components/DepletionBar";
import ScarcityCounter from "@/components/ScarcityCounter";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Accesso richiesto",
  description: "Un percorso per chi usa bene il tempo.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={inter.variable}>
      <body>
        <ParticleFieldProvider>
          <RemainingProvider>
            <header className="header">
              <div className="headerContent">
                <span className="headerMark" aria-hidden="true" />
                <ScarcityCounter />
              </div>
              <DepletionBar />
            </header>

            <main className="main">{children}</main>

            <footer className="footer">
              il tempo è l&apos;unica risorsa che non puoi acquistare.
            </footer>
          </RemainingProvider>
        </ParticleFieldProvider>
      </body>
    </html>
  );
}
