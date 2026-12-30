'use client';

// Mise en page commune des 3 pages de type de projet (prototypage, collaboratif, industriel)

import Link from 'next/link';
import {
  IconArrowLeft, IconInfoCircle, IconClipboardCheck, IconBulb, IconLayoutGrid, IconTarget, IconBuildingFactory2,
  IconCertificate, IconUsers, IconPencil, IconPackage, IconLink, IconFileTypePdf, IconExternalLink, IconAlertCircle,
} from '@tabler/icons-react';
import { typeParCle, typeDuProjet, REFERENTIEL_URL } from '@/lib/projets';
import useProjets from './useProjets';
import CarteProjet from './CarteProjet';

const ETAPES_EXEMPLE = [
  'Contexte', 'Problématique', 'Cahier des charges', 'Solution initiale', 'Solutions envisagées', 'Démarche de conception',
  'Modélisation 3D', 'Calculs / simulations', 'Réalisation du prototype', 'Essais et validation', 'Résultats', "Pistes d'amélioration",
];

function Bloc({ icon: Icon, titre, officiel, children }) {
  return (
    <div className="bg-white border border-cpi-border rounded-2xl p-5">
      <h3 className="flex items-center gap-2 font-semibold text-[15.5px] text-cpi-navy mb-2.5">
        <Icon size={17} className="text-cpi-teal" />{titre}
        {officiel && <span className="ml-auto text-[10.5px] font-extrabold tracking-wide px-2 py-0.5 rounded bg-[#e4f1f8] text-cpi-teal">RÉFÉRENTIEL</span>}
      </h3>
      <div className="text-[13.5px] text-cpi-ink leading-relaxed">{children}</div>
    </div>
  );
}

function Section({ id, lettre, titre, children }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="flex items-center gap-2.5 font-display font-bold text-2xl text-cpi-navy mt-10 mb-3">
        <span className="w-8 h-8 rounded-lg bg-cpi-navy text-white text-sm font-sans flex items-center justify-center">{lettre}</span>{titre}
      </h2>
      {children}
    </section>
  );
}

