"use client";

import { useEffect, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  IconSettings, IconRuler2, IconBox, IconBuildingFactory2,
  IconMathFunction, IconAtom, IconLanguage, IconBook,
  IconMail, IconUser, IconArrowRight,
} from "@tabler/icons-react";

// Badges pastel : une couleur et une icône par matière (mêmes identifiants que l'inscription)
const MATIERES = {
  // Enseignements professionnels
  comportement:      { label: "Comportement mécanique", icon: IconSettings,         cls: "bg-[#e3f4ec] text-[#1f6b4f]", groupe: "pro" },
  construction:      { label: "Construction mécanique", icon: IconRuler2,           cls: "bg-[#e4ecf8] text-[#2c5a94]", groupe: "pro" },
  conception:        { label: "Conception mécanique",   icon: IconBox,              cls: "bg-[#ebe9fb] text-[#4b43a0]", groupe: "pro" },
  industrialisation: { label: "Industrialisation",      icon: IconBuildingFactory2, cls: "bg-[#fbefd9] text-[#8a5a12]", groupe: "pro" },
  // Enseignements généraux
  mathematiques:     { label: "Mathématiques",                  icon: IconMathFunction, cls: "bg-[#e6f0f3] text-[#1b6377]", groupe: "general" },
  physique:          { label: "Physique-chimie",                icon: IconAtom,         cls: "bg-[#f1e8f6] text-[#6b3f8a]", groupe: "general" },
  anglais:           { label: "Anglais",                        icon: IconLanguage,     cls: "bg-[#fbe7e4] text-[#9a3b2c]", groupe: "general" },
  culture:           { label: "Culture générale et expression", icon: IconBook,         cls: "bg-[#eef0e2] text-[#5a6420]", groupe: "general" },
};

const ONGLETS = [
  { id: "pro", label: "Enseignements professionnels" },
  { id: "general", label: "Enseignements généraux" },
];

const initiales = (p) => `${p.prenom?.charAt(0) || ""}${p.nom?.charAt(0) || ""}`.toUpperCase();

