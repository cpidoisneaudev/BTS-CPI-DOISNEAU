import Link from "next/link";
import Image from "next/image";
import {
  IconCalendar, IconUsers, IconStack2, IconSum, IconArrowRight, IconMail, IconBook, IconList,
} from "@tabler/icons-react";

// Page sans interactivité : rendue côté serveur (plus rapide, pas de "use client")
// 📁 Photos à déposer dans /public/images/projet/
const IMG = "/images/projet";
const conteneur = "max-w-[96rem] mx-auto px-6 md:px-10";

const chiffres = [
  { icon: IconCalendar, valeur: "1", label: "épreuve écrite" },
  { icon: IconUsers, valeur: "5", label: "épreuves orales" },
  { icon: IconStack2, valeur: "3", label: "grandes épreuves" },
  { icon: IconSum, valeur: "28", label: "points de coefficient" },
];

const grandesEpreuves = [
  {
    code: "E4", titre: "Étude préliminaire des produits", img: "e4.webp",
    unites: [
      { code: "U41", titre: "Expression du besoin & Cahier des Charges Fonctionnel", coef: 2,
        points: ["Oral 20 min (10 + 10)", "20h en classe", "Rapport numérique 15 pages max hors annexes + soutenance."] },
      { code: "U42", titre: "Conception préliminaire", coef: 6,
        points: ["Écrit 6h", "Analyse système mécanique et solutions techniques."] },
    ],
  },
  {
    code: "E5", titre: "Projet industriel", img: "e5.webp",
    unites: [
      { code: "U51", titre: "Conception détaillée", coef: 5,
        points: ["Oral 40 min (20 + 20)", "100h en classe", "Rapport 15 pages, présentation collaborative possible."] },
      { code: "U52", titre: "Soutenance rapport de stage", coef: 1,
        points: ["Oral 20 min (10 + 10)", "Rapport 30 pages hors annexes, visé par entreprise.", "3 documents en anglais."] },
    ],
  },
  {
    code: "E6", titre: "Prototypage et industrialisation des produits", img: "e6.webp",
    unites: [
      { code: "U61", titre: "Projet de prototypage", coef: 2,
        points: ["CCF oral 40 min (30 + 10)", "20h en classe", "Individuel 10 + 10 ou collectif 30 + 10.", "Diaporama enrichi obligatoire."] },
      { code: "U62", titre: "Projet collaboratif d'optimisation", coef: 3,
        points: ["CCF oral 40 min (30 + 10)", "20h en classe", "Projet avec étudiants CPRP.", "Soutenance collective et questions individuelles."] },
    ],
  },
];

const deroulement = [
  { annee: "Première année", etapes: [
    { code: "U61", titre: "U61 – Projet de prototypage", detail: "(20h)" },
    { titre: "Stage", detail: "(8 semaines en bureau d'études, mai/juillet)" },
  ] },
  { annee: "Deuxième année", etapes: [
    { code: "U52", titre: "U52 – Rapport de stage" },
    { code: "U41", titre: "U41 – Expression du besoin", detail: "(15 pages)" },
    { code: "U51", titre: "U51 – Conception détaillée", detail: "(100h)" },
    { code: "U62", titre: "U62 – Projet collaboratif", detail: "(20h)" },
    { code: "U42", titre: "U42 – Conception préliminaire", detail: "(6h, juin)" },
  ] },
];

// Infos affichées dans la bulle de chaque étape, tirées des 3 grandes épreuves (une seule source)
const infosUnites = Object.fromEntries(
  grandesEpreuves.flatMap((e) => e.unites.map((u) => [u.code, { epreuve: `${e.code} — ${e.titre}`, coef: u.coef, format: u.points[0] }]))
);
const infoStage = { epreuve: "Stage en entreprise", format: "Évalué en 2ᵉ année avec l'U52 (rapport + soutenance)" };


