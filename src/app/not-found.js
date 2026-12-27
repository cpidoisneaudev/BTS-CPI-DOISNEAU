import Link from "next/link";
import { IconArrowRight, IconHome, IconMail } from "@tabler/icons-react";

// Page affichée pour toute adresse inexistante (erreur 404)
export const metadata = {
  title: "Page introuvable — CPI Doisneau",
};

const liens = [
  { href: "/formation", label: "La formation" },
  { href: "/epreuves", label: "Les épreuves" },
  { href: "/stages", label: "Le stage" },
  { href: "/projet", label: "Les projets" },
  { href: "/actualites", label: "Les actualités" },
];

export default function NotFound() {
  return (
    <div className="bg-cpi-bg text-cpi-ink">
      <section className="max-w-[60rem] mx-auto px-6 md:px-10 py-16 md:py-24 text-center">
        <p className="font-display font-black text-cpi-teal text-7xl md:text-9xl leading-none">404</p>
        <h1 className="font-display font-black text-cpi-navy text-3xl md:text-5xl leading-tight mt-4">
          Page introuvable
        </h1>
        <div className="w-16 h-1 bg-cpi-teal rounded-full mt-5 mx-auto" aria-hidden="true" />
        <p className="text-cpi-navy md:text-lg mt-5 max-w-xl mx-auto leading-relaxed">
          La page que vous cherchez n&apos;existe pas ou a été déplacée. Vérifiez l&apos;adresse, ou repartez
          de l&apos;accueil.
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
          <Link href="/" className="group inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors">
            <IconHome size={18} /> Retour à l&apos;accueil <IconArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link href="/contact" className="inline-flex items-center justify-center gap-2 border-2 border-cpi-navy text-cpi-navy font-semibold px-6 py-2.5 rounded-md hover:bg-cpi-navy hover:text-white transition-colors">
            <IconMail size={18} /> Nous contacter
          </Link>
        </div>

        <nav aria-label="Pages utiles" className="bg-cpi-card rounded-2xl px-6 py-5 mt-12">
          <p className="font-bold text-cpi-navy mb-3">Vous cherchiez peut-être :</p>
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {liens.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-cpi-teal font-semibold underline underline-offset-2 hover:text-cpi-navy">{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>
    </div>
  );
}