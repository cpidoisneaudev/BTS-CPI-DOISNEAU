'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { doc, getDoc } from 'firebase/firestore';
import {
  IconCalendar, IconArrowRight, IconMail, IconBuildingFactory, IconCircleCheck,
  IconFileText, IconDeviceLaptop, IconSettings, IconChartBar, IconUsers,
  IconSearch, IconHeartHandshake, IconInfoCircle, IconList,
} from '@tabler/icons-react';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';

// 📁 Photos à déposer dans /public/images/stage/
const IMG = '/images/stage';
const conteneur = 'max-w-[96rem] mx-auto px-6 md:px-10';

const secteurs = [
  { label: 'Automobile', img: `${IMG}/02_automobile.webp` },
  { label: 'Aéronautique', img: `${IMG}/03_aeronautique.webp` },
  { label: 'Robotique', img: `${IMG}/04_robotique.webp` },
  { label: 'Médical', img: `${IMG}/05_medical.webp` },
  { label: 'Énergie', img: `${IMG}/06_energie.webp` },
  { label: 'Naval', img: `${IMG}/07_naval.webp` },
  { label: 'Ferroviaire', img: `${IMG}/08_ferroviaire.webp` },
  { label: 'Défense', img: `${IMG}/09_defense.webp` },
];

const competences = [
  { code: 'C1', img: 'competence-c1.webp', titre: "S'intégrer dans un environnement professionnel", desc: "Comprendre l'organisation, les méthodes et les enjeux de l'entreprise, et adopter une posture professionnelle." },
  { code: 'C3', img: 'competence-c3.webp', titre: 'Formuler et transmettre des informations', desc: 'Produire, structurer et communiquer des informations techniques adaptées (modèles 3D, plans, notes, rendus, etc.).' },
  { code: 'C4', img: 'competence-c4.webp', titre: "S'impliquer dans un groupe projet", desc: "Collaborer au sein d'une équipe, partager les informations, contribuer aux choix techniques et respecter les objectifs du projet." },
];

const etapes = [
  { icon: IconBuildingFactory, titre: 'Trouver une entreprise', desc: "Ciblez un bureau d'études dans un secteur qui vous intéresse (automobile, aéronautique, etc.) et identifiez les contacts (site web, réseau, portes ouvertes)." },
  { icon: IconMail, titre: 'Envoyer votre candidature', desc: "Transmettez un CV et une lettre de motivation adaptés, en valorisant votre formation en BTS CPI et vos centres d'intérêt techniques." },
  { icon: IconCircleCheck, titre: "Lettre d'acceptation", desc: "Obtenez l'accord de l'entreprise pour votre stage (dates, sujet ou missions pressenties) et informez l'équipe pédagogique." },
  { icon: IconFileText, titre: 'Convention de stage', desc: 'Complétez et signez la convention de stage (étudiant, entreprise, établissement) avant le début du stage.' },
  { icon: IconCalendar, titre: 'Réaliser le stage', desc: "Effectuez 8 semaines d'immersion en bureau d'études, participez aux activités de conception et collectez les éléments nécessaires au rapport." },
  { icon: IconDeviceLaptop, titre: 'Rédiger le rapport', desc: 'Exploitez votre expérience et vos réalisations pour rédiger le rapport de stage et préparer votre soutenance orale (U52).' },
];

const rapport = [
  '30 pages hors annexes (environ).',
  "Visé par l'entreprise (tuteur).",
  'Présentation des activités réalisées et analyses techniques.',
  'Bilan des acquis et ouverture.',
  '3 documents en anglais (extraits techniques, notices, etc.).',
  'Compétences A4-T1 et A4-T3 mises en œuvre.',
];

const soutenance = [
  '10 min de présentation + 10 min de questions.',
  'Diaporama obligatoire.',
  "Jury externe (professionnel de l'industrie).",
  "Grille d'évaluation transmise au tuteur de l'entreprise.",
  'Coefficient 1.',
];

