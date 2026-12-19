import Link from "next/link";
import Image from "next/image";
import {
  IconClock, IconFileText, IconMessageCircle, IconUsers, IconWorld, IconCalendar,
} from "@tabler/icons-react";

// Page sans interactivité : rendue côté serveur (plus rapide, pas de "use client")
// 📁 Photo à déposer dans /public/images/epreuves/
const IMG = "/images/epreuves";
const conteneur = "max-w-[96rem] mx-auto px-6 md:px-10";

// Type de modalité → couleur de la pastille (légende Écrit / Oral / Pratique)
const TYPES = {
  ecrit: { label: "Écrit", couleur: "bg-[#2f7fc1]" },
  oral: { label: "Oral", couleur: "bg-cpi-teal" },
  pratique: { label: "Pratique", couleur: "bg-[#d9a13b]" },
};

const obligatoires = [
  { code: "U1", titre: "Culture générale et expression", desc: "Analyser un sujet, structurer une réflexion et rédiger une expression argumentée.", duree: "4 heures", modalite: "Écrite", type: "ecrit", coef: 3 },
  { code: "U2", titre: "Langue vivante étrangère (Anglais)", desc: "Comprendre, s'exprimer et interagir à l'oral en anglais dans un contexte technique.", duree: "45 min", modalite: "CCF ou orale", type: "oral", coef: 2 },
  { code: "U31", titre: "Mathématiques", desc: "Mobiliser les outils mathématiques pour modéliser, résoudre et valider des problématiques du CPI.", duree: "2 heures", modalite: "CCF ou écrite", type: "ecrit", coef: 2 },
  { code: "U32", titre: "Physique-Chimie", desc: "Exploiter les lois et modèles de la physique et de la chimie appliqués aux produits industriels.", duree: "3 heures", modalite: "CCF ou pratique", type: "pratique", coef: 2 },
  { code: "U41", titre: "Expression du besoin et cahier des charges fonctionnel", desc: "Analyser un besoin, formaliser les fonctions et rédiger un cahier des charges fonctionnel.", rapport: "Rapport : 15 pages maximum.", duree: "30 min", modalite: "Orale", type: "oral", coef: 2 },
  { code: "U42", titre: "Conception préliminaire", desc: "Proposer et comparer des solutions techniques, justifier les choix et définir une solution retenue.", duree: "6 heures", modalite: "Écrite", type: "ecrit", coef: 6, cle: true },
  { code: "U51", titre: "Conception détaillée", desc: "Définir complètement la solution retenue (modélisation, dimensionnement, justification).", rapport: "Rapport : 30 pages maximum.", duree: "40 min (15+20+5)", modalite: "Orale", type: "oral", coef: 5, cle: true },
  { code: "U52", titre: "Soutenance du rapport de stage", desc: "Présenter le contexte, les travaux réalisés et les compétences acquises en entreprise.", rapport: "Rapport : 30 pages maximum.", duree: "20 min (10+10)", modalite: "Orale", type: "oral", coef: 1 },
  { code: "U61", titre: "Projet de prototypage", desc: "Concevoir et mettre en œuvre un prototype (virtuel ou physique) et en présenter les résultats.", duree: "20 min (10+10)", modalite: "CCF — Oral", type: "oral", coef: 2 },
  { code: "U62", titre: "Projet collaboratif d'optimisation", desc: "Conduire un projet d'optimisation en collaboration avec le BTS CPRP (Conception des Processus de Réalisation de Produits), de l'analyse à la validation des gains.", duree: "4 heures", modalite: "CCF — Pratique", type: "pratique", coef: 3 },
];

const facultatives = [
  { code: "EF1", titre: "Langue vivante étrangère", forme: "Orale", duree: "20 min" },
  { code: "EF2", titre: "Culture design de produit", forme: "CCF ou orale", duree: "20 min" },
  { code: "EF3", titre: "Engagement étudiant", forme: "CCF ou orale", duree: "20 min" },
];

