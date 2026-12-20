import Link from "next/link";
import Image from "next/image";
import {
  IconClipboardList, IconBulb, IconDeviceDesktop, IconSettings, IconBox,
  IconArrowRight, IconUsers, IconExternalLink, IconMail, IconBriefcase,
} from "@tabler/icons-react";

// Page sans interactivité : rendue côté serveur (plus rapide, pas de "use client")
// 📁 Photos et logos à déposer dans /public/images/formation/
const IMG = "/images/formation";
const PARCOURSUP = "https://www.parcoursup.gouv.fr";
const conteneur = "max-w-[96rem] mx-auto px-6 md:px-10";

const chiffres = [
  { valeur: "2 ans", label: "de formation" },
  { valeur: "8 semaines", label: "de stage en entreprise" },
  { valeur: "Bac+2", label: "diplôme national" },
];

const objectifs = [
  "Analyser un besoin et un cahier des charges.",
  "Concevoir des solutions techniques adaptées.",
  "Modéliser en 3D des produits et réaliser les plans (CAO/DAO).",
  "Développer et valider des prototypes.",
];

const matieres = [
  { img: "matiere-comportement.png", titre: "Comportement mécanique", desc: "Étude des efforts, résistances et déformations (RDM, simulations)." },
  { img: "matiere-construction.png", titre: "Construction mécanique", desc: "Définition des liaisons, cotation, tolérances et choix des solutions techniques." },
  { img: "matiere-conception.png", titre: "Conception mécanique", desc: "Conception de produits complexes, assemblages et choix de solutions." },
  { img: "matiere-industrialisation.webp", titre: "Industrialisation", desc: "Préparation de la fabrication, choix de procédés et réalisation de prototypes." },
];

const generaux = ["Culture générale et expression", "Anglais", "Mathématiques", "Physique-Chimie"];

const competences = [
  { icon: IconClipboardList, titre: "Analyse du besoin", desc: "Identifier les attentes et les contraintes du projet." },
  { icon: IconBulb, titre: "Conception préliminaire", desc: "Proposer et comparer des solutions techniques." },
  { icon: IconDeviceDesktop, titre: "CAO / DAO", desc: "Modéliser en 3D et produire les plans." },
  { icon: IconSettings, titre: "Conception détaillée", desc: "Définir et valider la solution technique retenue." },
  { icon: IconBox, titre: "Prototypage", desc: "Réaliser et tester une maquette ou un prototype." },
];

const logiciels = [
  { img: "logo-solidworks.PNG", nom: "SolidWorks" },
  { img: "logo-catia.png", nom: "CATIA V5" },
  { img: "logo-Meca3D.PNG", nom: "Meca3D" },
  // Pas encore de fichier logo : le nom s'affiche en texte. Ajoutez img: "logo-rdm6.png" quand vous l'aurez.
  { nom: "RDM6" },
];

const debouches = [
  { metier: "Technicien bureau d'études", desc: "conception, modélisation et mise en plan de produits industriels." },
  { metier: "Dessinateur projeteur", desc: "réalisation des modèles 3D et de la définition des pièces et ensembles." },
  { metier: "Technicien méthodes", desc: "préparation et optimisation de la fabrication des produits." },
];

const poursuites = [
  { titre: "Licence Pro", desc: "Spécialisation en conception, industrialisation ou production." },
  { titre: "Prépa ATS", desc: "Préparation en un an aux concours des écoles d'ingénieurs." },
  { titre: "École d'ingénieurs", desc: "Poursuite d'études par concours ou sur dossier (écoles généralistes ou spécialisées)." },
  { titre: "BUT / Licence", desc: "Poursuite possible en BUT (ex. GMP) ou en licence universitaire (sciences pour l'ingénieur, mécanique)." },
];

const bacs = [
  "Bac général (toutes spécialités)",
  "Bac STI2D — Sciences et Technologies",
  "Bac Pro EDPI / MP3D",
  "Bac Pro TRPM (Technicien en Réalisation de Produits Mécaniques)",
];

const qualites = ["Rigueur", "Curiosité", "Créativité", "Esprit d'analyse", "Travail en équipe", "Organisation", "Communication"];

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

// Petit carré bleu-vert devant les listes (comme la maquette)
const Puce = () => <span className="w-2.5 h-2.5 bg-cpi-teal shrink-0 mt-[0.45rem]" aria-hidden="true" />;