const missions = [
  { icon: IconSettings, titre: 'Conception de pièces', desc: 'Participation à la conception, à la modélisation 3D et à la mise en plan de pièces et de sous-ensembles.' },
  { icon: IconChartBar, titre: 'Amélioration produit', desc: "Contribution à l'évolution de produits existants (optimisation, réduction de coûts, intégration de nouvelles contraintes, etc.)." },
  { icon: IconUsers, titre: "Support Bureau d'Études", desc: "Appui aux activités courantes du bureau d'études (mises à jour de modèles, dossiers techniques, préparation de revues, etc.)." },
  { icon: IconSearch, titre: 'Veille technologique', desc: 'Contribution à des recherches et comparatifs (technologie, matériaux, solutions de conception) utiles aux projets en cours.' },
];

const conseils = [
  { img: 'conseil-secteurs.webp', titre: 'Cibler les bons secteurs', desc: 'Identifiez les secteurs et entreprises en lien avec la conception de produits (BE, R&D, ingénierie, etc.).' },
  { img: 'conseil-tot.webp', titre: 'Commencez tôt', desc: 'Anticipez vos démarches (2 à 3 mois avant le début du stage) pour multiplier les opportunités.' },
  { img: 'conseil-cv.webp', titre: 'Soignez votre CV', desc: 'Mettez en avant vos compétences techniques (CAO, modélisation, projet) et vos réalisations.' },
  { img: 'conseil-telephone.webp', titre: 'Relancez par téléphone', desc: "Après l'envoi de votre candidature, une relance courtoise permet souvent d'obtenir une réponse plus rapide." },
  { img: 'conseil-reseaux.webp', titre: 'Utilisez les réseaux', desc: "Appuyez-vous sur LinkedIn et le réseau de l'établissement (anciens étudiants, partenaires, etc.)." },
  { img: 'conseil-lettre.webp', titre: 'Personnalisez chaque lettre', desc: "Adaptez votre lettre de motivation à l'entreprise et au contexte de ses activités et projets." },
];

// Nombre d'entreprises partenaires (document public Firestore)
function useStatEntreprises() {
  const [count, setCount] = useState(null);
  useEffect(() => {
    let annule = false;
    getDoc(doc(db, 'statsPubliques', 'stages'))
      .then((snap) => {
        if (annule) return;
        if (snap.exists() && typeof snap.data().nombreEntreprises === 'number') {
          setCount(snap.data().nombreEntreprises);
        }
      })
      .catch(() => {});
    return () => { annule = true; };
  }, []);
  return count;
}

// Compteur qui défile de 0 à la valeur quand il apparaît à l'écran (valeur directe si animations coupées)
function Compteur({ valeur }) {
  const ref = useRef(null);
  const [affiche, setAffiche] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sansAnimation = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      if (sansAnimation) { setAffiche(valeur); return; }
      const debut = performance.now();
      const pas = (t) => {
        const p = Math.min((t - debut) / 1200, 1);
        setAffiche(Math.round(valeur * (1 - Math.pow(1 - p, 3)))); // ralentit en fin de course
        if (p < 1) raf = requestAnimationFrame(pas);
      };
      raf = requestAnimationFrame(pas);
    }, { threshold: 0.6 });
    obs.observe(el);
    return () => { obs.disconnect(); cancelAnimationFrame(raf); };
  }, [valeur]);
  return <strong ref={ref} className="text-cpi-teal tabular-nums">{affiche}</strong>;
}