function CarteProf({ prof }) {
  const matieres = (prof.matieres || []).filter((m) => MATIERES[m]);
  return (
    <article className="flex flex-col bg-white rounded-2xl border border-cpi-border border-l-4 border-l-[#2f6fbd] shadow-[0_2px_10px_rgba(15,44,76,0.06)] hover:shadow-[0_6px_20px_rgba(15,44,76,0.10)] transition-shadow p-6">
      {/* Photo ou initiales + nom */}
      <div className="flex items-center gap-5">
        {prof.photoUrl ? (
          <Image
            src={prof.photoUrl}
            alt={`${prof.prenom} ${prof.nom}`}
            width={80}
            height={80}
            className="w-20 h-20 rounded-full object-cover ring-4 ring-cpi-bg shrink-0"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-cpi-navy text-white ring-4 ring-cpi-bg flex items-center justify-center font-display font-black text-2xl shrink-0" aria-hidden="true">
            {initiales(prof)}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="font-display font-bold text-xl text-cpi-navy leading-tight break-words">
            {prof.prenom} {prof.nom}
          </h2>
          <p className="text-sm text-cpi-ink mt-1">Professeur BTS CPI</p>
        </div>
      </div>

      {/* Toutes ses matières */}
      {matieres.length > 0 && (
        <ul className="flex flex-wrap gap-2 mt-5">
          {matieres.map((m) => {
            const { label, icon: Icon, cls } = MATIERES[m];
            return (
              <li key={m} className={`inline-flex items-center gap-2 text-[0.8rem] font-medium px-3 py-1.5 rounded-full ${cls}`}>
                <Icon size={16} stroke={1.8} /> {label}
              </li>
            );
          })}
        </ul>
      )}

      {prof.description && (
        <p className="text-sm text-cpi-ink leading-relaxed mt-4">{prof.description}</p>
      )}

      {/* Coordonnées et expérience */}
      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-cpi-border pt-4 text-sm">
          <a href={`mailto:${prof.email}`} className="inline-flex items-center gap-2 text-cpi-ink hover:text-cpi-teal min-w-0">
            <IconMail size={18} className="shrink-0" />
            <span className="truncate">{prof.email}</span>
          </a>
          <div className="flex items-center gap-4 shrink-0">
            {prof.anneesExperience && (
              <span className="inline-flex items-center gap-1.5 text-cpi-ink">
                <IconUser size={17} /> {prof.anneesExperience} an{Number(prof.anneesExperience) > 1 ? "s" : ""} d'expérience
              </span>
            )}
            <a href={`mailto:${prof.email}`} className="font-semibold text-cpi-teal hover:underline">Contacter</a>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function EquipePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profs, setProfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [onglet, setOnglet] = useState("pro");

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    getDocs(query(collection(db, "users"), where("role", "==", "PROF"), where("statut", "==", "actif")))
      .then((snap) => setProfs(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  // Un prof apparaît dans un onglet s'il a au moins une matière de ce groupe
  // (il peut donc figurer dans les deux). Un prof sans matière va dans « professionnels ».
  const dansOnglet = (p, id) => {
    const groupes = (p.matieres || []).map((m) => MATIERES[m]?.groupe).filter(Boolean);
    return groupes.length ? groupes.includes(id) : id === "pro";
  };
  const affiches = profs
    .filter((p) => dansOnglet(p, onglet))
    .sort((a, b) => `${a.nom}${a.prenom}`.localeCompare(`${b.nom}${b.prenom}`, "fr"));

  return (
    <div className="min-h-screen bg-cpi-bg pb-16">
      {/* Bandeau photo */}
      <section className="relative h-56 md:h-72 bg-[url('/salle_cao.jpeg')] bg-cover bg-[center_40%]">
        <div className="absolute inset-0 bg-gradient-to-b from-cpi-navy/10 via-cpi-navy/40 to-cpi-navy/90" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 px-6 md:px-12 pb-7">
          <h1 className="font-display font-black text-3xl md:text-5xl text-white">L'équipe pédagogique</h1>
          <p className="text-white/85 text-sm md:text-base mt-2">BTS Conception de Produits Industriels · Lycée Robert Doisneau</p>
        </div>
      </section>

      <div className="px-6 md:px-12 pt-8 max-w-[96rem]">
        <p className="text-cpi-ink leading-relaxed max-w-3xl">
          Les enseignants qui vous accompagnent pendant les deux années du BTS, en cours, en atelier,
          pendant le stage et tout au long du projet.
        </p>

        {/* Onglets */}
        <div role="tablist" aria-label="Type d'enseignement" className="flex flex-wrap gap-2 mt-8 pb-3 border-b border-cpi-border">
          {ONGLETS.map((o) => {
            const actif = onglet === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="tab"
                aria-selected={actif}
                onClick={() => setOnglet(o.id)}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  actif ? "bg-cpi-navy text-white" : "text-cpi-navy hover:bg-white/70"
                }`}
              >
                {o.label}
              </button>
            );
          })}
        </div>

        {/* Cartes : deux par ligne */}
        <div role="tabpanel" className="mt-6">
          {authLoading || loading ? (
            <div className="flex justify-center py-20">
              <div className="w-8 h-8 border-2 border-cpi-teal border-t-transparent rounded-full animate-spin" />
            </div>
          ) : affiches.length === 0 ? (
            <p className="bg-white border border-cpi-border rounded-2xl p-8 text-center text-sm text-cpi-ink">
              {onglet === "general"
                ? "Les enseignants des matières générales seront bientôt présentés ici."
                : "Aucun enseignant à afficher pour le moment."}
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {affiches.map((p) => <CarteProf key={p.id} prof={p} />)}
            </div>
          )}
        </div>

        {/* Contact */}
        <div className="mt-12 bg-cpi-navy text-white rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-display font-bold text-lg">Une question sur la formation&nbsp;?</p>
            <p className="text-sm text-white/80 mt-1">Pour l'inscription, les stages ou l'organisation du BTS.</p>
          </div>
          <Link href="/contact" className="inline-flex items-center gap-2 self-start sm:self-auto bg-white text-cpi-navy font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-cpi-bg transition-colors">
            Nous contacter <IconArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