export default function FormationPage() {
  return (
    <div className="bg-cpi-bg text-cpi-ink">

      {/* ===== HERO : texte à gauche, photo à droite ===== */}
      <section className="max-w-[96rem] mx-auto grid grid-cols-1 lg:grid-cols-[45%_55%]">
        <div className="px-6 md:px-10 py-12 lg:py-16 flex flex-col justify-center">
          <h1 className="font-display font-black text-cpi-navy text-4xl md:text-5xl xl:text-[3.4rem] leading-[1.1]">
            BTS Conception de Produits Industriels
          </h1>
          <Souligne className="my-6 w-20" />
          <p className="text-lg md:text-xl text-cpi-navy max-w-xl">
            Formez-vous aux métiers de la conception mécanique et du bureau d&apos;études.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            <a href={PARCOURSUP} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center bg-cpi-navy text-white font-semibold px-6 py-3.5 rounded-md hover:bg-cpi-teal transition-colors">
              Candidater sur Parcoursup
            </a>
            <Link href="/contact" className="inline-flex items-center justify-center border-2 border-cpi-navy text-cpi-navy font-semibold px-6 py-3 rounded-md hover:bg-cpi-navy hover:text-white transition-colors">
              Nous contacter
            </Link>
          </div>
        </div>
        <div className="relative h-64 sm:h-80 lg:h-auto lg:min-h-[26rem] mx-6 md:mx-10 mb-8 lg:my-10 lg:ml-0 rounded-2xl overflow-hidden shadow-xl">
          <Image src={`${IMG}/hero-formation.webp`} alt="Étudiants du BTS CPI en conception assistée par ordinateur" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
        </div>
      </section>

      {/* ===== CHIFFRES CLÉS ===== */}
      <section className="bg-cpi-band text-white">
        <div className={`${conteneur} grid grid-cols-3 divide-x divide-white/40 py-5`}>
          {chiffres.map((c) => (
            <div key={c.valeur} className="text-center px-2">
              <p className="font-display font-bold text-lg sm:text-2xl md:text-4xl leading-tight whitespace-nowrap">{c.valeur}</p>
              <p className="text-sm md:text-lg text-white/90">{c.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== DEVENEZ EXPERT ===== */}
      <section className={`${conteneur} pt-10 pb-0`}>
        <Titre className="mb-6">Devenez expert en conception industrielle</Titre>
      </section>
      <section className="max-w-[96rem] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center">
        <div className="relative h-64 sm:h-80 lg:h-[22rem] mx-6 md:mx-10 lg:mr-0 rounded-2xl overflow-hidden shadow-xl">
          <Image src={`${IMG}/expert.png`} alt="Étudiant mesurant une pièce de réducteur au pied à coulisse" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="px-6 md:px-10 lg:px-12 py-10 text-cpi-navy">
          <p className="text-lg leading-relaxed mb-5">
            Le BTS CPI vous forme à la conception, au développement et à la définition de produits
            industriels, de l&apos;analyse du besoin jusqu&apos;à la réalisation de prototypes.
          </p>
          <ul className="space-y-2.5">
            {objectifs.map((o) => (
              <li key={o} className="flex gap-3 text-lg"><Puce />{o}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== MATIÈRES ===== */}
      <section className="border-t border-cpi-border">
        <div className={`${conteneur} py-10`}>
          <Titre className="mb-6">Les matières enseignées</Titre>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-5 sm:gap-5">
            {matieres.map((m) => (
              <article key={m.titre} className="bg-cpi-card rounded-xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition">
                <div className="relative aspect-[2/1] bg-white">
                  <Image src={`${IMG}/${m.img}`} alt={m.titre} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                </div>
                <div className="p-3 sm:p-4">
                  <h3 className="font-bold text-cpi-navy text-sm sm:text-lg leading-tight">{m.titre}</h3>
                  <p className="text-xs sm:text-sm text-cpi-navy/90 leading-snug mt-1">{m.desc}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-6 bg-cpi-card shadow-md rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-0">
            <p className="font-bold text-cpi-navy md:pr-6 md:mr-6 md:border-r md:border-cpi-navy/50 shrink-0">Enseignements généraux</p>
            <ul className="flex flex-wrap md:flex-nowrap md:justify-between md:flex-1 gap-x-8 gap-y-2">
              {generaux.map((g) => (
                <li key={g} className="flex items-center gap-2 text-sm text-cpi-navy">
                  <span className="w-2.5 h-2.5 bg-cpi-teal" aria-hidden="true" />{g}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ===== COMPÉTENCES : 5 étapes reliées par des flèches ===== */}
      <section className="border-t border-cpi-border">
        <div className={`${conteneur} py-10`}>
          <Titre className="mb-8">Compétences développées</Titre>
          <ol className="flex flex-col md:flex-row md:items-start gap-5 md:gap-2">
            {competences.map(({ icon: Icon, titre, desc }, i) => (
              <li key={titre} className="contents">
                <div className="flex-1 flex md:block items-start gap-4 md:text-center">
                  <Icon stroke={1.2} className="text-cpi-navy shrink-0 w-11 h-11 md:w-16 md:h-16 md:mx-auto" />
                  <div>
                    <h3 className="font-bold text-cpi-navy md:mt-3">{titre}</h3>
                    <p className="text-sm text-cpi-navy/90 leading-snug mt-1">{desc}</p>
                  </div>
                </div>
                {i < competences.length - 1 && (
                  <IconArrowRight size={30} className="hidden md:block text-cpi-teal shrink-0 md:mt-6" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>

          <div className="mt-8 flex items-center gap-4">
            <span className="hidden md:block flex-1 h-px bg-cpi-navy/50" />
            <p className="flex items-center gap-3 text-cpi-navy text-sm md:text-base">
              <IconUsers size={26} stroke={1.4} className="shrink-0" />
              <span><strong>Un travail en mode projet et en collaboration,</strong> au plus proche des pratiques du bureau d&apos;études.</span>
            </p>
            <span className="hidden md:block flex-1 h-px bg-cpi-navy/50" />
          </div>
        </div>
      </section>

      {/* ===== LOGICIELS ===== */}
      <section className="border-y border-cpi-border bg-white/40">
        <div className={`${conteneur} py-5 flex flex-col lg:flex-row lg:items-center gap-5`}>
          <h2 className="font-display font-black text-cpi-navy text-2xl md:text-3xl shrink-0 lg:pr-10">Logiciels utilisés</h2>
          <ul className="grid grid-cols-2 md:grid-cols-4 flex-1 gap-y-4 md:divide-x md:divide-cpi-navy/50">
            {logiciels.map((l) => (
              <li key={l.nom} className="relative h-16 md:h-20 mx-4 md:mx-6 flex items-center justify-center">
                {l.img ? (
                  <Image src={`${IMG}/${l.img}`} alt={l.nom} fill sizes="(min-width: 768px) 20vw, 45vw" className="object-contain" />
                ) : (
                  <span className="font-black italic text-cpi-navy text-2xl md:text-3xl tracking-tight">{l.nom}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== STAGE (photo + texte) | DÉBOUCHÉS ===== */}
      <section className="max-w-[96rem] mx-auto grid grid-cols-1 lg:grid-cols-[60%_40%]">
        <div className="relative min-h-[18rem] lg:min-h-[20rem] flex items-center overflow-hidden mx-6 md:mx-10 mt-8 lg:my-8 lg:mr-0 rounded-2xl shadow-xl">
          <Image src={`${IMG}/stage.png`} alt="Étudiant en stage dans un bureau d'études" fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-cpi-navy/90 via-cpi-navy/70 to-transparent" />
          <div className="relative px-6 md:px-10 py-10 max-w-md text-white">
            <h2 className="font-display font-black text-3xl md:text-[2.5rem] leading-tight">8 semaines<br />en entreprise</h2>
            <p className="mt-4 leading-snug text-white/95">
              Une immersion en milieu professionnel pour mettre en pratique vos compétences,
              découvrir le fonctionnement d&apos;un bureau d&apos;études et renforcer votre projet.
            </p>
          </div>
        </div>
        <div className="px-6 md:px-10 py-10 flex flex-col justify-center">
          <h2 className="font-display font-black text-cpi-navy text-2xl md:text-3xl mb-5">Débouchés professionnels</h2>
          <ul className="space-y-4">
            {debouches.map((d) => (
              <li key={d.metier} className="flex gap-3 text-cpi-navy">
                <Puce /><span><strong>{d.metier} :</strong> {d.desc}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== POURSUITES D'ÉTUDES ===== */}
      <section className="border-t border-cpi-border">
        <div className={`${conteneur} py-10`}>
          <h2 className="font-display font-black text-cpi-navy text-2xl md:text-3xl mb-6">Poursuites d&apos;études</h2>
          <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6 lg:divide-x lg:divide-cpi-navy/50">
            {poursuites.map((p, i) => (
              <li key={p.titre} className={`${i > 0 ? "lg:pl-8" : ""} lg:pr-8`}>
                <h3 className="font-display font-bold text-cpi-navy text-lg">{p.titre}</h3>
                <p className="text-sm text-cpi-navy/90 leading-snug mt-1">{p.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== CONDITIONS D'ADMISSION ===== */}
      <section className="max-w-[96rem] mx-auto border-t border-cpi-border grid grid-cols-1 lg:grid-cols-[68%_32%]">
        <div className="px-6 md:px-10 py-10">
          <Titre className="mb-6">Conditions d&apos;admission</Titre>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-0 md:divide-x md:divide-cpi-navy/50">
            <div className="md:pr-8">
              <h3 className="font-display font-bold text-cpi-navy text-xl bg-cpi-border/70 px-4 py-2 mb-4">Baccalauréats acceptés</h3>
              <ul className="space-y-2 pl-4">
                {bacs.map((b) => (
                  <li key={b} className="flex gap-3 text-cpi-navy text-lg leading-snug">
                    <span className="w-2 h-2 rounded-full bg-cpi-teal shrink-0 mt-2.5" aria-hidden="true" />{b}
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:pl-8">
              <h3 className="font-display font-bold text-cpi-navy text-xl bg-cpi-border/70 px-4 py-2 mb-4">Qualités recherchées</h3>
              <ul className="grid grid-cols-2 md:grid-cols-1 gap-y-1 gap-x-4 pl-4">
                {qualites.map((q) => (
                  <li key={q} className="flex gap-3 text-cpi-navy text-lg leading-snug">
                    <span className="w-2 h-2 rounded-full bg-cpi-teal shrink-0 mt-2.5" aria-hidden="true" />{q}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="relative h-64 lg:h-auto mx-6 md:mx-10 mb-8 lg:my-10 lg:ml-0 rounded-2xl overflow-hidden shadow-xl">
          <Image src={`${IMG}/admission2.png`} alt="Plan technique et pièce mécanique" fill sizes="(min-width: 1024px) 32vw, 100vw" className="object-cover" />
        </div>
      </section>

      {/* ===== COMMENT S'INSCRIRE ===== */}
      <section className="border-t border-cpi-border">
        <div className={`${conteneur} py-10`}>
          <div className="grid grid-cols-1 lg:grid-cols-[60%_40%] gap-8 lg:gap-0 items-center">
            <div className="lg:pr-10 lg:border-r lg:border-cpi-navy/50">
              <Titre className="mb-5">Comment s&apos;inscrire ?</Titre>
              <p className="text-lg text-cpi-navy leading-relaxed">
                Les candidatures se font via la plateforme nationale Parcoursup.
                N&apos;hésitez pas à nous contacter pour toute question sur la formation.
              </p>
            </div>
            <div className="lg:pl-12">
              {/* ⚠️ Chiffre à vérifier avant publication */}
              <p className="font-display font-black text-cpi-teal text-5xl md:text-6xl">+90%</p>
              <p className="text-lg text-cpi-navy mt-1">Taux de réussite moyen au BTS CPI en France</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mt-10">
            <a href={PARCOURSUP} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 bg-cpi-navy text-white font-semibold text-lg px-6 py-4 rounded-md hover:bg-cpi-teal transition-colors">
              <IconExternalLink size={24} /> Candidater sur Parcoursup
            </a>
            <Link href="/contact" className="flex items-center justify-center gap-3 border-2 border-cpi-teal text-cpi-navy font-semibold text-lg px-6 py-3.5 rounded-md hover:bg-white transition-colors">
              <IconMail size={24} /> Contacter l&apos;équipe pédagogique
            </Link>
            <Link href="/stages" className="flex items-center justify-center gap-3 border-2 border-cpi-teal text-cpi-navy font-semibold text-lg px-6 py-3.5 rounded-md hover:bg-white transition-colors">
              <IconBriefcase size={24} /> Rechercher un stage
            </Link>
          </div>
        </div>
      </section>



    </div>
  );
}