const totalCoef = obligatoires.reduce((t, e) => t + e.coef, 0);
const plusLongue = "6h"; // U42

// Les 5 plus forts coefficients (tri stable : à égalité, l'ordre du tableau est gardé)
const topCoef = [...obligatoires].sort((a, b) => b.coef - a.coef).slice(0, 5);
const coefMax = topCoef[0].coef;
const couleursBarres = ["bg-cpi-navy", "bg-cpi-band", "bg-[#7fa3c2]", "bg-[#7fa3c2]", "bg-[#a9c1d6]"];

const leSaviezVous = [
  "U42 est de coefficient 6.",
  "U51 est évaluée à 30 % par l'équipe pédagogique et 70 % par le jury externe.",
  "U42 et U51 sont les plus fortement pondérées.",
  "Les CCF sont évalués en cours d'année.",
];

const conseils = [
  { icon: IconClock, titre: "Gérez votre temps", desc: "Anticipez la charge de travail, planifiez vos révisions et entraînez-vous dans les conditions de l'examen." },
  { icon: IconFileText, titre: "Soignez vos rapports", desc: "Rédigez des documents clairs, structurés et illustrés, en respectant les limites (15 ou 30 pages selon l'épreuve)." },
  { icon: IconMessageCircle, titre: "Préparez vos oraux", desc: "Structurez votre présentation, illustrez vos propos avec des supports pertinents et entraînez-vous régulièrement." },
  { icon: IconUsers, titre: "Travaillez en équipe", desc: "Collaborez efficacement, répartissez les tâches et valorisez la complémentarité des compétences, notamment pour U62 (avec le BTS CPRP)." },
  { icon: IconWorld, titre: "Pratiquez l'anglais", desc: "Entraînez-vous à l'oral sur des sujets techniques liés au CPI (produits, solutions, conception) pour gagner en aisance." },
  { icon: IconCalendar, titre: "Anticipez les deadlines", desc: "Respectez les échéances de rendu (rapports, dossiers, maquettes, etc.) et gardez des marges pour les relectures et les imprévus." },
];

function Souligne({ className = "" }) {
  return <span className={`block w-16 h-1 rounded-full bg-cpi-teal ${className}`} />;
}

function Titre({ children, className = "" }) {
  return (
    <div className={className}>
      <h2 className="font-display font-black text-cpi-navy text-3xl md:text-[2.5rem] leading-tight">{children}</h2>
      <Souligne className="mt-3" />
    </div>
  );
}

