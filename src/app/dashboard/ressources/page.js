'use client';

import { useAuth } from '@/lib/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  IconSearch, IconList, IconLayoutGrid, IconTable, IconEye, IconPlayerPlay, IconDownload,
  IconChevronRight, IconChevronDown, IconMathFunction, IconAtom, IconLanguage, IconBook, IconLock,
} from '@tabler/icons-react';
import LecteurDocument, { familleFichier, lienFichier } from '@/components/LecteurDocument';
import VueProgression from '@/components/VueProgression';

/* Dessins techniques au trait (vectoriels, quelques octets) */
const DESSINS = {
  comportement: (
    <>
      <path d="M30 42h140M30 42v4h140v-4" /><path d="M42 46l-8 12h16zM158 46l-8 12h16z" />
      <path className="fin" d="M30 62h24M146 62h24" /><path d="M100 8v30M95 30l5 8 5-8" />
      <text x="108" y="18">F</text>
    </>
  ),
  construction: (
    <>
      <path className="fin" d="M20 37h160" strokeDasharray="8 3 2 3" />
      <path d="M40 27h30v20H40zM70 17h40v40H70zM110 29h50v16h-50z" />
      <path className="fin" d="M75 17v40M80 17v40M118 25v24M152 25v24" /><path d="M52 22h6v30h-6z" />
    </>
  ),
  conception: (
    <>
      <path d="M60 58l30-14h70l-30 14zM60 58v8h70l30-14v-8M130 58v8M90 44V16h70v28M90 16l-6 4v24" />
      <circle cx="125" cy="30" r="9" /><circle cx="100" cy="54" r="3" /><circle cx="140" cy="50" r="3" />
    </>
  ),
  industrialisation: (
    <>
      <path d="M92 4h16v14H92zM96 18h8v10h-8zM98 28h4v16h-4zM100 44l-2 4h4z" />
      <path d="M40 70V48h52v-4h14v4h20l12 8h22v14z" /><path className="fin" d="M40 52h52" strokeDasharray="4 3" />
    </>
  ),
};

const MATIERES = {
  comportement:      { label: 'Comportement mécanique', desc: 'Statique, cinématique, dynamique et résistance des matériaux.', couleur: '#2f6fbd', groupe: 'pro' },
  construction:      { label: 'Construction mécanique', desc: 'Liaisons, ajustements, cotation fonctionnelle et dessin technique.', couleur: '#3c8d5a', groupe: 'pro' },
  conception:        { label: 'Conception mécanique', desc: 'Démarche de conception, CAO sous SolidWorks et CATIA V5, mise en plan.', couleur: '#6f63d0', groupe: 'pro' },
  industrialisation: { label: 'Industrialisation', desc: 'Procédés de fabrication, gammes et estimation des coûts.', couleur: '#c28a2c', groupe: 'pro' },
  mathematiques:     { label: 'Mathématiques', desc: 'Outils mathématiques pour le technicien supérieur.', couleur: '#1b6377', groupe: 'general', icon: IconMathFunction },
  physique:          { label: 'Physique-chimie', desc: 'Physique et chimie appliquées aux produits industriels.', couleur: '#6b3f8a', groupe: 'general', icon: IconAtom },
  anglais:           { label: 'Anglais', desc: 'Anglais technique et professionnel.', couleur: '#9a3b2c', groupe: 'general', icon: IconLanguage },
  culture:           { label: 'Culture générale et expression', desc: 'Culture générale, synthèse et expression écrite.', couleur: '#5a6420', groupe: 'general', icon: IconBook },
};

const TYPES = {
  cours:   { label: 'Cours',   cls: 'bg-[#e4ecf8] text-[#2c5a94]', trait: '#2c5a94' },
  td:      { label: 'TD',      cls: 'bg-[#e3f4ec] text-[#1f6b4f]', trait: '#1f6b4f' },
  tp:      { label: 'TP',      cls: 'bg-[#ebe9fb] text-[#4b43a0]', trait: '#4b43a0' },
  examen:  { label: 'Examen',  cls: 'bg-[#fbe7e4] text-[#9a3b2c]', trait: '#9a3b2c' },
  devoir:  { label: 'Devoir',  cls: 'bg-[#fde8f1] text-[#a1325f]', trait: '#a1325f' },
  corrige: { label: 'Corrigé', cls: 'bg-[#fbefd9] text-[#8a5a12]', trait: '#8a5a12' },
  projet:  { label: 'Ancien projet', cls: 'bg-cpi-card text-cpi-ink', trait: '#4b5d70' },
};

