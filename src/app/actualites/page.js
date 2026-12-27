'use client';

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { IconArrowRight, IconNews } from "@tabler/icons-react";
import { db } from "@/lib/firebase";

const conteneur = "max-w-[96rem] mx-auto px-6 md:px-10";

const formatDate = (d) =>
  d?.toDate?.()?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) || '';

const Souligne = () => <div className="w-16 h-1 bg-cpi-teal rounded-full mt-4" aria-hidden="true" />;

// Photo de l'actualité, ou bloc bleu avec icône si aucune image
function Visuel({ actu, sizes, priority = false }) {
  return actu.image ? (
    <Image src={actu.image} alt={actu.titre} fill sizes={sizes} priority={priority} className="object-cover group-hover:scale-105 transition-transform duration-500" />
  ) : (
    <div className="absolute inset-0 bg-cpi-band flex items-center justify-center">
      <IconNews size={56} stroke={1.2} className="text-white/70" />
    </div>
  );
}

function Meta({ actu }) {
  return (
    <p className="font-display italic font-bold text-cpi-teal text-sm">
      / {actu.tag || 'Actualité'}
      {formatDate(actu.dateCreation) && <span className="not-italic font-sans font-normal text-cpi-ink"> · {formatDate(actu.dateCreation)}</span>}
    </p>
  );
}

export default function ActualitesPage() {
  const [actualites, setActualites] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [filtre, setFiltre] = useState('Toutes');

  useEffect(() => {
    const fetchActualites = async () => {
      try {
        const q = query(collection(db, 'actualites'), orderBy('dateCreation', 'desc'));
        const snapshot = await getDocs(q);
        setActualites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        setChargement(false);
      }
    };
    fetchActualites();
  }, []);

  // Seules les étiquettes réellement utilisées apparaissent dans les filtres
  const tags = ['Toutes', ...new Set(actualites.map(a => a.tag).filter(Boolean))];
  const filtrees = filtre === 'Toutes' ? actualites : actualites.filter(a => a.tag === filtre);
  const [une, ...autres] = filtrees;

  return (
    <div className="bg-cpi-bg text-cpi-ink min-h-screen">

      {/* ===== EN-TÊTE ===== */}
      <section className={`${conteneur} pt-10 md:pt-14`}>
        <p className="font-display font-bold italic text-cpi-teal mb-2">/ Actualités — BTS CPI</p>
        <h1 className="font-display font-black text-cpi-navy text-4xl md:text-5xl leading-[1.1]">
          La vie du BTS CPI
        </h1>
        <Souligne />
        <p className="text-cpi-navy md:text-lg mt-5 max-w-3xl leading-relaxed">
          Projets d&apos;étudiants, stages, examens, événements du lycée : suivez ce qui se passe dans la formation.
        </p>

        {/* Filtres */}
        {tags.length > 2 && (
          <div className="flex gap-2 flex-wrap mt-8" role="group" aria-label="Filtrer par catégorie">
            {tags.map((tag) => {
              const nb = tag === 'Toutes' ? actualites.length : actualites.filter(a => a.tag === tag).length;
              const actif = filtre === tag;
              return (
                <button
                  key={tag}
                  onClick={() => setFiltre(tag)}
                  aria-pressed={actif}
                  className={`px-4 py-2 rounded-md font-semibold text-sm transition-colors ${
                    actif ? 'bg-cpi-navy text-white' : 'bg-cpi-card text-cpi-navy hover:bg-cpi-card-strong'
                  }`}
                >
                  {tag} <span className={actif ? 'text-white/70' : 'text-cpi-navy/60'}>({nb})</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <div className={`${conteneur} py-10 md:py-12`}>
        {chargement ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-cpi-teal border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !une ? (
          <div className="bg-cpi-card rounded-2xl p-12 text-center text-cpi-navy">
            Aucune actualité pour le moment.
          </div>
        ) : (
          <>
            {/* ===== À LA UNE ===== */}
            <Link
              href={`/actualites/${une.id}`}
              className="group grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-4"
            >
              <div className="relative min-h-[16rem] md:min-h-[24rem] rounded-2xl overflow-hidden shadow-xl">
                <Visuel actu={une} sizes="(min-width: 1024px) 62vw, 100vw" priority />
                <span className="absolute top-4 left-4 bg-cpi-navy text-white font-display font-bold text-sm rounded-md px-3 py-1">
                  À la une
                </span>
              </div>
              <div className="bg-cpi-card rounded-2xl p-6 md:p-8 flex flex-col">
                <Meta actu={une} />
                <h2 className="font-display font-black text-cpi-navy text-2xl md:text-3xl leading-tight mt-3">
                  {une.titre}
                </h2>
                <p className="mt-4 leading-relaxed line-clamp-6">{une.description}</p>
                <span className="inline-flex items-center gap-2 font-semibold text-cpi-navy group-hover:text-cpi-teal transition-colors mt-auto pt-6">
                  Lire l&apos;actualité <IconArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </Link>

            {/* ===== LES AUTRES ===== */}
            {autres.length > 0 && (
              <>
                <h2 className="font-display font-black text-cpi-navy text-2xl md:text-3xl mt-14 mb-6">
                  Toutes les actualités
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {autres.map((actu) => (
                    <Link key={actu.id} href={`/actualites/${actu.id}`} className="group flex flex-col">
                      <div className="relative aspect-[16/10] rounded-2xl overflow-hidden shadow-xl">
                        <Visuel actu={actu} sizes="(min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw" />
                      </div>
                      <div className="bg-cpi-card rounded-2xl p-5 mt-3 flex flex-col flex-1">
                        <Meta actu={actu} />
                        <h3 className="font-bold text-cpi-navy text-lg leading-snug mt-2">{actu.titre}</h3>
                        <p className="text-sm leading-relaxed line-clamp-3 mt-2">{actu.description}</p>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-cpi-navy group-hover:text-cpi-teal transition-colors mt-auto pt-4">
                          Lire la suite <IconArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}