const conseils = [
  { img: "conseil-jalons.webp", titre: "Anticipez les jalons", desc: "Planifiez les étapes clés (analyses, conception, prototype, rapport) pour respecter les échéances." },
  { img: "conseil-documenter.webp", titre: "Documentez tout", desc: "Conservez vos analyses, choix techniques, versions et justifications tout au long du projet." },
  { img: "conseil-equipe.webp", titre: "Communiquez en équipe", desc: "Répartissez les tâches, échangez régulièrement et validez ensemble les choix techniques." },
  { img: "conseil-diaporamas.webp", titre: "Soignez vos diaporamas", desc: "Rendez votre présentation claire, structurée et visuelle (schémas, CAO, prototype, résultats)." },
  { img: "conseil-rapports.webp", titre: "Relisez vos rapports", desc: "Vérifiez la clarté, la cohérence technique et la qualité de la rédaction avant la remise." },
  { img: "conseil-oraux.webp", titre: "Pratiquez vos oraux", desc: "Entraînez-vous à présenter et à répondre aux questions techniques et méthodologiques." },
];

function Titre({ children, sousTitre }) {
  return (
    <div className="mb-6">
      <h2 className="font-display font-black text-cpi-navy text-3xl md:text-[2.25rem] leading-tight">{children}</h2>
      {sousTitre && <p className="text-cpi-navy mt-1">{sousTitre}</p>}
    </div>
  );
}

const Puce = () => <span className="w-2 h-2 bg-cpi-navy shrink-0 mt-[0.45rem]" aria-hidden="true" />;

