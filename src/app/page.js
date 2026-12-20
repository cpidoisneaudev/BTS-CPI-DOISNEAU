'use client';

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { collection, getDocs, orderBy, query, limit } from "firebase/firestore";
import {
  IconArrowRight, IconUser, IconChevronRight,
  IconDeviceDesktop, IconSettings, IconStack2,
} from "@tabler/icons-react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";

// 📁 Toutes les photos sont à déposer dans /public/images/accueil/
const IMG = "/images/accueil";

const atouts = [
  {
    icon: IconDeviceDesktop,
    titre: "Conception mécanique",
    texte: "Concevoir des solutions techniques robustes, fonctionnelles et adaptées à un besoin réel.",
  },
  {
    icon: IconSettings,
    titre: "Simulation numérique",
    texte: "Valider les choix de conception par le calcul et la simulation (mécanique, cinématique, résistance, etc.).",
  },
  {
    icon: IconStack2,
    titre: "Prototypage",
    texte: "Concrétiser et tester les solutions grâce à la fabrication additive et aux moyens d'usinage du lycée.",
  },
];

const etapes = [
  { src: `${IMG}/etape-croquis.webp`, alt: "Croquis coté de la pièce" },
  { src: `${IMG}/etape-3d.webp`, alt: "Modèle 3D de la pièce" },
  { src: `${IMG}/etape-prototype.webp`, alt: "Pièce réelle usinée" },
];

const projets = [
  {
    src: `${IMG}/projet-treuil.webp`,
    titre: "Treuil motorisé de levage",
    texte: "Conception, dimensionnement et réalisation d'un treuil compact pour une application de manutention.",
  },
  {
    src: `${IMG}/projet-preenseur.webp`,
    titre: "Préhenseur automatisé",
    texte: "Conception d'un système de préhension pour la manipulation de pièces, avec étude cinématique et validation par prototype.",
  },
  {
    src: `${IMG}/projet-reducteur.webp`,
    titre: "Réducteur d'entraînement",
    texte: "Étude, conception et réalisation d'un réducteur mécanique intégrant des exigences de performance et de fabrication.",
  },
];

// Petit trait sous les titres de section
function Souligne({ className = "" }) {
  return <span className={`block w-14 h-1 rounded-full bg-cpi-teal ${className}`} />;
}

