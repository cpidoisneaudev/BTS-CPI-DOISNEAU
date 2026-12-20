import Image from 'next/image';
import Link from 'next/link';
import { IconBooks, IconBriefcase, IconSchool, IconArrowLeft } from '@tabler/icons-react';

// Mise en page commune : Connexion, Inscription, Mot de passe oublié
// Photo du panneau gauche (remplaçable par une photo dédiée, ex. /images/auth/connexion.webp)
const PHOTO = '/images/projet/e5.webp';

const atouts = [
  { icon: IconBooks, texte: 'Cours, TD, TP et sujets d’examens par matière' },
  { icon: IconBriefcase, texte: 'Suivi de votre recherche de stage' },
  { icon: IconSchool, texte: 'Projets, ressources et cahier de texte' },
];

// Styles partagés par les formulaires
export const champ = 'w-full bg-white border border-cpi-navy/25 rounded-md px-3.5 py-2.5 text-cpi-navy placeholder:text-cpi-navy/45 focus:outline-none focus:border-cpi-teal focus:ring-2 focus:ring-cpi-teal/25 transition';
export const etiquette = 'block font-bold text-cpi-navy mb-1.5';
export const boutonPrincipal = 'w-full bg-cpi-navy text-white font-semibold py-3 rounded-md hover:bg-cpi-teal transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
export const lien = 'font-semibold text-cpi-teal hover:text-cpi-navy underline underline-offset-4';

export const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

export function Spinner({ clair = true }) {
  return <span className={`w-4 h-4 border-2 ${clair ? 'border-white' : 'border-cpi-navy'} border-t-transparent rounded-full animate-spin`} />;
}

export function Erreur({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 mb-5 text-sm">
      {children}
    </p>
  );
}

export default function AuthLayout({ surtitre, titre, intro, avant, children }) {
  return (
    <div className="bg-cpi-bg text-cpi-ink">
      <div className="max-w-[96rem] mx-auto px-6 md:px-10 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-stretch">

        {/* Panneau photo (masqué sur mobile pour aller droit au formulaire) */}
        <div className="relative hidden lg:flex min-h-[34rem] rounded-2xl overflow-hidden shadow-xl items-end">
          <Image src={PHOTO} alt="Étudiants du BTS CPI travaillant sur une maquette numérique" fill priority sizes="50vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-cpi-navy/95 via-cpi-navy/55 to-cpi-navy/10" />
          <div className="relative p-10 text-white">
            <p className="font-display font-bold italic text-white/80 mb-2">/ Espace pédagogique</p>
            <h2 className="font-display font-black text-4xl leading-tight">
              Votre plateforme<br />BTS CPI Doisneau
            </h2>
            <span className="block w-16 h-1 rounded-full bg-cpi-teal my-5" />
            <ul className="space-y-3">
              {atouts.map(({ icon: Icon, texte }) => (
                <li key={texte} className="flex items-center gap-3 text-white/95">
                  <Icon size={26} stroke={1.5} className="shrink-0" /> {texte}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Carte du formulaire */}
        <div className="flex flex-col justify-center">
          {avant}
          <div className="bg-cpi-card rounded-2xl shadow-md p-6 sm:p-10 w-full max-w-lg mx-auto">
            {surtitre && <p className="font-display font-bold italic text-cpi-teal mb-1">/ {surtitre}</p>}
            {titre && (
              <>
                <h1 className="font-display font-black text-cpi-navy text-3xl md:text-4xl leading-tight">{titre}</h1>
                <span className="block w-16 h-1 rounded-full bg-cpi-teal mt-3 mb-4" />
              </>
            )}
            {intro && <p className="text-cpi-navy mb-6">{intro}</p>}
            {children}
          </div>

          <Link href="/" className="mt-6 mx-auto inline-flex items-center gap-1.5 text-cpi-navy/80 hover:text-cpi-navy font-semibold">
            <IconArrowLeft size={18} /> Retour à l&apos;accueil
          </Link>
        </div>

      </div>
    </div>
  );
}
