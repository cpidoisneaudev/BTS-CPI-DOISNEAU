'use client';

// Carte d'un projet réalisé (page Projets, pages des types, « autres projets » d'une fiche)

import Link from 'next/link';
import { IconArrowRight, IconPhoto } from '@tabler/icons-react';
import { typeDuProjet } from '@/lib/projets';

export default function CarteProjet({ projet, onOuvrir }) {
  const t = typeDuProjet(projet);
  return (
    <Link
      href={`/dashboard/projet/fiche/${projet.id}`}
      onClick={onOuvrir}
      className="group bg-white border border-cpi-border rounded-2xl overflow-hidden flex flex-col hover:shadow-md hover:-translate-y-0.5 transition"
    >
      <div className="relative h-36 bg-cpi-card">
        {projet.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={projet.image} alt="" loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-cpi-ink/50"><IconPhoto size={32} /></div>
        )}
        {t && (
          <span className="absolute top-2.5 left-2.5 bg-white text-[11px] font-extrabold px-2.5 py-1 rounded-full shadow-sm" style={{ color: t.couleur }}>
            {t.court} · {t.unite}
          </span>
        )}
        {projet.statut && projet.statut !== 'publié' && (
          <span className="absolute top-2.5 right-2.5 bg-cpi-navy text-white text-[11px] font-bold px-2.5 py-1 rounded-full">Brouillon</span>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-cpi-navy leading-snug">{projet.titre}</h3>
        <p className="text-xs text-cpi-ink/80 mt-1">
          {[projet.annee && `Promotion ${projet.annee}`, projet.partenaire].filter(Boolean).join(' · ')}
        </p>
        {projet.description && <p className="text-[13px] text-cpi-ink mt-2 line-clamp-2">{projet.description}</p>}
        <span className="mt-auto pt-3 text-[13px] font-bold text-cpi-teal inline-flex items-center gap-1 group-hover:gap-2 transition-all">
          Voir le projet <IconArrowRight size={15} />
        </span>
      </div>
    </Link>
  );
}