// Animations liées au défilement : CSS seul, ignorées par les navigateurs qui ne les gèrent pas
// et désactivées si l'utilisateur a coupé les animations dans son système.
const styleAnimations = `
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .apparait { animation: s-monte linear both; animation-timeline: view(); animation-range: entry 0% entry 70%; }
    .cascade { animation: s-monte linear both; animation-timeline: view(); animation-range: entry calc(var(--i, 0) * 8%) entry calc(60% + var(--i, 0) * 8%); }
    .profondeur { animation: s-profondeur linear both; animation-timeline: scroll(root); animation-range: 0 100vh; }
  }
}
@keyframes s-monte { from { opacity: 0; transform: translateY(1.5rem); } to { opacity: 1; transform: none; } }
@keyframes s-profondeur { from { transform: scale(1.12) translateY(0); } to { transform: scale(1.12) translateY(6%); } }
`;

function Titre({ children, sousTitre }) {
  return (
    <div className="apparait mb-6">
      <h2 className="font-display font-black text-cpi-navy text-3xl md:text-[2.25rem] leading-tight">{children}</h2>
      {sousTitre && <p className="text-cpi-navy mt-1">{sousTitre}</p>}
    </div>
  );
}

const Puce = () => <span className="w-2 h-2 bg-cpi-navy shrink-0 mt-2" aria-hidden="true" />;