export default function PageTypeProjet({ cle }) {
  const t = typeParCle(cle);
  const { projets, chargement, estProf } = useProjets();
  const associes = projets.filter((p) => typeDuProjet(p)?.cle === cle);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8">
      {/* Bandeau */}
      <section className="grid lg:grid-cols-[1.25fr_0.75fr] bg-cpi-navy rounded-2xl overflow-hidden text-white">
        <div className="p-7 md:p-9">
          <p className="text-xs text-white/70 flex items-center gap-1.5">
            <Link href="/dashboard/projet" className="inline-flex items-center gap-1 hover:text-white"><IconArrowLeft size={13} /> Projets</Link> / {t.label}
          </p>
          <span className="inline-flex mt-4 text-[11.5px] font-extrabold bg-[#4fb3c8] text-cpi-navy px-2.5 py-1 rounded-md">
            Épreuve {t.epreuve.split(' ')[0]} · Unité {t.unite} · Coefficient {t.coef}
          </span>
          <h1 className="font-display font-black text-3xl md:text-4xl mt-3">{t.label}</h1>
          <p className="text-white/90 leading-relaxed mt-2 max-w-2xl">{t.resume}</p>
          <div className="flex flex-wrap gap-2.5 mt-5">
            {t.reperes.map((r) => (
              <div key={r.lib} className="bg-white/10 border border-white/20 rounded-xl px-3.5 py-2">
                <p className="font-display font-bold text-lg">{r.val}</p><p className="text-[11.5px] text-white/75">{r.lib}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="min-h-[200px] bg-cover bg-center bg-white" style={{ backgroundImage: `url(${t.image})` }} role="img" aria-label={t.label} />
      </section>

      <nav className="flex flex-wrap gap-2 mt-5" aria-label="Sections de la page">
        {[['presentation', 'Présentation', IconInfoCircle], ['evaluation', 'Évaluation', IconClipboardCheck], ['exemple', 'Exemple détaillé', IconBulb], ['realises', 'Projets réalisés', IconLayoutGrid]].map(([id, l, Icon]) => (
          <a key={id} href={`#${id}`} className="inline-flex items-center gap-1.5 bg-white border border-cpi-border rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-cpi-navy hover:border-cpi-teal">
            <Icon size={15} />{l}
          </a>
        ))}
      </nav>

      <Section id="presentation" lettre="A" titre="Présentation du projet">
        <div className="grid md:grid-cols-2 gap-4">
          <Bloc icon={IconTarget} titre="Objectifs pédagogiques" officiel>
            <ul className="list-disc pl-5 space-y-1">{t.objectifs.map((o) => <li key={o}>{o}</li>)}</ul>
          </Bloc>
          <Bloc icon={IconBuildingFactory2} titre="Contexte de réalisation" officiel><p>{t.contexte}</p></Bloc>
          <Bloc icon={IconCertificate} titre={t.competences.length > 1 ? 'Compétences officiellement évaluées' : 'Compétence officiellement évaluée'} officiel>
            {t.competences.map((c) => (
              <div key={c.code} className="flex gap-2.5 items-start bg-[#eef3f8] rounded-xl p-3 mb-2">
                <span className="text-xs font-extrabold text-white bg-cpi-navy rounded px-2 py-0.5">{c.code}</span><span>{c.texte}</span>
              </div>
            ))}
            <p className="text-[12.5px] text-cpi-ink/80">Tâches associées : {t.taches} D&apos;autres compétences peuvent être mobilisées, sans être évaluées.</p>
          </Bloc>
          <Bloc icon={IconUsers} titre="Organisation du travail" officiel>
            <p>{t.organisation}</p>
            {estProf && (
              <p className="mt-3 border-[1.5px] border-dashed border-[#e3b26a] bg-[#fffaf2] rounded-xl px-3 py-2 text-[12.5px] text-[#8a5a12]">
                <IconPencil size={13} className="inline mr-1" /><b>Au lycée Robert Doisneau :</b> moyens, calendrier, taille des groupes.
                <i> À compléter par l&apos;équipe (visible par les enseignants uniquement).</i>
              </p>
            )}
          </Bloc>
        </div>
      </Section>

      <Section id="evaluation" lettre="B" titre="Modalités d'évaluation">
        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-4">
          <Bloc icon={IconClipboardCheck} titre="L'épreuve en bref" officiel>
            <table className="w-full text-[13px]">
              <tbody>
                {t.evaluation.map(([k, v]) => (
                  <tr key={k} className="border-b border-cpi-border last:border-0">
                    <td className="py-2 pr-3 align-top font-semibold text-cpi-ink/80 w-40">{k}</td><td className="py-2 text-cpi-navy">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Bloc>
          <div className="flex flex-col gap-4">
            <Bloc icon={IconPackage} titre="Livrables attendus" officiel>
              <ul className="space-y-1.5">{t.livrables.map((l) => <li key={l} className="flex gap-2"><span className="text-cpi-teal">•</span>{l}</li>)}</ul>
              <p className="text-[12.5px] text-cpi-ink/80 mt-2">{t.attendus}</p>
            </Bloc>
            <Bloc icon={IconLink} titre="Documents officiels">
              <a href={REFERENTIEL_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 border border-cpi-border rounded-xl px-3 py-2.5 font-semibold text-cpi-navy hover:border-cpi-teal">
                <IconFileTypePdf size={17} />Référentiel BTS CPI (pages {t.pages})<IconExternalLink size={15} className="ml-auto text-cpi-teal" />
              </a>
              <p className="text-[12px] text-cpi-ink/70 mt-2">Vérifiez aussi la circulaire d&apos;organisation de la session en cours.</p>
            </Bloc>
          </div>
        </div>
      </Section>

      <Section id="exemple" lettre="C" titre="Exemple détaillé">
        <div className="bg-white border border-cpi-border rounded-2xl overflow-hidden">
          <p className="flex items-center gap-2 bg-[#fff4e5] text-[#8a5a12] text-[13px] font-semibold px-4 py-2.5 border-b border-[#f3d7ac]">
            <IconAlertCircle size={16} />Exemple pédagogique en préparation : il sera remplacé par un vrai projet du lycée. Aucun résultat n&apos;est inventé.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4">
            {ETAPES_EXEMPLE.map((e, i) => (
              <div key={e} className="px-4 py-3.5 border-b border-r border-cpi-border">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-cpi-navy">
                  <span className="w-5 h-5 rounded bg-[#e4f1f8] text-cpi-teal text-[11px] flex items-center justify-center">{i + 1}</span>{e}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section id="realises" lettre="D" titre={`Projets réalisés · ${t.court}`}>
        {chargement ? (
          <p className="text-sm text-cpi-ink py-6">Chargement…</p>
        ) : associes.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{associes.map((p) => <CarteProjet key={p.id} projet={p} />)}</div>
        ) : (
          <p className="text-sm text-cpi-ink bg-white border border-cpi-border rounded-2xl p-6 text-center">Aucun projet de ce type publié pour le moment.</p>
        )}
      </Section>

      <Link href="/dashboard/projet" className="inline-flex items-center gap-2 mt-8 bg-cpi-navy text-white font-bold text-sm px-5 py-3 rounded-xl hover:bg-cpi-teal">
        <IconArrowLeft size={16} /> Retour aux projets
      </Link>
    </div>
  );
}