const Pastille = ({ type }) => (
  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${TYPES[type].couleur}`} aria-hidden="true" />
);

export default function EpreuvesPage() {
  return (
    <div className="bg-cpi-bg text-cpi-ink">

      {/* ===== HERO ===== */}
      <section className="max-w-[96rem] mx-auto grid grid-cols-1 lg:grid-cols-[45%_55%]">
        <div className="px-6 md:px-10 py-12 lg:py-16 flex flex-col justify-center">
          <h1 className="font-display font-black text-cpi-navy text-4xl md:text-5xl xl:text-[3.4rem] leading-[1.1]">
            Les épreuves du<br />BTS CPI
          </h1>
          <Souligne className="my-6 w-20" />
          <p className="text-lg md:text-xl text-cpi-navy max-w-xl">
            {obligatoires.length} épreuves obligatoires réparties sur deux ans, avec un total de {totalCoef} points de coefficient.
          </p>
        </div>
        <div className="relative h-64 sm:h-80 lg:h-auto lg:min-h-[24rem] mx-6 md:mx-10 mb-8 lg:my-10 lg:ml-0 rounded-2xl overflow-hidden shadow-xl">
          <Image src={`${IMG}/hero-epreuves.png`} alt="Étudiant du BTS CPI en épreuve écrite de conception" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
        </div>
      </section>

      {/* ===== CHIFFRES CLÉS ===== */}
      <section className="bg-cpi-band text-white">
        <div className={`${conteneur} grid grid-cols-2 md:grid-cols-4 md:divide-x divide-white/40 gap-y-4 py-5`}>
          {[
            { valeur: obligatoires.length, label: "épreuves obligatoires" },
            { valeur: totalCoef, label: "points de coefficient" },
            { valeur: facultatives.length, label: "épreuves facultatives" },
            { valeur: plusLongue, label: "épreuve la plus longue" },
          ].map((c) => (
            <div key={c.label} className="text-center px-2">
              <p className="font-display font-bold text-2xl md:text-4xl leading-tight">{c.valeur}</p>
              <p className="text-sm md:text-lg text-white/90">{c.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== ÉPREUVES OBLIGATOIRES ===== */}
      <section className={`${conteneur} py-10`}>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
          <Titre>Épreuves obligatoires</Titre>
          <ul className="flex gap-6 text-cpi-navy">
            {Object.entries(TYPES).map(([k, t]) => (
              <li key={k} className="flex items-center gap-2"><Pastille type={k} />{t.label}</li>
            ))}
          </ul>
        </div>

        {/* Tableau (ordinateur / tablette) */}
        <div className="hidden md:block bg-cpi-card rounded-xl shadow-md overflow-hidden">
          <table className="w-full text-left text-cpi-navy">
            <thead className="bg-cpi-band text-white">
              <tr>
                <th className="px-5 py-3 font-semibold w-24">Unité</th>
                <th className="px-5 py-3 font-semibold">Épreuve</th>
                <th className="px-5 py-3 font-semibold w-44">Durée</th>
                <th className="px-5 py-3 font-semibold w-52">Modalité</th>
                <th className="px-5 py-3 font-semibold w-20 text-center">Coef.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cpi-navy/20">
              {obligatoires.map((e) => (
                <tr key={e.code} className={e.cle ? "bg-cpi-card-strong" : ""}>
                  <td className="px-5 py-3 font-bold text-lg">{e.code}</td>
                  <td className="px-5 py-3 border-l border-cpi-navy/15">
                    <p className="font-bold">{e.titre}</p>
                    <p className="text-sm text-cpi-navy/85 leading-snug">{e.desc}</p>
                    {e.rapport && <p className="text-sm text-cpi-navy/85">{e.rapport}</p>}
                  </td>
                  <td className="px-5 py-3 border-l border-cpi-navy/15">{e.duree}</td>
                  <td className="px-5 py-3 border-l border-cpi-navy/15">
                    <span className="flex items-center gap-2"><Pastille type={e.type} />{e.modalite}</span>
                  </td>
                  <td className="px-5 py-3 border-l border-cpi-navy/15 text-center font-bold text-lg">{e.coef}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Cartes (mobile) */}
        <ul className="md:hidden space-y-3">
          {obligatoires.map((e) => (
            <li key={e.code} className={`rounded-xl shadow-md p-4 ${e.cle ? "bg-cpi-card-strong" : "bg-cpi-card"}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="font-display font-black text-cpi-navy text-xl">{e.code}</p>
                <span className="text-sm font-bold text-white bg-cpi-navy rounded-full px-3 py-0.5 shrink-0">coef {e.coef}</span>
              </div>
              <p className="font-bold text-cpi-navy mt-1">{e.titre}</p>
              <p className="text-sm text-cpi-navy/85 leading-snug mt-1">{e.desc}</p>
              {e.rapport && <p className="text-sm text-cpi-navy/85">{e.rapport}</p>}
              <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-sm text-cpi-navy">
                <span className="flex items-center gap-1.5"><IconClock size={16} />{e.duree}</span>
                <span className="flex items-center gap-2"><Pastille type={e.type} />{e.modalite}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ===== ÉPREUVES FACULTATIVES + PIX ===== */}
      <section className={`${conteneur} pb-10`}>
        <Titre className="mb-6">Épreuves facultatives</Titre>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {facultatives.map((f) => (
            <div key={f.code} className="bg-cpi-card rounded-xl shadow-md p-3 flex items-center gap-4">
              <span className="bg-cpi-card-strong text-cpi-navy font-display font-black text-xl rounded-lg px-4 py-3">{f.code}</span>
              <div>
                <p className="font-bold text-cpi-navy">{f.titre}</p>
                <p className="flex items-center gap-2 text-cpi-navy text-sm mt-0.5"><Pastille type="oral" />{f.forme} • {f.duree}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 bg-cpi-card-strong border-l-4 border-l-cpi-teal rounded-lg px-5 py-3 flex flex-col md:flex-row md:items-center gap-2 md:gap-0">
          <p className="font-display font-black text-cpi-navy text-xl md:pr-6 md:mr-6 md:border-r md:border-cpi-navy/50 shrink-0">Certification PIX</p>
          <p className="text-cpi-navy">Certification nationale des compétences numériques — obligatoire, passée en cours d&apos;année sur 2 heures.</p>
        </div>
      </section>

      {/* ===== RÉPARTITION DES COEFFICIENTS + LE SAVIEZ-VOUS ===== */}
      <section className="border-t border-cpi-border">
        <div className={`${conteneur} py-10 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-0`}>
          <div className="lg:pr-12">
            <Titre className="mb-6">Répartition des coefficients</Titre>
            <ul className="space-y-2.5">
              {topCoef.map((e, i) => (
                <li key={e.code} className="flex items-center gap-3">
                  <span className="w-10 font-bold text-cpi-navy shrink-0">{e.code}</span>
                  <span className={`h-6 rounded-sm ${couleursBarres[i]}`} style={{ width: `${(e.coef / coefMax) * 75}%` }} />
                  <span className="font-semibold text-cpi-navy">{e.coef}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:pl-12 lg:border-l lg:border-cpi-navy/50 flex flex-col justify-center">
            <h2 className="font-display font-black text-cpi-navy text-2xl md:text-3xl mb-4">Le saviez-vous ?</h2>
            <ul className="space-y-2">
              {leSaviezVous.map((t) => (
                <li key={t} className="flex gap-3 text-cpi-navy">
                  <span className="w-2 h-2 rounded-full bg-cpi-teal shrink-0 mt-2" aria-hidden="true" />{t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== CONSEILS POUR RÉUSSIR ===== */}
      <section className="border-t border-cpi-border">
        <div className={`${conteneur} py-10`}>
          <Titre className="mb-6">Conseils pour réussir</Titre>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {conseils.map(({ icon: Icon, titre, desc }) => (
              <div key={titre} className="bg-cpi-card rounded-xl shadow-md hover:shadow-xl hover:-translate-y-1 transition p-5 flex gap-4">
                <Icon size={44} stroke={1.3} className="text-cpi-navy shrink-0" />
                <div>
                  <h3 className="font-bold text-cpi-navy text-lg">{titre}</h3>
                  <p className="text-sm text-cpi-navy/85 leading-snug mt-1">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== BANDEAU RESSOURCES ===== */}
      <section className="bg-cpi-navy text-white">
        <div className={`${conteneur} py-10 text-center`}>
          <h2 className="font-display font-black text-2xl md:text-4xl">Accédez aux ressources pour préparer vos épreuves</h2>
          <p className="text-white/90 md:text-lg mt-3">Cours, TD, TP, sujets d&apos;examens et anciens projets disponibles sur la plateforme.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-4 mt-7">
            <Link href="/dashboard/ressources" className="bg-white text-cpi-navy font-semibold px-8 py-3 rounded-md hover:bg-cpi-bg transition-colors">
              Accéder aux ressources
            </Link>
            <Link href="/formation" className="border-2 border-white text-white font-semibold px-8 py-3 rounded-md hover:bg-white/10 transition-colors">
              Voir la formation
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