export default function StagesPage() {
  const { userData, loading } = useAuth();
  const router = useRouter();
  const nombreEntreprises = useStatEntreprises();

  const estConnecteVersStage =
    userData?.role === 'ETUDIANT' || userData?.role === 'PROF' || userData?.role === 'ADMIN';

  // Un utilisateur connecté est renvoyé directement vers son espace Stage dédié.
  useEffect(() => {
    if (!loading && estConnecteVersStage) router.replace('/dashboard/stages');
  }, [loading, estConnecteVersStage, router]);

  if (loading || estConnecteVersStage) {
    return (
      <div className="min-h-screen bg-cpi-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cpi-teal border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-cpi-bg text-cpi-ink">
      <style>{styleAnimations}</style>

      {/* ===== HERO ===== */}
      <section className="max-w-[96rem] mx-auto grid grid-cols-1 lg:grid-cols-[45%_55%]">
        <div className="px-6 md:px-10 py-10 lg:py-12 flex flex-col justify-center">
          <p className="font-display font-bold italic text-cpi-teal mb-2">/ Épreuve U52 — BTS CPI</p>
          <h1 className="font-display font-black text-cpi-navy text-4xl md:text-5xl xl:text-[3.4rem] leading-[1.1]">
            Stage en Bureau d&apos;Études
          </h1>
          <p className="text-cpi-navy md:text-lg mt-5 max-w-xl leading-relaxed">
            Une immersion professionnelle de 8 semaines en entreprise, au sein d&apos;un bureau d&apos;études,
            pour mettre en pratique vos compétences de conception, de collaboration et de conduite de projet.
          </p>

          <div className="mt-6 bg-cpi-card rounded-xl shadow-md px-5 py-4 flex items-center gap-4 max-w-xl">
            <IconCalendar size={40} stroke={1.4} className="text-cpi-navy shrink-0" />
            <div className="text-cpi-navy">
              <p className="text-sm">Promotion 2025/2026</p>
              <p className="font-bold text-lg leading-tight">Lundi 11 mai au vendredi 3 juillet 2026</p>
              <p className="text-sm">8 semaines – Stage obligatoire en bureau d&apos;études</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <a href="#comment-ca-marche" className="group inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors">
              Découvrir le fonctionnement <IconArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </a>
            <Link href="/contact" className="inline-flex items-center justify-center gap-2 border-2 border-cpi-navy text-cpi-navy font-semibold px-6 py-2.5 rounded-md hover:bg-cpi-navy hover:text-white transition-colors">
              <IconMail size={18} /> Contacter l&apos;équipe
            </Link>
          </div>
        </div>
        <div className="relative h-64 sm:h-80 lg:h-auto lg:min-h-[26rem] mx-6 md:mx-10 mb-8 lg:my-10 lg:ml-0 rounded-2xl overflow-hidden shadow-xl">
          <Image src={`${IMG}/hero-stage1.webp`} alt="Étudiant en stage dans un bureau d'études avec son tuteur" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover profondeur" />
        </div>
      </section>

      {/* ===== EXTRAIT DU RÉFÉRENTIEL ===== */}
      <section className={conteneur}>
        <div className="apparait bg-cpi-card-strong border-l-4 border-cpi-teal rounded-lg px-5 py-4 flex flex-col md:flex-row md:items-center gap-2 md:gap-0">
          <p className="font-display font-black text-cpi-navy text-xl md:pr-6 md:mr-6 md:border-r md:border-cpi-navy/50 shrink-0">Extrait du référentiel BTS CPI</p>
          <p className="italic text-cpi-navy">
            Le stage en entreprise a pour objectif de permettre à l&apos;étudiant de s&apos;immerger dans les réalités
            techniques et économiques des entreprises et de participer à des activités de conception de produits,
            au sein d&apos;un bureau d&apos;études.
          </p>
        </div>
      </section>

      {/* ===== SECTEURS D'ACCUEIL ===== */}
      <section className={`${conteneur} pt-10`}>
        <Titre sousTitre="Le stage peut être réalisé dans tout secteur industriel disposant d'un bureau d'études et menant des activités de conception de produits.">
          Secteurs d&apos;accueil
        </Titre>
        <ul className="grid grid-cols-4 lg:grid-cols-8 gap-2 md:gap-3">
          {secteurs.map((s, i) => (
            <li key={s.label} style={{ '--i': i }} className="cascade group text-center">
              <div className="relative aspect-[4/3] rounded-lg overflow-hidden shadow-md transition-shadow group-hover:shadow-xl">
                <Image src={s.img} alt={s.label} fill sizes="(min-width: 1024px) 12vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-110 motion-reduce:group-hover:scale-100" />
              </div>
              <p className="font-bold text-cpi-navy text-xs sm:text-sm md:text-base mt-2 transition-colors group-hover:text-cpi-teal">{s.label}</p>
              <span className="block w-8 h-0.5 bg-cpi-teal mx-auto mt-1 transition-all duration-300 group-hover:w-14" />
            </li>
          ))}
        </ul>
      </section>

      {/* ===== COMPÉTENCES DÉVELOPPÉES ===== */}
      <section className={`${conteneur} pt-10`}>
        <Titre sousTitre="Le stage vous permet de mobiliser et de développer des compétences du référentiel BTS CPI, en situation professionnelle réelle.">
          Compétences développées
        </Titre>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {competences.map((c, i) => (
            <article key={c.code} style={{ '--i': i }} className="cascade group bg-cpi-card rounded-xl overflow-hidden shadow-md transition duration-200 hover:shadow-xl hover:-translate-y-1 motion-reduce:hover:translate-y-0">
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image src={`${IMG}/${c.img}`} alt={c.titre} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:group-hover:scale-100" />
              </div>
              <div className="p-4 flex gap-3">
                <span className="bg-cpi-navy text-white font-bold text-sm rounded px-2.5 py-1 h-fit transition-colors group-hover:bg-cpi-teal">{c.code}</span>
                <div>
                  <h3 className="font-bold text-cpi-navy leading-snug transition-colors group-hover:text-cpi-teal">{c.titre}</h3>
                  <p className="text-sm text-cpi-navy/85 leading-snug mt-1">{c.desc}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ===== COMMENT TROUVER VOTRE STAGE ===== */}
      <section id="comment-ca-marche" className={`${conteneur} pt-10 scroll-mt-24`}>
        <Titre sousTitre="Une démarche progressive, de la recherche à la réalisation du rapport, pour vous accompagner jusqu'à l'épreuve U52.">
          Comment trouver votre stage ?
        </Titre>
        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
          {etapes.map(({ icon: Icon, titre, desc }, i) => (
            <li key={titre} style={{ '--i': i }} className="cascade group flex gap-3">
              <span className="w-10 h-10 rounded-full bg-cpi-navy text-white font-bold flex items-center justify-center shrink-0 transition duration-200 group-hover:bg-cpi-teal group-hover:scale-110 motion-reduce:group-hover:scale-100">
                {String(i + 1).padStart(2, '0')}
              </span>
              <Icon size={36} stroke={1.4} className="text-cpi-navy shrink-0 transition duration-200 group-hover:text-cpi-teal group-hover:scale-110 motion-reduce:group-hover:scale-100" />
              <div>
                <h3 className="font-bold text-cpi-navy transition-colors group-hover:text-cpi-teal">{titre}</h3>
                <p className="text-sm text-cpi-navy/85 leading-snug mt-1">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ===== ÉPREUVE U52 ===== */}
      <section className={`${conteneur} pt-10`}>
        <Titre sousTitre="Le stage donne lieu à une épreuve de certification (U52) composée d'un rapport numérique et d'une soutenance orale.">
          Épreuve U52 — Rapport de stage
        </Titre>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[
            { img: 'u52-rapport.webp', alt: 'Étudiant rédigeant son rapport de stage', titre: 'Le rapport numérique', items: rapport },
            { img: 'u52-soutenance.webp', alt: 'Étudiant présentant sa soutenance devant le jury', titre: 'La soutenance orale', items: soutenance },
          ].map((b, i) => (
            <div key={b.titre} style={{ '--i': i }} className="cascade group bg-cpi-card rounded-xl shadow-md overflow-hidden grid grid-cols-1 sm:grid-cols-[45%_55%] transition duration-200 hover:shadow-xl hover:-translate-y-1 motion-reduce:hover:translate-y-0">
              <div className="relative h-48 sm:h-auto overflow-hidden">
                <Image src={`${IMG}/${b.img}`} alt={b.alt} fill sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:group-hover:scale-100" />
              </div>
              <div className="p-5">
                <h3 className="font-display font-bold text-cpi-navy text-xl mb-3">{b.titre}</h3>
                <ul className="space-y-1.5">
                  {b.items.map((t) => (
                    <li key={t} className="flex gap-2.5 text-sm text-cpi-navy"><Puce />{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
        <p className="apparait mt-4 bg-cpi-card-strong rounded-lg py-2 flex items-center justify-center gap-2 text-sm italic text-cpi-navy">
          <IconInfoCircle size={18} /> Exemples de rapport et diaporama à venir.
        </p>
      </section>

      {/* ===== POURQUOI ACCUEILLIR UN ÉTUDIANT ===== */}
      <section className={`${conteneur} pt-10`}>
        <Titre
          sousTitre={nombreEntreprises
            ? <>Plus de <Compteur valeur={nombreEntreprises} /> entreprises ont déjà accueilli nos étudiants.</>
            : "De nombreuses entreprises ont déjà accueilli nos étudiants."}
        >
          Pourquoi accueillir un étudiant du BTS CPI ?
        </Titre>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-6 lg:divide-x lg:divide-cpi-navy/50">
          {missions.map(({ icon: Icon, titre, desc }, i) => (
            <li key={titre} style={{ '--i': i }} className={`cascade group flex gap-3 ${i > 0 ? 'lg:pl-6' : ''} lg:pr-6`}>
              <Icon size={36} stroke={1.4} className="text-cpi-navy shrink-0 transition duration-200 group-hover:text-cpi-teal group-hover:scale-110 motion-reduce:group-hover:scale-100" />
              <div>
                <h3 className="font-bold text-cpi-navy transition-colors group-hover:text-cpi-teal">{titre}</h3>
                <p className="text-sm text-cpi-navy/85 leading-snug mt-1">{desc}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="apparait mt-6 bg-cpi-card-strong border-l-4 border-cpi-teal rounded-lg px-5 py-3 flex flex-col lg:flex-row lg:items-center gap-3">
          <p className="font-bold text-cpi-navy lg:w-80 shrink-0">Un accompagnement pédagogique tout au long du stage</p>
          <p className="italic text-sm text-cpi-navy flex-1">
            L&apos;équipe enseignante reste en contact avec vous et votre tuteur pour assurer le bon déroulement
            du stage et vous accompagner dans la préparation de l&apos;épreuve U52.
          </p>
          <Link href="/contact" className="inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-5 py-2.5 rounded-md hover:bg-cpi-teal transition-colors shrink-0">
            <IconHeartHandshake size={20} /> Proposer un stage
          </Link>
        </div>
      </section>

      {/* ===== ESPACE DÉDIÉ ===== */}
      <section className={`${conteneur} pt-8`}>
        <div className="apparait bg-cpi-card-strong rounded-xl shadow-md px-6 py-5 flex flex-col md:flex-row md:items-center gap-4">
          <IconDeviceLaptop size={44} stroke={1.3} className="text-cpi-navy shrink-0" />
          <div className="flex-1 md:pr-6 md:border-r md:border-cpi-navy/50">
            <h2 className="font-display font-black text-cpi-navy text-xl md:text-2xl">Un espace dédié à votre recherche de stage</h2>
            <p className="text-sm text-cpi-navy">Carte des entreprises partenaires, suivi des candidatures, documents et calendrier.</p>
          </div>
          <Link href="/dashboard/stages" className="group inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors shrink-0 md:ml-2">
            <IconUsers size={20} /> Accéder à l&apos;espace étudiant <IconArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* ===== CONSEILS ===== */}
      <section className={`${conteneur} py-10`}>
        <Titre sousTitre="Nos conseils pour optimiser vos démarches et augmenter vos chances d'obtenir un stage en bureau d'études.">
          Conseils pour réussir votre recherche
        </Titre>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          {conseils.map((c, i) => (
            <article key={c.titre} style={{ '--i': i }} className="cascade group bg-cpi-card rounded-xl overflow-hidden shadow-md transition duration-200 hover:shadow-xl hover:-translate-y-1 motion-reduce:hover:translate-y-0">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image src={`${IMG}/${c.img}`} alt={c.titre} fill sizes="(min-width: 1024px) 16vw, (min-width: 768px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:group-hover:scale-100" />
              </div>
              <div className="p-3">
                <h3 className="font-bold text-cpi-navy text-sm leading-snug transition-colors group-hover:text-cpi-teal">{c.titre}</h3>
                <p className="text-xs text-cpi-navy/85 leading-snug mt-1">{c.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ===== UNE QUESTION ? ===== */}
      <section className="max-w-[96rem] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center pb-10">
        <div className="apparait relative h-56 sm:h-72 mx-6 md:mx-10 lg:mr-0 rounded-2xl overflow-hidden shadow-xl">
          <Image src={`${IMG}/contact.webp`} alt="Étudiants du BTS CPI en bureau d'études" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="apparait px-6 md:px-10 pt-8 lg:pt-0">
          <h2 className="font-display font-black text-cpi-navy text-3xl md:text-[2.25rem] leading-tight">
            <span className="text-cpi-teal">/</span> Une question sur votre stage ?
          </h2>
          <p className="text-cpi-navy mt-3 leading-relaxed">
            L&apos;équipe du BTS CPI est à votre écoute pour vous conseiller dans votre recherche, la mise en place
            de votre stage ou la préparation de l&apos;épreuve U52.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <Link href="/contact" className="inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors">
              <IconMail size={18} /> Nous contacter
            </Link>
            <Link href="/epreuves" className="inline-flex items-center justify-center gap-2 border-2 border-cpi-navy text-cpi-navy font-semibold px-6 py-2.5 rounded-md hover:bg-cpi-navy hover:text-white transition-colors">
              <IconList size={18} /> Voir les épreuves
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}