export default function HomePage() {
  const { user } = useAuth();
  const [actualites, setActualites] = useState([]);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    const fetchActualites = async () => {
      try {
        const q = query(
          collection(db, 'actualites'),
          orderBy('dateCreation', 'desc'),
          limit(3)
        );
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

  return (
    <div className="bg-cpi-bg text-cpi-ink">

      {/* ===== HERO (photo en carte arrondie) ===== */}
      <div className="max-w-[96rem] mx-auto px-6 md:px-10 pt-6 md:pt-8">
      <section className="relative min-h-[30rem] md:min-h-[38rem] flex items-center overflow-hidden rounded-2xl shadow-xl">
        <Image
          src={`${IMG}/hero-accueil.webp`}
          alt="Étudiants du BTS CPI travaillant en CAO et en impression 3D"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_25%]"
        />
        {/* Voile pour garder le texte lisible sur la photo (plus fort sur mobile) */}
        <div className="absolute inset-0 bg-cpi-navy/65 md:bg-transparent md:bg-gradient-to-r md:from-cpi-navy/75 md:via-cpi-navy/25 md:to-transparent" />

        <div className="relative w-full max-w-[96rem] mx-auto px-6 md:px-10 py-14">
          <h1 className="font-display font-black text-white text-5xl sm:text-6xl md:text-7xl leading-[1.05]">
            Imaginez.<br />Concevez.<br />Réalisez.
          </h1>
          <Souligne className="my-6" />
          <p className="font-display font-bold text-white text-lg md:text-2xl">
            BTS Conception de Produits Industriels
          </p>
          <p className="text-white/85 text-base md:text-lg mt-1">Lycée Robert Doisneau</p>

          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            <Link
              href="/formation"
              className="inline-flex items-center justify-center gap-2 bg-white text-cpi-navy font-semibold text-[0.9375rem] px-6 py-3.5 rounded-lg hover:bg-cpi-bg transition-colors"
            >
              Découvrir le BTS <IconArrowRight size={18} />
            </Link>
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex items-center justify-center gap-2 border border-white/80 text-white font-semibold text-[0.9375rem] px-6 py-3.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <IconUser size={18} /> {user ? "Mon dashboard" : "Accéder à mon espace"}
            </Link>
          </div>
        </div>
      </section>
      </div>

      {/* ===== LA MÉCANIQUE PREND VIE ===== */}
      <section className="max-w-[96rem] mx-auto px-6 md:px-10 py-14 md:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-0 items-center">
        <div className="relative h-64 sm:h-80 lg:h-[26rem] rounded-2xl overflow-hidden shadow-xl lg:mr-10">
          <Image
            src={`${IMG}/reducteur1.webp`}
            alt="Réducteur à engrenages ouvert"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>

        <div className="lg:border-l lg:border-cpi-navy/50 lg:pl-10">
          <h2 className="font-display font-black text-cpi-navy text-3xl md:text-4xl">
            La mécanique prend vie
          </h2>
          <Souligne className="mt-4 mb-5" />
          <p className="leading-relaxed mb-6">
            Le BTS Conception de Produits Industriels (CPI) forme des techniciens supérieurs
            capables de concevoir, dimensionner et industrialiser des produits mécaniques,
            en s&apos;appuyant sur les outils numériques et sur une démarche de projet concrète.
          </p>

          <ul className="divide-y divide-cpi-navy/25">
            {atouts.map(({ icon: Icon, titre, texte }) => (
              <li key={titre} className="flex gap-5 py-4">
                <Icon size={40} stroke={1.4} className="text-cpi-teal shrink-0 mt-1" />
                <div>
                  <h3 className="font-display font-bold text-cpi-navy text-lg">{titre}</h3>
                  <p className="text-sm leading-relaxed">{texte}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== DE L'IDÉE AU PROTOTYPE ===== */}
      <section className="bg-cpi-band text-white">
        <div className="max-w-[96rem] mx-auto px-6 md:px-10 py-12 grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8 items-center">
          <div>
            <h2 className="font-display font-black text-3xl md:text-4xl">De l&apos;idée au prototype</h2>
            <span className="block w-14 h-1 rounded-full bg-white my-5" />
            <p className="text-white/90 leading-relaxed">
              Une démarche de conception complète, menée en mode projet, pour passer
              d&apos;une idée à un prototype fonctionnel.
            </p>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            {etapes.map((etape, i) => (
              <div key={etape.src} className="contents">
                <div className="relative flex-1 aspect-[4/3] rounded-xl overflow-hidden shadow-xl bg-white/10">
                  <Image src={etape.src} alt={etape.alt} fill sizes="(min-width: 1024px) 22vw, 33vw" className="object-cover" />
                </div>
                {i < etapes.length - 1 && (
                  <IconChevronRight className="shrink-0 w-5 h-5 sm:w-7 sm:h-7" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== NOS PROJETS ÉTUDIANTS ===== */}
      <section className="max-w-[96rem] mx-auto px-6 md:px-10 py-14 md:py-16">
        <h2 className="font-display font-black text-cpi-navy text-3xl md:text-4xl">Nos projets étudiants</h2>
        <Souligne className="mt-4 mb-8" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {projets.map((p) => (
            <article key={p.titre} className="bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition">
              <div className="relative h-48">
                <Image src={p.src} alt={p.titre} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="p-5">
                <h3 className="font-display font-bold text-cpi-navy text-lg mb-1">{p.titre}</h3>
                <p className="text-sm leading-relaxed">{p.texte}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ===== ACTUALITÉS (Firestore) ===== */}
      <section className="bg-white/60 border-t border-cpi-border">
        <div className="max-w-[96rem] mx-auto px-6 md:px-10 py-14 md:py-16">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display font-black text-cpi-navy text-3xl md:text-4xl">Dernières nouvelles du BTS CPI</h2>
              <Souligne className="mt-4" />
            </div>
            <Link
              href="/actualites"
              className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-cpi-navy hover:text-cpi-teal transition-colors shrink-0"
            >
              Voir toutes <IconArrowRight size={16} />
            </Link>
          </div>

          {chargement ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-2 border-cpi-teal border-t-transparent rounded-full animate-spin" />
            </div>
          ) : actualites.length === 0 ? (
            <div className="bg-white rounded-lg p-12 text-center text-sm">Aucune actualité pour le moment.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {actualites.map((actu) => (
                <Link
                  key={actu.id}
                  href={`/actualites/${actu.id}`}
                  className="group flex bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition min-h-[9.375rem]"
                >
                  <div className="relative w-2/5 shrink-0 bg-cpi-bg">
                    {actu.image ? (
                      <Image src={actu.image} alt={actu.titre} fill sizes="(min-width: 1024px) 14vw, 40vw" className="object-cover" />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-3xl">📰</span>
                    )}
                  </div>
                  <div className="flex flex-col p-4 min-w-0">
                    <p className="text-xs text-cpi-teal font-semibold mb-1">
                      {actu.tag}
                      {actu.dateCreation?.toDate && ` · ${actu.dateCreation.toDate().toLocaleDateString('fr-FR')}`}
                    </p>
                    <h3 className="font-bold text-cpi-navy leading-snug mb-1">{actu.titre}</h3>
                    <p className="text-xs leading-relaxed line-clamp-3">{actu.description}</p>
                    <IconArrowRight size={20} className="text-cpi-teal mt-auto pt-2 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="flex justify-center mt-8 sm:hidden">
            <Link href="/actualites" className="inline-flex items-center gap-1 text-sm font-semibold text-cpi-navy">
              Voir toutes les actualités <IconArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}