export default function ProjetPage() {
  return (
    <div className="bg-cpi-bg text-cpi-ink">

      {/* ===== HERO : photo en carte, texte sur dégradé clair à gauche ===== */}
      <div className={`${conteneur} pt-6 md:pt-8`}>
        <section className="relative min-h-[26rem] md:min-h-[30rem] flex items-center overflow-hidden rounded-2xl shadow-xl">
          <Image src={`${IMG}/hero-projet1.webp`} alt="Étudiant du BTS CPI assemblant un réducteur prototype" fill priority sizes="100vw" className="object-cover object-right" />
          <div className="absolute inset-0 bg-cpi-bg/80 md:bg-transparent md:bg-gradient-to-r md:from-cpi-bg/95 md:from-25% md:via-cpi-bg/50 md:via-45% md:to-transparent md:to-65%" />
          <div className="relative px-6 md:px-10 py-12 max-w-xl">
            <p className="font-display font-bold italic text-cpi-teal mb-2">/ Projet — BTS CPI</p>
            <h1 className="font-display font-black text-cpi-navy text-4xl md:text-5xl xl:text-[3.4rem] leading-[1.1]">
              Les projets<br />du BTS CPI
            </h1>
            <p className="text-cpi-navy md:text-lg mt-5 leading-relaxed">
              De l&apos;étude préliminaire au prototype, la formation s&apos;articule autour de six unités
              d&apos;évaluation : rapport, soutenance et épreuve écrite.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-7">
              <Link href="/epreuves" className="inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors">
                Découvrir les épreuves <IconArrowRight size={18} />
              </Link>
              <Link href="/contact" className="inline-flex items-center justify-center gap-2 border-2 border-cpi-navy text-cpi-navy bg-cpi-bg/60 font-semibold px-6 py-2.5 rounded-md hover:bg-cpi-navy hover:text-white transition-colors">
                <IconMail size={18} /> Contacter l&apos;équipe
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* ===== CHIFFRES CLÉS ===== */}
      <section className="bg-cpi-navy text-white mt-8">
        <div className={`${conteneur} grid grid-cols-2 lg:grid-cols-4 lg:divide-x divide-white/40 gap-y-4 py-5`}>
          {chiffres.map(({ icon: Icon, valeur, label }) => (
            <div key={label} className="flex flex-col xl:flex-row items-center justify-center gap-1 xl:gap-3 px-2 text-center xl:text-left">
              <Icon stroke={1.4} className="shrink-0 w-6 h-6 xl:w-8 xl:h-8" />
              <p className="font-display font-bold leading-tight">
                <span className="block xl:inline text-2xl xl:text-3xl">{valeur}</span>{" "}
                <span className="text-sm sm:text-base lg:text-lg xl:text-xl 2xl:text-2xl xl:whitespace-nowrap">{label}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== LES 3 GRANDES ÉPREUVES ===== */}
      <section className={`${conteneur} pt-10`}>
        <Titre sousTitre="Les projets du BTS CPI sont structurés en trois grandes épreuves (E4, E5 et E6), chacune composée de deux unités d'évaluation.">
          Les 3 grandes épreuves
        </Titre>
        <div className="space-y-5">
          {grandesEpreuves.map((e) => (
            <div key={e.code} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-4">
              <div className="relative min-h-[14rem] md:min-h-[16rem] rounded-2xl overflow-hidden shadow-xl">
                <Image src={`${IMG}/${e.img}`} alt={e.titre} fill sizes="(min-width: 1024px) 62vw, 100vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-cpi-navy/80 via-cpi-navy/30 to-transparent" />
                <div className="relative p-6 md:p-8 max-w-sm">
                  <span className="inline-block bg-cpi-band text-white font-display font-black text-2xl rounded-md px-3 py-1">{e.code}</span>
                  <h3 className="font-display font-black text-white text-2xl md:text-3xl leading-tight mt-3">{e.titre}</h3>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {e.unites.map((u) => (
                  <div key={u.code} className="group bg-cpi-card rounded-xl shadow-md p-4 flex gap-4 transition duration-200 hover:bg-cpi-card-strong hover:shadow-xl hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                    <span className="bg-cpi-band text-white font-bold rounded-md px-2.5 py-1 h-fit shrink-0 transition-colors group-hover:bg-cpi-navy">{u.code}</span>
                    <div>
                      <h4 className="font-display font-bold text-cpi-navy text-lg leading-snug">{u.titre}</h4>
                      <ul className="mt-2 space-y-0.5 text-sm text-cpi-navy">
                        <li className="flex gap-2.5"><Puce /><span>Coef. <strong>{u.coef}</strong></span></li>
                        {u.points.map((p) => (
                          <li key={p} className="flex gap-2.5"><Puce />{p}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== DÉROULEMENT SUR 2 ANS ===== */}
      <section className={`${conteneur} pt-10`}>
        <Titre sousTitre="Une organisation progressive des unités d'évaluation pour mener à bien vos projets, de la conception au prototype.">
          Déroulement sur 2 ans
        </Titre>
        <div className="space-y-6">
          {deroulement.map((ligne) => (
            <div key={ligne.annee} className="flex flex-col md:flex-row md:items-center gap-4">
              {/* Étiquette en forme de flèche */}
              <p
                className="bg-cpi-band text-white font-bold leading-tight pl-4 pr-8 py-2 w-40 shrink-0"
                style={{ clipPath: "polygon(0 0, 85% 0, 100% 50%, 85% 100%, 0 100%)" }}
              >
                {ligne.annee}
              </p>
              <ol className="relative flex-1 flex flex-col md:flex-row md:justify-around gap-3 md:gap-2 md:pt-2 border-l-2 md:border-l-0 border-cpi-navy/60 pl-5 md:pl-0">
                {/* Ligne horizontale avec flèche (ordinateur) */}
                <span className="hidden md:block absolute left-0 right-3 top-[1.15rem] h-0.5 bg-cpi-navy/70" aria-hidden="true" />
                <span className="hidden md:block absolute right-0 top-[0.8rem] border-y-[7px] border-y-transparent border-l-[12px] border-l-cpi-navy/70" aria-hidden="true" />
                {ligne.etapes.map((et, i) => {
                  const info = et.code ? infosUnites[et.code] : infoStage;
                  const dernier = i === ligne.etapes.length - 1;
                  return (
                    <li key={et.titre} className="relative md:flex-1 md:text-center">
                      {/* Focusable : la bulle s'ouvre au survol, au clavier (Tab) et au toucher */}
                      <div tabIndex={0} className="group/etape relative inline-block md:block rounded-md cursor-default outline-none focus-visible:ring-2 focus-visible:ring-cpi-teal focus-visible:ring-offset-4 focus-visible:ring-offset-cpi-bg">
                        <span className="absolute -left-[1.85rem] top-1 md:static md:mx-auto md:mb-2 block w-4 h-4 rounded-full bg-cpi-bg border-2 border-cpi-navy transition duration-200 group-hover/etape:bg-cpi-navy group-hover/etape:scale-125 group-focus-within/etape:bg-cpi-navy group-focus-within/etape:scale-125" aria-hidden="true" />
                        <p className="font-bold text-cpi-navy text-sm leading-tight transition-colors group-hover/etape:text-cpi-teal group-focus-within/etape:text-cpi-teal">{et.titre}</p>
                        {et.detail && <p className="text-sm text-cpi-navy/85 leading-tight">{et.detail}</p>}

                        {/* Mobile : l'essentiel reste visible, sans bulle */}
                        <p className="md:hidden text-xs text-cpi-teal font-semibold mt-0.5">
                          {info.epreuve}{info.coef && ` · Coef. ${info.coef}`}
                        </p>

                        {/* Ordinateur : bulle d'information */}
                        <div className={`hidden md:block absolute top-full mt-3 z-20 w-64 text-left bg-cpi-navy text-white rounded-lg shadow-xl p-3 opacity-0 translate-y-1 pointer-events-none transition duration-200 group-hover/etape:opacity-100 group-hover/etape:translate-y-0 group-focus-within/etape:opacity-100 group-focus-within/etape:translate-y-0 ${
                          dernier ? "right-0" : "left-1/2 -translate-x-1/2"
                        }`}>
                          <p className="font-display font-bold text-sm leading-snug">{info.epreuve}</p>
                          {info.coef && <p className="text-sm mt-1">Coefficient <strong>{info.coef}</strong></p>}
                          <p className="text-sm text-white/85 mt-0.5 leading-snug">{info.format}</p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* ===== CONSEILS ===== */}
      <section className={`${conteneur} py-10`}>
        <Titre sousTitre="Nos conseils pour organiser, réaliser et valoriser vos projets tout au long du BTS CPI.">
          Conseils pour vos projets
        </Titre>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          {conseils.map((c) => (
            <article key={c.titre} className="bg-cpi-card rounded-xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition">
              <div className="relative aspect-[4/3]">
                <Image src={`${IMG}/${c.img}`} alt={c.titre} fill sizes="(min-width: 1024px) 16vw, (min-width: 768px) 33vw, 50vw" className="object-cover" />
              </div>
              <div className="p-3">
                <h3 className="font-bold text-cpi-navy text-sm leading-snug">{c.titre}</h3>
                <p className="text-xs text-cpi-navy/85 leading-snug mt-1">{c.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ===== RESSOURCES ===== */}
      <section className="max-w-[96rem] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center pb-10">
        <div className="relative h-56 sm:h-72 mx-6 md:mx-10 lg:mr-0 rounded-2xl overflow-hidden shadow-xl">
          <Image src={`${IMG}/ressources.webp`} alt="Modèle CAO et prototype de réducteur" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="px-6 md:px-10 pt-8 lg:pt-0">
          <h2 className="font-display font-black text-cpi-navy text-3xl md:text-[2.25rem] leading-tight">
            <span className="text-cpi-teal">/</span> Accédez aux ressources pour préparer vos projets
          </h2>
          <p className="text-cpi-navy mt-3 leading-relaxed">
            Cours, TD, TP, anciens projets et sujets d&apos;examens disponibles sur la plateforme.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <Link href="/dashboard/ressources" className="inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors">
              <IconBook size={18} /> Accéder aux ressources <IconArrowRight size={18} />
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