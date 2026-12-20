// app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { site, areas } from "@/data/catalogo";
import ScrollToTop from "@/components/ScrollToTop";
import Script from "next/script";
import GA from "@/components/GA";
import { GA_ID } from "@/lib/gtag";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site),
  robots: "index, follow, max-image-preview:large",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": site + "/#empresa",
    name: "Jack Designer",
    url: site + "/",
    logo: site + "/logo-horizontal.png",
    telephone: "+5519996565458",
    areaServed: areas.map((name) => ({
      "@type": "City",
      name,
      containedInPlace: { "@type": "State", name: "São Paulo" },
    })),
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+5519996565458",
      contactType: "Orçamentos",
      availableLanguage: "pt-BR",
      url: site + "/orcamento",
    },
    sameAs: ["https://www.instagram.com/jackdesigner/"],
  };

  return (
    <html lang="pt-BR">
      <head>
        {/* GA4 */}
        <Script id="gtag-init" strategy="afterInteractive">
          {`
          if (!location.pathname.startsWith("/painel") && location.hostname === "${new URL(site).hostname}") {
            const tag = document.createElement("script");
            tag.async = true;
            tag.src = "https://www.googletagmanager.com/gtag/js?id=${GA_ID}";
            document.head.appendChild(tag);
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = gtag;
            gtag('js', new Date());
            gtag('config', '${GA_ID}', { send_page_view: false });
          }
          `}
        </Script>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* ⬇️ Envolvido em Suspense para permitir useSearchParams/usePathname */}
        <Suspense fallback={null}>
          <GA />
        </Suspense>

        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        <Header />
        <main id="conteudo">{children}</main>
        <div className="wrap contacts">
          <strong>Jack Designer</strong>
          <a href="tel:+5519996565458">(19) 99656-5458</a>
          <a href="https://wa.me/5519996565458">WhatsApp ↗</a>
          <a href="https://www.instagram.com/jackdesigner/">Instagram ↗</a>
        </div>
        <Footer />
        <ScrollToTop />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