const SANS_CHAPITRE = 'Sans chapitre';
const SEPT_JOURS = 7 * 86400;
// Tri « naturel » : S3.2 avant S3.10, 02 avant 10
const comparer = (a, b) => a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' });

function Dessin({ id, className }) {
  const m = MATIERES[id];
  if (DESSINS[id]) {
    return (
      <svg viewBox="0 0 200 74" className={`dessin ${className}`} aria-hidden="true">{DESSINS[id]}</svg>
    );
  }
  const Icon = m?.icon || IconBook;
  return <span className={`flex items-center justify-center ${className}`} aria-hidden="true"><Icon size={44} stroke={1.3} /></span>;
}

export default function MesEnseignementsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [cours, setCours] = useState([]);
  const [chargement, setChargement] = useState(true);
  // Matière ouverte depuis un lien (ex. carte du dashboard : ?matiere=conception)
  const [matiere, setMatiere] = useState(() => (MATIERES[searchParams.get('matiere')] ? searchParams.get('matiere') : 'comportement'));
  const [onglet, setOnglet] = useState(() => MATIERES[matiere].groupe);
  const [noeud, setNoeud] = useState(null); // { chapitre, sous? } ou null = tous
  const [ouverts, setOuverts] = useState({});
  const [type, setType] = useState('tous');
  const [recherche, setRecherche] = useState('');
  const [vue, setVue] = useState('progression'); // progression (tableau par semaine), liste ou cartes
  const [lecteur, setLecteur] = useState(null); // index dans « affiches »
  const [maintenant] = useState(() => Date.now() / 1000); // pour l'étiquette « NOUVEAU »

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(query(collection(db, 'cours')), (snap) => {
      setCours(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setChargement(false);
    }, (err) => { console.error(err); setChargement(false); });
  }, [user]);

  const changerMatiere = (id) => {
    setMatiere(id);
    setNoeud(null);
    setType('tous');
    setRecherche('');
  };
  const changerOnglet = (g) => {
    setOnglet(g);
    changerMatiere(Object.keys(MATIERES).find((k) => MATIERES[k].groupe === g));
  };

  const parMatiere = (id) => cours.filter((c) => c.matiere === id);
  const deLaMatiere = useMemo(() => cours.filter((c) => c.matiere === matiere), [cours, matiere]);

  // Arborescence chapitres → sous-chapitres, avec compteurs (chapitres vides jamais affichés)
  const arbre = useMemo(() => {
    const a = {};
    deLaMatiere.forEach((c) => {
      const ch = c.chapitre?.trim() || SANS_CHAPITRE;
      const sous = c.sousChapitre?.trim();
      a[ch] ??= { total: 0, sous: {} };
      a[ch].total++;
      if (sous) a[ch].sous[sous] = (a[ch].sous[sous] || 0) + 1;
    });
    return Object.entries(a).sort(([x], [y]) => (x === SANS_CHAPITRE ? 1 : y === SANS_CHAPITRE ? -1 : comparer(x, y)));
  }, [deLaMatiere]);

  // Documents du nœud choisi + recherche (avant le filtre de type, pour les compteurs des pastilles)
  const duNoeud = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return deLaMatiere
      .filter((c) => !noeud || ((c.chapitre?.trim() || SANS_CHAPITRE) === noeud.chapitre && (!noeud.sous || c.sousChapitre?.trim() === noeud.sous)))
      .filter((c) => !q || [c.titre, c.profNom, c.chapitre, c.sousChapitre, c.description].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => (b.dateCreation?.seconds || 0) - (a.dateCreation?.seconds || 0));
  }, [deLaMatiere, noeud, recherche]);

  const affiches = type === 'tous' ? duNoeud : duNoeud.filter((c) => c.type === type);
  const nouveautes = deLaMatiere.filter((c) => maintenant - (c.dateCreation?.seconds || 0) < SEPT_JOURS).length;
  const m = MATIERES[matiere];
  const titreZone = noeud ? (noeud.sous || noeud.chapitre) : 'Tous les documents';

  if (loading || !user) return null;

  return (
    <div className="min-h-screen bg-cpi-bg pb-14">
      {/* Styles des dessins techniques : trait de la couleur courante */}
      <style>{`
        .dessin *{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round}
        .dessin .fin{stroke-width:1;opacity:.55}
        .dessin text{fill:currentColor;stroke:none;font:700 12px Inter,Arial,sans-serif}
      `}</style>

      {/* En-tête de la matière */}
      <section className="relative overflow-hidden bg-gradient-to-r from-cpi-navy via-[#16385f] to-[#1b4372] text-white px-6 md:px-12 py-7 min-h-[11rem]">
        <Dessin id={matiere} className="hidden md:block absolute right-10 top-4 w-80 h-36 text-white/45" />
        <p className="relative text-xs text-white/65">Mes enseignements / {m.groupe === 'pro' ? 'Enseignements professionnels' : 'Enseignements généraux'}</p>
        <h1 className="relative font-display font-black text-3xl md:text-4xl mt-1.5">{m.label}</h1>
        <p className="relative text-white/80 mt-1 max-w-2xl">{m.desc}</p>
        <p className="relative text-sm text-white/85 mt-3">
          <b className="font-display text-base text-white">{deLaMatiere.length}</b> document{deLaMatiere.length > 1 ? 's' : ''}
          {' · '}<b className="font-display text-base text-white">{arbre.filter(([c]) => c !== SANS_CHAPITRE).length}</b> chapitre{arbre.length > 1 ? 's' : ''}
          {nouveautes > 0 && <>{' · '}<b className="font-display text-base text-white">{nouveautes}</b> nouveauté{nouveautes > 1 ? 's' : ''} cette semaine</>}
        </p>
      </section>

      <div className="px-6 md:px-12">
        {/* Onglets */}
        <div role="tablist" aria-label="Type d'enseignement" className="flex gap-7 border-b border-[#c5d2df] mt-5">
          {[['pro', 'Enseignements professionnels'], ['general', 'Enseignements généraux']].map(([g, label]) => (
            <button key={g} type="button" role="tab" aria-selected={onglet === g} onClick={() => changerOnglet(g)}
              className={`py-2.5 text-sm md:text-[0.95rem] font-semibold transition-colors ${
                onglet === g ? 'text-cpi-navy shadow-[inset_0_-3px_0_var(--color-cpi-teal)]' : 'text-cpi-ink/70 hover:text-cpi-navy'
              }`}>
              {label}
            </button>
          ))}
        </div>

        {/* Cartes matières */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 mt-4">
          {Object.entries(MATIERES).filter(([, x]) => x.groupe === onglet).map(([id, x]) => {
            const actif = id === matiere;
            const n = parMatiere(id).length;
            return (
              <button key={id} type="button" onClick={() => changerMatiere(id)} aria-pressed={actif}
                style={{ '--c': x.couleur }}
                className={`relative text-left bg-white rounded-2xl border px-4 pt-3 pb-3.5 pl-5 transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  actif ? 'border-[var(--c)] shadow-[0_0_0_2px_var(--c),0_8px_20px_rgba(15,44,76,0.10)]' : 'border-cpi-border shadow-sm'
                }`}>
                <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r" style={{ background: x.couleur }} />
                <Dessin id={id} className={`w-full h-16 md:h-[4.5rem] ${actif ? 'text-[var(--c)]' : 'text-cpi-ink'}`} />
                <span className="block font-display font-bold text-[0.95rem] text-cpi-navy leading-snug mt-1">{x.label}</span>
                <span className="block text-xs text-cpi-ink/80 mt-0.5">{n ? `${n} document${n > 1 ? 's' : ''}` : 'Bientôt disponible'}</span>
              </button>
            );
          })}
        </div>

        {/* Recherche, filtres, vue */}
        <div className="flex flex-wrap items-center gap-3 mt-5">
          <label className="flex items-center gap-2.5 bg-white border border-cpi-border rounded-xl px-3.5 py-2.5 w-full md:w-80 focus-within:border-cpi-teal">
            <IconSearch size={18} className="text-cpi-ink/60 shrink-0" />
            <input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher un document, un enseignant…"
              className="flex-1 bg-transparent text-sm text-cpi-navy placeholder:text-cpi-ink/50 outline-none" />
          </label>
          <div className="flex flex-wrap gap-2 flex-1">
            <button type="button" onClick={() => setType('tous')}
              className={`px-3.5 py-2 rounded-lg text-[0.8rem] font-semibold border ${type === 'tous' ? 'bg-cpi-navy border-cpi-navy text-white' : 'bg-white border-cpi-border text-cpi-ink'}`}>
              Tous ({duNoeud.length})
            </button>
            {Object.entries(TYPES).map(([k, t]) => {
              const n = duNoeud.filter((c) => c.type === k).length;
              if (!n) return null;
              return (
                <button key={k} type="button" onClick={() => setType(k)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[0.8rem] font-semibold border ${type === k ? 'bg-cpi-navy border-cpi-navy text-white' : 'bg-white border-cpi-border text-cpi-ink'}`}>
                  {type !== k && <span className="w-[3px] h-3.5 rounded" style={{ background: t.trait }} />}
                  {t.label} ({n})
                </button>
              );
            })}
          </div>
          {vue === 'progression' && arbre.length > 1 && (
            // En vue Progression, la colonne « Chapitres » est remplacée par ce filtre
            <select value={noeud?.chapitre || ''} onChange={(e) => setNoeud(e.target.value ? { chapitre: e.target.value } : null)}
              aria-label="Filtrer par séquence"
              className="px-3 py-2 rounded-lg text-[0.8rem] font-semibold border border-cpi-border bg-white text-cpi-navy max-w-[16rem]">
              <option value="">Séquence : toutes</option>
              {arbre.map(([ch]) => <option key={ch} value={ch}>{ch}</option>)}
            </select>
          )}
          <div className="flex rounded-xl border border-cpi-border bg-white overflow-hidden" role="group" aria-label="Affichage">
            {[['progression', IconTable, 'Progression'], ['liste', IconList, 'Liste'], ['cartes', IconLayoutGrid, 'Cartes']].map(([v, Icon, label]) => (
              <button key={v} type="button" aria-label={`Vue ${label.toLowerCase()}`} aria-pressed={vue === v} onClick={() => setVue(v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-[0.8rem] font-semibold ${vue === v ? 'bg-cpi-teal text-white' : 'text-cpi-ink hover:text-cpi-teal'}`}>
                <Icon size={18} /><span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={`grid grid-cols-1 gap-5 mt-4 ${vue === 'progression' ? '' : 'lg:grid-cols-[17rem_1fr]'}`}>
          {/* Chapitres (pas en vue Progression : la séquence est une colonne du tableau) */}
          <aside className={`bg-white border border-cpi-border rounded-2xl p-2.5 self-start ${vue === 'progression' ? 'hidden' : ''}`}>
            <h2 className="font-display font-black text-lg text-cpi-navy px-2.5 pt-2 pb-2.5 border-b border-cpi-border mb-1.5">Chapitres</h2>
            <button type="button" onClick={() => setNoeud(null)}
              className={`w-full flex justify-between items-center px-2.5 py-2 rounded-lg text-sm font-semibold ${!noeud ? 'bg-[#e4ecf8] text-[#2c5a94]' : 'text-cpi-navy hover:bg-cpi-bg'}`}>
              Tous les chapitres <Compteur n={deLaMatiere.length} actif={!noeud} />
            </button>
            {arbre.map(([ch, info]) => {
              const sous = Object.entries(info.sous).sort(([x], [y]) => comparer(x, y));
              const ouvert = ouverts[ch] ?? noeud?.chapitre === ch;
              const actif = noeud?.chapitre === ch && !noeud.sous;
              return (
                <div key={ch}>
                  <div className={`flex items-center rounded-lg ${actif ? 'bg-[#e4ecf8]' : 'hover:bg-cpi-bg'}`}>
                    <button type="button" aria-label={ouvert ? 'Replier' : 'Déplier'} disabled={!sous.length}
                      onClick={() => setOuverts((o) => ({ ...o, [ch]: !ouvert }))}
                      className="pl-2 py-2 text-cpi-ink/60 disabled:opacity-0">
                      {ouvert ? <IconChevronDown size={15} /> : <IconChevronRight size={15} />}
                    </button>
                    <button type="button" onClick={() => { setNoeud({ chapitre: ch }); setOuverts((o) => ({ ...o, [ch]: true })); }}
                      className={`flex-1 flex justify-between items-center gap-2 pl-1.5 pr-2.5 py-2 text-left text-sm font-semibold ${actif ? 'text-[#2c5a94]' : 'text-cpi-navy'}`}>
                      <span className={ch === SANS_CHAPITRE ? 'italic font-normal text-cpi-ink' : ''}>{ch}</span>
                      <Compteur n={info.total} actif={actif} />
                    </button>
                  </div>
                  {ouvert && sous.map(([s, n]) => {
                    const sActif = noeud?.chapitre === ch && noeud.sous === s;
                    return (
                      <button key={s} type="button" onClick={() => setNoeud({ chapitre: ch, sous: s })}
                        className={`w-full flex justify-between items-center gap-2 pl-9 pr-2.5 py-1.5 rounded-lg text-left text-[0.82rem] ${sActif ? 'bg-[#e4ecf8] text-[#2c5a94] font-semibold' : 'text-cpi-ink hover:bg-cpi-bg'}`}>
                        {s} <Compteur n={n} actif={sActif} />
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </aside>

          {/* Documents */}
          <section className="bg-white border border-cpi-border rounded-2xl overflow-hidden min-w-0">
            <div className="px-5 pt-4 pb-3">
              <h2 className="font-display font-black text-xl text-cpi-navy">{vue === 'progression' ? 'Progression' : titreZone}</h2>
              <p className="text-xs text-cpi-ink mt-0.5">
                {vue === 'progression'
                  ? `${noeud ? `${noeud.chapitre} · ` : ''}${m.label} · semaine par semaine, la plus récente en haut`
                  : `${noeud?.sous ? `${noeud.chapitre} · ` : ''}${m.label}`}
              </p>
            </div>

            {chargement ? (
              <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-cpi-teal border-t-transparent rounded-full animate-spin" /></div>
            ) : affiches.length === 0 ? (
              <p className="text-sm text-cpi-ink text-center py-14 px-6 border-t border-cpi-border">
                {deLaMatiere.length ? 'Aucun document ne correspond à votre recherche.' : 'Aucun document publié dans cette matière pour le moment.'}
              </p>
            ) : vue === 'progression' ? (
              <VueProgression docs={affiches} maintenant={maintenant} ouvrir={(d) => { const i = affiches.indexOf(d); if (i >= 0) setLecteur(i); }} />
            ) : vue === 'liste' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#f4f7fa] text-left text-[0.7rem] uppercase tracking-wider text-cpi-ink/80">
                      <th className="font-semibold px-5 py-2.5 border-y border-cpi-border">Document</th>
                      <th className="font-semibold px-3 py-2.5 border-y border-cpi-border">Type</th>
                      <th className="font-semibold px-3 py-2.5 border-y border-cpi-border hidden md:table-cell">Enseignant</th>
                      <th className="font-semibold px-3 py-2.5 border-y border-cpi-border hidden sm:table-cell">Date</th>
                      <th className="font-semibold px-5 py-2.5 border-y border-cpi-border text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {affiches.map((c, i) => {
                      const f = familleFichier(c);
                      const Icon = f.icon;
                      const t = TYPES[c.type] || TYPES.cours;
                      return (
                        <tr key={c.id} className="border-b border-[#e6ecf2] last:border-0 hover:bg-[#f7f9fc]">
                          <td className="px-5 py-2.5">
                            <button type="button" onClick={() => setLecteur(i)} className="flex items-center gap-3 text-left group">
                              <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${f.cls}`}><Icon size={17} /></span>
                              <span className="font-semibold text-cpi-navy group-hover:text-cpi-teal">
                                {c.titre}
                                {c.protege && <Cadenas />}
                                {maintenant - (c.dateCreation?.seconds || 0) < SEPT_JOURS && <Nouveau />}
                              </span>
                            </button>
                          </td>
                          <td className="px-3 py-2.5"><span className={`text-[0.72rem] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${t.cls}`}>{t.label}</span></td>
                          <td className="px-3 py-2.5 text-cpi-ink whitespace-nowrap hidden md:table-cell">{c.profNom}</td>
                          <td className="px-3 py-2.5 text-cpi-ink whitespace-nowrap hidden sm:table-cell">{c.dateCreation?.toDate?.()?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                          <td className="px-5 py-2.5"><Actions c={c} ouvrir={() => setLecteur(i)} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 p-5 border-t border-cpi-border">
                {affiches.map((c, i) => {
                  const f = familleFichier(c);
                  const Icon = f.icon;
                  const t = TYPES[c.type] || TYPES.cours;
                  return (
                    <article key={c.id} className="flex flex-col border border-cpi-border rounded-2xl overflow-hidden hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(15,44,76,0.12)] transition-all">
                      <button type="button" onClick={() => setLecteur(i)} className={`relative h-28 flex items-center justify-center ${f.cls}`}>
                        {c.sourceType === 'youtube' && c.youtubeId ? (
                          // Miniature fournie gratuitement par YouTube
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`https://i.ytimg.com/vi/${c.youtubeId}/mqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />
                        ) : (
                          <Icon size={42} stroke={1.4} />
                        )}
                        <span className="absolute right-3 top-3 text-[0.65rem] font-extrabold tracking-wide bg-white/90 px-1.5 py-0.5 rounded">{f.label}</span>
                      </button>
                      <div className="flex flex-col gap-2 p-4 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[0.7rem] font-bold px-2 py-0.5 rounded-md ${t.cls}`}>{t.label}</span>
                          {c.protege && <Cadenas />}
                          {maintenant - (c.dateCreation?.seconds || 0) < SEPT_JOURS && <Nouveau />}
                        </div>
                        <p className="font-semibold text-cpi-navy leading-snug">{c.titre}</p>
                        <p className="text-xs text-cpi-ink">{c.profNom}{c.dateCreation?.toDate ? ` · ${c.dateCreation.toDate().toLocaleDateString('fr-FR')}` : ''}</p>
                        <div className="mt-auto pt-2"><Actions c={c} ouvrir={() => setLecteur(i)} large /></div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            {affiches.length > 0 && (
              <p className="flex justify-between text-xs text-cpi-ink px-5 py-3 border-t border-cpi-border">
                <span>{affiches.length} document{affiches.length > 1 ? 's' : ''}</span>
                <span className="hidden sm:inline">Cliquez sur un document pour l'ouvrir</span>
              </p>
            )}
          </section>
        </div>
      </div>

      {lecteur !== null && affiches[lecteur] && (
        <LecteurDocument
          docs={affiches}
          index={lecteur}
          onChange={setLecteur}
          onClose={() => setLecteur(null)}
          sousTitre={[m.label, affiches[lecteur].chapitre, affiches[lecteur].sousChapitre].filter(Boolean).join(' · ')}
        />
      )}
    </div>
  );
}

function Compteur({ n, actif }) {
  return (
    <span className={`text-[0.7rem] font-semibold px-2 py-px rounded-full shrink-0 ${actif ? 'bg-[#2c5a94] text-white' : 'bg-cpi-bg text-cpi-ink'}`}>{n}</span>
  );
}

// Devoir, examen ou corrigé : fichier privé, servi seulement aux comptes connectés
function Cadenas() {
  return (
    <span title="Document protégé : réservé aux comptes connectés" className="ml-1.5 inline-flex align-middle text-[#9a3b2c]">
      <IconLock size={14} aria-label="Document protégé" />
    </span>
  );
}

function Nouveau() {
  return <span className="ml-1.5 align-middle text-[0.6rem] font-extrabold tracking-wide bg-[#6f63d0] text-white px-1.5 py-0.5 rounded-full">NOUVEAU</span>;
}

function Actions({ c, ouvrir, large = false }) {
  const video = c.sourceType === 'youtube';
  const OeilIcon = video ? IconPlayerPlay : IconEye;
  return (
    <div className={`flex gap-2 ${large ? '' : 'justify-end'}`}>
      <button type="button" onClick={ouvrir} aria-label={video ? 'Regarder' : 'Aperçu'}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-cpi-navy text-white hover:bg-cpi-teal transition-colors ${large ? 'flex-1 py-2 text-[0.8rem] font-semibold' : 'w-8 h-8'}`}>
        <OeilIcon size={16} /> {large && (video ? 'Regarder' : 'Aperçu')}
      </button>
      {lienFichier(c, true) && (
        <a href={lienFichier(c, true)} download target="_blank" rel="noopener noreferrer" aria-label="Télécharger"
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-cpi-border text-cpi-navy hover:border-cpi-teal hover:text-cpi-teal transition-colors ${large ? 'flex-1 py-2 text-[0.8rem] font-semibold' : 'w-8 h-8'}`}>
          <IconDownload size={16} /> {large && 'Télécharger'}
        </a>
      )}
    </div>
  );
}
